import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { TextInput, Button, HelperText, Snackbar } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { validators } from '../../utils/validators';

export default function RegisterScreen({ route, navigation }: any) {
  const { email, role } = route.params || {};
  
  const [formData, setFormData] = useState({
    fullName: '',
    email: email || '', // Pre-fill if passed, else empty
    password: '',
    confirmPassword: '',
    mobileNumber: '', 
    // Underwriter specific
    branchCode: '',
    employeeId: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  
  const { register, login } = useAuth();
  
  // Update state if params change
  React.useEffect(() => {
      if(email) {
          // nothing to do, just use email param
      }
  }, [email]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    }

    if (!validators.email(formData.email)) {
      newErrors.email = 'Valid email is required';
    }
    
    const passwordCheck = validators.password(formData.password);
    if (!passwordCheck.isValid) {
      newErrors.password = passwordCheck.message;
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Mobile number validation
    if (!formData.mobileNumber || !validators.mobile(formData.mobileNumber)) {
        newErrors.mobileNumber = "Enter a valid 10-digit mobile number";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      console.log('Validation failed with errors:', newErrors);
    }
    return Object.keys(newErrors).length === 0;
  };

  const isEmailVerified = !!email;

  const handleRegister = async () => {
    console.log('handleRegister called');
    if (!validateForm()) {
      console.log('Validation failed', errors);
      return;
    }

    setLoading(true);
    try {
      const userData = {
        email: formData.email, 
        mobile_number: formData.mobileNumber, 
        full_name: formData.fullName,
        password: formData.password,
        role: role || 'applicant',
        branch_code: role === 'underwriter' ? formData.branchCode : undefined,
        employee_id: role === 'underwriter' ? formData.employeeId : undefined,
      };
      
      console.log('Registering user with data:', { ...userData, password: '***' });

      if (isEmailVerified) {
        // Already verified via OTP Login flow, just register
        console.log('Email verified, calling register API directly');
        await register(userData);
        console.log('Registration successful, navigating to dashboard');
        // navigateToDashboard(); // Removed: AppNavigator handles this transition
      } else {
        // Not verified (Registration flow), send OTP first
        // We use the login function to send OTP, or a specific sendOTP function if available
        // login(email) sends OTP.
        // We need to import login from useAuth
        console.log('Email not verified, sending OTP via login API for:', userData.email);
        await login(userData.email, 'registration');
        
        // Navigate to OTP screen with userData to complete registration there
        console.log('OTP sent, navigating to OTPVerification');
        navigation.navigate('OTPVerification', { 
            email: userData.email, 
            role: userData.role,
            registrationData: userData 
        });
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || 'Registration Failed. Please try again.';
      console.error('Registration Error:', errorMessage, error);
      // Show customized error via Snackbar instead of Alert
      setSnackbarMessage(errorMessage);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const navigateToDashboard = () => {
      if (role === 'applicant') {
        navigation.navigate('ApplicantDashboard');
      } else {
        navigation.navigate('UnderwriterDashboard');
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
          <Text style={styles.title}>Complete Registration</Text>
          <Text style={styles.subtitle}>
            {email ? `Create your applicant account for ${email}` : 'Create your new account'}
          </Text>
        </View>

        <View style={styles.form}>
           <TextInput
            label="Email"
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            mode="outlined"
            disabled={!!email} // Disable only if passed from OTP verification
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            error={!!errors.email}
          />
          {errors.email && <HelperText type="error">{errors.email}</HelperText>}
          
          {/* ... existing fields ... */}

          <TextInput
            label="Full Name"
            value={formData.fullName}
            onChangeText={(text) => setFormData({ ...formData, fullName: text })}
            mode="outlined"
            style={styles.input}
            error={!!errors.fullName}
          />
          {errors.fullName && <HelperText type="error">{errors.fullName}</HelperText>}

          <TextInput
             label="Mobile Number"
             value={formData.mobileNumber}
             onChangeText={(text) => setFormData({ ...formData, mobileNumber: text })}
             mode="outlined"
             keyboardType="phone-pad"
             maxLength={10}
             style={styles.input}
             error={!!errors.mobileNumber}
          />
           {errors.mobileNumber && <HelperText type="error">{errors.mobileNumber}</HelperText>}

          <TextInput
            label="Password"
            value={formData.password}
            onChangeText={(text) => setFormData({ ...formData, password: text })}
            mode="outlined"
            secureTextEntry
            style={styles.input}
            error={!!errors.password}
          />
          {errors.password && <HelperText type="error">{errors.password}</HelperText>}

          <TextInput
            label="Confirm Password"
            value={formData.confirmPassword}
            onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
            mode="outlined"
            secureTextEntry
            style={styles.input}
            error={!!errors.confirmPassword}
          />
          {errors.confirmPassword && <HelperText type="error">{errors.confirmPassword}</HelperText>}

          {role === 'underwriter' && (
            <>
              <TextInput
                label="Branch Code"
                value={formData.branchCode}
                onChangeText={(text) => setFormData({ ...formData, branchCode: text })}
                mode="outlined"
                style={styles.input}
                error={!!errors.branchCode}
              />
              {errors.branchCode && <HelperText type="error">{errors.branchCode}</HelperText>}

              <TextInput
                label="Employee ID"
                value={formData.employeeId}
                onChangeText={(text) => setFormData({ ...formData, employeeId: text })}
                mode="outlined"
                style={styles.input}
                error={!!errors.employeeId}
              />
              {errors.employeeId && <HelperText type="error">{errors.employeeId}</HelperText>}
            </>
          )}

          <Button
            mode="contained"
            onPress={handleRegister}
            loading={loading}
            disabled={loading}
            style={styles.button}
          >
            Register
          </Button>
        </View>

        <Snackbar
          visible={snackbarVisible}
          onDismiss={onDismissSnackbar}
          duration={3000}
          action={{
            label: 'OK',
            onPress: () => {
              // Do something (optional)
            },
          }}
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
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 10,
  },
  button: {
    marginTop: 30,
    paddingVertical: 8,
  },
});