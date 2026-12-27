/**
 * Aadhaar Secure QR verification, end to end. The "cards" here are signed with a throwaway key made at test
 * time. They prove our code; they prove nothing about real UIDAI cards, which need UIDAI's certificate.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import QRCode from 'qrcode';
import { PNG } from 'pngjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aadhaar-test-'));

/** A self-signed test certificate (needs the openssl program). */
function makeCert(name) {
  const key = path.join(dir, `${name}.key`);
  const cert = path.join(dir, `${name}.cer`);
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${name}`, '-keyout', key, '-out', cert], { stdio: 'ignore' });
  return { cert, key: fs.readFileSync(key) };
}

let signer;
let rs;
try {
  signer = makeCert('test-signer');
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
} catch (err) {
  console.warn(`aadhaar tests skipped: ${err.message.split('\n')[0]}`);
}

function secureQr(name, { key = signer.key, tamper = false } = {}) {
  const fields = ['V2', '3', '123420260101120000000', name, '01-01-1990', 'F', ...Array(10).fill('x')];
  const data = Buffer.concat([
    ...fields.map((f) => Buffer.concat([Buffer.from(f, 'latin1'), Buffer.from([0xff])])),
    crypto.randomBytes(900) // stands in for the photo, which can contain 0xFF
  ]);
  const signature = crypto.sign('RSA-SHA256', data, key);
  if (tamper) data[data.indexOf(name)] ^= 1;
  return BigInt(`0x${zlib.gzipSync(Buffer.concat([data, signature])).toString('hex')}`).toString();
}

const png = (text) => QRCode.toBuffer(text, { errorCorrectionLevel: 'L', scale: 4, margin: 4 });

/** A one-page PDF that draws the QR as squares. */
function pdf(text) {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'L' });
  const unit = 3;
  const side = (modules.size + 8) * unit;
  let ops = '';
  for (let y = 0; y < modules.size; y += 1) {
    for (let x = 0; x < modules.size; x += 1) {
      if (modules.get(y, x)) ops += `${(x + 4) * unit} ${side - (y + 5) * unit} ${unit} ${unit} re f\n`;
    }
  }
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${side} ${side}] /Contents 4 0 R >>`,
    `<< /Length ${ops.length} >>\nstream\n${ops}endstream`
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 5\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  return Buffer.from(`${out}trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
}

/** The smallest zip that looks like a .docx holding one picture. */
function docx(image) {
  const name = Buffer.from('word/media/image1.png');
  const data = zlib.deflateRawSync(image);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt16LE(name.length, 26);
  const entry = Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50, 0);
  entry.writeUInt16LE(8, 10);
  entry.writeUInt32LE(data.length, 20);
  entry.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(local.length + name.length + data.length, 16);
  return Buffer.concat([local, name, data, entry, name, end]);
}

/** Box blur strong enough to destroy the modules. */
function blur(buffer) {
  const img = PNG.sync.read(buffer);
  const out = new PNG({ width: img.width, height: img.height });
  const r = 9;
  for (let y = 0; y < img.height; y += 1) {
    for (let x = 0; x < img.width; x += 1) {
      let sum = 0;
      let n = 0;
      for (let dy = -r; dy <= r; dy += 3) {
        for (let dx = -r; dx <= r; dx += 3) {
          const px = Math.min(img.width - 1, Math.max(0, x + dx));
          const py = Math.min(img.height - 1, Math.max(0, y + dy));
          sum += img.data[(py * img.width + px) * 4];
          n += 1;
        }
      }
      out.data.fill(Math.round(sum / n), (y * img.width + x) * 4, (y * img.width + x) * 4 + 3);
      out.data[(y * img.width + x) * 4 + 3] = 255;
    }
  }
  return PNG.sync.write(out);
}

test('aadhaar secure QR verification', { skip: !rs }, async (t) => {
  process.env.MONGODB_URI = rs.getUri('vanrozgar_aadhaar_test');
  process.env.AADHAAR_CERT_PATHS = '';
  const { app } = await import('../../src/app.js');
  const { config } = await import('../../src/core/config.js');
  const { connectDB, disconnectDB } = await import('../../src/core/db.js');
  const { User } = await import('../../src/models/User.js');
  const { loadCertificates, verifySecureQr, namesMatch } = await import('../../src/services/aadhaar/secureQr.js');
  await connectDB();
  t.after(async () => {
    await disconnectDB();
    await rs.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  let phone = 9876500000;
  const account = async (name = 'Meena Kumari', role = 'seller') => {
    phone += 1;
    const res = await request(app).post('/api/v1/auth/register')
      .send({ role, name, phone: `+91${phone}`, password: '246802' });
    return { id: res.body.data.user._id, token: res.body.data.token };
  };
  const call = (who, method, url) => request(app)[method](`/api/v1${url}`).set('Authorization', `Bearer ${who.token}`);
  const front = PNG.sync.write(Object.assign(new PNG({ width: 200, height: 120 }), { data: Buffer.alloc(200 * 120 * 4, 255) })); // blank
  // a PNG is sent as the back photo, with a front photo beside it; anything else goes alone
  const upload = (who, body, type = 'image/png', consent = '1') => {
    const req = call(who, 'post', '/seller/aadhaar/verify').set('X-Aadhaar-Consent', consent);
    return type === 'image/png' && body.length > 4 && body.readUInt32BE(0) === 0x89504e47
      ? req.attach('front', front, 'front.png').attach('back', body, 'back.png')
      : req.set('Content-Type', type).send(body);
  };
  const stored = async (who) => (await User.findById(who.id).select('+sellerVerification.reviewName').lean()).sellerVerification;

  await t.test('switched off without a certificate', async () => {
    const who = await account();
    const res = await upload(who, await png(secureQr('Meena Kumari')));
    assert.equal(res.status, 503);
    assert.equal((await stored(who))?.aadhaarVerificationStatus, undefined);
    config.AADHAAR_CERT_PATHS = path.join(dir, 'missing.cer');
    assert.equal((await upload(who, Buffer.from('x'))).status, 503, 'unreadable certificate');
  });

  config.AADHAAR_CERT_PATHS = signer.cert;

  await t.test('needs a login and consent; a buyer applying to sell may verify, the team may not', async () => {
    assert.equal((await request(app).get('/api/v1/seller/aadhaar')).status, 401);
    assert.equal((await call(await account('Asha', 'buyer'), 'get', '/seller/aadhaar')).status, 200);
    const staff = await account('Staff');
    await User.updateOne({ _id: staff.id }, { role: 'team' });
    assert.equal((await call(staff, 'get', '/seller/aadhaar')).status, 403);
    assert.equal((await upload(await account(), await png(secureQr('Meena Kumari')), 'image/png', '')).status, 422);
  });

  await t.test('a signed QR with the same name verifies, from a PNG and from a PDF', async () => {
    for (const [type, body] of [['image/png', await png(secureQr('Kumari Meena'))], ['application/pdf', pdf(secureQr('MEENA KUMARI'))]]) {
      const who = await account();
      const res = await upload(who, body, type);
      assert.equal(res.body.data?.status, 'verified', `${type}: ${JSON.stringify(res.body)}`);
      assert.ok(!JSON.stringify(res.body).includes('1990'), 'no QR data in the response');
      const saved = await stored(who);
      assert.equal(saved.verificationMethod, 'secure_qr');
      assert.ok(saved.aadhaarVerificationDate && saved.verificationReferenceId);
      assert.equal(saved.reviewName, undefined);
      const second = await upload(who, body, type);
      assert.equal(second.body.data?.status, 'verified', 'asking again is not an error');
      assert.equal(second.body.data.referenceId, res.body.data.referenceId, 'and nothing is redone');

      await call(who, 'patch', '/auth/profile').send({ name: 'Someone Else' });
      assert.equal((await call(who, 'get', '/seller/aadhaar')).body.data.status, 'not_verified', 'a new name starts again');
    }
  });

  await t.test('photos need both sides; a Word file with the picture works', async () => {
    const good = await png(secureQr('Meena Kumari'));
    const who = await account();
    const one = await call(who, 'post', '/seller/aadhaar/verify').set('X-Aadhaar-Consent', '1')
      .set('Content-Type', 'image/png').send(good);
    assert.equal(one.status, 422, 'one photo is not enough');
    assert.equal((await stored(who))?.aadhaarVerificationStatus, undefined);

    const res = await upload(who, docx(good), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    assert.equal(res.body.data?.status, 'verified', JSON.stringify(res.body));
  });

  await t.test('two requests at once: only one runs', async () => {
    const who = await account();
    const body = await png(secureQr('Meena Kumari'));
    const codes = (await Promise.all([upload(who, body), upload(who, body)])).map((r) => r.status).sort();
    assert.deepEqual(codes, [200, 409]);
  });

  await t.test('failures', async () => {
    const other = makeCert('other-signer');
    const good = await png(secureQr('Meena Kumari'));
    const cases = [
      ['signature_invalid', await png(secureQr('Meena Kumari', { tamper: true }))],
      ['signature_invalid', await png(secureQr('Meena Kumari', { key: other.key }))],
      ['not_secure_qr', await png('https://example.com')],
      ['not_secure_qr', await png('1'.repeat(900))],
      ['qr_unreadable', blur(good)],
      ['unsupported_document', Buffer.from('GIF89a not an accepted file')],
      ['unsupported_document', Buffer.from('%PDF-1.4 broken'), 'application/pdf']
    ];
    for (const [reason, body, type] of cases) {
      const res = await upload(await account(), body, type);
      assert.equal(res.body.data?.status, 'failed', JSON.stringify(res.body));
      assert.equal(res.body.data.reason, reason);
    }
    assert.equal((await upload(await account(), Buffer.from('hello'), 'text/plain')).status, 415);
    assert.equal((await upload(await account(), Buffer.alloc(5 * 1024 * 1024))).status, 413);
  });

  await t.test('name mismatch goes to review, and the team decides', async () => {
    const who = await account('Meena K');
    const res = await upload(who, await png(secureQr('Meena Kumari')));
    assert.equal(res.body.data.status, 'manual_review');
    assert.ok(!JSON.stringify(res.body).includes('Kumari'));
    assert.equal((await stored(who)).reviewName, 'Meena Kumari');
    assert.ok(!JSON.stringify((await call(who, 'get', '/auth/me')).body).includes('Kumari'));

    const retry = await upload(who, await png(secureQr('Meena Kumari')));
    assert.equal(retry.body.data?.status, 'manual_review', 'may try again while waiting for review');

    const team = await account('Team');
    await User.updateOne({ _id: team.id }, { role: 'team' });
    const list = await call(team, 'get', '/admin/seller-verifications');
    assert.ok(list.body.data.some((r) => r.id === who.id && r.nameOnAadhaar === 'Meena Kumari'));
    assert.equal((await call(who, 'patch', `/admin/seller-verifications/${who.id}`).send({ approve: true })).status, 403);
    const done = await call(team, 'patch', `/admin/seller-verifications/${who.id}`).send({ approve: true });
    assert.equal(done.body.data.status, 'verified');
    assert.equal((await stored(who)).reviewName, undefined);
  });

  await t.test('the route without Aadhaar', async () => {
    config.AADHAAR_CERT_PATHS = '';
    const who = await account();
    const res = await call(who, 'post', '/seller/aadhaar/alternative');
    assert.equal(res.body.data.status, 'manual_review');
    assert.equal(res.body.data.method, 'manual');
  });

  await t.test('the installed UIDAI certificates load, and only real ones', () => {
    const names = ['2026', '17022026', '26022021', '29032019'];
    const files = names.map((n) => new URL(`../../certs/uidai/uidai_offline_publickey_${n}.cer`, import.meta.url));
    const real = loadCertificates(files.map((f) => fileURLToPath(f)).join(','));
    assert.equal(real.length, 4);
    // a QR signed by anyone else must fail against them
    assert.throws(() => verifySecureQr(secureQr('Meena Kumari'), real), /signature_invalid/);
  });

  await t.test('certificate validity and names', () => {
    const certs = loadCertificates(signer.cert);
    const later = new Date(Date.now() + 10 * 864e5);
    assert.equal(verifySecureQr(secureQr('Meena Kumari'), certs, later).certificateCurrent, false);
    assert.throws(() => verifySecureQr(secureQr('Meena Kumari'), []), /certificate_missing/);
    assert.ok(namesMatch('  sunil  PATIL ', 'Patil Sunil'));
    assert.ok(!namesMatch('Sunil Patil', 'Sunil Patel'));
    assert.ok(!namesMatch('', ''));
  });
});
