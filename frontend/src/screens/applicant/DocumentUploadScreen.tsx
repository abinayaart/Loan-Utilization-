import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  FlatList,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { Card, Button, ActivityIndicator, Chip, HelperText } from 'react-native-paper';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../contexts/AuthContext';
import { useOffline } from '../../contexts/OfflineContext';
import apiClient from '../../api/client';
import { Document, DocumentType } from '../../types/document.types';

export default function DocumentUploadScreen({ route, navigation }: any) {
  const { loanId } = route.params || {};
  const { user } = useAuth();
  const { isConnected, queueAction } = useOffline();
  
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentTypes, setDocumentTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    loadDocumentTypes();
  }, []);

  // Reload documents when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadDocuments();
    }, [loanId])
  );

  const loadDocumentTypes = async () => {
    try {
      const response = await apiClient.get('/documents/types');
      setDocumentTypes(response.data);
    } catch (error: any) {
      console.error('Failed to load document types:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
    }
  };

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const endpoint = loanId 
        ? `/documents/loan/${loanId}`
        : `/documents/user/${user?.id}`;
      
      const response = await apiClient.get(endpoint);
      setDocuments(response.data);
    } catch (error: any) {
      console.error('Failed to load documents:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      
      // Show user-friendly error
      if (error.response?.status === 422) {
        Alert.alert('Error', error.response?.data?.message || 'Failed to load documents. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const pickDocument = async (type: string) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        uploadDocument(result.assets[0], type);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const takePhoto = async (type: string) => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        uploadDocument(result.assets[0], type);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const uploadDocument = async (asset: any, documentType: string) => {
    setUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: asset.mimeType || 'image/jpeg',
        name: asset.name || `document_${Date.now()}.jpg`,
      } as any);
      formData.append('document_type', documentType);
      if (loanId) {
        formData.append('loan_id', loanId.toString());
      }

      if (!isConnected) {
        // Queue for offline upload
        await queueAction({
          type: 'UPLOAD_DOCUMENT',
          data: {
            document_type: documentType,
            loan_id: loanId,
            file_uri: asset.uri,
          },
          endpoint: '/documents/upload',
          method: 'POST',
        });
        Alert.alert('Success', 'Document queued for upload when online');
      } else {
        const response = await apiClient.post('/documents/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        Alert.alert('Success', 'Document uploaded successfully');
        loadDocuments(); // Refresh list
      }
    } catch (error: any) {
      console.error('Upload failed:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        headers: error.config?.headers,
      });
      
      // Show detailed error message
      let errorMessage = 'Upload failed';
      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
        if (error.response.data.message) {
          errorMessage += ': ' + error.response.data.message;
        }
      } else if (error.message) {
        errorMessage += ': ' + error.message;
      }
      
      Alert.alert('Upload Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const saveToDownloads = async (fileUri: string, fileName: string) => {
    try {
      // Create an asset from the downloaded file
      const asset = await MediaLibrary.createAssetAsync(fileUri);
      
      // Get or create Downloads album
      const album = await MediaLibrary.getAlbumAsync('Download');
      
      if (album == null) {
        // Create Download album if it doesn't exist
        await MediaLibrary.createAlbumAsync('Download', asset, false);
      } else {
        // Add to existing Download album
        await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
      }
      
      Alert.alert(
        'Success',
        `Document saved to Downloads folder!\n\nFile: ${fileName}`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      console.error('Save to downloads error:', error);
      Alert.alert('Error', 'Failed to save document to Downloads folder.');
    }
  };

  const handleView = async (document: Document) => {
    try {
      const url = `${apiClient.defaults.baseURL}/documents/${document.id}/file`;
      
      console.log('Opening document:', {
        documentId: document.id,
        fileName: document.file_name,
        url: url
      });
      
      // Open document in browser
      const result = await WebBrowser.openBrowserAsync(url, {
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
        controlsColor: '#2196F3',
      });
      
      console.log('Browser result:', result);
    } catch (error: any) {
      console.error('View error:', error);
      Alert.alert(
        'View Error',
        error.message || 'Failed to view document. Please try again.'
      );
    }
  };

  const handleDownload = async (document: Document) => {
    try {
      const url = `${apiClient.defaults.baseURL}/documents/${document.id}/file`;
      
      // Get file extension from mime type or filename
      const fileName = document.file_name;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;
      
      Alert.alert('Downloading', 'Please wait...');
      
      // Download the file to cache first
      const downloadResumable = FileSystem.createDownloadResumable(
        url,
        fileUri
      );
      
      const result = await downloadResumable.downloadAsync();
      
      if (result) {
        if (Platform.OS === 'android') {
          // For Android: Save to Downloads folder using MediaLibrary
          // First check if we already have permission
          const { status: existingStatus } = await MediaLibrary.getPermissionsAsync(false);
          
          let finalStatus = existingStatus;
          
          if (existingStatus !== 'granted') {
            // Ask user if they want to grant permission
            Alert.alert(
              'Storage Permission Required',
              'To save documents to your Downloads folder, we need access to your device storage. Would you like to grant permission?',
              [
                {
                  text: 'Not Now',
                  style: 'cancel',
                  onPress: async () => {
                    // Use sharing as fallback
                    const isSharingAvailable = await Sharing.isAvailableAsync();
                    if (isSharingAvailable) {
                      await Sharing.shareAsync(result.uri, {
                        mimeType: document.mime_type,
                        dialogTitle: 'Save Document',
                      });
                    }
                  }
                },
                {
                  text: 'Grant Permission',
                  onPress: async () => {
                    // Request permission
                    const { status: newStatus } = await MediaLibrary.requestPermissionsAsync(false);
                    
                    if (newStatus === 'granted') {
                      await saveToDownloads(result.uri, fileName);
                    } else {
                      Alert.alert(
                        'Permission Denied',
                        'Without storage permission, we cannot save to Downloads. You can still share the file.',
                        [
                          {
                            text: 'OK',
                            onPress: async () => {
                              const isSharingAvailable = await Sharing.isAvailableAsync();
                              if (isSharingAvailable) {
                                await Sharing.shareAsync(result.uri, {
                                  mimeType: document.mime_type,
                                  dialogTitle: 'Save Document',
                                });
                              }
                            }
                          }
                        ]
                      );
                    }
                  }
                }
              ]
            );
            return; // Exit early, the alert callbacks will handle the rest
          }
          
          // Permission already granted, save directly
          await saveToDownloads(result.uri, fileName);
        } else {
          // For iOS: Use sharing (iOS doesn't allow direct Downloads folder access)
          const isSharingAvailable = await Sharing.isAvailableAsync();
          
          if (isSharingAvailable) {
            await Sharing.shareAsync(result.uri, {
              mimeType: document.mime_type,
              dialogTitle: 'Save Document',
              UTI: document.mime_type,
            });
          } else {
            Alert.alert(
              'Downloaded',
              `File saved temporarily. Please use the share option to save permanently.\n\nFile: ${fileName}`
            );
          }
        }
      }
    } catch (error: any) {
      console.error('Download error:', error);
      Alert.alert(
        'Download Error',
        error.message || 'Failed to download document. Please try again.'
      );
    }
  };

  const handleDelete = (document: Document) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this document?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              if (!isConnected) {
                Alert.alert('Error', 'Cannot delete documents while offline');
                return;
              }
              
              await apiClient.delete(`/documents/${document.id}`);
              Alert.alert('Success', 'Document deleted successfully');
              loadDocuments();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete document');
            }
          },
        },
      ]
    );
  };

  const getRequiredDocuments = () => {
    const required = [
      'aadhaar',
      'pan',
      'salary_slip',
      'bank_statement',
      'passport_photo',
    ];
    
    // Get unique uploaded types
    const uploadedTypes = [...new Set(documents.map(d => d.document_type))];
    
    // Missing required types
    const missing = required.filter(type => !uploadedTypes.includes(type));
    
    // Count of required documents that have been uploaded
    const completedCount = required.length - missing.length;
    
    return { uploadedCount: completedCount, missing, total: required.length };
  };

  const { uploadedCount, missing, total } = getRequiredDocuments();

  // Filter document types to only show those not yet uploaded
  const availableDocumentTypes = documentTypes.filter(
    type => !documents.some(doc => doc.document_type === type.value)
  );

  const renderDocumentItem = ({ item }: { item: Document }) => (
    <Card style={styles.documentCard}>
      <Card.Content style={styles.documentContent}>
        <View style={styles.documentInfo}>
          <MaterialIcons 
            name={item.mime_type?.includes('pdf') ? 'picture-as-pdf' : 'image'} 
            size={24} 
            color={item.is_verified ? '#4CAF50' : '#FF9800'} 
          />
          <View style={styles.documentDetails}>
            <Text style={styles.documentName}>{item.file_name}</Text>
            <Text style={styles.documentType}>
              {documentTypes.find(d => d.value === item.document_type)?.label || item.document_type}
            </Text>
            <View style={styles.documentMeta}>
              {item.is_verified && (
                <Chip 
                  icon="check-circle"
                  style={[styles.statusChip, { 
                    backgroundColor: '#4CAF50' 
                  }]}
                >
                  <Text style={styles.statusText}>Verified</Text>
                </Chip>
              )}
              <Text style={styles.documentDate}>
                {new Date(item.uploaded_at).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>
        
        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={() => handleView(item)}
          >
            <MaterialIcons name="visibility" size={24} color="#2196F3" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.iconButton} 
            onPress={() => handleDownload(item)}
          >
            <MaterialIcons name="file-download" size={24} color="#4CAF50" />
          </TouchableOpacity>
          
          {!item.is_verified && (
            <TouchableOpacity 
              style={styles.iconButton} 
              onPress={() => handleDelete(item)}
            >
              <MaterialIcons name="delete" size={24} color="#F44336" />
            </TouchableOpacity>
          )}
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Required Documents Progress */}
      <Card style={styles.progressCard}>
        <Card.Content>
          <Text style={styles.progressTitle}>Required Documents</Text>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(uploadedCount / total) * 100}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>
            {uploadedCount} of {total} documents uploaded
          </Text>
          
          {missing.length > 0 && (
            <View style={styles.missingDocs}>
              <Text style={styles.missingTitle}>Still needed:</Text>
              {missing.map(type => {
                const docType = documentTypes.find(d => d.value === type);
                return (
                  <Chip key={type} style={styles.missingChip}>
                    {docType?.label || type}
                  </Chip>
                );
              })}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Upload Options */}
      <Card style={styles.uploadCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Upload New Document</Text>
          <Text style={styles.sectionSubtitle}>
            Select document type and upload method
          </Text>

          <FlatList
            data={availableDocumentTypes}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <View style={styles.documentTypeItem}>
                <Text style={styles.documentTypeLabel}>{item.label}</Text>
                <View style={styles.documentTypeActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => pickDocument(item.value)}
                  >
                    <MaterialIcons name="attach-file" size={24} color="#2196F3" />
                    <Text style={styles.actionText}>Browse</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => takePhoto(item.value)}
                  >
                    <MaterialIcons name="camera-alt" size={24} color="#4CAF50" />
                    <Text style={styles.actionText}>Camera</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            scrollEnabled={false}
          />
        </Card.Content>
      </Card>

      {/* Uploaded Documents */}
      <Card style={styles.listCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Uploaded Documents</Text>
          
          {loading ? (
            <ActivityIndicator size="large" color="#2196F3" />
          ) : documents.length === 0 ? (
            <Text style={styles.emptyText}>No documents uploaded yet</Text>
          ) : (
            <FlatList
              data={documents}
              keyExtractor={(item) => item.id.toString()}
              renderItem={renderDocumentItem}
              scrollEnabled={false}
            />
          )}
        </Card.Content>
      </Card>

      {uploading && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.uploadingText}>Uploading...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  progressCard: {
    margin: 20,
    marginBottom: 10,
    elevation: 4,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginBottom: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4CAF50',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  missingDocs: {
    marginTop: 10,
  },
  missingTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  missingChip: {
    marginRight: 5,
    marginBottom: 5,
    backgroundColor: '#ffebee',
  },
  uploadCard: {
    margin: 20,
    marginVertical: 10,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  documentTypeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  documentTypeLabel: {
    fontSize: 14,
    flex: 1,
  },
  documentTypeActions: {
    flexDirection: 'row',
  },
  actionButton: {
    alignItems: 'center',
    marginLeft: 15,
  },
  actionText: {
    fontSize: 10,
    marginTop: 2,
    color: '#666',
  },
  listCard: {
    margin: 20,
    marginTop: 10,
    marginBottom: 30,
    elevation: 4,
  },
  documentCard: {
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  documentContent: {
    padding: 10,
  },
  documentInfo: {
    flexDirection: 'row',
  },
  documentDetails: {
    flex: 1,
    marginLeft: 10,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
  },
  documentType: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  statusChip: {
    height: 24,
    marginRight: 10,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
  },
  documentDate: {
    fontSize: 10,
    color: '#999',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 10,
  },
  iconButton: {
    padding: 5,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 16,
  },
});