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
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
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

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'wonderful-teritip-api' });
});

app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);

app.use('/api', (req, res, next) => {
  next(new ApiError(404, 'NOT_FOUND', 'Endpoint API tidak ditemukan'));
});

// Jangan pernah menyajikan source server, database, atau file environment.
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
