import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { CustomDocumentPicker } from '../common/DocumentPicker';
import { colors } from '../../styles/colors';
import { DOCUMENT_TYPES } from '../../utils/constants';
import { validators } from '../../utils/validators';

interface DocumentUploadFormProps {
  onSubmit: (file: any, documentType: string, documentNumber?: string) => void;
  isSubmitting?: boolean;
  loanId?: number;
}

export const DocumentUploadForm: React.FC<DocumentUploadFormProps> = ({
  onSubmit,
  isSubmitting = false,
  loanId,
}) => {
  const [documentType, setDocumentType] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selectedDocType = DOCUMENT_TYPES.find(d => d.value === documentType);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!documentType) {
      newErrors.documentType = 'Please select document type';
    }

    if (selectedDocType?.required && !documentNumber) {
      newErrors.documentNumber = `${selectedDocType.label} number is required`;
    } else if (documentNumber) {
      // Validate document number based on type
      if (documentType === 'pan' && !validators.pan(documentNumber)) {
        newErrors.documentNumber = 'Invalid PAN format (e.g., ABCDE1234F)';
      } else if (documentType === 'aadhaar' && !validators.aadhaar(documentNumber)) {
        newErrors.documentNumber = 'Invalid Aadhaar format (12 digits)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFileSelected = (file: any) => {
    if (validateForm()) {
      onSubmit(file, documentType, documentNumber);
      // Reset form
      setDocumentType('');
      setDocumentNumber('');
      setErrors({});
    } else {
      Alert.alert('Error', 'Please fill all required fields');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <View style={styles.pickerContainer}>
          <Text style={styles.label}>Document Type</Text>
          <View style={[styles.pickerWrapper, errors.documentType && styles.pickerError]}>
            <Picker
              selectedValue={documentType}
              onValueChange={(value) => {
                setDocumentType(value);
                setDocumentNumber('');
                setErrors({});
              }}
              style={styles.picker}
            >
              <Picker.Item label="Select document type" value="" />
              {DOCUMENT_TYPES.map((type) => (
                <Picker.Item key={type.value} label={type.label} value={type.value} />
              ))}
            </Picker>
          </View>
          {errors.documentType && (
            <Text style={styles.errorText}>{errors.documentType}</Text>
          )}
        </View>

        {selectedDocType && (
          <>
            <Input
              label={`${selectedDocType.label} Number ${selectedDocType.required ? '*' : ''}`}
              value={documentNumber}
              onChangeText={setDocumentNumber}
              placeholder={`Enter ${selectedDocType.label} number`}
              error={errors.documentNumber}
              autoCapitalize="characters"
            />

            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>Document Guidelines:</Text>
              <Text style={styles.infoText}>
                • File should be clear and readable
              </Text>
              <Text style={styles.infoText}>
                • All corners of the document should be visible
              </Text>
              <Text style={styles.infoText}>
                • Maximum file size: 10MB
              </Text>
              <Text style={styles.infoText}>
                • Supported formats: JPG, PNG, PDF
              </Text>
              {selectedDocType.required && (
                <Text style={[styles.infoText, styles.requiredText]}>
                  • This document is mandatory
                </Text>
              )}
            </View>

            <Button
              title="Choose File to Upload"
              onPress={() => setShowPicker(true)}
              icon="cloud-upload"
              variant="primary"
              fullWidth
              disabled={isSubmitting}
            />
          </>
        )}
      </View>

      {showPicker && (
        <CustomDocumentPicker
          onFileSelected={handleFileSelected}
          onCancel={() => setShowPicker(false)}
          allowedTypes={['image/*', 'application/pdf']}
          maxSizeMB={10}
          allowCamera={true}
          allowGallery={true}
          allowDocument={true}
        />
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  form: {
    padding: 16,
  },
  pickerContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: colors.border.main,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: colors.background.paper,
  },
  pickerError: {
    borderColor: colors.error.main,
  },
  picker: {
    height: 50,
  },
  errorText: {
    fontSize: 12,
    color: colors.error.main,
    marginTop: 4,
  },
  infoBox: {
    backgroundColor: colors.info.light + '20',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.info.dark,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  requiredText: {
    color: colors.error.main,
    fontWeight: '500',
  },
});