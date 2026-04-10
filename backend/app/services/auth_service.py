import random
import requests
from datetime import datetime, timedelta

def generate_otp(length=6):
    """Generate a numeric OTP of specified length"""
    return ''.join([str(random.randint(0, 9)) for _ in range(length)])

def verify_otp(stored_otp, provided_otp, expiry_time):
    """Verify if OTP is valid and not expired"""
    if datetime.utcnow() > expiry_time:
        return False
    return stored_otp == provided_otp

def send_otp_sms(mobile_number, otp):
    """Send OTP via SMS (mock implementation)"""
    try:
        # In production, integrate with SMS gateway like Twilio, MSG91, etc.
        print(f"Sending OTP {otp} to {mobile_number}")
        
        # Mock successful send
        return True
    except Exception as e:
        print(f"Failed to send SMS: {str(e)}")
        return False

def send_otp_email(email, otp):
    """Send OTP via Email"""
    from app.services.email_service import send_email
    try:
        subject = "Your Login Verification OTP"
        body = f"Your verification code is: {otp}\n\nThis code will expire in 10 minutes."
        return send_email(email, subject, body)
    except Exception as e:
        print(f"Failed to send Email OTP: {str(e)}")
        return False

def validate_bank_credentials(branch_code, employee_id):
    """Validate bank credentials against bank's database"""
    # In production, this would call bank's API
    # Mock validation for demo
    valid_branches = ['BR001', 'BR002', 'BR003', 'BR004', 'BR005']
    valid_employees = ['EMP001', 'EMP002', 'EMP003', 'EMP004', 'EMP005']
    
    return branch_code in valid_branches and employee_id in valid_employees