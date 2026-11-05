#!/usr/bin/env node
// Dev-only: dev/tools/resync.mjs against a made-up origin and two machines (2026-10-16: the Mac's 232ca36 committed its older copy of
// dev/check.mjs whole and reverted the Windows fix 86cc33b had pushed, because resync left the file alone as "someone's work").
// One machine pushes changes to three files; the other has uncommitted edits in them: lines apart (merged, both kept), the same line
// (git's markers, and safe-commit refuses the file), and a file origin never touched (left alone). dev/check.mjs runs it.
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cs-resync-')));
process.on('exit', () => { try { fs.rmSync(T, { recursive: true, force: true }); } catch (e) { /* gone already */ } });
const ENV = { ...process.env, GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'f@x', GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'f@x', GIT_CONFIG_NOSYSTEM: '1' };
// never the caller's git: run by safe-commit --check, GIT_INDEX_FILE pointed at its private index, and the fixture's files (apart.js)
// landed in the real commit, whose write-tree then failed on the fixture's objects (2026-10-16: every checked commit refused)
for (const k of Object.keys(ENV)) if (/^GIT_(INDEX_FILE|DIR|WORK_TREE|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|COMMON_DIR|PREFIX)$/.test(k)) delete ENV[k];
const git = (cwd, ...a) => execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'init.defaultBranch=main', ...a], { cwd, env: ENV, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const lines = (tag) => Array.from({ length: 12 }, (_, i) => `line ${i + 1}${tag[i + 1] || ''}`).join('\n') + '\n';
const put = (dir, f, s) => fs.writeFileSync(path.join(dir, f), s);
const read = (dir, f) => fs.readFileSync(path.join(dir, f), 'utf8');

const O = path.join(T, 'origin.git'), A = path.join(T, 'here'), B = path.join(T, 'there');
git(T, 'init', '-q', '--bare', O);
git(T, 'clone', '-q', O, A);
fs.mkdirSync(path.join(A, 'dev', 'tools'), { recursive: true });
for (const t of ['resync.mjs', 'safe-commit.mjs', 'hide-windows.mjs', 'landing-live.mjs']) fs.copyFileSync(path.join(ROOT, 'dev', 'tools', t), path.join(A, 'dev', 'tools', t));
for (const f of ['apart.js', 'same.js', 'untouched.js']) put(A, f, lines({}));
git(A, 'add', '-A'); git(A, 'commit', '-qm', 'base'); git(A, 'push', '-q', 'origin', 'HEAD:main');
git(T, 'clone', '-q', O, B);
put(B, 'apart.js', lines({ 2: ' (origin)' })); put(B, 'same.js', lines({ 5: ' (origin)' }));
git(B, 'commit', '-qam', 'the other machine'); git(B, 'push', '-q', 'origin', 'HEAD:main');
put(A, 'apart.js', lines({ 10: ' (here)' })); put(A, 'same.js', lines({ 5: ' (here)' })); put(A, 'untouched.js', lines({ 7: ' (here)' }));

const r = spawnSync(process.execPath, [path.join(A, 'dev', 'tools', 'resync.mjs')], { cwd: A, env: ENV, encoding: 'utf8' });
const out = r.stdout + r.stderr, bad = [];
if (r.status !== 0) bad.push(`resync exited ${r.status}`);
if (!/line 2 \(origin\)/.test(read(A, 'apart.js')) || !/line 10 \(here\)/.test(read(A, 'apart.js'))) bad.push('lines apart not merged with both kept');
if (!/^merged origin's changes .*apart\.js/m.test(out)) bad.push('the merge not reported');
if (!/^<{7} /m.test(read(A, 'same.js')) || !/line 5 \(origin\)/.test(read(A, 'same.js')) || !/line 5 \(here\)/.test(read(A, 'same.js'))) bad.push('the same line not marked as a conflict with both sides');
if (!/^CONFLICT: .*same\.js/m.test(out)) bad.push('the conflict not reported');
if (read(A, 'untouched.js') !== lines({ 7: ' (here)' }) || !/left alone, .*untouched\.js/.test(out)) bad.push('a file origin never touched was not left alone');
put(A, 'msg.txt', 'fixture\n');
const sc = spawnSync(process.execPath, [path.join(A, 'dev', 'tools', 'safe-commit.mjs'), '--msg', path.join(A, 'msg.txt'), 'same.js'], { cwd: A, env: ENV, encoding: 'utf8' });
if (sc.status === 0 || !/conflict markers/.test(sc.stderr)) bad.push(`safe-commit didn't refuse the marked file (exit ${sc.status})`);
if (git(A, 'rev-parse', 'HEAD') !== git(A, 'rev-parse', 'origin/main')) bad.push('a commit was made');
if (bad.length) { console.log(out + '\n--- safe-commit:\n' + sc.stdout + sc.stderr); console.log(`FAIL ${bad.length}: ${bad.join('; ')}`); process.exit(1); }
console.log('resync fixtures: lines apart merged (both kept), the same line marked and refused by safe-commit, an untouched file left alone');
