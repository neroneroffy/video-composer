import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './db/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Serve temp audio files (for Remotion rendering)
app.use('/temp', express.static(path.join(__dirname, '../temp')));

// Routes
import projectsRouter from './routes/projects.js';
import recordsRouter from './routes/records.js';
import uploadsRouter from './routes/uploads.js';
import tasksRouter from './routes/tasks.js';
import videosRouter from './routes/videos.js';

app.use('/api/projects', projectsRouter);
app.use('/api/records', recordsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/videos', videosRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    console.log('Database initialized');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
