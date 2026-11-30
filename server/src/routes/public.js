const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const db = require('../db');
const { getDestination } = require('../catalog');
const { ApiError, todayISO, isWeekendISO, toBookingResponse, toReviewResponse } = require('../utils');
const {
  bookingSchema,
  reviewSchema,
  visitorIdSchema,
  parse,
} = require('../validators');

const router = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Terlalu banyak reservasi. Coba lagi nanti.' } },
});

const reviewLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'RATE_LIMITED', message: 'Terlalu banyak ulasan. Coba lagi nanti.' } },
});

function requireVisitor(req, res, next) {
  const raw = req.get('x-visitor-id');
  if (!raw) {
    return next(new ApiError(400, 'VISITOR_REQUIRED', 'Header X-Visitor-Id wajib diisi'));
  }
  try {
    parse(visitorIdSchema, raw);
  } catch (err) {
    return next(err);
  }
  req.visitorId = raw.toLowerCase();
  return next();
}

function maxBookingDateISO() {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

router.post('/bookings', bookingLimiter, requireVisitor, (req, res, next) => {
  try {
    const data = parse(bookingSchema, req.body);
    const dest = getDestination(data.destinationId);
    if (!dest) {
      throw new ApiError(400, 'UNKNOWN_DESTINATION', 'Destinasi tidak ditemukan');
    }

    if (data.date < todayISO()) {
      throw new ApiError(400, 'PAST_DATE', 'Tanggal kunjungan tidak boleh di masa lalu');
    }
    if (data.date > maxBookingDateISO()) {
      throw new ApiError(400, 'DATE_TOO_FAR', 'Tanggal kunjungan maksimal satu tahun ke depan');
    }

    const addonIds = [...new Set(data.addonIds)];
    const selectedAddons = [];
    for (const addonId of addonIds) {
      const addon = (dest.addons || []).find((item) => item.id === addonId);
      if (!addon) {
        throw new ApiError(400, 'UNKNOWN_ADDON', `Addon tidak tersedia untuk destinasi ini: ${addonId}`);
      }
      selectedAddons.push(addon);
    }

    const weekend = isWeekendISO(data.date);
    const adultRate = weekend ? dest.priceWeekend : dest.priceWeekday;
    const childRate = dest.priceChild;
    const addonTotal = selectedAddons.reduce((sum, item) => sum + item.price, 0);
    const total = data.adults * adultRate + data.children * childRate + addonTotal;
    const addons = selectedAddons.map(
      (item) => `${item.label} (+Rp ${item.price.toLocaleString('id-ID')})`
    );

    const insert = db.prepare(`
      INSERT INTO bookings (
        code, visitor_id, destination_id, destination_slug, destination_name, category,
        visit_date, session, adults, children, adult_rate, child_rate,
        addons_json, addon_total, total, visitor_name, phone, email,
        booking_mode, status, created_at
      ) VALUES (
        @code, @visitorId, @destinationId, @destinationSlug, @destinationName, @category,
        @visitDate, @session, @adults, @children, @adultRate, @childRate,
        @addonsJson, @addonTotal, @total, @visitorName, @phone, @email,
        @bookingMode, 'Terkonfirmasi', @createdAt
      )
    `);

    const createdAt = new Date().toISOString();
    let result = null;
    for (let attempt = 0; attempt < 20 && !result; attempt += 1) {
      const code = `TRT-${new Date().getFullYear()}-${crypto.randomInt(100000, 1000000)}`;
      try {
        result = insert.run({
          code,
          visitorId: req.visitorId,
          destinationId: dest.id,
          destinationSlug: dest.slug,
          destinationName: dest.name,
          category: dest.category,
          visitDate: data.date,
          session: data.session,
          adults: data.adults,
          children: data.children,
          adultRate,
          childRate,
          addonsJson: JSON.stringify(addons),
          addonTotal,
          total,
          visitorName: data.visitorName,
          phone: data.phone,
          email: data.email || '',
          bookingMode: dest.bookingMode || 'simulation',
          createdAt,
        });
      } catch (err) {
        if (err.code !== 'SQLITE_CONSTRAINT_UNIQUE') throw err;
      }
    }

    if (!result) {
      throw new ApiError(500, 'CODE_GENERATION_FAILED', 'Gagal membuat kode booking unik');
    }

    const row = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ booking: toBookingResponse(row) });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/mine', requireVisitor, (req, res, next) => {
  try {
    const rows = db
      .prepare('SELECT * FROM bookings WHERE visitor_id = ? ORDER BY created_at DESC, id DESC')
      .all(req.visitorId);
    res.json({ bookings: rows.map(toBookingResponse) });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:code/cancel', requireVisitor, (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim();
    if (!code) throw new ApiError(400, 'INVALID_CODE', 'Kode booking wajib diisi');

    const row = db
      .prepare('SELECT * FROM bookings WHERE code = ? AND visitor_id = ?')
      .get(code, req.visitorId);

    if (!row) {
      throw new ApiError(404, 'BOOKING_NOT_FOUND', 'Booking tidak ditemukan');
    }
    if (row.status === 'Dibatalkan') {
      throw new ApiError(409, 'ALREADY_CANCELLED', 'Booking sudah dibatalkan');
    }

    db.prepare(
      "UPDATE bookings SET status = 'Dibatalkan', cancelled_at = ? WHERE id = ?"
    ).run(new Date().toISOString(), row.id);

    const updated = db.prepare('SELECT * FROM bookings WHERE id = ?').get(row.id);
    res.json({ booking: toBookingResponse(updated) });
  } catch (err) {
    next(err);
  }
});

router.get('/reviews', (req, res, next) => {
  try {
    const destinationId = String(req.query.destinationId || '').trim();
    let rows;
    if (destinationId) {
      rows = db
        .prepare(
          "SELECT * FROM reviews WHERE status = 'published' AND destination_id = ? ORDER BY created_ts DESC LIMIT 500"
        )
        .all(destinationId);
    } else {
      rows = db
        .prepare("SELECT * FROM reviews WHERE status = 'published' ORDER BY created_ts DESC LIMIT 500")
        .all();
    }
    res.json({ reviews: rows.map(toReviewResponse) });
  } catch (err) {
    next(err);
  }
});

router.post('/reviews', reviewLimiter, requireVisitor, (req, res, next) => {
  try {
    const data = parse(reviewSchema, req.body);
    const dest = getDestination(data.destinationId);
    if (!dest) {
      throw new ApiError(400, 'UNKNOWN_DESTINATION', 'Destinasi tidak ditemukan');
    }

    const now = Date.now();
    const id = `rev-${now}-${crypto.randomBytes(3).toString('hex')}`;
    db.prepare(`
      INSERT INTO reviews (
        id, visitor_id, destination_id, author, visit_type, rating,
        cleanliness, comment, suggestion, status, created_ts, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?, ?)
    `).run(
      id,
      req.visitorId,
      dest.id,
      data.author,
      data.visitType,
      data.rating,
      data.cleanliness,
      data.comment,
      data.suggestion || '',
      now,
      new Date(now).toISOString()
    );

    const row = db.prepare('SELECT * FROM reviews WHERE id = ?').get(id);
    res.status(201).json({ review: toReviewResponse(row) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
