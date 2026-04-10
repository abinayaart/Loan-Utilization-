from flask import Blueprint, request, jsonify, send_from_directory, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.extensions import db
from app.models.user import User
from app.models.loan import Loan
from app.models.document import Document
from app.models.asset import Asset
from app.models.credit_score import CreditScore
from app.models.loan_review import LoanReview
from app.models.repayment import Repayment
from app.services.email_service import send_loan_status_email
from app.services.credit_score_service import CreditScoreService
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta
import os
from . import underwriter_bp

def calculate_emi(principal, annual_rate, tenure_months):
    """Calculate monthly EMI using reducing balance method"""
    monthly_rate = annual_rate / (12 * 100)  # Convert annual % to monthly decimal
    
    if monthly_rate == 0:
        return principal / tenure_months
    
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)

def generate_repayment_schedule(loan):
    """Generate monthly repayment schedule for an approved loan"""
    monthly_emi = calculate_emi(loan.loan_amount, loan.interest_rate, loan.loan_term_months)
    approval_date = loan.approval_date or datetime.utcnow()
    
    for month_num in range(1, loan.loan_term_months + 1):
        # Calculate due date as end of month
        due_date = approval_date + relativedelta(months=month_num)
        # Set to last day of month
        next_month = due_date.replace(day=1) + relativedelta(months=1)
        due_date = (next_month - timedelta(days=1)).date()
        
        repayment = Repayment(
            loan_id=loan.id,
            month_number=month_num,
            due_date=due_date,
            amount=monthly_emi,
            is_paid=False,
            is_verified=False
        )
        db.session.add(repayment)

@underwriter_bp.route('/loans/pending', methods=['GET'])
@jwt_required()
def get_pending_loans():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Get all submitted/under_review loans (not approved or rejected globally)
    loans = Loan.query.filter(Loan.status.in_(['submitted', 'under_review'])).all()
    result = []
    
    for loan in loans:
        # Skip if loan is already approved (by anyone)
        if loan.status == 'approved':
            continue
            
        # Check if current underwriter has already reviewed this loan
        my_review = LoanReview.query.filter_by(
            loan_id=loan.id,
            underwriter_id=user_id
        ).first()
        
        # Skip if already reviewed (approved or rejected) by this underwriter
        if my_review:
            continue
        
        loan_dict = loan.to_dict()
        applicant = User.query.get(loan.applicant_id)
        credit_score = CreditScore.query.filter_by(user_id=loan.applicant_id).first()
        
        # Get all reviews for this loan
        reviews = LoanReview.query.filter_by(loan_id=loan.id).all()
        
        loan_dict['applicant_name'] = applicant.full_name
        loan_dict['applicant_email'] = applicant.email
        loan_dict['applicant_phone'] = applicant.mobile_number
        loan_dict['credit_score'] = credit_score.to_dict() if credit_score else None
        loan_dict['reviews'] = [review.to_dict() for review in reviews]
        loan_dict['reviews_count'] = len([r for r in reviews if r.status == 'approved'])
        loan_dict['rejections_count'] = len([r for r in reviews if r.status == 'rejected'])
        
        result.append(loan_dict)
    
    return jsonify(result), 200

@underwriter_bp.route('/loans/approved', methods=['GET'])
@jwt_required()
def get_approved_loans():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Get approved loans reviewed by this underwriter
    my_approvals = LoanReview.query.filter_by(
        underwriter_id=user_id,
        status='approved'
    ).all()
    
    result = []
    for review in my_approvals:
        loan = Loan.query.get(review.loan_id)
        if not loan:
            continue
            
        loan_dict = loan.to_dict()
        applicant = User.query.get(loan.applicant_id)
        credit_score = CreditScore.query.filter_by(user_id=loan.applicant_id).first()
        
        loan_dict['applicant_name'] = applicant.full_name
        loan_dict['applicant_email'] = applicant.email
        loan_dict['applicant_phone'] = applicant.mobile_number
        loan_dict['credit_score'] = credit_score.to_dict() if credit_score else None
        loan_dict['my_review'] = review.to_dict()
        
        result.append(loan_dict)
    
    return jsonify(result), 200

@underwriter_bp.route('/loans/<int:loan_id>', methods=['GET'])
@jwt_required()
def get_loan_details(loan_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    loan = Loan.query.get(loan_id)
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404
    
    applicant = User.query.get(loan.applicant_id)
    
    # Get all documents for the applicant (both loan-specific and general)
    loan_documents = Document.query.filter_by(loan_id=loan_id).all()
    user_documents = Document.query.filter_by(user_id=applicant.id, loan_id=None).all()
    all_documents = loan_documents + user_documents
    
    assets = Asset.query.filter_by(loan_id=loan_id).all()
    credit_score = CreditScore.query.filter_by(user_id=loan.applicant_id).first()
    
    # Get all reviews for this loan
    reviews = LoanReview.query.filter_by(loan_id=loan_id).all()
    
    # Get repayment schedule for approved loans
    repayments = Repayment.query.filter_by(loan_id=loan_id).order_by(Repayment.month_number).all()
    
    return jsonify({
        'loan': loan.to_dict(),
        'applicant': {
            **applicant.to_dict(),
            'mobile_number': applicant.mobile_number,
            'email': applicant.email
        },
        'documents': [doc.to_dict() for doc in all_documents],
        'assets': [asset.to_dict() for asset in assets],
        'credit_score': credit_score.to_dict() if credit_score else None,
        'reviews': [review.to_dict() for review in reviews],
        'repayments': [repayment.to_dict() for repayment in repayments]
    }), 200

@underwriter_bp.route('/loans/<int:loan_id>/review', methods=['POST'])
@jwt_required()
def review_loan(loan_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    review_status = data.get('status')  # 'approved' or 'rejected'
    rejection_reason = data.get('rejection_reason')
    interest_rate = data.get('interest_rate')
    
    loan = Loan.query.get(loan_id)
    if not loan:
        return jsonify({'error': 'Loan not found'}), 404
    
    # Check if underwriter already reviewed this loan
    existing_review = LoanReview.query.filter_by(
        loan_id=loan_id,
        underwriter_id=user_id
    ).first()
    
    if existing_review:
        return jsonify({'error': 'You have already reviewed this loan'}), 400
    
    # Update loan status FIRST before creating review record
    if review_status == 'approved':
        # Check if this is first approval - if so, approve the loan
        # Count approvals BEFORE adding current review
        other_approvals = LoanReview.query.filter_by(
            loan_id=loan_id,
            status='approved'
        ).count()
        
        if other_approvals == 0:  # First approval
            loan.status = 'approved'
            loan.reviewed_by = user_id
            loan.review_date = datetime.utcnow()
            loan.approval_date = datetime.utcnow()
            loan.interest_rate = interest_rate
        else:
            # Already approved by someone else, just set to under_review
            loan.status = 'under_review'
    elif review_status == 'rejected':
        # Keep status as submitted or rejected, don't auto-reject for all
        if loan.status != 'approved':  # Don't change if already approved
            loan.status = 'under_review'
        loan.rejection_reason = rejection_reason
    
    # Create loan review record AFTER updating loan status
    loan_review = LoanReview(
        loan_id=loan_id,
        underwriter_id=user_id,
        status=review_status,
        rejection_reason=rejection_reason if review_status == 'rejected' else None,
        interest_rate=interest_rate if review_status == 'approved' else None
    )
    db.session.add(loan_review)
    
    # Commit all changes
    db.session.commit()
    
    # Generate repayment schedule if approved for the first time
    if review_status == 'approved' and loan.status == 'approved':
        generate_repayment_schedule(loan)
        db.session.commit()
        
        # Send approval email
        applicant = User.query.get(loan.applicant_id)
        send_loan_status_email(applicant.email, loan, 'approved')
    
    return jsonify({
        'loan': loan.to_dict(),
        'review': loan_review.to_dict()
    }), 200

@underwriter_bp.route('/documents/<int:document_id>/verify', methods=['POST'])
@jwt_required()
def verify_document(document_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    is_verified = data.get('is_verified')
    rejection_reason = data.get('rejection_reason')
    
    document = Document.query.get(document_id)
    if not document:
        return jsonify({'error': 'Document not found'}), 404
    
    document.is_verified = is_verified
    document.verified_by = user_id
    document.verified_at = datetime.utcnow()
    
    if not is_verified:
        document.rejection_reason = rejection_reason
    
    db.session.commit()
    
    return jsonify(document.to_dict()), 200

@underwriter_bp.route('/repayments/<int:repayment_id>/verify', methods=['POST'])
@jwt_required()
def verify_repayment(repayment_id):
    """Verify repayment as underwriter"""
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    from app.models.repayment import Repayment
    repayment = Repayment.query.get(repayment_id)
    
    if not repayment:
        return jsonify({'error': 'Repayment not found'}), 404
    
    if not repayment.is_paid:
        return jsonify({'error': 'Repayment not marked as paid yet'}), 400
    
    if repayment.is_verified:
        return jsonify({'error': 'Repayment already verified'}), 400
    
    data = request.get_json()
    is_approved = data.get('is_verified', True)
    
    if is_approved:
        repayment.is_verified = True
        repayment.verified_by = user_id
        repayment.verified_at = datetime.utcnow()
    else:
        # If rejected, reset the payment
        repayment.is_paid = False
        repayment.paid_date = None
    
    db.session.commit()
    
    # Update credit score after verification
    if is_approved:
        loan = Loan.query.get(repayment.loan_id)
        if loan:
            try:
                updated_score = CreditScoreService.update_credit_score(loan.applicant_id)
                print(f"Credit score updated for user {loan.applicant_id}: {updated_score}")
            except Exception as e:
                print(f"Error updating credit score: {str(e)}")
                # Don't fail the verification if credit score update fails
    
    return jsonify(repayment.to_dict()), 200

@underwriter_bp.route('/repayments/<int:repayment_id>/proof', methods=['GET'])
def get_repayment_proof(repayment_id):
    """Serve repayment proof file"""
    try:
        from app.models.repayment import Repayment
        
        repayment = Repayment.query.get(repayment_id)
        
        if not repayment:
            return jsonify({'error': 'Repayment not found'}), 404
        
        if not repayment.payment_proof_path:
            return jsonify({'error': 'No payment proof available'}), 404
        
        # Get absolute path to uploads folder
        uploads_dir = os.path.abspath(current_app.config['UPLOAD_FOLDER'])
        
        # Remove leading /uploads/ from the path since send_from_directory starts from upload_folder
        file_path = repayment.payment_proof_path.replace('/uploads/', '')
        
        # Normalize path separators to forward slashes for send_from_directory
        file_path_normalized = file_path.replace('\\', '/')
        
        # Ensure the file exists
        full_path = os.path.join(uploads_dir, file_path)
        if not os.path.exists(full_path):
            return jsonify({'error': f'File not found on server: {file_path}'}), 404
        
        current_app.logger.info(f"Serving repayment proof: {file_path_normalized}")
        
        # Extract filename from path
        filename = os.path.basename(file_path)
        
        # Use send_from_directory to serve the file
        return send_from_directory(
            uploads_dir,
            file_path_normalized,
            as_attachment=False,
            download_name=filename
        )
    except Exception as e:
        current_app.logger.error(f"Error serving repayment proof: {str(e)}")
        return jsonify({'error': str(e)}), 500

@underwriter_bp.route('/assets/<int:asset_id>/verify', methods=['POST'])
@jwt_required()
def verify_asset(asset_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    data = request.get_json()
    is_verified = data.get('is_verified')
    
    asset = Asset.query.get(asset_id)
    if not asset:
        return jsonify({'error': 'Asset not found'}), 404
    
    asset.is_verified = is_verified
    asset.verified_by = user_id
    asset.verified_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify(asset.to_dict()), 200

@underwriter_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Get counts
    pending_review = Loan.query.filter_by(status='submitted').count()
    
    # Count only loans reviewed by this underwriter
    approved_today = LoanReview.query.filter(
        LoanReview.underwriter_id == user_id,
        LoanReview.status == 'approved',
        LoanReview.review_date >= datetime.utcnow().date()
    ).count()
    
    rejected_today = LoanReview.query.filter(
        LoanReview.underwriter_id == user_id,
        LoanReview.status == 'rejected',
        LoanReview.review_date >= datetime.utcnow().date()
    ).count()
    
    # Get recent applications
    recent_applications = Loan.query.filter_by(status='submitted')\
        .order_by(Loan.application_date.desc())\
        .limit(10)\
        .all()
    
    result = []
    for loan in recent_applications:
        applicant = User.query.get(loan.applicant_id)
        credit_score = CreditScore.query.filter_by(user_id=loan.applicant_id).first()
        
        result.append({
            'loan_id': loan.id,
            'applicant_name': applicant.full_name,
            'amount': float(loan.loan_amount),
            'application_date': loan.application_date.isoformat(),
            'credit_score': credit_score.score if credit_score else None
        })
    
    # Calculate performance metrics for this underwriter
    from datetime import timedelta
    week_ago = datetime.utcnow() - timedelta(days=7)
    
    # Reviews this week
    reviews_this_week = Loan.query.filter(
        Loan.reviewed_by == user_id,
        Loan.review_date >= week_ago
    ).count()
    
    # Calculate average review time (simplified - in hours)
    reviewed_loans = Loan.query.filter(
        Loan.reviewed_by == user_id,
        Loan.review_date.isnot(None),
        Loan.application_date.isnot(None)
    ).all()
    
    if reviewed_loans:
        total_hours = 0
        for loan in reviewed_loans:
            if loan.review_date and loan.application_date:
                delta = loan.review_date - loan.application_date
                total_hours += delta.total_seconds() / 3600
        avg_review_time = total_hours / len(reviewed_loans)
        avg_review_time_str = f"{avg_review_time:.1f}h"
    else:
        avg_review_time_str = "0h"
    
    # Calculate approval rate
    total_reviewed = Loan.query.filter(Loan.reviewed_by == user_id).count()
    if total_reviewed > 0:
        approved = Loan.query.filter(
            Loan.reviewed_by == user_id,
            Loan.status == 'approved'
        ).count()
        approval_rate = f"{(approved / total_reviewed * 100):.0f}%"
    else:
        approval_rate = "0%"
    
    # Quality score (simplified - could be based on various factors)
    quality_score = "0"
    if total_reviewed > 0:
        # Simple quality score based on reviews done
        if total_reviewed >= 50:
            quality_score = "5.0"
        elif total_reviewed >= 20:
            quality_score = "4.5"
        elif total_reviewed >= 10:
            quality_score = "4.0"
        elif total_reviewed >= 5:
            quality_score = "3.5"
        else:
            quality_score = f"{2.5 + (total_reviewed * 0.2):.1f}"
    
    return jsonify({
        'pending_review': pending_review,
        'approved_today': approved_today,
        'rejected_today': rejected_today,
        'recent_applications': result,
        'performance': {
            'reviews_this_week': reviews_this_week,
            'avg_review_time': avg_review_time_str,
            'approval_rate': approval_rate,
            'quality_score': quality_score
        }
    }), 200

@underwriter_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_underwriter_stats():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role.name != 'underwriter':
        return jsonify({'error': 'Unauthorized'}), 403
    
    # Get total reviews
    total_reviews = LoanReview.query.filter_by(underwriter_id=user_id).count()
    
    # Get total approvals
    total_approvals = LoanReview.query.filter_by(
        underwriter_id=user_id,
        status='approved'
    ).count()
    
    # Get total rejections
    total_rejections = LoanReview.query.filter_by(
        underwriter_id=user_id,
        status='rejected'
    ).count()
    
    # Calculate approval rate
    approval_rate = f"{(total_approvals / total_reviews * 100):.0f}%" if total_reviews > 0 else "0%"
    
    # Calculate average review time
    reviewed_loans = Loan.query.filter(
        Loan.reviewed_by == user_id,
        Loan.review_date.isnot(None),
        Loan.application_date.isnot(None)
    ).all()
    
    if reviewed_loans:
        total_hours = 0
        for loan in reviewed_loans:
            if loan.review_date and loan.application_date:
                delta = loan.review_date - loan.application_date
                total_hours += delta.total_seconds() / 3600
        avg_review_time = total_hours / len(reviewed_loans)
        avg_review_time_str = f"{avg_review_time:.1f}h"
    else:
        avg_review_time_str = "0h"
    
    # Reviews this week
    week_ago = datetime.utcnow() - timedelta(days=7)
    reviews_this_week = LoanReview.query.filter(
        LoanReview.underwriter_id == user_id,
        LoanReview.review_date >= week_ago
    ).count()
    
    # Reviews this month
    month_ago = datetime.utcnow() - timedelta(days=30)
    reviews_this_month = LoanReview.query.filter(
        LoanReview.underwriter_id == user_id,
        LoanReview.review_date >= month_ago
    ).count()
    
    return jsonify({
        'total_reviews': total_reviews,
        'total_approvals': total_approvals,
        'total_rejections': total_rejections,
        'approval_rate': approval_rate,
        'avg_review_time': avg_review_time_str,
        'reviews_this_week': reviews_this_week,
        'reviews_this_month': reviews_this_month
    }), 200
