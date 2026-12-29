import { createHash } from 'node:crypto';
export const clean = (v, max = 300) =>
  String(v ?? '')
    .trim()
    .slice(0, max);
export const slug = (v) =>
  String(v)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const safeCSV = (v) =>
  '"' +
  (/^[\s]*[=+\-@\t\r]/.test(String(v ?? '')) ? "'" : '') +
  String(v ?? '').replaceAll('"', '""') +
  '"';
export const normalizePhone = (v) =>
  String(v ?? '')
    .replace(/\D/g, '')
    .replace(/^91(?=\d{10}$)/, '');
export const waLink = (number, message = '') => {
  let n = String(number || '').replace(/\D/g, '');
  if (/^[6-9]\d{9}$/.test(n)) n = '91' + n;
  return /^\d{10,15}$/.test(n)
    ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(message)
    : null;
};
export const waShare = (message) => 'https://wa.me/?text=' + encodeURIComponent(message);
export const checksum = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function assertOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin || origin !== new URL(process.env.APP_URL).origin)
    throw Object.assign(new Error('Request origin not allowed'), { status: 403 });
}
export function validateResume(name, bytes, mime, maxBytes = 3 * 1024 * 1024) {
  if (bytes.length === 0 || bytes.length > maxBytes)
    throw new Error('Resume exceeds the permitted file size.');
  const ext = String(name).toLowerCase().split('.').pop();
  const pdf =
    ext === 'pdf' &&
    bytes.subarray(0, 5).toString() === '%PDF-' &&
    (!mime || mime === 'application/pdf' || mime === 'application/octet-stream');
  const doc =
    ext === 'doc' &&
    bytes.subarray(0, 8).toString('hex') === 'd0cf11e0a1b11ae1' &&
    (!mime || ['application/msword', 'application/octet-stream'].includes(mime));
  const docx =
    ext === 'docx' &&
    bytes.subarray(0, 4).toString('hex') === '504b0304' &&
    bytes.includes(Buffer.from('[Content_Types].xml')) &&
    bytes.includes(Buffer.from('word/document.xml')) &&
    (!mime ||
      [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/octet-stream',
      ].includes(mime));
  if (!(pdf || doc || docx)) throw new Error('Upload a valid PDF, DOC or DOCX document.');
  return ext;
}
