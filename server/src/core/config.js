import dotenv from 'dotenv';
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

dotenv.config();

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/vanrozgar'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  GIT_SHA: z.string().default('unknown'),
  CORS_ORIGINS: z.string().default(''),
  JWT_SECRET: z.string().min(16).default('vanrozgar-default-dev-secret-super-safe-key-12345'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  BCRYPT_COST: z.coerce.number().default(10),
  BULK_THRESHOLDS: z.string().default('{"mass_kg":50,"volume_l":50,"count":100}'),
  ALLOW_VILLAGER_LISTINGS: z.string().transform(v => v === 'true').default('true'),
  RATE_LIMIT_LOGIN: z.string().default('120/15m'),
  RATE_LIMIT_SEARCH: z.string().default('120/1m'),
  DELIVERY_RATE_PAISE_PER_KM: z.coerce.number().default(1200),
  SEED_DEMO_PASSWORD: z.string().default('123456'),
  SEED_TEAM_PASSWORD: z.string().default('VanMitraAdmin@2026'),
  // The team's UPI ID for buyers' UPI payments. Never committed: set it in the Render dashboard. Empty = UPI is off.
  UPI_ID: z.string().trim().regex(/^([A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63})?$/, 'UPI_ID must look like name@bank').default(''),
  // Courier tracking (DTDC, Speed Post). Empty = tracking numbers are saved but not looked up.
  TRACK17_API_KEY: z.string().trim().default(''),
  UPI_PAYEE_NAME: z.string().trim().default('VanRozgar'),
  // The admin's own email and password. They live in server/.env (never committed, never logged,
  // never sent to the browser) and are compared here on the server only. Empty = no admin login.
  ADMIN_EMAIL: z.string().trim().default(''),
  // Same as ADMIN_EMAIL; when both are set, this one is used.
  DEMO_ADMIN_EMAIL: z.string().trim().default(''),
  ADMIN_PASSWORD: z.string().default(''),
  ADMIN_NAME: z.string().default('VanRozgar team'),
  // A demo buyer that can log in while MongoDB is down. Forced off in production, below.
  // Comma-separated paths of UIDAI's public certificates (.cer), downloaded from uidai.gov.in. Empty = Aadhaar verification is off.
  AADHAAR_CERT_PATHS: z.string().trim().default(''),
  DEMO_MODE: z.string().transform(v => v === 'true').default('false'),
});

const parsed = configSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', JSON.stringify(parsed.error.format(), null, 2));
  throw new Error('Environment configuration validation failed');
}

export function parseRateLimit(str, defaultMax = 60, defaultWindowSeconds = 60) {
  if (!str) return { max: defaultMax, windowSeconds: defaultWindowSeconds };
  const match = String(str).match(/^(\d+)\/(\d+)?([smhd])?$/);
  if (!match) return { max: defaultMax, windowSeconds: defaultWindowSeconds };
  const max = parseInt(match[1], 10);
  const num = match[2] ? parseInt(match[2], 10) : 1;
  const unit = match[3] || 's';
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  const windowSeconds = num * (multipliers[unit] || 60);
  return { max, windowSeconds };
}

if (parsed.data.NODE_ENV === 'production' && (!process.env.MONGODB_URI || !process.env.JWT_SECRET)) {
  throw new Error('MONGODB_URI and JWT_SECRET must be set in production');
}
if (parsed.data.NODE_ENV === 'production' && parsed.data.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}

// Both ADMIN_EMAIL and DEMO_ADMIN_EMAIL may log in as admin (same password).
// ADMIN_EMAIL is the main one; when only DEMO_ADMIN_EMAIL is set, it fills ADMIN_EMAIL.
parsed.data.ADMIN_EMAILS = [parsed.data.ADMIN_EMAIL, parsed.data.DEMO_ADMIN_EMAIL]
  .map((e) => String(e || '').trim().toLowerCase()).filter(Boolean);
if (!parsed.data.ADMIN_EMAIL) parsed.data.ADMIN_EMAIL = parsed.data.DEMO_ADMIN_EMAIL;

// A demo login must never be possible on the live site, whatever server/.env says.
if (parsed.data.NODE_ENV === 'production') parsed.data.DEMO_MODE = false;

// Relative certificate paths are relative to server/, wherever the server is started from
const serverDir = fileURLToPath(new URL('../../', import.meta.url));
parsed.data.AADHAAR_CERT_PATHS = parsed.data.AADHAAR_CERT_PATHS.split(',')
  .map((p) => p.trim()).filter(Boolean).map((p) => path.resolve(serverDir, p)).join(',');

export const config = {
  ...parsed.data,
  bulkThresholds: JSON.parse(parsed.data.BULK_THRESHOLDS)
};
