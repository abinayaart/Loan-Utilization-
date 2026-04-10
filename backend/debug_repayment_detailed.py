from flask import Flask, send_from_directory, jsonify, current_app
from app import create_app
from app.models.repayment import Repayment
import os

app = create_app()

with app.app_context():
    repayment = Repayment.query.get(1)
    
    if not repayment:
        print("Repayment not found")
    elif not repayment.payment_proof_path:
        print("No payment proof path")
    else:
        print(f"Payment proof path from DB: {repayment.payment_proof_path}")
        
        # Get the upload folder from config
        upload_folder = current_app.config.get('UPLOAD_FOLDER')
        print(f"Upload folder: {upload_folder}")
        
        # Remove leading /uploads/ from the path
        file_path = repayment.payment_proof_path.replace('/uploads/', '')
        print(f"After removing /uploads/: {file_path}")
        
        # Normalize path separators to forward slashes
        file_path_normalized = file_path.replace('\\', '/')
        print(f"Normalized: {file_path_normalized}")
        
        # Check full path
        full_path = os.path.join(upload_folder, file_path_normalized)
        print(f"Full path: {full_path}")
        print(f"File exists: {os.path.exists(full_path)}")
        
        # Try with just the filename part
        print(f"\nChecking directory structure:")
        repayments_dir = os.path.join(upload_folder, 'repayments')
        print(f"Repayments dir: {repayments_dir}")
        print(f"Repayments dir exists: {os.path.exists(repayments_dir)}")
        
        if os.path.exists(repayments_dir):
            files = os.listdir(repayments_dir)
            print(f"Files in repayments dir: {files[:5] if len(files) > 5 else files}")
