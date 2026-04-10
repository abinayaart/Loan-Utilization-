from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.user import User
from app.models.loan import Loan
from app.models.document import Document
from app.models.asset import Asset
from app.models.credit_score import CreditScore
from app.services.email_service import send_loan_application_email
from datetime import datetime
import os
from werkzeug.utils import secure_filename
from . import applicant_bp

@applicant_bp.route('/loans', methods=['POST'])
@jwt_required()
def create_loan():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    loan = Loan(
        applicant_id=user_id,
        loan_amount=data['loan_amount'],
        loan_purpose=data['loan_purpose'],
        loan_term_months=data['loan_term_months']
    )
    
    db.session.add(loan)
    db.session.commit()
    
    # Send email notification
    user = User.query.get(user_id)
    send_loan_application_email(user.email, loan)
    
    return jsonify(loan.to_dict()), 201

@applicant_bp.route('/loans', methods=['GET'])
@jwt_required()
def get_loans():
    user_id = int(get_jwt_identity())
    loans = Loan.query.filter_by(applicant_id=user_id).all()
    return jsonify([loan.to_dict() for loan in loans]), 200

@applicant_bp.route('/loans/<int:loan_id>', methods=['GET'])
@jwt_required()
def get_loan(loan_id):
    user_id = int(get_jwt_identity())
    loan = Loan.query.filter_by(id=loan_id, applicant_id=user_id).first()
    
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404
    
    # Get repayments if loan is approved
    from app.models.repayment import Repayment
    repayments = []
    if loan.status == 'approved':
        repayments = Repayment.query.filter_by(loan_id=loan_id).order_by(Repayment.month_number).all()
    
    result = loan.to_dict()
    result['repayments'] = [repayment.to_dict() for repayment in repayments]
    
    return jsonify(result), 200

@applicant_bp.route('/loans/<int:loan_id>/submit', methods=['POST'])
@jwt_required()
def submit_loan(loan_id):
    user_id = int(get_jwt_identity())
    loan = Loan.query.filter_by(id=loan_id, applicant_id=user_id).first()
    
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404
    
    # Check if all required documents are available (either for this loan or generally uploaded)
    required_docs = ['aadhaar', 'pan', 'salary_slip', 'bank_statement']
    
    # Get documents linked to this loan
    loan_docs = Document.query.filter_by(user_id=user_id, loan_id=loan_id).all()
    loan_doc_types = [doc.document_type for doc in loan_docs]
    
    # Get user's general documents (not linked to any specific loan)
    user_docs = Document.query.filter_by(user_id=user_id, loan_id=None).all()
    user_doc_types = [doc.document_type for doc in user_docs]
    
    # Combine both
    available_types = set(loan_doc_types + user_doc_types)
    
    missing_docs = [doc for doc in required_docs if doc not in available_types]
    
    if missing_docs:
        return jsonify({
            'error': 'Missing required documents',
            'missing_docs': missing_docs,
            'message': 'Please upload all required documents before submitting'
        }), 400
    
    loan.status = 'submitted'
    loan.application_date = datetime.utcnow()
    db.session.commit()
    
    # Send email notification
    user = User.query.get(user_id)
    send_loan_application_email(user.email, loan, status='submitted')
    
    return jsonify(loan.to_dict()), 200

@applicant_bp.route('/loans/<int:loan_id>/link-documents', methods=['POST'])
@jwt_required()
def link_documents_to_loan(loan_id):
    """Link existing user documents to a loan application"""
    user_id = int(get_jwt_identity())
    data = request.get_json()
    document_ids = data.get('document_ids', [])
    
    loan = Loan.query.filter_by(id=loan_id, applicant_id=user_id).first()
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404
    
    # Update documents to link them to this loan
    for doc_id in document_ids:
        document = Document.query.filter_by(id=doc_id, user_id=user_id).first()
        if document:
            document.loan_id = loan_id
    
    db.session.commit()
    
    return jsonify({'message': 'Documents linked successfully', 'count': len(document_ids)}), 200

@applicant_bp.route('/documents', methods=['GET'])
@jwt_required()
def get_documents():
    user_id = int(get_jwt_identity())
    loan_id = request.args.get('loan_id')
    
    query = Document.query.filter_by(user_id=user_id)
    
    if loan_id and loan_id != 'undefined':
        # Get both loan-specific and general documents
        loan_docs = Document.query.filter_by(user_id=user_id, loan_id=loan_id).all()
        general_docs = Document.query.filter_by(user_id=user_id, loan_id=None).all()
        documents = loan_docs + general_docs
    else:
        documents = query.all()
    
    return jsonify([doc.to_dict() for doc in documents]), 200

@applicant_bp.route('/documents', methods=['POST'])
@jwt_required()
def upload_document():
    user_id = int(get_jwt_identity())
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    document_type = request.form.get('document_type')
    document_number = request.form.get('document_number')
    loan_id = request.form.get('loan_id')
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    # Secure filename and save
    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    unique_filename = f"{user_id}_{document_type}_{timestamp}_{filename}"
    
    upload_folder = current_app.config['UPLOAD_FOLDER']
    file_path = os.path.join(upload_folder, unique_filename)
    file.save(file_path)
    
    # Save to database
    document = Document(
        user_id=user_id,
        loan_id=loan_id if loan_id else None,
        document_type=document_type,
        document_number=document_number,
        file_path=file_path,
        file_name=filename,
        file_size=os.path.getsize(file_path),
        mime_type=file.mimetype
    )
    
    db.session.add(document)
    db.session.commit()
    
    return jsonify(document.to_dict()), 201

@applicant_bp.route('/assets', methods=['GET'])
@jwt_required()
def get_assets():
    user_id = int(get_jwt_identity())
    loan_id = request.args.get('loan_id')

    query = Asset.query.filter_by(user_id=user_id)

    if loan_id and loan_id != 'undefined':
        query = query.filter_by(loan_id=loan_id)
        
    assets = query.all()
    return jsonify([asset.to_dict() for asset in assets]), 200

@applicant_bp.route('/assets', methods=['POST'])
@jwt_required()
def upload_asset():
    user_id = int(get_jwt_identity())
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    loan_id = request.form.get('loan_id')
    asset_type = request.form.get('asset_type')
    description = request.form.get('description')
    latitude = request.form.get('latitude')
    longitude = request.form.get('longitude')
    location_address = request.form.get('location_address')
    
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    # Secure filename and save
    filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    unique_filename = f"asset_{user_id}_{timestamp}_{filename}"
    
    upload_folder = os.path.join(current_app.config['UPLOAD_FOLDER'], 'assets')
    os.makedirs(upload_folder, exist_ok=True)
    
    file_path = os.path.join(upload_folder, unique_filename)
    file.save(file_path)
    
    # Save to database
    asset = Asset(
        user_id=user_id,
        loan_id=loan_id,
        asset_type=asset_type,
        description=description,
        file_path=file_path,
        file_name=filename,
        latitude=float(latitude) if latitude else None,
        longitude=float(longitude) if longitude else None,
        location_address=location_address
    )
    
    db.session.add(asset)
    db.session.commit()
    
    return jsonify(asset.to_dict()), 201

@applicant_bp.route('/credit-score', methods=['GET'])
@jwt_required()
def get_credit_score():
    user_id = int(get_jwt_identity())
    credit_score = CreditScore.query.filter_by(user_id=user_id).first()
    
    if not credit_score:
        return jsonify({'error': 'Credit score not found'}), 404
    
    return jsonify(credit_score.to_dict()), 200

@applicant_bp.route('/repayments/<int:repayment_id>/pay', methods=['POST'])
@jwt_required()
def mark_repayment_paid(repayment_id):
    """Upload payment proof and mark repayment as paid"""
    user_id = int(get_jwt_identity())
    
    from app.models.repayment import Repayment
    repayment = Repayment.query.get(repayment_id)
    
    if not repayment:
        return jsonify({'error': 'Repayment not found'}), 404
    
    # Check if loan belongs to user
    loan = Loan.query.get(repayment.loan_id)
    if not loan or loan.applicant_id != user_id:
        return jsonify({'error': 'Unauthorized'}), 403
    
    if repayment.is_paid:
        return jsonify({'error': 'Repayment already marked as paid'}), 400
    
    # Check if file was uploaded
    if 'payment_proof' not in request.files:
        return jsonify({'error': 'No payment proof file uploaded'}), 400
    
    file = request.files['payment_proof']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if file:
        # Save file
        filename = secure_filename(f"repayment_{repayment_id}_{datetime.utcnow().timestamp()}_{file.filename}")
        upload_folder = current_app.config.get('UPLOAD_FOLDER', 'uploads')
        repayments_folder = os.path.join(upload_folder, 'repayments')
        os.makedirs(repayments_folder, exist_ok=True)
        
        file_path = os.path.join(repayments_folder, filename)
        file.save(file_path)
        
        # Update repayment
        repayment.is_paid = True
        repayment.paid_date = datetime.utcnow()
        repayment.payment_proof_path = f'/uploads/repayments/{filename}'
        
        db.session.commit()
        
        return jsonify(repayment.to_dict()), 200
    
    return jsonify({'error': 'Failed to upload payment proof'}), 500

@applicant_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard():
    user_id = int(get_jwt_identity())
    
    # Get counts
    total_loans = Loan.query.filter_by(applicant_id=user_id).count()
    active_loans = Loan.query.filter_by(applicant_id=user_id, status='approved').count()
    pending_loans = Loan.query.filter_by(applicant_id=user_id, status='submitted').count()
    
    # Get recent loans
    recent_loans = Loan.query.filter_by(applicant_id=user_id)\
        .order_by(Loan.created_at.desc())\
        .limit(5)\
        .all()
    
    # Get documents count
    documents_count = Document.query.filter_by(user_id=user_id).count()
    
    # Get credit score
    credit_score = CreditScore.query.filter_by(user_id=user_id).first()
    
    return jsonify({
        'total_loans': total_loans,
        'active_loans': active_loans,
        'pending_loans': pending_loans,
        'recent_loans': [loan.to_dict() for loan in recent_loans],
        'documents_count': documents_count,
        'credit_score': credit_score.to_dict() if credit_score else None
    }), 200