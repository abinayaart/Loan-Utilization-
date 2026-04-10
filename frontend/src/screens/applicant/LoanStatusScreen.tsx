import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { Card, ActivityIndicator, Chip, Button } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';
import { Loan } from '../../types/loan.types';
import { LoansStackParamList } from '../../navigation/ApplicantNavigator';

type LoanStatusScreenNavigationProp = StackNavigationProp<LoansStackParamList, 'LoanStatus'>;

interface Props {
  navigation: LoanStatusScreenNavigationProp;
}

export default function LoanStatusScreen({ navigation }: Props) {
  const { user } = useAuth();
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadLoans();
  }, []);

  const loadLoans = async () => {
    try {
      const response = await apiClient.get('/applicant/loans');
      setLoans(response.data);
    } catch (error: any) {
      console.error('Failed to load loans:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadLoans();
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

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2196F3" />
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
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <Card style={styles.summaryCard}>
          <Card.Content>
            <MaterialIcons name="account-balance" size={24} color="#2196F3" />
            <Text style={styles.summaryNumber}>{loans.length}</Text>
            <Text style={styles.summaryLabel}>Total Loans</Text>
          </Card.Content>
        </Card>

        <Card style={styles.summaryCard}>
          <Card.Content>
            <MaterialIcons name="check-circle" size={24} color="#4CAF50" />
            <Text style={styles.summaryNumber}>
              {loans.filter(l => l.status === 'approved').length}
            </Text>
            <Text style={styles.summaryLabel}>Approved</Text>
          </Card.Content>
        </Card>

        <Card style={styles.summaryCard}>
          <Card.Content>
            <MaterialIcons name="pending" size={24} color="#FF9800" />
            <Text style={styles.summaryNumber}>
              {loans.filter(l => ['draft', 'submitted', 'under_review'].includes(l.status)).length}
            </Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Loan List */}
      <Text style={styles.sectionTitle}>Your Loan Applications</Text>

      {loans.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <MaterialIcons name="receipt" size={64} color="#ccc" />
            <Text style={styles.emptyText}>No loan applications yet</Text>
            <Button
              mode="contained"
              onPress={() => navigation.navigate('LoanApplication')}
              style={styles.applyButton}
            >
              Apply for Loan
            </Button>
          </Card.Content>
        </Card>
      ) : (
        loans.map((loan) => (
          <TouchableOpacity
            key={loan.id}
            onPress={() => {
              console.log('Navigating to LoanDetails with loanId:', loan.id);
              navigation.navigate('LoanDetails', { loanId: loan.id });
            }}
          >
            <Card style={styles.loanCard}>
              <Card.Content>
                <View style={styles.loanHeader}>
                  <View style={styles.loanMainInfo}>
                    <Text style={styles.loanAmount}>
                      {formatCurrency(loan.loan_amount)}
                    </Text>
                    <Text style={styles.loanPurpose}>{loan.loan_purpose}</Text>
                  </View>
                  <Chip
                    icon={() => (
                      <MaterialIcons
                        name={getStatusIcon(loan.status)}
                        size={16}
                        color="#fff"
                      />
                    )}
                    style={[
                      styles.statusChip,
                      { backgroundColor: getStatusColor(loan.status) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {loan.status.replace('_', ' ').toUpperCase()}
                    </Text>
                  </Chip>
                </View>

                <View style={styles.loanDetails}>
                  <View style={styles.detailRow}>
                    <MaterialIcons name="calendar-today" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      Applied: {new Date(loan.application_date).toLocaleDateString()}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <MaterialIcons name="timer" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      Term: {loan.loan_term_months} months
                    </Text>
                  </View>

                  {loan.interest_rate && (
                    <View style={styles.detailRow}>
                      <MaterialIcons name="percent" size={16} color="#666" />
                      <Text style={styles.detailText}>
                        Interest: {loan.interest_rate}%
                      </Text>
                    </View>
                  )}

                  {loan.approval_date && (
                    <View style={styles.detailRow}>
                      <MaterialIcons name="check-circle" size={16} color="#4CAF50" />
                      <Text style={styles.detailText}>
                        Approved: {new Date(loan.approval_date).toLocaleDateString()}
                      </Text>
                    </View>
                  )}

                  {loan.rejection_reason && (
                    <View style={styles.detailRow}>
                      <MaterialIcons name="error" size={16} color="#F44336" />
                      <Text style={[styles.detailText, styles.rejectionText]}>
                        Reason: {loan.rejection_reason}
                      </Text>
                    </View>
                  )}
                </View>

                {(loan.status === 'draft' || loan.status === 'submitted') && (
                  <View style={styles.actionButtons}>
                    <Button
                      mode="outlined"
                      onPress={() => navigation.navigate('DocumentUpload', { loanId: loan.id })}
                      style={styles.actionButton}
                      icon="cloud-upload"
                    >
                      Upload Docs
                    </Button>
                  </View>
                )}
              </Card.Content>
            </Card>
          </TouchableOpacity>
        ))
      )}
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
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  summaryCard: {
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
    elevation: 4,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 5,
    color: '#333',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 20,
    marginTop: 20,
    marginBottom: 10,
    color: '#333',
  },
  emptyCard: {
    margin: 20,
    elevation: 4,
  },
  emptyContent: {
    alignItems: 'center',
    padding: 30,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
    marginBottom: 20,
  },
  applyButton: {
    paddingHorizontal: 20,
  },
  loanCard: {
    marginHorizontal: 20,
    marginBottom: 15,
    elevation: 4,
  },
  loanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  loanMainInfo: {
    flex: 1,
    marginRight: 10,
  },
  loanAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 2,
  },
  loanPurpose: {
    fontSize: 14,
    color: '#666',
  },
  statusChip: {
    height: 30,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  loanDetails: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  detailText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 8,
  },
  rejectionText: {
    color: '#F44336',
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 5,
  },
});