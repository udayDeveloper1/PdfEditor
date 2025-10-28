import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import { List, Button, ActivityIndicator, Text, Checkbox } from 'react-native-paper';
import { getDocuments, mergePDFs } from '../services/api';

export default function MergePDFScreen({ navigation }) {
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [merging, setMerging] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await getDocuments();
      setDocuments(response.documents);
    } catch (error) {
      Alert.alert('Error', 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const toggleDocument = (docId) => {
    if (selectedDocs.includes(docId)) {
      setSelectedDocs(selectedDocs.filter(id => id !== docId));
    } else {
      setSelectedDocs([...selectedDocs, docId]);
    }
  };

  const handleMerge = async () => {
    if (selectedDocs.length < 2) {
      Alert.alert('Error', 'Please select at least 2 documents to merge');
      return;
    }

    setMerging(true);
    try {
      const result = await mergePDFs(selectedDocs);
      Alert.alert(
        'Success',
        'PDFs merged successfully!',
        [
          {
            text: 'View Document',
            onPress: () => navigation.navigate('DocumentDetail', { 
              documentId: result.document.id 
            }),
          },
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to merge PDFs');
    } finally {
      setMerging(false);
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
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>
          Select documents to merge ({selectedDocs.length} selected)
        </Text>
      </View>

      {documents.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            No documents available. Upload some PDFs first!
          </Text>
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <List.Item
              title={item.original_filename}
              description={`${item.page_count} pages`}
              left={(props) => (
                <Checkbox
                  status={selectedDocs.includes(item.id) ? 'checked' : 'unchecked'}
                  onPress={() => toggleDocument(item.id)}
                />
              )}
              onPress={() => toggleDocument(item.id)}
              style={styles.listItem}
            />
          )}
        />
      )}

      <View style={styles.footer}>
        <Button
          mode="contained"
          onPress={handleMerge}
          disabled={selectedDocs.length < 2 || merging}
          loading={merging}
          icon="merge"
          style={styles.mergeButton}
        >
          {merging ? 'Merging...' : 'Merge Selected PDFs'}
        </Button>
      </View>
    </View>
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
    padding: 20,
  },
  header: {
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  listItem: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    elevation: 2,
  },
  footer: {
    padding: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  mergeButton: {
    paddingVertical: 8,
  },
});
