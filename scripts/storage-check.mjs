import { storeResume, readResume, removeResume } from '../src/lib/storage.mjs';
const source = Buffer.from('%PDF-1.4\n% Integrity synthetic connectivity test\n%%EOF');
const meta = await storeResume(
  new File([source], 'integrity-storage-check.pdf', { type: 'application/pdf' }),
);
try {
  const read = await readResume(meta);
  if (!source.equals(read)) throw new Error('Readback differs');
  console.log('Storage upload and readback verified:', meta.provider);
} finally {
  await removeResume(meta);
  console.log('Synthetic test file deleted.');
}
