import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { TextInput, Button, ActivityIndicator, Text, Card, Title, List } from 'react-native-paper';
import { getDocuments, splitPDF, getDocument } from '../services/api';

export default function SplitPDFScreen({ route, navigation }) {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(route.params?.documentId || '');
  const [selectedDocDetails, setSelectedDocDetails] = useState(null);
  const [pageNumbers, setPageNumbers] = useState('');
  const [loading, setLoading] = useState(true);
  const [splitting, setSplitting] = useState(false);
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

  const handleSplit = async () => {
    if (!selectedDoc) {
      Alert.alert('Error', 'Please select a document');
      return;
    }

    if (!pageNumbers.trim()) {
      Alert.alert('Error', 'Please enter page numbers (e.g., 1,2,3 or 1-3,5)');
      return;
    }

    const pages = parsePageNumbers(pageNumbers);
    
    if (pages.length === 0) {
      Alert.alert('Error', 'Invalid page numbers');
      return;
    }

    setSplitting(true);
    try {
      const result = await splitPDF(selectedDoc, pages);
      Alert.alert(
        'Success',
        'PDF split successfully!',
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
      Alert.alert('Error', error.message || 'Failed to split PDF');
    } finally {
      setSplitting(false);
    }
  };

  const parsePageNumbers = (input) => {
    const pages = [];
    const parts = input.split(',');
    
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.includes('-')) {
        const [start, end] = trimmed.split('-').map(n => parseInt(n.trim()));
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = start; i <= end; i++) {
            pages.push(i);
          }
        }
      } else {
        const num = parseInt(trimmed);
        if (!isNaN(num)) {
          pages.push(num);
        }
      }
    }
    
    return [...new Set(pages)].sort((a, b) => a - b);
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

          {selectedDocDetails && (
            <Text style={styles.info}>
              Total pages: {selectedDocDetails.page_count}
            </Text>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Page Numbers</Title>
          <TextInput
            label="Enter page numbers"
            value={pageNumbers}
            onChangeText={setPageNumbers}
            placeholder="e.g., 1,2,3 or 1-3,5,7-9"
            mode="outlined"
            style={styles.input}
          />
          <Text style={styles.helpText}>
            Enter page numbers separated by commas. Use hyphens for ranges.
          </Text>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={handleSplit}
            disabled={!selectedDoc || !pageNumbers || splitting}
            loading={splitting}
            icon="content-cut"
            style={styles.button}
          >
            {splitting ? 'Splitting...' : 'Split PDF'}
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
  info: {
    marginTop: 8,
    color: '#666',
  },
  input: {
    marginTop: 8,
  },
  helpText: {
    marginTop: 8,
    fontSize: 12,
    color: '#666',
  },
  button: {
    flex: 1,
    marginHorizontal: 8,
  },
});
