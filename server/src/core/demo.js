/* Admin credentials, the demo buyer, the session cookie and the wrong-attempt limit.
   ADMIN_EMAIL and ADMIN_PASSWORD are read from server/.env only. They are never sent to the
   browser, never written to a log and never put in the code: this file only compares them. */
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from './config.js';

export const SESSION_COOKIE = 'vr_session';
const SESSION_DAYS = 7;

/* The demo buyer exists only so the shop can be tried while MongoDB is down.
   It is switched off whenever NODE_ENV is production, whatever .env says. */
export const demoOn = () => config.DEMO_MODE && config.NODE_ENV !== 'production';

export const DEMO_OTP = '123456';
export const DEMO_PHONE = '+919000000001';
export const DEMO_BUYER = {
  id: 'demo-buyer',
  name: 'Demo Buyer',
  phone: DEMO_PHONE,
  email: '',
  role: 'buyer',
  language: 'en',
  isDemo: true,
  address: {
    name: 'Demo Buyer',
    phone: '9000000001',
    line: 'House 1, Gandhi Road',
    city: 'Nashik',
    state: 'Maharashtra',
    pincode: '422001',
    isDefault: true
  }
};

export const isDemoPhone = (phone) => normalisePhone(phone) === DEMO_PHONE;

/** '9000000001', '+919000000001' and '09000000001' all mean the same number. */
export function normalisePhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  return ten.length === 10 ? `+91${ten}` : '';
}

/* ---------- admin ---------- */

export const adminConfigured = () =>
  Boolean(config.ADMIN_EMAIL && config.ADMIN_PASSWORD);

/** Compares without leaking the answer through how long it took. */
function sameSecret(a, b) {
  const x = Buffer.from(String(a ?? ''), 'utf8');
  const y = Buffer.from(String(b ?? ''), 'utf8');
  if (x.length !== y.length) {
    crypto.timingSafeEqual(x, x); // keep the work the same either way
    return false;
  }
  return crypto.timingSafeEqual(x, y);
}

/** True only when both the admin email and the admin password match the ones in server/.env. */
export function isAdminLogin(loginId, password) {
  if (!adminConfigured()) return false;
  const email = String(loginId ?? '').trim().toLowerCase();
  const emails = config.ADMIN_EMAILS || [String(config.ADMIN_EMAIL).trim().toLowerCase()];
  let ok = false;
  for (const e of emails) if (sameSecret(email, e)) ok = true;
  if (!ok) return false;
  return sameSecret(password, config.ADMIN_PASSWORD);
}

export const ADMIN_USER = () => ({
  id: 'admin',
  name: config.ADMIN_NAME || 'VanRozgar team',
  email: String(config.ADMIN_EMAIL).trim().toLowerCase(),
  phone: '',
  role: 'team'
});

/* ---------- session cookie ---------- */

export function signSession(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, local: true },
    config.JWT_SECRET,
    { expiresIn: `${SESSION_DAYS}d` }
  );
}

export function setSession(res, user) {
  const prod = config.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE, signSession(user), {
    httpOnly: true,                 // JavaScript in the page can never read it
    secure: prod,                   // HTTPS only once deployed
    sameSite: prod ? 'none' : 'lax',// the site and the API are on different hosts in production
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000
  });
}

export function clearSession(res) {
  const prod = config.NODE_ENV === 'production';
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: prod, sameSite: prod ? 'none' : 'lax', path: '/' });
}

/** Reads the cookie header by hand, so no extra library is needed. */
export function readSession(req) {
  const raw = String(req.headers.cookie ?? '');
  const hit = raw.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${SESSION_COOKIE}=`));
  if (!hit) return null;
  try {
    return jwt.verify(decodeURIComponent(hit.slice(SESSION_COOKIE.length + 1)), config.JWT_SECRET);
  } catch {
    return null;
  }
}

/* ---------- wrong attempts, counted in memory so it works without MongoDB ---------- */

/* 5 on the live site; more on your own computer so testing is not blocked. */
const MAX_TRIES = config.NODE_ENV === 'production' ? 5 : 50;
const WINDOW_MS = 15 * 60 * 1000;
const tries = new Map();

const prune = (now) => { for (const [k, v] of tries) if (v.until <= now) tries.delete(k); };

export function tooManyTries(key) {
  const now = Date.now();
  prune(now);
  const rec = tries.get(key);
  return Boolean(rec && rec.count >= MAX_TRIES);
}

export function countWrongTry(key) {
  const now = Date.now();
  prune(now);
  const rec = tries.get(key);
  if (rec) rec.count += 1;
  else tries.set(key, { count: 1, until: now + WINDOW_MS });
}

export const clearTries = (key) => { tries.delete(key); };

export const triesKey = (req, id) => `${req.ip || 'anon'}:${String(id ?? '').trim().toLowerCase()}`;
