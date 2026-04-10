import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Card, Button, ActivityIndicator, TextInput, HelperText, Chip } from 'react-native-paper';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useOffline } from '../../contexts/OfflineContext';
import apiClient from '../../api/client';
import { Asset } from '../../types/document.types';

export default function AssetUploadScreen({ route, navigation }: any) {
  const { loanId } = route.params || {};
  const { user } = useAuth();
  const { isConnected, queueAction } = useOffline();
  
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [address, setAddress] = useState<string>('');
  const [showCamera, setShowCamera] = useState(false);
  const [assetType, setAssetType] = useState('');
  const [description, setDescription] = useState('');
  const [cameraRef, setCameraRef] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  
  const facing = 'back';

  useEffect(() => {
    (async () => {
      // Camera permission is handled by hook
      
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      
      if (locationStatus === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        setLocation(loc);
        
        // Get address from coordinates
        const addresses = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        
        if (addresses && addresses.length > 0) {
          const address = addresses[0];
          const addr = `${address.street || ''}, ${address.city || ''} - ${address.postalCode || ''}`;
          setAddress(addr);
        }
      }
    })();
    
    loadAssets();
  }, []);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/applicant/assets?loan_id=${loanId || ''}`);
      setAssets(response.data);
    } catch (error: any) {
      console.error('Failed to load assets:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
    } finally {
      setLoading(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef) {
      try {
        const photo = await cameraRef.takePictureAsync({
          quality: 0.7,
          base64: false,
          exif: true,
        });
        
        setShowCamera(false);
        setSelectedImage(photo);
      } catch (error) {
        Alert.alert('Error', 'Failed to take picture');
      }
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
        exif: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleUpload = () => {
    if (!selectedImage) {
      Alert.alert('Error', 'Please select an image first');
      return;
    }
    uploadAsset(selectedImage);
  };

  const uploadAsset = async (asset: any) => {
    if (!assetType) {
      Alert.alert('Error', 'Please select asset type');
      return;
    }

    setUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: 'image/jpeg',
        name: `asset_${Date.now()}.jpg`,
      } as any);
      formData.append('asset_type', assetType);
      formData.append('description', description);
      
      if (location) {
        formData.append('latitude', location.coords.latitude.toString());
        formData.append('longitude', location.coords.longitude.toString());
        formData.append('location_address', address);
      }
      
      if (loanId) {
        formData.append('loan_id', loanId.toString());
      }

      if (!isConnected) {
        await queueAction({
          type: 'UPLOAD_ASSET',
          data: {
            asset_type: assetType,
            description,
            loan_id: loanId,
            latitude: location?.coords.latitude,
            longitude: location?.coords.longitude,
            address,
            file_uri: asset.uri,
          },
          endpoint: '/applicant/assets',
          method: 'POST',
        });
        Alert.alert('Success', 'Asset queued for upload when online');
      } else {
        const response = await apiClient.post('/applicant/assets', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        
        Alert.alert('Success', 'Asset uploaded successfully');
        loadAssets(); // Refresh list
      }
      
      // Reset form
      setAssetType('');
      setDescription('');
      setSelectedImage(null);
      
    } catch (error: any) {
      console.error('Upload Error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: error.config,
      });
      
      // Show detailed error message
      let errorMessage = 'Upload failed';
      if (error.response?.status === 422) {
        errorMessage = error.response?.data?.message || 'Invalid request. Please check your session and try again.';
      } else if (error.response?.data?.error) {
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

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size='large' color='#2196F3' />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <MaterialIcons name='videocam-off' size={64} color='#F44336' />
        <Text style={styles.permissionText}>Camera permission required</Text>
        <Button 
          mode='contained' 
          onPress={requestPermission}
          style={styles.permissionButton}
        >
          Grant Permissions
        </Button>
      </View>
    );
  }

  if (showCamera) {
    return (
      <View style={styles.cameraContainer}>
        <CameraView
          ref={(ref: any) => setCameraRef(ref)}
          style={styles.camera}
          facing={facing}
        >
          <View style={styles.cameraOverlay}>
            <Text style={styles.cameraInstruction}>
              Position the asset in frame and tap capture
            </Text>
            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={styles.captureButton}
                onPress={takePicture}
              >
                <View style={styles.captureButtonInner} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowCamera(false)}
              >
                <MaterialIcons name='close' size={30} color='#fff' />
              </TouchableOpacity>
            </View>
          </View>
        </CameraView>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Upload Form */}
      <Card style={styles.formCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Upload Asset Photo</Text>
          <Text style={styles.sectionSubtitle}>
            Take a photo or select from gallery
          </Text>

          <TextInput
            label='Asset Type'
            value={assetType}
            onChangeText={setAssetType}
            mode='outlined'
            style={styles.input}
            placeholder='e.g., Property, Vehicle, Equipment'
          />

          <TextInput
            label='Description'
            value={description}
            onChangeText={setDescription}
            mode='outlined'
            multiline
            numberOfLines={3}
            style={styles.input}
            placeholder='Brief description of the asset'
          />

          {location && (
            <View style={styles.locationInfo}>
              <MaterialIcons name="location-on" size={20} color="#4CAF50" />
              <Text style={styles.locationText} numberOfLines={2}>
                {address || `${location.coords.latitude}, ${location.coords.longitude}`}
              </Text>
            </View>
          )}
          
          {selectedImage ? (
            <View style={styles.previewContainer}>
              <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
              <TouchableOpacity 
                style={styles.removeImageButton}
                onPress={() => setSelectedImage(null)}
              >
                <MaterialIcons name='close' size={20} color='#fff' />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.uploadActions}>
              <TouchableOpacity
                style={[styles.uploadButton, styles.cameraButton]}
                onPress={() => setShowCamera(true)}
                disabled={uploading}
              >
                <MaterialIcons name='camera-alt' size={32} color='#fff' />
                <Text style={styles.uploadButtonText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.uploadButton, styles.galleryButton]}
                onPress={pickImage}
                disabled={uploading}
              >
                <MaterialIcons name='photo-library' size={32} color='#fff' />
                <Text style={styles.uploadButtonText}>Choose from Gallery</Text>
              </TouchableOpacity>
            </View>
          )}

          {selectedImage && (
            <Button 
              mode='contained' 
              onPress={handleUpload} 
              loading={uploading}
              disabled={uploading}
              style={styles.submitButton}
            >
              Upload Asset
            </Button>
          )}

        </Card.Content>
      </Card>

      {/* Asset List */}
      <Card style={styles.listCard}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Uploaded Assets</Text>
          
          {loading ? (
            <ActivityIndicator size='large' color='#2196F3' />
          ) : assets.length === 0 ? (
            <Text style={styles.emptyText}>No assets uploaded yet</Text>
          ) : (
            assets.map((asset) => (
              <Card key={asset.id} style={styles.assetCard}>
                <Card.Content>
                  <View style={styles.assetHeader}>
                    <MaterialIcons 
                      name='photo' 
                      size={40} 
                      color={asset.is_verified ? '#4CAF50' : '#FF9800'} 
                    />
                    <View style={styles.assetInfo}>
                      <Text style={styles.assetType}>{asset.asset_type}</Text>
                      {asset.description && (
                        <Text style={styles.assetDescription}>{asset.description}</Text>
                      )}
                      <View style={styles.assetMeta}>
                        <Chip 
                          style={[
                            styles.statusChip,
                            { backgroundColor: asset.is_verified ? '#4CAF50' : '#FF9800' }
                          ]}
                        >
                          <Text style={styles.statusText}>
                            {asset.is_verified ? 'Verified' : 'Pending'}
                          </Text>
                        </Chip>
                        <Text style={styles.assetDate}>
                          {new Date(asset.timestamp).toLocaleDateString()}
                        </Text>
                      </View>
                      {asset.location_address && (
                        <View style={styles.assetLocation}>
                          <MaterialIcons name='location-on' size={14} color='#666' />
                          <Text style={styles.assetLocationText} numberOfLines={1}>
                            {asset.location_address}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            ))
          )}
        </Card.Content>
      </Card>

      {uploading && (
        <View style={styles.uploadingOverlay}>
          <ActivityIndicator size='large' color='#2196F3' />
          <Text style={styles.uploadingText}>Uploading...</Text>
        </View>
      )}

      {!isConnected && (
        <HelperText type='info' style={styles.offlineNote}>
          You are offline. Uploads will be saved locally and synced when online.
        </HelperText>
      )}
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
    padding: 20,
  },
  formCard: {
    margin: 20,
    marginBottom: 10,
    elevation: 4,
  },
  listCard: {
    margin: 20,
    marginTop: 10,
    marginBottom: 30,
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
  input: {
    marginBottom: 15,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e8f5e8',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
  },
  locationText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 12,
    color: '#2E7D32',
  },
  uploadActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  uploadButton: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    borderRadius: 10,
    marginHorizontal: 5,
  },
  cameraButton: {
    backgroundColor: '#2196F3',
  },
  galleryButton: {
    backgroundColor: '#4CAF50',
  },
  uploadButtonText: {
    color: '#fff',
    marginTop: 10,
    fontSize: 14,
    fontWeight: '500',
  },
  assetCard: {
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  assetHeader: {
    flexDirection: 'row',
  },
  assetInfo: {
    flex: 1,
    marginLeft: 10,
  },
  assetType: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  assetDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  assetMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  statusChip: {
    height: 24,
    marginRight: 10,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
  },
  assetDate: {
    fontSize: 10,
    color: '#999',
  },
  assetLocation: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assetLocationText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  permissionText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginVertical: 20,
  },
  permissionButton: {
    marginTop: 10,
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
    padding: 20,
  },
  cameraInstruction: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 20,
  },
  cameraControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 25,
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
  offlineNote: {
    textAlign: 'center',
    marginBottom: 20,
  },
  previewContainer: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButton: {
    marginTop: 10,
    backgroundColor: '#2196F3',
  },
});
