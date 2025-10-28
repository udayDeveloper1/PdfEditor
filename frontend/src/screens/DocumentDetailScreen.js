import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Card, Title, Paragraph, Button, ActivityIndicator, Chip } from 'react-native-paper';
import { getDocument } from '../services/api';

export default function DocumentDetailScreen({ route, navigation }) {
  const { documentId } = route.params;
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDocument();
  }, [documentId]);

  const loadDocument = async () => {
    try {
      const response = await getDocument(documentId);
      setDocument(response.document);
    } catch (error) {
      Alert.alert('Error', 'Failed to load document details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!document) {
    return (
      <View style={styles.centerContainer}>
        <Paragraph>Document not found</Paragraph>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title>{document.original_filename}</Title>
          
          <View style={styles.infoRow}>
            <Chip icon="file-document" style={styles.chip}>
              {document.page_count} pages
            </Chip>
            <Chip icon="file" style={styles.chip}>
              {formatFileSize(document.file_size)}
            </Chip>
          </View>

          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Created:</Paragraph>
            <Paragraph>{formatDate(document.created_at)}</Paragraph>
          </View>

          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Updated:</Paragraph>
            <Paragraph>{formatDate(document.updated_at)}</Paragraph>
          </View>

          <View style={styles.detailRow}>
            <Paragraph style={styles.label}>Document ID:</Paragraph>
            <Paragraph style={styles.idText}>{document.id}</Paragraph>
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Content>
          <Title>Actions</Title>
        </Card.Content>
        <Card.Actions style={styles.actions}>
          <Button
            mode="contained"
            icon="content-cut"
            onPress={() => navigation.navigate('SplitPDF', { documentId: document.id })}
            style={styles.actionButton}
          >
            Split
          </Button>
          <Button
            mode="contained"
            icon="rotate-right"
            onPress={() => navigation.navigate('RotatePDF', { documentId: document.id })}
            style={styles.actionButton}
          >
            Rotate
          </Button>
        </Card.Actions>
        <Card.Actions style={styles.actions}>
          <Button
            mode="outlined"
            icon="download"
            onPress={() => Alert.alert('Download', 'Download functionality coming soon!')}
            style={styles.actionButton}
          >
            Download
          </Button>
          <Button
            mode="outlined"
            icon="share"
            onPress={() => Alert.alert('Share', 'Share functionality coming soon!')}
            style={styles.actionButton}
          >
            Share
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
  infoRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 8,
  },
  chip: {
    marginRight: 8,
  },
  detailRow: {
    flexDirection: 'row',
    marginTop: 8,
    alignItems: 'center',
  },
  label: {
    fontWeight: 'bold',
    marginRight: 8,
    minWidth: 80,
  },
  idText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
});
