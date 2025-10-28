import axios from 'axios';

// API URL - automatically uses backend service in Docker
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const uploadPDF = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await axios.post(`${API_BASE_URL}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
};

export const getDocuments = async () => {
  const response = await api.get('/documents');
  return response.data;
};

export const getDocument = async (documentId) => {
  const response = await api.get(`/documents/${documentId}`);
  return response.data;
};

export const downloadDocument = async (documentId) => {
  const response = await api.get(`/documents/${documentId}/download`, {
    responseType: 'blob',
  });
  return response.data;
};

export const mergePDFs = async (documentIds) => {
  const response = await api.post('/merge', { document_ids: documentIds });
  return response.data;
};

export const splitPDF = async (documentId, pages) => {
  const response = await api.post('/split', {
    document_id: documentId,
    pages: pages,
  });
  return response.data;
};

export const rotatePDF = async (documentId, rotation, pages = 'all') => {
  const response = await api.post('/rotate', {
    document_id: documentId,
    rotation: rotation,
    pages: pages,
  });
  return response.data;
};

export const getOperations = async () => {
  const response = await api.get('/operations');
  return response.data;
};

export const getOperation = async (operationId) => {
  const response = await api.get(`/operations/${operationId}`);
  return response.data;
};

export const checkHealth = async () => {
  const response = await axios.get(`${API_BASE_URL.replace('/api', '')}/health`);
  return response.data;
};

export default api;
