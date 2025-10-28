import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Button, Card, Title, Paragraph, ActivityIndicator, Chip } from 'react-native-paper';
import * as DocumentPicker from 'expo-document-picker';
import { uploadPDF, checkHealth } from '../services/api';

export default function HomeScreen({ navigation }) {
  const [uploading, setUploading] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null);

  useEffect(() => {
    checkBackendHealth();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const status = await checkHealth();
      setHealthStatus(status);
    } catch (error) {
      console.error('Health check failed:', error);
      setHealthStatus({ status: 'unhealthy' });
    }
  };

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.type === 'cancel') {
        return;
      }

      setUploading(true);

      const uploadResult = await uploadPDF(result.uri, result.name);
      
      Alert.alert(
        'Success',
        'PDF uploaded successfully!',
        [
          {
            text: 'View Documents',
            onPress: () => navigation.navigate('DocumentList'),
          },
          { text: 'OK' },
        ]
      );
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to upload PDF');
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Title style={styles.title}>Welcome to PDF Editor</Title>
        <Paragraph style={styles.subtitle}>
          Manage, edit, and transform your PDF documents
        </Paragraph>
        
        {healthStatus && (
          <Chip
            icon={healthStatus.status === 'healthy' ? 'check-circle' : 'alert-circle'}
            style={[
              styles.healthChip,
              { backgroundColor: healthStatus.status === 'healthy' ? '#4caf50' : '#f44336' }
            ]}
            textStyle={{ color: 'white' }}
          >
            Backend: {healthStatus.status}
          </Chip>
        )}
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Upload PDF</Title>
          <Paragraph>Upload a new PDF document to get started</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={handleUpload}
            disabled={uploading}
            loading={uploading}
            icon="upload"
          >
            {uploading ? 'Uploading...' : 'Upload PDF'}
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>My Documents</Title>
          <Paragraph>View and manage your uploaded PDFs</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('DocumentList')}
            icon="file-document-multiple"
          >
            View Documents
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Merge PDFs</Title>
          <Paragraph>Combine multiple PDF files into one</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('MergePDF')}
            icon="merge"
          >
            Merge PDFs
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Split PDF</Title>
          <Paragraph>Extract specific pages from a PDF</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('SplitPDF')}
            icon="content-cut"
          >
            Split PDF
          </Button>
        </Card.Actions>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Rotate PDF</Title>
          <Paragraph>Rotate pages in your PDF document</Paragraph>
        </Card.Content>
        <Card.Actions>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('RotatePDF')}
            icon="rotate-right"
          >
            Rotate PDF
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
  header: {
    padding: 20,
    backgroundColor: '#6200ee',
    alignItems: 'center',
  },
  title: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: 'white',
    textAlign: 'center',
    marginTop: 8,
  },
  healthChip: {
    marginTop: 12,
  },
  card: {
    margin: 16,
    elevation: 4,
  },
});
