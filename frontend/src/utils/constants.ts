export const APP_CONSTANTS = {
  APP_NAME: 'Microfinance',
  APP_VERSION: '1.0.0',
  API_TIMEOUT: 30000,
  OTP_LENGTH: 6,
  OTP_EXPIRY_SECONDS: 60,
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_PHOTO_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_FILE_TYPES: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'application/pdf',
  ],
  ALLOWED_IMAGE_TYPES: [
    'image/jpeg',
    'image/jpg',
    'image/png',
  ],
  DATE_FORMAT: 'DD/MM/YYYY',
  TIME_FORMAT: 'HH:mm',
  DATETIME_FORMAT: 'DD/MM/YYYY HH:mm',
};

export const LOAN_CONSTANTS = {
  MIN_AMOUNT: 10000,
  MAX_AMOUNT: 10000000,
  MIN_TERM_MONTHS: 6,
  MAX_TERM_MONTHS: 120,
  INTEREST_RATE_MIN: 5,
  INTEREST_RATE_MAX: 24,
  LOAN_STATUS: {
    DRAFT: 'draft',
    SUBMITTED: 'submitted',
    UNDER_REVIEW: 'under_review',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    DISBURSED: 'disbursed',
    CLOSED: 'closed',
  } as const,
};

export const CREDIT_SCORE = {
  MIN: 300,
  MAX: 900,
  EXCELLENT_MIN: 750,
  FAIR_MIN: 700,
  POOR_MAX: 699,
  RATINGS: {
    EXCELLENT: 'Excellent',
    FAIR: 'Fair',
    POOR: 'Poor',
  } as const,
};

export const DOCUMENT_TYPES = [
  { value: 'aadhaar', label: 'Aadhaar Card', required: true },
  { value: 'pan', label: 'PAN Card', required: true },
  { value: 'passport', label: 'Passport', required: false },
  { value: 'voter_id', label: 'Voter ID', required: false },
  { value: 'driving_license', label: 'Driving License', required: false },
  { value: 'utility_bill', label: 'Utility Bill', required: true },
  { value: 'rent_agreement', label: 'Rent Agreement', required: false },
  { value: 'salary_slip', label: 'Salary Slip', required: true },
  { value: 'form16', label: 'Form 16', required: true },
  { value: 'itr', label: 'Income Tax Return', required: true },
  { value: 'bank_statement', label: 'Bank Statement', required: true },
  { value: 'financial_statement', label: 'Financial Statement', required: false },
  { value: 'gst_certificate', label: 'GST Certificate', required: false },
  { value: 'employment_letter', label: 'Employment Letter', required: true },
  { value: 'business_proof', label: 'Business Proof', required: false },
  { value: 'passport_photo', label: 'Passport Photo', required: true },
] as const;

export const ASSET_TYPES = [
  'Property',
  'Vehicle',
  'Equipment',
  'Inventory',
  'Machinery',
  'Other',
] as const;

export const STORAGE_KEYS = {
  AUTH_TOKEN: '@auth_token',
  REFRESH_TOKEN: '@refresh_token',
  USER_DATA: '@user_data',
  OFFLINE_QUEUE: '@offline_queue',
  PENDING_UPLOADS: '@pending_uploads',
  APP_SETTINGS: '@app_settings',
  CACHED_DOCUMENTS: '@cached_documents',
  NOTIFICATION_TOKEN: '@notification_token',
} as const;

export const API_ENDPOINTS = {
  AUTH: {
    SEND_OTP: '/auth/send-otp',
    VERIFY_OTP: '/auth/verify-otp',
    REGISTER: '/auth/register',
    PROFILE: '/auth/profile',
    VALIDATE_UNDERWRITER: '/auth/underwriter/validate',
  },
  APPLICANT: {
    LOANS: '/applicant/loans',
    DOCUMENTS: '/applicant/documents',
    ASSETS: '/applicant/assets',
    CREDIT_SCORE: '/applicant/credit-score',
    DASHBOARD: '/applicant/dashboard',
  },
  UNDERWRITER: {
    PENDING_LOANS: '/underwriter/loans/pending',
    REVIEW_LOAN: (id: number) => `/underwriter/loans/${id}/review`,
    VERIFY_DOCUMENT: (id: number) => `/underwriter/documents/${id}/verify`,
    VERIFY_ASSET: (id: number) => `/underwriter/assets/${id}/verify`,
    DASHBOARD: '/underwriter/dashboard',
  },
  DOCUMENTS: {
    UPLOAD: '/documents/upload',
    TYPES: '/documents/types',
    USER: (id: number) => `/documents/user/${id}`,
    LOAN: (id: number) => `/documents/loan/${id}`,
  },
} as const;

export const ERROR_MESSAGES = {
  NETWORK: 'Network error. Please check your internet connection.',
  SERVER: 'Server error. Please try again later.',
  UNAUTHORIZED: 'Session expired. Please login again.',
  FORBIDDEN: 'You do not have permission to perform this action.',
  NOT_FOUND: 'Resource not found.',
  VALIDATION: 'Please check your input and try again.',
  FILE_TOO_LARGE: 'File size exceeds the maximum limit.',
  INVALID_FILE_TYPE: 'File type not supported.',
  OFFLINE: 'You are offline. Changes will sync when online.',
} as const;

export const SUCCESS_MESSAGES = {
  LOGIN: 'Login successful',
  LOGOUT: 'Logout successful',
  REGISTER: 'Registration successful',
  OTP_SENT: 'OTP sent successfully',
  DOCUMENT_UPLOADED: 'Document uploaded successfully',
  ASSET_UPLOADED: 'Asset uploaded successfully',
  LOAN_SUBMITTED: 'Loan application submitted successfully',
  CHANGES_SAVED: 'Changes saved successfully',
  SYNC_COMPLETE: 'Sync complete',
} as const;