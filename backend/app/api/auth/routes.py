from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.extensions import db
from app.models.user import User
from app.models.role import Role
from app.models.notification import Notification
from app.models.credit_score import CreditScore
from app.services.auth_service import generate_otp, verify_otp, send_otp_sms, send_otp_email, validate_bank_credentials
from datetime import datetime, timedelta
import re
import bcrypt

from app.api.auth import auth_bp


# Store OTPs temporarily (in production, use Redis)
otp_storage = {}

@auth_bp.route('/send-otp', methods=['POST'])
def send_otp():
    data = request.get_json()
    email = data.get('email')
    purpose = data.get('purpose', 'login') # login or registration
    role = data.get('role', 'applicant') # optional role check for login
    
    if not email:
        return jsonify({'error': 'Email is required'}), 400
    
    if purpose == 'login':
        # Check if user exists
        user = User.query.filter_by(email=email).first()
        if not user:
             return jsonify({'error': 'No account found with this email. Please register first.'}), 404
        
        # Optional: Check role if provided
        # if role and user.role != role:
        #    return jsonify({'error': f'Account exists but not as {role}'}), 403

    # Generate OTP
    otp = generate_otp()
    otp_storage[email] = {
        'otp': otp,
        'expires_at': datetime.utcnow() + timedelta(minutes=current_app.config['OTP_EXPIRY_MINUTES'])
    }
    
    # Send OTP via Email
    success = send_otp_email(email, otp)
    
    if success:
        return jsonify({'message': 'OTP sent successfully'}), 200
    else:
        # For demo purposes, print OTP to console if email fails
        print(f"DEMO MODE: OTP for {email} is {otp}")
        return jsonify({'message': 'OTP sent (check server logs)'}), 200

@auth_bp.route('/verify-otp', methods=['POST'])
def verify_otp_route():
    data = request.get_json()
    email = data.get('email')
    otp = data.get('otp')
    role = data.get('role', 'applicant')
    
    if not email or not otp:
        return jsonify({'error': 'Email and OTP required'}), 400
    
    # Verify OTP
    stored_data = otp_storage.get(email)
    
    if not stored_data:
        return jsonify({'error': 'No OTP sent to this email or OTP expired'}), 400
        
    if stored_data['otp'] != otp:
        return jsonify({'error': 'Invalid OTP'}), 400
    
    if datetime.utcnow() > stored_data['expires_at']:
        return jsonify({'error': 'OTP expired'}), 400
    
    # Check if user exists
    user = User.query.filter_by(email=email).first()
    
    if not user:
        # For first-time users, we'll return flag for registration
        return jsonify({
            'message': 'OTP verified',
            'is_new_user': True,
            'email': email
        }), 200
    else:
        # Generate JWT token
        access_token = create_access_token(
            identity=str(user.id),
            expires_delta=timedelta(days=1)
        )
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': user.to_dict()
        }), 200

@auth_bp.route('/underwriter-login', methods=['POST'])
def underwriter_login():
    data = request.get_json()
    branch_code = data.get('branch_code')
    employee_id = data.get('employee_id')
    password = data.get('password')
    
    if not branch_code or not employee_id or not password:
        return jsonify({'error': 'Branch Code, Employee ID and Password are required'}), 400

    # Find user by employee_id and branch_code
    user = User.query.filter_by(employee_id=employee_id, branch_code=branch_code).first()
    
    # Check if user exists and has underwriter role
    if not user or user.role.name != 'underwriter':
        return jsonify({'error': 'Invalid credentials'}), 401
    
    # Verify password (assuming simple check for demo or hash check)
    # In production use bcrypt.checkpw
    if user.password_hash:
        if not bcrypt.checkpw(password.encode('utf-8'), user.password_hash.encode('utf-8')):
             return jsonify({'error': 'Invalid password'}), 401
    else:
         # Fallback for unhashed passwords (not recommended for production)
         if password != 'password123': # Default/seed password
             return jsonify({'error': 'Invalid password'}), 401

    # Generate Token
    access_token = create_access_token(identity=str(user.id), expires_delta=timedelta(days=1))
    
    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    mobile_number = data.get('mobile_number')
    email = data.get('email')
    full_name = data.get('full_name')
    password = data.get('password')
    role_name = data.get('role', 'applicant')
    branch_code = data.get('branch_code')
    employee_id = data.get('employee_id')
    
    # Validate required fields
    if not all([mobile_number, email, full_name]):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Check if user exists
    if User.query.filter_by(mobile_number=mobile_number).first():
        return jsonify({'error': 'Mobile number already registered'}), 400
    
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 400
    
    # Get role
    role = Role.query.filter_by(name=role_name).first()
    if not role:
        return jsonify({'error': 'Invalid role'}), 400
    
    # Create user
    user = User(
        mobile_number=mobile_number,
        email=email,
        full_name=full_name,
        role_id=role.id,
        branch_code=branch_code,
        employee_id=employee_id
    )
    
    if password:
        user.set_password(password)
    
    db.session.add(user)
    db.session.commit()
    
    # Initialize credit score for applicants with No History (-1)
    if role_name == 'applicant':
        credit_score = CreditScore(
            user_id=user.id,
            score=-1,  # No History
            bureau='Internal',
            last_updated=datetime.utcnow()
        )
        db.session.add(credit_score)
        db.session.commit()
    
    # Generate JWT token
    access_token = create_access_token(
        identity=str(user.id),
        expires_delta=timedelta(days=1)
    )
    
    return jsonify({
        'message': 'Registration successful',
        'access_token': access_token,
        'user': user.to_dict()
    }), 201

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    return jsonify(user.to_dict()), 200

@auth_bp.route('/underwriter/validate', methods=['POST'])
def validate_underwriter():
    data = request.get_json()
    branch_code = data.get('branch_code')
    employee_id = data.get('employee_id')
    
    # In production, validate against bank's database
    # For now, mock validation
    if branch_code and employee_id:
        return jsonify({'valid': True}), 200
    
    return jsonify({'valid': False, 'error': 'Invalid credentials'}), 400