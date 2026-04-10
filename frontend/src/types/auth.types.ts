export interface User {
  id: number;
  mobile_number: string;
  email: string;
  full_name: string;
  role: 'applicant' | 'underwriter';
  is_verified: boolean;
  branch_code?: string;
  employee_id?: string;
  created_at: string;
  updated_at: string;
}

export interface LoginRequest {
  mobile_number: string;
}

export interface VerifyOTPRequest {
  mobile_number: string;
  otp: string;
  role?: string;
}

export interface RegisterRequest {
  mobile_number: string;
  email: string;
  full_name: string;
  password: string;
  role: 'applicant' | 'underwriter';
  branch_code?: string;
  employee_id?: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
  is_new_user?: boolean;
}

export interface UnderwriterValidationRequest {
  branch_code: string;
  employee_id: string;
}