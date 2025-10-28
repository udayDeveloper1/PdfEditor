import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, AppBar, Toolbar, Typography, Grid, Card, CardContent,
  CardActions, Button, Box, Chip, Alert, Paper, Divider, Stack
} from '@mui/material';
import {
  Upload, Folder, Merge, ContentCut, RotateRight, CloudUpload
} from '@mui/icons-material';
import { uploadPDF, checkHealth } from '../services/api';

export default function HomePage() {
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [healthStatus, setHealthStatus] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    checkBackendHealth();
  }, []);

  const checkBackendHealth = async () => {
    try {
      const status = await checkHealth();
      setHealthStatus(status);
    } catch (error) {
      setHealthStatus({ status: 'unhealthy' });
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Please select a PDF file');
      return;
    }

    setUploading(true);
    setError('');

    try {
      await uploadPDF(file);
      alert('PDF uploaded successfully!');
      navigate('/documents');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload PDF');
    } finally {
      setUploading(false);
    }
  };

  const features = [
    {
      title: 'Upload PDF',
      description: 'Upload a new PDF document to get started',
      icon: <Upload sx={{ fontSize: 40 }} />,
      action: () => document.getElementById('file-upload').click()
    },
    {
      title: 'My Documents',
      description: 'View and manage your uploaded PDFs',
      icon: <Folder sx={{ fontSize: 40 }} />,
      action: () => navigate('/documents')
    },
    {
      title: 'Merge PDFs',
      description: 'Combine multiple PDF files into one',
      icon: <Merge sx={{ fontSize: 40 }} />,
      action: () => navigate('/merge')
    },
    {
      title: 'Split PDF',
      description: 'Extract specific pages from a PDF',
      icon: <ContentCut sx={{ fontSize: 40 }} />,
      action: () => navigate('/split')
    },
    {
      title: 'Rotate PDF',
      description: 'Rotate pages in your PDF document',
      icon: <RotateRight sx={{ fontSize: 40 }} />,
      action: () => navigate('/rotate')
    }
  ];

  return (
    <>
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#1a1a1a' }}>
        <Toolbar sx={{ py: 1.5 }}>
          <Typography variant="h5" component="div" sx={{ flexGrow: 1, fontWeight: 600, letterSpacing: -0.5 }}>
            PDF Editor
          </Typography>
          {healthStatus && (
            <Chip
              label={healthStatus.status}
              size="small"
              sx={{ 
                bgcolor: healthStatus.status === 'healthy' ? '#22c55e' : '#ef4444',
                color: 'white',
                fontWeight: 600,
                fontSize: '0.75rem'
              }}
            />
          )}
        </Toolbar>
      </AppBar>

      <Box sx={{ 
        bgcolor: '#1a1a1a',
        py: 8,
        mb: 6
      }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', color: 'white' }}>
            <Typography variant="h2" gutterBottom sx={{ fontWeight: 700, letterSpacing: -1 }}>
              PDF Editor
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.7, mb: 4, fontWeight: 400 }}>
              Simple, fast, and powerful PDF tools
            </Typography>
            <Button
              variant="contained"
              size="large"
              startIcon={<CloudUpload />}
              onClick={() => document.getElementById('file-upload').click()}
              disabled={uploading}
              sx={{
                bgcolor: 'white',
                color: '#1a1a1a',
                fontWeight: 600,
                px: 5,
                py: 1.5,
                borderRadius: 2,
                textTransform: 'none',
                fontSize: '1rem',
                '&:hover': {
                  bgcolor: '#f5f5f5'
                }
              }}
            >
              {uploading ? 'Uploading...' : 'Upload PDF'}
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mb: 6 }}>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        <input
          type="file"
          id="file-upload"
          accept="application/pdf"
          style={{ display: 'none' }}
          onChange={handleFileUpload}
        />

        <Grid container spacing={2}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                elevation={0}
                sx={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  border: '1px solid #e5e7eb',
                  borderRadius: 2,
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 24px rgba(0,0,0,0.1)',
                    borderColor: '#1a1a1a'
                  }
                }}
                onClick={feature.action}
              >
                <CardContent sx={{ flexGrow: 1, p: 3 }}>
                  <Box 
                    sx={{ 
                      color: '#1a1a1a',
                      mb: 2
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" component="h2" sx={{ fontWeight: 600, mb: 1 }}>
                    {feature.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </>
  );
}
