import requests
import random
from datetime import datetime, timedelta
from app.models.credit_score import CreditScore
from app.models.repayment import Repayment
from app.models.loan import Loan
from app.extensions import db

class CreditScoreService:
    """Service to fetch and manage credit scores"""
    
    # Mock API endpoints (replace with actual credit bureau APIs)
    CIBIL_API_URL = "https://api.cibil.com/v1/score"
    EXPERIAN_API_URL = "https://api.experian.com/v1/score"
    EQUIFAX_API_URL = "https://api.equifax.com/v1/score"
    
    @staticmethod
    def fetch_credit_score(pan_number, bureau='CIBIL'):
        """
        Fetch credit score from credit bureau
        In production, this would call actual credit bureau APIs
        """
        try:
            # Mock implementation - replace with actual API call
            # For demo purposes, generate random score between 300-900
            
            # Simulate API delay
            import time
            time.sleep(1)
            
            # Generate score based on PAN (consistent for same PAN)
            random.seed(pan_number)
            score = random.randint(300, 900)
            
            # Determine rating
            if score >= 750:
                rating = "Excellent"
            elif score >= 700:
                rating = "Fair"
            else:
                rating = "Poor"
            
            return {
                'score': score,
                'bureau': bureau,
                'rating': rating,
                'last_updated': datetime.utcnow().isoformat(),
                'next_update': (datetime.utcnow() + timedelta(days=30)).isoformat()
            }
            
        except Exception as e:
            print(f"Error fetching credit score: {str(e)}")
            return None
    
    @staticmethod
    def update_user_credit_score(user_id, pan_number=None):
        """Update credit score for a user"""
        try:
            # Fetch new score
            score_data = CreditScoreService.fetch_credit_score(pan_number)
            
            if not score_data:
                return None
            
            # Check if user already has a credit score
            credit_score = CreditScore.query.filter_by(user_id=user_id).first()
            
            if credit_score:
                # Update existing
                credit_score.score = score_data['score']
                credit_score.bureau = score_data['bureau']
                credit_score.last_updated = datetime.utcnow()
                credit_score.next_update = datetime.utcnow() + timedelta(days=30)
            else:
                # Create new
                credit_score = CreditScore(
                    user_id=user_id,
                    score=score_data['score'],
                    bureau=score_data['bureau'],
                    next_update=datetime.utcnow() + timedelta(days=30)
                )
                db.session.add(credit_score)
            
            db.session.commit()
            return credit_score
            
        except Exception as e:
            print(f"Error updating credit score: {str(e)}")
            return None
    
    @staticmethod
    def get_credit_score_rating(score):
        """Get rating based on score"""
        if score >= 750:
            return {
                'rating': 'Excellent',
                'color': 'green',
                'description': 'High approval likelihood, best interest rates'
            }
        elif score >= 700:
            return {
                'rating': 'Fair',
                'color': 'orange',
                'description': 'Moderate approval chances, standard interest rates'
            }
        else:
            return {
                'rating': 'Poor',
                'color': 'red',
                'description': 'Higher rejection risk, stricter terms'
            }
    
    @staticmethod
    def check_loan_eligibility(credit_score, loan_amount):
        """Check if user is eligible for loan based on credit score"""
        if credit_score.score >= 750:
            return {
                'eligible': True,
                'max_amount': loan_amount * 1.5,  # Can get higher amount
                'interest_rate': 8.5,  # Lower interest rate
                'message': 'Excellent credit score! You qualify for best rates.'
            }
        elif credit_score.score >= 700:
            return {
                'eligible': True,
                'max_amount': loan_amount,
                'interest_rate': 10.5,
                'message': 'Good credit score. You are eligible for standard rates.'
            }
        elif credit_score.score >= 650:
            return {
                'eligible': True,
                'max_amount': loan_amount * 0.7,  # Reduced amount
                'interest_rate': 13.5,
                'message': 'Fair credit score. You may get limited offers.'
            }
        else:
            return {
                'eligible': False,
                'max_amount': 0,
                'interest_rate': None,
                'message': 'Credit score too low for loan approval.'
            }    
    @staticmethod
    def calculate_score_from_repayment_history(user_id):
        """
        Calculate credit score based on repayment history
        Returns -1 for No History (NH)
        """
        # Get all loans for the user
        loans = Loan.query.filter_by(applicant_id=user_id, status='approved').all()
        
        if not loans:
            # No loan history - Return NH indicator
            return -1
        
        # Get all verified repayments across all loans
        loan_ids = [loan.id for loan in loans]
        verified_repayments = Repayment.query.filter(
            Repayment.loan_id.in_(loan_ids),
            Repayment.is_verified == True
        ).all()
        
        if not verified_repayments:
            # No repayment history - Return NH indicator
            return -1
        
        # Base credit score
        base_score = 650
        
        # Calculate score based on repayment performance
        total_repayments = len(verified_repayments)
        on_time_count = 0
        total_points = 0
        
        for repayment in verified_repayments:
            due_date = repayment.due_date
            paid_date = repayment.paid_date.date() if repayment.paid_date else None
            
            if paid_date and due_date:
                # Calculate days difference (negative = early, positive = late)
                days_diff = (paid_date - due_date).days
                
                if days_diff <= 0:
                    # Paid on time or early
                    on_time_count += 1
                    if days_diff <= -7:
                        # Paid 7+ days early - excellent
                        total_points += 15
                    elif days_diff <= -3:
                        # Paid 3-7 days early - very good
                        total_points += 10
                    else:
                        # Paid on time or 1-2 days early - good
                        total_points += 5
                else:
                    # Paid late
                    if days_diff <= 7:
                        # 1-7 days late - minor penalty
                        total_points -= 10
                    elif days_diff <= 15:
                        # 8-15 days late - moderate penalty
                        total_points -= 20
                    elif days_diff <= 30:
                        # 16-30 days late - major penalty
                        total_points -= 40
                    else:
                        # 30+ days late - severe penalty
                        total_points -= 60
        
        # Calculate final score
        new_score = base_score + total_points
        
        # Apply on-time payment bonus
        on_time_percentage = (on_time_count / total_repayments) * 100 if total_repayments > 0 else 0
        
        if on_time_percentage >= 90:
            new_score += 50  # Excellent payment history
        elif on_time_percentage >= 75:
            new_score += 30  # Good payment history
        elif on_time_percentage >= 50:
            new_score += 10  # Fair payment history
        else:
            new_score -= 20  # Poor payment history
        
        # Ensure score is within valid range (300-900)
        new_score = max(300, min(900, new_score))
        
        return new_score
    
    @staticmethod
    def update_credit_score(user_id):
        """
        Update user's credit score based on repayment history
        """
        # Calculate new score
        new_score = CreditScoreService.calculate_score_from_repayment_history(user_id)
        
        # Get or create credit score record
        credit_score = CreditScore.query.filter_by(user_id=user_id).first()
        
        if not credit_score:
            # Create new credit score record
            credit_score = CreditScore(
                user_id=user_id,
                score=new_score,
                bureau='Internal',
                last_updated=datetime.utcnow()
            )
            db.session.add(credit_score)
        else:
            # Update existing record
            credit_score.score = new_score
            credit_score.last_updated = datetime.utcnow()
        
        db.session.commit()
        
        return credit_score.to_dict()