from marshmallow import Schema, fields, validate, post_load, pre_load
from app.models.document import Document

class DocumentSchema(Schema):
    id = fields.Int(dump_only=True)
    user_id = fields.Int(required=True)
    loan_id = fields.Int(allow_none=True)
    document_type = fields.Str(required=True)
    document_number = fields.Str(allow_none=True)
    file_path = fields.Str(dump_only=True)
    file_name = fields.Str(dump_only=True)
    file_size = fields.Int(dump_only=True)
    mime_type = fields.Str(dump_only=True)
    is_verified = fields.Bool(dump_only=True)
    verified_by = fields.Int(allow_none=True)
    verified_at = fields.DateTime(allow_none=True)
    rejection_reason = fields.Str(allow_none=True)
    uploaded_at = fields.DateTime(dump_only=True)
    
    class Meta:
        json_module = 'simplejson'
    
    @post_load
    def make_document(self, data, **kwargs):
        return Document(**data)

class DocumentUploadSchema(Schema):
    document_type = fields.Str(required=True, validate=validate.OneOf([
        'aadhaar', 'pan', 'passport', 'voter_id', 'driving_license',
        'utility_bill', 'rent_agreement', 'salary_slip', 'form16',
        'itr', 'bank_statement', 'financial_statement', 'gst_certificate',
        'employment_letter', 'business_proof', 'passport_photo', 'other'
    ]))
    document_number = fields.Str(allow_none=True)
    loan_id = fields.Int(allow_none=True)
    
    @pre_load
    def validate_document_number(self, data, **kwargs):
        doc_type = data.get('document_type')
        doc_number = data.get('document_number')
        
        if doc_type in ['pan', 'aadhaar', 'gst'] and not doc_number:
            raise validate.ValidationError(f"{doc_type.upper()} number is required")
        
        # Basic format validation
        if doc_type == 'pan' and doc_number:
            if not re.match(r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$', doc_number):
                raise validate.ValidationError("Invalid PAN format")
        elif doc_type == 'aadhaar' and doc_number:
            if not re.match(r'^\d{12}$', doc_number):
                raise validate.ValidationError("Invalid Aadhaar format")
                
        return data

class DocumentVerifySchema(Schema):
    is_verified = fields.Bool(required=True)
    rejection_reason = fields.Str(allow_none=True, validate=validate.Length(max=500))
    
    @pre_load
    def validate_verification(self, data, **kwargs):
        if not data.get('is_verified') and not data.get('rejection_reason'):
            raise validate.ValidationError("Rejection reason required when rejecting document")
        return data