import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Card, ActivityIndicator, Chip, Button } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';
import { Loan } from '../../types/loan.types';
import { Document, Asset } from '../../types/document.types';

interface ApplicantData {
  id: number;
  full_name: string;
  email: string;
  mobile_number: string;
  is_verified: boolean;
  created_at: string;
}

interface ApplicantProfileProps {
  route?: any;
  navigation?: any;
  applicantId?: number;
}

export default function ApplicantProfileScreen({ route, navigation }: ApplicantProfileProps) {
  const { applicantId } = route?.params || {};
  const { user, logout } = useAuth();
  
  const [applicant, setApplicant] = useState<ApplicantData | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [creditScore, setCreditScore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'loans' | 'documents' | 'profile'>('profile');

  useEffect(() => {
    loadApplicantData();
  }, []);

  const loadApplicantData = async () => {
    try {
      // Use applicantId if provided (for underwriters), otherwise use logged-in user's id
      const userId = applicantId || user?.id;
      
      // Fetch applicant details
      const applicantResponse = await apiClient.get(`/users/${userId}`);
      setApplicant(applicantResponse.data);

      // Fetch loans
      const loansResponse = await apiClient.get(`/applicant/loans?user_id=${userId}`);
      setLoans(loansResponse.data);

      // Fetch documents
      const docsResponse = await apiClient.get(`/documents/user/${userId}`);
      setDocuments(docsResponse.data);

      // Only fetch credit score if viewing an applicant profile
      // Credit scores are only for applicants, not underwriters
      const isViewingApplicant = applicantId || user?.role === 'applicant';
      if (isViewingApplicant) {
        const creditResponse = await apiClient.get(`/applicant/credit-score?user_id=${userId}`);
        setCreditScore(creditResponse.data);
      }
    } catch (error) {
      console.error('Failed to load applicant data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadApplicantData();
  };

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        { text: "OK", onPress: () => logout() }
      ]
    );
  };

  const getCreditScoreColor = (score: number) => {
    if (score <= 0 || score === -1) return '#9E9E9E'; // No History
    if (score >= 750) return '#4CAF50'; // Excellent (750-900)
    if (score >= 700) return '#8BC34A'; // Good (700-749)
    if (score >= 650) return '#FF9800'; // Fair (650-699)
    if (score >= 500) return '#FF5722'; // Poor (500-649)
    return '#F44336'; // Very Poor (300-499)
  };

  const getCreditScoreRating = (score: number) => {
    if (score <= 0 || score === -1) return 'No Credit History';
    if (score >= 750) return 'Excellent';
    if (score >= 700) return 'Good';
    if (score >= 650) return 'Fair';
    if (score >= 500) return 'Poor';
    return 'Very Poor';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getDocumentStats = () => {
    const total = documents.length;
    const verified = documents.filter(d => d.is_verified).length;
    const pending = total - verified;
    return { total, verified, pending };
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  const docStats = getDocumentStats();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.avatarContainer}>
            <Text style={styles.avatarText}>
              {applicant?.full_name?.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.applicantName}>{applicant?.full_name}</Text>
            <Text style={styles.applicantContact}>{applicant?.email}</Text>
            <Text style={styles.applicantContact}>+91 {applicant?.mobile_number}</Text>
          </View>
          {!applicantId && (
            <TouchableOpacity onPress={handleLogout}>
              <MaterialIcons name="logout" size={24} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'profile' && styles.activeTab]}
          onPress={() => setActiveTab('profile')}
        >
          <MaterialIcons
            name="person"
            size={20}
            color={activeTab === 'profile' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, activeTab === 'profile' && styles.activeTabText]}>
            Profile
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'loans' && styles.activeTab]}
          onPress={() => setActiveTab('loans')}
        >
          <MaterialIcons
            name="account-balance"
            size={20}
            color={activeTab === 'loans' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, activeTab === 'loans' && styles.activeTabText]}>
            Loans ({loans.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'documents' && styles.activeTab]}
          onPress={() => setActiveTab('documents')}
        >
          <MaterialIcons
            name="description"
            size={20}
            color={activeTab === 'documents' ? '#2196F3' : '#666'}
          />
          <Text style={[styles.tabText, activeTab === 'documents' && styles.activeTabText]}>
            Documents ({docStats.total})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'profile' && (
          <>
            {(applicantId || user?.role === 'applicant') && (
              <Card style={styles.creditCard}>
                <Card.Content>
                  <Text style={styles.sectionTitle}>Credit Score</Text>
                  <View style={styles.scoreContainer}>
                    <View
                      style={[
                        styles.scoreCircle,
                        { backgroundColor: getCreditScoreColor(creditScore?.score || 0) }
                      ]}
                    >
                      <Text style={styles.scoreValue}>
                        {(creditScore?.score && creditScore.score > 0) ? creditScore.score : 'NH'}
                      </Text>
                    </View>
                    <View style={styles.scoreInfo}>
                      <Text style={styles.scoreRating}>
                        Rating: {getCreditScoreRating(creditScore?.score || 0)}
                      </Text>
                      <Text style={styles.scoreDate}>
                        Last Updated: {creditScore?.last_updated 
                          ? new Date(creditScore.last_updated).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) 
                          : 'Never'}
                      </Text>
                      {creditScore?.score > 0 && (
                        <Text style={styles.scoreRange}>
                          Range: 300 - 900
                        </Text>
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            )}


            <Card style={styles.infoCard}>
              <Card.Content>
                <Text style={styles.sectionTitle}>Personal Information</Text>
                
                <View style={styles.infoRow}>
                  <MaterialIcons name="email" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>
                    {applicant?.email}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <MaterialIcons name="phone" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Mobile:</Text>
                  <Text style={styles.infoValue}>
                    +91 {applicant?.mobile_number}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <MaterialIcons name="calendar-today" size={20} color="#666" />
                  <Text style={styles.infoLabel}>Member Since:</Text>
                  <Text style={styles.infoValue}>
                    {applicant?.created_at ? new Date(applicant.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A'}
                  </Text>
                </View>
              </Card.Content>
            </Card>

            <Card style={styles.summaryCard}>
              <Card.Content>
                <Text style={styles.sectionTitle}>Document Summary</Text>
                
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{docStats.total}</Text>
                    <Text style={styles.statLabel}>Total Documents</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#4CAF50' }]}>
                      {docStats.verified}
                    </Text>
                    <Text style={styles.statLabel}>Verified</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#FF9800' }]}>
                      {docStats.pending}
                    </Text>
                    <Text style={styles.statLabel}>Pending</Text>
                  </View>
                </View>

                <Button
                  mode="outlined"
                  onPress={() => setActiveTab('documents')}
                  style={styles.viewAllButton}
                >
                  View All Documents
                </Button>
              </Card.Content>
            </Card>
          </>
        )}

        {activeTab === 'loans' && (
          <View style={styles.tabContent}>
            {loans.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Card.Content>
                  <MaterialIcons name="receipt" size={48} color="#ccc" />
                  <Text style={styles.emptyText}>No loan applications</Text>
                </Card.Content>
              </Card>
            ) : (
              loans.map((loan) => (
                <TouchableOpacity
                  key={loan.id}
                  onPress={() => navigation?.navigate('LoanReview', { loanId: loan.id })}
                >
                  <Card style={styles.loanCard}>
                    <Card.Content>
                      <View style={styles.loanHeader}>
                        <Text style={styles.loanAmount}>
                          {formatCurrency(loan.loan_amount)}
                        </Text>
                        <Chip
                          style={[
                            styles.loanStatus,
                            { backgroundColor: 
                              loan.status === 'approved' ? '#4CAF50' :
                              loan.status === 'rejected' ? '#F44336' :
                              loan.status === 'disbursed' ? '#2196F3' : '#FF9800'
                            }
                          ]}
                        >
                          <Text style={styles.statusText}>{loan.status}</Text>
                        </Chip>
                      </View>
                      <Text style={styles.loanPurpose}>{loan.loan_purpose}</Text>
                      <Text style={styles.loanDate}>
                        Applied: {new Date(loan.application_date).toLocaleDateString()}
                      </Text>
                      {loan.interest_rate && (
                        <Text style={styles.loanInterest}>
                          Interest: {loan.interest_rate}%
                        </Text>
                      )}
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {activeTab === 'documents' && (
          <View style={styles.tabContent}>
            {documents.length === 0 ? (
              <Card style={styles.emptyCard}>
                <Card.Content>
                  <MaterialIcons name="cloud-off" size={48} color="#ccc" />
                  <Text style={styles.emptyText}>No documents uploaded</Text>
                </Card.Content>
              </Card>
            ) : (
              documents.map((doc) => (
                <Card key={doc.id} style={styles.documentCard}>
                  <Card.Content>
                    <View style={styles.documentRow}>
                      <MaterialIcons
                        name={doc.mime_type?.includes('pdf') ? 'picture-as-pdf' : 'image'}
                        size={30}
                        color={doc.is_verified ? '#4CAF50' : '#FF9800'}
                      />
                      <View style={styles.documentInfo}>
                        <Text style={styles.documentName}>{doc.file_name}</Text>
                        <Text style={styles.documentType}>
                          {doc.document_type.replace('_', ' ').toUpperCase()}
                        </Text>
                        {doc.document_number && (
                          <Text style={styles.documentNumber}>#{doc.document_number}</Text>
                        )}
                        <View style={styles.documentMeta}>
                          <Chip
                            style={[
                              styles.docStatusChip,
                              { backgroundColor: doc.is_verified ? '#4CAF50' : '#FF9800' }
                            ]}
                          >
                            {doc.is_verified ? 'Verified' : 'Pending'}
                          </Chip>
                          <Text style={styles.documentDate}>
                            {new Date(doc.uploaded_at).toLocaleDateString()}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </Card.Content>
                </Card>
              ))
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
  header: {
    backgroundColor: '#2196F3',
    padding: 20,
    paddingTop: 40,
    paddingBottom: 30,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  avatarText: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  headerInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  applicantContact: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 2,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    elevation: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#2196F3',
  },
  tabText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 5,
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  creditCard: {
    marginBottom: 20,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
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
  },
  scoreRange: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  infoCard: {
    marginBottom: 20,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
    width: 120,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
  },
  statusChip: {
    height: 24,
  },
  summaryCard: {
    marginBottom: 20,
    elevation: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  viewAllButton: {
    marginTop: 10,
  },
  tabContent: {
    paddingBottom: 20,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 30,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
  loanCard: {
    marginBottom: 15,
    elevation: 2,
  },
  loanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  loanAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  loanStatus: {
    height: 24,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  loanPurpose: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  loanDate: {
    fontSize: 12,
    color: '#999',
  },
  loanInterest: {
    fontSize: 12,
    color: '#4CAF50',
    marginTop: 5,
  },
  documentCard: {
    marginBottom: 10,
    elevation: 2,
  },
  documentRow: {
    flexDirection: 'row',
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
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  docStatusChip: {
    height: 22,
    marginRight: 10,
  },
  documentDate: {
    fontSize: 11,
    color: '#999',
  },
});