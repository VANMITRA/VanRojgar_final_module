import express, { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { AppError, ErrorCodes } from '../core/errors.js';
import { successEnvelope } from '../core/serializers.js';
import { VerificationService } from '../services/verification.service.js';
import { sniffType } from '../services/aadhaar/extractQr.js';

export const CONSENT_VERSION = '1';
const MAX_BYTES = '4mb'; // under Vercel's 4.5 MB request limit
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/** One PDF or Word file, or two photos (front and back). */
async function uploadedDocuments(req) {
  const unsupported = new AppError('UNSUPPORTED_DOCUMENT', 'Upload a PDF or Word file, or photos of the front and back', 415);
  if (!Buffer.isBuffer(req.body) || !req.body.length) throw unsupported;
  let documents = [req.body];
  if (req.is('multipart/form-data')) {
    try {
      const form = await new Response(req.body, { headers: { 'content-type': req.get('content-type') } }).formData();
      documents = await Promise.all([...form.values()].filter((v) => typeof v !== 'string')
        .map(async (file) => Buffer.from(await file.arrayBuffer())));
    } catch {
      throw unsupported;
    }
    req.body.fill(0);
  }
  const photos = documents.filter((d) => ['png', 'jpeg'].includes(sniffType(d))).length;
  if (photos ? photos !== 2 || documents.length !== 2 : documents.length !== 1) {
    throw new AppError(ErrorCodes.VALIDATION_ERROR, 'Upload photos of both the front and the back of the card', 422);
  }
  return documents;
}

export const sellerVerificationRouter = Router();
sellerVerificationRouter.use(authenticate, authorize('buyer', 'seller', 'cfrholder', 'gramsabha'));

const handle = (fn) => async (req, res, next) => {
  try {
    res.json(successEnvelope(await fn(req)));
  } catch (err) {
    next(err);
  }
};

sellerVerificationRouter.get('/', handle((req) => VerificationService.status(req.user)));
sellerVerificationRouter.post('/alternative', handle((req) => VerificationService.requestAlternative(req.user)));

/* Checked before the upload is read, so nothing is accepted without consent or while verification is off. */
function preconditions(req, res, next) {
  if (!VerificationService.isAvailable()) {
    return next(new AppError('VERIFICATION_UNAVAILABLE', 'Aadhaar verification is not switched on yet. Please use the other method.', 503));
  }
  if (req.get('x-aadhaar-consent') !== CONSENT_VERSION) {
    return next(new AppError(ErrorCodes.VALIDATION_ERROR, 'Your consent is needed before the document can be read', 422));
  }
  next();
}

sellerVerificationRouter.post(
  '/verify',
  preconditions,
  rateLimit({ keyPrefix: 'aadhaar', max: 10, windowSeconds: 3600 }),
  express.raw({ type: ['multipart/form-data', 'image/jpeg', 'image/png', 'application/pdf', DOCX], limit: MAX_BYTES }),
  handle(async (req) => {
    const documents = await uploadedDocuments(req);
    let password = '';
    try {
      password = decodeURIComponent(req.get('x-document-password') || '').slice(0, 64);
    } catch {
      // a malformed header is treated as no password
    }
    return VerificationService.verify(req.user, documents, password);
  })
);
