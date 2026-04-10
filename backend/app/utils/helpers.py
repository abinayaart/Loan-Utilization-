import random
import string
import hashlib
import hmac
import base64
import json
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional
import uuid

def generate_otp(length: int = 6) -> str:
    """Generate numeric OTP"""
    return ''.join([str(random.randint(0, 9)) for _ in range(length)])

def generate_reference_id(prefix: str = 'MF') -> str:
    """Generate unique reference ID"""
    timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
    random_str = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
    return f"{prefix}{timestamp}{random_str}"

def generate_token(length: int = 32) -> str:
    """Generate random token"""
    return ''.join(random.choices(string.ascii_letters + string.digits, k=length))

def hash_string(text: str, salt: Optional[str] = None) -> str:
    """Hash string using SHA-256"""
    if salt:
        text = text + salt
    return hashlib.sha256(text.encode()).hexdigest()

def generate_hmac_signature(data: str, key: str) -> str:
    """Generate HMAC signature"""
    signature = hmac.new(
        key.encode(),
        data.encode(),
        hashlib.sha256
    ).digest()
    return base64.b64encode(signature).decode()

def format_currency(amount: float, currency: str = 'INR') -> str:
    """Format amount in Indian currency format"""
    if amount is None:
        return '₹0'
    
    amount_str = str(int(amount))
    last_three = amount_str[-3:]
    other_numbers = amount_str[:-3]
    
    if other_numbers:
        formatted = other_numbers[::-1]
        formatted = ','.join(formatted[i:i+2] for i in range(0, len(formatted), 2))
        formatted = formatted[::-1] + ',' + last_three
    else:
        formatted = last_three
    
    return f'₹{formatted}'

def calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    """Calculate EMI amount"""
    monthly_rate = annual_rate / (12 * 100)
    
    if monthly_rate == 0:
        return principal / tenure_months
    
    emi = principal * monthly_rate * pow(1 + monthly_rate, tenure_months)
    emi = emi / (pow(1 + monthly_rate, tenure_months) - 1)
    return round(emi, 2)

def calculate_interest(principal: float, annual_rate: float, tenure_months: int) -> float:
    """Calculate total interest payable"""
    emi = calculate_emi(principal, annual_rate, tenure_months)
    total_payment = emi * tenure_months
    return round(total_payment - principal, 2)

def parse_date(date_str: str, formats: List[str] = None) -> Optional[datetime]:
    """Parse date string to datetime object"""
    if formats is None:
        formats = ['%Y-%m-%d', '%d-%m-%Y', '%d/%m/%Y', '%Y%m%d', '%d%m%Y']
    
    for fmt in formats:
        try:
            return datetime.strptime(date_str, fmt)
        except ValueError:
            continue
    
    return None

def mask_string(text: str, visible_chars: int = 4, mask_char: str = '*') -> str:
    """Mask string with asterisks"""
    if not text or len(text) <= visible_chars:
        return text
    
    masked_length = len(text) - visible_chars
    return text[:visible_chars] + mask_char * masked_length

def mask_email(email: str) -> str:
    """Mask email address"""
    if not email or '@' not in email:
        return email
    
    local_part, domain = email.split('@')
    if len(local_part) <= 2:
        masked_local = local_part[0] + '*' * len(local_part[1:])
    else:
        masked_local = local_part[:2] + '*' * (len(local_part) - 2)
    
    return f"{masked_local}@{domain}"

def mask_phone(phone: str) -> str:
    """Mask phone number"""
    if not phone or len(phone) < 10:
        return phone
    
    return phone[:2] + '*' * (len(phone) - 4) + phone[-2:]

def get_file_extension(filename: str) -> str:
    """Get file extension from filename"""
    return filename.rsplit('.', 1)[1].lower() if '.' in filename else ''

def is_image_file(filename: str) -> bool:
    """Check if file is an image"""
    image_extensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg']
    return get_file_extension(filename) in image_extensions

def is_pdf_file(filename: str) -> bool:
    """Check if file is PDF"""
    return get_file_extension(filename) == 'pdf'

def is_document_file(filename: str) -> bool:
    """Check if file is a document"""
    doc_extensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt']
    return get_file_extension(filename) in doc_extensions

def format_file_size(size_bytes: int) -> str:
    """Format file size in human readable format"""
    if size_bytes == 0:
        return "0 B"
    
    size_names = ["B", "KB", "MB", "GB", "TB"]
    i = 0
    while size_bytes >= 1024 and i < len(size_names) - 1:
        size_bytes /= 1024.0
        i += 1
    
    return f"{size_bytes:.2f} {size_names[i]}"

def paginate(items: List, page: int = 1, per_page: int = 10) -> Dict:
    """Paginate list of items"""
    total = len(items)
    start = (page - 1) * per_page
    end = start + per_page
    
    return {
        'items': items[start:end],
        'total': total,
        'page': page,
        'per_page': per_page,
        'total_pages': (total + per_page - 1) // per_page,
        'has_next': end < total,
        'has_prev': page > 1
    }

def dict_to_camel_case(data: Dict) -> Dict:
    """Convert snake_case dict keys to camelCase"""
    def to_camel(snake_str):
        components = snake_str.split('_')
        return components[0] + ''.join(x.title() for x in components[1:])
    
    if isinstance(data, dict):
        return {to_camel(k): dict_to_camel_case(v) if isinstance(v, dict) else v 
                for k, v in data.items()}
    return data

def dict_to_snake_case(data: Dict) -> Dict:
    """Convert camelCase dict keys to snake_case"""
    def to_snake(camel_str):
        return ''.join(['_' + c.lower() if c.isupper() else c for c in camel_str]).lstrip('_')
    
    if isinstance(data, dict):
        return {to_snake(k): dict_to_snake_case(v) if isinstance(v, dict) else v 
                for k, v in data.items()}
    return data