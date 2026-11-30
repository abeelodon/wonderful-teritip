const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const requireAdmin = require('../middleware/requireAdmin');
const { ApiError, todayISO, toAdminBookingResponse, toReviewResponse } = require('../utils');
const {
  loginSchema,
  bookingStatusSchema,
  reviewStatusSchema,
  bookingCodeSchema,
  reviewIdSchema,
  parse,
} = require('../validators');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    error: {
      code: 'RATE_LIMITED',
      message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.',
    },
  },
});

router.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();

  try {
    const originUrl = new URL(origin);
    if (originUrl.host !== req.get('host')) {
      return next(new ApiError(403, 'INVALID_ORIGIN', 'Origin request tidak diizinkan'));
    }
  } catch (err) {
    return next(new ApiError(403, 'INVALID_ORIGIN', 'Origin request tidak valid'));
  }
  return next();
});

router.post('/login', loginLimiter, (req, res, next) => {
  try {
    const data = parse(loginSchema, req.body);
    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(data.username);
    const valid = admin && bcrypt.compareSync(data.password, admin.password_hash);

    if (!valid) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Username atau password salah');
    }

    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.adminId = admin.id;
      return req.session.save((saveErr) => {
        if (saveErr) return next(saveErr);
        return res.json({ admin: { id: admin.id, username: admin.username } });
      });
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('teritip.sid', { path: '/' });
    return res.json({ ok: true });
  });
});

router.use(requireAdmin);

router.get('/me', (req, res) => {
  res.json({ admin: { id: req.admin.id, username: req.admin.username } });
});

router.get('/stats', (req, res, next) => {
  try {
    const totalBookings = db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
    const activeBookings = db
      .prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'Terkonfirmasi'")
      .get().n;
    const cancelledBookings = db
      .prepare("SELECT COUNT(*) AS n FROM bookings WHERE status = 'Dibatalkan'")
      .get().n;
    const upcomingBookings = db
      .prepare(
        "SELECT COUNT(*) AS n FROM bookings WHERE status = 'Terkonfirmasi' AND visit_date >= ?"
      )
      .get(todayISO()).n;
    const totalReviews = db.prepare('SELECT COUNT(*) AS n FROM reviews').get().n;
    const avgRating =
      db.prepare('SELECT ROUND(AVG(rating), 1) AS avg FROM reviews').get().avg || 0;
    const recent = db
      .prepare('SELECT * FROM bookings ORDER BY created_at DESC, id DESC LIMIT 5')
      .all()
      .map(toAdminBookingResponse);

    res.json({
      stats: {
        totalBookings,
        activeBookings,
        cancelledBookings,
        upcomingBookings,
        totalReviews,
        avgRating,
        recentBookings: recent,
      },
    });
  } catch (err) {
    next(err);
  }
});

function parseIntParam(value, fallback, min, max) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

router.get('/bookings', (req, res, next) => {
  try {
    const page = parseIntParam(req.query.page, 1, 1, 100000);
    const limit = parseIntParam(req.query.limit, 10, 1, 50);
    const offset = (page - 1) * limit;
    const status = String(req.query.status || 'all');
    const search = String(req.query.search || '').trim();

    const where = [];
    const params = [];

    if (status !== 'all') {
      if (!['Terkonfirmasi', 'Dibatalkan'].includes(status)) {
        throw new ApiError(400, 'INVALID_STATUS', 'Status booking tidak valid');
      }
      where.push('status = ?');
      params.push(status);
    }

    if (search) {
      where.push('(code LIKE ? OR visitor_name LIKE ? OR destination_name LIKE ?)');
      const q = `%${search}%`;
      params.push(q, q, q);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db
      .prepare(`SELECT COUNT(*) AS n FROM bookings ${whereSql}`)
      .get(...params).n;
    const rows = db
      .prepare(`SELECT * FROM bookings ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    res.json({
      items: rows.map(toAdminBookingResponse),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:code', (req, res, next) => {
  try {
    const data = parse(bookingStatusSchema, req.body);
    const code = parse(bookingCodeSchema, String(req.params.code || '').trim());
    const row = db.prepare('SELECT * FROM bookings WHERE code = ?').get(code);

    if (!row) throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking tidak ditemukan');

    const cancelledAt =
      data.status === 'Dibatalkan' ? row.cancelled_at || new Date().toISOString() : null;

    db.prepare(
      'UPDATE bookings SET status = ?, admin_note = ?, cancelled_at = ? WHERE id = ?'
    ).run(data.status, data.adminNote || '', cancelledAt, row.id);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(row.id);
    res.json({ booking: toAdminBookingResponse(updated) });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', (req, res, next) => {
  try {
    const page = parseIntParam(req.query.page, 1, 1, 100000);
    const limit = parseIntParam(req.query.limit, 10, 1, 50);
    const offset = (page - 1) * limit;
    const status = String(req.query.status || 'all');
    const destinationId = String(req.query.destinationId || '').trim();

    const where = [];
    const params = [];

    if (status !== 'all') {
      if (!['published', 'hidden'].includes(status)) {
        throw new ApiError(400, 'INVALID_STATUS', 'Status ulasan tidak valid');
      }
      where.push('status = ?');
      params.push(status);
    }

    if (destinationId) {
      where.push('destination_id = ?');
      params.push(destinationId);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db
      .prepare(`SELECT COUNT(*) AS n FROM reviews ${whereSql}`)
      .get(...params).n;
    const rows = db
      .prepare(`SELECT * FROM reviews ${whereSql} ORDER BY created_ts DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    res.json({
      items: rows.map(toReviewResponse),
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/reviews/:id', (req, res, next) => {
  try {
    const data = parse(reviewStatusSchema, req.body);
    const id = parse(reviewIdSchema, String(req.params.id || ''));
    const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
    if (!row) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Ulasan tidak ditemukan');

    db.prepare('UPDATE reviews SET status = ? WHERE id = ?').run(data.status, row.id);
    const updated = db.prepare('SELECT * FROM reviews WHERE id = ?').get(row.id);
    res.json({ review: toReviewResponse(updated) });
  } catch (err) {
    next(err);
  }
});

router.delete('/reviews/:id', (req, res, next) => {
  try {
    const id = parse(reviewIdSchema, String(req.params.id || ''));
    const row = db.prepare('SELECT id FROM reviews WHERE id = ?').get(id);
    if (!row) throw new ApiError(404, 'REVIEW_NOT_FOUND', 'Ulasan tidak ditemukan');

    db.prepare('DELETE FROM reviews WHERE id = ?').run(row.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
