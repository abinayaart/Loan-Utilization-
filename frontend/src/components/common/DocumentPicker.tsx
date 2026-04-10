import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { MaterialIcons } from '@expo/vector-icons';
import { Button } from './Button';
import { colors } from '../../styles/colors';

interface DocumentPickerProps {
  onFileSelected: (file: any) => void;
  onCancel?: () => void;
  allowedTypes?: string[];
  maxSizeMB?: number;
  allowCamera?: boolean;
  allowGallery?: boolean;
  allowDocument?: boolean;
  multiple?: boolean;
  buttonTitle?: string;
}

export const CustomDocumentPicker: React.FC<DocumentPickerProps> = ({
  onFileSelected,
  onCancel,
  allowedTypes = ['image/*', 'application/pdf'],
  maxSizeMB = 10,
  allowCamera = true,
  allowGallery = true,
  allowDocument = true,
  multiple = false,
  buttonTitle = 'Choose File',
}) => {
  const [showOptions, setShowOptions] = useState(false);

  const validateFile = (file: any): boolean => {
    // Check file size
    if (file.size && file.size > maxSizeMB * 1024 * 1024) {
      Alert.alert('Error', `File size should be less than ${maxSizeMB}MB`);
      return false;
    }

    // Check file type
    const fileType = file.mimeType || file.type;
    if (fileType && !allowedTypes.some(type => fileType.includes(type.replace('*', '')))) {
      Alert.alert('Error', 'File type not allowed');
      return false;
    }

    return true;
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: allowedTypes,
        copyToCacheDirectory: true,
        multiple,
      });

      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        if (validateFile(file)) {
          onFileSelected(file);
          setShowOptions(false);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const pickImage = async (fromCamera: boolean) => {
    try {
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: false,
      };

      let result;
      if (fromCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Camera permission is required');
          return;
        }
        result = await ImagePicker.launchCameraAsync(options);
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission needed', 'Gallery permission is required');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync(options);
      }

      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        
        // Convert to document-like format
        const documentFile = {
          uri: file.uri,
          name: file.fileName || `image_${Date.now()}.jpg`,
          mimeType: file.type || 'image/jpeg',
          size: file.fileSize,
        };

        if (validateFile(documentFile)) {
          onFileSelected(documentFile);
          setShowOptions(false);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const renderOptions = () => {
    const options = [];

    if (allowCamera) {
      options.push({
        icon: 'camera-alt',
        label: 'Take Photo',
        onPress: () => pickImage(true),
      });
    }

    if (allowGallery) {
      options.push({
        icon: 'photo-library',
        label: 'Choose from Gallery',
        onPress: () => pickImage(false),
      });
    }

    if (allowDocument) {
      options.push({
        icon: 'attach-file',
        label: 'Browse Files',
        onPress: pickDocument,
      });
    }

    return options;
  };

  if (!showOptions) {
    return (
      <Button
        title={buttonTitle}
        onPress={() => setShowOptions(true)}
        icon="attach-file"
        variant="outline"
        fullWidth
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.optionsContainer}>
        <Text style={styles.title}>Select Source</Text>
        
        {renderOptions().map((option, index) => (
          <TouchableOpacity
            key={index}
            style={styles.option}
            onPress={option.onPress}
          >
            <MaterialIcons name={option.icon as any} size={24} color={colors.primary.main} />
            <Text style={styles.optionLabel}>{option.label}</Text>
          </TouchableOpacity>
        ))}

        {onCancel && (
          <TouchableOpacity
            style={[styles.option, styles.cancelOption]}
            onPress={() => {
              setShowOptions(false);
              onCancel();
            }}
          >
            <MaterialIcons name="close" size={24} color={colors.error.main} />
            <Text style={[styles.optionLabel, styles.cancelLabel]}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  optionsContainer: {
    backgroundColor: colors.background.paper,
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 20,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.light,
  },
  optionLabel: {
    fontSize: 16,
    color: colors.text.primary,
    marginLeft: 15,
    flex: 1,
  },
  cancelOption: {
    borderBottomWidth: 0,
    marginTop: 10,
  },
  cancelLabel: {
    color: colors.error.main,
  },
});