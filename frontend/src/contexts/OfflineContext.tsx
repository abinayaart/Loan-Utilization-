import React, { createContext, useState, useContext, useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { queueOfflineAction, syncOfflineData } from '../services/offlineService';

interface OfflineContextType {
  isConnected: boolean;
  isSyncing: boolean;
  pendingActions: number;
  queueAction: (action: any) => Promise<void>;
  syncData: () => Promise<void>;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

export const OfflineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingActions, setPendingActions] = useState(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected ?? false;
      setIsConnected(connected);
      
      // Auto-sync when connection is restored
      if (connected && !isConnected) {
        syncData();
      }
    });

    return () => unsubscribe();
  }, [isConnected]);

  useEffect(() => {
    // Check pending actions count periodically
    const checkPendingActions = async () => {
      // Implementation to get pending count from storage
      setPendingActions(0); // Update with actual count
    };

    checkPendingActions();
    const interval = setInterval(checkPendingActions, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const queueAction = async (action: any) => {
    await queueOfflineAction(action);
    setPendingActions(prev => prev + 1);
  };

  const syncData = async () => {
    if (!isConnected || isSyncing) return;
    
    setIsSyncing(true);
    try {
      await syncOfflineData();
      setPendingActions(0);
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <OfflineContext.Provider
      value={{
        isConnected,
        isSyncing,
        pendingActions,
        queueAction,
        syncData,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const context = useContext(OfflineContext);
  if (context === undefined) {
    throw new Error('useOffline must be used within an OfflineProvider');
  }
  return context;
};