const { z } = require('zod');

const VISITOR_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const bookingSchema = z.object({
  destinationId: z.string().trim().min(1).max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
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
    .regex(/^[0-9+\-()\s]+$/, 'Nomor telepon hanya boleh berisi angka, spasi, +, -, atau tanda kurung'),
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
  parse,
};
