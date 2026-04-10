import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import { FileInfo } from 'expo-file-system';

// Workaround for missing type definitions
const documentDirectory = (FileSystem as any).documentDirectory;
const cacheDirectory = (FileSystem as any).cacheDirectory;
const EncodingType = (FileSystem as any).EncodingType;
const {
  getInfoAsync,
  deleteAsync,
  copyAsync,
  makeDirectoryAsync,
  moveAsync,
  writeAsStringAsync,
  readAsStringAsync,
  readDirectoryAsync,
} = FileSystem;
import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';

export interface StoredFile {
  uri: string;
  name: string;
  type: string;
  size: number;
  timestamp: number;
}

class StorageService {
  private readonly STORAGE_KEYS = {
    USER_DATA: '@user_data',
    AUTH_TOKEN: '@auth_token',
    OFFLINE_QUEUE: '@offline_queue',
    PENDING_UPLOADS: '@pending_uploads',
    APP_SETTINGS: '@app_settings',
    CACHED_DOCUMENTS: '@cached_documents',
  };

  // AsyncStorage methods
  async setItem(key: string, value: any): Promise<void> {
    try {
      const jsonValue = JSON.stringify(value);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
      console.error('Error saving to storage:', error);
      throw error;
    }
  }

  async getItem<T>(key: string): Promise<T | null> {
    try {
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (error) {
      console.error('Error reading from storage:', error);
      return null;
    }
  }

  async removeItem(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing from storage:', error);
    }
  }

  async clear(): Promise<void> {
    try {
      await AsyncStorage.clear();
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  }

  async getAllKeys(): Promise<string[]> {
    try {
      return (await AsyncStorage.getAllKeys()) as string[];
    } catch (error) {
      console.error('Error getting all keys:', error);
      return [];
    }
  }

  async getMultipleItems(keys: string[]): Promise<[string, any | null][]> {
    try {
      const pairs = await AsyncStorage.multiGet(keys);
      return pairs.map(([key, value]) => [key, value ? JSON.parse(value) : null]);
    } catch (error) {
      console.error('Error getting multiple items:', error);
      return [];
    }
  }

  async setMultipleItems(items: [string, any][]): Promise<void> {
    try {
      const pairs = items.map(([key, value]): [string, string] => [key, JSON.stringify(value)]);
      await AsyncStorage.multiSet(pairs);
    } catch (error) {
      console.error('Error setting multiple items:', error);
    }
  }

  // File system methods
  async saveFile(uri: string, fileName?: string): Promise<StoredFile> {
    try {
      const fileInfo = await getInfoAsync(uri);
      if (!fileInfo.exists) {
        throw new Error('File does not exist');
      }

      const documentsDir = documentDirectory + 'documents/';
      const dirInfo = await getInfoAsync(documentsDir);
      
      if (!dirInfo.exists) {
        await makeDirectoryAsync(documentsDir, { intermediates: true });
      }

      const timestamp = Date.now();
      const finalFileName = fileName || `file_${timestamp}${this.getFileExtension(uri)}`;
      const newUri = documentsDir + finalFileName;

      await copyAsync({
        from: uri,
        to: newUri,
      });

      return {
        uri: newUri,
        name: finalFileName,
        type: this.getMimeType(finalFileName),
        size: fileInfo.size || 0,
        timestamp,
      };
    } catch (error) {
      console.error('Error saving file:', error);
      throw error;
    }
  }

  async deleteFile(uri: string): Promise<void> {
    try {
      const fileInfo = await getInfoAsync(uri);
      if (fileInfo.exists) {
        await deleteAsync(uri);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
    }
  }

  async getFileInfo(uri: string): Promise<FileInfo> {
    return await getInfoAsync(uri);
  }

  async readFileAsBase64(uri: string): Promise<string> {
    return await readAsStringAsync(uri, {
      encoding: EncodingType.Base64,
    });
  }

  async saveToGallery(uri: string): Promise<void> {
    try {
      if (Platform.OS === 'ios' || Platform.OS === 'android') {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        if (status === 'granted') {
          await MediaLibrary.saveToLibraryAsync(uri);
        }
      }
    } catch (error) {
      console.error('Error saving to gallery:', error);
    }
  }

  // Cache management
  async cacheDocument(uri: string, documentId: number): Promise<string> {
    try {
      const cacheDir = cacheDirectory + 'documents/';
      const dirInfo = await getInfoAsync(cacheDir);
      
      if (!dirInfo.exists) {
        await makeDirectoryAsync(cacheDir, { intermediates: true });
      }

      const extension = this.getFileExtension(uri);
      const cachedUri = cacheDir + `doc_${documentId}_${Date.now()}${extension}`;

      await copyAsync({
        from: uri,
        to: cachedUri,
      });

      // Store reference in AsyncStorage
      const cachedDocs = await this.getCachedDocuments();
      cachedDocs.push({
        id: documentId,
        uri: cachedUri,
        timestamp: Date.now(),
      });
      await this.setItem(this.STORAGE_KEYS.CACHED_DOCUMENTS, cachedDocs);

      return cachedUri;
    } catch (error) {
      console.error('Error caching document:', error);
      throw error;
    }
  }

  async getCachedDocuments(): Promise<Array<{ id: number; uri: string; timestamp: number }>> {
    return (await this.getItem(this.STORAGE_KEYS.CACHED_DOCUMENTS)) || [];
  }

  async clearCache(maxAge?: number): Promise<void> {
    try {
      const cacheDir = cacheDirectory;
      if (cacheDir) {
        const files = await readDirectoryAsync(cacheDir);
        
        for (const file of files) {
          const fileUri = cacheDir + file;
          const fileInfo = await getInfoAsync(fileUri);
          
          if (fileInfo.exists) {
            if (maxAge) {
              const fileAge = Date.now() - (fileInfo.modificationTime || 0);
              if (fileAge > maxAge) {
                await deleteAsync(fileUri);
              }
            } else {
              await deleteAsync(fileUri);
            }
          }
        }
      }

      // Clear cached document references
      if (maxAge) {
        const cachedDocs = await this.getCachedDocuments();
        const validDocs = cachedDocs.filter(doc => {
          const docAge = Date.now() - doc.timestamp;
          return docAge <= maxAge;
        });
        await this.setItem(this.STORAGE_KEYS.CACHED_DOCUMENTS, validDocs);
      } else {
        await this.removeItem(this.STORAGE_KEYS.CACHED_DOCUMENTS);
      }
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  // Helper methods
  private getFileExtension(uri: string): string {
    const match = /\.([a-zA-Z0-9]+)(?:\?|$)/.exec(uri);
    return match ? `.${match[1]}` : '';
  }

  private getMimeType(fileName: string): string {
    const extension = this.getFileExtension(fileName).toLowerCase();
    const mimeTypes: { [key: string]: string } = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.txt': 'text/plain',
    };
    return mimeTypes[extension] || 'application/octet-stream';
  }

  async getStorageStats(): Promise<{ used: number; free: number }> {
    try {
      const documentDir = documentDirectory;
      if (documentDir) {
        const files = await readDirectoryAsync(documentDir);
        let totalSize = 0;
        
        for (const file of files) {
          const fileInfo = await getInfoAsync(documentDir + file);
          if (fileInfo.exists && fileInfo.size) {
            totalSize += fileInfo.size;
          }
        }

        // This is approximate - actual free space depends on device
        return {
          used: totalSize,
          free: 1024 * 1024 * 1024, // Assume 1GB free
        };
      }
      return { used: 0, free: 0 };
    } catch (error) {
      console.error('Error getting storage stats:', error);
      return { used: 0, free: 0 };
    }
  }
}

export default new StorageService();