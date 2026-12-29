import {isObjectProvider,storageVariables,validateObjectConfiguration} from '../src/lib/object-storage.mjs';
import {assertFastConfig} from '../src/lib/fast-resume.mjs';
const required = [
  'APP_URL',
  'AUTH_SECRET',
  'DATABASE_URL',
  'DATABASE_URL_UNPOOLED',
  'STORAGE_PROVIDER',
  'SMTP_URL',
  'EMAIL_FROM',
];
if(process.env.MALWARE_SCAN_MODE!=='local-queue')required.push('MALWARE_SCAN_URL','MALWARE_SCAN_TOKEN');
required.push(...storageVariables(process.env.STORAGE_PROVIDER));
const missing = required.filter((k) => !process.env[k]);
if(process.env.MALWARE_SCAN_MODE==='local-queue'&&(process.env.IC_MODE!=='production'||process.env.STORAGE_PROVIDER!=='b2'||process.env.MALWARE_SCAN_URL||process.env.MALWARE_SCAN_TOKEN))missing.push('Queued mode requires production B2 and no scanner URL/token on the cloud host');
if(process.env.MALWARE_SCAN_MODE&&!['https','local-queue'].includes(process.env.MALWARE_SCAN_MODE))missing.push('MALWARE_SCAN_MODE');
if (process.env.MALWARE_SCAN_URL && !process.env.MALWARE_SCAN_URL.startsWith('https://'))
  missing.push('MALWARE_SCAN_URL (HTTPS required)');
if (process.env.IC_MODE === 'local') missing.push('IC_MODE (set to production)');
if (process.env.APP_URL && !process.env.APP_URL.startsWith('https://'))
  missing.push('APP_URL (HTTPS required)');
if ((process.env.AUTH_SECRET || '').length < 32) missing.push('AUTH_SECRET (32+ characters)');
if (!isObjectProvider(process.env.STORAGE_PROVIDER))
  missing.push('STORAGE_PROVIDER (r2 or b2 required)');
else if (storageVariables(process.env.STORAGE_PROVIDER).every(k=>process.env[k])) {
  try { validateObjectConfiguration(process.env.STORAGE_PROVIDER); }
  catch { missing.push('Private storage endpoint/region/bucket configuration'); }
}
try{assertFastConfig();}catch{missing.push('FACULTY_RESUME_MODE');}
if (missing.length) {
  console.error('Missing/invalid production configuration:', [...new Set(missing)].join(', '));
  process.exitCode = 1;
} else
  console.log(
    'Required variable names are configured. This does NOT verify live connections, folder permissions or production security.',
  );
