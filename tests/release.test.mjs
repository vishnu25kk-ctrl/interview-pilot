import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {stamped} from '../scripts/stamp.mjs';

const root = new URL('../', import.meta.url);

test('every browser script parses, including app.js, which no other test loads', () => {
  for (const file of readdirSync(new URL('js', root))) {
    const {status, stderr} = spawnSync(process.execPath, ['--check', fileURLToPath(new URL('js/' + file, root))], {encoding:'utf8'});
    assert.equal(status, 0, file + '\n' + stderr);
  }
});

test('index.html carries the version stamp of the current files (run "npm run stamp")', () => {
  assert.equal(readFileSync(new URL('index.html', root), 'utf8').replaceAll('\r\n', '\n'), stamped());
});
