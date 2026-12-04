const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { connectDB } = require('../src/config/db');
const {
  generalApiLimiter,
  createHelmetMiddleware,
  createCorsOptions,
  sanitizeRequestMiddleware
} = require('../src/middleware/securityMiddleware');
const enquiryRoutes = require('../src/routes/enquiryRoutes');
const adminRoutes = require('../src/routes/adminRoutes');
const feedbackRoutes = require('../src/routes/feedbackRoutes');

const app = express();

app.disable('x-powered-by');

// Enable trust proxy for Vercel Serverless & reverse proxies
app.set('trust proxy', 1);

// Initialize DB connection (Prisma MySQL or fallback memory store)
connectDB();

// Security HTTP headers
app.use(createHelmetMiddleware());

// Strict CORS policy
app.use(cors(createCorsOptions()));

// Body parsing with strict size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Sanitize prototype-pollution & duplicate query params
app.use(sanitizeRequestMiddleware);

// General rate limiter
app.use('/api/', generalApiLimiter);

// Health / root check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    gateway: 'DataGalactic Vercel Serverless Gateway',
    timestamp: new Date().toISOString()
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    gateway: 'DataGalactic Vercel Serverless Gateway',
    timestamp: new Date().toISOString()
  });
});

// Support both /api/path and /path
app.use('/api/contact', enquiryRoutes);
app.use('/contact', enquiryRoutes);

app.use('/api/feedback', feedbackRoutes);
app.use('/feedback', feedbackRoutes);

app.use('/api/admin', adminRoutes);
app.use('/admin', adminRoutes);

// Base route
app.get('/api', (req, res) => {
  res.json({
    company: 'DataGalactic',
    tagline: 'Precision Beyond Limits',
    status: 'Operational Serverless API'
  });
});

app.get('/', (req, res) => {
  res.json({
    company: 'DataGalactic',
    tagline: 'Precision Beyond Limits',
    status: 'Operational Serverless API'
  });
});

// Safe global error handler
app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({
      success: false,
      message: 'Cross-origin request blocked by security policy.'
    });
  }
  console.error('[Serverless API Error]:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.'
  });
});

module.exports = app;
