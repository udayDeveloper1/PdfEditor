import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, AppBar, Toolbar, Typography, List, ListItem, ListItemText,
  ListItemIcon, IconButton, Paper, Box, CircularProgress, TextField,
  Chip, Button
} from '@mui/material';
import { PictureAsPdf, ArrowBack, Download, Refresh } from '@mui/icons-material';
import { getDocuments } from '../services/api';

export default function DocumentsPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const handleDownload = async (documentId, filename) => {
    try {
      const response = await fetch(`http://localhost:5555/api/documents/${documentId}/download`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download file');
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const response = await getDocuments();
      setDocuments(response.documents);
    } catch (error) {
      console.error('Failed to load documents:', error);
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
    return new Date(dateString).toLocaleString();
  };

  const filteredDocuments = documents.filter(doc =>
    doc.original_filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#1a1a1a' }}>
        <Toolbar sx={{ py: 1.5 }}>
          <IconButton edge="start" color="inherit" onClick={() => navigate('/')} size="large">
            <ArrowBack />
          </IconButton>
          <Typography variant="h5" component="div" sx={{ flexGrow: 1, ml: 2, fontWeight: 600, letterSpacing: -0.5 }}>
            Documents
          </Typography>
          <IconButton color="inherit" onClick={loadDocuments} size="large">
            <Refresh />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <TextField
          fullWidth
          placeholder="Search documents..."
          variant="outlined"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          sx={{ 
            mb: 3,
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              '&:hover fieldset': {
                borderColor: '#1a1a1a',
              },
            }
          }}
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : filteredDocuments.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              {searchQuery ? 'No documents found' : 'No documents yet. Upload your first PDF!'}
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate('/')}
              sx={{ mt: 2 }}
            >
              Upload PDF
            </Button>
          </Paper>
        ) : (
          <List>
            {filteredDocuments.map((doc) => (
              <Paper 
                key={doc.id} 
                elevation={0}
                sx={{ 
                  mb: 2,
                  border: '1px solid #e5e7eb',
                  borderRadius: 2,
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateX(4px)',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    borderColor: '#1a1a1a'
                  }
                }}
              >
                <ListItem
                  secondaryAction={
                    <IconButton 
                      edge="end" 
                      onClick={() => handleDownload(doc.id, doc.original_filename)}
                      sx={{
                        bgcolor: '#1a1a1a',
                        color: 'white',
                        '&:hover': {
                          bgcolor: '#000'
                        }
                      }}
                    >
                      <Download />
                    </IconButton>
                  }
                  sx={{ py: 2 }}
                >
                  <ListItemIcon>
                    <PictureAsPdf sx={{ fontSize: 40, color: '#1a1a1a' }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {doc.original_filename}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ mt: 1 }}>
                        <Chip 
                          label={`${doc.page_count} pages`} 
                          size="small" 
                          sx={{ mr: 1, fontWeight: 500, bgcolor: '#f5f5f5' }} 
                        />
                        <Chip 
                          label={formatFileSize(doc.file_size)} 
                          size="small" 
                          sx={{ mr: 1, fontWeight: 500, bgcolor: '#f5f5f5' }} 
                        />
                        <Typography variant="caption" display="block" sx={{ mt: 1, color: 'text.secondary' }}>
                          {formatDate(doc.created_at)}
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
              </Paper>
            ))}
          </List>
        )}
      </Container>
    </>
  );
}
