import express from 'express';
import cors from 'cors';
import path from 'path';
import documentRoutes from './api/routes/documentRoutes.js';
import assetRoutes from './api/routes/assetRoutes.js';
import tagRoutes from './api/routes/tagRoutes.js';
import searchRoutes from './api/routes/searchRoutes.js';
import chatRoutes from './api/routes/chatRoutes.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend applications (main viewer + cms panel)
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Express request parser body limits
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Static asset serving for uploads
const storagePath = path.resolve('storage');
app.use('/uploads', express.static(storagePath));

// API Router bindings
app.use('/api/documents', documentRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/tags', tagRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/chat', chatRoutes);

// Simple healthcheck
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    system: 'WiseFinance API Engine',
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`🚀 WiseFinance Express Engine running on http://localhost:${PORT}`);
});
