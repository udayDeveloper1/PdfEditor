from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_bcrypt import Bcrypt
from werkzeug.utils import secure_filename
import os
import redis
from datetime import datetime, timedelta
import PyPDF2
from io import BytesIO
from PIL import Image
import uuid
import json
import base64
import fitz  # PyMuPDF
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from pdf2image import convert_from_path
import pytesseract
import pikepdf
import img2pdf
from celery import Celery

app = Flask(__name__)
CORS(app)

# Configuration
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@db:5432/pdfeditor')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = '/app/uploads'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Celery configuration
app.config['CELERY_BROKER_URL'] = os.getenv('CELERY_BROKER_URL', 'redis://redis:6379/0')
app.config['CELERY_RESULT_BACKEND'] = os.getenv('CELERY_RESULT_BACKEND', 'redis://redis:6379/0')

# Initialize extensions
db = SQLAlchemy(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)
redis_client = redis.Redis(host=os.getenv('REDIS_HOST', 'redis'), port=6379, decode_responses=True)
celery = Celery(app.name, broker=app.config['CELERY_BROKER_URL'])
celery.conf.update(app.config)

# Ensure upload folder exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Models
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    documents = db.relationship('PDFDocument', backref='owner', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'created_at': self.created_at.isoformat()
        }

class PDFDocument(db.Model):
    __tablename__ = 'pdf_documents'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    page_count = db.Column(db.Integer, nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)  # nullable for backward compatibility
    is_encrypted = db.Column(db.Boolean, default=False)
    pdf_metadata = db.Column(db.JSON)  # Store PDF metadata (renamed from metadata to avoid SQLAlchemy conflict)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'filename': self.filename,
            'original_filename': self.original_filename,
            'file_size': self.file_size,
            'page_count': self.page_count,
            'user_id': self.user_id,
            'is_encrypted': self.is_encrypted,
            'metadata': self.pdf_metadata,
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
    try:
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            metadata = pdf_reader.metadata
            return {
                'page_count': len(pdf_reader.pages),
                'metadata': {
                    'title': metadata.get('/Title', '') if metadata else '',
                    'author': metadata.get('/Author', '') if metadata else '',
                    'subject': metadata.get('/Subject', '') if metadata else '',
                    'creator': metadata.get('/Creator', '') if metadata else '',
                    'producer': metadata.get('/Producer', '') if metadata else '',
                }
            }
    except Exception as e:
        return {'page_count': 0, 'metadata': {}, 'error': str(e)}

def get_current_user_id():
    """Get current user ID from JWT token, returns None if not authenticated"""
    try:
        return get_jwt_identity()
    except:
        return None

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
        user_id = get_current_user_id()
        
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
            page_count=pdf_info['page_count'],
            user_id=user_id,
            pdf_metadata=pdf_info.get('metadata')
        )
        
        db.session.add(pdf_doc)
        db.session.commit()
        
        # Cache metadata in Redis
        redis_client.setex(
            f"pdf:{pdf_doc.id}",
            3600,  # 1 hour TTL
            json.dumps(pdf_doc.to_dict())
        )
        
        return jsonify({
            'message': 'File uploaded successfully',
            'document': pdf_doc.to_dict()
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents', methods=['GET'])
def list_documents():
    """List all PDF documents with search and filter"""
    try:
        user_id = get_current_user_id()
        
        query = PDFDocument.query
        
        if user_id:
            query = query.filter_by(user_id=user_id)
        
        # Search filter
        search = request.args.get('search', '')
        if search:
            query = query.filter(PDFDocument.original_filename.ilike(f'%{search}%'))
        
        # Sort
        sort_by = request.args.get('sort_by', 'created_at')
        sort_order = request.args.get('sort_order', 'desc')
        
        if sort_by == 'name':
            query = query.order_by(PDFDocument.original_filename.asc() if sort_order == 'asc' else PDFDocument.original_filename.desc())
        elif sort_by == 'size':
            query = query.order_by(PDFDocument.file_size.asc() if sort_order == 'asc' else PDFDocument.file_size.desc())
        elif sort_by == 'pages':
            query = query.order_by(PDFDocument.page_count.asc() if sort_order == 'asc' else PDFDocument.page_count.desc())
        else:
            query = query.order_by(PDFDocument.created_at.asc() if sort_order == 'asc' else PDFDocument.created_at.desc())
        
        documents = query.all()
        
        return jsonify({
            'documents': [doc.to_dict() for doc in documents],
            'total': len(documents)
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
            return jsonify({'document': json.loads(cached)}), 200
        
        # Get from database
        document = PDFDocument.query.get_or_404(document_id)
        
        # Cache it
        redis_client.setex(f"pdf:{document_id}", 3600, json.dumps(document.to_dict()))
        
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
        
        user_id = get_current_user_id()
        
        # Create operation record
        operation = PDFOperation(
            operation_type='merge',
            status='processing',
            input_files=document_ids,
            parameters=data,
            user_id=user_id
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
            page_count=pdf_info['page_count'],
            user_id=user_id,
            pdf_metadata=pdf_info.get('metadata')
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
        
        user_id = get_current_user_id()
        
        # Create operation record
        operation = PDFOperation(
            operation_type='split',
            status='processing',
            input_files=[document_id],
            parameters=data,
            user_id=user_id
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
            page_count=pdf_info['page_count'],
            user_id=user_id,
            pdf_metadata=pdf_info.get('metadata')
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
        
        user_id = get_current_user_id()
        
        # Create operation record
        operation = PDFOperation(
            operation_type='rotate',
            status='processing',
            input_files=[document_id],
            parameters=data,
            user_id=user_id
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
            page_count=pdf_info['page_count'],
            user_id=user_id,
            pdf_metadata=pdf_info.get('metadata')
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

# ==================== AUTHENTICATION ROUTES ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    try:
        data = request.get_json()
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        
        if not username or not email or not password:
            return jsonify({'error': 'Username, email, and password are required'}), 400
        
        if User.query.filter_by(username=username).first():
            return jsonify({'error': 'Username already exists'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already exists'}), 400
        
        password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
        user = User(username=username, email=email, password_hash=password_hash)
        
        db.session.add(user)
        db.session.commit()
        
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'message': 'User registered successfully',
            'user': user.to_dict(),
            'access_token': access_token
        }), 201
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        username = data.get('username')
        password = data.get('password')
        
        if not username or not password:
            return jsonify({'error': 'Username and password are required'}), 400
        
        user = User.query.filter_by(username=username).first()
        
        if not user or not bcrypt.check_password_hash(user.password_hash, password):
            return jsonify({'error': 'Invalid credentials'}), 401
        
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'message': 'Login successful',
            'user': user.to_dict(),
            'access_token': access_token
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current user info"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get_or_404(user_id)
        return jsonify({'user': user.to_dict()}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ==================== DOCUMENT MANAGEMENT ENHANCEMENTS ====================

@app.route('/api/documents/<document_id>', methods=['PUT'])
def update_document(document_id):
    """Update document metadata (rename)"""
    try:
        document = PDFDocument.query.get_or_404(document_id)
        data = request.get_json()
        
        if 'original_filename' in data:
            document.original_filename = data['original_filename']
        
        if 'metadata' in data:
            document.pdf_metadata = data['metadata']
        
        document.updated_at = datetime.utcnow()
        db.session.commit()
        
        redis_client.delete(f"pdf:{document_id}")
        
        return jsonify({
            'message': 'Document updated successfully',
            'document': document.to_dict()
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/<document_id>', methods=['DELETE'])
def delete_document(document_id):
    """Delete a PDF document"""
    try:
        document = PDFDocument.query.get_or_404(document_id)
        
        if os.path.exists(document.file_path):
            os.remove(document.file_path)
        
        db.session.delete(document)
        db.session.commit()
        
        redis_client.delete(f"pdf:{document_id}")
        
        return jsonify({'message': 'Document deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/documents/stats', methods=['GET'])
def get_document_stats():
    """Get document statistics"""
    try:
        user_id = get_current_user_id()
        
        query = PDFDocument.query
        if user_id:
            query = query.filter_by(user_id=user_id)
        
        documents = query.all()
        
        total_size = sum(doc.file_size for doc in documents)
        total_pages = sum(doc.page_count for doc in documents)
        
        return jsonify({
            'total_documents': len(documents),
            'total_size': total_size,
            'total_pages': total_pages,
            'average_pages': round(total_pages / len(documents), 2) if documents else 0
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Import and register advanced routes
try:
    from routes_advanced import register_advanced_routes
    register_advanced_routes(app, db, PDFDocument, PDFOperation, get_current_user_id)
except ImportError:
    print("Warning: Advanced routes not loaded. Install required packages.")

# Initialize database
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
