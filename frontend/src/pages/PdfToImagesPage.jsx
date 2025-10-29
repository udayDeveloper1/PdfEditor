import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Select, MenuItem, FormControl, InputLabel,
  Typography, Alert, Box, Grid, TextField, RadioGroup, FormControlLabel, Radio, FormLabel
} from '@mui/material';
import { Image } from '@mui/icons-material';
import axios from 'axios';

export default function PdfToImagesPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [formData, setFormData] = useState({
    document_id: '',
    dpi: 200,
    format: 'png'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [images, setImages] = useState([]);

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
    setImages([]);

    try {
      const response = await axios.post('http://localhost:5000/api/pdf-to-images', formData);
      setImages(response.data.images);
      setSuccess(`Successfully converted ${response.data.images.length} pages to images!`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to convert PDF to images');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Image sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            PDF to Images
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Convert each page of your PDF into individual image files.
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
                  {doc.original_filename} ({doc.page_count} pages)
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            fullWidth
            label="DPI (Resolution)"
            type="number"
            margin="normal"
            value={formData.dpi}
            onChange={(e) => setFormData({ ...formData, dpi: parseInt(e.target.value) })}
            inputProps={{ min: 72, max: 600 }}
            helperText="Higher DPI = better quality but larger file size (72-600)"
          />

          <FormControl component="fieldset" margin="normal" fullWidth>
            <FormLabel component="legend">Image Format</FormLabel>
            <RadioGroup
              row
              value={formData.format}
              onChange={(e) => setFormData({ ...formData, format: e.target.value })}
            >
              <FormControlLabel value="png" control={<Radio />} label="PNG (Lossless)" />
              <FormControlLabel value="jpg" control={<Radio />} label="JPG (Smaller size)" />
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
                {loading ? 'Converting...' : 'Convert to Images'}
              </Button>
            </Grid>
          </Grid>
        </form>

        {images.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>Generated Images</Typography>
            <Alert severity="info">
              Images have been saved. Check your documents folder for the generated image files.
            </Alert>
          </Box>
        )}
      </Paper>
    </Container>
  );
}
