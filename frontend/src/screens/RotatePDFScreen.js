import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Button, ActivityIndicator, Text, Card, Title, RadioButton, List } from 'react-native-paper';
import { getDocuments, rotatePDF, getDocument } from '../services/api';

export default function RotatePDFScreen({ route, navigation }) {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(route.params?.documentId || '');
  const [selectedDocDetails, setSelectedDocDetails] = useState(null);
  const [rotation, setRotation] = useState('90');
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    if (selectedDoc) {
      loadDocumentDetails();
    }
  }, [selectedDoc]);

  const loadDocuments = async () => {
    try {
      const response = await getDocuments();
      setDocuments(response.documents);
      if (!selectedDoc && response.documents.length > 0) {
        setSelectedDoc(response.documents[0].id);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const loadDocumentDetails = async () => {
    try {
      const response = await getDocument(selectedDoc);
      setSelectedDocDetails(response.document);
    } catch (error) {
      console.error('Failed to load document details');
    }
  };

  const handleRotate = async () => {
    if (!selectedDoc) {
      Alert.alert('Error', 'Please select a document');
      return;
    }

    setRotating(true);
    try {
      const result = await rotatePDF(selectedDoc, parseInt(rotation), 'all');
      Alert.alert(
        'Success',
        'PDF rotated successfully!',
        [
          {
            text: 'View Document',
            onPress: () => navigation.navigate('DocumentDetail', { 
              documentId: result.document.id 
            }),
          },
          { text: 'OK', onPress: () => navigation.goBack() },
        ]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to rotate PDF');
    } finally {
      setRotating(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>Select Document</Title>
          <Button
            mode="outlined"
            onPress={() => setShowPicker(!showPicker)}
            style={styles.pickerButton}
          >
            {selectedDocDetails ? selectedDocDetails.original_filename : 'Select a document'}
          </Button>
          
          {showPicker && (
            <View style={styles.pickerContainer}>
              {documents.map(doc => (
                <List.Item
                  key={doc.id}
                  title={doc.original_filename}
                  description={`${doc.page_count} pages`}
                  onPress={() => {
                    setSelectedDoc(doc.id);
                    setShowPicker(false);
                  }}
                  left={props => <List.Icon {...props} icon="file-pdf-box" />}
                />
              ))}
            </View>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Rotation Angle</Title>
          <RadioButton.Group onValueChange={setRotation} value={rotation}>
            <RadioButton.Item label="90° Clockwise" value="90" />
            <RadioButton.Item label="180°" value="180" />
            <RadioButton.Item label="270° (90° Counter-clockwise)" value="270" />
          </RadioButton.Group>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={handleRotate}
            disabled={!selectedDoc || rotating}
            loading={rotating}
            icon="rotate-right"
            style={styles.button}
          >
            {rotating ? 'Rotating...' : 'Rotate All Pages'}
          </Button>
        </Card.Actions>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    margin: 16,
    elevation: 4,
  },
  pickerButton: {
    marginTop: 8,
  },
  pickerContainer: {
    marginTop: 8,
    maxHeight: 300,
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
});
