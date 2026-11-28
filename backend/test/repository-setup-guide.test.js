import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { allowedPath, isText, scanText } from '../../scripts/lib/repository-policy.mjs';
import { sourceFiles, verifySources } from '../../scripts/lib/source-files.mjs';

test('machine setup guide is included in reviewed source export', () => {
  const guide = readFileSync(new URL('../../MACHINE_SETUP.txt', import.meta.url), 'utf8');
  assert.equal(allowedPath('MACHINE_SETUP.txt'), true);
  assert.equal(isText('MACHINE_SETUP.txt'), true);
  assert.deepEqual(scanText('MACHINE_SETUP.txt', guide), []);
  assert.match(guide, /npm run setup/);
  assert.match(guide, /npm run db:deploy/);
  const root = mkdtempSync(join(tmpdir(), 'erp-setup-guide-'));
  try {
    mkdirSync(join(root, 'backend'));
    writeFileSync(join(root, 'MACHINE_SETUP.txt'), guide);
    writeFileSync(join(root, 'backend', '.env'), 'NOT_FOR_EXPORT');
    writeFileSync(join(root, 'private-notes.txt'), 'NOT_FOR_EXPORT');
    assert.deepEqual(sourceFiles(root), ['MACHINE_SETUP.txt']);
    assert.equal(verifySources(root, sourceFiles(root)), 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('allowing the setup guide does not permit other private text or data', () => {
  for (const path of ['backend/.env', 'backend/.env.mobile', 'credentials.txt', 'backend/src/private.txt', 'MACHINE_SETUP.txt.bak', 'specialized-seed-result.json', 'backups/MACHINE_SETUP.txt']) assert.equal(allowedPath(path), false, path);
  const sample = 'postgresql:' + '//' + 'real_user:' + 'unapproved_password' + '@localhost:5432/localdb';
  assert.equal(scanText('MACHINE_SETUP.txt', sample).length, 1);
});
