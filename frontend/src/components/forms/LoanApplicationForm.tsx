import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { colors } from '../../styles/colors';
import { validators } from '../../utils/validators';
import loanAPI from '../../api/loan';

interface LoanApplicationFormProps {
  onSubmit: (data: any) => void;
  initialData?: any;
  isSubmitting?: boolean;
}

export const LoanApplicationForm: React.FC<LoanApplicationFormProps> = ({
  onSubmit,
  initialData,
  isSubmitting = false,
}) => {
  const [formData, setFormData] = useState({
    loanAmount: initialData?.loan_amount?.toString() || '',
    loanPurpose: initialData?.loan_purpose || '',
    loanTerm: initialData?.loan_term_months?.toString() || '12',
    employmentType: initialData?.employment_type || 'salaried',
    monthlyIncome: initialData?.monthly_income?.toString() || '',
    existingEmi: initialData?.existing_emi?.toString() || '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [eligibility, setEligibility] = useState<any>(null);
  const [emiCalculation, setEmiCalculation] = useState<any>(null);

  useEffect(() => {
    checkEligibility();
  }, [formData.loanAmount, formData.monthlyIncome, formData.existingEmi]);

  useEffect(() => {
    if (formData.loanAmount && eligibility?.eligible) {
      calculateEMI();
    }
  }, [formData.loanAmount, formData.loanTerm, eligibility]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Loan amount validation
    if (!formData.loanAmount) {
      newErrors.loanAmount = 'Loan amount is required';
    } else {
      const amount = parseFloat(formData.loanAmount);
      const amountValidation = validators.loanAmount(amount);
      if (!amountValidation.isValid) {
        newErrors.loanAmount = amountValidation.message;
      }
    }

    // Loan purpose validation
    if (!formData.loanPurpose.trim()) {
      newErrors.loanPurpose = 'Loan purpose is required';
    } else if (formData.loanPurpose.length < 10) {
      newErrors.loanPurpose = 'Please provide more details about the purpose';
    }

    // Loan term validation
    const term = parseInt(formData.loanTerm);
    const termValidation = validators.loanTerm(term);
    if (!termValidation.isValid) {
      newErrors.loanTerm = termValidation.message;
    }

    // Income validation
    if (formData.employmentType === 'salaried' && !formData.monthlyIncome) {
      newErrors.monthlyIncome = 'Monthly income is required';
    } else if (formData.monthlyIncome) {
      const income = parseFloat(formData.monthlyIncome);
      if (income < 5000) {
        newErrors.monthlyIncome = 'Minimum monthly income should be ₹5,000';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const checkEligibility = async () => {
    if (!formData.loanAmount || !formData.monthlyIncome) {
      setEligibility(null);
      return;
    }

    try {
      const result = await loanAPI.checkEligibility(
        parseFloat(formData.loanAmount),
        parseFloat(formData.monthlyIncome),
        parseFloat(formData.existingEmi) || 0
      );
      setEligibility(result);
    } catch (error) {
      console.error('Failed to check eligibility:', error);
    }
  };

  const calculateEMI = async () => {
    try {
      const result = await loanAPI.calculateEMI(
        parseFloat(formData.loanAmount),
        eligibility?.interest_rate || 10.5,
        parseInt(formData.loanTerm)
      );
      setEmiCalculation(result);
    } catch (error) {
      console.error('Failed to calculate EMI:', error);
    }
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      return;
    }

    if (!eligibility?.eligible) {
      Alert.alert(
        'Not Eligible',
        eligibility?.message || 'You are not eligible for this loan amount'
      );
      return;
    }

    onSubmit({
      loan_amount: parseFloat(formData.loanAmount),
      loan_purpose: formData.loanPurpose,
      loan_term_months: parseInt(formData.loanTerm),
      employment_type: formData.employmentType,
      monthly_income: parseFloat(formData.monthlyIncome) || undefined,
      existing_emi: parseFloat(formData.existingEmi) || undefined,
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Loan Details</Text>

        <Input
          label="Loan Amount (₹)"
          value={formData.loanAmount}
          onChangeText={(text) => setFormData({ ...formData, loanAmount: text })}
          keyboardType="numeric"
          placeholder="Enter amount"
          error={errors.loanAmount}
          leftIcon="attach-money"
        />

        <Input
          label="Loan Purpose"
          value={formData.loanPurpose}
          onChangeText={(text) => setFormData({ ...formData, loanPurpose: text })}
          multiline
          numberOfLines={3}
          placeholder="Describe the purpose of the loan"
          error={errors.loanPurpose}
          leftIcon="description"
        />

        <View style={styles.pickerContainer}>
          <Text style={styles.label}>Loan Term (months)</Text>
          <View style={styles.pickerWrapper}>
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
          </View>
          {errors.loanTerm && <Text style={styles.errorText}>{errors.loanTerm}</Text>}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Employment & Income</Text>

        <View style={styles.pickerContainer}>
          <Text style={styles.label}>Employment Type</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={formData.employmentType}
              onValueChange={(value) => setFormData({ ...formData, employmentType: value })}
              style={styles.picker}
            >
              <Picker.Item label="Salaried" value="salaried" />
              <Picker.Item label="Self-Employed" value="self-employed" />
              <Picker.Item label="Business" value="business" />
            </Picker>
          </View>
        </View>

        <Input
          label="Monthly Income (₹)"
          value={formData.monthlyIncome}
          onChangeText={(text) => setFormData({ ...formData, monthlyIncome: text })}
          keyboardType="numeric"
          placeholder="Enter monthly income"
          error={errors.monthlyIncome}
          leftIcon="trending-up"
        />

        <Input
          label="Existing EMI (₹) - Optional"
          value={formData.existingEmi}
          onChangeText={(text) => setFormData({ ...formData, existingEmi: text })}
          keyboardType="numeric"
          placeholder="Enter existing EMI if any"
          leftIcon="payment"
        />
      </View>

      {eligibility && (
        <View
          style={[
            styles.eligibilityContainer,
            { backgroundColor: eligibility.eligible ? '#E8F5E8' : '#FFEBEE' },
          ]}
        >
          <Text
            style={[
              styles.eligibilityTitle,
              { color: eligibility.eligible ? colors.success.main : colors.error.main },
            ]}
          >
            {eligibility.eligible ? '✓ Eligible' : '✗ Not Eligible'}
          </Text>
          <Text style={styles.eligibilityMessage}>{eligibility.message}</Text>
          {eligibility.max_amount && (
            <Text style={styles.eligibilityDetail}>
              Maximum eligible amount: ₹{eligibility.max_amount.toLocaleString()}
            </Text>
          )}
          {eligibility.interest_rate && (
            <Text style={styles.eligibilityDetail}>
              Estimated interest rate: {eligibility.interest_rate}%
            </Text>
          )}
        </View>
      )}

      {emiCalculation && eligibility?.eligible && (
        <View style={styles.emiContainer}>
          <Text style={styles.emiTitle}>EMI Calculation</Text>
          <View style={styles.emiRow}>
            <Text style={styles.emiLabel}>Monthly EMI:</Text>
            <Text style={styles.emiValue}>₹{emiCalculation.emi.toLocaleString()}</Text>
          </View>
          <View style={styles.emiRow}>
            <Text style={styles.emiLabel}>Total Interest:</Text>
            <Text style={styles.emiValue}>₹{emiCalculation.total_interest.toLocaleString()}</Text>
          </View>
          <View style={styles.emiRow}>
            <Text style={styles.emiLabel}>Total Payment:</Text>
            <Text style={styles.emiValue}>₹{emiCalculation.total_payment.toLocaleString()}</Text>
          </View>
        </View>
      )}

      <Button
        title={isSubmitting ? 'Submitting...' : 'Submit Application'}
        onPress={handleSubmit}
        loading={isSubmitting}
        disabled={isSubmitting || !eligibility?.eligible}
        fullWidth
        style={styles.submitButton}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    backgroundColor: colors.background.paper,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 16,
  },
  pickerContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: 8,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  errorText: {
    fontSize: 12,
    color: colors.error.main,
    marginTop: 4,
  },
  eligibilityContainer: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  eligibilityTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  eligibilityMessage: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 8,
  },
  eligibilityDetail: {
    fontSize: 14,
    color: colors.text.primary,
    marginTop: 4,
  },
  emiContainer: {
    backgroundColor: colors.background.paper,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  emiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 12,
  },
  emiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  emiLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  emiValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.primary.main,
  },
  submitButton: {
    marginBottom: 20,
  },
});