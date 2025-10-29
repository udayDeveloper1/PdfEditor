import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Select, MenuItem, FormControl, InputLabel,
  Typography, Alert, Box, Grid, List, ListItem, ListItemText, IconButton
} from '@mui/material';
import { Reorder, ArrowUpward, ArrowDownward } from '@mui/icons-material';
import axios from 'axios';

export default function ReorderPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState('');
  const [pageOrder, setPageOrder] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/documents');
      setDocuments(response.data.documents);
    } catch (error) {
      setError('Failed to load documents');
    }
  };

  const handleDocumentSelect = (docId) => {
    setSelectedDoc(docId);
    const doc = documents.find(d => d.id === docId);
    if (doc) {
      // Initialize page order as 1, 2, 3, ...
      setPageOrder(Array.from({ length: doc.page_count }, (_, i) => i + 1));
    }
  };

  const movePageUp = (index) => {
    if (index === 0) return;
    const newOrder = [...pageOrder];
    [newOrder[index - 1], newOrder[index]] = [newOrder[index], newOrder[index - 1]];
    setPageOrder(newOrder);
  };

  const movePageDown = (index) => {
    if (index === pageOrder.length - 1) return;
    const newOrder = [...pageOrder];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setPageOrder(newOrder);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await axios.post('http://localhost:5000/api/reorder', {
        document_id: selectedDoc,
        page_order: pageOrder
      });
      setSuccess('Pages reordered successfully!');
      setTimeout(() => navigate('/documents'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reorder pages');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Reorder sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            Reorder Pages
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Rearrange the pages in your PDF document.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <form onSubmit={handleSubmit}>
          <FormControl fullWidth margin="normal">
            <InputLabel>Select Document</InputLabel>
            <Select
              value={selectedDoc}
              onChange={(e) => handleDocumentSelect(e.target.value)}
              required
            >
              {documents.map(doc => (
                <MenuItem key={doc.id} value={doc.id}>
                  {doc.original_filename} ({doc.page_count} pages)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {pageOrder.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Page Order
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Use arrows to reorder pages
              </Typography>
              <List>
                {pageOrder.map((pageNum, index) => (
                  <ListItem
                    key={index}
                    sx={{
                      border: '1px solid #e0e0e0',
                      borderRadius: 1,
                      mb: 1,
                      bgcolor: '#f5f5f5'
                    }}
                  >
                    <ListItemText
                      primary={`Position ${index + 1}: Page ${pageNum}`}
                    />
                    <IconButton
                      onClick={() => movePageUp(index)}
                      disabled={index === 0}
                    >
                      <ArrowUpward />
                    </IconButton>
                    <IconButton
                      onClick={() => movePageDown(index)}
                      disabled={index === pageOrder.length - 1}
                    >
                      <ArrowDownward />
                    </IconButton>
                  </ListItem>
                ))}
              </List>
            </Box>
          )}

          <Grid container spacing={2} sx={{ mt: 2 }}>
            <Grid item xs={6}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => navigate('/documents')}
              >
                Cancel
              </Button>
            </Grid>
            <Grid item xs={6}>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={loading || pageOrder.length === 0}
              >
                {loading ? 'Reordering...' : 'Apply Reorder'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}
