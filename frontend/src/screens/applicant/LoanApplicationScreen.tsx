import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { TextInput, Button, HelperText, RadioButton, Card } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useOffline } from '../../contexts/OfflineContext';
import apiClient from '../../api/client';
import { Picker } from '@react-native-picker/picker';

export default function LoanApplicationScreen({ navigation }: any) {
  const { user } = useAuth();
  const { isConnected, queueAction } = useOffline();
  
  const [formData, setFormData] = useState({
    loanAmount: '',
    loanPurpose: '',
    loanTerm: '12',
    employmentType: 'salaried',
    monthlyIncome: '',
    existingEmi: '',
  });
  
  const [loading, setLoading] = useState(false);
  const [eligibility, setEligibility] = useState<any>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    checkEligibility();
  }, [formData.loanAmount, formData.monthlyIncome, formData.existingEmi]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.loanAmount || parseFloat(formData.loanAmount) < 10000) {
      newErrors.loanAmount = 'Minimum loan amount is ₹10,000';
    }

    if (!formData.loanPurpose.trim()) {
      newErrors.loanPurpose = 'Loan purpose is required';
    }

    if (formData.employmentType === 'salaried' && !formData.monthlyIncome) {
      newErrors.monthlyIncome = 'Monthly income is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkEligibility = () => {
    if (!formData.loanAmount || !formData.monthlyIncome) {
      setEligibility(null);
      return;
    }

    const amount = parseFloat(formData.loanAmount);
    const income = parseFloat(formData.monthlyIncome);
    const emi = parseFloat(formData.existingEmi) || 0;

    // Simple eligibility check
    const maxEligible = income * 36; // 3 years income
    const monthlyObligation = emi;
    const proposedEmi = (amount * 0.01 * Math.pow(1.01, 12)) / (Math.pow(1.01, 12) - 1);
    const totalMonthlyObligation = monthlyObligation + proposedEmi;
    const dti = (totalMonthlyObligation / income) * 100;

    if (amount > maxEligible) {
      setEligibility({
        eligible: false,
        message: 'Loan amount exceeds your eligibility',
        maxAmount: maxEligible,
      });
    } else if (dti > 50) {
      setEligibility({
        eligible: false,
        message: 'Your debt-to-income ratio is too high',
        dti: dti.toFixed(1),
      });
    } else {
      setEligibility({
        eligible: true,
        message: 'You are eligible for this loan',
        maxAmount: maxEligible,
        dti: dti.toFixed(1),
      });
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    if (!eligibility?.eligible) {
      Alert.alert('Not Eligible', 'You are not eligible for this loan amount');
      return;
    }

    setLoading(true);
    try {
      const loanData = {
        loan_amount: parseFloat(formData.loanAmount),
        loan_purpose: formData.loanPurpose,
        loan_term_months: parseInt(formData.loanTerm),
      };

      let response;
      if (!isConnected) {
        // Queue for offline sync
        await queueAction({
          type: 'CREATE_LOAN',
          data: loanData,
          endpoint: '/applicant/loans',
          method: 'POST',
        });
        Alert.alert(
          'Success',
          'Loan application saved offline. It will be submitted when you are back online.'
        );
        navigation.goBack();
      } else {
        response = await apiClient.post('/applicant/loans', loanData);
        Alert.alert('Success', 'Loan application submitted successfully!');
        // Navigate to Loans tab to see the submitted loan
        navigation.navigate('LoansTab');
      }
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to submit application');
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
            <Text style={styles.sectionTitle}>Loan Details</Text>

            <TextInput
              label="Loan Amount (₹)"
              value={formData.loanAmount}
              onChangeText={(text) => setFormData({ ...formData, loanAmount: text })}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              error={!!errors.loanAmount}
            />
            {errors.loanAmount && <HelperText type="error">{errors.loanAmount}</HelperText>}

            <TextInput
              label="Loan Purpose"
              value={formData.loanPurpose}
              onChangeText={(text) => setFormData({ ...formData, loanPurpose: text })}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={styles.input}
              error={!!errors.loanPurpose}
            />
            {errors.loanPurpose && <HelperText type="error">{errors.loanPurpose}</HelperText>}

            <Text style={styles.label}>Loan Term</Text>
            <Picker
              selectedValue={formData.loanTerm}
              onValueChange={(value) => setFormData({ ...formData, loanTerm: value })}
              style={styles.picker}
            >
              <Picker.Item label="6 months" value="6" />
              <Picker.Item label="12 months" value="12" />
              <Picker.Item label="24 months" value="24" />
              <Picker.Item label="36 months" value="36" />
              <Picker.Item label="48 months" value="48" />
              <Picker.Item label="60 months" value="60" />
            </Picker>
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Employment & Income</Text>

            <Text style={styles.label}>Employment Type</Text>
            <RadioButton.Group
              onValueChange={(value) => setFormData({ ...formData, employmentType: value })}
              value={formData.employmentType}
            >
              <View style={styles.radioContainer}>
                <RadioButton.Item label="Salaried" value="salaried" />
                <RadioButton.Item label="Self-Employed" value="self-employed" />
              </View>
            </RadioButton.Group>

            <TextInput
              label="Monthly Income (₹)"
              value={formData.monthlyIncome}
              onChangeText={(text) => setFormData({ ...formData, monthlyIncome: text })}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              error={!!errors.monthlyIncome}
            />
            {errors.monthlyIncome && <HelperText type="error">{errors.monthlyIncome}</HelperText>}

            <TextInput
              label="Existing EMI (₹) - Optional"
              value={formData.existingEmi}
              onChangeText={(text) => setFormData({ ...formData, existingEmi: text })}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
            />
          </Card.Content>
        </Card>

        {eligibility && (
          <Card style={[styles.card, eligibility.eligible ? styles.eligibleCard : styles.ineligibleCard]}>
            <Card.Content>
              <Text style={styles.eligibilityTitle}>
                {eligibility.eligible ? '✓ Eligible' : '✗ Not Eligible'}
              </Text>
              <Text style={styles.eligibilityMessage}>{eligibility.message}</Text>
              {eligibility.maxAmount && (
                <Text style={styles.eligibilityDetail}>
                  Maximum eligible amount: ₹{eligibility.maxAmount.toLocaleString()}
                </Text>
              )}
              {eligibility.dti && (
                <Text style={styles.eligibilityDetail}>
                  Debt-to-Income Ratio: {eligibility.dti}%
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        <Button
          mode="contained"
          onPress={handleSubmit}
          loading={loading}
          disabled={loading}
          style={styles.submitButton}
        >
          {isConnected ? 'Submit Application' : 'Save Offline'}
        </Button>

        {!isConnected && (
          <HelperText type="info" style={styles.offlineNote}>
            You are offline. Application will be saved locally and synced when online.
          </HelperText>
        )}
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
    padding: 20,
  },
  card: {
    marginBottom: 20,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  input: {
    marginBottom: 10,
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    color: '#666',
  },
  picker: {
    marginBottom: 10,
    backgroundColor: '#f5f5f5',
  },
  radioContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  eligibleCard: {
    backgroundColor: '#e8f5e8',
  },
  ineligibleCard: {
    backgroundColor: '#ffebee',
  },
  eligibilityTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  eligibilityMessage: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  eligibilityDetail: {
    fontSize: 14,
    color: '#333',
  },
  submitButton: {
    marginTop: 10,
    paddingVertical: 8,
  },
  offlineNote: {
    textAlign: 'center',
    marginTop: 10,
  },
});