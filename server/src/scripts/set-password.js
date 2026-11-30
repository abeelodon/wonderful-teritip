/**
 * Ganti password admin tanpa menghapus database.
 *
 * Usage:
 *   npm run set-password -- "PasswordBaruYangKuat!"
 */
const bcrypt = require('bcryptjs');
const db = require('../db');
const config = require('../config');

const password = process.argv[2];

if (!password || password.length < 12) {
  console.error('Usage: npm run set-password -- "password-minimal-12-karakter"');
  process.exit(1);
}

const admin = db.prepare('SELECT id, username FROM admins WHERE username = ?').get(config.adminUsername);

if (!admin) {
  console.error(`Admin "${config.adminUsername}" tidak ditemukan di database.`);
  process.exit(1);
}

db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(
  bcrypt.hashSync(password, 12),
  admin.id
);

console.log(`Password untuk admin "${admin.username}" berhasil diperbarui.`);
