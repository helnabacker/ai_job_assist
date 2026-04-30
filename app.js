const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const analyzeRoutes = require('./src/routes/analyze.routes');
const trackerRoutes = require('./src/routes/tracker.routes');
const authRoutes = require('./src/routes/auth.routes');
const authMiddleware = require('./src/middleware/auth.middleware');
const db = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploads statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/analyze', authMiddleware, analyzeRoutes);
app.use('/api/tracker', authMiddleware, trackerRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Smart Job Application Assistant API is running',
    version: '1.0.0',
    aiEnabled: !!process.env.OPENAI_API_KEY
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Start server after DB is ready
db.init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 Smart Job Assistant API running at http://localhost:${PORT}`);
      console.log(`🔑 AI Mode: ${process.env.OPENAI_API_KEY ? '✅ OpenAI enabled' : '⚠️  Demo mode (no API key)'}`);
      console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🗄️  Tracker API: http://localhost:${PORT}/api/tracker\n`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to connect to database:', err.message);
    console.error('   Make sure PostgreSQL is running and DATABASE_URL is set in .env');
    process.exit(1);
  });

module.exports = app;
