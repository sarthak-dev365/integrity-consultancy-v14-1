import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { getPool, isLocal } from '../src/lib/db.mjs';
if (!isLocal())
  throw new Error(
    'For Neon PostgreSQL use the secure pg_dump runbook, not the local SQLite backup.',
  );
mkdirSync('.private/backups', { recursive: true });
const dest = resolve(
  '.private/backups/integrity-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite',
);
const db = getPool();
db.prepare('VACUUM INTO ?').run(dest);
db.close();
console.log('Private local database snapshot created:', dest);
console.log('Back up .private/documents separately and test restore in an isolated workspace.');
