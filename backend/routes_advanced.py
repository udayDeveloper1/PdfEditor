"""
Advanced PDF Operations Routes
Includes: Watermark, Encryption, Compression, OCR, Annotations, etc.
"""
from flask import request, jsonify, send_file
from datetime import datetime
import uuid
import os
import fitz  # PyMuPDF
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from pdf2image import convert_from_path
import pytesseract
import pikepdf
import img2pdf
from PIL import Image
import PyPDF2
from io import BytesIO


def add_watermark_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Add watermark to PDF"""
    @app.route('/api/watermark', methods=['POST'])
    def add_watermark():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            watermark_text = data.get('text', 'WATERMARK')
            opacity = float(data.get('opacity', 0.3))
            position = data.get('position', 'center')
            
            if not document_id:
                return jsonify({'error': 'document_id is required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='watermark',
                status='processing',
                input_files=[document_id],
                parameters=data,
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            pdf_document = fitz.open(document.file_path)
            
            for page in pdf_document:
                rect = page.rect
                
                if position == 'center':
                    x, y = rect.width / 2, rect.height / 2
                    rotate = 0
                elif position == 'diagonal':
                    x, y = rect.width / 2, rect.height / 2
                    rotate = 45
                elif position == 'top-right':
                    x, y = rect.width - 100, 50
                    rotate = 0
                else:  # bottom-left
                    x, y = 100, rect.height - 50
                    rotate = 0
                
                text_color = (0.5, 0.5, 0.5)
                page.insert_text(
                    (x, y),
                    watermark_text,
                    fontsize=40,
                    color=text_color,
                    rotate=rotate,
                    opacity=opacity
                )
            
            output_filename = f"watermarked_{uuid.uuid4()}.pdf"
            output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
            pdf_document.save(output_path)
            pdf_document.close()
            
            file_size = os.path.getsize(output_path)
            
            watermarked_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"watermarked_{document.original_filename}",
                file_path=output_path,
                file_size=file_size,
                page_count=document.page_count,
                user_id=user_id
            )
            
            db.session.add(watermarked_doc)
            operation.status = 'completed'
            operation.output_file_id = watermarked_doc.id
            operation.completed_at = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'message': 'Watermark added successfully',
                'operation': operation.to_dict(),
                'document': watermarked_doc.to_dict()
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def encrypt_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Encrypt PDF with password"""
    @app.route('/api/encrypt', methods=['POST'])
    def encrypt_pdf():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            password = data.get('password')
            
            if not document_id or not password:
                return jsonify({'error': 'document_id and password are required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='encrypt',
                status='processing',
                input_files=[document_id],
                parameters={'has_password': True},
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            with pikepdf.open(document.file_path) as pdf:
                output_filename = f"encrypted_{uuid.uuid4()}.pdf"
                output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
                
                pdf.save(output_path, encryption=pikepdf.Encryption(
                    owner=password,
                    user=password,
                    R=6
                ))
            
            file_size = os.path.getsize(output_path)
            
            encrypted_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"encrypted_{document.original_filename}",
                file_path=output_path,
                file_size=file_size,
                page_count=document.page_count,
                user_id=user_id,
                is_encrypted=True
            )
            
            db.session.add(encrypted_doc)
            operation.status = 'completed'
            operation.output_file_id = encrypted_doc.id
            operation.completed_at = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'message': 'PDF encrypted successfully',
                'operation': operation.to_dict(),
                'document': encrypted_doc.to_dict()
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def decrypt_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Decrypt PDF"""
    @app.route('/api/decrypt', methods=['POST'])
    def decrypt_pdf():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            password = data.get('password')
            
            if not document_id or not password:
                return jsonify({'error': 'document_id and password are required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='decrypt',
                status='processing',
                input_files=[document_id],
                parameters={},
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            with pikepdf.open(document.file_path, password=password) as pdf:
                output_filename = f"decrypted_{uuid.uuid4()}.pdf"
                output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
                pdf.save(output_path)
            
            file_size = os.path.getsize(output_path)
            
            decrypted_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"decrypted_{document.original_filename}",
                file_path=output_path,
                file_size=file_size,
                page_count=document.page_count,
                user_id=user_id,
                is_encrypted=False
            )
            
            db.session.add(decrypted_doc)
            operation.status = 'completed'
            operation.output_file_id = decrypted_doc.id
            operation.completed_at = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'message': 'PDF decrypted successfully',
                'operation': operation.to_dict(),
                'document': decrypted_doc.to_dict()
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def compress_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Compress PDF"""
    @app.route('/api/compress', methods=['POST'])
    def compress_pdf():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            quality = data.get('quality', 'medium')  # low, medium, high
            
            if not document_id:
                return jsonify({'error': 'document_id is required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='compress',
                status='processing',
                input_files=[document_id],
                parameters=data,
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            pdf_document = fitz.open(document.file_path)
            output_filename = f"compressed_{uuid.uuid4()}.pdf"
            output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
            
            # Compression settings
            if quality == 'low':
                deflate_level = 9
                image_quality = 50
            elif quality == 'high':
                deflate_level = 1
                image_quality = 90
            else:  # medium
                deflate_level = 6
                image_quality = 75
            
            pdf_document.save(output_path, garbage=4, deflate=True, deflate_level=deflate_level)
            pdf_document.close()
            
            file_size = os.path.getsize(output_path)
            compression_ratio = round((1 - file_size / document.file_size) * 100, 2)
            
            compressed_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"compressed_{document.original_filename}",
                file_path=output_path,
                file_size=file_size,
                page_count=document.page_count,
                user_id=user_id
            )
            
            db.session.add(compressed_doc)
            operation.status = 'completed'
            operation.output_file_id = compressed_doc.id
            operation.completed_at = datetime.utcnow()
            operation.parameters['compression_ratio'] = compression_ratio
            db.session.commit()
            
            return jsonify({
                'message': 'PDF compressed successfully',
                'operation': operation.to_dict(),
                'document': compressed_doc.to_dict(),
                'compression_ratio': compression_ratio
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def pdf_to_images_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Convert PDF pages to images"""
    @app.route('/api/pdf-to-images', methods=['POST'])
    def pdf_to_images():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            dpi = data.get('dpi', 200)
            format = data.get('format', 'png')  # png, jpg
            
            if not document_id:
                return jsonify({'error': 'document_id is required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='pdf_to_images',
                status='processing',
                input_files=[document_id],
                parameters=data,
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            images = convert_from_path(document.file_path, dpi=dpi)
            
            image_paths = []
            for i, image in enumerate(images):
                image_filename = f"{uuid.uuid4()}_page_{i+1}.{format}"
                image_path = os.path.join(app.config['UPLOAD_FOLDER'], image_filename)
                image.save(image_path, format.upper())
                image_paths.append({
                    'page': i + 1,
                    'filename': image_filename,
                    'path': image_path
                })
            
            operation.status = 'completed'
            operation.completed_at = datetime.utcnow()
            operation.parameters['output_images'] = image_paths
            db.session.commit()
            
            return jsonify({
                'message': 'PDF converted to images successfully',
                'operation': operation.to_dict(),
                'images': image_paths
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def images_to_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Convert images to PDF"""
    @app.route('/api/images-to-pdf', methods=['POST'])
    def images_to_pdf():
        try:
            if 'files' not in request.files:
                return jsonify({'error': 'No files provided'}), 400
            
            files = request.files.getlist('files')
            
            if len(files) == 0:
                return jsonify({'error': 'No files selected'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='images_to_pdf',
                status='processing',
                input_files=[],
                parameters={'file_count': len(files)},
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            # Save images temporarily
            image_paths = []
            for file in files:
                temp_filename = f"{uuid.uuid4()}_{file.filename}"
                temp_path = os.path.join(app.config['TEMP_FOLDER'], temp_filename)
                file.save(temp_path)
                image_paths.append(temp_path)
            
            # Convert to PDF
            output_filename = f"from_images_{uuid.uuid4()}.pdf"
            output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
            
            with open(output_path, 'wb') as f:
                f.write(img2pdf.convert(image_paths))
            
            # Clean up temp files
            for path in image_paths:
                os.remove(path)
            
            file_size = os.path.getsize(output_path)
            
            # Get page count
            with open(output_path, 'rb') as f:
                pdf_reader = PyPDF2.PdfReader(f)
                page_count = len(pdf_reader.pages)
            
            pdf_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"from_images_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf",
                file_path=output_path,
                file_size=file_size,
                page_count=page_count,
                user_id=user_id
            )
            
            db.session.add(pdf_doc)
            operation.status = 'completed'
            operation.output_file_id = pdf_doc.id
            operation.completed_at = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'message': 'Images converted to PDF successfully',
                'operation': operation.to_dict(),
                'document': pdf_doc.to_dict()
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def ocr_extract_text_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Extract text from PDF using OCR"""
    @app.route('/api/ocr', methods=['POST'])
    def ocr_extract_text():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            
            if not document_id:
                return jsonify({'error': 'document_id is required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='ocr',
                status='processing',
                input_files=[document_id],
                parameters=data,
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            # Convert PDF to images
            images = convert_from_path(document.file_path, dpi=300)
            
            # Extract text from each page
            extracted_text = []
            for i, image in enumerate(images):
                text = pytesseract.image_to_string(image)
                extracted_text.append({
                    'page': i + 1,
                    'text': text
                })
            
            operation.status = 'completed'
            operation.completed_at = datetime.utcnow()
            operation.parameters['extracted_text'] = extracted_text
            db.session.commit()
            
            return jsonify({
                'message': 'Text extracted successfully',
                'operation': operation.to_dict(),
                'extracted_text': extracted_text
            }), 200
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def reorder_pages_route(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Reorder PDF pages"""
    @app.route('/api/reorder', methods=['POST'])
    def reorder_pages():
        try:
            data = request.get_json()
            document_id = data.get('document_id')
            page_order = data.get('page_order', [])  # List of page numbers in desired order
            
            if not document_id or not page_order:
                return jsonify({'error': 'document_id and page_order are required'}), 400
            
            user_id = get_current_user_id()
            
            operation = PDFOperation(
                operation_type='reorder',
                status='processing',
                input_files=[document_id],
                parameters=data,
                user_id=user_id
            )
            db.session.add(operation)
            db.session.commit()
            
            document = PDFDocument.query.get_or_404(document_id)
            
            with open(document.file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                pdf_writer = PyPDF2.PdfWriter()
                
                for page_num in page_order:
                    if 1 <= page_num <= len(pdf_reader.pages):
                        pdf_writer.add_page(pdf_reader.pages[page_num - 1])
                
                output_filename = f"reordered_{uuid.uuid4()}.pdf"
                output_path = os.path.join(app.config['UPLOAD_FOLDER'], output_filename)
                
                with open(output_path, 'wb') as output_file:
                    pdf_writer.write(output_file)
            
            file_size = os.path.getsize(output_path)
            
            reordered_doc = PDFDocument(
                filename=output_filename,
                original_filename=f"reordered_{document.original_filename}",
                file_path=output_path,
                file_size=file_size,
                page_count=len(page_order),
                user_id=user_id
            )
            
            db.session.add(reordered_doc)
            operation.status = 'completed'
            operation.output_file_id = reordered_doc.id
            operation.completed_at = datetime.utcnow()
            db.session.commit()
            
            return jsonify({
                'message': 'Pages reordered successfully',
                'operation': operation.to_dict(),
                'document': reordered_doc.to_dict()
            }), 201
            
        except Exception as e:
            if 'operation' in locals():
                operation.status = 'failed'
                operation.error_message = str(e)
                db.session.commit()
            return jsonify({'error': str(e)}), 500


def get_thumbnail_route(app, db, PDFDocument):
    """Get thumbnail of PDF page"""
    @app.route('/api/documents/<document_id>/thumbnail', methods=['GET'])
    def get_thumbnail(document_id):
        try:
            page_num = int(request.args.get('page', 1))
            
            document = PDFDocument.query.get_or_404(document_id)
            
            pdf_document = fitz.open(document.file_path)
            page = pdf_document[page_num - 1]
            
            # Render page to image
            pix = page.get_pixmap(matrix=fitz.Matrix(0.5, 0.5))  # 50% scale
            img_data = pix.tobytes("png")
            
            pdf_document.close()
            
            return send_file(
                BytesIO(img_data),
                mimetype='image/png',
                as_attachment=False
            )
            
        except Exception as e:
            return jsonify({'error': str(e)}), 500


def register_advanced_routes(app, db, PDFDocument, PDFOperation, get_current_user_id):
    """Register all advanced routes"""
    add_watermark_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    encrypt_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    decrypt_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    compress_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    pdf_to_images_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    images_to_pdf_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    ocr_extract_text_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    reorder_pages_route(app, db, PDFDocument, PDFOperation, get_current_user_id)
    get_thumbnail_route(app, db, PDFDocument)
