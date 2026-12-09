// The house rules' cases (dev/tools/repo-rules.mjs), the hook itself in a throwaway repo included. dev/check.mjs runs them.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flagsIn, newFlags, strayDocs } from '../tools/repo-rules.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { console.log(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); process.exit(1); } };
same('flags read', [...flagsIn("/[?&](gl=1|gpu=0)/.test(s); /[?&]nosw\b/; new URLSearchParams(location.search).get('room'); agentWants('sound')")], ['gl', 'gpu', 'nosw', 'room', 'sound']);
same('a new flag', newFlags([['js/x.js', '/[?&]zzz=1/']]), ['js/x.js: ?zzz']);
same('a known flag', newFlags([['js/x.js', '/[?&]gl=1/']]), []);
same('a new doc', strayDocs(['BOARD.md', 'docs/TO_TEST.md', 'CLAUDE.md', 'js/a.js']), ['BOARD.md', 'docs/TO_TEST.md']);
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-rules-')); process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) { /* gone */ } });
const env = { ...process.env }; for (const k of Object.keys(env)) if (/^GIT_|^CS_UNFENCE$/.test(k)) delete env[k];
const git = (...a) => spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: D, env, encoding: 'utf8' });
const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(D, f)), { recursive: true }); fs.writeFileSync(path.join(D, f), s); };
git('init', '-q'); for (const f of ['repo-rules.mjs', 'hide-windows.mjs']) put('dev/tools/' + f, fs.readFileSync(path.join(ROOT, 'dev/tools', f)));
put('dev/tools/repo-rules.json', JSON.stringify({ ...JSON.parse(fs.readFileSync(path.join(ROOT, 'dev/tools/repo-rules.json'), 'utf8')), fence: ['js/news.js'] })); // its own fence: the live list may be empty
execFileSync(process.execPath, [path.join(D, 'dev/tools/repo-rules.mjs'), '--install'], { cwd: D, env });
put('js/vee.js', 'a'); put('js/news.js', 'a'); git('add', '-A'); same('add -A with a fenced file', git('commit', '-qm', 'x').status, 1);
same('the same, by path', git('commit', '-qm', 'x', '--', 'js/vee.js').status, 0);
put('js/vee.js', '/[?&]zzz=1/'); same('a new flag committed', git('commit', '-qm', 'x', '--', 'js/vee.js').status, 1);
console.log('ok');
