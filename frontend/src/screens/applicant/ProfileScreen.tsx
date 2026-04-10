import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { Card, ActivityIndicator, Chip, Button, Divider } from 'react-native-paper';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import apiClient from '../../api/client';
import { CreditScore } from '../../types/loan.types';

export default function ApplicantProfileScreen({ navigation }: any) {
  const { user, logout } = useAuth();
  const [creditScore, setCreditScore] = useState<CreditScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfileData();
  }, []);

  const loadProfileData = async () => {
    try {
      const creditResponse = await apiClient.get('/applicant/credit-score');
      setCreditScore(creditResponse.data);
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

  const getCreditScoreColor = (score: number) => {
    if (!score || score <= 0 || score === -1) return '#9E9E9E'; // No History
    if (score >= 750) return '#4CAF50'; // Excellent (750-900)
    if (score >= 700) return '#8BC34A'; // Good (700-749)
    if (score >= 650) return '#FF9800'; // Fair (650-699)
    if (score >= 500) return '#FF5722'; // Poor (500-649)
    return '#F44336'; // Very Poor (300-499)
  };

  const getCreditScoreLabel = (score: number) => {
    if (!score || score <= 0 || score === -1) return 'No History';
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
      {/* Personal Information Card */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.headerRow}>
            <MaterialIcons name="person" size={24} color="#2196F3" />
            <Text style={styles.sectionTitle}>Personal Information</Text>
          </View>
          
          <Divider style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.label}>Full Name</Text>
            <Text style={styles.value}>{user?.full_name || 'N/A'}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{user?.email || 'N/A'}</Text>
          </View>

          {user?.branch_code && (
            <View style={styles.infoRow}>
              <Text style={styles.label}>Branch Code</Text>
              <Text style={styles.value}>{user.branch_code}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.label}>User ID</Text>
            <Text style={styles.value}>#{user?.id}</Text>
          </View>
        </Card.Content>
      </Card>

      {/* Credit Score Card */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.headerRow}>
            <MaterialIcons name="stars" size={24} color="#2196F3" />
            <Text style={styles.sectionTitle}>Credit Score</Text>
          </View>
          
          <Divider style={styles.divider} />

          {creditScore ? (
            <>
              <View style={styles.creditScoreContainer}>
                <View style={[styles.scoreBadge, { borderColor: getCreditScoreColor(creditScore.score) }]}>
                  <Text style={[styles.scoreNumber, { color: getCreditScoreColor(creditScore.score) }]}>
                    {(creditScore.score <= 0 || creditScore.score === -1) ? 'NH' : creditScore.score}
                  </Text>
                  {creditScore.score > 0 && creditScore.score !== -1 && (
                    <Text style={styles.scoreMax}>/900</Text>
                  )}
                </View>
                <Chip
                  icon="trending-up"
                  style={[styles.scoreChip, { backgroundColor: getCreditScoreColor(creditScore.score) }]}
                >
                  <Text style={styles.scoreLabel}>{getCreditScoreLabel(creditScore.score)}</Text>
                </Chip>
              </View>

              <View style={styles.creditInfo}>
                <View style={styles.creditRow}>
                  <MaterialIcons name="account-balance" size={20} color="#666" />
                  <Text style={styles.creditText}>Bureau: {creditScore.bureau}</Text>
                </View>
                {creditScore.last_updated && (
                  <View style={styles.creditRow}>
                    <MaterialIcons name="calendar-today" size={20} color="#666" />
                    <Text style={styles.creditText}>
                      Last Updated: {new Date(creditScore.last_updated).toLocaleDateString()}
                    </Text>
                  </View>
                )}
              </View>

              {creditScore.score > 0 && creditScore.score !== -1 && (
                <View style={styles.scoreRangeInfo}>
                <Text style={styles.rangeTitle}>Score Ranges:</Text>
                <View style={styles.rangeItem}>
                  <View style={[styles.rangeDot, { backgroundColor: '#4CAF50' }]} />
                  <Text style={styles.rangeText}>750-900: Excellent</Text>
                </View>
                <View style={styles.rangeItem}>
                  <View style={[styles.rangeDot, { backgroundColor: '#8BC34A' }]} />
                  <Text style={styles.rangeText}>700-749: Good</Text>
                </View>
                <View style={styles.rangeItem}>
                  <View style={[styles.rangeDot, { backgroundColor: '#FF9800' }]} />
                  <Text style={styles.rangeText}>650-699: Fair</Text>
                </View>
                <View style={styles.rangeItem}>
                  <View style={[styles.rangeDot, { backgroundColor: '#FF5722' }]} />
                  <Text style={styles.rangeText}>500-649: Poor</Text>
                </View>
                <View style={styles.rangeItem}>
                  <View style={[styles.rangeDot, { backgroundColor: '#F44336' }]} />
                  <Text style={styles.rangeText}>300-499: Very Poor</Text>
                </View>
              </View>
              )}
            </>
          ) : (
            <View style={styles.noCreditScore}>
              <MaterialIcons name="info-outline" size={48} color="#9E9E9E" />
              <Text style={styles.noCreditText}>No Credit Score Available</Text>
              <Text style={styles.noCreditSubtext}>
                Your credit score will be fetched when you apply for a loan
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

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
    margin: 16,
    marginBottom: 8,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
    color: '#333',
  },
  divider: {
    marginBottom: 16,
  },
  infoRow: {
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
    fontWeight: '500',
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  creditScoreContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  scoreBadge: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  scoreMax: {
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  scoreChip: {
    paddingHorizontal: 16,
  },
  scoreLabel: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  creditInfo: {
    marginTop: 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  creditText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  scoreRangeInfo: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
  },
  rangeTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  rangeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rangeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  rangeText: {
    fontSize: 13,
    color: '#666',
  },
  noCreditScore: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noCreditText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  noCreditSubtext: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 24,
  },
  logoutButton: {
    marginTop: 8,
  },
});
