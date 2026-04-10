export interface Loan {
  id: number;
  applicant_id: number;
  loan_amount: number;
  loan_purpose: string;
  loan_term_months: number;
  interest_rate?: number;
  status: 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected' | 'disbursed' | 'closed';
  application_date: string;
  review_date?: string;
  approval_date?: string;
  disbursement_date?: string;
  rejection_reason?: string;
  reviewed_by?: number;
  created_at: string;
  updated_at: string;
}

export interface LoanApplicationRequest {
  loan_amount: number;
  loan_purpose: string;
  loan_term_months: number;
}

export interface LoanReviewRequest {
  status: 'approved' | 'rejected';
  rejection_reason?: string;
  interest_rate?: number;
}

export interface CreditScore {
  id: number;
  user_id: number;
  score: number;
  rating: 'Excellent' | 'Fair' | 'Poor';
  bureau: string;
  last_updated: string;
}

export interface EligibilityResult {
  eligible: boolean;
  max_amount?: number;
  interest_rate?: number;
  message: string;
  dti?: number;
}