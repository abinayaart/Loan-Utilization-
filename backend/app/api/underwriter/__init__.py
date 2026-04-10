from flask import Blueprint

underwriter_bp = Blueprint('underwriter', __name__)

from app.api.underwriter import routes