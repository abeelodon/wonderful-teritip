const { z } = require('zod');

const VISITOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRealISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const bookingSchema = z.object({
  destinationId: z.string().trim().min(1).max(80),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD')
    .refine(isRealISODate, 'Tanggal tidak valid'),
  session: z.string().trim().min(3).max(80),
  adults: z.coerce.number().int().min(1).max(25),
  children: z.coerce.number().int().min(0).max(20),
  addonIds: z.array(z.string().trim().min(1).max(40)).max(10).default([]),
  visitorName: z.string().trim().min(2).max(45),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(22)
    .regex(/^[0-9+\-()\s]+$/, 'Nomor telepon hanya boleh berisi angka, spasi, +, -, atau tanda kurung')
    .refine((value) => (value.match(/\d/g) || []).length >= 7, 'Nomor telepon minimal 7 digit'),
  email: z.union([z.string().trim().max(60).email('Format email tidak valid'), z.literal('')]).optional(),
});

const reviewSchema = z.object({
  destinationId: z.string().trim().min(1).max(80),
  author: z.string().trim().min(2).max(36),
  visitType: z.string().trim().min(1).max(30).default('Keluarga'),
  rating: z.coerce.number().int().min(1).max(5),
  cleanliness: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(10).max(500),
  suggestion: z.string().trim().max(220).optional().default(''),
});

const loginSchema = z.object({
  username: z.string().trim().min(1).max(60),
  password: z.string().min(1).max(200),
});

const bookingStatusSchema = z.object({
  status: z.enum(['Terkonfirmasi', 'Dibatalkan']),
  adminNote: z.string().trim().max(300).optional().default(''),
});

const reviewStatusSchema = z.object({
  status: z.enum(['published', 'hidden']),
});

const visitorIdSchema = z.string().regex(VISITOR_ID_PATTERN, 'Header X-Visitor-Id tidak valid');
const bookingCodeSchema = z.string().regex(/^TRT-\d{4}-\d{4,6}$/, 'Kode booking tidak valid');
const reviewIdSchema = z.string().regex(/^rev-\d+-[0-9a-f]{6}$/, 'ID ulasan tidak valid');

function parse(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const fields = {};
  for (const issue of result.error.issues) {
    const key = issue.path.join('.') || '_';
    if (!fields[key]) fields[key] = issue.message;
  }
  const err = new Error('Data tidak valid');
  err.name = 'ValidationError';
  err.fields = fields;
  throw err;
}

module.exports = {
  bookingSchema,
  reviewSchema,
  loginSchema,
  bookingStatusSchema,
  reviewStatusSchema,
  visitorIdSchema,
  bookingCodeSchema,
  reviewIdSchema,
  isRealISODate,
  parse,
};
