import os
import glob
from app import create_app
from app.models.document import Document

app = create_app()

with app.app_context():
    # Check upload folder
    upload_folder = app.config['UPLOAD_FOLDER']
    print(f"Upload folder config: {upload_folder}")
    print(f"Upload folder absolute: {os.path.abspath(upload_folder)}")
    print(f"Upload folder exists: {os.path.exists(upload_folder)}")
    print()
    
    # Check first document
    doc = Document.query.first()
    if doc:
        print(f"Document ID: {doc.id}")
        print(f"File path (from DB): {doc.file_path}")
        print(f"File name: {doc.file_name}")
        print()
        
        # Check if file exists
        full_path = os.path.join(os.path.abspath(upload_folder), doc.file_path)
        print(f"Full path: {full_path}")
        print(f"File exists: {os.path.exists(full_path)}")
        print()
        
        # Try different path variations
        path_forward = doc.file_path.replace('\\', '/')
        full_path_forward = os.path.join(os.path.abspath(upload_folder), path_forward)
        print(f"Path with forward slashes: {path_forward}")
        print(f"Full path (forward): {full_path_forward}")
        print(f"File exists (forward): {os.path.exists(full_path_forward)}")
        print()
    
    # List actual files
    print("Actual files in uploads:")
    for f in glob.glob(os.path.join(upload_folder, '**', '*.*'), recursive=True):
        print(f"  {f}")
        if len(glob.glob(os.path.join(upload_folder, '**', '*.*'), recursive=True)) > 5:
            print("  ... (showing first 5)")
            break
