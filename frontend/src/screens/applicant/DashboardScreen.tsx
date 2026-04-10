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
import { Card, Title, Paragraph, Button, ActivityIndicator } from 'react-native-paper';
import { useAuth } from '../../contexts/AuthContext';
import { useOffline } from '../../contexts/OfflineContext';
import apiClient from '../../api/client';
import { MaterialIcons } from '@expo/vector-icons';

export default function ApplicantDashboardScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const { isConnected, pendingActions, syncData } = useOffline();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await apiClient.get('/applicant/dashboard');
      setDashboardData(response.data);
    } catch (error: any) {
      console.error('Failed to load dashboard:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      
      // Show user-friendly error
      if (error.response?.status === 401) {
        Alert.alert('Session Expired', 'Please login again');
      } else if (error.response?.status === 422) {
        Alert.alert('Error', error.response?.data?.message || 'Invalid request. Please try logging in again.');
      } else {
        Alert.alert('Error', 'Failed to load dashboard data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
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

  const getCreditScoreRating = (score: number) => {
    if (!score || score <= 0 || score === -1) return 'No Credit History';
    if (score >= 750) return 'Excellent';
    if (score >= 700) return 'Good';
    if (score >= 650) return 'Fair';
    if (score >= 500) return 'Poor';
    return 'Very Poor';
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
      {/* Offline Status */}
      {!isConnected && (
        <View style={styles.offlineBanner}>
          <MaterialIcons name="wifi-off" size={20} color="#fff" />
          <Text style={styles.offlineText}>You are offline</Text>
          {pendingActions > 0 && (
            <Text style={styles.offlineText}> | {pendingActions} pending sync</Text>
          )}
        </View>
      )}

      {/* Welcome Section */}
      <View style={styles.welcomeSection}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.userName}>{user?.full_name}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <MaterialIcons name="logout" size={24} color="#F44336" />
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <Card style={[styles.statCard, { backgroundColor: '#2196F3' }]}>
          <Card.Content>
            <MaterialIcons name="account-balance" size={30} color="#fff" />
            <Text style={styles.statNumber}>{dashboardData?.total_loans || 0}</Text>
            <Text style={styles.statLabel}>Total Loans</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, { backgroundColor: '#4CAF50' }]}>
          <Card.Content>
            <MaterialIcons name="check-circle" size={30} color="#fff" />
            <Text style={styles.statNumber}>{dashboardData?.active_loans || 0}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, { backgroundColor: '#FF9800' }]}>
          <Card.Content>
            <MaterialIcons name="pending" size={30} color="#fff" />
            <Text style={styles.statNumber}>{dashboardData?.pending_loans || 0}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Quick Actions */}
      <Title style={styles.sectionTitle}>Quick Actions</Title>
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('LoanApplication')}
        >
          <MaterialIcons name="add-circle" size={32} color="#2196F3" />
          <Text style={styles.actionText}>New Loan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('DocumentUpload')}
        >
          <MaterialIcons name="cloud-upload" size={32} color="#4CAF50" />
          <Text style={styles.actionText}>Upload Docs</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('LoanStatus')}
        >
          <MaterialIcons name="history" size={32} color="#9C27B0" />
          <Text style={styles.actionText}>Track Loans</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Loans */}
      <Title style={styles.sectionTitle}>Recent Loan Applications</Title>
      {dashboardData?.recent_loans?.map((loan: any) => (
        <Card key={loan.id} style={styles.loanCard}>
          <Card.Content>
            <View style={styles.loanHeader}>
              <View>
                <Text style={styles.loanAmount}>₹{loan.loan_amount.toLocaleString()}</Text>
                <Text style={styles.loanPurpose}>{loan.loan_purpose}</Text>
              </View>
              <View style={[
                styles.statusBadge,
                { backgroundColor: loan.status === 'approved' ? '#4CAF50' :
                   loan.status === 'rejected' ? '#F44336' : '#FF9800' }
              ]}>
                <Text style={styles.statusText}>{loan.status}</Text>
              </View>
            </View>
            <Text style={styles.loanDate}>
              Applied: {new Date(loan.application_date).toLocaleDateString()}
            </Text>
          </Card.Content>
        </Card>
      ))}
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
  offlineBanner: {
    backgroundColor: '#F44336',
    flexDirection: 'row',
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  offlineText: {
    color: '#fff',
    marginLeft: 5,
  },
  welcomeSection: {
    padding: 20,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  logoutButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#FFEBEE',
  },
  welcomeText: {
    fontSize: 16,
    color: '#666',
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  creditCard: {
    margin: 20,
    marginTop: 0,
    elevation: 4,
  },
  creditHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  creditTitle: {
    marginLeft: 10,
    fontSize: 18,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 5,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreRange: {
    fontSize: 18,
    color: '#666',
    marginLeft: 5,
  },
  scoreRating: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  scoreUpdate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 3,
  },
  scoreInfo: {
    fontSize: 11,
    color: '#999',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    paddingTop: 0,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 5,
    borderRadius: 10,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
  },
  actionButton: {
    width: '25%',
    alignItems: 'center',
    padding: 10,
  },
  actionText: {
    fontSize: 12,
    marginTop: 5,
    color: '#666',
    textAlign: 'center',
  },
  loanCard: {
    marginHorizontal: 20,
    marginBottom: 10,
    elevation: 2,
  },
  loanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  loanAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  loanPurpose: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  loanDate: {
    fontSize: 12,
    color: '#999',
  },
});