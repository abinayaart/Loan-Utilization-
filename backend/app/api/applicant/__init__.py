from flask import Blueprint

applicant_bp = Blueprint('applicant', __name__)

from app.api.applicant import routes