const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const config = require('./config');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const errorHandler = require('./middleware/errorHandler');
const { ApiError } = require('./utils');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy);

const cspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.tailwindcss.com'],
  scriptSrcAttr: ["'unsafe-inline'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  styleSrcAttr: ["'unsafe-inline'"],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
  mediaSrc: ["'self'", 'https:', 'blob:'],
  frameSrc: [
    "'self'",
    'https://www.youtube.com',
    'https://www.youtube-nocookie.com',
    'https://www.google.com',
    'https://maps.google.com',
  ],
  connectSrc: ["'self'"],
  objectSrc: ["'none'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
};
if (!config.isProduction) cspDirectives.upgradeInsecureRequests = null;

app.use(
  helmet({
    contentSecurityPolicy: { directives: cspDirectives },
    crossOriginEmbedderPolicy: false,
    frameguard: { action: 'deny' },
  })
);
app.use(express.json({ limit: '32kb' }));

app.use(
  session({
    name: 'teritip.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'strict',
      secure: config.isProduction,
      maxAge: 8 * 60 * 60 * 1000,
    },
  })
);

// Respons API berisi data pribadi; jangan biarkan browser/proxy menyimpannya.
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'wonderful-teritip-api' });
});

app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

app.use('/api', (req, res, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Endpoint API tidak ditemukan'));
});

/**
 * Hanya izinkan berkas publik yang memang dipakai website.
 *
 * Pemeriksaan dilakukan pada path yang sudah di-decode berulang kali, karena
 * express.static/send melakukan decode sendiri. Tanpa ini, varian seperti
 * `/%73erver/data/teritip.db` dapat melewati blokir prefix dan mengunduh
 * database/source.
 */
const PUBLIC_DIRS = ['/admin', '/css', '/js', '/assets'];

function decodeStaticPath(rawPath) {
  let current = String(rawPath || '/');
  for (let i = 0; i < 3; i += 1) {
    let next;
    try {
      next = decodeURIComponent(current);
    } catch (err) {
      return null;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
}

function isAllowedStaticPath(decodedPath) {
  const normalized = path.posix.normalize(decodedPath.replace(/\\/g, '/'));
  const lower = normalized.toLowerCase();
  if (lower === '/' || lower === '/index.html') return true;
  return PUBLIC_DIRS.some((dir) => lower === dir || lower.startsWith(`${dir}/`));
}

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const decoded = decodeStaticPath(req.path || '/');
  if (decoded === null || !isAllowedStaticPath(decoded)) {
    return res.status(404).type('text/plain').send('Not found');
  }
  return next();
});

// Defense in depth: jangan pernah menyajikan source server, database, atau .env.
app.use('/server', (req, res) => {
  res.status(404).type('text/plain').send('Not found');
});

app.use(
  express.static(config.repoRoot, {
    dotfiles: 'deny',
    index: 'index.html',
    maxAge: 0,
    etag: true,
  })
);

app.use(errorHandler);

module.exports = app;
