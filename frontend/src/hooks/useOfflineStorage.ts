import { useState, useEffect } from 'react';
import { useOffline } from '../contexts/OfflineContext';
import storageService from '../services/storageService';


interface UseOfflineStorageProps<T> {
  key: string;
  initialValue?: T;
  syncOnConnect?: boolean;
}

export function useOfflineStorage<T>({
  key,
  initialValue,
  syncOnConnect = true,
}: UseOfflineStorageProps<T>) {
  const [data, setData] = useState<T | null>(initialValue || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const { isConnected, queueAction, syncData } = useOffline();

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (isConnected && syncOnConnect) {
      syncData();
    }
  }, [isConnected]);

  const loadData = async () => {
    try {
      setLoading(true);
      const stored = await storageService.getItem<T>(key);
      if (stored) {
        setData(stored);
      }
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };

  const saveData = async (newData: T, syncImmediately: boolean = false) => {
    try {
      await storageService.setItem(key, newData);
      setData(newData);

      if (syncImmediately && isConnected) {
        await syncData();
      } else if (!isConnected) {
        await queueAction({
          type: 'SYNC_DATA',
          key,
          data: newData,
        });
      }
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const updateData = async (updater: (prev: T | null) => T) => {
    const newData = updater(data);
    await saveData(newData);
  };

  const clearData = async () => {
    try {
      await storageService.removeItem(key);
      setData(null);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const syncNow = async () => {
    if (isConnected) {
      await syncData();
    }
  };

  return {
    data,
    loading,
    error,
    saveData,
    updateData,
    clearData,
    syncNow,
    isOffline: !isConnected,
  };
}