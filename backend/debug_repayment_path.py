import os
from app import create_app
from app.models.repayment import Repayment

app = create_app()

with app.app_context():
    repayment = Repayment.query.get(1)
    
    if repayment:
        print(f"Repayment ID: {repayment.id}")
        print(f"Payment proof path (from DB): {repayment.payment_proof_path}")
        
        # Get upload folder from config
        upload_folder = app.config.get('UPLOAD_FOLDER')
        print(f"\nUpload folder: {upload_folder}")
        
        # Remove /uploads/ prefix
        file_path = repayment.payment_proof_path.replace('/uploads/', '')
        print(f"Relative file path: {file_path}")
        
        # Build full path
        full_path = os.path.join(upload_folder, file_path)
        print(f"Full path: {full_path}")
        
        # Check if exists
        exists = os.path.exists(full_path)
        print(f"File exists: {exists}")
        
        # Check with forward slash normalization
        file_path_norm = file_path.replace('\\', '/')
        full_path_norm = os.path.join(upload_folder, file_path_norm)
        print(f"\nNormalized path: {full_path_norm}")
        print(f"File exists (normalized): {os.path.exists(full_path_norm)}")
