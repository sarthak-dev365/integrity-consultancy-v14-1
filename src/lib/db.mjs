import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { sql } from 'drizzle-orm';
import { safeDatabaseError } from './database-errors.mjs';

export const isLocal = () =>
  process.env.IC_MODE === 'local' &&
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(process.env.APP_URL || '');
const globalDB = globalThis;
export function getPool() {
  if (globalDB.__icPool) return globalDB.__icPool;
  if (isLocal()) {
    mkdirSync(resolve('.private'), { recursive: true });
    const db = new DatabaseSync(resolve('.private/integrity.sqlite'));
    db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    return (globalDB.__icPool = db);
  }
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL or run npm run setup.');
  return (globalDB.__icPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }));
}
export async function query(statement, values = []) {
  try {
    const pool = getPool();
    if (isLocal()) {
      const p = pool.prepare(statement);
      if (/^\s*(SELECT|WITH|PRAGMA)/i.test(statement) || /\bRETURNING\b/i.test(statement))
        return p.all(...values);
      p.run(...values);
      return [];
    }
    const chunks = statement.split('?');
    if (chunks.length !== values.length + 1) throw new Error('SQL parameter mismatch');
    const parts = [];
    chunks.forEach((chunk, i) => {
      parts.push(sql.raw(chunk));
      if (i < values.length) parts.push(sql`${values[i]}`);
    });
    const result = await drizzle(pool).execute(sql.join(parts, sql.raw('')));
    return result.rows;
  } catch (error) {
    throw safeDatabaseError(error);
  }
}
export const schema = [
  `CREATE TABLE IF NOT EXISTS ic_upload_tickets (id TEXT PRIMARY KEY, actor TEXT NOT NULL, purpose TEXT NOT NULL, payload TEXT NOT NULL, expires_at TEXT NOT NULL, state TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS ic_upload_expiry ON ic_upload_tickets(expires_at,state)`,

  `CREATE TABLE IF NOT EXISTS ic_page_metrics (day TEXT NOT NULL, path TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,path))`,
  `CREATE TABLE IF NOT EXISTS ic_monitor_samples (id TEXT PRIMARY KEY, checked_at TEXT NOT NULL, latency_ms INTEGER NOT NULL, status TEXT NOT NULL)`,

  `CREATE TABLE IF NOT EXISTS ic_site_state (id TEXT PRIMARY KEY, draft TEXT NOT NULL, published TEXT NOT NULL, draft_rev INTEGER NOT NULL, published_rev INTEGER NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ic_site_versions (id TEXT PRIMARY KEY, revision INTEGER NOT NULL UNIQUE, config TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ic_site_media (id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ic_records (id TEXT PRIMARY KEY, kind TEXT NOT NULL, owner_id TEXT, related_id TEXT, unique_key TEXT UNIQUE, title TEXT NOT NULL, status TEXT NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT)`,
  `CREATE INDEX IF NOT EXISTS ic_kind_status ON ic_records(kind,status,deleted_at)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS ic_profile_owner ON ic_records(owner_id) WHERE kind='profile'`,
  `CREATE INDEX IF NOT EXISTS ic_owner_kind ON ic_records(owner_id,kind)`,
  `CREATE INDEX IF NOT EXISTS ic_related ON ic_records(related_id)`,
  `CREATE TABLE IF NOT EXISTS ic_audit (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ic_rate_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL)`,
];
export async function initDomain() {
  for (const statement of schema) await query(statement);
}
