import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import apiClient from '../api/client';

const OFFLINE_QUEUE_KEY = '@offline_queue';
const PENDING_UPLOADS_KEY = '@pending_uploads';

interface QueuedAction {
  id: string;
  type: string;
  data: any;
  endpoint: string;
  method: string;
  timestamp: number;
  retryCount: number;
}

export const initDatabase = async () => {
  // Initialize any required local storage
  try {
    const queue = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!queue) {
      await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([]));
    }
    
    const uploads = await AsyncStorage.getItem(PENDING_UPLOADS_KEY);
    if (!uploads) {
      await AsyncStorage.setItem(PENDING_UPLOADS_KEY, JSON.stringify([]));
    }
  } catch (error) {
    console.error('Failed to initialize offline storage:', error);
  }
};

export const queueOfflineAction = async (action: Omit<QueuedAction, 'id' | 'timestamp' | 'retryCount'>) => {
  try {
    const queueStr = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: QueuedAction[] = queueStr ? JSON.parse(queueStr) : [];
    
    const newAction: QueuedAction = {
      ...action,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      retryCount: 0,
    };
    
    queue.push(newAction);
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
    
    return newAction.id;
  } catch (error) {
    console.error('Failed to queue offline action:', error);
    throw error;
  }
};

export const syncOfflineData = async () => {
  try {
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      console.log('No internet connection, skipping sync');
      return;
    }

    const queueStr = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue: QueuedAction[] = queueStr ? JSON.parse(queueStr) : [];
    
    if (queue.length === 0) {
      console.log('No pending actions to sync');
      return;
    }

    const failedActions: QueuedAction[] = [];
    
    for (const action of queue) {
      try {
        let response;
        switch (action.method.toUpperCase()) {
          case 'POST':
            response = await apiClient.post(action.endpoint, action.data);
            break;
          case 'PUT':
            response = await apiClient.put(action.endpoint, action.data);
            break;
          case 'PATCH':
            response = await apiClient.patch(action.endpoint, action.data);
            break;
          case 'DELETE':
            response = await apiClient.delete(action.endpoint);
            break;
          default:
            console.log(`Unsupported method: ${action.method}`);
            continue;
        }
        
        console.log(`Synced action ${action.id}:`, response.data);
      } catch (error) {
        console.error(`Failed to sync action ${action.id}:`, error);
        
        action.retryCount += 1;
        if (action.retryCount < 3) {
          failedActions.push(action);
        }
      }
    }
    
    // Update queue with failed actions
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(failedActions));
    
    return {
      synced: queue.length - failedActions.length,
      failed: failedActions.length,
    };
  } catch (error) {
    console.error('Failed to sync offline data:', error);
    throw error;
  }
};

export const queueFileUpload = async (fileInfo: any) => {
  try {
    const uploadsStr = await AsyncStorage.getItem(PENDING_UPLOADS_KEY);
    const uploads = uploadsStr ? JSON.parse(uploadsStr) : [];
    
    uploads.push({
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      ...fileInfo,
      timestamp: Date.now(),
    });
    
    await AsyncStorage.setItem(PENDING_UPLOADS_KEY, JSON.stringify(uploads));
  } catch (error) {
    console.error('Failed to queue file upload:', error);
    throw error;
  }
};

export const getPendingActionsCount = async (): Promise<number> => {
  try {
    const queueStr = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    const queue = queueStr ? JSON.parse(queueStr) : [];
    return queue.length;
  } catch (error) {
    console.error('Failed to get pending actions count:', error);
    return 0;
  }
};

export const clearSyncedActions = async () => {
  try {
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([]));
  } catch (error) {
    console.error('Failed to clear synced actions:', error);
  }
};