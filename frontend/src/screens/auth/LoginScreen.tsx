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
import { TextInput, Button, RadioButton, Snackbar, HelperText } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginScreen({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('applicant');
  
  // Underwriter State
  const [branchCode, setBranchCode] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  
  const { login, loginUnderwriter } = useAuth(); // login sends OTP for applicant

  const onDismissSnackbar = () => setSnackbarVisible(false);

  const handleSendOTP = async () => {
    if (!email || !validateEmail(email)) {
      setSnackbarMessage('Please enter a valid email address');
      setSnackbarVisible(true);
      return;
    }

    setLoading(true);
    try {
      // Default purpose is 'login', which checks if user exists
      await login(email, 'login');
      navigation.navigate('OTPVerification', { email, role });
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Failed to send OTP';
      console.log('Login failed:', msg);
      setSnackbarMessage(msg);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const handleUnderwriterLogin = async () => {
    if (!branchCode || !employeeId || !password) {
      setSnackbarMessage('Please fill in all fields');
      setSnackbarVisible(true);
      return;
    }

    setLoading(true);
    try {
      await loginUnderwriter(branchCode, employeeId, password);
       // Navigation handled by auth state change
    } catch (error: any) {
      const msg = error.response?.data?.error || 'Invalid credentials';
      setSnackbarMessage(msg);
      setSnackbarVisible(true);
    } finally {
      setLoading(false);
    }
  };

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>Microfinance</Text>
          <Text style={styles.subtitle}>Loan Application & Tracking System</Text>
        </View>

        <View style={styles.form}>
           <Text style={styles.label}>I am a:</Text>
          <RadioButton.Group onValueChange={setRole} value={role}>
            <View style={styles.radioContainer}>
              <RadioButton.Item label="Loan Applicant" value="applicant" />
              <RadioButton.Item label="Underwriter" value="underwriter" />
            </View>
          </RadioButton.Group>

          {role === 'applicant' ? (
            <>
              <TextInput
                label="Email Address"
                value={email}
                onChangeText={setEmail}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
                left={<TextInput.Icon icon="email" />}
              />
              <Button
                mode="contained"
                onPress={handleSendOTP}
                loading={loading}
                disabled={loading}
                style={styles.button}
              >
                Send OTP
              </Button>
            </>
          ) : (
            <>
              <TextInput
                label="Branch Code"
                value={branchCode}
                onChangeText={setBranchCode}
                mode="outlined"
                style={styles.input}
              />
              <TextInput
                label="Employee ID"
                value={employeeId}
                onChangeText={setEmployeeId}
                mode="outlined"
                style={styles.input}
              />
              <TextInput
                label="Password"
                value={password}
                onChangeText={setPassword}
                mode="outlined"
                secureTextEntry
                style={styles.input}
              />
              <Button
                mode="contained"
                onPress={handleUnderwriterLogin}
                loading={loading}
                disabled={loading}
                style={styles.button}
              >
                Login
              </Button>
            </>
          )}

          <Button
            mode="text"
            onPress={() => navigation.navigate('Register', { role })}
            style={styles.linkButton}
          >
            New User? Register Here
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
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
  },
  form: {
    width: '100%',
  },
  input: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 10,
    color: '#333',
  },
  radioContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  button: {
    marginTop: 20,
    paddingVertical: 8,
  },
  linkButton: {
    marginTop: 15,
  },
  underwriterLink: {
    marginBottom: 10,
  },
});