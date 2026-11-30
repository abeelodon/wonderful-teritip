const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const serverRoot = path.join(__dirname, '..');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  sessionSecret:
    process.env.SESSION_SECRET || 'wonderful-teritip-development-secret-change-me',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  dbPath: path.resolve(serverRoot, process.env.DB_PATH || './data/teritip.db'),
  serverRoot,
  repoRoot: path.join(serverRoot, '..'),
  isProduction: process.env.NODE_ENV === 'production',
};
