process.env.NODE_ENV = 'test';
process.env.DB_PATH = require('node:path').join(
  require('node:os').tmpdir(),
  `teritip-test-${process.pid}-${Date.now()}.db`
);
process.env.SESSION_SECRET = 'test-secret-yang-cukup-panjang';
process.env.ADMIN_USERNAME = 'admin';
process.env.ADMIN_PASSWORD = 'TestPassword123!';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { once } = require('node:events');

const app = require('../src/app');
const db = require('../src/db');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  db.close();
  for (const suffix of ['', '-shm', '-wal']) {
    try {
      fs.rmSync(`${process.env.DB_PATH}${suffix}`, { force: true });
    } catch (err) {
      /* ignore */
    }
  }
});

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['content-type']) {
    headers['content-type'] = 'application/json';
  }
  const res = await fetch(`${base}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (err) {
    data = text;
  }
  return { res, data };
}

function futureWeekdayISO() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const visitorA = crypto.randomUUID();
const visitorB = crypto.randomUUID();
const bookingPayload = {
  destinationId: 'pantai-mangrove-pendopo',
  date: futureWeekdayISO(),
  session: 'Pagi (08.00 – 12.00 WITA)',
  adults: 2,
  children: 1,
  addonIds: ['bibit'],
  visitorName: 'Tester A',
  phone: '0812-0000-1234',
  email: 'tester@example.com',
};

let bookingCode = '';
let cookie = '';
let reviewId = '';

test('health check merespons ok', async () => {
  const { res, data } = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(data.ok, true);
});

test('booking tanpa X-Visitor-Id ditolak', async () => {
  const { res, data } = await api('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(bookingPayload),
  });
  assert.equal(res.status, 400);
  assert.equal(data.error.code, 'VISITOR_REQUIRED');
});

test('membuat booking menghitung tarif di server', async () => {
  const { res, data } = await api('/api/bookings', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
    body: JSON.stringify(bookingPayload),
  });

  assert.equal(res.status, 201);
  assert.match(data.booking.code, /^TRT-\d{4}-\d{4}$/);
  assert.equal(data.booking.destinationId, 'pantai-mangrove-pendopo');
  assert.equal(data.booking.status, 'Terkonfirmasi');
  // 2 dewasa x 20.000 + 1 anak x 10.000 + bibit 25.000
  assert.equal(data.booking.total, 75000);
  assert.equal(data.booking.addons.length, 1);

  bookingCode = data.booking.code;
});

test('tanggal masa lalu ditolak', async () => {
  const { res, data } = await api('/api/bookings', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
    body: JSON.stringify({ ...bookingPayload, date: '2020-01-01' }),
  });
  assert.equal(res.status, 400);
  assert.equal(data.error.code, 'PAST_DATE');
});

test('addon yang tidak tersedia ditolak', async () => {
  const { res, data } = await api('/api/bookings', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
    body: JSON.stringify({ ...bookingPayload, addonIds: ['addon-palsu'] }),
  });
  assert.equal(res.status, 400);
  assert.equal(data.error.code, 'UNKNOWN_ADDON');
});

test('tiket hanya terlihat oleh visitor pemiliknya', async () => {
  const mineA = await api('/api/bookings/mine', { headers: { 'x-visitor-id': visitorA } });
  assert.equal(mineA.res.status, 200);
  assert.equal(mineA.data.bookings.length, 1);
  assert.equal(mineA.data.bookings[0].code, bookingCode);

  const mineB = await api('/api/bookings/mine', { headers: { 'x-visitor-id': visitorB } });
  assert.equal(mineB.res.status, 200);
  assert.equal(mineB.data.bookings.length, 0);
});

test('visitor lain tidak bisa membatalkan booking', async () => {
  const { res } = await api(`/api/bookings/${bookingCode}/cancel`, {
    method: 'POST',
    headers: { 'x-visitor-id': visitorB },
  });
  assert.equal(res.status, 404);
});

test('pemilik dapat membatalkan, pembatalan kedua ditolak', async () => {
  const first = await api(`/api/bookings/${bookingCode}/cancel`, {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
  });
  assert.equal(first.res.status, 200);
  assert.equal(first.data.booking.status, 'Dibatalkan');

  const second = await api(`/api/bookings/${bookingCode}/cancel`, {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
  });
  assert.equal(second.res.status, 409);
  assert.equal(second.data.error.code, 'ALREADY_CANCELLED');
});

test('membuat dan membaca ulasan', async () => {
  const created = await api('/api/reviews', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
    body: JSON.stringify({
      destinationId: 'pantai-mangrove-pendopo',
      author: 'Tester A',
      visitType: 'Keluarga',
      rating: 5,
      cleanliness: 4,
      comment: 'Tempatnya nyaman dan bersih untuk kunjungan keluarga.',
      suggestion: 'Tambah tempat sampah.',
    }),
  });

  assert.equal(created.res.status, 201);
  assert.equal(created.data.review.isSample, false);
  assert.equal(created.data.review.status, 'published');
  reviewId = created.data.review.id;

  const list = await api('/api/reviews?destinationId=pantai-mangrove-pendopo');
  assert.equal(list.res.status, 200);
  assert.ok(list.data.reviews.some((item) => item.id === reviewId));
});

test('rating di luar 1-5 ditolak', async () => {
  const { res, data } = await api('/api/reviews', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorA },
    body: JSON.stringify({
      destinationId: 'pantai-mangrove-pendopo',
      author: 'Tester A',
      visitType: 'Keluarga',
      rating: 9,
      cleanliness: 4,
      comment: 'Rating yang sengaja tidak valid untuk pengujian.',
    }),
  });
  assert.equal(res.status, 400);
  assert.equal(data.error.code, 'VALIDATION_ERROR');
});

test('endpoint admin menolak tanpa login', async () => {
  const { res, data } = await api('/api/admin/bookings');
  assert.equal(res.status, 401);
  assert.equal(data.error.code, 'UNAUTHORIZED');
});

test('login admin salah ditolak', async () => {
  const { res } = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'admin', password: 'salah' }),
  });
  assert.equal(res.status, 401);
});

test('login admin benar dan dashboard membaca data', async () => {
  const login = await api('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'admin', password: 'TestPassword123!' }),
  });
  assert.equal(login.res.status, 200);

  const setCookie = login.res.headers.get('set-cookie');
  assert.ok(setCookie, 'cookie session harus dikirim');
  cookie = setCookie.split(';')[0];

  const stats = await api('/api/admin/stats', { headers: { cookie } });
  assert.equal(stats.res.status, 200);
  assert.equal(stats.data.stats.totalBookings, 1);
  assert.equal(stats.data.stats.totalReviews, 1);

  const bookings = await api('/api/admin/bookings', { headers: { cookie } });
  assert.equal(bookings.res.status, 200);
  assert.equal(bookings.data.items.length, 1);
});

test('admin dapat menyembunyikan ulasan dari publik', async () => {
  const hidden = await api(`/api/admin/reviews/${reviewId}`, {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'hidden' }),
  });
  assert.equal(hidden.res.status, 200);
  assert.equal(hidden.data.review.status, 'hidden');

  const publicList = await api('/api/reviews');
  assert.ok(!publicList.data.reviews.some((item) => item.id === reviewId));

  const restored = await api(`/api/admin/reviews/${reviewId}`, {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'published' }),
  });
  assert.equal(restored.res.status, 200);
});

test('admin dapat membatalkan booking dan menambah catatan', async () => {
  const created = await api('/api/bookings', {
    method: 'POST',
    headers: { 'x-visitor-id': visitorB },
    body: JSON.stringify({ ...bookingPayload, visitorName: 'Tester B', addonIds: [] }),
  });
  assert.equal(created.res.status, 201);
  const code = created.data.booking.code;

  const updated = await api(`/api/admin/bookings/${code}`, {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'Dibatalkan', adminNote: 'Dibatalkan oleh admin untuk pengujian.' }),
  });
  assert.equal(updated.res.status, 200);
  assert.equal(updated.data.booking.status, 'Dibatalkan');
  assert.equal(updated.data.booking.adminNote, 'Dibatalkan oleh admin untuk pengujian.');

  const mineB = await api('/api/bookings/mine', { headers: { 'x-visitor-id': visitorB } });
  const found = mineB.data.bookings.find((item) => item.code === code);
  assert.equal(found.status, 'Dibatalkan');

  const invalid = await api(`/api/admin/bookings/${code}`, {
    method: 'PATCH',
    headers: { cookie },
    body: JSON.stringify({ status: 'StatusPalsu' }),
  });
  assert.equal(invalid.res.status, 400);
});

test('static admin dapat diakses tanpa membocorkan source server', async () => {
  const adminPage = await api('/admin/');
  assert.equal(adminPage.res.status, 200);
  assert.match(adminPage.res.headers.get('content-type') || '', /text\/html/);

  const envFile = await api('/server/.env');
  assert.equal(envFile.res.status, 404);
  const dbFile = await api('/server/data/teritip.db');
  assert.equal(dbFile.res.status, 404);
});

