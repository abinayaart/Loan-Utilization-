from flask import current_app
from flask_mail import Message
from app.extensions import mail
from app.models.notification import Notification
from app.extensions import db
from datetime import datetime

def send_email(recipient, subject, body, user_id=None):
    """Send email using Flask-Mail"""
    try:
        print(f"--------------------------------------------------")
        print(f"DEBUG: Attempting to send email to {recipient}")
        print(f"DEBUG: MAIL_SERVER={current_app.config['MAIL_SERVER']}")
        print(f"DEBUG: MAIL_PORT={current_app.config['MAIL_PORT']}")
        print(f"DEBUG: MAIL_USE_TLS={current_app.config['MAIL_USE_TLS']}")
        print(f"DEBUG: MAIL_USERNAME={current_app.config['MAIL_USERNAME']}")
        print(f"DEBUG: MAIL_DEFAULT_SENDER={current_app.config['MAIL_DEFAULT_SENDER']}")
        
        msg = Message(
            subject=subject,
            recipients=[recipient],
            body=body,
            sender=current_app.config['MAIL_DEFAULT_SENDER'] or current_app.config['MAIL_USERNAME']
        )
        mail.send(msg)
        print(f"DEBUG: Email sent successfully!")
        
        # Log notification
        notification = Notification(
            user_id=user_id,
            type='email',
            subject=subject,
            content=body,
            status='sent',
            sent_at=datetime.utcnow()
        )
        db.session.add(notification)
        db.session.commit()
        
        return True
    except Exception as e:
        # Log failed notification
        try:
            notification = Notification(
                user_id=user_id,
                type='email',
                subject=subject,
                content=body,
                status='failed',
                error_message=str(e)
            )
            db.session.add(notification)
            db.session.commit()
        except:
            pass  # Don't let notification logging break the flow
        
        print(f"Failed to send email: {str(e)}")
        return False

def send_loan_application_email(recipient_email, loan, status='submitted'):
    """Send loan application status email"""
    if status == 'submitted':
        subject = "Loan Application Submitted Successfully"
        body = f"""
        Dear Applicant,
        
        Your loan application for ₹{loan.loan_amount} has been successfully submitted.
        
        Application Details:
        - Application ID: {loan.id}
        - Amount: ₹{loan.loan_amount}
        - Purpose: {loan.loan_purpose}
        - Term: {loan.loan_term_months} months
        - Application Date: {loan.application_date.strftime('%d-%m-%Y')}
        
        Our underwriting team will review your application and documents shortly.
        You will receive another notification once the review is complete.
        
        Thank you for choosing Microfinance.
        
        Best regards,
        Microfinance Team
        """
    else:
        subject = "Loan Application Update"
        body = f"""
        Dear Applicant,
        
        Your loan application status has been updated.
        
        Current Status: {status}
        
        Thank you for choosing Microfinance.
        
        Best regards,
        Microfinance Team
        """
    
    return send_email(recipient_email, subject, body, user_id=loan.applicant_id)

def send_loan_status_email(recipient_email, loan, status):
    """Send loan approval/rejection email"""
    if status == 'approved':
        subject = "Congratulations! Your Loan Has Been Approved"
        body = f"""
        Dear Applicant,
        
        We are pleased to inform you that your loan application has been APPROVED!
        
        Approved Loan Details:
        - Application ID: {loan.id}
        - Amount: ₹{loan.loan_amount}
        - Interest Rate: {loan.interest_rate}%
        - Term: {loan.loan_term_months} months
        
        The loan amount will be disbursed to your registered bank account within 2-3 business days.
        
        Thank you for choosing Microfinance.
        
        Best regards,
        Microfinance Team
        """
    elif status == 'rejected':
        body = f"""
        Dear Applicant,
        
        We regret to inform you that your loan application has been rejected.
        
        Application ID: {loan.id}
        Reason: {loan.rejection_reason or 'Does not meet our current criteria'}
        
        You can apply again after 3 months or contact our support for more information.
        
        Thank you for your interest in Microfinance.
        
        Best regards,
        Microfinance Team
        """
        subject = "Update on Your Loan Application"
    else:
        subject = f"Loan Application Status Update: {status}"
        body = f"""
        Dear Applicant,
        
        Your loan application status has been updated to: {status}
        
        Application ID: {loan.id}
        
        Thank you for choosing Microfinance.
        
        Best regards,
        Microfinance Team
        """
    
    return send_email(recipient_email, subject, body, user_id=loan.applicant_id)

def send_document_request_email(recipient_email, loan_id, missing_documents, user_id=None):
    """Send email requesting missing documents"""
    subject = "Action Required: Additional Documents Needed"
    
    doc_list = "\n".join([f"- {doc}" for doc in missing_documents])
    
    body = f"""
    Dear Applicant,
    
    We need additional documents to process your loan application (ID: {loan_id}).
    
    Please upload the following documents:
    {doc_list}
    
    Log in to your Microfinance account to upload these documents.
    
    Thank you for your cooperation.
    
    Best regards,
    Microfinance Team
    """
    
    return send_email(recipient_email, subject, body, user_id=user_id)