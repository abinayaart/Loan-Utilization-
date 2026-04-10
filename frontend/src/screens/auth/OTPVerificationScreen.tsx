import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  TextInput as RNTextInput,
} from 'react-native';
import { TextInput, Button, HelperText, Snackbar } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';

export default function OTPVerificationScreen({ route, navigation }: any) {
  const { email, role, registrationData } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timeLeft, setTimeLeft] = useState(60);
  const [loading, setLoading] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  
  const inputRefs = useRef<any[]>([]); // simplified type
  
  const { verifyOTP, login, register } = useAuth(); // login is reused for resend

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (timeLeft > 0) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [timeLeft]);

  const handleOtpChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    // Auto-focus next input
    if (text && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      Alert.alert('Error', 'Please enter 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      console.log(`Verifying OTP for ${email}`);
      const response = await verifyOTP(email, otpString);
      console.log('OTP Verified successfully', response);
      
      if (registrationData) {
        // User came from Registration flow, so calling register now
        console.log('Proceeding with final registration step for new user');
        await register(registrationData);
        console.log('Registration completed');
        // Navigation is handled automatically by AppNavigator when isAuthenticated becomes true
        return;
      }
      
      // Existing user login flow
      if (response.is_new_user) {
             // Login flow detected this user doesn't exist, redirect to Register
             console.log('User is new (from login flow), redirecting to Register screen');
             navigation.navigate('Register', { email, role });
      } else {
            // Existing user logged in
            console.log('Existing user logged in');
            // Navigation is handled automatically by AppNavigator when isAuthenticated becomes true
      }
    } catch (error: any) {
      // Check if error is from register or verifyOTP
      const errorMessage = error.response?.data?.error || 'Operation Failed';
      console.error('OTP Verification/Registration Error:', errorMessage, error);
      setSnackbarMessage(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setCanResend(false);
    setTimeLeft(60);
    setOtp(['', '', '', '', '', '']);
    
    try {
      await login(email);
      setSnackbarMessage('OTP resent to your email');
      setSnackbarVisible(true);
    } catch (error: any) {
      setSnackbarMessage(error.response?.data?.error || 'Failed to resend OTP');
      setSnackbarVisible(true);
      setCanResend(true); 
    }
  };

  const onDismissSnackbar = () => setSnackbarVisible(false);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Verify Email</Text>
          <Text style={styles.subtitle}>Enter the code sent to {email}</Text>
        </View>

        <View style={styles.otpContainer}>
          {otp.map((digit: string, index: number) => (
            <TextInput
              key={index}
              ref={(ref: any) => (inputRefs.current[index] = ref)}
              value={digit}
              onChangeText={(text) => handleOtpChange(text, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              keyboardType="number-pad"
              maxLength={1}
              style={styles.otpInput}
              textAlign="center"
              mode="outlined"
            />
          ))}
        </View>

        <Button
          mode="contained"
          onPress={handleVerifyOTP}
          loading={loading}
          disabled={loading}
          style={styles.button}
        >
          Verify OTP
        </Button>

        <View style={styles.resendContainer}>
          <Text>Didn't receive code? </Text>
          <Button
            mode="text"
            onPress={handleResendOTP}
            disabled={!canResend}
          >
            {canResend ? 'Resend OTP' : `Resend in ${timeLeft}s`}
          </Button>
        </View>

        <Snackbar
          visible={snackbarVisible}
          onDismiss={onDismissSnackbar}
          duration={3000}
        >
          {snackbarMessage}
        </Snackbar>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  otpInput: {
    width: 45,
    height: 55,
    textAlign: 'center',
    fontSize: 20,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  button: {
    marginTop: 20,
    paddingVertical: 8,
  },
});