import re
from datetime import datetime
from typing import Optional, Tuple, Dict, Any

def validate_mobile_number(mobile_number: str) -> bool:
    """Validate Indian mobile number"""
    pattern = r'^[6-9]\d{9}$'
    return bool(re.match(pattern, mobile_number))

def validate_email(email: str) -> bool:
    """Validate email format"""
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def validate_pan(pan: str) -> bool:
    """Validate PAN card format"""
    pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
    return bool(re.match(pattern, pan))

def validate_aadhaar(aadhaar: str) -> Tuple[bool, Optional[str]]:
    """Validate Aadhaar number with checksum"""
    if not re.match(r'^\d{12}$', aadhaar):
        return False, "Aadhaar must be 12 digits"
    
    # Verhoeff algorithm for Aadhaar checksum
    if not verify_verhoeff(aadhaar):
        return False, "Invalid Aadhaar number"
    
    return True, None

def verify_verhoeff(num: str) -> bool:
    """Verhoeff algorithm for Aadhaar validation"""
    # Multiplication table d
    d = [
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
        [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
        [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
        [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
        [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
        [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
        [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
        [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
        [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
    ]
    
    # Permutation table p
    p = [
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
        [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
        [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
        [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
        [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
        [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
        [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
    ]
    
    # Inverse table inv
    inv = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9]
    
    try:
        c = 0
        for i, digit in enumerate(reversed(num)):
            c = d[c][p[(i + 1) % 8][int(digit)]]
        return c == 0
    except:
        return False

def validate_ifsc(ifsc: str) -> bool:
    """Validate IFSC code format"""
    pattern = r'^[A-Z]{4}0[A-Z0-9]{6}$'
    return bool(re.match(pattern, ifsc))

def validate_gst(gst: str) -> bool:
    """Validate GST number format"""
    pattern = r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}$'
    return bool(re.match(pattern, gst))

def validate_pincode(pincode: str) -> bool:
    """Validate Indian PIN code"""
    pattern = r'^[1-9][0-9]{5}$'
    return bool(re.match(pattern, pincode))

def validate_date(date_str: str, format: str = '%Y-%m-%d') -> bool:
    """Validate date string"""
    try:
        datetime.strptime(date_str, format)
        return True
    except ValueError:
        return False

def validate_document_age(upload_date: datetime, max_months: int = 3) -> bool:
    """Check if document is not older than specified months"""
    from dateutil.relativedelta import relativedelta
    
    if isinstance(upload_date, str):
        upload_date = datetime.fromisoformat(upload_date)
    
    cutoff_date = datetime.now() - relativedelta(months=max_months)
    return upload_date >= cutoff_date

def validate_file_size(file_size: int, max_size_mb: int = 10) -> bool:
    """Validate file size"""
    max_size_bytes = max_size_mb * 1024 * 1024
    return file_size <= max_size_bytes

def validate_file_type(filename: str, allowed_types: list) -> bool:
    """Validate file type by extension"""
    ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    return ext in allowed_types

def sanitize_input(text: str) -> str:
    """Sanitize user input"""
    if not text:
        return text
    # Remove HTML tags
    text = re.sub(r'<[^>]*>', '', text)
    # Escape special characters
    text = text.replace('&', '&amp;')
    text = text.replace('<', '&lt;')
    text = text.replace('>', '&gt;')
    text = text.replace('"', '&quot;')
    text = text.replace("'", '&#39;')
    return text.strip()

def validate_password_strength(password: str) -> Tuple[bool, str]:
    """Validate password strength"""
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"
    
    if not re.search(r'[A-Z]', password):
        return False, "Password must contain at least one uppercase letter"
    
    if not re.search(r'[a-z]', password):
        return False, "Password must contain at least one lowercase letter"
    
    if not re.search(r'[0-9]', password):
        return False, "Password must contain at least one number"
    
    if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
        return False, "Password must contain at least one special character"
    
    return True, "Password is strong"