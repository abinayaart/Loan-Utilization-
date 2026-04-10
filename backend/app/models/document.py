from app.extensions import db
from datetime import datetime

class Document(db.Model):
    __tablename__ = 'documents'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    loan_id = db.Column(db.Integer, db.ForeignKey('loans.id'))
    document_type = db.Column(db.Enum(
        'aadhaar', 'pan', 'passport', 'voter_id', 'driving_license',
        'utility_bill', 'rent_agreement', 'salary_slip', 'form16',
        'itr', 'bank_statement', 'financial_statement', 'gst_certificate',
        'employment_letter', 'business_proof', 'passport_photo', 'other'
    ), nullable=False)
    document_number = db.Column(db.String(100))
    file_path = db.Column(db.String(500), nullable=False)
    file_name = db.Column(db.String(255))
    file_size = db.Column(db.Integer)  # in bytes
    mime_type = db.Column(db.String(100))
    is_verified = db.Column(db.Boolean, default=False)
    verified_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    verified_at = db.Column(db.DateTime)
    rejection_reason = db.Column(db.Text)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    verifier = db.relationship('User', foreign_keys=[verified_by])
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'loan_id': self.loan_id,
            'document_type': self.document_type,
            'document_number': self.document_number,
            'file_name': self.file_name,
            'file_size': self.file_size,
            'mime_type': self.mime_type,
            'is_verified': self.is_verified,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None,
            'uploaded_at': self.uploaded_at.isoformat() if self.uploaded_at else None
        }