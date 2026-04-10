from app.extensions import db
from datetime import datetime
import bcrypt

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    mobile_number = db.Column(db.String(15), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    password_hash = db.Column(db.String(128))
    role_id = db.Column(db.Integer, db.ForeignKey('roles.id'), nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)
    branch_code = db.Column(db.String(50))  # For underwriters
    employee_id = db.Column(db.String(50))  # For underwriters
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    role = db.relationship('Role', backref='users')
    loan_applications = db.relationship('Loan', foreign_keys='Loan.applicant_id', backref='applicant', lazy=True)
    documents = db.relationship('Document', foreign_keys='Document.user_id', backref='user', lazy=True)
    assets = db.relationship('Asset', foreign_keys='Asset.user_id', backref='user', lazy=True)
    credit_score = db.relationship('CreditScore', backref='user', uselist=False)
    
    def set_password(self, password):
        salt = bcrypt.gensalt()
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')
    
    def check_password(self, password):
        if self.password_hash:
            return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))
        return False
    
    def to_dict(self):
        return {
            'id': self.id,
            'mobile_number': self.mobile_number,
            'email': self.email,
            'full_name': self.full_name,
            'role': self.role.name if self.role else None,
            'is_verified': self.is_verified,
            'branch_code': self.branch_code
        }