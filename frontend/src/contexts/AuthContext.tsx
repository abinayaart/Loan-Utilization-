import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';

interface User {
  id: number;
  mobile_number: string;
  email: string;
  full_name: string;
  role: string;
  branch_code?: string;
  is_verified: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, purpose?: string) => Promise<any>;
  verifyOTP: (email: string, otp: string) => Promise<any>;
  loginUnderwriter: (branchCode: string, employeeId: string, password: string) => Promise<any>;
  register: (userData: any) => Promise<any>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('access_token');
      if (token) {
        // Mock profile check - in real app call API
        // const response = await apiClient.get('/auth/profile');
        // setUser(response.data);
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      await AsyncStorage.removeItem('access_token');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, purpose: string = 'login') => {
    try {
      console.log('AuthContext: Calling login (send-otp) for', email, 'with purpose:', purpose);
      const response = await apiClient.post('/auth/send-otp', { email, purpose });
      console.log('AuthContext: login success', response.data);
      return response.data;
    } catch (error) {
      console.error('AuthContext: login failed', error);
      throw error;
    }
  };

  const verifyOTP = async (email: string, otp: string) => {
    try {
      console.log('AuthContext: Verifying OTP');
      const response = await apiClient.post('/auth/verify-otp', {
        email,
        otp,
      });
      console.log('AuthContext: OTP verified', response.data); 
      
      if (response.data.access_token) {
        await AsyncStorage.setItem('access_token', response.data.access_token);
        setUser(response.data.user);
      }
      
      return response.data;
    } catch (error) {
      console.error('AuthContext: verifyOTP failed', error);
      throw error;
    }
  };

  const loginUnderwriter = async (branchCode: string, employeeId: string, password: string) => {
    try {
      console.log('AuthContext: logging in underwriter');
      const response = await apiClient.post('/auth/underwriter-login', {
        branch_code: branchCode,
        employee_id: employeeId,
        password
      });

      if (response.data.access_token) {
        await AsyncStorage.setItem('access_token', response.data.access_token);
        setUser(response.data.user);
      }
      return response.data;
    } catch (error) {
       console.error('AuthContext: Underwriter login failed', error);
      throw error;
    }
  };

  const register = async (userData: any) => {
    try {
      console.log('AuthContext: Registering user', userData.email);
      const response = await apiClient.post('/auth/register', userData);
      
      if (response.data.access_token) {
        await AsyncStorage.setItem('access_token', response.data.access_token);
        setUser(response.data.user);
      }
      return response.data;
    } catch (error) {
      console.error('AuthContext: Registration failed', error);
      throw error;
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('access_token');
    await AsyncStorage.removeItem('refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        verifyOTP,
        loginUnderwriter,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};