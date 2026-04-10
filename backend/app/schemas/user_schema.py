from marshmallow import Schema, fields, validate, post_load, pre_load
from app.models.user import User

class UserSchema(Schema):
    id = fields.Int(dump_only=True)
    mobile_number = fields.Str(required=True, validate=validate.Length(min=10, max=15))
    email = fields.Email(required=True)
    full_name = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    role_id = fields.Int(required=True)
    role = fields.Nested('RoleSchema', dump_only=True)
    is_active = fields.Bool(dump_only=True)
    is_verified = fields.Bool(dump_only=True)
    branch_code = fields.Str(allow_none=True)
    employee_id = fields.Str(allow_none=True)
    created_at = fields.DateTime(dump_only=True)
    updated_at = fields.DateTime(dump_only=True)
    
    class Meta:
        json_module = 'simplejson'
    
    @post_load
    def make_user(self, data, **kwargs):
        return User(**data)

class RoleSchema(Schema):
    id = fields.Int(dump_only=True)
    name = fields.Str(required=True, validate=validate.OneOf(['applicant', 'underwriter']))
    description = fields.Str(allow_none=True)

class UserLoginSchema(Schema):
    mobile_number = fields.Str(required=True, validate=validate.Length(min=10, max=15))
    
    @pre_load
    def validate_mobile(self, data, **kwargs):
        if 'mobile_number' in data:
            # Remove any non-numeric characters
            data['mobile_number'] = ''.join(filter(str.isdigit, data['mobile_number']))
        return data

class UserRegisterSchema(Schema):
    mobile_number = fields.Str(required=True, validate=validate.Length(min=10, max=15))
    email = fields.Email(required=True)
    full_name = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    password = fields.Str(required=True, load_only=True, validate=validate.Length(min=8))
    role = fields.Str(required=True, validate=validate.OneOf(['applicant', 'underwriter']))
    branch_code = fields.Str(allow_none=True)
    employee_id = fields.Str(allow_none=True)
    
    @pre_load
    def clean_data(self, data, **kwargs):
        if 'mobile_number' in data:
            data['mobile_number'] = ''.join(filter(str.isdigit, data['mobile_number']))
        if 'email' in data:
            data['email'] = data['email'].lower().strip()
        if 'full_name' in data:
            data['full_name'] = ' '.join(data['full_name'].strip().split())
        return data