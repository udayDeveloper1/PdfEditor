import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  AppBar, Toolbar, Typography, Button, Menu, MenuItem, IconButton, Box, Avatar, Divider
} from '@mui/material';
import {
  Menu as MenuIcon, AccountCircle, Logout, Login, PersonAdd
} from '@mui/icons-material';

export default function Navigation() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [operationsAnchor, setOperationsAnchor] = useState(null);
  const [userAnchor, setUserAnchor] = useState(null);

  const operations = [
    { label: 'Merge PDFs', path: '/merge' },
    { label: 'Split PDF', path: '/split' },
    { label: 'Rotate PDF', path: '/rotate' },
    { label: 'Reorder Pages', path: '/reorder' },
    { divider: true },
    { label: 'Add Watermark', path: '/watermark' },
    { label: 'Encrypt PDF', path: '/encrypt' },
    { label: 'Decrypt PDF', path: '/decrypt' },
    { label: 'Compress PDF', path: '/compress' },
    { divider: true },
    { label: 'PDF to Images', path: '/pdf-to-images' },
    { label: 'Images to PDF', path: '/images-to-pdf' },
    { label: 'OCR Extract Text', path: '/ocr' }
  ];

  const handleOperationClick = (path) => {
    navigate(path);
    setOperationsAnchor(null);
  };

  const handleLogout = () => {
    logout();
    setUserAnchor(null);
    navigate('/');
  };

  return (
    <AppBar position="static" elevation={0} sx={{ bgcolor: '#1a1a1a' }}>
      <Toolbar>
        <Typography
          variant="h6"
          component="div"
          sx={{ flexGrow: 0, mr: 4, cursor: 'pointer', fontWeight: 600 }}
          onClick={() => navigate('/')}
        >
          PDF Editor
        </Typography>

        <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' } }}>
          <Button
            color="inherit"
            onClick={() => navigate('/documents')}
            sx={{ mx: 1 }}
          >
            My Documents
          </Button>

          <Button
            color="inherit"
            onClick={(e) => setOperationsAnchor(e.currentTarget)}
            sx={{ mx: 1 }}
          >
            Operations
          </Button>
          <Menu
            anchorEl={operationsAnchor}
            open={Boolean(operationsAnchor)}
            onClose={() => setOperationsAnchor(null)}
          >
            {operations.map((op, index) => 
              op.divider ? (
                <Divider key={`divider-${index}`} />
              ) : (
                <MenuItem key={op.path} onClick={() => handleOperationClick(op.path)}>
                  {op.label}
                </MenuItem>
              )
            )}
          </Menu>
        </Box>

        {user ? (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              color="inherit"
              onClick={(e) => setUserAnchor(e.currentTarget)}
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                {user.username.charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={userAnchor}
              open={Boolean(userAnchor)}
              onClose={() => setUserAnchor(null)}
            >
              <MenuItem disabled>
                <Typography variant="body2" color="text.secondary">
                  {user.email}
                </Typography>
              </MenuItem>
              <Divider />
              <MenuItem onClick={handleLogout}>
                <Logout fontSize="small" sx={{ mr: 1 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
        ) : (
          <Box>
            <Button
              color="inherit"
              startIcon={<Login />}
              onClick={() => navigate('/login')}
              sx={{ mr: 1 }}
            >
              Login
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<PersonAdd />}
              onClick={() => navigate('/register')}
            >
              Register
            </Button>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}
