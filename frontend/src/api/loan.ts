import apiClient from './client';
import { 
  Loan, 
  LoanApplicationRequest,
  LoanReviewRequest,
  CreditScore,
  EligibilityResult 
} from '../types/loan.types';

class LoanAPI {
  /**
   * Create a new loan application
   * @param data - Loan application data
   */
  async createLoan(data: LoanApplicationRequest): Promise<Loan> {
    try {
      const response = await apiClient.post('/applicant/loans', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get all loans for current user
   */
  async getMyLoans(): Promise<Loan[]> {
    try {
      const response = await apiClient.get('/applicant/loans');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get loan by ID
   * @param loanId - Loan ID
   */
  async getLoanById(loanId: number): Promise<Loan> {
    try {
      const response = await apiClient.get(`/applicant/loans/${loanId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Submit loan application for review
   * @param loanId - Loan ID
   */
  async submitLoan(loanId: number): Promise<Loan> {
    try {
      const response = await apiClient.post(`/applicant/loans/${loanId}/submit`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update loan application
   * @param loanId - Loan ID
   * @param data - Updated loan data
   */
  async updateLoan(loanId: number, data: Partial<LoanApplicationRequest>): Promise<Loan> {
    try {
      const response = await apiClient.put(`/applicant/loans/${loanId}`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Delete loan application (draft only)
   * @param loanId - Loan ID
   */
  async deleteLoan(loanId: number): Promise<{ message: string }> {
    try {
      const response = await apiClient.delete(`/applicant/loans/${loanId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get credit score for current user
   */
  async getCreditScore(): Promise<CreditScore> {
    try {
      const response = await apiClient.get('/applicant/credit-score');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check loan eligibility
   * @param amount - Loan amount
   * @param income - Monthly income
   * @param existingEmi - Existing EMI (optional)
   */
  async checkEligibility(
    amount: number,
    income: number,
    existingEmi: number = 0
  ): Promise<EligibilityResult> {
    try {
      const response = await apiClient.post('/applicant/check-eligibility', {
        loan_amount: amount,
        monthly_income: income,
        existing_emi: existingEmi,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Calculate EMI
   * @param amount - Loan amount
   * @param rate - Interest rate
   * @param tenure - Tenure in months
   */
  async calculateEMI(
    amount: number,
    rate: number,
    tenure: number
  ): Promise<{ emi: number; total_interest: number; total_payment: number }> {
    try {
      const response = await apiClient.post('/applicant/calculate-emi', {
        loan_amount: amount,
        interest_rate: rate,
        tenure_months: tenure,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  // Underwriter APIs

  /**
   * Get all pending loans for review (underwriter only)
   */
  async getPendingLoans(): Promise<Loan[]> {
    try {
      const response = await apiClient.get('/underwriter/loans/pending');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get loan details with documents and assets (underwriter only)
   * @param loanId - Loan ID
   */
  async getLoanDetails(loanId: number): Promise<any> {
    try {
      const response = await apiClient.get(`/underwriter/loans/${loanId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Review and approve/reject loan (underwriter only)
   * @param loanId - Loan ID
   * @param data - Review data
   */
  async reviewLoan(loanId: number, data: LoanReviewRequest): Promise<Loan> {
    try {
      const response = await apiClient.post(`/underwriter/loans/${loanId}/review`, data);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get loan statistics (underwriter only)
   */
  async getLoanStats(): Promise<any> {
    try {
      const response = await apiClient.get('/underwriter/loan-stats');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get loans by status (underwriter only)
   * @param status - Loan status
   * @param page - Page number
   * @param limit - Items per page
   */
  async getLoansByStatus(
    status: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ loans: Loan[]; total: number; pages: number }> {
    try {
      const response = await apiClient.get('/underwriter/loans', {
        params: { status, page, limit },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Search loans (underwriter only)
   * @param query - Search query
   * @param page - Page number
   */
  async searchLoans(query: string, page: number = 1): Promise<{ loans: Loan[]; total: number }> {
    try {
      const response = await apiClient.get('/underwriter/loans/search', {
        params: { q: query, page },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get loan applications by date range (underwriter only)
   * @param startDate - Start date
   * @param endDate - End date
   */
  async getLoansByDateRange(startDate: string, endDate: string): Promise<Loan[]> {
    try {
      const response = await apiClient.get('/underwriter/loans/date-range', {
        params: { start_date: startDate, end_date: endDate },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Export loans to CSV/Excel (underwriter only)
   * @param filters - Export filters
   */
  async exportLoans(filters: any): Promise<Blob> {
    try {
      const response = await apiClient.post('/underwriter/loans/export', filters, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}

export default new LoanAPI();