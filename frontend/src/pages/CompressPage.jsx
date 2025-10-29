import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Select, MenuItem, FormControl, InputLabel,
  Typography, Alert, Box, Grid, RadioGroup, FormControlLabel, Radio, FormLabel
} from '@mui/material';
import { Compress } from '@mui/icons-material';
import axios from 'axios';

export default function CompressPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [formData, setFormData] = useState({
    document_id: '',
    quality: 'medium'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [compressionRatio, setCompressionRatio] = useState(null);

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
    setCompressionRatio(null);

    try {
      const response = await axios.post('http://localhost:5000/api/compress', formData);
      setCompressionRatio(response.data.compression_ratio);
      setSuccess(`PDF compressed successfully! Reduced by ${response.data.compression_ratio.toFixed(1)}%`);
      setTimeout(() => navigate('/documents'), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to compress PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Compress sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            Compress PDF
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Reduce PDF file size while maintaining quality. Choose compression level based on your needs.
        </Typography>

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
                  {doc.original_filename} ({(doc.file_size / 1024 / 1024).toFixed(2)} MB)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl component="fieldset" margin="normal" fullWidth>
            <FormLabel component="legend">Compression Quality</FormLabel>
            <RadioGroup
              value={formData.quality}
              onChange={(e) => setFormData({ ...formData, quality: e.target.value })}
            >
              <FormControlLabel
                value="low"
                control={<Radio />}
                label="Low Quality (Maximum Compression)"
              />
              <FormControlLabel
                value="medium"
                control={<Radio />}
                label="Medium Quality (Balanced)"
              />
              <FormControlLabel
                value="high"
                control={<Radio />}
                label="High Quality (Minimal Compression)"
              />
            </RadioGroup>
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
                {loading ? 'Compressing...' : 'Compress PDF'}
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Container>
  );
}
