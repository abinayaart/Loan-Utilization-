from app.extensions import db
from datetime import datetime

class LoanReview(db.Model):
    __tablename__ = 'loan_reviews'
    
    id = db.Column(db.Integer, primary_key=True)
    loan_id = db.Column(db.Integer, db.ForeignKey('loans.id'), nullable=False)
    underwriter_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    status = db.Column(db.Enum('approved', 'rejected'), nullable=False)
    rejection_reason = db.Column(db.Text)
    interest_rate = db.Column(db.Numeric(5, 2))
    review_date = db.Column(db.DateTime, default=datetime.utcnow)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    loan = db.relationship('Loan', backref='reviews')
    underwriter = db.relationship('User', foreign_keys=[underwriter_id], backref='loan_reviews')
    
    def to_dict(self):
        return {
            'id': self.id,
            'loan_id': self.loan_id,
            'underwriter_id': self.underwriter_id,
            'underwriter_name': self.underwriter.full_name if self.underwriter else None,
            'status': self.status,
            'rejection_reason': self.rejection_reason,
            'interest_rate': float(self.interest_rate) if self.interest_rate else None,
            'review_date': self.review_date.isoformat() if self.review_date else None
        }
