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

interface LoanApplication {
  id: number;
  applicant_name: string;
  applicant_email: string;
  applicant_phone: string;
  loan_amount: number;
  loan_purpose: string;
  loan_term_months: number;
  status: string;
  application_date: string;
  credit_score: {
    score: number;
    bureau: string;
  } | null;
  reviews: Array<{
    underwriter_name: string;
    status: string;
    rejection_reason?: string;
  }>;
  reviews_count: number;
  rejections_count: number;
}

export default function ApplicationsScreen({ navigation }: any) {
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [searchQuery, applications]);

  const loadApplications = async () => {
    try {
      const response = await apiClient.get('/underwriter/loans/pending');
      setApplications(response.data);
    } catch (error) {
      console.error('Failed to load applications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const filterApplications = () => {
    if (!searchQuery.trim()) {
      setFilteredApplications(applications);
      return;
    }

    const filtered = applications.filter(app =>
      app.applicant_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.applicant_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.applicant_phone.includes(searchQuery) ||
      app.loan_purpose.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredApplications(filtered);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadApplications();
  };

  const getCreditScoreColor = (score: number | null) => {
    if (!score || score <= 0 || score === -1) return '#9E9E9E';
    if (score >= 750) return '#4CAF50';
    if (score >= 700) return '#8BC34A';
    if (score >= 650) return '#FF9800';
    if (score >= 500) return '#FF5722';
    return '#F44336';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return '#FF9800';
      case 'under_review':
        return '#2196F3';
      case 'rejected':
        return '#F44336';
      default:
        return '#9E9E9E';
    }
  };

  const renderApplicationCard = ({ item }: { item: LoanApplication }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('LoanReview', { loanId: item.id })}
    >
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.cardHeader}>
            <View style={styles.applicantInfo}>
              <MaterialIcons name="person" size={20} color="#2196F3" />
              <Text style={styles.applicantName}>{item.applicant_name}</Text>
            </View>
            <Chip
              icon="info"
              style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
            >
              <Text style={styles.statusText}>
                {item.status.replace('_', ' ').toUpperCase()}
              </Text>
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

          <View style={styles.loanInfo}>
            <View style={styles.loanDetail}>
              <Text style={styles.label}>Amount</Text>
              <Text style={styles.amount}>₹{item.loan_amount.toLocaleString()}</Text>
            </View>
            <View style={styles.loanDetail}>
              <Text style={styles.label}>Term</Text>
              <Text style={styles.value}>{item.loan_term_months} months</Text>
            </View>
            <View style={styles.loanDetail}>
              <Text style={styles.label}>Credit Score</Text>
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

          {(item.reviews_count > 0 || item.rejections_count > 0) && (
            <View style={styles.reviewsInfo}>
              {item.reviews_count > 0 && (
                <Chip icon="thumb-up" style={styles.reviewChip}>
                  <Text style={styles.reviewText}>{item.reviews_count} Approvals</Text>
                </Chip>
              )}
              {item.rejections_count > 0 && (
                <Chip icon="thumb-down" style={styles.rejectionChip}>
                  <Text style={styles.reviewText}>{item.rejections_count} Rejections</Text>
                </Chip>
              )}
            </View>
          )}

          <View style={styles.footer}>
            <Text style={styles.dateText}>
              Applied: {new Date(item.application_date).toLocaleDateString()}
            </Text>
            <MaterialIcons name="chevron-right" size={24} color="#2196F3" />
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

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
          placeholder="Search applicants..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{applications.length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{filteredApplications.length}</Text>
            <Text style={styles.statLabel}>Showing</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={filteredApplications}
        renderItem={renderApplicationCard}
        keyExtractor={(item) => item.id.toString()}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="inbox" size={64} color="#ccc" />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No applications found' : 'No pending applications'}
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
    color: '#2196F3',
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
  statusChip: {
    paddingHorizontal: 4,
  },
  statusText: {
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
  loanInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
    marginBottom: 12,
  },
  loanDetail: {
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  amount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  creditScore: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  purposeSection: {
    marginBottom: 12,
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
  reviewsInfo: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  reviewChip: {
    backgroundColor: '#E8F5E9',
  },
  rejectionChip: {
    backgroundColor: '#FFEBEE',
  },
  reviewText: {
    fontSize: 12,
    color: '#333',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: '#999',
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
