import os
import uuid
from werkzeug.utils import secure_filename
from datetime import datetime
from flask import current_app

ALLOWED_EXTENSIONS = {
    'pdf', 'jpg', 'jpeg', 'png', 'gif', 'doc', 'docx', 'xls', 'xlsx'
}

ALLOWED_MIME_TYPES = {
    'application/pdf',
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
}

def allowed_file(filename, file_mime):
    """Check if file type is allowed"""
    ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    return ext in ALLOWED_EXTENSIONS and file_mime in ALLOWED_MIME_TYPES

def get_file_size(file):
    """Get file size in bytes"""
    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)
    return size

def save_file(file, user_id, subfolder='documents'):
    """
    Save uploaded file to filesystem
    Returns: (file_path, file_name, file_size, mime_type)
    """
    if not file:
        return None, None, None, None
    
    # Check if file type is allowed
    if not allowed_file(file.filename, file.mimetype):
        raise ValueError(f"File type not allowed: {file.mimetype}")
    
    # Secure filename and generate unique name
    original_filename = secure_filename(file.filename)
    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
    unique_id = str(uuid.uuid4())[:8]
    
    # Create filename: userid_timestamp_uniqueid_filename
    file_name = f"{user_id}_{timestamp}_{unique_id}_{original_filename}"
    
    # Create subfolder path
    upload_folder = os.path.join(current_app.config['UPLOAD_FOLDER'], subfolder)
    os.makedirs(upload_folder, exist_ok=True)
    
    # Full file path
    file_path = os.path.join(upload_folder, file_name)
    
    # Get file size
    file_size = get_file_size(file)
    
    # Save file
    file.save(file_path)
    
    # Return relative path for database storage
    relative_path = os.path.join(subfolder, file_name)
    
    return relative_path, original_filename, file_size, file.mimetype

def delete_file(file_path):
    """Delete file from filesystem"""
    try:
        full_path = os.path.join(current_app.config['UPLOAD_FOLDER'], file_path)
        if os.path.exists(full_path):
            os.remove(full_path)
            return True
    except Exception as e:
        print(f"Error deleting file: {str(e)}")
    return False

def get_file_url(file_path):
    """Get public URL for file"""
    if file_path:
        return f"/uploads/{file_path}"
    return None

def get_file_size_readable(size_bytes):
    """Convert bytes to human readable format"""
    if size_bytes == 0:
        return "0 B"
    
    size_names = ["B", "KB", "MB", "GB"]
    i = 0
    while size_bytes >= 1024 and i < len(size_names) - 1:
        size_bytes /= 1024.0
        i += 1
    
    return f"{size_bytes:.2f} {size_names[i]}"