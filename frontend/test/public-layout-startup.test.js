import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/features/public/layouts/PublicLayout.jsx', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app/App.jsx', import.meta.url), 'utf8');

test('public layout default export resolves to the actual declared layout component', () => {
  assert.match(source, /export\s+function\s+PublicLayout\s*\(/);
  assert.match(source, /export\s+default\s+PublicLayout\s*;/);
  assert.doesNotMatch(source, /export\s+default\s+Layout\s*;/);
});

test('application root imports the named public layout and mounts it around public routes', () => {
  assert.match(app, /import\s*\{\s*PublicLayout\s*\}\s*from\s*["']\.\.\/features\/public\/layouts\/PublicLayout["']/);
  assert.match(app, /<Route\s+element=\{<PublicLayout\s*\/>\}/);
});
