const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const serverRoot = path.join(__dirname, '..');
const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET || '';

const KNOWN_WEAK_SECRETS = new Set([
  'wonderful-teritip-development-secret-change-me',
  'ganti-dengan-string-acak-panjang-minimal-32-karakter',
]);

if (sessionSecret.length < 32 || KNOWN_WEAK_SECRETS.has(sessionSecret)) {
  throw new Error(
    'SESSION_SECRET wajib diisi minimal 32 karakter dan tidak boleh memakai nilai contoh di .env.example.'
  );
}

const trustProxyRaw = process.env.TRUST_PROXY;
let trustProxy = false;
if (trustProxyRaw && trustProxyRaw !== 'false') {
  const numeric = Number(trustProxyRaw);
  trustProxy = Number.isFinite(numeric) ? numeric : trustProxyRaw;
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '127.0.0.1',
  trustProxy,
  sessionSecret,
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  dbPath: path.resolve(serverRoot, process.env.DB_PATH || './data/teritip.db'),
  serverRoot,
  repoRoot: path.join(serverRoot, '..'),
  isProduction,
};
