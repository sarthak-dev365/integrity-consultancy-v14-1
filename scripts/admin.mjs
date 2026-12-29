import { input, password, confirm } from '@inquirer/prompts';
import { getAuth } from '../src/lib/auth.mjs';
import { query, getPool, isLocal } from '../src/lib/db.mjs';
try {
  const name = (
    await input({
      message: 'Administrator name:',
      validate: (v) => Boolean(v.trim()) || 'Name required',
    })
  ).trim();
  const email = (
    await input({
      message: 'Administrator email:',
      validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Valid email required',
    })
  )
    .trim()
    .toLowerCase();
  const secret = await password({
    message: 'Strong password (minimum 12 characters):',
    mask: '*',
    validate: (v) => (v.length >= 12 && v.length <= 128) || 'Use 12–128 characters.',
  });
  const check = await password({ message: 'Confirm password:', mask: '*' });
  if (secret !== check) throw new Error('Passwords do not match.');
  if (!(await confirm({ message: 'Create this administrator?', default: false })))
    throw new Error('Cancelled.');
  const existing = await query('SELECT id FROM "user" WHERE email=?', [email]);
  if (existing.length) throw new Error('Account already exists; refusing to elevate it.');
  const result = await getAuth().api.signUpEmail({ body: { name, email, password: secret } });
  await query('UPDATE "user" SET role=? WHERE id=?', ['admin', result.user.id]);
  console.log('Administrator created. Sign in at /admin-login.');
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  const pool = getPool();
  if (isLocal()) pool.close();
  else await pool.end();
}
