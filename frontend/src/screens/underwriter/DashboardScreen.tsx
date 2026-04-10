import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Card, ActivityIndicator, Chip, Button } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';

interface DashboardData {
  pending_review: number;
  approved_today: number;
  rejected_today: number;
  recent_applications: Array<{
    loan_id: number;
    applicant_name: string;
    amount: number;
    application_date: string;
    credit_score: number;
  }>;
  performance: {
    reviews_this_week: number;
    avg_review_time: string;
    approval_rate: string;
    quality_score: string;
  };
}

export default function UnderwriterDashboardScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const response = await apiClient.get('/underwriter/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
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
    if (!score || score <= 0 || score === -1) return '#9E9E9E'; // No History
    if (score >= 750) return '#4CAF50'; // Excellent (750-900)
    if (score >= 700) return '#8BC34A'; // Good (700-749)
    if (score >= 650) return '#FF9800'; // Fair (650-699)
    if (score >= 500) return '#FF5722'; // Poor (500-649)
    return '#F44336'; // Very Poor (300-499)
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
      {/* Welcome Section */}
      <View style={styles.welcomeSection}>
        <View style={styles.welcomeContent}>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.full_name}</Text>
          <Text style={styles.branchText}>Branch: {user?.branch_code}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <MaterialIcons name="logout" size={24} color="#F44336" />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#2196F3' }]}
          onPress={() => navigation.navigate('PendingReviews')}
        >
          <MaterialIcons name="pending-actions" size={32} color="#fff" />
          <Text style={styles.statNumber}>{dashboardData?.pending_review || 0}</Text>
          <Text style={styles.statLabel}>Pending Review</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#4CAF50' }]}
          onPress={() => navigation.navigate('ApprovedLoans')}
        >
          <MaterialIcons name="check-circle" size={32} color="#fff" />
          <Text style={styles.statNumber}>{dashboardData?.approved_today || 0}</Text>
          <Text style={styles.statLabel}>Approved Today</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.statCard, { backgroundColor: '#F44336' }]}
          onPress={() => navigation.navigate('RejectedLoans')}
        >
          <MaterialIcons name="cancel" size={32} color="#fff" />
          <Text style={styles.statNumber}>{dashboardData?.rejected_today || 0}</Text>
          <Text style={styles.statLabel}>Rejected Today</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Applications */}
      <Card style={styles.recentCard}>
        <Card.Content>
          <View style={styles.recentHeader}>
            <Text style={styles.sectionTitle}>Recent Applications</Text>
            <Button
              mode="text"
              onPress={() => navigation.navigate('PendingReviews')}
            >
              View All
            </Button>
          </View>

          {dashboardData?.recent_applications.length === 0 ? (
            <Text style={styles.emptyText}>No pending applications</Text>
          ) : (
            dashboardData?.recent_applications.map((app) => (
              <TouchableOpacity
                key={app.loan_id}
                onPress={() => navigation.navigate('LoanReview', { loanId: app.loan_id })}
              >
                <View style={styles.applicationItem}>
                  <View style={styles.applicationInfo}>
                    <Text style={styles.applicantName}>{app.applicant_name}</Text>
                    <Text style={styles.applicationAmount}>
                      ₹{app.amount.toLocaleString()}
                    </Text>
                    <Text style={styles.applicationDate}>
                      Applied: {new Date(app.application_date).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.applicationMeta}>
                    <Chip
                      style={[
                        styles.scoreChip,
                        { backgroundColor: getCreditScoreColor(app.credit_score) }
                      ]}
                    >
                      <Text style={styles.scoreText}>
                        CIBIL: {(!app.credit_score || app.credit_score <= 0 || app.credit_score === -1) ? 'NH' : app.credit_score}
                      </Text>
                    </Chip>
                    <MaterialIcons name="chevron-right" size={24} color="#999" />
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </Card.Content>
      </Card>

      {/* Performance Metrics */}
      <Card style={styles.metricsCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Your Performance</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {dashboardData?.performance?.reviews_this_week || 0}
              </Text>
              <Text style={styles.metricLabel}>Reviews This Week</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {dashboardData?.performance?.avg_review_time || '0h'}
              </Text>
              <Text style={styles.metricLabel}>Avg. Review Time</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {dashboardData?.performance?.approval_rate || '0%'}
              </Text>
              <Text style={styles.metricLabel}>Approval Rate</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>
                {dashboardData?.performance?.quality_score || '0'}
              </Text>
              <Text style={styles.metricLabel}>Quality Score</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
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
  welcomeSection: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeContent: {
    flex: 1,
  },
  logoutButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#FFEBEE',
  },
  welcomeText: {
    fontSize: 14,
    color: '#666',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
  branchText: {
    fontSize: 14,
    color: '#2196F3',
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 10,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 5,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 5,
  },
  statLabel: {
    fontSize: 11,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  recentCard: {
    margin: 20,
    marginTop: 0,
    marginBottom: 10,
    elevation: 4,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  applicationItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  applicationInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  applicationAmount: {
    fontSize: 14,
    color: '#2196F3',
    marginTop: 2,
  },
  applicationDate: {
    fontSize: 11,
    color: '#999',
    marginTop: 2,
  },
  applicationMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreChip: {
    marginRight: 10,
    height: 30,
  },
  scoreText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  metricsCard: {
    margin: 20,
    marginTop: 10,
    marginBottom: 30,
    elevation: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 15,
  },
  metricItem: {
    width: '50%',
    padding: 10,
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  metricLabel: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    marginTop: 2,
  },
});