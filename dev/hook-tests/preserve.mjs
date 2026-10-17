#!/usr/bin/env node
// Dev-only: dev/tools/preserve.mjs against a made-up home folder, one fixture for each thing the 2026-10-15 move had to gather by hand
// (590c5bf): a clip in ~/Movies/CounterstanceRefs, a Photos-library original a chat named with @"...", a non-YouTube link, a Codex chat.
// And what it must leave alone: another Photos original no chat named, a link from another session's message or a tool's output,
// localhost, and a Codex chat run in another folder. Runs --dry only (nothing written, nothing committed). dev/check.mjs runs it.
import { spawnSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // (the copy under test: check.mjs's snapshot, or the checkout)
const ROOT = process.env.CS_SNAPSHOT_OF || HERE; // (the checkout preserve.mjs looks at, so the fixtures' project folder is named for it)
const HOME = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cs-preserve-home-')));
process.on('exit', () => { try { fs.rmSync(HOME, { recursive: true, force: true }); } catch (e) { /* gone already */ } });
const put = (rel, data) => { const p = path.join(HOME, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); return p; };
const rnd = () => crypto.randomBytes(256); // (new bytes every run: never already in the repo)
const jl = (...rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

put('Movies/CounterstanceRefs/fixture/clip.mov', rnd());
const pic = put('Pictures/Photos Library.photoslibrary/originals/0/FIXTURE-NAMED.heic', rnd());
put('Pictures/Photos Library.photoslibrary/originals/1/FIXTURE-UNNAMED.heic', rnd());
const proj = path.join('.claude', 'projects', path.resolve(ROOT).replace(/[\/.]/g, '-').replace(/[^A-Za-z0-9-]/g, '-'));
const chat = put(path.join(proj, 'f1x7u4e0-0000-0000-0000-000000000000.jsonl'), jl(
  { type: 'user', origin: { kind: 'human' }, timestamp: '2026-10-15T10:00:00Z', message: { role: 'user', content: `the wife's page @"${pic}" and https://github.com/fixture-org/fixture-repo. also http://localhost:8765/#arcade` } },
  { type: 'user', origin: { kind: 'peer' }, isMeta: true, timestamp: '2026-10-15T10:01:00Z', message: { role: 'user', content: 'from a session: https://peer.fixture.test/no' } },
  { type: 'user', toolUseResult: {}, timestamp: '2026-10-15T10:02:00Z', message: { role: 'user', content: [{ type: 'text', text: 'tool says https://tool.fixture.test/no' }] } }));
const img = rnd().toString('base64');
put('.codex/sessions/2026/10/15/rollout-2026-10-15T10-00-00-c0dexf1x-0000-0000-0000-000000000000.jsonl', jl(
  { type: 'session_meta', payload: { id: 'c0dexf1x-0000-0000-0000-000000000000', cwd: path.resolve(ROOT) } },
  { type: 'response_item', timestamp: '2026-10-15T11:00:00Z', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '<environment_context>https://env.fixture.test/no</environment_context>' }] } },
  { type: 'response_item', timestamp: '2026-10-15T11:01:00Z', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'codex ref https://codex.fixture.test/yes' }, { type: 'input_image', image_url: `data:image/png;base64,${img}` }] } }));
put('.codex/sessions/2026/10/15/rollout-2026-10-15T12-00-00-0the4f1x-0000-0000-0000-000000000000.jsonl', jl(
  { type: 'session_meta', payload: { id: '0the4f1x-0000-0000-0000-000000000000', cwd: '/elsewhere' } },
  { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'https://other-folder.fixture.test/no' }] } }));

// (GIT_CONFIG_GLOBAL: the fixture HOME hid ~/.gitconfig, where Git LFS's filters live; under safe-commit's private index, which has no
// stat cache, git rehashed every file in dev/refs without the clean filter and called all of them modified: the check failed on every
// commit, 2026-10-17. The fixture HOME is for the chats; git's own config stays the real one.)
const run = (...a) => { const r = spawnSync(process.execPath, [path.join(HERE, 'dev', 'tools', 'preserve.mjs'), '--dry', ...a], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, HOME, USERPROFILE: HOME, GIT_CONFIG_GLOBAL: process.env.GIT_CONFIG_GLOBAL || path.join(os.homedir(), '.gitconfig') }, timeout: 120000 }); return (r.stdout || '') + (r.stderr || ''); };
const all = run(), one = run('--session', chat);
const bad = [];
const want = (out, what, re) => { if (!re.test(out)) bad.push(`missed ${what}`); };
const never = (out, what, re) => { if (re.test(out)) bad.push(`took ${what}`); };
want(all, 'the clip', /\+ dev\/refs\/clips\/fixture\/clip\.mov ← ~\/Movies\/CounterstanceRefs\/fixture\/clip\.mov/);
want(all, 'the named Photos original', /\+ dev\/refs\/chat\/2026-10-15-f1x7u4e0-[^/]+\/FIXTURE-NAMED\.heic ←/);
want(all, 'the github link', /https:\/\/github\.com\/fixture-org\/fixture-repo ·/);
want(all, "the Codex chat's link", /https:\/\/codex\.fixture\.test\/yes ·/);
want(all, "the Codex chat's image", /chats: .*; 1 pasted image\(s\) and 1 named file\(s\)/);
want(one, 'the named file in --session', /FIXTURE-NAMED\.heic ←/);
never(one, 'the clips folder in --session', /dev\/refs\/clips\/fixture/);
for (const [what, re] of [['the unnamed Photos original', /FIXTURE-UNNAMED/], ["another session's link", /peer\.fixture/], ["a tool's output", /tool\.fixture/],
  ['localhost', /localhost:8765/], ["Codex's own context", /env\.fixture/], ['a Codex chat from another folder', /other-folder/], ['anything written', /^(?!\(dry run)[^\n]*\bwent\b/m]]) never(all, what, re);
if (bad.length) { console.log(all + '\n--- --session:\n' + one); console.log(`FAIL ${bad.length}: ${bad.join('; ')}`); process.exit(1); }
console.log('preserve fixtures: clip, named Photos original, any link, Codex chat all caught; unnamed photos, other sessions, tool output, localhost and other folders left alone');
