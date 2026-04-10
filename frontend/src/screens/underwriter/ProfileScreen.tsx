import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
} from 'react-native';
import { Card, ActivityIndicator, Button, Divider } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';

interface PerformanceStats {
  total_reviews: number;
  total_approvals: number;
  total_rejections: number;
  approval_rate: string;
  avg_review_time: string;
  reviews_this_week: number;
  reviews_this_month: number;
}

export default function UnderwriterProfileScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<PerformanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const response = await apiClient.get('/underwriter/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to load profile data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProfileData();
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', onPress: () => logout(), style: 'destructive' }
      ]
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
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Profile Info Card */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.profileHeader}>
            <View style={styles.profileIcon}>
              <MaterialIcons name="person" size={48} color="#2196F3" />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{user?.full_name || 'Underwriter'}</Text>
              <Text style={styles.role}>Underwriter</Text>
            </View>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.infoRow}>
            <MaterialIcons name="email" size={20} color="#666" />
            <Text style={styles.infoText}>{user?.email || 'N/A'}</Text>
          </View>

          {user?.mobile_number && (
            <View style={styles.infoRow}>
              <MaterialIcons name="phone" size={20} color="#666" />
              <Text style={styles.infoText}>{user.mobile_number}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <MaterialIcons name="badge" size={20} color="#666" />
            <Text style={styles.infoText}>ID: {user?.id || 'N/A'}</Text>
          </View>
        </Card.Content>
      </Card>

      {/* Performance Stats Card */}
      {stats && (
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.cardTitle}>Performance Statistics</Text>
            <Divider style={styles.divider} />

            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total_reviews || 0}</Text>
                <Text style={styles.statLabel}>Total Reviews</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#4CAF50' }]}>
                  {stats.total_approvals || 0}
                </Text>
                <Text style={styles.statLabel}>Approvals</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#F44336' }]}>
                  {stats.total_rejections || 0}
                </Text>
                <Text style={styles.statLabel}>Rejections</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#FF9800' }]}>
                  {stats.approval_rate || '0%'}
                </Text>
                <Text style={styles.statLabel}>Approval Rate</Text>
              </View>
            </View>

            <Divider style={styles.divider} />

            <View style={styles.statsRow}>
              <View style={styles.statRowItem}>
                <MaterialIcons name="access-time" size={24} color="#666" />
                <View style={styles.statRowText}>
                  <Text style={styles.statRowValue}>
                    {stats.avg_review_time || '0h'}
                  </Text>
                  <Text style={styles.statRowLabel}>Avg. Review Time</Text>
                </View>
              </View>

              <View style={styles.statRowItem}>
                <MaterialIcons name="event" size={24} color="#666" />
                <View style={styles.statRowText}>
                  <Text style={styles.statRowValue}>
                    {stats.reviews_this_week || 0}
                  </Text>
                  <Text style={styles.statRowLabel}>Reviews This Week</Text>
                </View>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statRowItem}>
                <MaterialIcons name="calendar-today" size={24} color="#666" />
                <View style={styles.statRowText}>
                  <Text style={styles.statRowValue}>
                    {stats.reviews_this_month || 0}
                  </Text>
                  <Text style={styles.statRowLabel}>Reviews This Month</Text>
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Actions Card */}
      <Card style={styles.card}>
        <Card.Content>
          <Button
            mode="contained"
            onPress={handleLogout}
            icon="logout"
            style={styles.logoutButton}
            buttonColor="#F44336"
          >
            Logout
          </Button>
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
  card: {
    margin: 20,
    marginBottom: 10,
    elevation: 4,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  profileIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  role: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },
  divider: {
    marginVertical: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  statItem: {
    width: '50%',
    padding: 15,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  statsRow: {
    marginBottom: 15,
  },
  statRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  statRowText: {
    marginLeft: 15,
    flex: 1,
  },
  statRowValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statRowLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  logoutButton: {
    marginTop: 10,
  },
});
