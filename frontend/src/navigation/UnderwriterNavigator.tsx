import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';

// Screens
import UnderwriterDashboardScreen from '../screens/underwriter/DashboardScreen';
import LoanReviewScreen from '../screens/underwriter/LoanReviewScreen';
import ApplicantProfileScreen from '../screens/underwriter/ApplicantProfileScreen';
import ApplicationsScreen from '../screens/underwriter/ApplicationsScreen';
import ApprovedLoansScreen from '../screens/underwriter/ApprovedLoansScreen';
import UnderwriterProfileScreen from '../screens/underwriter/ProfileScreen';

// Types
export type UnderwriterStackParamList = {
  Dashboard: undefined;
  PendingReviews: undefined;
  LoanReview: { loanId: number };
  ApplicantProfile: { applicantId: number };
  Reports: undefined;
  SearchApplicant: undefined;
  ApprovedLoans: undefined;
  RejectedLoans: undefined;
  Profile: undefined;
};

export type UnderwriterTabParamList = {
  DashboardTab: undefined;
  ApplicationsTab: undefined;
  ApprovedLoansTab: undefined;
  ProfileTab: undefined;
};

const Stack = createStackNavigator<UnderwriterStackParamList>();
const Tab = createBottomTabNavigator<UnderwriterTabParamList>();

const DashboardStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2196F3',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="Dashboard" 
        component={UnderwriterDashboardScreen} 
        options={{ title: 'Underwriter Dashboard' }}
      />
      <Stack.Screen 
        name="PendingReviews" 
        component={LoanReviewScreen} 
        options={{ title: 'Pending Reviews' }}
      />
      <Stack.Screen 
        name="LoanReview" 
        component={LoanReviewScreen} 
        options={{ title: 'Review Loan' }}
      />
      <Stack.Screen 
        name="ApplicantProfile" 
        component={ApplicantProfileScreen} 
        options={{ title: 'Applicant Profile' }}
      />
      <Stack.Screen 
        name="ApprovedLoans" 
        component={LoanReviewScreen} 
        options={{ title: 'Approved Loans' }}
      />
      <Stack.Screen 
        name="RejectedLoans" 
        component={LoanReviewScreen} 
        options={{ title: 'Rejected Loans' }}
      />
      <Stack.Screen 
        name="SearchApplicant" 
        component={ApplicantProfileScreen} 
        options={{ title: 'Search Applicant' }}
      />
    </Stack.Navigator>
  );
};

const ApplicationsStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2196F3',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="PendingReviews" 
        component={ApplicationsScreen} 
        options={{ title: 'Applications' }}
      />
      <Stack.Screen 
        name="LoanReview" 
        component={LoanReviewScreen} 
        options={{ title: 'Review Loan' }}
      />
      <Stack.Screen 
        name="ApplicantProfile" 
        component={ApplicantProfileScreen} 
        options={{ title: 'Applicant Profile' }}
      />
    </Stack.Navigator>
  );
};

const ApprovedLoansStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2196F3',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="ApprovedLoans" 
        component={ApprovedLoansScreen} 
        options={{ title: 'Approved Loans' }}
      />
      <Stack.Screen 
        name="LoanReview" 
        component={LoanReviewScreen} 
        options={{ title: 'Loan Details' }}
      />
      <Stack.Screen 
        name="ApplicantProfile" 
        component={ApplicantProfileScreen} 
        options={{ title: 'Applicant Profile' }}
      />
    </Stack.Navigator>
  );
};

const ProfileStack = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#2196F3',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Stack.Screen 
        name="Profile" 
        component={UnderwriterProfileScreen} 
        options={{ title: 'My Profile' }}
      />
    </Stack.Navigator>
  );
};

export const UnderwriterNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2196F3',
        tabBarInactiveTintColor: '#666',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          paddingBottom: 5,
          paddingTop: 5,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          marginTop: 2,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string = '';

          switch (route.name) {
            case 'DashboardTab':
              iconName = 'dashboard';
              break;
            case 'ApplicationsTab':
              iconName = 'assignment';
              break;
            case 'ApprovedLoansTab':
              iconName = 'check-circle';
              break;
            case 'ProfileTab':
              iconName = 'person';
              break;
          }

          return <MaterialIcons name={iconName as any} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen 
        name="DashboardTab" 
        component={DashboardStack} 
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen 
        name="ApplicationsTab" 
        component={ApplicationsStack} 
        options={{ title: 'Applications' }}
      />
      <Tab.Screen 
        name="ApprovedLoansTab" 
        component={ApprovedLoansStack} 
        options={{ title: 'Approved' }}
      />
      <Tab.Screen 
        name="ProfileTab" 
        component={ProfileStack} 
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
};