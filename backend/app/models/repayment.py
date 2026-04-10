from app.extensions import db
from datetime import datetime

class Repayment(db.Model):
    __tablename__ = 'repayments'
    
    id = db.Column(db.Integer, primary_key=True)
    loan_id = db.Column(db.Integer, db.ForeignKey('loans.id'), nullable=False)
    month_number = db.Column(db.Integer, nullable=False)  # 1, 2, 3, etc.
    due_date = db.Column(db.DateTime, nullable=False)
    amount = db.Column(db.Float, nullable=False)
    
    # Payment tracking
    is_paid = db.Column(db.Boolean, default=False)
    paid_date = db.Column(db.DateTime)
    payment_proof_path = db.Column(db.String(500))  # Document path
    
    # Verification by underwriter
    is_verified = db.Column(db.Boolean, default=False)
    verified_by = db.Column(db.Integer, db.ForeignKey('users.id'))
    verified_at = db.Column(db.DateTime)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    loan = db.relationship('Loan', backref='repayments')
    verifier = db.relationship('User', foreign_keys=[verified_by])
    
    def to_dict(self):
        return {
            'id': self.id,
            'loan_id': self.loan_id,
            'month_number': self.month_number,
            'due_date': self.due_date.isoformat() if self.due_date else None,
            'amount': self.amount,
            'is_paid': self.is_paid,
            'paid_date': self.paid_date.isoformat() if self.paid_date else None,
            'payment_proof_path': self.payment_proof_path,
            'is_verified': self.is_verified,
            'verified_by': self.verified_by,
            'verified_at': self.verified_at.isoformat() if self.verified_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
