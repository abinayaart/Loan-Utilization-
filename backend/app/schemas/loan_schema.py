from marshmallow import Schema, fields, validate, post_load, pre_load
from app.models.loan import Loan

class LoanSchema(Schema):
    id = fields.Int(dump_only=True)
    applicant_id = fields.Int(required=True)
    loan_amount = fields.Decimal(required=True, places=2, validate=validate.Range(min=10000))
    loan_purpose = fields.Str(required=True, validate=validate.Length(min=10, max=500))
    loan_term_months = fields.Int(required=True, validate=validate.Range(min=6, max=120))
    interest_rate = fields.Decimal(places=2, allow_none=True)
    status = fields.Str(dump_only=True)
    application_date = fields.DateTime(dump_only=True)
    review_date = fields.DateTime(dump_only=True, allow_none=True)
    approval_date = fields.DateTime(dump_only=True, allow_none=True)
    rejection_reason = fields.Str(allow_none=True)
    reviewed_by = fields.Int(allow_none=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)
    
    class Meta:
        json_module = 'simplejson'
    
    @post_load
    def make_loan(self, data, **kwargs):
        return Loan(**data)

class LoanApplicationSchema(Schema):
    loan_amount = fields.Decimal(required=True, places=2, validate=validate.Range(min=10000, max=10000000))
    loan_purpose = fields.Str(required=True, validate=validate.Length(min=10, max=500))
    loan_term_months = fields.Int(required=True, validate=validate.Range(min=6, max=60))
    
    @pre_load
    def validate_amount(self, data, **kwargs):
        if 'loan_amount' in data:
            # Ensure amount is in proper format
            try:
                data['loan_amount'] = float(data['loan_amount'])
            except (TypeError, ValueError):
                raise validate.ValidationError("Invalid loan amount")
        return data

class LoanReviewSchema(Schema):
    status = fields.Str(required=True, validate=validate.OneOf(['approved', 'rejected']))
    rejection_reason = fields.Str(allow_none=True, validate=validate.Length(max=500))
    interest_rate = fields.Decimal(places=2, allow_none=True, validate=validate.Range(min=5, max=24))
    
    @pre_load
    def validate_review(self, data, **kwargs):
        if data.get('status') == 'rejected' and not data.get('rejection_reason'):
            raise validate.ValidationError("Rejection reason required when rejecting loan")
        if data.get('status') == 'approved' and not data.get('interest_rate'):
            raise validate.ValidationError("Interest rate required when approving loan")
        return data