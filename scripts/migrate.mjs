import { seedReferenceCatalog } from './seed.mjs';
import { getAuth } from '../src/lib/auth.mjs';
import { getMigrations } from 'better-auth/db/migration';
import { getPool, initDomain, isLocal } from '../src/lib/db.mjs';
if (!isLocal() && process.env.DATABASE_URL_UNPOOLED)
  process.env.DATABASE_URL = process.env.DATABASE_URL_UNPOOLED;
const auth = getAuth();
const migration = await getMigrations(auth.options);
await migration.runMigrations();
await initDomain();
await seedReferenceCatalog();
console.log('Authentication and recruitment database initialized.');
const pool = getPool();
if (!isLocal()) await pool.end();
else pool.close();
