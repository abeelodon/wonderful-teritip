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

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, fields: err.fields },
    });
  }

  console.error('[api] Unhandled error:', err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Terjadi kesalahan pada server' },
  });
}

module.exports = errorHandler;
