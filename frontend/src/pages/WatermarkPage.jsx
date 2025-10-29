import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, TextField, Button, Select, MenuItem, FormControl, InputLabel,
  Typography, Alert, Box, Slider, Grid
} from '@mui/material';
import { Opacity } from '@mui/icons-material';
import axios from 'axios';

export default function WatermarkPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [formData, setFormData] = useState({
    document_id: '',
    text: 'CONFIDENTIAL',
    opacity: 0.3,
    position: 'diagonal'
  });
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await axios.post('http://localhost:5000/api/watermark', formData);
      setSuccess('Watermark added successfully!');
      setTimeout(() => navigate('/documents'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add watermark');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Opacity sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            Add Watermark
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <form onSubmit={handleSubmit}>
          <FormControl fullWidth margin="normal">
            <InputLabel>Select Document</InputLabel>
            <Select
              value={formData.document_id}
              onChange={(e) => setFormData({ ...formData, document_id: e.target.value })}
              required
            >
              {documents.map(doc => (
                <MenuItem key={doc.id} value={doc.id}>
                  {doc.original_filename} ({doc.page_count} pages)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="Watermark Text"
            margin="normal"
            value={formData.text}
            onChange={(e) => setFormData({ ...formData, text: e.target.value })}
            required
            helperText="Enter the text you want to appear as watermark"
          />

          <Box sx={{ mt: 3, mb: 2 }}>
            <Typography gutterBottom>Opacity: {formData.opacity}</Typography>
            <Slider
              value={formData.opacity}
              onChange={(e, value) => setFormData({ ...formData, opacity: value })}
              min={0.1}
              max={1.0}
              step={0.1}
              marks
              valueLabelDisplay="auto"
            />
          </Box>

          <FormControl fullWidth margin="normal">
            <InputLabel>Position</InputLabel>
            <Select
              value={formData.position}
              onChange={(e) => setFormData({ ...formData, position: e.target.value })}
            >
              <MenuItem value="center">Center</MenuItem>
              <MenuItem value="diagonal">Diagonal</MenuItem>
              <MenuItem value="top-right">Top Right</MenuItem>
              <MenuItem value="bottom-left">Bottom Left</MenuItem>
            </Select>
          </FormControl>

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
                disabled={loading}
              >
                {loading ? 'Adding Watermark...' : 'Add Watermark'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}
