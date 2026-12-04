const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config();
const dns = require('dns');
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}

const express = require('express');
const cors = require('cors');
const { connectDB, closeDB, getStatus } = require('./config/db');
const {
  generalApiLimiter,
  createHelmetMiddleware,
  createCorsOptions,
  sanitizeRequestMiddleware
} = require('./middleware/securityMiddleware');
const enquiryRoutes = require('./routes/enquiryRoutes');
const adminRoutes = require('./routes/adminRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

app.disable('x-powered-by');

// Enable trust proxy for reverse proxies (Render, Vercel, Cloudflare)
app.set('trust proxy', 1);

// Initialize DB connection
connectDB();

// Security HTTP headers (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy)
app.use(createHelmetMiddleware());

// Strict CORS configuration
app.use(cors(createCorsOptions()));

// Express 5 compatible global OPTIONS preflight handler
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Body parsing with strict payload size caps
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Prototype-pollution & HTTP Parameter Pollution (HPP) sanitization
app.use(sanitizeRequestMiddleware);

// Global API rate limiter
app.use('/api/', generalApiLimiter);

// Base / Root route
app.get('/', (req, res) => {
  res.json({
    company: 'DataGalactic',
    tagline: 'Precision Beyond Limits',
    businessType: 'Enterprise Data & Business Support Services',
    location: 'Tamil Nadu, India',
    email: 'hello@datagalactic.in',
    phone: '+91 9363164608',
    status: 'Operational API Gateway',
    health: '/api/health'
  });
});

// Production Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    environment: process.env.NODE_ENV || 'development',
    database: getStatus() ? 'MySQL Connected (Prisma ORM)' : 'In-Memory Fallback',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// API Routes (each route module applies its own specialized rate limits)
app.use('/api/contact', enquiryRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);

// 404 Fallback
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found.'
  });
});

// Global Error Handler (handles CORS / malformed JSON / unexpected errors safely)
app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('CORS')) {
    return res.status(403).json({
      success: false,
      message: 'Cross-origin request blocked by security policy.'
    });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request payload.'
    });
  }
  console.error('[Unhandled Server Error]:', err);
  res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.'
  });
});

// Start Server (only when run directly or locally, not as Vercel serverless function)
let server;
if (!process.env.VERCEL) {
  server = app.listen(PORT, HOST, () => {
    console.log(`[DataGalactic Server] Running on http://${HOST}:${PORT}`);
    console.log(`[DataGalactic Server] Health Check: http://${HOST}:${PORT}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`[DataGalactic Server] ${signal} received. Shutting down gracefully...`);
    if (server) {
      server.close(async () => {
        await closeDB();
        process.exit(0);
      });
    } else {
      await closeDB();
      process.exit(0);
    }
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = app;
module.exports.app = app;
module.exports.server = server;
