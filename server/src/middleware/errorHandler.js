const { ApiError } = require('../utils');

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err && err.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message || 'Data tidak valid',
        fields: err.fields || {},
      },
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Body request bukan JSON yang valid' },
    });
  }

  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'Payload request terlalu besar (maksimal 32 KB)' },
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, fields: err.fields },
    });
  }

  const status = Number(err && (err.status || err.statusCode));
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    const message =
      status === 403
        ? 'Akses ditolak'
        : status === 404
          ? 'Tidak ditemukan'
          : 'Permintaan tidak valid';
    return res.status(status).json({
      error: { code: 'REQUEST_ERROR', message },
    });
  }

  console.error('[api] Unhandled error:', err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server' },
  });
}

module.exports = errorHandler;
