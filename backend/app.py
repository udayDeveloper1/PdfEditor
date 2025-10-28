from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from werkzeug.utils import secure_filename
import os
import redis
from datetime import datetime
import PyPDF2
from io import BytesIO
from PIL import Image
import uuid

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@db:5432/pdfeditor')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = '/app/uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# Initialize extensions
db = SQLAlchemy(app)
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Models
class PDFDocument(db.Model):
    __tablename__ = 'pdf_documents'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    page_count = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'filename': self.filename,
            'original_filename': self.original_filename,
            'file_size': self.file_size,
            'page_count': self.page_count,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class PDFOperation(db.Model):
    __tablename__ = 'pdf_operations'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    operation_type = db.Column(db.String(50), nullable=False)  # merge, split, rotate, watermark
    status = db.Column(db.String(20), default='pending')  # pending, processing, completed, failed
    input_files = db.Column(db.JSON)
    output_file_id = db.Column(db.String(36), db.ForeignKey('pdf_documents.id'), nullable=True)
    parameters = db.Column(db.JSON)
    error_message = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime)
    
    def to_dict(self):
        return {
            'id': self.id,
            'operation_type': self.operation_type,
            'status': self.status,
            'input_files': self.input_files,
            'output_file_id': self.output_file_id,
            'parameters': self.parameters,
            'error_message': self.error_message,
            'created_at': self.created_at.isoformat(),
            'completed_at': self.completed_at.isoformat() if self.completed_at else None
        }

# Helper functions
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() == 'pdf'

def get_pdf_info(file_path):
    """Extract PDF metadata"""
    with open(file_path, 'rb') as file:
        pdf_reader = PyPDF2.PdfReader(file)
        return {
            'page_count': len(pdf_reader.pages),
            'metadata': pdf_reader.metadata
        }

# Routes
@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    try:
        # Check database connection
        db.session.execute(db.text('SELECT 1'))
        # Check Redis connection
        redis_client.ping()
        return jsonify({'status': 'healthy', 'database': 'connected', 'redis': 'connected'}), 200
    except Exception as e:
        return jsonify({'status': 'unhealthy', 'error': str(e)}), 500

@app.route('/api/upload', methods=['POST'])
def upload_pdf():
    """Upload a PDF file"""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if not allowed_file(file.filename):
        return jsonify({'error': 'Only PDF files are allowed'}), 400
    
    try:
        # Generate unique filename
        original_filename = secure_filename(file.filename)
        unique_filename = f"{uuid.uuid4()}_{original_filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        
        # Save file
        file.save(file_path)
        file_size = os.path.getsize(file_path)
        
        # Get PDF info
        pdf_info = get_pdf_info(file_path)
        
        # Create database record
        pdf_doc = PDFDocument(
            filename=unique_filename,
            original_filename=original_filename,
            file_path=file_path,
            file_size=file_size,
            page_count=pdf_info['page_count']
        )
        
        db.session.add(pdf_doc)
        db.session.commit()
        
        # Cache metadata in Redis
        redis_client.setex(
            f"pdf:{pdf_doc.id}",
            3600,  # 1 hour TTL
            str(pdf_doc.to_dict())
        )
        
        return jsonify({
            'message': 'File uploaded successfully',
            'document': pdf_doc.to_dict()
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List all PDF documents"""
    try:
        documents = PDFDocument.query.order_by(PDFDocument.created_at.desc()).all()
        return jsonify({
            'documents': [doc.to_dict() for doc in documents]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>', methods=['GET'])
def get_document(document_id):
    """Get a specific PDF document"""
    try:
        # Try to get from cache first
        cached = redis_client.get(f"pdf:{document_id}")
        if cached:
            return jsonify({'document': eval(cached)}), 200
        
        # Get from database
        document = PDFDocument.query.get_or_404(document_id)
        
        # Cache it
        redis_client.setex(f"pdf:{document_id}", 3600, str(document.to_dict()))
        
        return jsonify({'document': document.to_dict()}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>/download', methods=['GET'])
def download_document(document_id):
    """Download a PDF document"""
    try:
        document = PDFDocument.query.get_or_404(document_id)
        return send_file(
            document.file_path,
            as_attachment=True,
            download_name=document.original_filename,
            mimetype='application/pdf'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/merge', methods=['POST'])
def merge_pdfs():
    """Merge multiple PDF files"""
    try:
        data = request.get_json()
        document_ids = data.get('document_ids', [])
        
        if len(document_ids) < 2:
            return jsonify({'error': 'At least 2 documents required for merging'}), 400
        
        # Create operation record
        operation = PDFOperation(
            operation_type='merge',
            status='processing',
            input_files=document_ids,
            parameters=data
        )
        db.session.add(operation)
        db.session.commit()
        
        # Get documents
        documents = [PDFDocument.query.get(doc_id) for doc_id in document_ids]
        
        if None in documents:
            operation.status = 'failed'
            operation.error_message = 'One or more documents not found'
            db.session.commit()
            return jsonify({'error': 'One or more documents not found'}), 404
        
        # Merge PDFs
        pdf_merger = PyPDF2.PdfMerger()
        
        for doc in documents:
            pdf_merger.append(doc.file_path)
        
        # Save merged PDF
        output_filename = f"merged_{uuid.uuid4()}.pdf"
        output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
        
        with open(output_path, 'wb') as output_file:
            pdf_merger.write(output_file)
        
        pdf_merger.close()
        
        # Get merged PDF info
        pdf_info = get_pdf_info(output_path)
        file_size = os.path.getsize(output_path)
        
        # Create document record for merged PDF
        merged_doc = PDFDocument(
            filename=output_filename,
            original_filename=f"merged_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf",
            file_path=output_path,
            file_size=file_size,
            page_count=pdf_info['page_count']
        )
        
        db.session.add(merged_doc)
        
        # Update operation
        operation.status = 'completed'
        operation.output_file_id = merged_doc.id
        operation.completed_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'PDFs merged successfully',
            'operation': operation.to_dict(),
            'document': merged_doc.to_dict()
        }), 201
        
    except Exception as e:
        if 'operation' in locals():
            operation.status = 'failed'
            operation.error_message = str(e)
            db.session.commit()
        return jsonify({'error': str(e)}), 500

@app.route('/api/split', methods=['POST'])
def split_pdf():
    """Split a PDF file by page ranges"""
    try:
        data = request.get_json()
        document_id = data.get('document_id')
        pages = data.get('pages', [])  # List of page numbers to extract (1-indexed)
        
        if not document_id or not pages:
            return jsonify({'error': 'document_id and pages are required'}), 400
        
        # Create operation record
        operation = PDFOperation(
            operation_type='split',
            status='processing',
            input_files=[document_id],
            parameters=data
        )
        db.session.add(operation)
        db.session.commit()
        
        # Get document
        document = PDFDocument.query.get_or_404(document_id)
        
        # Read PDF
        with open(document.file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            pdf_writer = PyPDF2.PdfWriter()
            
            # Add selected pages
            for page_num in pages:
                if 1 <= page_num <= len(pdf_reader.pages):
                    pdf_writer.add_page(pdf_reader.pages[page_num - 1])
            
            # Save split PDF
            output_filename = f"split_{uuid.uuid4()}.pdf"
            output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
            
            with open(output_path, 'wb') as output_file:
                pdf_writer.write(output_file)
        
        # Get split PDF info
        pdf_info = get_pdf_info(output_path)
        file_size = os.path.getsize(output_path)
        
        # Create document record
        split_doc = PDFDocument(
            filename=output_filename,
            original_filename=f"split_{document.original_filename}",
            file_path=output_path,
            file_size=file_size,
            page_count=pdf_info['page_count']
        )
        
        db.session.add(split_doc)
        
        # Update operation
        operation.status = 'completed'
        operation.output_file_id = split_doc.id
        operation.completed_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'PDF split successfully',
            'operation': operation.to_dict(),
            'document': split_doc.to_dict()
        }), 201
        
    except Exception as e:
        if 'operation' in locals():
            operation.status = 'failed'
            operation.error_message = str(e)
            db.session.commit()
        return jsonify({'error': str(e)}), 500

@app.route('/api/rotate', methods=['POST'])
def rotate_pdf():
    """Rotate PDF pages"""
    try:
        data = request.get_json()
        document_id = data.get('document_id')
        rotation = data.get('rotation', 90)  # Degrees: 90, 180, 270
        pages = data.get('pages', 'all')  # 'all' or list of page numbers
        
        if not document_id:
            return jsonify({'error': 'document_id is required'}), 400
        
        if rotation not in [90, 180, 270]:
            return jsonify({'error': 'rotation must be 90, 180, or 270'}), 400
        
        # Create operation record
        operation = PDFOperation(
            operation_type='rotate',
            status='processing',
            input_files=[document_id],
            parameters=data
        )
        db.session.add(operation)
        db.session.commit()
        
        # Get document
        document = PDFDocument.query.get_or_404(document_id)
        
        # Read and rotate PDF
        with open(document.file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            pdf_writer = PyPDF2.PdfWriter()
            
            for i, page in enumerate(pdf_reader.pages):
                if pages == 'all' or (i + 1) in pages:
                    page.rotate(rotation)
                pdf_writer.add_page(page)
            
            # Save rotated PDF
            output_filename = f"rotated_{uuid.uuid4()}.pdf"
            output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
            
            with open(output_path, 'wb') as output_file:
                pdf_writer.write(output_file)
        
        # Get rotated PDF info
        pdf_info = get_pdf_info(output_path)
        file_size = os.path.getsize(output_path)
        
        # Create document record
        rotated_doc = PDFDocument(
            filename=output_filename,
            original_filename=f"rotated_{document.original_filename}",
            file_path=output_path,
            file_size=file_size,
            page_count=pdf_info['page_count']
        )
        
        db.session.add(rotated_doc)
        
        # Update operation
        operation.status = 'completed'
        operation.output_file_id = rotated_doc.id
        operation.completed_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'PDF rotated successfully',
            'operation': operation.to_dict(),
            'document': rotated_doc.to_dict()
        }), 201
        
    except Exception as e:
        if 'operation' in locals():
            operation.status = 'failed'
            operation.error_message = str(e)
            db.session.commit()
        return jsonify({'error': str(e)}), 500

@app.route('/api/operations', methods=['GET'])
def list_operations():
    """List all operations"""
    try:
        operations = PDFOperation.query.order_by(PDFOperation.created_at.desc()).all()
        return jsonify({
            'operations': [op.to_dict() for op in operations]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/operations/<operation_id>', methods=['GET'])
def get_operation(operation_id):
    """Get operation status"""
    try:
        operation = PDFOperation.query.get_or_404(operation_id)
        return jsonify({'operation': operation.to_dict()}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Initialize database
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
