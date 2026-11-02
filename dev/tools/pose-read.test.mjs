'use strict';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { R, clipInfo } from './pose-lib.mjs';

test('the real animation registry lists clips despite its arrays of parries', () => {
  const output = execFileSync(process.execPath, [fileURLToPath(new URL('./pose-read.mjs', import.meta.url)), '--list'], { encoding: 'utf8', windowsHide: true });
  assert.match(output, /slash1 \([\d.]+ s, vee\)/);
  assert.match(output, /releaseOut \([\d.]+ s, vee\)/);
  assert.match(output, /poses \(\d+\):.*STANCE/);
  for (const [name, value] of Object.entries(R.A)) if (Array.isArray(value)) {
    assert.ok(!output.includes(name + ' ('), `${name} is a group, not one clip`);
    assert.throws(() => clipInfo(name), /no clip/);
  }
  assert.ok(clipInfo('releaseOut').c.dur > 0);
});
