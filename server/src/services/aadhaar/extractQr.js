/**
 * Finds the Secure QR in uploaded photos (JPG, PNG), a PDF or a Word (.docx) file. Everything stays in
 * memory: nothing is written to disk.
 * ponytail: decoding runs on the request thread (a few seconds at most, rate limited). Move it to a
 * worker thread if verifications start delaying other requests.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { PDFiumLibrary } from '@hyzyla/pdfium';
import { VerificationError } from './secureQr.js';

const require = createRequire(import.meta.url);
const MAX_PIXELS = 40_000_000;
const MAX_PDF_PAGES = 2;
const MAX_RENDER_SIDE = 3500;
const MAX_DOCX_IMAGES = 6;
const MAX_DOCX_IMAGE_BYTES = 12 * 1024 * 1024;

let zxingReady;
/** Loads the WebAssembly from node_modules; by default the library would fetch it from a CDN. */
function prepareZxing() {
  zxingReady ??= prepareZXingModule({
    overrides: { wasmBinary: fs.readFileSync(require.resolve('zxing-wasm/reader/zxing_reader.wasm')) },
    fireImmediately: true
  });
  return zxingReady;
}

export function sniffType(buf) {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return 'png';
  if (buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length > 8 && buf.toString('latin1', 0, 5) === '%PDF-') return 'pdf';
  if (buf.length > 30 && buf.readUInt32LE(0) === 0x04034b50 && buf.includes('word/')) return 'docx';
  return null;
}

/** Width x height from the header, so a tiny file cannot expand into gigabytes of pixels. */
function pixelCount(buf, type) {
  if (type === 'png') return buf.readUInt32BE(16) * buf.readUInt32BE(20);
  for (let i = 2; i + 9 < buf.length;) {
    if (buf[i] !== 0xff) { i += 1; continue; }
    const marker = buf[i + 1];
    if (marker === 0xff) { i += 1; continue; }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; }
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return buf.readUInt16BE(i + 5) * buf.readUInt16BE(i + 7);
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return Infinity; // no size found: not a JPEG we will decode
}

/** The text of the first QR that looks like a Secure QR (all digits). */
async function scan(input, seen) {
  await prepareZxing();
  const results = await readBarcodes(input, { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 4 });
  for (const r of results) {
    if (!r.isValid) continue;
    seen.anyQr = true;
    if (/^\d{600,}$/.test(r.text.trim())) return r.text.trim();
  }
  return null;
}

async function scanPdf(buf, password, seen) {
  const library = await PDFiumLibrary.init();
  let doc;
  try {
    try {
      doc = await library.loadDocument(buf, password || undefined);
    } catch (err) {
      throw new VerificationError(/password/i.test(err.message) ? 'pdf_password' : 'unsupported_document');
    }
    for (let i = 0; i < Math.min(doc.getPageCount(), MAX_PDF_PAGES); i += 1) {
      const page = doc.getPage(i);
      const { originalWidth, originalHeight } = page.getOriginalSize();
      const scale = Math.min(5, MAX_RENDER_SIDE / Math.max(originalWidth, originalHeight));
      const image = await page.render({ scale, render: 'bitmap' });
      const text = await scan({ data: new Uint8ClampedArray(image.data), width: image.width, height: image.height }, seen);
      image.data.fill(0);
      if (text) return text;
    }
    return null;
  } finally {
    doc?.destroy();
    library.destroy();
  }
}

/** The pictures inside a .docx (a zip file), read from its directory of entries. */
function docxImages(buf) {
  const images = [];
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) throw new VerificationError('unsupported_document');
  try {
    let at = buf.readUInt32LE(end + 16);
    for (let i = 0; i < buf.readUInt16LE(end + 10) && images.length < MAX_DOCX_IMAGES; i += 1) {
      const method = buf.readUInt16LE(at + 10);
      const size = buf.readUInt32LE(at + 20);
      const nameLength = buf.readUInt16LE(at + 28);
      const local = buf.readUInt32LE(at + 42);
      const name = buf.toString('utf8', at + 46, at + 46 + nameLength);
      at += 46 + nameLength + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
      if (!/^word\/media\/[^/]+\.(png|jpe?g)$/i.test(name)) continue;
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      images.push(method === 8 ? zlib.inflateRawSync(data, { maxOutputLength: MAX_DOCX_IMAGE_BYTES }) : data);
    }
  } catch {
    throw new VerificationError('unsupported_document');
  }
  return images;
}

/** The first Secure QR found in any of the files, for example on the back photo but not the front. */
export async function findSecureQrText(documents, password) {
  let failure;
  for (const document of documents) {
    try {
      return await extractSecureQrText(document, password);
    } catch (err) {
      // "a QR was there but it is the wrong kind" says more than "no QR"
      if (!failure || failure.code === 'qr_unreadable') failure = err;
    }
  }
  throw failure;
}

export async function extractSecureQrText(buf, password) {
  const type = sniffType(buf);
  if (!type) throw new VerificationError('unsupported_document');
  const seen = { anyQr: false };
  let text;
  if (type === 'pdf') {
    text = await scanPdf(buf, password, seen);
  } else if (type === 'docx') {
    for (const image of docxImages(buf)) {
      const kind = sniffType(image);
      if ((kind === 'png' || kind === 'jpeg') && pixelCount(image, kind) <= MAX_PIXELS) text = await scan(image, seen);
      if (text) break;
    }
  } else {
    if (pixelCount(buf, type) > MAX_PIXELS) throw new VerificationError('image_too_large');
    text = await scan(buf, seen);
  }
  if (!text) throw new VerificationError(seen.anyQr ? 'not_secure_qr' : 'qr_unreadable');
  return text;
}
