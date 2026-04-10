import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './contexts/AuthContext';
import { OfflineProvider } from './contexts/OfflineContext';
import AppNavigator from './navigation/AppNavigator';
import { theme } from './styles/theme';
import { initDatabase } from './services/offlineService';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform, LogBox } from 'react-native';

// Suppress notification warnings in Expo Go
LogBox.ignoreLogs([
  'Notifications.getExpoPushTokenAsync',
  'No push notification token',
  'Must use physical device for Push Notifications',
  'Push notification',
  'Expo push token',
  'NotificationScheduler',
]);

// Configure notifications
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch (error) {
  // Silently fail if notifications aren't available
  console.log('Notifications not available in this environment');
}

export default function App() {
  useEffect(() => {
    // Initialize offline database
    initDatabase();
    
    // Request permissions
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    try {
      // Skip on emulators and Expo Go where push notifications don't work
      if (!Device.isDevice) {
        return;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        return;
      }
    } catch (error) {
      // Silently handle notification errors (common in Expo Go)
    }
  };

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <OfflineProvider>
            <NavigationContainer>
              <AppNavigator />
            </NavigationContainer>
          </OfflineProvider>
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}