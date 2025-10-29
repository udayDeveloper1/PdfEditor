import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Typography, Alert, Box, Grid, List, ListItem,
  ListItemText, IconButton, ListItemSecondaryAction
} from '@mui/material';
import { PictureAsPdf, Delete, CloudUpload } from '@mui/icons-material';
import axios from 'axios';

export default function ImagesToPdfPage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileSelect = (event) => {
    const selectedFiles = Array.from(event.target.files);
    const imageFiles = selectedFiles.filter(file => 
      file.type.startsWith('image/')
    );
    
    if (imageFiles.length !== selectedFiles.length) {
      setError('Some files were not images and were skipped');
    }
    
    setFiles([...files, ...imageFiles]);
  };

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (files.length === 0) {
      setError('Please select at least one image');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      await axios.post('http://localhost:5000/api/images-to-pdf', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setSuccess('PDF created successfully from images!');
      setTimeout(() => navigate('/documents'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create PDF from images');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <PictureAsPdf sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            Images to PDF
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Create a PDF document from multiple image files. Images will be added in the order you select them.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Box sx={{ mb: 3 }}>
          <input
            type="file"
            id="image-upload"
            multiple
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={<CloudUpload />}
            onClick={() => document.getElementById('image-upload').click()}
          >
            Select Images
          </Button>
        </Box>

        {files.length > 0 && (
          <Box sx={{ mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Selected Images ({files.length})
            </Typography>
            <List>
              {files.map((file, index) => (
                <ListItem key={index} divider>
                  <ListItemText
                    primary={file.name}
                    secondary={`${(file.size / 1024).toFixed(2)} KB`}
                  />
                  <ListItemSecondaryAction>
                    <IconButton edge="end" onClick={() => removeFile(index)}>
                      <Delete />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        <Grid container spacing={2}>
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
              variant="contained"
              disabled={loading || files.length === 0}
              onClick={handleSubmit}
            >
              {loading ? 'Creating PDF...' : 'Create PDF'}
            </Button>
          </Grid>
        </Grid>
      </Paper>
    </Container>
  );
}
