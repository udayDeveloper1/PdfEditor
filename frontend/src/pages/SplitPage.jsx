import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, AppBar, Toolbar, Typography, IconButton, Paper, Box,
  CircularProgress, Button, TextField, MenuItem, Alert
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { getDocuments, splitPDF } from '../services/api';

export default function SplitPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState('');
  const [pageNumbers, setPageNumbers] = useState('');
  const [loading, setLoading] = useState(true);
  const [splitting, setSplitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await getDocuments();
      setDocuments(response.documents);
      if (response.documents.length > 0) {
        setSelectedDoc(response.documents[0].id);
      }
    } catch (error) {
      setError('Failed to load documents');
    } finally {
      setLoading(false);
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

  const handleSplit = async () => {
    if (!selectedDoc) {
      setError('Please select a document');
      return;
    }

    if (!pageNumbers.trim()) {
      setError('Please enter page numbers (e.g., 1,2,3 or 1-3,5)');
      return;
    }

    const pages = parsePageNumbers(pageNumbers);
    
    if (pages.length === 0) {
      setError('Invalid page numbers');
      return;
    }

    setSplitting(true);
    setError('');

    try {
      await splitPDF(selectedDoc, pages);
      alert('PDF split successfully!');
      navigate('/documents');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to split PDF');
    } finally {
      setSplitting(false);
    }
  };

  const selectedDocument = documents.find(doc => doc.id === selectedDoc);

  return (
    <>
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#1a1a1a' }}>
        <Toolbar sx={{ py: 1.5 }}>
          <IconButton edge="start" color="inherit" onClick={() => navigate('/')} size="large">
            <ArrowBack />
          </IconButton>
          <Typography variant="h5" component="div" sx={{ flexGrow: 1, ml: 2, fontWeight: 600, letterSpacing: -0.5 }}>
            Split PDF
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ mt: 4, mb: 4 }}>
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
          <Paper elevation={0} sx={{ p: 4, border: '1px solid #e5e7eb', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 3 }}>
              Select Document
            </Typography>
            <TextField
              select
              fullWidth
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              sx={{ mb: 3 }}
            >
              {documents.map((doc) => (
                <MenuItem key={doc.id} value={doc.id}>
                  {doc.original_filename} ({doc.page_count} pages)
                </MenuItem>
              ))}
            </TextField>

            {selectedDocument && (
              <Alert severity="info" sx={{ mb: 3, fontWeight: 500, bgcolor: '#f5f5f5', border: 'none' }}>
                Total pages: {selectedDocument.page_count}
              </Alert>
            )}

            <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mt: 4, mb: 2 }}>
              Page Numbers
            </Typography>
            <TextField
              fullWidth
              label="Enter page numbers"
              placeholder="e.g., 1,2,3 or 1-3,5,7-9"
              value={pageNumbers}
              onChange={(e) => setPageNumbers(e.target.value)}
              helperText="Enter page numbers separated by commas. Use hyphens for ranges."
              sx={{ mb: 3 }}
            />

            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Button
                variant="contained"
                size="large"
                onClick={handleSplit}
                disabled={!selectedDoc || !pageNumbers || splitting}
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
                {splitting ? 'Splitting...' : 'Split PDF'}
              </Button>
            </Box>
          </Paper>
        )}
      </Container>
    </>
  );
}
