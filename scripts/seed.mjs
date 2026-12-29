import { query } from '../src/lib/db.mjs';
import { categoryOptions, subjects } from '../src/lib/catalog.mjs';
import { randomUUID } from 'node:crypto';
export async function seedReferenceCatalog() {
  const now = new Date().toISOString();
  for (const [kind, values] of [
    ['category', categoryOptions],
    ['subject', subjects],
  ]) {
    for (const title of values) {
      await query(
        'INSERT INTO ic_records(id,kind,unique_key,title,status,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(unique_key) DO NOTHING',
        [
          randomUUID(),
          kind,
          'catalog:' + kind + ':' + title,
          title,
          'published',
          JSON.stringify({ title, description: '' }),
          now,
          now,
        ],
      );
    }
  }
}
