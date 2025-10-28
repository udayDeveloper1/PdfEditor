import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, AppBar, Toolbar, Typography, IconButton, Paper, Box,
  CircularProgress, Button, TextField, MenuItem, Radio, RadioGroup,
  FormControlLabel, FormControl, FormLabel, Alert
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { getDocuments, rotatePDF } from '../services/api';

export default function RotatePage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState('');
  const [rotation, setRotation] = useState('90');
  const [loading, setLoading] = useState(true);
  const [rotating, setRotating] = useState(false);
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

  const handleRotate = async () => {
    if (!selectedDoc) {
      setError('Please select a document');
      return;
    }

    setRotating(true);
    setError('');

    try {
      await rotatePDF(selectedDoc, parseInt(rotation), 'all');
      alert('PDF rotated successfully!');
      navigate('/documents');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to rotate PDF');
    } finally {
      setRotating(false);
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
            Rotate PDF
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

            <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
              <FormLabel component="legend" sx={{ fontSize: '1rem', fontWeight: 600, mb: 2, color: '#1a1a1a' }}>
                Rotation Angle
              </FormLabel>
              <RadioGroup
                value={rotation}
                onChange={(e) => setRotation(e.target.value)}
              >
                <FormControlLabel 
                  value="90" 
                  control={<Radio sx={{ '&.Mui-checked': { color: '#1a1a1a' } }} />} 
                  label="90° Clockwise"
                  sx={{ mb: 1, p: 1.5, borderRadius: 2, '&:hover': { bgcolor: '#f5f5f5' } }}
                />
                <FormControlLabel 
                  value="180" 
                  control={<Radio sx={{ '&.Mui-checked': { color: '#1a1a1a' } }} />} 
                  label="180°"
                  sx={{ mb: 1, p: 1.5, borderRadius: 2, '&:hover': { bgcolor: '#f5f5f5' } }}
                />
                <FormControlLabel 
                  value="270" 
                  control={<Radio sx={{ '&.Mui-checked': { color: '#1a1a1a' } }} />} 
                  label="270° (90° Counter-clockwise)"
                  sx={{ p: 1.5, borderRadius: 2, '&:hover': { bgcolor: '#f5f5f5' } }}
                />
              </RadioGroup>
            </FormControl>

            <Box sx={{ textAlign: 'center', mt: 4 }}>
              <Button
                variant="contained"
                size="large"
                onClick={handleRotate}
                disabled={!selectedDoc || rotating}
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
                {rotating ? 'Rotating...' : 'Rotate All Pages'}
              </Button>
            </Box>
          </Paper>
        )}
      </Container>
    </>
  );
}
