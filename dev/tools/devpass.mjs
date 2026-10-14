// Dev-only: sets the password that unlocks the making tools on the public site (util.js DevGate, 2026-10-13).
//   node dev/tools/devpass.mjs "<new password>"     writes its SHA-256 into js/util.js (the password itself is never stored)
// Devices unlocked with the old password lock again on the next load. Then build, commit and push as usual.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const pass = process.argv[2]; if (!pass) { console.error('usage: node dev/tools/devpass.mjs "<new password>"'); process.exit(1); }
const file = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'js', 'util.js'), src = readFileSync(file, 'utf8');
const re = /const DEV_PASS = '[0-9a-f]{64}';/; if (!re.test(src)) { console.error('DEV_PASS not found in js/util.js'); process.exit(1); }
writeFileSync(file, src.replace(re, `const DEV_PASS = '${createHash('sha256').update(pass).digest('hex')}';`));
console.log('js/util.js: the developer password changed');
