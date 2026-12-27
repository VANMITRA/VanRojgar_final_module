/**
 * Aadhaar Secure QR: decode, then check UIDAI's digital signature. Nothing here is trusted before the
 * signature passes, and no value from the QR is ever logged.
 *
 * Layout: a decimal number -> big-endian bytes -> gzip -> [fields split by 0xFF][photo][256-byte signature].
 * The signature is RSA-2048 / SHA-256 over every byte before it.
 * The field order below comes from UIDAI's Secure QR user manual as republished by third parties; check it
 * against the current UIDAI specification and a real card before going live. A wrong order cannot produce a
 * false "verified": it only breaks the name match, which sends the seller to manual review.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const SIGNATURE_BYTES = 256;
const MAX_QR_DIGITS = 20000; // a Secure QR holds under 3 KB of data

/** `code` is a short, non-sensitive reason that may be stored and shown. */
export class VerificationError extends Error {
  constructor(code) {
    super(code);
    this.name = 'VerificationError';
    this.code = code;
  }
}

/** Reads the UIDAI public certificates (PEM or DER) the operator installed. No certificate is bundled. */
export function loadCertificates(paths, onError = () => {}) {
  const certs = [];
  for (const path of String(paths || '').split(',').map((p) => p.trim()).filter(Boolean)) {
    try {
      const x509 = new crypto.X509Certificate(fs.readFileSync(path));
      if (x509.publicKey.asymmetricKeyType !== 'rsa') throw new Error('not an RSA certificate');
      certs.push({ publicKey: x509.publicKey, validFrom: new Date(x509.validFrom), validTo: new Date(x509.validTo) });
    } catch (err) {
      onError(path, err.message);
    }
  }
  return certs;
}

export const isCurrent = (cert, now = new Date()) => now >= cert.validFrom && now <= cert.validTo;

function toBytes(qrText) {
  const digits = String(qrText).trim();
  if (digits.length > MAX_QR_DIGITS || !/^\d{600,}$/.test(digits)) throw new VerificationError('not_secure_qr');
  const hex = BigInt(digits).toString(16);
  const compressed = Buffer.from(hex.length % 2 ? `0${hex}` : hex, 'hex');
  try {
    return zlib.gunzipSync(compressed, { maxOutputLength: 64 * 1024 });
  } catch {
    throw new VerificationError('not_secure_qr');
  }
}

/** The first `count` 0xFF-separated fields. Stops early on purpose: the photo may contain 0xFF bytes. */
function leadingFields(data, count) {
  const fields = [];
  let start = 0;
  while (fields.length < count) {
    const end = data.indexOf(0xff, start);
    if (end < 0) throw new VerificationError('unsupported_qr_format');
    fields.push(data.toString('latin1', start, end));
    start = end + 1;
  }
  return fields;
}

/**
 * Returns only the name, plus whether the signing certificate is inside its validity period.
 * Throws VerificationError when the signature does not match any installed certificate.
 */
export function verifySecureQr(qrText, certs, now = new Date()) {
  if (!certs.length) throw new VerificationError('certificate_missing');
  const bytes = toBytes(qrText);
  if (bytes.length <= SIGNATURE_BYTES) throw new VerificationError('not_secure_qr');
  const data = bytes.subarray(0, -SIGNATURE_BYTES);
  const signature = bytes.subarray(-SIGNATURE_BYTES);

  const signers = certs.filter((c) => crypto.verify('RSA-SHA256', data, c.publicKey, signature));
  if (!signers.length) throw new VerificationError('signature_invalid');

  // Newer layouts start with a version marker ("V2"...), which shifts every field by one.
  const versioned = data[0] === 0x56;
  const fields = leadingFields(data, versioned ? 4 : 3);
  const name = fields.at(-1).trim();
  if (!name) throw new VerificationError('unsupported_qr_format');
  return { name, certificateCurrent: signers.some((c) => isCurrent(c, now)) };
}

const words = (name) => String(name).normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{M}\s]/gu, ' ').split(/\s+/).filter(Boolean).sort().join(' ');

/** Same words in any order. Anything else (initials, spellings, other scripts) goes to a person. */
export const namesMatch = (a, b) => words(a) !== '' && words(a) === words(b);
