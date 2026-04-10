import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from '../screens/auth/LoginScreen';
import OTPVerificationScreen from '../screens/auth/OTPVerificationScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import UnderwriterLoginScreen from '../screens/auth/UnderwriterLoginScreen';

export type AuthStackParamList = {
  Login: undefined;
  OTPVerification: {
    mobileNumber: string;
    role: 'applicant' | 'underwriter';
    branchCode?: string;
    employeeId?: string;
  };
  Register: {
    mobileNumber: string;
    role: 'applicant' | 'underwriter';
    branchCode?: string;
    employeeId?: string;
  };
  UnderwriterLogin: undefined;
};

const Stack = createStackNavigator<AuthStackParamList>();

export const AuthNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#fff' },
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="UnderwriterLogin" component={UnderwriterLoginScreen} />
      <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
};