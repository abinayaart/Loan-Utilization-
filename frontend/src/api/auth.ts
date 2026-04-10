import apiClient from './client';
import { 
  LoginRequest, 
  VerifyOTPRequest, 
  RegisterRequest,
  UnderwriterValidationRequest,
  AuthResponse,
  User 
} from '../types/auth.types';

class AuthAPI {
  /**
   * Send OTP to mobile number
   * @param mobileNumber - 10-digit mobile number
   */
  async sendOTP(mobileNumber: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/send-otp', {
        mobile_number: mobileNumber,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Verify OTP and login
   * @param data - OTP verification data
   */
  async verifyOTP(data: VerifyOTPRequest): Promise<AuthResponse> {
    try {
      const response = await apiClient.post('/auth/verify-otp', {
        mobile_number: data.mobile_number,
        otp: data.otp,
        role: data.role,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Register new user
   * @param data - Registration data
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await apiClient.post('/auth/register', {
        mobile_number: data.mobile_number,
        email: data.email,
        full_name: data.full_name,
        password: data.password,
        role: data.role,
        branch_code: data.branch_code,
        employee_id: data.employee_id,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Get current user profile
   */
  async getProfile(): Promise<User> {
    try {
      const response = await apiClient.get('/auth/profile');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Validate underwriter credentials
   * @param data - Underwriter validation data
   */
  async validateUnderwriter(data: UnderwriterValidationRequest): Promise<{ valid: boolean }> {
    try {
      const response = await apiClient.post('/auth/underwriter/validate', {
        branch_code: data.branch_code,
        employee_id: data.employee_id,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<{ access_token: string }> {
    try {
      const response = await apiClient.post('/auth/refresh');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/logout');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Change password
   * @param oldPassword - Current password
   * @param newPassword - New password
   */
  async changePassword(oldPassword: string, newPassword: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/change-password', {
        old_password: oldPassword,
        new_password: newPassword,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Forgot password - send reset OTP
   * @param mobileNumber - Registered mobile number
   */
  async forgotPassword(mobileNumber: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/forgot-password', {
        mobile_number: mobileNumber,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Reset password with OTP
   * @param mobileNumber - Mobile number
   * @param otp - OTP received
   * @param newPassword - New password
   */
  async resetPassword(
    mobileNumber: string,
    otp: string,
    newPassword: string
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/reset-password', {
        mobile_number: mobileNumber,
        otp: otp,
        new_password: newPassword,
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Update user profile
   * @param data - Profile update data
   */
  async updateProfile(data: Partial<User>): Promise<User> {
    try {
      const response = await apiClient.put('/auth/profile', data);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Verify email
   * @param token - Email verification token
   */
  async verifyEmail(token: string): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/verify-email', { token });
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Resend verification email
   */
  async resendVerificationEmail(): Promise<{ message: string }> {
    try {
      const response = await apiClient.post('/auth/resend-verification');
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if mobile number is registered
   * @param mobileNumber - Mobile number to check
   */
  async checkMobileExists(mobileNumber: string): Promise<{ exists: boolean }> {
    try {
      const response = await apiClient.get(`/auth/check-mobile/${mobileNumber}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Check if email is registered
   * @param email - Email to check
   */
  async checkEmailExists(email: string): Promise<{ exists: boolean }> {
    try {
      const response = await apiClient.get(`/auth/check-email/${email}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  }
}

export default new AuthAPI();