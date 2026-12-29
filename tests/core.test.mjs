import test from 'node:test';
import assert from 'node:assert/strict';
import { safeCSV, normalizePhone, waLink, validateResume } from '../src/lib/security.mjs';
import { modules, fields } from '../src/lib/catalog.mjs';
import { validateData, jobOpen } from '../src/lib/records.mjs';
test('29 unique admin modules', () => {
  assert.equal(modules.length, 29);
  assert.equal(new Set(modules.map((x) => x.slug)).size, 29);
});
test('India phone and WhatsApp URL', () => {
  assert.equal(normalizePhone('+91 9876543210'), '9876543210');
  assert.equal(
    waLink('+919876543210', 'JEE Physics'),
    'https://wa.me/919876543210?text=JEE%20Physics',
  );
  assert.equal(waLink('bad'), null);
});
test('CSV formula neutralisation', () => {
  assert.equal(safeCSV('=1+1'), '"\'=1+1"');
  assert.equal(safeCSV('a"b'), '"a""b"');
});
test('resume format and size validation', () => {
  assert.equal(validateResume('test.pdf', Buffer.from('%PDF-1.7\n'), 'application/pdf'), 'pdf');
  assert.throws(() => validateResume('fake.pdf', Buffer.from('fake'), 'application/pdf'));
  assert.throws(() =>
    validateResume('large.pdf', Buffer.alloc(3 * 1024 * 1024 + 1), 'application/pdf'),
  );
});
test('public job publication and expiry', () => {
  assert.equal(
    jobOpen({ kind: 'job', status: 'published', data: { expiry: '2000-01-01' } }),
    false,
  );
  assert.equal(jobOpen({ kind: 'job', status: 'draft', data: {} }), false);
  assert.equal(jobOpen({ kind: 'job', status: 'published', data: {} }), true);
});
test('field validation rejects bad phone and subject', () => {
  assert.throws(() =>
    validateData('profile', {
      name: 'Test',
      mobile: '123',
      category: 'JEE Main & Advanced',
      subjects: ['Physics'],
      qualification: 'MSc',
    }),
  );
  assert.throws(() =>
    validateData('job', {
      title: 'Teacher',
      category: 'unlisted',
      subject: 'Physics',
      location: 'Delhi',
    }),
  );
});
