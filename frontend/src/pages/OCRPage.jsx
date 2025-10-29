import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Select, MenuItem, FormControl, InputLabel,
  Typography, Alert, Box, Grid, Card, CardContent, CircularProgress
} from '@mui/material';
import { TextFields, ContentCopy } from '@mui/icons-material';
import axios from 'axios';

export default function OCRPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extractedText, setExtractedText] = useState([]);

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
    setExtractedText([]);

    try {
      const response = await axios.post('http://localhost:5000/api/ocr', {
        document_id: documentId
      });
      setExtractedText(response.data.extracted_text);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to extract text');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Text copied to clipboard!');
  };

  const copyAllText = () => {
    const allText = extractedText.map(item => `Page ${item.page}:\n${item.text}`).join('\n\n');
    navigator.clipboard.writeText(allText);
    alert('All text copied to clipboard!');
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <TextFields sx={{ fontSize: 40, mr: 2, color: 'primary.main' }} />
          <Typography variant="h4" fontWeight={600}>
            OCR Text Extraction
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Extract text from scanned PDFs or images using Optical Character Recognition (OCR).
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={8}>
              <FormControl fullWidth>
                <InputLabel>Select Document</InputLabel>
                <Select
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  required
                >
                  {documents.map(doc => (
                    <MenuItem key={doc.id} value={doc.id}>
                      {doc.original_filename} ({doc.page_count} pages)
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
              <Button
                fullWidth
                type="submit"
                variant="contained"
                disabled={loading}
                size="large"
              >
                {loading ? 'Extracting...' : 'Extract Text'}
              </Button>
            </Grid>
          </Grid>
        </form>

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
            <CircularProgress />
            <Typography sx={{ ml: 2 }}>Processing... This may take a while for large documents.</Typography>
          </Box>
        )}

        {extractedText.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Extracted Text</Typography>
              <Button
                variant="outlined"
                startIcon={<ContentCopy />}
                onClick={copyAllText}
              >
                Copy All
              </Button>
            </Box>

            {extractedText.map((item, index) => (
              <Card key={index} sx={{ mb: 2 }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="subtitle1" fontWeight={600}>
                      Page {item.page}
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<ContentCopy />}
                      onClick={() => copyToClipboard(item.text)}
                    >
                      Copy
                    </Button>
                  </Box>
                  <Typography
                    variant="body2"
                    sx={{
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'monospace',
                      bgcolor: '#f5f5f5',
                      p: 2,
                      borderRadius: 1,
                      maxHeight: 300,
                      overflow: 'auto'
                    }}
                  >
                    {item.text || 'No text found on this page'}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Paper>
    </Container>
  );
}
