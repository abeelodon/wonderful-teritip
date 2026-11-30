const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const config = require('./config');

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    visitor_id TEXT NOT NULL,
    destination_id TEXT NOT NULL,
    destination_slug TEXT NOT NULL,
    destination_name TEXT NOT NULL,
    category TEXT NOT NULL,
    visit_date TEXT NOT NULL,
    session TEXT NOT NULL,
    adults INTEGER NOT NULL CHECK (adults >= 0),
    children INTEGER NOT NULL DEFAULT 0 CHECK (children >= 0),
    adult_rate INTEGER NOT NULL DEFAULT 0,
    child_rate INTEGER NOT NULL DEFAULT 0,
    addons_json TEXT NOT NULL DEFAULT '[]',
    addon_total INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    visitor_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    booking_mode TEXT,
    status TEXT NOT NULL DEFAULT 'Terkonfirmasi'
      CHECK (status IN ('Terkonfirmasi', 'Dibatalkan')),
    admin_note TEXT,
    created_at TEXT NOT NULL,
    cancelled_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_bookings_visitor ON bookings(visitor_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
  CREATE INDEX IF NOT EXISTS idx_bookings_visit_date ON bookings(visit_date);
  CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at);

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    visitor_id TEXT,
    destination_id TEXT NOT NULL,
    author TEXT NOT NULL,
    visit_type TEXT,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    cleanliness INTEGER NOT NULL CHECK (cleanliness BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    suggestion TEXT,
    status TEXT NOT NULL DEFAULT 'published'
      CHECK (status IN ('published', 'hidden')),
    created_ts INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_reviews_destination ON reviews(destination_id, status);
  CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews(created_ts);

  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

function seedAdmin() {
  const row = db.prepare('SELECT COUNT(*) AS total FROM admins').get();
  if (row.total > 0) return;

  const weakPasswords = new Set([
    'ganti-password-ini',
    'password',
    'password123',
    'admin',
    'admin123',
    '12345678',
    'qwerty123',
  ]);
  if (
    !config.adminPassword ||
    config.adminPassword.length < 12 ||
    weakPasswords.has(config.adminPassword.toLowerCase())
  ) {
    throw new Error(
      'ADMIN_PASSWORD wajib diisi minimal 12 karakter dan bukan password contoh. Perbarui server/.env.'
    );
  }

  const hash = bcrypt.hashSync(config.adminPassword, 12);
  db.prepare(
    'INSERT INTO admins (username, password_hash, created_at) VALUES (?, ?, ?)'
  ).run(config.adminUsername, hash, new Date().toISOString());

  console.log(
    `[db] Admin awal dibuat: ${config.adminUsername}. Ganti password dengan "npm run set-password -- <password-baru>".`
  );
}

seedAdmin();

module.exports = db;
