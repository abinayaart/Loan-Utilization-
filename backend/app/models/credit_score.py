from app.extensions import db
from datetime import datetime

class CreditScore(db.Model):
    __tablename__ = 'credit_scores'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    score = db.Column(db.Integer, nullable=False)  # 300-900
    bureau = db.Column(db.String(50), default='CIBIL')
    last_updated = db.Column(db.DateTime, default=datetime.utcnow)
    next_update = db.Column(db.DateTime)
    
    def get_rating(self):
        if self.score == -1 or self.score <= 0:
            return 'No History'
        if self.score >= 750:
            return 'Excellent'
        elif self.score >= 700:
            return 'Good'
        elif self.score >= 650:
            return 'Fair'
        elif self.score >= 500:
            return 'Poor'
        else:
            return 'Very Poor'
    
    def to_dict(self):
        if self.score == -1 or self.score <= 0:
            return {
                'id': self.id,
                'user_id': self.user_id,
                'score': -1,
                'rating': 'No History',
                'bureau': self.bureau,
                'last_updated': self.last_updated.isoformat() if self.last_updated else None
            }
        
        return {
            'id': self.id,
            'user_id': self.user_id,
            'score': self.score,
            'rating': self.get_rating(),
            'bureau': self.bureau,
            'last_updated': self.last_updated.isoformat() if self.last_updated else None
        }