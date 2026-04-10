export const validators = {
  // Mobile number validation (Indian)
  mobile: (value: string): boolean => {
    const mobileRegex = /^[6-9]\d{9}$/;
    return mobileRegex.test(value);
  },

  // Email validation
  email: (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  // PAN card validation
  pan: (value: string): boolean => {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    return panRegex.test(value);
  },

  // Aadhaar validation
  aadhaar: (value: string): boolean => {
    const aadhaarRegex = /^\d{12}$/;
    return aadhaarRegex.test(value);
  },

  // GST validation
  gst: (value: string): boolean => {
    const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}$/;
    return gstRegex.test(value);
  },

  // IFSC code validation
  ifsc: (value: string): boolean => {
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    return ifscRegex.test(value);
  },

  // PIN code validation
  pincode: (value: string): boolean => {
    const pincodeRegex = /^[1-9][0-9]{5}$/;
    return pincodeRegex.test(value);
  },

  // Password strength validation
  password: (value: string): { isValid: boolean; message: string } => {
    if (value.length < 8) {
      return { isValid: false, message: 'Password must be at least 8 characters' };
    }
    if (!/[A-Z]/.test(value)) {
      return { isValid: false, message: 'Password must contain at least one uppercase letter' };
    }
    if (!/[a-z]/.test(value)) {
      return { isValid: false, message: 'Password must contain at least one lowercase letter' };
    }
    if (!/[0-9]/.test(value)) {
      return { isValid: false, message: 'Password must contain at least one number' };
    }
    if (!/[!@#$%^&*]/.test(value)) {
      return { isValid: false, message: 'Password must contain at least one special character' };
    }
    return { isValid: true, message: 'Password is strong' };
  },

  // Loan amount validation
  loanAmount: (value: number): { isValid: boolean; message: string } => {
    if (value < 10000) {
      return { isValid: false, message: 'Minimum loan amount is ₹10,000' };
    }
    if (value > 10000000) {
      return { isValid: false, message: 'Maximum loan amount is ₹1,00,00,000' };
    }
    return { isValid: true, message: '' };
  },

  // Loan term validation
  loanTerm: (value: number): { isValid: boolean; message: string } => {
    if (value < 6) {
      return { isValid: false, message: 'Minimum loan term is 6 months' };
    }
    if (value > 120) {
      return { isValid: false, message: 'Maximum loan term is 120 months' };
    }
    return { isValid: true, message: '' };
  },

  // File size validation
  fileSize: (size: number, maxSizeMB: number = 10): boolean => {
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    return size <= maxSizeBytes;
  },

  // File type validation
  fileType: (mimeType: string, allowedTypes: string[]): boolean => {
    return allowedTypes.includes(mimeType);
  },

  // Age validation (18+)
  age: (dateOfBirth: Date): boolean => {
    const today = new Date();
    const age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
      return age - 1 >= 18;
    }
    return age >= 18;
  },

  // URL validation
  url: (value: string): boolean => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  // Empty/Required field validation
  required: (value: any): boolean => {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (typeof value === 'number') return true;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return true;
  },

  // Name validation
  name: (value: string): boolean => {
    const nameRegex = /^[a-zA-Z\s]{2,50}$/;
    return nameRegex.test(value);
  },

  // Address validation
  address: (value: string): boolean => {
    return value.length >= 10 && value.length <= 500;
  },

  // Validate form
  validateForm: (data: Record<string, any>, rules: Record<string, any>): Record<string, string> => {
    const errors: Record<string, string> = {};

    Object.keys(rules).forEach((field) => {
      const value = data[field];
      const fieldRules = rules[field];

      if (fieldRules.required && !validators.required(value)) {
        errors[field] = `${field} is required`;
        return;
      }

      if (value) {
        if (fieldRules.pattern && !fieldRules.pattern.test(value)) {
          errors[field] = fieldRules.message || `Invalid ${field}`;
        }

        if (fieldRules.validator) {
          const result = fieldRules.validator(value);
          if (typeof result === 'object' && !result.isValid) {
            errors[field] = result.message;
          } else if (typeof result === 'boolean' && !result) {
            errors[field] = fieldRules.message || `Invalid ${field}`;
          }
        }

        if (fieldRules.minLength && value.length < fieldRules.minLength) {
          errors[field] = `${field} must be at least ${fieldRules.minLength} characters`;
        }

        if (fieldRules.maxLength && value.length > fieldRules.maxLength) {
          errors[field] = `${field} must not exceed ${fieldRules.maxLength} characters`;
        }

        if (fieldRules.min && value < fieldRules.min) {
          errors[field] = `${field} must be at least ${fieldRules.min}`;
        }

        if (fieldRules.max && value > fieldRules.max) {
          errors[field] = `${field} must not exceed ${fieldRules.max}`;
        }
      }
    });

    return errors;
  },
};