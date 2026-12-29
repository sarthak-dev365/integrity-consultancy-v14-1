import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
if (!existsSync('.env.local')) {
  const env = readFileSync('.env.example', 'utf8').replace(
    /^AUTH_SECRET=$/m,
    'AUTH_SECRET=' + randomBytes(48).toString('base64url'),
  );
  writeFileSync('.env.local', env, { flag: 'wx' });
  console.log('Created private local .env.local.');
}
const result = spawnSync(process.execPath, ['--env-file=.env.local', 'scripts/migrate.mjs'], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
