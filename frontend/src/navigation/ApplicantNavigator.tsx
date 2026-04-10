import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';

// Screens
import ApplicantDashboardScreen from '../screens/applicant/DashboardScreen';
import LoanApplicationScreen from '../screens/applicant/LoanApplicationScreen';
import DocumentUploadScreen from '../screens/applicant/DocumentUploadScreen';
import LoanStatusScreen from '../screens/applicant/LoanStatusScreen';
import LoanDetailsScreen from '../screens/applicant/LoanDetailsScreen';
import ApplicantProfileScreen from '../screens/applicant/ProfileScreen';

// Types
export type DashboardStackParamList = {
  Dashboard: undefined;
  LoanApplication: { loanId?: number } | undefined;
  DocumentUpload: { loanId?: number } | undefined;
  LoanDetails: { loanId: number };
};

export type LoansStackParamList = {
  LoanStatus: undefined;
  LoanApplication: { loanId?: number } | undefined;
  LoanDetails: { loanId: number };
  DocumentUpload: { loanId?: number } | undefined;
};

export type ApplicantStackParamList = {
  Dashboard: undefined;
  LoanApplication: { loanId?: number } | undefined;
  DocumentUpload: { loanId?: number } | undefined;
  LoanStatus: undefined;
  LoanDetails: { loanId: number };
  Profile: undefined;
};

export type DocumentsStackParamList = {
  DocumentUpload: { loanId?: number } | undefined;
};

export type ProfileStackParamList = {
  Profile: undefined;
};

export type ApplicantTabParamList = {
  DashboardTab: undefined;
  LoansTab: undefined;
  ProfileTab: undefined;
};

const DashboardStack = createStackNavigator<DashboardStackParamList>();
const LoansStack = createStackNavigator<LoansStackParamList>();
const ProfileStack = createStackNavigator<ProfileStackParamList>();
const Tab = createBottomTabNavigator<ApplicantTabParamList>();

const DashboardStackScreen = () => {
  return (
    <DashboardStack.Navigator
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
      <DashboardStack.Screen 
        name="Dashboard" 
        component={ApplicantDashboardScreen} 
        options={{ title: 'Dashboard' }}
      />
      <DashboardStack.Screen 
        name="LoanApplication" 
        component={LoanApplicationScreen} 
        options={{ title: 'New Loan Application' }}
      />
      <DashboardStack.Screen 
        name="DocumentUpload" 
        component={DocumentUploadScreen} 
        options={{ title: 'Upload Documents' }}
      />
      <DashboardStack.Screen 
        name="LoanDetails" 
        component={LoanDetailsScreen} 
        options={{ title: 'Loan Details' }}
      />
    </DashboardStack.Navigator>
  );
};

const LoansStackScreen = () => {
  return (
    <LoansStack.Navigator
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
      <LoansStack.Screen 
        name="LoanStatus" 
        component={LoanStatusScreen} 
        options={{ title: 'My Loans' }}
      />
      <LoansStack.Screen 
        name="LoanApplication" 
        component={LoanApplicationScreen} 
        options={{ title: 'New Loan Application' }}
      />
      <LoansStack.Screen 
        name="LoanDetails" 
        component={LoanDetailsScreen} 
        options={{ title: 'Loan Details' }}
      />
      <LoansStack.Screen 
        name="DocumentUpload" 
        component={DocumentUploadScreen} 
        options={{ title: 'Upload Documents' }}
      />
    </LoansStack.Navigator>
  );
};

const ProfileStackScreen = () => {
  return (
    <ProfileStack.Navigator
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
      <ProfileStack.Screen 
        name="Profile" 
        component={ApplicantProfileScreen} 
        options={{ title: 'My Profile' }}
      />
    </ProfileStack.Navigator>
  );
};

export const ApplicantNavigator = () => {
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
            case 'LoansTab':
              iconName = 'account-balance';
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
        component={DashboardStackScreen} 
        options={{ title: 'Dashboard' }}
      />
      <Tab.Screen 
        name="LoansTab" 
        component={LoansStackScreen} 
        options={{ title: 'Loans' }}
      />
      <Tab.Screen 
        name="ProfileTab" 
        component={ProfileStackScreen} 
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
};