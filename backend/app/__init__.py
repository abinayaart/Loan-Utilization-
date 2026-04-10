from flask import Flask, jsonify
from flask_cors import CORS
from config import DevelopmentConfig, ProductionConfig, TestingConfig
import os

from app.extensions import db, mail, jwt, migrate
from app.api.auth import auth_bp
from app.api.applicant import applicant_bp
from app.api.underwriter import underwriter_bp
from app.api.documents import documents_bp
from app.api.users import users_bp
from app.middleware.error_handler import register_error_handlers

def create_app(config_object=None):
    app = Flask(__name__)
    
    # Load configuration
    if config_object:
        app.config.from_object(config_object)
    else:
        env = os.getenv('FLASK_ENV', 'development')
        if env == 'production':
            app.config.from_object(ProductionConfig)
        elif env == 'testing':
            app.config.from_object(TestingConfig)
        else:
            app.config.from_object(DevelopmentConfig)
    
    # Initialize extensions
    CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
    db.init_app(app)
    mail.init_app(app)
    jwt.init_app(app)
    migrate.init_app(app, db)
    
    # Register JWT error handlers
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'error': 'Token has expired',
            'message': 'Please login again'
        }), 401
    
    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({
            'error': 'Invalid token',
            'message': str(error)
        }), 422
    
    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({
            'error': 'Authorization required',
            'message': 'Request does not contain an access token'
        }), 401
    
    @jwt.revoked_token_loader
    def revoked_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'error': 'Token has been revoked',
            'message': 'Please login again'
        }), 401
    
    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(applicant_bp, url_prefix='/api/applicant')
    app.register_blueprint(underwriter_bp, url_prefix='/api/underwriter')
    app.register_blueprint(documents_bp, url_prefix='/api/documents')
    app.register_blueprint(users_bp, url_prefix='/api/users')
    
    # Register error handlers
    register_error_handlers(app)
    
    # Create upload folder
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    
    @app.route('/health')
    def health_check():
        return {'status': 'healthy'}, 200
    
    return app