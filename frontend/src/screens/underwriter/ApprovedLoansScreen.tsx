import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { Card, ActivityIndicator, Chip, Searchbar } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import apiClient from '../../api/client';

interface ApprovedLoan {
  id: number;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string;
  loan_amount: number;
  loan_purpose: string;
  loan_term_months: number;
  interest_rate: number;
  status: string;
  approval_date: string;
  application_date: string;
  credit_score: {
    score: number;
    bureau: string;
  } | null;
}

export default function ApprovedLoansScreen({ navigation }: any) {
  const [loans, setLoans] = useState<ApprovedLoan[]>([]);
  const [filteredLoans, setFilteredLoans] = useState<ApprovedLoan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadApprovedLoans();
  }, []);

  useEffect(() => {
    filterLoans();
  }, [searchQuery, loans]);

  const loadApprovedLoans = async () => {
    try {
      // Fetch approved loans from backend
      const response = await apiClient.get('/underwriter/loans/approved');
      setLoans(response.data);
    } catch (error) {
      console.error('Failed to load approved loans:', error);
      // Mock data for now if API fails
      setLoans([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterLoans = () => {
    if (!searchQuery.trim()) {
      setFilteredLoans(loans);
      return;
    }

    const filtered = loans.filter(loan =>
      loan.applicant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loan.applicant_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loan.applicant_phone.includes(searchQuery) ||
      loan.loan_purpose.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredLoans(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadApprovedLoans();
  };

  const getCreditScoreColor = (score: number | null) => {
    if (!score || score <= 0 || score === -1) return '#9E9E9E';
    if (score >= 750) return '#4CAF50';
    if (score >= 700) return '#8BC34A';
    if (score >= 650) return '#FF9800';
    if (score >= 500) return '#FF5722';
    return '#F44336';
  };

  const calculateTotalRepayment = (amount: number, rate: number, months: number) => {
    const monthlyRate = rate / 100 / 12;
    const totalAmount = amount * (1 + monthlyRate * months);
    return totalAmount;
  };

  const renderLoanCard = ({ item }: { item: ApprovedLoan }) => {
    const totalRepayment = calculateTotalRepayment(
      item.loan_amount,
      item.interest_rate,
      item.loan_term_months
    );

    return (
      <TouchableOpacity
        onPress={() => navigation.navigate('LoanReview', { loanId: item.id })}
      >
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.cardHeader}>
              <View style={styles.applicantInfo}>
                <MaterialIcons name="check-circle" size={20} color="#4CAF50" />
                <Text style={styles.applicantName}>{item.applicant_name}</Text>
              </View>
              <Chip icon="verified" style={styles.approvedChip}>
                <Text style={styles.approvedText}>APPROVED</Text>
              </Chip>
            </View>

            <View style={styles.detailsRow}>
              <View style={styles.detailItem}>
                <MaterialIcons name="email" size={16} color="#666" />
                <Text style={styles.detailText}>{item.applicant_email}</Text>
              </View>
              <View style={styles.detailItem}>
                <MaterialIcons name="phone" size={16} color="#666" />
                <Text style={styles.detailText}>{item.applicant_phone}</Text>
              </View>
            </View>

            <View style={styles.financialInfo}>
              <View style={styles.financeDetail}>
                <Text style={styles.label}>Loan Amount</Text>
                <Text style={styles.amount}>₹{item.loan_amount.toLocaleString()}</Text>
              </View>
              <View style={styles.financeDetail}>
                <Text style={styles.label}>Interest Rate</Text>
                <Text style={styles.rate}>{item.interest_rate}% p.a.</Text>
              </View>
              <View style={styles.financeDetail}>
                <Text style={styles.label}>Total Repayment</Text>
                <Text style={styles.total}>₹{totalRepayment.toFixed(0).toLocaleString()}</Text>
              </View>
            </View>

            <View style={styles.loanDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Term:</Text>
                <Text style={styles.detailValue}>{item.loan_term_months} months</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Credit Score:</Text>
                <Text
                  style={[
                    styles.creditScore,
                    { color: getCreditScoreColor(item.credit_score?.score || 0) }
                  ]}
                >
                  {(!item.credit_score || item.credit_score.score <= 0 || item.credit_score.score === -1) 
                    ? 'NH' 
                    : item.credit_score.score}
                </Text>
              </View>
            </View>

            <View style={styles.purposeSection}>
              <Text style={styles.purposeLabel}>Purpose:</Text>
              <Text style={styles.purposeText} numberOfLines={2}>
                {item.loan_purpose}
              </Text>
            </View>

            <View style={styles.footer}>
              <View>
                <Text style={styles.dateLabel}>Applied</Text>
                <Text style={styles.dateText}>
                  {new Date(item.application_date).toLocaleDateString()}
                </Text>
              </View>
              <View>
                <Text style={styles.dateLabel}>Approved</Text>
                <Text style={[styles.dateText, styles.approvedDate]}>
                  {new Date(item.approval_date).toLocaleDateString()}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color="#4CAF50" />
            </View>
          </Card.Content>
        </Card>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2196F3" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Searchbar
          placeholder="Search approved loans..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <MaterialIcons name="check-circle" size={24} color="#4CAF50" />
            <Text style={styles.statNumber}>{loans.length}</Text>
            <Text style={styles.statLabel}>Total Approved</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialIcons name="search" size={24} color="#2196F3" />
            <Text style={styles.statNumber}>{filteredLoans.length}</Text>
            <Text style={styles.statLabel}>Showing</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={filteredLoans}
        renderItem={renderLoanCard}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="done-all" size={64} color="#ccc" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No approved loans found' : 'No approved loans yet'}
            </Text>
          </View>
        }
      />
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
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  searchbar: {
    elevation: 0,
    backgroundColor: '#f5f5f5',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
  },
  card: {
    marginBottom: 16,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  applicantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  applicantName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  approvedChip: {
    backgroundColor: '#4CAF50',
  },
  approvedText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  detailsRow: {
    marginBottom: 12,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 13,
    color: '#666',
    marginLeft: 6,
  },
  financialInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  financeDetail: {
    alignItems: 'center',
  },
  label: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  rate: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  total: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  loanDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 13,
    color: '#666',
    marginRight: 6,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  creditScore: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  purposeSection: {
    marginBottom: 12,
    padding: 12,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  purposeLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  purposeText: {
    fontSize: 14,
    color: '#333',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  dateLabel: {
    fontSize: 11,
    color: '#999',
  },
  dateText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
    marginTop: 2,
  },
  approvedDate: {
    color: '#4CAF50',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 16,
  },
});
