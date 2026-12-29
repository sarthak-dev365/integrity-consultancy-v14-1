// Driver messages can include complete SQL and bound personal information.
// Keep only a fixed classification, without attaching the original error/cause.
export function safeDatabaseError(error) {
  const seen = new Set();
  let conflict = null;
  for (let e = error; e && typeof e === 'object' && !seen.has(e) && seen.size < 12; e = e.cause) {
    seen.add(e);
    const code = String(e.code || '');
    const sqliteUnique = code.startsWith('ERR_SQLITE') &&
      ([1555, 2067].includes(Number(e.errcode)) || /^UNIQUE constraint failed:/i.test(String(e.message || '')));
    if (code === '23505' || sqliteUnique) {
      const constraint = typeof e.constraint === 'string' ? e.constraint : '';
      const sqliteMessage = sqliteUnique ? String(e.message || '') : '';
      if (constraint === 'ic_profile_owner' || /^UNIQUE constraint failed: ic_records\.owner_id$/i.test(sqliteMessage))
        conflict = 'profile-owner';
      else if (constraint === 'ic_records_unique_key_key' || /^UNIQUE constraint failed: ic_records\.unique_key$/i.test(sqliteMessage))
        conflict = 'record-key';
      else conflict = 'unique';
      break;
    }
  }
  if (conflict) return Object.assign(new Error('Database duplicate key conflict.'), {code:'IC_DB_CONFLICT',status:409,conflict});
  return Object.assign(new Error('Database operation could not be completed.'), {code:'IC_DB_UNAVAILABLE',status:503});
}
