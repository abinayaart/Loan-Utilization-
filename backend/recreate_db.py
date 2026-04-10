"""
Script to recreate the database with updated schema
"""
from app import create_app
from app.extensions import db
from app.models.role import Role
from app.models.user import User
from app.models.loan import Loan
from app.models.document import Document
from app.models.asset import Asset
from app.models.credit_score import CreditScore
from app.models.notification import Notification

app = create_app()

def recreate_db():
    with app.app_context():
        print("Dropping all tables...")
        db.drop_all()
        
        print("Creating all tables with new schema...")
        db.create_all()
        
        print("Seeding roles...")
        roles = [
            Role(name='applicant', description='Loan applicant'),
            Role(name='underwriter', description='Bank underwriter')
        ]
        
        for role in roles:
            db.session.add(role)
        
        db.session.commit()
        print("Database recreated successfully with new schema!")
        print("Roles created: applicant, underwriter")

if __name__ == "__main__":
    recreate_db()
