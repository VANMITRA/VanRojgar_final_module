import { AuthService } from '../services/auth.service.js';
import { successEnvelope, serializeUser } from '../core/serializers.js';
import { RateLimit } from '../models/RateLimit.js';
import { AppError, ErrorCodes } from '../core/errors.js';
import {
  ADMIN_USER, DEMO_BUYER, DEMO_OTP, adminConfigured, clearSession, clearTries, countWrongTry,
  demoOn, isAdminLogin, isDemoPhone, normalisePhone, setSession, signSession, readSession, tooManyTries, triesKey
} from '../core/demo.js';
import { config } from '../core/config.js';

const BAD_LOGIN = () => new AppError(ErrorCodes.UNAUTHENTICATED, 'Incorrect credentials', 401);
const dbDown = (err) => err?.name === 'MongooseError' || err?.name === 'MongoNetworkError' || /buffering timed out|ECONNREFUSED|initial connection/i.test(String(err?.message));
const NO_DB = () => new AppError(ErrorCodes.UNAUTHENTICATED, 'Accounts are not available right now. Please try again later.', 503);
const LOCKED = () => new AppError(ErrorCodes.RATE_LIMITED, 'Too many wrong attempts. Please wait 15 minutes and try again.', 429);

export class AuthController {
  static async register(req, res, next) {
    try {
      const result = await AuthService.register(req.body);
      return res.status(201).json(successEnvelope(result));
    } catch (err) {
      next(dbDown(err) ? NO_DB() : err);
    }
  }

  /** Email and password. The admin is checked first, on the server, before the database is touched. */
  static async login(req, res, next) {
    const key = req._rateLimitKey; // set by rateLimit middleware
    const memKey = triesKey(req, req.body?.phone);
    try {
      if (tooManyTries(memKey)) throw LOCKED();

      /* The admin uses this same page. Nothing says so in any reply: a wrong admin password
         gives exactly the message a wrong buyer password gives. */
      if (adminConfigured() && isAdminLogin(req.body?.phone, req.body?.password)) {
        const user = ADMIN_USER();
        setSession(res, user);
        clearTries(memKey);
        if (key) await RateLimit.deleteOne({ key }).catch(() => {});
        return res.json(successEnvelope({ token: signSession(user), user }));
      }

      const result = await AuthService.login(req.body);
      setSession(res, { id: String(result.user._id || result.user.id), role: result.user.role });
      clearTries(memKey);
      if (key) await RateLimit.deleteOne({ key }).catch(() => {});
      return res.json(successEnvelope(result));
    } catch (err) {
      countWrongTry(memKey);
      if (key) {
        const now = new Date();
        const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
        await RateLimit.findOneAndUpdate(
          { key },
          { $inc: { count: 1 }, $setOnInsert: { key, expiresAt } },
          { upsert: true, setDefaultsOnInsert: true }
        ).catch(() => {});
      }
      /* With no database there is nothing to check a real account against, so say so plainly
         instead of letting a connection error reach the person as "something went wrong". */
      if (dbDown(err)) return next(NO_DB());
      next(err);
    }
  }

  /** Mobile number: ask for a code. Only the demo number gets one; there is no SMS service yet. */
  static async sendOtp(req, res, next) {
    try {
      const phone = normalisePhone(req.body?.phone);
      if (!phone) throw new AppError(ErrorCodes.VALIDATION_ERROR, 'A mobile number has 10 digits and starts with 6, 7, 8 or 9.', 422);
      if (demoOn() && isDemoPhone(phone)) {
        /* The code is fixed and is shown only while developing, never in production. */
        return res.json(successEnvelope({ sent: true, demo: true, code: config.NODE_ENV === 'development' ? DEMO_OTP : undefined }));
      }
      throw new AppError(ErrorCodes.NOT_IMPLEMENTED, 'We cannot send an SMS code yet. Please log in with your email and password.', 501);
    } catch (err) {
      next(err);
    }
  }

  /** Mobile number: check the code. */
  static async verifyOtp(req, res, next) {
    const phone = normalisePhone(req.body?.phone);
    const memKey = triesKey(req, phone || req.body?.phone);
    try {
      if (tooManyTries(memKey)) throw LOCKED();
      if (!phone) throw new AppError(ErrorCodes.VALIDATION_ERROR, 'A mobile number has 10 digits and starts with 6, 7, 8 or 9.', 422);
      if (demoOn() && isDemoPhone(phone) && String(req.body?.code ?? '') === DEMO_OTP) {
        const { address, isDemo, ...user } = DEMO_BUYER;
        setSession(res, DEMO_BUYER);
        clearTries(memKey);
        return res.json(successEnvelope({ token: signSession(DEMO_BUYER), user, demo: true, address }));
      }
      countWrongTry(memKey);
      throw new AppError(ErrorCodes.UNAUTHENTICATED, 'That code is not right. Please check it and try again.', 401);
    } catch (err) {
      next(err);
    }
  }

  /** What the page may show. It never reveals the admin email or password. */
  static async mode(req, res) {
    return res.json(successEnvelope({ demo: demoOn(), otp: demoOn() }));
  }

  /** Who the session cookie belongs to. The cookie is the only thing trusted here. */
  static async session(req, res) {
    const s = readSession(req);
    if (!s) return res.json(successEnvelope({ user: null }));
    if (s.role === 'team') return res.json(successEnvelope({ user: ADMIN_USER() }));
    if (s.sub === DEMO_BUYER.id && demoOn()) {
      const { address, isDemo, ...user } = DEMO_BUYER;
      return res.json(successEnvelope({ user }));
    }
    return res.json(successEnvelope({ user: null, id: s.sub, role: s.role }));
  }

  static async me(req, res, next) {
    try {
      return res.json(successEnvelope(serializeUser(req.user)));
    } catch (err) {
      next(err);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const updated = await AuthService.updateProfile(req.user._id, req.body);
      return res.json(successEnvelope(updated));
    } catch (err) {
      next(err);
    }
  }

  static async logout(req, res) {
    clearSession(res);
    return res.status(204).send();
  }
}
