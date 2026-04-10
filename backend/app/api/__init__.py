from flask import Blueprint

api_bp = Blueprint('api', __name__)

from app.api.auth import auth_bp
from app.api.applicant import applicant_bp
from app.api.underwriter import underwriter_bp
from app.api.documents import documents_bp

api_bp.register_blueprint(auth_bp, url_prefix='/auth')
api_bp.register_blueprint(applicant_bp, url_prefix='/applicant')
api_bp.register_blueprint(underwriter_bp, url_prefix='/underwriter')
api_bp.register_blueprint(documents_bp, url_prefix='/documents')