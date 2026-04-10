"""
Initialize credit scores for all users with No History (-1)
Run this once to set up initial credit scores
"""
from app import create_app
from app.extensions import db
from app.models.user import User
from app.models.credit_score import CreditScore
from datetime import datetime

app = create_app()

def initialize_credit_scores():
    with app.app_context():
        print("Initializing credit scores for all users...\n")
        
        # Get all users with role 'applicant'
        from app.models.role import Role
        applicant_role = Role.query.filter_by(name='applicant').first()
        
        if not applicant_role:
            print("Error: Applicant role not found in database")
            return
        
        users = User.query.filter_by(role_id=applicant_role.id).all()
        
        if not users:
            print("No applicant users found in the system")
            return
        
        created_count = 0
        skipped_count = 0
        
        for user in users:
            # Check if user already has a credit score
            existing_score = CreditScore.query.filter_by(user_id=user.id).first()
            
            if existing_score:
                print(f"User {user.full_name} (ID: {user.id}) already has credit score: {existing_score.score}")
                skipped_count += 1
                continue
            
            # Create new credit score with -1 (No History)
            credit_score = CreditScore(
                user_id=user.id,
                score=-1,  # No History
                bureau='Internal',
                last_updated=datetime.utcnow()
            )
            db.session.add(credit_score)
            
            print(f"Created credit score for {user.full_name} (ID: {user.id}): NH (No History)")
            created_count += 1
        
        if created_count > 0:
            db.session.commit()
            print(f"\n✅ Successfully created {created_count} credit score(s)")
        
        if skipped_count > 0:
            print(f"ℹ️ Skipped {skipped_count} user(s) - already have credit scores")

if __name__ == '__main__':
    initialize_credit_scores()
