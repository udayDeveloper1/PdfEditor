# PDF Editor

A full-stack PDF editor application with React Native frontend and Flask backend.

## Features

- **Upload PDF** - Upload and store PDF files
- **View PDFs** - Browse and view your PDF documents
- **Merge PDFs** - Combine multiple PDF files into one
- **Split PDF** - Extract specific pages from a PDF
- **Rotate Pages** - Rotate pages in your PDF documents

## Tech Stack

### Backend
- **Flask** - Python web framework
- **PostgreSQL** - Database for storing document metadata
- **Redis** - Caching and session management
- **PyPDF2** - PDF manipulation library

### Frontend
- **React Native** - Cross-platform mobile framework
- **Expo** - Development platform
- **React Native Paper** - Material Design components
- **React Navigation** - Navigation library

### Infrastructure
- **Docker** - Containerization
- **Docker Compose** - Multi-container orchestration

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for frontend development)
- Python 3.11+ (for local backend development)

## Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd pdf_editor_project
```

### 2. Start the backend services with Docker

```bash
docker-compose up -d
```

This will start:
- PostgreSQL database on port 5432
- Redis on port 6379
- Flask backend on port 5000

### 3. Verify backend is running

```bash
curl http://localhost:5000/health
```

You should see:
```json
{
  "status": "healthy",
  "database": "connected",
  "redis": "connected"
}
```

### 4. Set up the frontend

```bash
cd frontend
npm install
```

### 5. Update API URL

Edit `frontend/src/services/api.js` and update the `API_BASE_URL`:

```javascript
// For local development
const API_BASE_URL = 'http://localhost:5000/api';

// For Android emulator
// const API_BASE_URL = 'http://10.0.2.2:5000/api';

// For iOS simulator
// const API_BASE_URL = 'http://localhost:5000/api';

// For physical device (replace with your computer's IP)
// const API_BASE_URL = 'http://192.168.1.XXX:5000/api';
```

### 6. Start the frontend

```bash
npm start
```

Then:
- Press `w` for web
- Press `a` for Android
- Press `i` for iOS
- Scan QR code with Expo Go app on your phone

## API Endpoints

### Health Check
- `GET /health` - Check backend health status

### Documents
- `POST /api/upload` - Upload a PDF file
- `GET /api/documents` - List all documents
- `GET /api/documents/<id>` - Get document details
- `GET /api/documents/<id>/download` - Download a document

### Operations
- `POST /api/merge` - Merge multiple PDFs
- `POST /api/split` - Split a PDF by pages
- `POST /api/rotate` - Rotate PDF pages
- `GET /api/operations` - List all operations
- `GET /api/operations/<id>` - Get operation status

## Redis Usage

Redis is used for:

1. **Caching** - Document metadata caching (1 hour TTL)
2. **Session Management** - User session storage (future feature)
3. **Rate Limiting** - API rate limiting (future feature)
4. **Job Queue** - Background job processing (future feature)

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f backend

# Rebuild backend
docker-compose up -d --build backend

# Access database
docker exec -it pdf_editor_db psql -U postgres -d pdfeditor

# Access Redis CLI
docker exec -it pdf_editor_redis redis-cli
```

## Development

### Backend Development

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### Frontend Development

```bash
cd frontend
npm start
```

## Project Structure

```
pdf_editor_project/
├── backend/
│   ├── app.py              # Flask application
│   ├── requirements.txt    # Python dependencies
│   ├── Dockerfile          # Backend Docker image
│   └── .env.example        # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── screens/        # React Native screens
│   │   └── services/       # API service layer
│   ├── App.js              # Main app component
│   ├── package.json        # Node dependencies
│   └── app.json            # Expo configuration
├── docker-compose.yml      # Docker orchestration
└── README.md               # This file
```

## Troubleshooting

### Backend not connecting to database
- Ensure PostgreSQL container is healthy: `docker-compose ps`
- Check logs: `docker-compose logs db`

### Frontend can't reach backend
- Verify backend is running: `curl http://localhost:5000/health`
- Update API_BASE_URL in `frontend/src/services/api.js`
- For Android emulator, use `10.0.2.2` instead of `localhost`
- For physical device, use your computer's local IP address

### Redis connection issues
- Check Redis is running: `docker-compose ps redis`
- Test connection: `docker exec -it pdf_editor_redis redis-cli ping`

## Future Enhancements

- [ ] Add watermark functionality
- [ ] User authentication and authorization
- [ ] PDF compression
- [ ] OCR text extraction
- [ ] PDF annotation tools
- [ ] Cloud storage integration
- [ ] Batch processing
- [ ] PDF preview thumbnails

## License

MIT
