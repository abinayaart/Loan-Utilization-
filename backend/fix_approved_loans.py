"""
Fix approved loans that are stuck with under_review status
"""
from app import create_app
from app.extensions import db
from app.models.loan import Loan
from app.models.loan_review import LoanReview
from app.models.repayment import Repayment
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta

app = create_app()

def calculate_emi(principal, annual_rate, tenure_months):
    """Calculate monthly EMI using reducing balance method"""
    monthly_rate = annual_rate / (12 * 100)
    
    if monthly_rate == 0:
        return principal / tenure_months
    
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)

def generate_repayment_schedule(loan):
    """Generate monthly repayment schedule for an approved loan"""
    # Check if repayments already exist
    existing = Repayment.query.filter_by(loan_id=loan.id).first()
    if existing:
        print(f"  Repayments already exist for loan {loan.id}, skipping...")
        return
    
    monthly_emi = calculate_emi(loan.loan_amount, loan.interest_rate, loan.loan_term_months)
    approval_date = loan.approval_date or datetime.utcnow()
    
    print(f"  Generating {loan.loan_term_months} repayments with EMI: ₹{monthly_emi}")
    
    for month_num in range(1, loan.loan_term_months + 1):
        # Calculate due date as end of month
        due_date = approval_date + relativedelta(months=month_num)
        # Set to last day of month
        next_month = due_date.replace(day=1) + relativedelta(months=1)
        due_date = (next_month - timedelta(days=1)).date()
        
        repayment = Repayment(
            loan_id=loan.id,
            month_number=month_num,
            due_date=due_date,
            amount=monthly_emi,
            is_paid=False,
            is_verified=False
        )
        db.session.add(repayment)

def fix_approved_loans():
    with app.app_context():
        print("Checking for loans that need status fix...\n")
        
        # Find all loans that have approved reviews but wrong status
        all_loans = Loan.query.all()
        fixed_count = 0
        
        for loan in all_loans:
            # Check if loan has any approved reviews
            approved_review = LoanReview.query.filter_by(
                loan_id=loan.id,
                status='approved'
            ).first()
            
            if approved_review and loan.status != 'approved':
                print(f"Fixing Loan ID {loan.id}:")
                print(f"  Current status: {loan.status}")
                print(f"  Has approved review by underwriter {approved_review.underwriter_id}")
                
                # Update loan status
                loan.status = 'approved'
                loan.reviewed_by = approved_review.underwriter_id
                loan.review_date = approved_review.review_date or approved_review.created_at
                loan.interest_rate = approved_review.interest_rate
                
                # Set approval date if not set
                if not loan.approval_date:
                    loan.approval_date = approved_review.created_at or datetime.utcnow()
                
                print(f"  New status: approved")
                print(f"  Interest rate: {loan.interest_rate}%")
                print(f"  Approval date: {loan.approval_date}")
                
                # Generate repayment schedule if missing
                generate_repayment_schedule(loan)
                
                fixed_count += 1
                print(f"  ✓ Fixed!\n")
        
        if fixed_count > 0:
            db.session.commit()
            print(f"\n✅ Successfully fixed {fixed_count} loan(s)!")
        else:
            print("✅ No loans need fixing. All statuses are correct.")

if __name__ == '__main__':
    fix_approved_loans()
