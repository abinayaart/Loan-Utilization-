from app import create_app
from app.models.repayment import Repayment

app = create_app()

with app.app_context():
    # Get a repayment with proof
    repayment = Repayment.query.filter(Repayment.payment_proof_path.isnot(None)).first()
    
    if repayment:
        print(f"Found repayment with proof:")
        print(f"  ID: {repayment.id}")
        print(f"  Proof path: {repayment.payment_proof_path}")
        print(f"  Is paid: {repayment.is_paid}")
        print(f"  Is verified: {repayment.is_verified}")
    else:
        print("No repayments with payment proof found")
    
    # Count all repayments
    total = Repayment.query.count()
    print(f"\nTotal repayments: {total}")
