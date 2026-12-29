import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('custom CSS entry point imports existing section styles', () => {
  const entry = read('../src/app/globals.css');
  const imports = [...entry.matchAll(/@import\s+['"]([^'"]+)['"];/g)];
  assert.ok(imports.length >= 20);
  for (const match of imports) assert.ok(existsSync(resolve('src/app', match[1])), match[1]);
  assert.doesNotMatch(entry, /tailwindcss/);
});

test('public header and navigation contain no admin login links', () => {
  const nav = read('../src/components/layout/navigation.jsx');
  const header = read('../src/components/layout/header.jsx');
  const footer = read('../src/components/layout/footer.jsx');
  for (const source of [nav, header, footer]) assert.doesNotMatch(source, /href\s*=\s*["']\/admin/);
  assert.ok(existsSync('src/app/admin/login/page.jsx'));
});
