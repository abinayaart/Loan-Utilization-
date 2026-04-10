from app.extensions import db
from datetime import datetime

class Loan(db.Model):
    __tablename__ = 'loans'
    
    id = db.Column(db.Integer, primary_key=True)
    applicant_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    loan_amount = db.Column(db.Numeric(15, 2), nullable=False)
    loan_purpose = db.Column(db.Text, nullable=False)
    loan_term_months = db.Column(db.Integer, nullable=False)
    interest_rate = db.Column(db.Numeric(5, 2))
    status = db.Column(db.Enum('draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed'), default='draft')
    application_date = db.Column(db.DateTime, default=datetime.utcnow)
    review_date = db.Column(db.DateTime)
    approval_date = db.Column(db.DateTime)
    rejection_reason = db.Column(db.Text)
    reviewed_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    documents = db.relationship('Document', backref='loan', lazy=True)
    assets = db.relationship('Asset', backref='loan', lazy=True)
    reviewer = db.relationship('User', foreign_keys=[reviewed_by], backref='reviewed_loans')
    
    def to_dict(self):
        return {
            'id': self.id,
            'applicant_id': self.applicant_id,
            'loan_amount': float(self.loan_amount),
            'loan_purpose': self.loan_purpose,
            'loan_term_months': self.loan_term_months,
            'interest_rate': float(self.interest_rate) if self.interest_rate else None,
            'status': self.status,
            'application_date': self.application_date.isoformat() if self.application_date else None,
            'review_date': self.review_date.isoformat() if self.review_date else None,
            'approval_date': self.approval_date.isoformat() if self.approval_date else None,
            'rejection_reason': self.rejection_reason
        }