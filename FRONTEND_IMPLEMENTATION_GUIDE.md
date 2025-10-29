# Frontend Implementation Guide

## Current Status
The frontend currently has only **5 basic features**:
- Upload PDF
- View Documents
- Merge PDFs
- Split PDF
- Rotate PDF

## Missing Features (21 features)
The backend has **26 features** implemented, but the frontend is missing:

### Authentication (3 features)
- ❌ User Registration
- ❌ User Login
- ❌ JWT Token Management

### Advanced PDF Operations (8 features)
- ❌ Add Watermark
- ❌ Encrypt PDF
- ❌ Decrypt PDF
- ❌ Compress PDF
- ❌ PDF to Images
- ❌ Images to PDF
- ❌ OCR Text Extraction
- ❌ Page Reordering

### Document Management Enhancements (5 features)
- ❌ Search Documents
- ❌ Filter Documents
- ❌ Sort Documents
- ❌ Rename Documents
- ❌ Document Statistics
- ❌ Thumbnail Preview

### Operations Tracking (2 features)
- ❌ View Operations History
- ❌ Track Operation Status

---

## Implementation Plan

### Phase 1: Authentication System

#### 1.1 Create Authentication Context
**File**: `frontend/src/context/AuthContext.jsx`

```jsx
import { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchCurrentUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/auth/me');
      setUser(response.data.user);
    } catch (error) {
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    const response = await axios.post('http://localhost:5000/api/auth/login', {
      username,
      password
    });
    const { access_token, user } = response.data;
    setToken(access_token);
    setUser(user);
    localStorage.setItem('token', access_token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
  };

  const register = async (username, email, password) => {
    const response = await axios.post('http://localhost:5000/api/auth/register', {
      username,
      email,
      password
    });
    const { access_token, user } = response.data;
    setToken(access_token);
    setUser(user);
    localStorage.setItem('token', access_token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
```

#### 1.2 Create Login Page
**File**: `frontend/src/pages/LoginPage.jsx`

```jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Container, Paper, TextField, Button, Typography, Box, Alert
} from '@mui/material';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(formData.username, formData.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 8 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom align="center">
          Login
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Username"
            margin="normal"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            required
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            margin="normal"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            required
          />
          <Button
            fullWidth
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ mt: 3 }}
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Typography variant="body2">
            Don't have an account?{' '}
            <Link to="/register" style={{ textDecoration: 'none' }}>
              Register here
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
```

#### 1.3 Create Register Page
**File**: `frontend/src/pages/RegisterPage.jsx`

Similar to LoginPage but with email field and register function.

---

### Phase 2: Advanced Operations Pages

#### 2.1 Watermark Page
**File**: `frontend/src/pages/WatermarkPage.jsx`

```jsx
import { useState, useEffect } from 'react';
import { Container, Paper, TextField, Button, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import axios from 'axios';

export default function WatermarkPage() {
  const [documents, setDocuments] = useState([]);
  const [formData, setFormData] = useState({
    document_id: '',
    text: 'CONFIDENTIAL',
    opacity: 0.3,
    position: 'diagonal'
  });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    const response = await axios.get('http://localhost:5000/api/documents');
    setDocuments(response.data.documents);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/watermark', formData);
      alert('Watermark added successfully!');
    } catch (error) {
      alert('Failed to add watermark');
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>Add Watermark</Typography>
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
                  {doc.original_filename}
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
          />

          <TextField
            fullWidth
            label="Opacity (0.0 - 1.0)"
            type="number"
            inputProps={{ min: 0, max: 1, step: 0.1 }}
            margin="normal"
            value={formData.opacity}
            onChange={(e) => setFormData({ ...formData, opacity: parseFloat(e.target.value) })}
            required
          />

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

          <Button type="submit" variant="contained" fullWidth size="large" sx={{ mt: 3 }}>
            Add Watermark
          </Button>
        </form>
      </Paper>
    </Container>
  );
}
```

#### 2.2 Encrypt Page
**File**: `frontend/src/pages/EncryptPage.jsx`

#### 2.3 Compress Page
**File**: `frontend/src/pages/CompressPage.jsx`

#### 2.4 OCR Page
**File**: `frontend/src/pages/OCRPage.jsx`

#### 2.5 PDF to Images Page
**File**: `frontend/src/pages/PdfToImagesPage.jsx`

#### 2.6 Images to PDF Page
**File**: `frontend/src/pages/ImagesToPdfPage.jsx`

---

### Phase 3: Enhanced Documents Page

#### 3.1 Update DocumentsPage.jsx

Add features:
- Search bar
- Filter dropdown
- Sort options
- Action buttons for each document (Download, Rename, Delete, Watermark, Encrypt, etc.)
- Thumbnail previews
- Document statistics

```jsx
// Add to DocumentsPage.jsx
const [searchTerm, setSearchTerm] = useState('');
const [sortBy, setSortBy] = useState('created_at');
const [sortOrder, setSortOrder] = useState('desc');

const fetchDocuments = async () => {
  const params = new URLSearchParams({
    search: searchTerm,
    sort_by: sortBy,
    sort_order: sortOrder
  });
  const response = await axios.get(`http://localhost:5000/api/documents?${params}`);
  setDocuments(response.data.documents);
};
```

---

### Phase 4: Update Navigation

#### 4.1 Create Navigation Component
**File**: `frontend/src/components/Navigation.jsx`

```jsx
import { AppBar, Toolbar, Typography, Button, Menu, MenuItem } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navigation() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState(null);

  const operations = [
    { label: 'Merge', path: '/merge' },
    { label: 'Split', path: '/split' },
    { label: 'Rotate', path: '/rotate' },
    { label: 'Watermark', path: '/watermark' },
    { label: 'Encrypt', path: '/encrypt' },
    { label: 'Compress', path: '/compress' },
    { label: 'OCR', path: '/ocr' },
    { label: 'PDF to Images', path: '/pdf-to-images' },
    { label: 'Images to PDF', path: '/images-to-pdf' }
  ];

  return (
    <AppBar position="static">
      <Toolbar>
        <Typography variant="h6" sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => navigate('/')}>
          PDF Editor
        </Typography>

        <Button color="inherit" onClick={() => navigate('/documents')}>
          My Documents
        </Button>

        <Button color="inherit" onClick={(e) => setAnchorEl(e.currentTarget)}>
          Operations
        </Button>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          {operations.map(op => (
            <MenuItem key={op.path} onClick={() => { navigate(op.path); setAnchorEl(null); }}>
              {op.label}
            </MenuItem>
          ))}
        </Menu>

        {user ? (
          <>
            <Typography variant="body2" sx={{ mr: 2 }}>
              {user.username}
            </Typography>
            <Button color="inherit" onClick={logout}>
              Logout
            </Button>
          </>
        ) : (
          <>
            <Button color="inherit" onClick={() => navigate('/login')}>
              Login
            </Button>
            <Button color="inherit" onClick={() => navigate('/register')}>
              Register
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
```

#### 4.2 Update App.jsx

```jsx
import { AuthProvider } from './context/AuthContext';
import Navigation from './components/Navigation';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import WatermarkPage from './pages/WatermarkPage';
import EncryptPage from './pages/EncryptPage';
import CompressPage from './pages/CompressPage';
import OCRPage from './pages/OCRPage';
// ... import other pages

function App() {
  return (
    <AuthProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <Router>
          <Navigation />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/merge" element={<MergePage />} />
            <Route path="/split" element={<SplitPage />} />
            <Route path="/rotate" element={<RotatePage />} />
            <Route path="/watermark" element={<WatermarkPage />} />
            <Route path="/encrypt" element={<EncryptPage />} />
            <Route path="/compress" element={<CompressPage />} />
            <Route path="/ocr" element={<OCRPage />} />
            <Route path="/pdf-to-images" element={<PdfToImagesPage />} />
            <Route path="/images-to-pdf" element={<ImagesToPdfPage />} />
          </Routes>
        </Router>
      </ThemeProvider>
    </AuthProvider>
  );
}
```

---

## Quick Implementation Option

If you want to implement all features quickly, I can:

1. **Generate all missing pages** (13 new page files)
2. **Create authentication context** (1 file)
3. **Update existing pages** (DocumentsPage, HomePage)
4. **Add navigation component** (1 file)
5. **Update App.jsx** with new routes

This would add approximately **15-20 new files** to complete the frontend.

---

## Alternative: Minimal Implementation

If you want to start small, implement in this order:

### Priority 1 (Most Important)
1. Authentication (Login/Register) - 3 files
2. Enhanced DocumentsPage with search/filter - 1 file update
3. Watermark page - 1 new file

### Priority 2 (Useful Features)
4. Encrypt/Decrypt pages - 2 new files
5. Compress page - 1 new file
6. OCR page - 1 new file

### Priority 3 (Nice to Have)
7. PDF to Images - 1 new file
8. Images to PDF - 1 new file
9. Operations history - 1 new file

---

## Estimated Implementation Time

- **Full Implementation**: 15-20 files, ~2000-3000 lines of code
- **Minimal Implementation**: 5-7 files, ~800-1000 lines of code

Would you like me to:
1. **Generate all files** for complete implementation?
2. **Start with Priority 1** features only?
3. **Create a specific feature** you need most?

Let me know and I'll implement it!
