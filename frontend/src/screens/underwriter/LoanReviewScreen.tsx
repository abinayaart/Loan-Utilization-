import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Card,
  ActivityIndicator,
  Chip,
  Button,
  TextInput,
  RadioButton,
  HelperText,
} from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';
import { Loan, CreditScore } from '../../types/loan.types';
import { Document, Asset } from '../../types/document.types';

interface LoanDetails {
  loan: Loan;
  applicant: any;
  documents: Document[];
  assets: Asset[];
  credit_score: CreditScore;
}

export default function LoanReviewScreen({ route, navigation }: any) {
  const { loanId } = route.params;
  const { user } = useAuth();
  
  const [loanDetails, setLoanDetails] = useState<LoanDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve');
  const [interestRate, setInterestRate] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'details' | 'documents' | 'repayments'>('details');
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    loadLoanDetails();
  }, []);

  const loadLoanDetails = async () => {
    try {
      const response = await apiClient.get(`/underwriter/loans/${loanId}`);
      setLoanDetails(response.data);
      
      // Check if current underwriter has already reviewed this loan
      if (response.data.reviews) {
        const myReview = response.data.reviews.find(
          (r: any) => r.underwriter_id === user?.id
        );
        setHasReviewed(!!myReview);
      }
      
      // Pre-fill interest rate based on credit score
      if (response.data.credit_score) {
        const score = response.data.credit_score.score;
        if (score >= 750) setInterestRate('8.5');
        else if (score >= 700) setInterestRate('10.5');
        else setInterestRate('13.5');
      }
    } catch (error) {
      console.error('Failed to load loan details:', error);
      Alert.alert('Error', 'Failed to load loan details');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyDocument = async (documentId: number, isVerified: boolean) => {
    try {
      await apiClient.post(`/underwriter/documents/${documentId}/verify`, {
        is_verified: isVerified,
        rejection_reason: isVerified ? null : 'Document does not meet requirements',
      });
      
      // Refresh documents
      loadLoanDetails();
      Alert.alert('Success', `Document ${isVerified ? 'verified' : 'rejected'}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to update document status');
    }
  };

  const handleViewDocument = async (document: Document) => {
    try {
      const url = `${apiClient.defaults.baseURL}/documents/${document.id}/file`;
      
      console.log('Opening document:', {
        documentId: document.id,
        fileName: document.file_name,
        url: url
      });
      
      // Open document in browser
      const result = await WebBrowser.openBrowserAsync(url, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
        controlsColor: '#2196F3',
      });
      
      console.log('Browser result:', result);
    } catch (error: any) {
      console.error('View error:', error);
      Alert.alert(
        'View Error',
        error.message || 'Failed to view document. Please try again.'
      );
    }
  };

  const handleVerifyRepayment = async (repaymentId: number, isVerified: boolean) => {
    try {
      await apiClient.post(`/underwriter/repayments/${repaymentId}/verify`, {
        is_verified: isVerified,
      });
      
      // Refresh loan details
      loadLoanDetails();
      Alert.alert('Success', `Repayment ${isVerified ? 'verified' : 'rejected'} successfully`);
    } catch (error: any) {
      console.error('Failed to verify repayment:', error);
      Alert.alert('Error', error.response?.data?.error || 'Failed to update repayment status');
    }
  };

  const handleViewRepaymentProof = async (repaymentId: number) => {
    try {
      const url = `${apiClient.defaults.baseURL}/underwriter/repayments/${repaymentId}/proof`;
      console.log('Opening repayment proof URL:', url);
      await WebBrowser.openBrowserAsync(url);
      console.log('Browser opened successfully for repayment proof');
    } catch (error) {
      console.error('Error opening repayment proof:', error);
      Alert.alert('Error', 'Failed to open repayment proof');
    }
  };

  const handleSubmitReview = async () => {
    if (reviewAction === 'approve' && !interestRate) {
      Alert.alert('Error', 'Please enter interest rate');
      return;
    }

    if (reviewAction === 'reject' && !rejectionReason) {
      Alert.alert('Error', 'Please provide rejection reason');
      return;
    }

    setSubmitting(true);
    try {
      const reviewData = {
        status: reviewAction === 'approve' ? 'approved' : 'rejected',
        interest_rate: reviewAction === 'approve' ? parseFloat(interestRate) : null,
        rejection_reason: reviewAction === 'reject' ? rejectionReason : null,
      };

      await apiClient.post(`/underwriter/loans/${loanId}/review`, reviewData);
      
      Alert.alert(
        'Success',
        `Loan ${reviewAction === 'approve' ? 'approved' : 'rejected'} successfully`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  if (!loanDetails) {
    return (
      <View style={styles.centered}>
        <Text>Loan details not found</Text>
      </View>
    );
  }

  const getCreditScoreColor = (score: number) => {
    if (!score || score <= 0 || score === -1) return '#9E9E9E'; // No History
    if (score >= 750) return '#4CAF50'; // Excellent (750-900)
    if (score >= 700) return '#8BC34A'; // Good (700-749)
    if (score >= 650) return '#FF9800'; // Fair (650-699)
    if (score >= 500) return '#FF5722'; // Poor (500-649)
    return '#F44336'; // Very Poor (300-499)
  };

  const getCreditScoreRating = (score: number) => {
    if (!score || score <= 0 || score === -1) return 'No Credit History';
    if (score >= 750) return 'Excellent';
    if (score >= 700) return 'Good';
    if (score >= 650) return 'Fair';
    if (score >= 500) return 'Poor';
    return 'Very Poor';
  };

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'details' && styles.activeTab]}
          onPress={() => setSelectedTab('details')}
        >
          <MaterialIcons
            name="info"
            size={20}
            color={selectedTab === 'details' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, selectedTab === 'details' && styles.activeTabText]}>
            Details
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'documents' && styles.activeTab]}
          onPress={() => setSelectedTab('documents')}
        >
          <MaterialIcons
            name="description"
            size={20}
            color={selectedTab === 'documents' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, selectedTab === 'documents' && styles.activeTabText]}>
            Documents
          </Text>
          {loanDetails.documents.filter(d => !d.is_verified).length > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {loanDetails.documents.filter(d => !d.is_verified).length}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, selectedTab === 'repayments' && styles.activeTab]}
          onPress={() => setSelectedTab('repayments')}
        >
          <MaterialIcons
            name="payment"
            size={20}
            color={selectedTab === 'repayments' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, selectedTab === 'repayments' && styles.activeTabText]}>
            Repayments
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {selectedTab === 'details' && (
          <>
            {/* Applicant Info */}
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.sectionTitle}>Applicant Information</Text>
                
                <View style={styles.infoRow}>
                  <MaterialIcons name="person" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Name:</Text>
                  <Text style={styles.infoValue}>{loanDetails.applicant.full_name}</Text>
                </View>

                <View style={styles.infoRow}>
                  <MaterialIcons name="email" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>{loanDetails.applicant.email}</Text>
                </View>

                <View style={styles.infoRow}>
                  <MaterialIcons name="phone" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Mobile:</Text>
                  <Text style={styles.infoValue}>{loanDetails.applicant.mobile_number}</Text>
                </View>
              </Card.Content>
            </Card>

            {/* Credit Score */}
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.sectionTitle}>Credit Score</Text>
                
                <View style={styles.scoreContainer}>
                  <View
                    style={[
                      styles.scoreCircle,
                      { backgroundColor: getCreditScoreColor(loanDetails.credit_score?.score || 0) }
                    ]}
                  >
                    <Text style={styles.scoreValue}>
                      {(loanDetails.credit_score?.score && loanDetails.credit_score.score > 0) 
                        ? loanDetails.credit_score.score 
                        : 'NH'}
                    </Text>
                  </View>
                  <View style={styles.scoreInfo}>
                    <Text style={styles.scoreRating}>
                      Rating: {getCreditScoreRating(loanDetails.credit_score?.score || 0)}
                    </Text>
                    {loanDetails.credit_score?.last_updated && (
                      <Text style={styles.scoreDate}>
                        Last Updated: {new Date(loanDetails.credit_score.last_updated).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </Text>
                    )}
                    {loanDetails.credit_score?.bureau && (
                      <Text style={styles.scoreBureau}>
                        Bureau: {loanDetails.credit_score.bureau}
                      </Text>
                    )}
                    {loanDetails.credit_score?.score > 0 && (
                      <Text style={styles.scoreRange}>
                        Range: 300 - 900
                      </Text>
                    )}
                  </View>
                </View>
              </Card.Content>
            </Card>

            {/* Loan Details */}
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.sectionTitle}>Loan Details</Text>
                
                <View style={styles.loanDetailRow}>
                  <Text style={styles.loanDetailLabel}>Amount:</Text>
                  <Text style={styles.loanDetailValue}>
                    ₹{loanDetails.loan.loan_amount.toLocaleString()}
                  </Text>
                </View>

                <View style={styles.loanDetailRow}>
                  <Text style={styles.loanDetailLabel}>Purpose:</Text>
                  <Text style={styles.loanDetailValue}>{loanDetails.loan.loan_purpose}</Text>
                </View>

                <View style={styles.loanDetailRow}>
                  <Text style={styles.loanDetailLabel}>Term:</Text>
                  <Text style={styles.loanDetailValue}>
                    {loanDetails.loan.loan_term_months} months
                  </Text>
                </View>

                <View style={styles.loanDetailRow}>
                  <Text style={styles.loanDetailLabel}>Applied:</Text>
                  <Text style={styles.loanDetailValue}>
                    {new Date(loanDetails.loan.application_date).toLocaleDateString()}
                  </Text>
                </View>
              </Card.Content>
            </Card>

            {/* Review Decision - Only show if not already reviewed */}
            {!hasReviewed && (
              <Card style={styles.card}>
                <Card.Content>
                  <Text style={styles.sectionTitle}>Review Decision</Text>

                  <RadioButton.Group
                    onValueChange={value => setReviewAction(value as 'approve' | 'reject')}
                    value={reviewAction}
                  >
                    <View style={styles.radioContainer}>
                      <RadioButton.Item label="Approve" value="approve" />
                      <RadioButton.Item label="Reject" value="reject" />
                    </View>
                  </RadioButton.Group>

                  {reviewAction === 'approve' && (
                    <>
                      <TextInput
                        label="Interest Rate (%)"
                        value={interestRate}
                        onChangeText={setInterestRate}
                        mode="outlined"
                        keyboardType="numeric"
                        style={styles.input}
                      />
                      <HelperText type="info">
                        Suggested rate based on credit score: 8.5% - 13.5%
                      </HelperText>
                    </>
                  )}

                  {reviewAction === 'reject' && (
                    <TextInput
                      label="Rejection Reason"
                      value={rejectionReason}
                      onChangeText={setRejectionReason}
                      mode="outlined"
                      multiline
                      numberOfLines={4}
                      style={styles.input}
                    />
                  )}

                  <Button
                    mode="contained"
                    onPress={handleSubmitReview}
                    loading={submitting}
                    disabled={submitting}
                    style={[
                      styles.submitButton,
                      { backgroundColor: reviewAction === 'approve' ? '#4CAF50' : '#F44336' }
                    ]}
                  >
                    {reviewAction === 'approve' ? 'Approve Loan' : 'Reject Loan'}
                  </Button>
                </Card.Content>
              </Card>
            )}

            {hasReviewed && (
              <Card style={styles.card}>
                <Card.Content>
                  <Text style={styles.sectionTitle}>Review Status</Text>
                  <Text style={styles.reviewedText}>You have already reviewed this loan.</Text>
                </Card.Content>
              </Card>
            )}
          </>
        )}

        {selectedTab === 'documents' && (
          <View style={styles.tabContent}>
            {loanDetails.documents.map((doc) => (
              <Card key={doc.id} style={styles.documentCard}>
                <Card.Content>
                  <View style={styles.documentHeader}>
                    <MaterialIcons
                      name={doc.mime_type?.includes('pdf') ? 'picture-as-pdf' : 'image'}
                      size={30}
                      color={doc.is_verified ? '#4CAF50' : '#FF9800'}
                    />
                    <View style={styles.documentInfo}>
                      <Text style={styles.documentName}>{doc.file_name}</Text>
                      <Text style={styles.documentType}>
                        Type: {doc.document_type.replace('_', ' ').toUpperCase()}
                      </Text>
                      {doc.document_number && (
                        <Text style={styles.documentNumber}>
                          Number: {doc.document_number}
                        </Text>
                      )}
                      <View style={styles.documentMeta}>
                        <Chip
                          style={[
                            styles.verificationChip,
                            { backgroundColor: doc.is_verified ? '#4CAF50' : '#FF9800' }
                          ]}
                        >
                          {doc.is_verified ? 'Verified' : 'Pending'}
                        </Chip>
                        <TouchableOpacity 
                          style={styles.iconButton} 
                          onPress={() => handleViewDocument(doc)}
                        >
                          <MaterialIcons name="visibility" size={24} color="#2196F3" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  {!doc.is_verified && (
                    <View style={styles.verificationActions}>
                      <Button
                        mode="contained"
                        onPress={() => handleVerifyDocument(doc.id, true)}
                        style={[styles.verifyButton, { backgroundColor: '#4CAF50' }]}
                        icon="check"
                      >
                        Verify
                      </Button>
                      <Button
                        mode="contained"
                        onPress={() => handleVerifyDocument(doc.id, false)}
                        style={[styles.verifyButton, { backgroundColor: '#F44336' }]}
                        icon="close"
                      >
                        Reject
                      </Button>
                    </View>
                  )}
                </Card.Content>
              </Card>
            ))}

            {loanDetails.documents.length === 0 && (
              <Text style={styles.emptyText}>No documents uploaded</Text>
            )}
          </View>
        )}

        {selectedTab === 'repayments' && (
          <View style={styles.tabContent}>
            {loanDetails.repayments && loanDetails.repayments.length > 0 ? (
              loanDetails.repayments.map((repayment: any) => (
                <Card key={repayment.id} style={styles.card}>
                  <Card.Content>
                    <View style={styles.repaymentHeader}>
                      <Text style={styles.repaymentMonth}>Month {repayment.month_number}</Text>
                      <Chip
                        style={[
                          styles.verificationChip,
                          {
                            backgroundColor: repayment.is_verified
                              ? '#4CAF50'
                              : repayment.is_paid
                              ? '#FF9800'
                              : '#9E9E9E',
                          },
                        ]}
                      >
                        {repayment.is_verified ? 'Verified' : repayment.is_paid ? 'Pending Verification' : 'Not Paid'}
                      </Chip>
                    </View>

                    <View style={styles.infoRow}>
                      <MaterialIcons name="calendar-today" size={20} color="#666" />
                      <Text style={styles.infoLabel}>Due Date:</Text>
                      <Text style={styles.infoValue}>
                        {new Date(repayment.due_date).toLocaleDateString()}
                      </Text>
                    </View>

                    <View style={styles.infoRow}>
                      <MaterialIcons name="attach-money" size={20} color="#666" />
                      <Text style={styles.infoLabel}>Amount:</Text>
                      <Text style={styles.infoValue}>₹{repayment.amount.toLocaleString()}</Text>
                    </View>

                    {repayment.paid_date && (
                      <View style={styles.infoRow}>
                        <MaterialIcons name="check-circle" size={20} color="#666" />
                        <Text style={styles.infoLabel}>Paid On:</Text>
                        <Text style={styles.infoValue}>
                          {new Date(repayment.paid_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}

                    {repayment.payment_proof_path && !repayment.is_verified && (
                      <View style={styles.verificationActions}>
                        <Text style={styles.paymentProofLabel}>Payment Proof:</Text>
                        <Button
                          mode="contained"
                          onPress={() => handleViewRepaymentProof(repayment.id)}
                          style={styles.viewProofButton}
                          icon="visibility"
                        >
                          View Proof
                        </Button>
                        <View style={styles.verifyButtonsRow}>
                          <Button
                            mode="contained"
                            onPress={() => handleVerifyRepayment(repayment.id, true)}
                            style={[styles.verifyButton, { backgroundColor: '#4CAF50' }]}
                            icon="check"
                          >
                            Verify
                          </Button>
                          <Button
                            mode="contained"
                            onPress={() => handleVerifyRepayment(repayment.id, false)}
                            style={[styles.verifyButton, { backgroundColor: '#F44336' }]}
                            icon="close"
                          >
                            Reject
                          </Button>
                        </View>
                      </View>
                    )}

                    {repayment.is_verified && repayment.verified_at && (
                      <View style={styles.verifiedInfo}>
                        <MaterialIcons name="verified" size={20} color="#4CAF50" />
                        <Text style={styles.verifiedText}>
                          Verified on {new Date(repayment.verified_at).toLocaleDateString()}
                        </Text>
                      </View>
                    )}

                    {repayment.is_verified && repayment.payment_proof_path && (
                      <Button
                        mode="outlined"
                        onPress={() => handleViewRepaymentProof(repayment.id)}
                        style={styles.viewProofButtonVerified}
                        icon="visibility"
                      >
                        View Proof
                      </Button>
                    )}
                  </Card.Content>
                </Card>
              ))
            ) : (
              <Text style={styles.emptyText}>
                {loanDetails.loan.status === 'approved' 
                  ? 'Repayment schedule will be generated after loan approval.'
                  : 'No repayment schedule available. Loan must be approved first.'}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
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
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    elevation: 4,
    paddingVertical: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    position: 'relative',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2196F3',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  badge: {
    position: 'absolute',
    top: 5,
    right: 20,
    backgroundColor: '#F44336',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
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
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    width: 60,
    marginLeft: 10,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  scoreInfo: {
    flex: 1,
  },
  scoreRating: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  scoreDate: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  scoreBureau: {
    fontSize: 12,
    color: '#999',
  },
  scoreRange: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  loanDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  loanDetailLabel: {
    fontSize: 14,
    color: '#666',
  },
  loanDetailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  radioContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  input: {
    marginBottom: 15,
  },
  submitButton: {
    marginTop: 10,
    paddingVertical: 8,
  },
  tabContent: {
    paddingBottom: 20,
  },
  documentCard: {
    marginBottom: 15,
    elevation: 2,
  },
  documentHeader: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  documentInfo: {
    flex: 1,
    marginLeft: 10,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  documentType: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  documentNumber: {
    fontSize: 12,
    color: '#2196F3',
    marginBottom: 5,
  },
  verificationChip: {
    alignSelf: 'flex-start',
    height: 24,
  },
  verificationActions: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  verifyButton: {
    flex: 1,
    marginHorizontal: 5,
  },
  assetCard: {
    marginBottom: 15,
    elevation: 2,
  },
  assetHeader: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  assetImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 10,
  },
  assetInfo: {
    flex: 1,
  },
  assetType: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  assetDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  assetLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  locationText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  assetDate: {
    fontSize: 11,
    color: '#999',
    marginBottom: 5,
  },
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 10,
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    padding: 30,
  },
  reviewedText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
  },
  repaymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  repaymentMonth: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  paymentProofLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginTop: 10,
    marginBottom: 5,
  },
  viewProofButton: {
    marginTop: 5,
    marginBottom: 10,
  },
  viewProofButtonVerified: {
    marginTop: 10,
  },
  verifyButtonsRow: {
    flexDirection: 'row',
    marginTop: 5,
    gap: 10,
  },
  verifiedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    padding: 10,
    backgroundColor: '#E8F5E9',
    borderRadius: 4,
  },
  verifiedText: {
    fontSize: 14,
    color: '#4CAF50',
    marginLeft: 8,
  },
});