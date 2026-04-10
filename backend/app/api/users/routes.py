from flask import jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.api.users import users_bp
from app.models.user import User
from app.extensions import db

@users_bp.route('/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    """Get user details by ID"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'Not Found', 'message': 'User not found'}), 404
        
        # Return user data
        return jsonify({
            'id': user.id,
            'full_name': user.full_name,
            'email': user.email,
            'mobile_number': user.mobile_number,
            'is_verified': user.is_verified,
            'created_at': user.created_at.isoformat() if user.created_at else None,
            'role': user.role.name if user.role else None,
            'branch_code': user.branch_code
        }), 200
    except Exception as e:
        return jsonify({'error': 'Internal Server Error', 'message': str(e)}), 500
