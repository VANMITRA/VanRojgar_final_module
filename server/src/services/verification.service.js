import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { config } from '../core/config.js';
import { logger } from '../core/logger.js';
import { AppError, ErrorCodes } from '../core/errors.js';
import { VerificationError, isCurrent, loadCertificates, namesMatch, verifySecureQr } from './aadhaar/secureQr.js';
import { findSecureQrText } from './aadhaar/extractQr.js';

const F = 'sellerVerification';
const STALE_PENDING_MS = 2 * 60 * 1000;

let cache;
const certificates = () => {
  if (cache?.paths !== config.AADHAAR_CERT_PATHS) {
    cache = {
      paths: config.AADHAAR_CERT_PATHS,
      certs: loadCertificates(config.AADHAAR_CERT_PATHS, (path, reason) =>
        logger.error({ path, reason }, 'UIDAI certificate could not be loaded'))
    };
  }
  return cache.certs;
};

/** What the seller (and the API) may see. Never the name from the QR. */
export function publicStatus(user) {
  const v = user?.[F] || {};
  return {
    status: v.aadhaarVerificationStatus || 'not_verified',
    method: v.verificationMethod || null,
    verifiedAt: v.aadhaarVerificationDate || null,
    referenceId: v.verificationReferenceId || null,
    reason: v.verificationFailureReason || null
  };
}

export class VerificationService {
  /** Off until a current UIDAI certificate is installed. */
  static isAvailable() {
    return certificates().some((c) => isCurrent(c));
  }

  static status(user) {
    return { ...publicStatus(user), available: this.isAvailable(), registeredName: user.name };
  }

  /** Moves the account to `set`, unless it is verified or being checked. Atomic, so two requests cannot both win.
   *  A seller waiting for review may try again; the new attempt replaces the waiting one. */
  static async #claim(userId, set) {
    const status = `${F}.aadhaarVerificationStatus`;
    const user = await User.findOneAndUpdate(
      {
        _id: userId,
        $or: [
          { [status]: { $nin: ['pending', 'verified'] } },
          { [status]: 'pending', [`${F}.startedAt`]: { $lt: new Date(Date.now() - STALE_PENDING_MS) } }
        ]
      },
      { $set: { [F]: set } },
      { new: true }
    );
    if (!user) throw new AppError(ErrorCodes.CONFLICT, 'Verification is already done or in progress for this account', 409);
    return user;
  }

  static async verify(user, documents, password) {
    if (publicStatus(user).status === 'verified') {
      documents.forEach((d) => d.fill(0));
      return this.status(user);
    }
    const startedAt = new Date();
    const referenceId = crypto.randomUUID(); // ours; nothing from the card
    const base = {
      verificationMethod: 'secure_qr',
      verificationReferenceId: referenceId,
      consentAt: startedAt,
      startedAt
    };
    await this.#claim(user._id, { ...base, aadhaarVerificationStatus: 'pending' });

    let outcome;
    try {
      const qr = await findSecureQrText(documents, password);
      const { name, certificateCurrent } = verifySecureQr(qr, certificates());
      const reason = !certificateCurrent ? 'certificate_expired' : !namesMatch(name, user.name) ? 'name_mismatch' : null;
      outcome = reason
        ? { aadhaarVerificationStatus: 'manual_review', verificationFailureReason: reason, reviewName: name }
        : { aadhaarVerificationStatus: 'verified', aadhaarVerificationDate: new Date() };
    } catch (err) {
      // Only the error's type is logged: a message could quote the document.
      if (!(err instanceof VerificationError)) logger.error({ errorName: err.name, referenceId }, 'Aadhaar verification crashed');
      outcome = {
        aadhaarVerificationStatus: 'failed',
        verificationFailureReason: err instanceof VerificationError ? err.code : 'processing_error'
      };
    } finally {
      documents.forEach((d) => d.fill(0));
    }

    // Matches only this attempt: if the name was changed meanwhile, the result is dropped.
    const saved = await User.findOneAndUpdate(
      { _id: user._id, [`${F}.verificationReferenceId`]: referenceId },
      { $set: { [F]: { ...base, ...outcome } } },
      { new: true }
    );
    if (!saved) throw new AppError(ErrorCodes.CONFLICT, 'Your details changed during verification. Please try again.', 409);
    return this.status(saved);
  }

  /** The route without Aadhaar: the team checks the seller's identity another way. */
  static async requestAlternative(user) {
    const saved = await this.#claim(user._id, {
      aadhaarVerificationStatus: 'manual_review',
      verificationMethod: 'manual',
      verificationReferenceId: crypto.randomUUID(),
      verificationFailureReason: 'alternative_requested'
    });
    return this.status(saved);
  }

  static async listForReview() {
    const users = await User.find({ [`${F}.aadhaarVerificationStatus`]: 'manual_review' })
      .select(`+${F}.reviewName`).sort({ updatedAt: 1 }).limit(100);
    return users.map((u) => ({
      id: u._id,
      name: u.name,
      phone: u.phone,
      nameOnAadhaar: u[F].reviewName || null,
      ...publicStatus(u)
    }));
  }

  static async review(adminId, userId, approve) {
    const user = await User.findOneAndUpdate(
      { _id: userId, [`${F}.aadhaarVerificationStatus`]: 'manual_review' },
      {
        $set: approve
          ? { [`${F}.aadhaarVerificationStatus`]: 'verified', [`${F}.aadhaarVerificationDate`]: new Date() }
          : { [`${F}.aadhaarVerificationStatus`]: 'failed', [`${F}.verificationFailureReason`]: 'review_rejected' },
        $unset: { [`${F}.reviewName`]: 1, ...(approve ? { [`${F}.verificationFailureReason`]: 1 } : {}) }
      },
      { new: true }
    );
    if (!user) throw new AppError(ErrorCodes.NOT_FOUND, 'No review is waiting for this account', 404);
    await AuditLog.create({
      actorId: adminId,
      action: approve ? 'seller_verification_approved' : 'seller_verification_rejected',
      targetType: 'User',
      targetId: user._id
    });
    return publicStatus(user);
  }
}
