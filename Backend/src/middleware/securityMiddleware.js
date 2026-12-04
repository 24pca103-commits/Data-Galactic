const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function createLimiter({ max, message, skip }) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    validate: { xForwardedForHeader: false },
    skip,
    message: {
      success: false,
      message
    }
  });
}

// 1. General API rate limiter
const generalApiLimiter = createLimiter({
  max: 300,
  skip: (req) =>
    req.path === '/api/health' ||
    req.path === '/health' ||
    req.path.startsWith('/api/admin/events') ||
    req.path.startsWith('/api/feedback/events'),
  message: 'Too many requests from this IP. Please slow down and try again shortly.'
});

// 2. Contact / Quote submission limiter (POST /api/contact)
const contactSubmitLimiter = createLimiter({
  max: 10,
  message: 'Too many quote requests from this IP. Please try again after 15 minutes.'
});

// 3. Client Email OTP dispatch limiter (prevents email bombing)
const otpSendLimiter = createLimiter({
  max: 5,
  message: 'Too many OTP requests from this IP. Please wait 15 minutes before requesting another code.'
});

// 4. Client Email OTP verification limiter (prevents OTP brute-force)
const otpVerifyLimiter = createLimiter({
  max: 10,
  message: 'Too many OTP verification attempts. Please wait 15 minutes and request a new code.'
});

// 5. Public feedback submission limiter (POST /api/feedback)
const feedbackSubmitLimiter = createLimiter({
  max: 10,
  message: 'Too many feedback submissions from this IP. Please try again after 15 minutes.'
});

// 6. Admin login & 2FA OTP brute-force protection limiter
const adminAuthLimiter = createLimiter({
  max: 10,
  message: 'Too many authentication attempts. Please wait 15 minutes before trying again.'
});

// 7. Authenticated admin dashboard API limiter
const adminProtectedLimiter = createLimiter({
  max: 300,
  skip: (req) => req.path.startsWith('/events'),
  message: 'Admin API rate limit exceeded. Please slow down.'
});

// Helmet HTTP security headers
const createHelmetMiddleware = () =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"]
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  });

// CORS policy (strict in production, flexible for local dev & verified Vercel/Render origins)
function createCorsOptions() {
  const allowedOrigins = new Set(
    [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
      'http://localhost:3000',
      'https://datagalactic.in',
      'https://www.datagalactic.in',
      'https://admin.datagalactic.in',
      'https://data-galactic-user.vercel.app',
      'https://data-galactic.vercel.app',
      process.env.CLIENT_URL,
      process.env.ADMIN_URL
    ].filter(Boolean)
  );

  const isProd = process.env.NODE_ENV === 'production';

  return {
    origin: (origin, callback) => {
      // Allow server-to-server, curl, mobile apps, or same-origin requests without Origin header
      if (!origin) return callback(null, true);

      if (allowedOrigins.has(origin)) return callback(null, true);

      try {
        const parsed = new URL(origin);
        const host = parsed.hostname.toLowerCase();

        if (
          host === 'datagalactic.in' ||
          host.endsWith('.datagalactic.in') ||
          host.endsWith('.vercel.app') ||
          host.endsWith('.onrender.com')
        ) {
          return callback(null, true);
        }

        if (!isProd && (host === 'localhost' || host === '127.0.0.1')) {
          return callback(null, true);
        }
      } catch {
        return callback(new Error('Invalid CORS origin'));
      }

      return callback(new Error('Origin not allowed by CORS policy'));
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    credentials: true,
    optionsSuccessStatus: 204
  };
}

// Strip dangerous prototype-pollution keys & null bytes, and collapse duplicate scalar query params (HPP)
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/\0/g, '');
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === 'object') {
    const cleaned = {};
    for (const key of Object.keys(val)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      cleaned[key] = cleanValue(val[key]);
    }
    return cleaned;
  }
  return val;
}

const sanitizeRequestMiddleware = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    for (const key of Object.keys(req.query)) {
      if (DANGEROUS_KEYS.has(key)) {
        delete req.query[key];
        continue;
      }
      const val = req.query[key];
      if (Array.isArray(val)) {
        // Mitigate HTTP Parameter Pollution by taking the last scalar value
        req.query[key] = cleanValue(val[val.length - 1]);
      } else if (typeof val === 'string') {
        req.query[key] = val.replace(/\0/g, '');
      }
    }
  }
  next();
};

module.exports = {
  generalApiLimiter,
  contactSubmitLimiter,
  otpSendLimiter,
  otpVerifyLimiter,
  feedbackSubmitLimiter,
  adminAuthLimiter,
  adminProtectedLimiter,
  createHelmetMiddleware,
  createCorsOptions,
  sanitizeRequestMiddleware
};
