import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, AppBar, Toolbar, Typography, List, ListItem, ListItemText,
  ListItemIcon, IconButton, Paper, Box, CircularProgress, Button,
  Checkbox, Alert
} from '@mui/material';
import { ArrowBack, PictureAsPdf } from '@mui/icons-material';
import { getDocuments, mergePDFs } from '../services/api';

export default function MergePage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDocs, setSelectedDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await getDocuments();
      setDocuments(response.documents);
    } catch (error) {
      setError('Failed to load documents');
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
      setError('Please select at least 2 documents to merge');
      return;
    }

    setMerging(true);
    setError('');

    try {
      const result = await mergePDFs(selectedDocs);
      alert('PDFs merged successfully!');
      navigate('/documents');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to merge PDFs');
    } finally {
      setMerging(false);
    }
  };

  return (
    <>
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#1a1a1a' }}>
        <Toolbar sx={{ py: 1.5 }}>
          <IconButton edge="start" color="inherit" onClick={() => navigate('/')} size="large">
            <ArrowBack />
          </IconButton>
          <Typography variant="h5" component="div" sx={{ flexGrow: 1, ml: 2, fontWeight: 600, letterSpacing: -0.5 }}>
            Merge PDFs
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={0} sx={{ p: 3, mb: 3, border: '1px solid #e5e7eb', borderRadius: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Select documents to merge
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {selectedDocs.length} selected
          </Typography>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
          </Box>
        ) : documents.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="text.secondary">
              No documents available. Upload some PDFs first!
            </Typography>
          </Paper>
        ) : (
          <>
            <List>
              {documents.map((doc) => (
                <Paper 
                  key={doc.id} 
                  elevation={0}
                  sx={{ 
                    mb: 2,
                    border: selectedDocs.includes(doc.id) ? '2px solid #1a1a1a' : '1px solid #e5e7eb',
                    borderRadius: 2,
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                    '&:hover': {
                      transform: 'translateX(4px)',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
                    }
                  }}
                >
                  <ListItem
                    button
                    onClick={() => toggleDocument(doc.id)}
                    sx={{ py: 2 }}
                  >
                    <Checkbox
                      checked={selectedDocs.includes(doc.id)}
                      tabIndex={-1}
                      disableRipple
                      sx={{
                        '&.Mui-checked': {
                          color: '#1a1a1a'
                        }
                      }}
                    />
                    <ListItemIcon>
                      <PictureAsPdf sx={{ fontSize: 32, color: '#1a1a1a' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {doc.original_filename}
                        </Typography>
                      }
                      secondary={`${doc.page_count} pages`}
                    />
                  </ListItem>
                </Paper>
              ))}
            </List>

            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Button
                variant="contained"
                size="large"
                onClick={handleMerge}
                disabled={selectedDocs.length < 2 || merging}
                sx={{
                  bgcolor: '#1a1a1a',
                  color: 'white',
                  fontWeight: 600,
                  px: 4,
                  py: 1.5,
                  borderRadius: 2,
                  textTransform: 'none',
                  '&:hover': {
                    bgcolor: '#000'
                  }
                }}
              >
                {merging ? 'Merging...' : 'Merge Selected PDFs'}
              </Button>
            </Box>
          </>
        )}
      </Container>
    </>
  );
}
