const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

function formatDateLabel(value) {
  if (!value) return '';
  let date;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    date = new Date(y, m - 1, d);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isWeekendISO(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}

function toBookingResponse(row) {
  let addons = [];
  try {
    const parsed = JSON.parse(row.addons_json || '[]');
    if (Array.isArray(parsed)) addons = parsed;
  } catch (err) {
    addons = [];
  }

  return {
    id: row.id,
    code: row.code,
    destinationId: row.destination_id,
    destinationSlug: row.destination_slug,
    destinationName: row.destination_name,
    category: row.category,
    date: row.visit_date,
    session: row.session,
    adults: row.adults,
    children: row.children,
    adultRate: row.adult_rate,
    childRate: row.child_rate,
    addons,
    addonTotal: row.addon_total,
    total: row.total,
    visitorName: row.visitor_name,
    phone: row.phone,
    email: row.email || '',
    bookingMode: row.booking_mode,
    status: row.status,
    createdAt: formatDateLabel(row.created_at),
    createdAtIso: row.created_at,
    cancelledAt: row.cancelled_at || null,
  };
}

function toAdminBookingResponse(row) {
  return {
    ...toBookingResponse(row),
    adminNote: row.admin_note || '',
  };
}

function toReviewResponse(row) {
  return {
    id: row.id,
    destinationId: row.destination_id,
    author: row.author,
    visitType: row.visit_type || 'Keluarga',
    rating: row.rating,
    cleanliness: row.cleanliness,
    date: formatDateLabel(row.created_at),
    comment: row.comment,
    suggestion: row.suggestion || '',
    isSample: false,
    status: row.status,
    createdTs: row.created_ts,
  };
}

module.exports = {
  ApiError,
  formatDateLabel,
  todayISO,
  isWeekendISO,
  toBookingResponse,
  toAdminBookingResponse,
  toReviewResponse,
};
