import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Card, Button, ActivityIndicator, Chip } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import apiClient from '../../api/client';
import { Loan } from '../../types/loan.types';

export default function LoanDetailsScreen({ route, navigation }: any) {
  const { loanId } = route.params;
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [documents, setDocuments] = useState<any[]>([]);
  const [canSubmit, setCanSubmit] = useState(false);
  const [repayments, setRepayments] = useState<any[]>([]);
  const [uploadingRepaymentId, setUploadingRepaymentId] = useState<number | null>(null);

  useEffect(() => {
    loadLoanDetails();
  }, [loanId]);

  const loadLoanDetails = async () => {
    try {
      console.log('Loading loan details for loanId:', loanId);
      const response = await apiClient.get(`/applicant/loans/${loanId}`);
      console.log('Loan details loaded:', response.data);
      setLoan(response.data);
      setRepayments(response.data.repayments || []);
      
      // Load documents to check if all required docs are uploaded
      await checkDocuments();
    } catch (error: any) {
      console.error('Failed to load loan details:', error);
      Alert.alert('Error', 'Failed to load loan details');
      navigation.goBack();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const checkDocuments = async () => {
    try {
      const response = await apiClient.get('/applicant/documents');
      const userDocs = response.data;
      setDocuments(userDocs);
      
      // Check if all required documents are available
      const requiredDocs = ['aadhaar', 'pan', 'salary_slip', 'bank_statement'];
      const availableTypes = userDocs.map((doc: any) => doc.document_type);
      const hasAllDocs = requiredDocs.every(type => availableTypes.includes(type));
      
      setCanSubmit(hasAllDocs);
    } catch (error) {
      console.error('Failed to check documents:', error);
    }
  };

  const handleSubmitLoan = async () => {
    if (!canSubmit) {
      Alert.alert(
        'Missing Documents',
        'Please upload all required documents (Aadhaar, PAN, Salary Slip, Bank Statement) before submitting.'
      );
      return;
    }

    Alert.alert(
      'Submit Loan Application',
      'Are you sure you want to submit this loan application? Once submitted, it will be reviewed by underwriters.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          onPress: async () => {
            setSubmitting(true);
            try {
              await apiClient.post(`/applicant/loans/${loanId}/submit`);
              Alert.alert(
                'Success',
                'Your loan application has been submitted successfully! Our underwriters will review it shortly.',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      // Refresh loan details to show new status
                      loadLoanDetails();
                    },
                  },
                ]
              );
            } catch (error: any) {
              const errorMsg = error.response?.data?.error || 'Failed to submit loan application';
              const missingDocs = error.response?.data?.missing_docs;
              
              if (missingDocs && missingDocs.length > 0) {
                Alert.alert(
                  'Missing Documents',
                  `Please upload the following documents: ${missingDocs.join(', ')}`,
                  [
                    {
                      text: 'Upload Now',
                      onPress: () => navigation.navigate('DocumentUpload', { loanId }),
                    },
                    { text: 'Cancel', style: 'cancel' },
                  ]
                );
              } else {
                Alert.alert('Error', errorMsg);
              }
            } finally {
              setSubmitting(false);
            }
          },
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLoanDetails();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#4CAF50';
      case 'rejected':
        return '#F44336';
      case 'draft':
      case 'submitted':
      case 'under_review':
        return '#FF9800';
      case 'disbursed':
        return '#2196F3';
      case 'closed':
        return '#9C27B0';
      default:
        return '#757575';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return 'check-circle';
      case 'rejected':
        return 'cancel';
      case 'draft':
        return 'edit';
      case 'submitted':
      case 'under_review':
        return 'hourglass-empty';
      case 'disbursed':
        return 'account-balance';
      case 'closed':
        return 'lock';
      default:
        return 'help';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const calculateEMI = (amount: number, rate: number, months: number) => {
    const monthlyRate = rate / 12 / 100;
    const emi = (amount * monthlyRate * Math.pow(1 + monthlyRate, months)) / 
                (Math.pow(1 + monthlyRate, months) - 1);
    return emi;
  };

  const handleUploadPaymentProof = async (repaymentId: number) => {
    try {
      // Pick document
      const result = await DocumentPicker.getDocumentAsync({
        type: ['image/*', 'application/pdf'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return;
      }

      setUploadingRepaymentId(repaymentId);

      // Upload file
      const formData = new FormData();
      formData.append('payment_proof', {
        uri: result.assets[0].uri,
        type: result.assets[0].mimeType || 'application/octet-stream',
        name: result.assets[0].name,
      } as any);

      await apiClient.post(`/applicant/repayments/${repaymentId}/pay`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      Alert.alert('Success', 'Payment proof uploaded successfully!');
      loadLoanDetails(); // Refresh to show updated status
    } catch (error: any) {
      console.error('Failed to upload payment proof:', error);
      Alert.alert('Error', error.response?.data?.error || 'Failed to upload payment proof');
    } finally {
      setUploadingRepaymentId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  if (!loan) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name="error" size={64} color="#ccc" />
        <Text style={styles.emptyText}>Loan not found</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Status Card */}
      <Card style={styles.statusCard}>
        <Card.Content>
          <View style={styles.statusHeader}>
            <MaterialIcons
              name={getStatusIcon(loan.status)}
              size={48}
              color={getStatusColor(loan.status)}
            />
            <View style={styles.statusInfo}>
              <Text style={styles.statusLabel}>Application Status</Text>
              <Chip
                icon={() => (
                  <MaterialIcons name={getStatusIcon(loan.status)} size={16} color="#fff" />
                )}
                style={[styles.statusChip, { backgroundColor: getStatusColor(loan.status) }]}
              >
                <Text style={styles.statusText}>
                  {loan.status.replace('_', ' ').toUpperCase()}
                </Text>
              </Chip>
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Loan Details Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Loan Details</Text>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Application ID</Text>
            <Text style={styles.value}>#{loan.id}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Loan Amount</Text>
            <Text style={[styles.value, styles.amount]}>
              {formatCurrency(loan.loan_amount)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Purpose</Text>
            <Text style={styles.value}>{loan.loan_purpose}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Tenure</Text>
            <Text style={styles.value}>{loan.loan_term_months} months</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Interest Rate</Text>
            <Text style={styles.value}>
              {loan.interest_rate ? `${loan.interest_rate}% p.a.` : 'To be decided'}
            </Text>
          </View>

          {loan.interest_rate && (
            <View style={styles.detailRow}>
              <Text style={styles.label}>Monthly EMI</Text>
              <Text style={[styles.value, styles.amount]}>
                {formatCurrency(calculateEMI(loan.loan_amount, loan.interest_rate, loan.loan_term_months))}
              </Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Text style={styles.label}>Application Date</Text>
            <Text style={styles.value}>
              {new Date(loan.application_date).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </Text>
          </View>

          {loan.approval_date && (
            <View style={styles.detailRow}>
              <Text style={styles.label}>Approval Date</Text>
              <Text style={styles.value}>
                {new Date(loan.approval_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            </View>
          )}

          {loan.disbursement_date && (
            <View style={styles.detailRow}>
              <Text style={styles.label}>Disbursement Date</Text>
              <Text style={styles.value}>
                {new Date(loan.disbursement_date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Text>
            </View>
          )}

          {loan.rejection_reason && (
            <View style={styles.rejectionBox}>
              <MaterialIcons name="info" size={20} color="#F44336" />
              <Text style={styles.rejectionText}>{loan.rejection_reason}</Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Repayments Card - Show only for approved loans */}
      {loan.status === 'approved' && repayments.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Repayment Schedule</Text>
            {repayments.map((repayment: any) => (
              <Card key={repayment.id} style={styles.repaymentCard}>
                <Card.Content>
                  <View style={styles.repaymentHeader}>
                    <Text style={styles.repaymentMonth}>Month {repayment.month_number}</Text>
                    <Chip
                      style={[
                        styles.statusChip,
                        {
                          backgroundColor: repayment.is_verified
                            ? '#4CAF50'
                            : repayment.is_paid
                            ? '#FF9800'
                            : '#9E9E9E',
                        },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {repayment.is_verified ? 'Verified' : repayment.is_paid ? 'Pending' : 'Not Paid'}
                      </Text>
                    </Chip>
                  </View>

                  <View style={styles.repaymentDetails}>
                    <View style={styles.repaymentRow}>
                      <MaterialIcons name="calendar-today" size={16} color="#666" />
                      <Text style={styles.repaymentLabel}>Due Date:</Text>
                      <Text style={styles.repaymentValue}>
                        {new Date(repayment.due_date).toLocaleDateString('en-IN')}
                      </Text>
                    </View>

                    <View style={styles.repaymentRow}>
                      <MaterialIcons name="attach-money" size={16} color="#666" />
                      <Text style={styles.repaymentLabel}>Amount:</Text>
                      <Text style={styles.repaymentValue}>
                        {formatCurrency(repayment.amount)}
                      </Text>
                    </View>

                    {repayment.paid_date && (
                      <View style={styles.repaymentRow}>
                        <MaterialIcons name="check-circle" size={16} color="#4CAF50" />
                        <Text style={styles.repaymentLabel}>Paid On:</Text>
                        <Text style={styles.repaymentValue}>
                          {new Date(repayment.paid_date).toLocaleDateString('en-IN')}
                        </Text>
                      </View>
                    )}
                  </View>

                  {!repayment.is_paid && (
                    <Button
                      mode="contained"
                      icon="upload"
                      onPress={() => handleUploadPaymentProof(repayment.id)}
                      loading={uploadingRepaymentId === repayment.id}
                      disabled={uploadingRepaymentId !== null}
                      style={styles.uploadButton}
                    >
                      Upload Payment Proof
                    </Button>
                  )}

                  {repayment.is_paid && !repayment.is_verified && (
                    <View style={styles.pendingVerification}>
                      <MaterialIcons name="hourglass-empty" size={20} color="#FF9800" />
                      <Text style={styles.pendingText}>
                        Awaiting underwriter verification
                      </Text>
                    </View>
                  )}

                  {repayment.is_verified && (
                    <View style={styles.verifiedBadge}>
                      <MaterialIcons name="verified" size={20} color="#4CAF50" />
                      <Text style={styles.verifiedText}>
                        Verified on {new Date(repayment.verified_at).toLocaleDateString('en-IN')}
                      </Text>
                    </View>
                  )}
                </Card.Content>
              </Card>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {loan.status === 'draft' && (
          <>
            <Button
              mode="contained"
              icon="send"
              onPress={handleSubmitLoan}
              loading={submitting}
              disabled={!canSubmit || submitting}
              style={[styles.actionButton, styles.submitButton]}
            >
              Submit Application
            </Button>
            {!canSubmit && (
              <Text style={styles.warningText}>
                ⚠️ Upload all required documents to enable submission
              </Text>
            )}
          </>
        )}
        
        <Button
          mode="contained"
          icon="description"
          onPress={() => navigation.navigate('DocumentUpload', { loanId: loan.id })}
          style={styles.actionButton}
        >
          {loan.status === 'draft' ? 'Upload Documents' : 'View Documents'}
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  statusCard: {
    margin: 16,
    marginBottom: 8,
    elevation: 4,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusInfo: {
    marginLeft: 16,
    flex: 1,
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  statusChip: {
    alignSelf: 'flex-start',
  },
  statusText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  card: {
    margin: 16,
    marginTop: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  rejectionBox: {
    flexDirection: 'row',
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  rejectionText: {
    flex: 1,
    marginLeft: 8,
    color: '#F44336',
    fontSize: 14,
  },
  actionsContainer: {
    padding: 16,
    paddingTop: 8,
  },
  actionButton: {
    marginBottom: 12,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
  },
  warningText: {
    fontSize: 12,
    color: '#FF9800',
    textAlign: 'center',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
  repaymentCard: {
    marginBottom: 12,
    elevation: 2,
    backgroundColor: '#fafafa',
  },
  repaymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  repaymentMonth: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  repaymentDetails: {
    marginBottom: 12,
  },
  repaymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  repaymentLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    flex: 1,
  },
  repaymentValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  uploadButton: {
    marginTop: 8,
    backgroundColor: '#2196F3',
  },
  pendingVerification: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#FFF3E0',
    borderRadius: 4,
    marginTop: 8,
  },
  pendingText: {
    fontSize: 14,
    color: '#FF9800',
    marginLeft: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#E8F5E9',
    borderRadius: 4,
    marginTop: 8,
  },
  verifiedText: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 8,
  },
});
