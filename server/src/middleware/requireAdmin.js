const db = require('../db');
const { ApiError } = require('../utils');

function requireAdmin(req, res, next) {
  const adminId = req.session && req.session.adminId;
  if (!adminId) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Silakan login sebagai admin terlebih dahulu'));
  }

  const admin = db
    .prepare('SELECT id, username, created_at FROM admins WHERE id = ?')
    .get(adminId);

  if (!admin) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Sesi admin tidak valid'));
  }

  req.admin = admin;
  return next();
}

module.exports = requireAdmin;
