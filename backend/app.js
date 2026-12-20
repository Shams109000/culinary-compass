const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const pantryRoutes = require('./routes/pantryRoutes');
const shoppingListRoutes = require('./routes/shoppingListRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();
app.set('trust proxy', 1);

const DEV_ALLOWED_ORIGINS = [
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
];

const isLocalDevOrigin = (origin) => {
  try {
    const { hostname } = new URL(origin);
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
  } catch {
    return false;
  }
};

const parseConfiguredOrigins = (value) =>
  String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => Boolean(origin) && origin !== '*');

const getVercelOrigins = () =>
  [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
  ]
    .map((host) => String(host || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, ''))
    .filter(Boolean)
    .map((host) => `https://${host}`);

const getAllowedOrigins = () => {
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    const prodOrigins = [
      ...parseConfiguredOrigins(process.env.FRONTEND_URL),
      ...getVercelOrigins(),
    ].filter((origin) => !isLocalDevOrigin(origin));

    return new Set(prodOrigins);
  }

  return new Set([
    ...DEV_ALLOWED_ORIGINS,
    ...parseConfiguredOrigins(process.env.CLIENT_URL),
  ]);
};

const getSelfOrigin = (req) => {
  const forwardedHost = String(req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || String(req.get('host') || '').trim();
  if (!host) return null;
  const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const proto = forwardedProto || req.protocol || 'http';
  return `${proto}://${host}`;
};

const corsMiddleware = (req, res, next) => {
  const selfOrigin = getSelfOrigin(req);
  const allowedOrigins = getAllowedOrigins();

  return cors({
    origin: function (origin, callback) {
      // Allow requests with no Origin header (e.g. Postman, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      // Allow same-origin requests (e.g. Vite module scripts with `crossorigin` or same-domain SPA fetches)
      if (selfOrigin && origin === selfOrigin) {
        return callback(null, true);
      }

      if (allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      const corsError = new Error('Not allowed by CORS policy');
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  })(req, res, next);
};

// CORS configuration: strict separation between development and production origins
app.use(corsMiddleware);
app.options('*', corsMiddleware);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded recipe images (plus /tmp uploads when running on Vercel serverless)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
if (process.env.VERCEL) {
  app.use('/uploads', express.static(path.join(os.tmpdir(), 'culinary-compass-uploads')));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    system: 'Culinary Compass Backend API',
    timestamp: new Date().toISOString(),
  });
});

// Runtime configuration for backend-served frontend builds (single source of truth from backend NODE_ENV)
app.get('/api/runtime-config.js', (req, res) => {
  const config = {
    nodeEnv: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    apiBaseUrl: '/api',
  };
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).send(`window.__CULINARY_CONFIG__ = ${JSON.stringify(config)};`);
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/pantry', pantryRoutes);
app.use('/api/shopping-list', shoppingListRoutes);
app.use('/api/admin', adminRoutes);

// Serve React production build from Express for single-deployment hosting
const resolveFrontendDistDir = () => {
  const candidates = [
    path.join(__dirname, 'dist'),
    path.join(__dirname, '..', 'frontend', 'dist'),
  ];
  return candidates.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || null;
};

const frontendDistDir = resolveFrontendDistDir();
if (frontendDistDir) {
  app.use(express.static(frontendDistDir));

  // SPA fallback: return React index.html for client-side routes, never for /api or /uploads
  app.get('*', (req, res, next) => {
    if (
      req.path === '/api' ||
      req.path.startsWith('/api/') ||
      req.path === '/uploads' ||
      req.path.startsWith('/uploads/')
    ) {
      return next();
    }
    return res.sendFile(path.join(frontendDistDir, 'index.html'));
  });
}

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
