from functools import wraps
from flask import request, jsonify, current_app
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from app.models.user import User
import time
from typing import Callable

def token_required(f: Callable) -> Callable:
    """Decorator to require valid JWT token"""
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({
                'error': 'Authentication required',
                'message': str(e)
            }), 401
    return decorated

def role_required(*roles: str) -> Callable:
    """Decorator to require specific user role"""
    def decorator(f: Callable) -> Callable:
        @wraps(f)
        def decorated_function(*args, **kwargs):
            try:
                verify_jwt_in_request()
                user_id = int(get_jwt_identity())
                user = User.query.get(user_id)
                
                if not user:
                    return jsonify({'error': 'User not found'}), 404
                
                if not user.is_active:
                    return jsonify({'error': 'Account is deactivated'}), 403
                
                if user.role.name not in roles:
                    return jsonify({
                        'error': 'Insufficient permissions',
                        'required_roles': roles,
                        'user_role': user.role.name
                    }), 403
                
                # Add user to request context
                request.user = user
                return f(*args, **kwargs)
                
            except Exception as e:
                return jsonify({'error': str(e)}), 401
        return decorated_function
    return decorator

def underwriter_required(f: Callable) -> Callable:
    """Decorator for underwriter-only routes"""
    return role_required('underwriter')(f)

def applicant_required(f: Callable) -> Callable:
    """Decorator for applicant-only routes"""
    return role_required('applicant')(f)

def rate_limit(max_requests: int = 100, window_seconds: int = 3600) -> Callable:
    """Rate limiting decorator"""
    def decorator(f: Callable) -> Callable:
        @wraps(f)
        def decorated_function(*args, **kwargs):
            # Get client identifier (IP or user ID if authenticated)
            try:
                verify_jwt_in_request(optional=True)
                user_id = get_jwt_identity()
                if user_id:
                    user_id = int(user_id)
                client_id = str(user_id) if user_id else request.remote_addr
            except:
                client_id = request.remote_addr
            
            # In production, use Redis for rate limiting
            # This is a simple in-memory implementation
            if not hasattr(current_app, 'rate_limit_cache'):
                current_app.rate_limit_cache = {}
            
            cache = current_app.rate_limit_cache
            current_time = time.time()
            
            # Clean old entries
            cache = {k: v for k, v in cache.items() 
                    if v['reset_time'] > current_time}
            current_app.rate_limit_cache = cache
            
            if client_id not in cache:
                cache[client_id] = {
                    'count': 1,
                    'reset_time': current_time + window_seconds
                }
            else:
                if current_time > cache[client_id]['reset_time']:
                    cache[client_id] = {
                        'count': 1,
                        'reset_time': current_time + window_seconds
                    }
                else:
                    cache[client_id]['count'] += 1
                    
                    if cache[client_id]['count'] > max_requests:
                        reset_in = int(cache[client_id]['reset_time'] - current_time)
                        return jsonify({
                            'error': 'Rate limit exceeded',
                            'message': f'Too many requests. Try again in {reset_in} seconds.',
                            'reset_in': reset_in,
                            'limit': max_requests,
                            'window': window_seconds
                        }), 429
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def validate_content_type(expected_type: str = 'application/json') -> Callable:
    """Validate request content type"""
    def decorator(f: Callable) -> Callable:
        @wraps(f)
        def decorated_function(*args, **kwargs):
            content_type = request.headers.get('Content-Type', '').split(';')[0]
            
            if content_type != expected_type:
                return jsonify({
                    'error': f'Invalid Content-Type',
                    'expected': expected_type,
                    'received': content_type
                }), 415
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

def log_request(f: Callable) -> Callable:
    """Log incoming requests"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Log request details
        current_app.logger.info(f"Request: {request.method} {request.path}")
        current_app.logger.info(f"Headers: {dict(request.headers)}")
        current_app.logger.info(f"Remote Addr: {request.remote_addr}")
        
        if request.is_json:
            # Don't log sensitive data
            safe_data = request.get_json().copy()
            if 'password' in safe_data:
                safe_data['password'] = '********'
            if 'otp' in safe_data:
                safe_data['otp'] = '******'
            current_app.logger.info(f"Body: {safe_data}")
        
        return f(*args, **kwargs)
    return decorated_function

def audit_trail(f: Callable) -> Callable:
    """Create audit trail for sensitive operations"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        response = f(*args, **kwargs)
        
        # Log audit information
        try:
            verify_jwt_in_request(optional=True)
            user_id = int(get_jwt_identity())
            
            audit_data = {
                'user_id': user_id,
                'method': request.method,
                'path': request.path,
                'timestamp': time.time(),
                'ip_address': request.remote_addr,
                'user_agent': request.headers.get('User-Agent')
            }
            
            # In production, save to database or external logging service
            current_app.logger.info(f"AUDIT: {audit_data}")
            
        except Exception as e:
            current_app.logger.error(f"Audit trail error: {str(e)}")
        
        return response
    return decorated_function