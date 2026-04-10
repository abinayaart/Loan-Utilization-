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
import { TextInput, Button, HelperText, Card } from 'react-native-paper';
import apiClient from '../../api/client';

export default function UnderwriterLoginScreen({ navigation }: any) {
  const [formData, setFormData] = useState({
    branchCode: '',
    employeeId: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.branchCode.trim()) {
      newErrors.branchCode = 'Branch code is required';
    }

    if (!formData.employeeId.trim()) {
      newErrors.employeeId = 'Employee ID is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleValidate = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/auth/underwriter/validate', {
        branch_code: formData.branchCode,
        employee_id: formData.employeeId,
      });

      if (response.data.valid) {
        // Navigate to OTP verification with role
        navigation.navigate('OTPVerification', {
          mobileNumber: '', // Will be entered in OTP screen
          role: 'underwriter',
          branchCode: formData.branchCode,
          employeeId: formData.employeeId,
        });
      } else {
        Alert.alert('Validation Failed', 'Invalid branch code or employee ID');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Validation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.header}>
              <Text style={styles.title}>Underwriter Login</Text>
              <Text style={styles.subtitle}>
                Enter your bank credentials to continue
              </Text>
            </View>

            <TextInput
              label="Branch Code"
              value={formData.branchCode}
              onChangeText={(text) => setFormData({ ...formData, branchCode: text })}
              mode="outlined"
              style={styles.input}
              error={!!errors.branchCode}
              left={<TextInput.Affix text="BR" />}
            />
            {errors.branchCode && (
              <HelperText type="error">{errors.branchCode}</HelperText>
            )}

            <TextInput
              label="Employee ID"
              value={formData.employeeId}
              onChangeText={(text) => setFormData({ ...formData, employeeId: text })}
              mode="outlined"
              style={styles.input}
              error={!!errors.employeeId}
              left={<TextInput.Affix text="EMP" />}
            />
            {errors.employeeId && (
              <HelperText type="error">{errors.employeeId}</HelperText>
            )}

            <Button
              mode="contained"
              onPress={handleValidate}
              loading={loading}
              disabled={loading}
              style={styles.button}
            >
              Validate & Continue
            </Button>

            <Button
              mode="text"
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              Back to Login
            </Button>
          </Card.Content>
        </Card>

        <Card style={styles.infoCard}>
          <Card.Content>
            <Text style={styles.infoTitle}>Demo Credentials</Text>
            <Text style={styles.infoText}>Branch Code: BR001, BR002, BR003</Text>
            <Text style={styles.infoText}>Employee ID: EMP001, EMP002, EMP003</Text>
          </Card.Content>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    elevation: 4,
    marginBottom: 20,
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
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  input: {
    marginBottom: 10,
  },
  button: {
    marginTop: 20,
    paddingVertical: 8,
  },
  backButton: {
    marginTop: 10,
  },
  infoCard: {
    backgroundColor: '#e3f2fd',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#1976d2',
  },
  infoText: {
    fontSize: 14,
    color: '#1565c0',
    marginBottom: 5,
  },
});