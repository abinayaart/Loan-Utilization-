import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import apiClient from '../api/client';

const NOTIFICATION_TOKEN_KEY = '@notification_token';

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
}

class NotificationService {
  async registerForPushNotifications(): Promise<string | null> {
    // Check if physical device
    if (!Device.isDevice) {
      // Silently skip on emulators and Expo Go
      return null;
    }

    try {
      // 1. Get Permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        return null;
      }

      // 2. Get Token (Safe for Expo Go)
      try {
        // This throws in Expo Go SDK 53+
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: 'your-project-id', 
        });
        const token = tokenData.data;

        // 3. Save & Configure
        await AsyncStorage.setItem(NOTIFICATION_TOKEN_KEY, token);
        await this.sendTokenToServer(token);

        if (Platform.OS === 'android') {
          await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
          });
        }
        return token;
      } catch (e) {
        // Silently fail for Expo Go and emulators
        return null;
      }
    } catch (error) {
      // Silently handle errors
      return null;
    }
  }

  async sendTokenToServer(token: string): Promise<void> {
    try {
      await apiClient.post('/notifications/register-token', {
        token,
        platform: Platform.OS,
      });
    } catch (error) {
      // Silently fail if server endpoint doesn't exist
    }
  }

  async sendLocalNotification(notification: NotificationData): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Send immediately
      });
    } catch (error) {
      // Silently fail if notifications aren't available
    }
  }

  async scheduleNotification(
    notification: NotificationData,
    trigger: Notifications.NotificationTriggerInput
  ): Promise<string> {
    try {
      const identifier = await Notifications.scheduleNotificationAsync({
        content: {
          title: notification.title,
          body: notification.body,
          data: notification.data,
          sound: true,
        },
        trigger,
      });
      return identifier;
    } catch (error) {
      return '';
    }
  }

  async cancelNotification(identifier: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    } catch (error) {
      // Silently fail
    }
  }

  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      // Silently fail
    }
  }

  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      return 0;
    }
  }

  async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      // Silently fail
    }
  }

  async getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
    try {
      return await Notifications.getLastNotificationResponseAsync();
    } catch (error) {
      return null;
    }
  }

  addNotificationListener(
    listener: (event: Notifications.Notification) => void
  ): Notifications.Subscription | null {
    try {
      return Notifications.addNotificationReceivedListener(listener);
    } catch (error) {
      return null;
    }
  }

  addNotificationResponseListener(
    listener: (event: Notifications.NotificationResponse) => void
  ): Notifications.Subscription | null {
    try {
      return Notifications.addNotificationResponseReceivedListener(listener);
    } catch (error) {
      return null;
    }
  }

  removeNotificationListener(subscription: Notifications.Subscription | null): void {
    try {
      if (subscription) {
        subscription.remove();
      }
    } catch (error) {
      // Silently fail
    }
  }

  // Helper methods for specific notifications
  async notifyLoanStatus(loanId: number, status: string): Promise<void> {
    let title = '';
    let body = '';

    switch (status) {
      case 'approved':
        title = 'Loan Approved! 🎉';
        body = 'Congratulations! Your loan has been approved.';
        break;
      case 'rejected':
        title = 'Loan Update';
        body = 'Your loan application has been reviewed. Please check status.';
        break;
      case 'disbursed':
        title = 'Loan Disbursed 💰';
        body = 'The loan amount has been credited to your account.';
        break;
      default:
        title = 'Loan Status Update';
        body = `Your loan status has been updated to ${status}.`;
    }

    await this.sendLocalNotification({
      title,
      body,
      data: { type: 'loan_status', loanId, status },
    });
  }

  async notifyDocumentVerification(documentType: string, isVerified: boolean): Promise<void> {
    await this.sendLocalNotification({
      title: isVerified ? 'Document Verified ✅' : 'Document Rejected ❌',
      body: isVerified 
        ? `Your ${documentType} has been verified successfully.`
        : `Your ${documentType} was rejected. Please upload a new one.`,
      data: { type: 'document_verification', documentType, isVerified },
    });
  }

  async notifyReminder(loanId: number, daysRemaining: number): Promise<void> {
    await this.sendLocalNotification({
      title: 'Action Required ⏰',
      body: `You have ${daysRemaining} days left to complete your loan application.`,
      data: { type: 'reminder', loanId, daysRemaining },
    });
  }
}

export default new NotificationService();