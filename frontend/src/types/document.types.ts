export interface Document {
  id: number;
  user_id: number;
  loan_id?: number;
  document_type: string;
  document_number?: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  is_verified: boolean;
  verified_by?: number;
  verified_at?: string;
  uploaded_at: string;
}

export interface DocumentUploadRequest {
  document_type: string;
  document_number?: string;
  loan_id?: number;
  file: any;
}

export interface Asset {
  id: number;
  user_id: number;
  loan_id: number;
  asset_type: string;
  description?: string;
  file_name: string;
  file_path: string;
  latitude?: number;
  longitude?: number;
  location_address?: string;
  timestamp: string;
  is_verified: boolean;
}

export interface AssetUploadRequest {
  loan_id: number;
  asset_type: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  location_address?: string;
  file: any;
}

export type DocumentType = 
  | 'aadhaar'
  | 'pan'
  | 'passport'
  | 'voter_id'
  | 'driving_license'
  | 'utility_bill'
  | 'rent_agreement'
  | 'salary_slip'
  | 'form16'
  | 'itr'
  | 'bank_statement'
  | 'financial_statement'
  | 'gst_certificate'
  | 'employment_letter'
  | 'business_proof'
  | 'passport_photo'
  | 'other';