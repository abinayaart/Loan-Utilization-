from flask import Blueprint, request, jsonify, current_app, send_from_directory
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.document import Document
from app.models.user import User
from app.services.storage_service import save_file, delete_file
from datetime import datetime
import os
from . import documents_bp

@documents_bp.route('/upload', methods=['POST'])
@jwt_required()
def upload_document():
    """Upload a document"""
    user_id = int(get_jwt_identity())
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    document_type = request.form.get('document_type')
    document_number = request.form.get('document_number')
    loan_id = request.form.get('loan_id')
    
    if not document_type:
        return jsonify({'error': 'Document type is required'}), 400
    
    # Save file
    file_path, file_name, file_size, mime_type = save_file(file, user_id, 'documents')
    
    # Create document record
    document = Document(
        user_id=user_id,
        loan_id=loan_id if loan_id else None,
        document_type=document_type,
        document_number=document_number,
        file_path=file_path,
        file_name=file_name,
        file_size=file_size,
        mime_type=mime_type
    )
    
    db.session.add(document)
    db.session.commit()
    
    return jsonify({
        'message': 'Document uploaded successfully',
        'document': document.to_dict()
    }), 201

@documents_bp.route('/user/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user_documents(user_id):
    """Get all documents for a user"""
    current_user_id = int(get_jwt_identity())
    current_user = User.query.get(current_user_id)
    
    # Check if user has access (self or underwriter)
    if current_user_id != user_id and current_user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    documents = Document.query.filter_by(user_id=user_id).all()
    return jsonify([doc.to_dict() for doc in documents]), 200

@documents_bp.route('/loan/<int:loan_id>', methods=['GET'])
@jwt_required()
def get_loan_documents(loan_id):
    """Get all documents for a loan"""
    current_user_id = int(get_jwt_identity())
    current_user = User.query.get(current_user_id)
    
    # Only underwriters can view all loan documents
    if current_user.role.name != 'underwriter':
        # Check if loan belongs to user
        documents = Document.query.filter_by(loan_id=loan_id, user_id=current_user_id).all()
    else:
        documents = Document.query.filter_by(loan_id=loan_id).all()
    
    return jsonify([doc.to_dict() for doc in documents]), 200

@documents_bp.route('/<int:document_id>', methods=['GET'])
@jwt_required()
def get_document(document_id):
    """Get document details"""
    current_user_id = int(get_jwt_identity())
    current_user = User.query.get(current_user_id)
    
    document = Document.query.get(document_id)
    if not document:
        return jsonify({'error': 'Document not found'}), 404
    
    # Check access
    if current_user_id != document.user_id and current_user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    return jsonify(document.to_dict()), 200

@documents_bp.route('/<int:document_id>', methods=['DELETE'])
@jwt_required()
def delete_document(document_id):
    """Delete a document"""
    user_id = int(get_jwt_identity())
    
    document = Document.query.get(document_id)
    if not document:
        return jsonify({'error': 'Document not found'}), 404
    
    # Only owner can delete
    if document.user_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Delete file
    if delete_file(document.file_path):
        db.session.delete(document)
        db.session.commit()
        return jsonify({'message': 'Document deleted successfully'}), 200
    else:
        return jsonify({'error': 'Failed to delete file'}), 500

@documents_bp.route('/<int:document_id>/file', methods=['GET'])
def get_document_file(document_id):
    """Get the actual document file"""
    document = Document.query.get(document_id)
    if not document:
        return jsonify({'error': 'Document not found'}), 404
        
    try:
        # Get absolute path to uploads folder
        uploads_dir = os.path.abspath(current_app.config['UPLOAD_FOLDER'])
        
        # Normalize path separators to forward slashes for send_from_directory
        file_path_normalized = document.file_path.replace('\\', '/')
        
        # Ensure the file exists
        full_path = os.path.join(uploads_dir, document.file_path)
        if not os.path.exists(full_path):
             return jsonify({'error': f'File not found on server: {document.file_path}'}), 404
             
        # Use send_from_directory to serve the file
        return send_from_directory(
            uploads_dir, 
            file_path_normalized, 
            as_attachment=False,  # Set to False to view in browser
            download_name=document.file_name,
            mimetype=document.mime_type
        )
            
    except Exception as e:
        current_app.logger.error(f"Error serving document {document_id}: {str(e)}")
        return jsonify({'error': str(e)}), 500

@documents_bp.route('/types', methods=['GET'])
def get_document_types():
    """Get list of valid document types"""
    document_types = [
        {'value': 'aadhaar', 'label': 'Aadhaar Card'},
        {'value': 'pan', 'label': 'PAN Card'},
        {'value': 'passport', 'label': 'Passport'},
        {'value': 'voter_id', 'label': 'Voter ID'},
        {'value': 'driving_license', 'label': 'Driving License'},
        {'value': 'utility_bill', 'label': 'Utility Bill'},
        {'value': 'rent_agreement', 'label': 'Rent Agreement'},
        {'value': 'salary_slip', 'label': 'Salary Slip'},
        {'value': 'form16', 'label': 'Form 16'},
        {'value': 'itr', 'label': 'Income Tax Return'},
        {'value': 'bank_statement', 'label': 'Bank Statement'},
        {'value': 'financial_statement', 'label': 'Financial Statement'},
        {'value': 'gst_certificate', 'label': 'GST Certificate'},
        {'value': 'employment_letter', 'label': 'Employment Letter'},
        {'value': 'business_proof', 'label': 'Business Proof'},
        {'value': 'passport_photo', 'label': 'Passport Photo'}
    ]
    return jsonify(document_types), 200