// Dev-only: the one-command check (CS-052, the research's "tests before deploy"). Not shipped.
//   npm install            (once: three r170 for the tools, so no CDN is needed; node_modules is git-ignored)
//   node dev/check.mjs     syntax, the build, then the game booted headless in Chromium and every check in dev/checks.js
// Options:  --only a,b   run only these checks · --changed [js/x.js,...]   only the checks the changed files are read by (dev/tools/impact.mjs) · --perf   add the performance check (draws frames: a few minutes headless)
//           --shots   save frames to dev/shots/check_*.png · --bench   add the defence benchmark (slow) · --seed N   the seed
//           for Math.random (default 1) · --headed   show the browser · --save-baseline   keep this run's numbers (below)
//           --webkit   in WebKit, Safari's engine (the iPhone's), instead of Chromium (dev/headless.mjs)
//           --snapshot   run on a frozen copy of the index (HEAD + staged), so other sessions' edits can't change the tree under the check
//           --jobs N   page checks and co-op scripts N at a time (default half the cores, at most 6; CS_CHECK_JOBS too) · --serial   one at a time
// Writes dev/shots/check.json (every result, the performance numbers) and exits 1 if anything failed.
// Why it exists (2026-10-01): every check used to need a browser tab and a hand pasting into its console, and a cloud
// session can't reach jsDelivr at all, so the game never booted there. This serves three from node_modules instead,
// runs the same harness (dev/harness.js, dev/drive.js), and gives the same answer on every machine.
import './tools/hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync } from 'child_process';
import { open, ENGINE, SLACK } from './headless.mjs';
import { load as loadNow } from './tools/load.mjs';
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'dev', 'shots');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const flag = (k) => process.argv.includes(k);
// --changed [js/a.js,js/b.js] (HQ, 2026-11-02, FB-1205): the static checks, then every page check and co-op script the changed files are read by
// (dev/tools/impact.mjs, derived on each run); no list: what's changed on disk against HEAD. For the reruns between landings: the landing's
// whole check stays the proof
const CHANGED = flag('--changed') ? await (async () => { const I = await import('./tools/impact.mjs'), v = arg('--changed'), files = typeof v === 'string' && !v.startsWith('--') ? v.split(',') : I.changedFiles(ROOT), p = I.pick(files, ROOT);
  console.log(`--changed: ${files.join(', ') || '(nothing changed against HEAD)'}\n  ${p.why.join('\n  ') || '-'}\n  ${p.checks.length} of ${p.of} page checks, ${p.coop.length} co-op scripts${p.coop.length ? ': ' + p.coop.join(', ') : ''}`); return p; })() : null;
const ONLY = CHANGED ? CHANGED.checks.join(',') || '-' : arg('--only', null), SEED = +arg('--seed', 1);
// --part 2/3 runs the second third of the page checks, --part coop only the co-op scripts (--part coop=town,prologue: just those), --part pencil one isolated check: CI splits the suite so no one browser runs for 15 minutes on an 8 GB runner (CS-152, 2026-10-25)
const ISOLATE = ['pencil']; // (page checks that draw frames through the composer: alone in a part of their own, the runner's 8 GB cannot hold them and the rest, CS-152)
const PART = arg('--part', null), PARTS = PART && /^(\d+)\/(\d+)$/.exec(PART);
// 0. --snapshot (2026-10-12): the check on a frozen copy of the index (HEAD plus what's staged), in a temp directory, never on a tree another
// session is editing (two passes on 10-12 skipped the check for that reason; a reviewer ran it in a copy and it passed). Stage what the pass
// changed, run this, commit. The copy borrows node_modules and the baselines; its check.json comes back here for the digest.
if (flag('--snapshot')) {
  const os = await import('os'); const { spawnSync } = await import('child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-snapshot-'));
  // (gone on every way out, a timeout's kill or a failed copy too: left-behind copies of the tree filled the disk, 2026-10-15)
  process.on('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* gone already */ } });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(130));
  const tree = execFileSync('git', ['write-tree'], { cwd: ROOT }).toString().trim();
  execFileSync('sh', ['-c', `git archive ${tree} | (cd "$D" && tar -x)`], { cwd: ROOT, env: { ...process.env, D: dir } }); // (cd, not tar -C: GNU tar on Windows reads C:\ as a remote host, 2026-10-15)
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  const gitdir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { cwd: ROOT }).toString().trim();
  fs.writeFileSync(path.join(dir, '.git'), 'gitdir: ' + gitdir + '\n'); // a worktree's .git is a file; resolve it so the snapshot can read the build id (CS-234)
  fs.mkdirSync(path.join(dir, 'dev', 'shots'), { recursive: true });
  for (const f of ['baseline.json']) if (fs.existsSync(path.join(ROOT, 'dev', f))) fs.copyFileSync(path.join(ROOT, 'dev', f), path.join(dir, 'dev', f));
  console.log(`snapshot: the index (tree ${tree.slice(0, 7)}) in ${dir}`);
  const r = spawnSync(process.execPath, [path.join(dir, 'dev', 'check.mjs'), ...process.argv.slice(2).filter((a) => a !== '--snapshot')], { cwd: dir, stdio: 'inherit', env: { ...process.env, CS_SNAPSHOT_OF: ROOT } });
  try { fs.mkdirSync(SHOTS, { recursive: true }); fs.copyFileSync(path.join(dir, 'dev', 'shots', 'check.json'), path.join(SHOTS, 'check.json')); } catch (e) { /* no result to bring back */ }
  fs.rmSync(dir, { recursive: true, force: true });
  process.exit(r.status ?? 1);
}
const t0 = Date.now(), results = [];
const say = (ok, name, detail = '', ms = 0) => { results.push({ name, ok, detail, ms }); console.log(`${ok === true ? 'PASS' : ok === 'warn' ? 'WARN' : 'FAIL'}  ${name.padEnd(26)} ${detail}${ms ? `  (${(ms / 1000).toFixed(1)} s)` : ''}`); };

// 1. syntax: every game script (classic scripts, so node --check reads them as they run)
const jsFiles = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
const bad = [];
for (const f of jsFiles) { try { execFileSync(process.execPath, ['--check', path.join(ROOT, 'js', f)], { stdio: 'pipe' }); } catch (e) { bad.push(f + ': ' + String(e.stderr).split('\n').slice(0, 4).join(' ')); } }
say(!bad.length, 'syntax', bad.length ? bad.join(' | ') : `${jsFiles.length} files`);

// 2. the boot list: every js/ file is loaded by index.html (a new file left out of the list never runs)
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const listed = JSON.parse(html.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const imported = [...html.matchAll(/import\(['"]\.\/js\/([^'"]+)\.js['"]\)/g)].map((m) => m[1]);
const viaModules = fs.readdirSync(path.join(ROOT, 'js', 'webgpu')).filter((f) => f.endsWith('.js')).flatMap((f) => [...fs.readFileSync(path.join(ROOT, 'js', 'webgpu', f), 'utf8').matchAll(/from ['"]\.\.\/([\w-]+)\.js['"]/g)].map((m) => m[1])); // (a module the renderer's own imports: js/inert.js)
const bootFiles = [...listed, ...imported, ...viaModules];
const classicFiles = [...jsFiles, ...fs.readdirSync(path.join(ROOT, 'js', 'plans')).filter((f) => f.endsWith('.js')).map((f) => 'plans/' + f)];
const missing = classicFiles.map((f) => f.slice(0, -3)).filter((f) => !bootFiles.includes(f));
const gone = bootFiles.filter((f) => !fs.existsSync(path.join(ROOT, 'js', f + '.js')));
say(!missing.length && !gone.length, 'boot list', missing.length || gone.length ? `not loaded: ${missing.join(', ') || '-'} · listed but missing: ${gone.join(', ') || '-'}` : `${listed.length} scripts in order`);

// 2b. one name, one definition: a pose, clip or attack assigned in two files (A.X = ..., ATTACKS.X = ...) means the later file
// silently replaces the earlier one for everyone (Clyde's A.G_AIM replaced the enemy gunner's rifle aim, 2026-10-02)
{ const seen = {}, twice = [];
  for (const f of jsFiles) for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/(?:^|[^.\w])((?:A|ATTACKS)\.\w+) = /gm)) { const k = m[1]; if (seen[k] && seen[k] !== f) twice.push(`${k} (${seen[k]}, ${f})`); else seen[k] = f; }
  say(!twice.length, 'names', twice.length ? 'defined in two files: ' + twice.join(', ') : `${Object.keys(seen).length} poses, clips and attacks, each defined once`); }

// 3. the single-file build still builds (into a temp copy: the check never touches dist/)
try {
  const out = execFileSync(process.execPath, [path.join(ROOT, 'tools', 'build.mjs')], { stdio: 'pipe', env: { ...process.env, CS_BUILD_OUT: path.join(SHOTS, 'check_build.html') } }).toString().trim();
  // every name the build hands the page (its expose list) must still exist: a name removed from js/ broke the single file at start
  // (GUN_FORMS, 2026-10-03)
  const expM = fs.readFileSync(path.join(ROOT, 'tools', 'build.mjs'), 'utf8').match(/Object\.assign\(window, \{([^}]*)\}/), exp = expM ? expM[1].split(',').map((x) => x.trim()).filter(Boolean) : []; // (none since 2026-11-26: the bundle runs the scripts as the page does, their names global)
  const src = jsFiles.map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n'), gone = exp.filter((n) => !new RegExp(`(^|\\n)\\s*((const|let|var)\\s[^;\\n]*\\b${n}\\s*=[^=]|(class|function)\\s+${n}\\b)`).test(src)); // (a declaration, alone or in a list)
  say(!gone.length, 'build', gone.length ? `the build exposes names that no longer exist: ${gone.join(', ')} (tools/build.mjs)` : out);
} catch (e) { say(false, 'build', String(e.stderr || e.message).split('\n')[0]); }

// Compilation cannot catch missing document boundaries or renderer globals in the packaged page.
if (!ONLY || ONLY.split(',').includes('bundle')) {
  const tb = Date.now();
  try { const { checkBundle } = await import('./bundle-check.mjs'); const r = await checkBundle('/dev/shots/check_build.html');
    say(true, 'bundle', `standalone boots; ${r.sounds} recorded sounds loaded; ${r.hero} body active`, Date.now() - tb); }
  catch (e) { say(false, 'bundle', String(e.message).split('\n')[0], Date.now() - tb); }
}

// 3b. the clips, through the game's own solver in Node (dev/tools/clip-lint.mjs: limbs the pose can't reach, blade angles
// that wrap, strikes with no contact). A warning, not a failure: the existing findings are known (35 clamps on 2026-10-01);
// the counts go into the baseline, so a new one shows as drift.
try {
  const rows = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'clip-lint.mjs'), '--json'], { stdio: 'pipe' }).toString());
  const n = (r) => rows.filter((x) => x.issues.some((i) => i.rule === r)).length, worst = Math.max(0, ...rows.flatMap((x) => x.issues.filter((i) => i.rule === 'IK_CLAMP').map((i) => i.worstCm)));
  const data = { ikClamp: n('IK_CLAMP'), angleWrap: n('ANGLE_WRAP'), noContact: n('NO_CONTACT'), worstCm: worst };
  // A ratchet (2026-10-05): the known findings pass; a warning means it got worse than the baseline (a warning on every run, as
  // this was since 10-01, teaches everyone to ignore warnings)
  const was = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'dev', 'baseline.json'), 'utf8')).checks.clips; } catch (e) { return null; } })();
  const worse = was ? Object.keys(data).filter((k) => data[k] > (was[k] ?? 0) + (k === 'worstCm' ? 0.5 : 0)) : [];
  say(worse.length ? 'warn' : true, 'clips', rows.length ? `${rows.length} clips with findings: IK clamp ${data.ikClamp} (worst ${worst} cm), angle wrap ${data.angleWrap}, no contact ${data.noContact}${worse.length ? ` · WORSE than the baseline: ${worse.map((k) => `${k} ${was[k]}→${data[k]}`).join(', ')}` : ' (known: no worse than the baseline)'} · node dev/tools/clip-lint.mjs` : 'clean');
  results[results.length - 1].data = data;
} catch (e) { say(false, 'clips', String(e.stderr || e.message).split('\n')[0]); }

// 3b1. the pose golden (dev/tools/pose-golden.mjs, CS-238 step 1, 2026-10-15): every pose, clip and attack solved at full precision
// against dev/golden/poses.json. A warning names what moved; a change made on purpose rewrites the golden in the same commit
// (`node dev/tools/pose-golden.mjs write`), so a pose that moves without anyone meaning it (an approved one above all: rule 12) shows here.
try {
  let out; try { out = execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'pose-golden.mjs'), '--json'], { stdio: 'pipe' }).toString(); } catch (e) { out = String(e.stdout || ''); if (!out.startsWith('{')) throw e; }
  const g = JSON.parse(out), names = g.moved.map((m) => m.name);
  say(names.length || g.gone.length ? 'warn' : true, 'poses', names.length || g.gone.length ? `${names.length} of ${g.items} moved: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ' +' + (names.length - 8) : ''}${g.gone.length ? ' · gone: ' + g.gone.join(', ') : ''} · on purpose? node dev/tools/pose-golden.mjs write · how far: --against HEAD` : `${g.items} poses, clips and attacks the same as the golden${g.added.length ? ' (new: ' + g.added.join(', ') + ')' : ''}`);
} catch (e) { say(false, 'poses', String(e.stderr || e.message).split('\n')[0]); }

// 3b2. code a comment swallowed (dev/tools/comment-lint.mjs): `x(); // why  y();` never runs y(). Level 3 lost its beats that way.
// (Level 3's two, found 2026-10-05, are now the option "Level 3: the rising cut's beat" B: QUESTIONS 142.)
try {
  const KNOWN = [];
  const rows = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'comment-lint.mjs'), '--json'], { stdio: 'pipe' }).toString());
  const fresh = rows.filter((r) => !KNOWN.includes(`${r.file}:${r.line}`));
  say(!fresh.length, 'comments', fresh.length ? `code inside a comment (it never runs): ${fresh.map((r) => `${r.file}:${r.line}`).join(', ')} · node dev/tools/comment-lint.mjs` : 'no code hidden in comments');
} catch (e) { say(false, 'comments', String(e.stderr || e.message).split('\n')[0]); }
// 3b3. the story's lines (dev/tools/lines-audit.mjs, HQ 2026-11-03: "typos, truncations, lines that cut mid-word, speakers' names, any line
// that runs off its box"): fails on a line with an unknown speaker, said by the wrong one of the storyboard's (story QA, 2026-11-04), no end punctuation, past three
// rows or bad spacing; counts the lines
// the storyboard doesn't hold (the game's own, or a typo: the tool names the nearest) and the storyboard's the game doesn't say
try {
  const { out, missing } = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'lines-audit.mjs'), '--json'], { stdio: 'pipe' }).toString());
  const bad = out.filter((o) => o.why.some((w) => w !== 'not in the storyboard' && w !== 'written')), off = out.filter((o) => o.why.includes('not in the storyboard'));
  say(!bad.length, 'story lines', bad.length ? `${bad.map((o) => `${o.at} ${o.who}: "${o.text.slice(0, 40)}" (${o.why.join('; ')})`).join(' · ')} · node dev/tools/lines-audit.mjs` : `every line's speaker, ending and length · ${off.length} not in the storyboard, ${missing.length} of its spoken lines not in the game (node dev/tools/lines-audit.mjs)`);
} catch (e) { say(false, 'story lines', String(e.stderr || e.message).split('\n')[0]); }

// 3b2a. the impact map still reads (dev/tools/impact.mjs, --changed): it is derived by scanning, so a scan that broke would pick nothing and
// say nothing. The places and the story stay apart (HQ's proof, 2026-11-02: town.js picks the town's checks and none of the strip's,
// chapter4.js the strip's), the co-op list is found, and title.js's names inside its own closure aren't globals (they were: 163 checks)
try { const I = await import('./tools/impact.mjs'), t = I.pick(['js/town.js'], ROOT), c = I.pick(['js/chapter4.js'], ROOT), ti = I.pick(['js/title.js'], ROOT), bad = [];
  if (!t.checks.includes('townArchitecture')) bad.push('js/town.js no longer picks townArchitecture'); if (t.checks.some((n) => /^the strip at/.test(n))) bad.push('js/town.js picks the strip\'s checks');
  if (!c.checks.some((n) => /^the strip at/.test(n))) bad.push('js/chapter4.js picks none of the strip\'s checks'); if (I.coopList(ROOT).length < 10) bad.push(`${I.coopList(ROOT).length} co-op scripts found in the list`);
  if (ti.checks.length > ti.of / 10) bad.push(`js/title.js picks ${ti.checks.length} checks`);
  say(!bad.length, 'impact map', bad.length ? bad.join(' · ') + ' (dev/tools/impact.mjs)' : `js/town.js ${t.checks.length} checks and ${t.coop.length} co-op, js/chapter4.js ${c.checks.length}, of ${t.of}`); }
catch (e) { say(false, 'impact map', String(e.message).split('\n')[0]); }
// 3b2b. a script's own folder from fileURLToPath(import.meta.url), never new URL(import.meta.url).pathname: on Windows that is '/C:/...', and
// path.join made 'C:\C:\...' of it (2026-11-02, the PC's first landings: arcade6-room couldn't find peerjs and every full check failed)
{ const bad = [], RE = /new URL\([^)]*import\.meta\.url\)\.pathname/;
  for (const f of fs.readdirSync(path.join(ROOT, 'dev'), { recursive: true })) { const rel = String(f).split(path.sep).join('/'); if (!/\.m?js$/.test(rel) || /^(music|audit-2026-10-05)\/|node_modules|^check\.mjs$/.test(rel)) continue;
    fs.readFileSync(path.join(ROOT, 'dev', rel), 'utf8').split('\n').forEach((l, i) => { if (RE.test(l)) bad.push(`dev/${rel}:${i + 1}`); }); }
  say(!bad.length, 'url paths', bad.length ? `new URL(import.meta.url).pathname is '/C:/...' on Windows, use fileURLToPath: ${bad.join(', ')}` : 'every script finds its folder with fileURLToPath'); }

// 3b3. the docs stay small enough to read (the docs diet, 2026-10-05): AGENTS.md is loaded by every session (Anthropic's
// guidance: under ~200 lines); BOARD.md must fit in one read (25k tokens); a card ID
// is a row in one column only; the digest runs.
{ const size = (f) => { try { return fs.statSync(path.join(ROOT, f)).size; } catch (e) { return 0; } }, bad = [];
  const LIMITS = { 'AGENTS.md': 16e3, 'CLAUDE.md': 2e3, 'BOARD.md': 80e3 };
  for (const [f, max] of Object.entries(LIMITS)) if (size(f) > max) bad.push(`${f} ${(size(f) / 1024).toFixed(0)} KB > ${(max / 1024).toFixed(0)} KB`);
  // (a card's parts may sit in two columns, CS-178's do; the same card twice in one column is a slip)
  const twice = fs.readFileSync(path.join(ROOT, 'BOARD.md'), 'utf8').split(/^## /m).flatMap((col) => { const ids = [...col.matchAll(/^\| (CS-\d+)(?:, CS-\d+)* \|/gm)].map((m) => m[1]); return ids.filter((id, i) => ids.indexOf(id) !== i); });
  if (twice.length) bad.push(`a card twice in one column of BOARD.md: ${[...new Set(twice)].join(', ')}`);
  try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'digest.mjs')], { stdio: 'pipe' }); } catch (e) { bad.push('the digest fails: node dev/tools/digest.mjs'); }
  say(bad.length ? 'warn' : true, 'docs', bad.length ? bad.join(' · ') + ' (docs/guide/working.md, "Documentation rules")' : `AGENTS ${(size('AGENTS.md') / 1024).toFixed(0)} KB · BOARD ${(size('BOARD.md') / 1024).toFixed(0)} KB · the digest runs`); }

// 3b3b. the board freeze (the user, 2026-10-16: "Far too many things on the board seem open, no new tickets, even if I say so"):
// no card past CS-239 until every open card is addressed; lifting it is the user's word, then raise FREEZE or delete this.
{ const FREEZE = 239, ids = [...fs.readFileSync(path.join(ROOT, 'BOARD.md'), 'utf8').matchAll(/CS-(\d+)/g)].map((m) => +m[1]).filter((n) => n > FREEZE);
  say(!ids.length, 'board freeze', ids.length ? `new cards while the board is frozen (AGENTS rule 16): ${[...new Set(ids)].map((n) => 'CS-' + n).join(', ')}: put the work on an open card` : `no card past CS-${FREEZE}`); }

// 3b3c. every approved lock was drawn from a committed tree (HQ, 2026-11-05: 09ee73a6's clyde-parry lock came from a dirty working copy,
// so no commit drew it): dev/approved/<name>.lock.json beside each PNG, written by `approved.mjs approve`, names the commit and the PNG's sha256
{ const DIR = path.join(ROOT, 'dev', 'approved'), bad = [], unknown = [], M = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
  for (const s of M.shots) { const png = path.join(DIR, s.name + '.png'), lj = path.join(DIR, s.name + '.lock.json'); if (!fs.existsSync(png)) continue;
    if (!fs.existsSync(lj)) { bad.push(`${s.name} has no ${s.name}.lock.json (lock it with node dev/tools/approved.mjs approve ${s.name}, never by copying a PNG)`); continue; }
    const L = JSON.parse(fs.readFileSync(lj, 'utf8')), sha = crypto.createHash('sha256').update(fs.readFileSync(png)).digest('hex');
    if (L.sha256 !== sha) bad.push(`${s.name}.png isn't the PNG its lock.json recorded (copied over by hand?)`);
    try { execFileSync('git', ['cat-file', '-e', L.commit + '^{commit}'], { cwd: ROOT, stdio: 'pipe' }); } catch (e) { unknown.push(`${s.name}: ${String(L.commit).slice(0, 8)}`); } }
  say(bad.length ? false : unknown.length ? 'warn' : true, 'approved locks', bad.length ? bad.join(' · ') : unknown.length ? `commit not in this clone (shallow?): ${unknown.join(', ')}` : `${M.shots.length} locks, each drawn from a commit`); }

// 3b4. every Settings row has a reason (docs/guide/settings.md), and an A/B row is on BOARD's "Still to be settled" line (the user,
// 2026-10-14, after the HUD styles outlived the pick by six days: "Make sure future sessions don't mess up like this again")
{ const bad = [], KINDS = ['choice', 'comfort', 'effect', 'perf', 'rule', 'dev', 'flag', 'ab'];
  const src = [html, ...jsFiles.map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'))].join('\n');
  const ids = new Set([...src.matchAll(/for=\\?"s-([\w-]+)\\?"/g)].map((m) => m[1]));
  const doc = (() => { try { return fs.readFileSync(path.join(ROOT, 'docs', 'guide', 'settings.md'), 'utf8'); } catch (e) { return ''; } })();
  const rows = [...doc.matchAll(/^\| `s-([\w-]+)` \| ([^|]+) \| (\w+) \| ([^\n]*)\|$/gm)].map((m) => ({ id: m[1], label: m[2].trim(), kind: m[3], why: m[4] }));
  const settle = (fs.readFileSync(path.join(ROOT, 'BOARD.md'), 'utf8').match(/^\*\*Still to be settled\*\*.*$/m) || [''])[0];
  for (const id of ids) if (!rows.some((r) => r.id === id)) bad.push(`s-${id} has no line in docs/guide/settings.md (its kind and why)`);
  for (const r of rows) {
    if (!ids.has(r.id)) bad.push(`s-${r.id} is in docs/guide/settings.md but not in the game (gone: delete its line)`);
    if (!KINDS.includes(r.kind)) bad.push(`s-${r.id}: kind "${r.kind}" (one of ${KINDS.join(', ')})`);
    if (r.kind === 'ab' && !settle.includes(r.label)) bad.push(`s-${r.id} (${r.label}) is an A/B but not on BOARD's "Still to be settled" line`);
    if (r.kind === 'flag' && !/CS-\d+/.test(r.why)) bad.push(`s-${r.id} is a flag with no card`);
  }
  say(!bad.length, 'settings ledger', bad.length ? bad.join(' · ') : `${ids.size} rows, each with its reason; ${rows.filter((r) => r.kind === 'ab').length} A/B, all on the board`); }

// 3b5. every switch the game reads from the address is in docs/guide/testing.md, "Which browser" (the user, 2026-10-14: "have u
// documented everything properly so that future sessions can use the feature flags properly")
{ const found = new Map(), add = (n, f) => { n = n.replace(/=1$/, ''); if (!found.has(n)) found.set(n, f); };
  for (const f of jsFiles) for (const line of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').split('\n')) {
    if (/location\.search/.test(line)) { for (const m of line.matchAll(/\[\?&\]\(?([\w|]+)\)?/g)) for (const n of m[1].split('|')) add('?' + n, f); for (const m of line.matchAll(/\.(?:get|has)\('(\w+)'\)/g)) add('?' + m[1], f); }
    for (const m of line.matchAll(/agentWants\('(\w+)'\)/g)) add('?' + m[1], f);
    if (/location\.hash/.test(line)) { for (const m of line.matchAll(/'#(\w+)'/g)) add('#' + m[1], f); for (const m of line.matchAll(/\/(\w+)\/\.test\(location\.hash\)/g)) add('#' + m[1], f); }
    const mm = line.match(/^\s*MODES: \[([^\]]*)\]/); if (mm) for (const m of mm[1].matchAll(/'(\w+)'/g)) add('#' + m[1], f);
  }
  const t = fs.readFileSync(path.join(ROOT, 'docs', 'guide', 'testing.md'), 'utf8'), sec = t.slice(t.indexOf('## Which browser'), t.indexOf('\n## ', t.indexOf('## Which browser') + 5));
  const doc = new Set([...sec.matchAll(/`[^`]*`/g)].flatMap((m) => [...m[0].matchAll(/[?#](\w+)/g)].map((x) => x[0])));
  const missing = [...found].filter(([n]) => !doc.has(n)).map(([n, f]) => `${n} (js/${f})`);
  say(!missing.length, 'address switches', missing.length ? `not in docs/guide/testing.md, "Which browser": ${missing.join(', ')}` : `${found.size} switches, each in the testing guide's table`); }
// 3b6. the shared docs never went backwards in the last commit (HQ, 2026-10-26, after 22f6f076: a "quick backup" from a terminal skipped
// safe-commit's guard and put a day-old BOARD.md and TO_TEST.md over newer ones). HEAD~1 against HEAD, and it fails, naming what went, so the
// session after a stray commit sees it: (1) keyed as the guard keys them: the ledger's FB ids, the board's rows from DONE to PARKED (its
// history), TO TEST's sections (it may shed two); (2) a stale copy's own signs, which the keys alone missed on 22f6f076: a board row whose
// text is older than the text it replaced (the same card and title back to what it said before), and a TO TEST section from the last day
// gone with its text. A commit that drops on purpose says "allow-drop" in its message.
try { const git = (a) => { try { return execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return ''; } }, AT = process.env.DOCS_AT || 'HEAD', msg = git(['log', '-1', '--format=%B', AT]); // (DOCS_AT=<commit>: judge that commit instead, to try the check on an old one)
  if (!msg) throw new Error('no history');
  if (/allow-drop/.test(msg)) say(true, 'docs never shrink', 'HEAD says allow-drop: skipped');
  else { const lost = [], show = (c, f) => git(['show', `${c}:${f}`]);
    const KEYS = { 'docs/FEEDBACK.md': (t) => t.match(/^\| FB-\d+ \|/gm) || [],
      'BOARD.md': (t) => { const i = t.search(/^## \d+\. DONE/m), j = t.search(/^## \d+\. PARKED/m); return i < 0 ? [] : t.slice(i, j > i ? j : undefined).split('\n').filter((l) => /^\| [^-| ]/.test(l) && !/^\| (Area|What|#|ID) /.test(l)); },
      'docs/TO_TEST.md': (t) => t.match(/^## .+$/gm) || [] }, LIMIT = { 'docs/TO_TEST.md': 2 };
    for (const [f, key] of Object.entries(KEYS)) { const a = show(AT + '~1', f), b = show(AT, f); if (!a || !b) continue; const now = new Set(key(b)), gone = key(a).filter((k) => !now.has(k)); if (gone.length > (LIMIT[f] || 0)) lost.push(`${f} lost ${gone.length} (${gone.slice(0, 3).map((k) => k.slice(0, 60)).join(' · ')}${gone.length > 3 ? ' ...' : ''})`); }
    const hist = (f) => git(['log', '--format=%h %ct', '-60', AT + '~1', '--', f]).split('\n').filter(Boolean).map((l) => l.split(' ')).reverse(); // (oldest first)
    { const rows = (t) => t.split('\n').filter((l) => /^\| [A-Z]+-\d+ \|/.test(l)), id = (l) => l.slice(0, 48), first = new Map();
      for (const [h, t] of hist('BOARD.md')) for (const l of rows(show(h, 'BOARD.md'))) if (!first.has(l)) first.set(l, +t);
      const prev = new Map(rows(show(AT + '~1', 'BOARD.md')).map((l) => [id(l), l])), back = rows(show(AT, 'BOARD.md')).filter((l) => { const p = prev.get(id(l)); return p && p !== l && first.has(l) && first.has(p) && first.get(l) < first.get(p); });
      if (back.length) lost.push(`BOARD.md: ${back.length} row(s) back to an older text (${back.map((l) => l.slice(2, 34)).join(' · ')})`); }
    { const secs = (t) => { const m = new Map(); for (const p of t.split(/^(?=## )/m)) { const h = (p.match(/^## .+$/m) || [])[0]; if (h) m.set(h, p.split('\n').slice(1).filter((x) => x.trim().length > 20)); } return m; };
      const when = +git(['log', '-1', '--format=%ct', AT]).trim(), born = new Map(); for (const [h, t] of hist('docs/TO_TEST.md')) for (const k of secs(show(h, 'docs/TO_TEST.md')).keys()) if (!born.has(k)) born.set(k, +t);
      const now = show(AT, 'docs/TO_TEST.md'), s2 = secs(now), gone = [...secs(show(AT + '~1', 'docs/TO_TEST.md'))].filter(([h, body]) => !s2.has(h) && body.filter((x) => !now.includes(x)).length >= body.length * 0.5 && when - (born.get(h) || 0) < 86400);
      if (gone.length) lost.push(`docs/TO_TEST.md: ${gone.length} section(s) from the last day gone with their text (${gone.map(([h]) => h.slice(3, 40)).join(' · ')})`); }
    say(!lost.length, 'docs never shrink', lost.length ? `in the last commit (${git(['log', '-1', '--format=%h %s', AT]).trim().slice(0, 50)}): ${lost.join(' · ')}; put them back from HEAD~1, or say allow-drop` : 'the ledger, the board and TO TEST kept everything in the last commit, and nothing went back to an older copy'); }
} catch (e) { say('warn', 'docs never shrink', 'no git history here: ' + String(e.message).split('\n')[0].slice(0, 80)); }

// 3b6. one browser door (the user, 2026-10-14: "the mouse hijack, the lag, the audio and now making my dock look insane"): every
// dev tool and script that launches a browser gets Playwright from dev/headless.mjs's playwright(), which makes it headless, muted,
// out of the Dock (no longer queued or backstage: 2026-10-16); the hook .claude/hooks/browser-door.mjs refuses an agent's
// other doors, and its cases (dev/hook-tests/browser-door.mjs) run here so a loosened rule or a new false alarm shows.
// (dev/audit-2026-10-05 and dev/trailer/evolution are history: the hook blocks them as they stand)
{ const direct = /(\bfrom\s*|\(\s*)['"`](playwright|playwright-core|puppeteer)(\/[^'"`]*)?['"`]|['"`]node_modules['"`]\s*,\s*['"`](playwright|playwright-core|puppeteer)['"`]/;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (/^(audit-2026-10-05|evolution|node_modules|shots|scenarios)$/.test(e.name) ? [] : walk(path.join(d, e.name))) : /\.(mjs|cjs)$/.test(e.name) ? [path.join(d, e.name)] : []);
  const bad = walk(path.join(ROOT, 'dev')).filter((f) => !f.endsWith(path.join('dev', 'headless.mjs'))).filter((f) => { const t = fs.readFileSync(f, 'utf8'); return direct.test(t) && /\.launch\(|\bconnect\(/.test(t); }).map((f) => path.relative(ROOT, f));
  let hook = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'hook-tests', 'browser-door.mjs')], { stdio: 'pipe' }); } catch (e) { hook = String(e.stdout).trim().split('\n').slice(-2).join(' · '); }
  say(!bad.length && !hook, 'browser door', bad.length ? `launches a browser outside dev/headless.mjs (use its playwright()): ${bad.join(', ')}` : hook ? `the hook's cases: ${hook} · node dev/hook-tests/browser-door.mjs` : `every tool's browser goes through dev/headless.mjs; the hook's cases hold; no queue (2026-10-16)`); }

// 3b7. preserve's reach (dev/hook-tests/preserve.mjs, 2026-10-15): the machine move had to gather by hand what dev/tools/preserve.mjs couldn't see
// (the clips folder, a Photos original a chat named, a github link, Codex's chats); a made-up home folder holds one of each, plus what it must leave alone.
{ let fail = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'hook-tests', 'preserve.mjs')], { stdio: 'pipe', timeout: 120000 }); } catch (e) { fail = String(e.stdout || e.message).trim().split('\n').pop(); }
  say(!fail, 'preserve', fail ? `${fail} · node dev/hook-tests/preserve.mjs` : 'clips, named files, links and Codex chats caught; unnamed photos, tool output and other sessions left alone'); }

// 3b8. resync merges what origin changed into a file with uncommitted edits (dev/hook-tests/resync.mjs, 2026-10-16): left alone, it was
// committed whole and carried the older lines back (232ca36 reverted 86cc33b's Windows fix in this very file).
{ let fail = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'hook-tests', 'resync.mjs')], { stdio: 'pipe', timeout: 120000 }); } catch (e) { fail = String(e.stdout || e.message).trim().split('\n').pop(); }
  say(!fail, 'resync', fail ? `${fail} · node dev/hook-tests/resync.mjs` : "origin's changes merged into uncommitted edits; a clash marked and refused by safe-commit; untouched files left alone"); }
// 3b9. a train's mates are alive (dev/hook-tests/train.mjs, HQ 2026-11-05: a landing killed with taskkill /F left its info file, its pid went to
// another process, and a train checked a tree from it without its clubmusic.js)
{ let fail = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'hook-tests', 'train.mjs')], { stdio: 'pipe', timeout: 60000 }); } catch (e) { fail = String(e.stdout || e.message).trim().split('\n').pop(); }
  say(!fail, 'train', fail ? `${fail} · node dev/hook-tests/train.mjs` : "a train's mates only while their heartbeat is fresh; a killed landing's files deleted"); }

// 3b9. serve.mjs's port pick (dev/hook-tests/serve-port.mjs, 2026-10-24): `npm run dev -- 8771` appended the number after the
// script's own 8770 and the first won, so the busy-port hint it printed could never work; the last number wins now.
{ let fail = ''; try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'hook-tests', 'serve-port.mjs')], { stdio: 'pipe', timeout: 120000 }); } catch (e) { fail = String(e.stdout || e.message).trim().split('\n').pop(); }
  say(!fail, 'serve port', fail ? `${fail} · node dev/hook-tests/serve-port.mjs` : "npm's appended number wins; one number is the port; the busy hint is true"); }

// 3c. the feedback ledger: every line of TEST_FEEDBACK.md is in docs/FEEDBACK.md with where it went (dev/tools/feedback.mjs)
try { execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'feedback.mjs')], { stdio: 'pipe' }); say(true, 'feedback', 'every line in docs/FEEDBACK.md'); }
catch (e) { say('warn', 'feedback', String(e.stdout).trim().split('\n')[0] + ' · node dev/tools/feedback.mjs'); }

// 4. the game, headless (dev/headless.mjs: Chromium, three from node_modules, a seeded Math.random)
// In parallel (HQ, 2026-11-05: nineteen landings queued and one cleared an hour, the check being 2100 s of one check after another): the
// page checks are cut into JOBS pieces of about the same time (dev/shots/check-times.json, the last runs' times), each piece a contiguous
// part of the list in a browser and server of its own (headless.mjs: its own port, so its own storage, and nothing a page check writes
// but its shots), and the co-op scripts go beside them in the one pool of JOBS, the longest first. Contiguous, as CI's --part always cut
// the list: a check still starts from its neighbour's leftovers, except each piece's first. The rows come out in the list's order.
// --serial (or --jobs 1, CS_CHECK_JOBS=1) is the run as it was: one page, then the co-op scripts two or three at a time.
const CPUS = (await import('os')).cpus().length, JOBS = flag('--serial') ? 1 : Math.max(1, Math.floor(+arg('--jobs', 0) || +process.env.CS_CHECK_JOBS || Math.min(6, Math.floor(CPUS / 2))));
const TIMES = path.join(process.env.CS_SNAPSHOT_OF || ROOT, 'dev', 'shots', 'check-times.json');
const was = (() => { try { return JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch (e) { return {}; } })(), est = (n) => was[n] || 3000;
const tasks = [], ALONE_TASKS = [], flush = [];
const emitTo = (rows) => (ok, name, detail, ms, data) => rows.push([ok, name, detail, ms, data]);
const sayRow = (ok, name, detail, ms, data) => { say(ok, name, detail, ms); if (data) results[results.length - 1].data = data; };
const bootOpts = { seed: SEED, w: +(process.env.W || 960), h: +(process.env.H || 540), headed: flag('--headed') };
const loadChecks = (page) => page.evaluate(async () => { await import('/dev/drive.js'); await import('/dev/checks.js?v=' + Date.now()); });
const runChecks = async (Hp, list, names, emit) => { const { page } = Hp, pageErrs = Hp.errs;
  for (const n of list) {
    if (!names.includes(n)) { emit(false, n, 'no such check'); continue; }
    pageErrs.length = 0; const ts = Date.now();
    try {
      const r = await page.evaluate(async ([n, shots]) => window.__runCheck(n, shots), [n, flag('--shots')]);
      emit(r.ok, n, r.detail + (pageErrs.length && r.ok === true ? ` · console: ${pageErrs[0]}` : ''), Date.now() - ts, r.data);
    } catch (e) { emit(false, n, String(e.message).split('\n')[0], Date.now() - ts); }
  } };
// 4b. a script that doesn't arrive is asked for again (FB-952, 2026-10-17, the user's wife on her iPhone: "not being able to find 'job'"
// was index.html's "failed to load jobs": one dropped request of the ~70 and the game never started): js/jobs.js dropped once, it boots
const bootRetry = async (Hp, emit) => { const tr = Date.now(), p2 = await Hp.browser.newPage(); let n = 0;
  try {
    await p2.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//, (r) => { const f = path.join(ROOT, 'node_modules', 'three', r.request().url().replace(/^.*?three@[^/]+\//, '')); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } }) : r.continue(); });
    await p2.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' })); await p2.route(/peerjs/, (r) => r.abort());
    await p2.route(/\/js\/jobs\.js/, (r) => (n++ ? r.continue() : r.abort('connectionreset')));
    await p2.goto(`http://127.0.0.1:${Hp.port}/`, { timeout: 120000 * SLACK }); await p2.waitForFunction(() => typeof Game !== 'undefined' && typeof R !== 'undefined' && R.renderer, null, { timeout: 60000 * SLACK });
    const be = await p2.evaluate(() => (document.getElementById('boot-err').hidden ? '' : document.getElementById('boot-err').textContent));
    emit(!be && n === 2, 'bootRetry', be || `js/jobs.js dropped once, asked for again, the game booted (${n} requests)`, Date.now() - tr);
  } catch (e) { emit(false, 'bootRetry', String(e.message).split('\n')[0] + ` (${n} requests for js/jobs.js)`, Date.now() - tr); } finally { await p2.close(); } };
const wantRetry = (!ONLY && (!PART || PART.startsWith('1/'))) || (ONLY && ONLY.split(',').includes('bootRetry'));
const H = await open(bootOpts).catch((e) => { say(false, 'boot', String(e.message).split('\n')[0]); return null; });
if (H) {
  const { page } = H, pageErrs = H.errs;
  const tb = Date.now(); let parted = false;
  try {
    await loadChecks(page);
    say(!pageErrs.length, 'boot', pageErrs.length ? pageErrs.slice(0, 3).join(' | ') : `${await page.evaluate(() => WGPU.backend)}, three r${await page.evaluate(() => THREE.REVISION)}`, Date.now() - tb);
    const names = await page.evaluate(() => window.__checks.map((c) => c.name));
    const done = new Set(results.map((r) => r.name)); // the steps above (syntax, clips, comments...) already ran: --only clips isn't a page check
    let want = CHANGED ? CHANGED.checks.slice() : ONLY ? ONLY.split(',').filter((n) => !done.has(n) && n !== 'bootRetry') : names.filter((n) => (n !== 'bench' || flag('--bench')) && (n !== 'shot' || flag('--shots')) && (n !== 'perf' || flag('--perf')));
    if (PART) { const all = PARTS ? want.filter((n) => !ISOLATE.includes(n)) : ISOLATE.includes(PART) ? [PART] : [], i = PARTS ? +PARTS[1] : 0, k = PARTS ? +PARTS[2] : 1; want = PARTS ? all.slice(Math.floor(all.length * (i - 1) / k), Math.floor(all.length * i / k)) : all; }
    const tot = want.reduce((t, n) => t + est(n), 0);
    if (JOBS === 1 || tot < 60e3 || want.length < 4) { await runChecks(H, want, names, sayRow); if (wantRetry) await bootRetry(H, sayRow); }
    else {
      // (pieces of about tot/JOBS each, cut where the running sum passes the next share; the first piece runs in the page already booted)
      const pieces = [[]]; let acc = 0;
      for (const n of want) { if (acc >= tot * pieces.length / JOBS && pieces.length < JOBS && pieces[pieces.length - 1].length) pieces.push([]); pieces[pieces.length - 1].push(n); acc += est(n); }
      parted = true;
      pieces.forEach((list, k) => { const rows = []; flush.push(rows); const emit = emitTo(rows);
        tasks.push({ est: list.reduce((t, n) => t + est(n), 0) + (k ? 8000 : 0), run: async () => {
          let Hp = H;
          if (k) try { Hp = await open(bootOpts); await loadChecks(Hp.page); if (Hp.errs.length) emit(false, 'boot', `piece ${k + 1} of ${pieces.length}: ${Hp.errs.slice(0, 3).join(' | ')}`); }
          catch (e) { emit(false, 'boot', `piece ${k + 1} of ${pieces.length}: ${String(e.message).split('\n')[0]}`); if (Hp !== H) await Hp.close().catch(() => {}); return; }
          try { await runChecks(Hp, list, names, emit); if (!k && wantRetry) await bootRetry(Hp, emit); } finally { if (k) await Hp.close().catch(() => {}); }
        } }); });
      console.log(`page checks in ${pieces.length} pieces of ${pieces.map((l) => `${l.length} (${(l.reduce((t, n) => t + est(n), 0) / 1000).toFixed(0)} s)`).join(', ')}; ${JOBS} at a time with the co-op scripts`);
    }
  } catch (e) { say(false, 'boot', String(e.message).split('\n')[0] + (pageErrs.length ? ' · ' + pageErrs[0] : ''), Date.now() - tb); }
  if (!parted) await H.close(); else tasks.closeH = () => H.close();
}
// The co-op scripts: each opens its own server on a free port and its own two browsers (headless.mjs), so nothing is shared: the same
// scripts, the same guards, reported in the list's order. Serial (--serial): two or three at a time, as many as the machine has room for
// (HQ, 2026-10-30; the user: "What's with this que... and why don't i see a single thread actively working"); CS_COOP_JOBS=1 one at a time.
const coopJobs = [];
// 5. co-op, two browsers on this machine over a real WebRTC link (rule 11, "co-op first"): the campaign and the town scripts.
// They ran only by hand until 2026-10-05 (and timed out without the mDNS flag dev/headless.mjs now sets). --no-coop skips them.
// In WebKit they're skipped: WebKit gives a page no host ICE candidates without a camera grant, so two pages on one machine with
// no STUN never link (both timed out at 120 s, 2026-10-09); a harness limit, not the game's.
if (ENGINE === 'webkit' && !ONLY && !flag('--no-coop')) say('warn', 'coop', 'skipped in WebKit (no local link without STUN): run the check without --webkit for co-op');
else if (!ONLY && !flag('--no-coop') && (!PART || PART.startsWith('coop'))) for (const f of ['campaign-coop.mjs', 'town-coop.mjs', 'prologue-coop.mjs', 'day2-coop.mjs', 'embodied-coop.mjs', 'beats-coop.mjs', 'manpu-coop.mjs', 'bowstring-coop.mjs', 'oath-coop.mjs', 'partner-solo.mjs', 'partner-swap.mjs', 'standin-clock.mjs', 'boss-coop.mjs', 'drones-coop.mjs', 'cycle-coop.mjs', 'arcade6-coop.mjs', 'synergy-coop.mjs', 'synergy-solo.mjs', 'arcade6-room.mjs', 'latejoin-coop.mjs', 'net-stall.mjs', 'sw-check.mjs'].filter((f) => !PART || !PART.includes('=') || PART.split('=')[1].split(',').includes(f.replace('-coop.mjs', '')))) {
  coopJobs.push(f);
}
else if (CHANGED && !flag('--no-coop')) coopJobs.push(...CHANGED.coop); // (--changed: the co-op scripts the changed files are read by)
const coopName = (f) => 'coop ' + f.replace('-coop.mjs', '');
const coopRow = ({ f, e, out, err, ms }) => {
  // (a script that printed its JSON and exited 1 says its failed steps, not "Command failed": 2026-11-05, 'coop synergy' failed two landings
  // with only that)
  let j0 = null; try { j0 = JSON.parse(out.slice(out.indexOf('{'))); } catch (x) { /* no JSON: the error below */ }
  try { if (e && !j0) throw Object.assign(e, { stderr: err }); const j = j0 || JSON.parse(out.slice(out.indexOf('{')));
    // (the two scripts report differently: { ok, checks: [...] }, or one true/false per step plus { errors: [[], []] })
    // (a run whose steps all passed but whose pages threw says its first error, not just "ok": 2026-10-29, the story's day2-coop read "failed: ok")
    const steps = j.checks ? j.checks.length : Object.values(j).filter((v) => typeof v === 'boolean').length, bad = Object.entries(j).filter(([k, v]) => v === false).map(([k]) => k), errs = (j.errors || []).flat();
    const ok = (j.ok === true || (j.ok === undefined && steps > 0)) && !bad.length && !errs.length;
    say(ok, coopName(f), ok ? `${steps} steps passed over a real link` : `failed: ${[...bad.filter((k) => k !== 'ok'), errs[0] && String(errs[0]).split('\n')[0].slice(0, 180)].filter(Boolean).join(' · ') || 'see node dev/' + f}`, ms); }
  catch (e) { say(false, coopName(f), (String(e.stderr || '').split('\n').find((l) => /Error|assert|fail/i.test(l)) || String(e.message).split('\n')[0]).slice(0, 200), ms); } };
// (a script whose two stepped pages starve beside the others runs alone after the rest: prologue-coop since 2026-11-02, on the PC: in the
// pool its pages went 15 s unheard and the link closed, and with the link held it ran past 360 s beside two others; alone about 215 s)
const ALONE = ['prologue-coop.mjs'];
// (the scripts that flipped only in the pool run after it, two at a time as the serial check runs them: HQ's measurement, 2026-11-05, at 4
// and 6 wide on the PC, one serial run passing all: partner-solo's revive, latejoin's reunion, campaign and day2 each failed once, the pool
// taking them 3 to 8 times as long; the page checks matched on every run)
// (beats and synergy joined them, 2026-11-07: they failed land17 and land21 in the pool, a 60 s wait and a step, each passing alone)
const AFTER = ['partner-solo.mjs', 'day2-coop.mjs', 'latejoin-coop.mjs', 'campaign-coop.mjs', 'beats-coop.mjs', 'synergy-coop.mjs'];
const { execFile } = await import('child_process');
const runs = new Array(coopJobs.length);
// (each script's guard half again as long while it shares the machine, twice in the pool past two wide)
const run1 = (f, wide) => new Promise((res) => { const t = Date.now(); execFile(process.execPath, [path.join(ROOT, 'dev', f)], { timeout: 120000 * SLACK * (!wide ? 1 : JOBS > 2 ? 2 : 1.5), maxBuffer: 64 << 20 }, (e, out, err) => res({ f, e, out: String(out || ''), err: String(err || ''), ms: Date.now() - t })); });
if (tasks.length || (JOBS > 1 && coopJobs.length)) {
  // the one pool: the page pieces and the co-op scripts, the longest first, JOBS at a time; then the ones kept out of it, two at a time; then
  // the ones that run alone
  const AFTER_TASKS = [];
  coopJobs.forEach((f, k) => (ALONE.includes(f) ? ALONE_TASKS : AFTER.includes(f) && JOBS > 1 ? AFTER_TASKS : tasks).push({ est: was[coopName(f)] || 60e3, run: async () => { runs[k] = await run1(f, !ALONE.includes(f)); } }));
  const order = tasks.slice().sort((a, b) => b.est - a.est); let next = 0; const tp = Date.now();
  await Promise.all(Array.from({ length: Math.min(JOBS, order.length) }, async () => { while (next < order.length) await order[next++].run(); }));
  { const a = AFTER_TASKS.sort((x, y) => y.est - x.est); let i = 0; await Promise.all([0, 1].map(async () => { while (i < a.length) await a[i++].run(); })); }
  for (const t of ALONE_TASKS) await t.run();
  // (a script that failed beside others gets one run alone before it counts: HQ, 2026-11-07, the club lane's land17 and land21 refused
  // twice on day2, beats and synergy under the lanes' load, none touching the club, each passing alone; a rerun costs one script, a refused
  // landing the whole check. A pass alone still gets a warning row, so a fault that shows only under load is named, never hidden)
  const coopOk = (r) => { if (r.e) return false; try { const j = JSON.parse(r.out.slice(r.out.indexOf('{'))), steps = j.checks ? j.checks.length : Object.values(j).filter((v) => typeof v === 'boolean').length; return (j.ok === true || (j.ok === undefined && steps > 0)) && !Object.values(j).includes(false) && !(j.errors || []).flat().length; } catch (x) { return false; } };
  for (let k = 0; k < runs.length; k++) if (runs[k] && !ALONE.includes(runs[k].f) && !coopOk(runs[k])) { const r2 = await run1(runs[k].f, false); if (coopOk(r2)) { say('warn', coopName(runs[k].f) + ' under load', `failed beside the others (${(runs[k].ms / 1000).toFixed(0)} s), passed alone (${(r2.ms / 1000).toFixed(0)} s)`); runs[k] = r2; } }
  if (tasks.closeH) await tasks.closeH();
  for (const rows of flush) for (const r of rows) sayRow(...r);
  for (const r of runs) if (r) coopRow(r);
  console.log(`(the pool: ${tasks.length} jobs ${JOBS} at a time, ${AFTER_TASKS.length} after it two at a time and ${ALONE_TASKS.length} alone, ${((Date.now() - tp) / 1000).toFixed(0)} s)`);
}
else if (coopJobs.length) {
  // (serial: as many at once as the machine has room for when the pool starts: three on a quiet Mac, two past a load of one per core, one
  // past two; each script's guard half again as long while it shares the machine. HQ, 2026-10-31: at a load of 24 from the lanes' own runs,
  // three at a time took day2, partner-solo, partner-swap and standin-clock past their 240 s and refused landings that had nothing to do with
  // them) (the load through dev/tools/load.mjs, os.loadavg() being 0 on Windows; two at most there: on the PC three wide took day2 past 360 s
  // and partner-solo's revive, both passing alone, 2026-11-02)
  const load = loadNow(), N = Math.max(1, +process.env.CS_COOP_JOBS || (load > CPUS * 2 ? 1 : load > CPUS ? 2 : Math.min(process.platform === 'win32' ? 2 : 3, Math.floor(CPUS / 3)))); let next = 0;
  if (N > 1) console.log(`co-op scripts ${N} at a time (load ${load.toFixed(1)} on ${CPUS} cores)`);
  // (the longest first, so they finish together: HQ's trial, 2026-10-30, at load 20: partner-solo 177 s, day2 160, prologue 142,
  // partner-swap 100, the rest under 75; a script not named here runs in the list's order after them)
  const LONG = ['partner-solo.mjs', 'day2-coop.mjs', 'prologue-coop.mjs', 'partner-swap.mjs', 'synergy-solo.mjs', 'standin-clock.mjs'], rank = (f) => { const i = LONG.indexOf(f); return i < 0 ? LONG.length : i; };
  const order = coopJobs.map((f, k) => k).filter((k) => !ALONE.includes(coopJobs[k])).sort((a, b) => rank(coopJobs[a]) - rank(coopJobs[b]) || a - b);
  await Promise.all(Array.from({ length: Math.min(N, order.length) }, async () => { while (next < order.length) { const k = order[next++]; runs[k] = await run1(coopJobs[k], N > 1); } }));
  for (const k of coopJobs.map((f, k) => k).filter((k) => ALONE.includes(coopJobs[k]))) runs[k] = await run1(coopJobs[k], N > 1);
  for (const r of runs) coopRow(r);
}
// (every run's times, by name, for the next run's pieces: kept across --only runs, which overwrite check.json)
try { const t = { ...was }; for (const r of results) if (r.ms) t[r.name] = r.ms; fs.mkdirSync(path.dirname(TIMES), { recursive: true }); fs.writeFileSync(TIMES, JSON.stringify(t)); } catch (e) { /* times are a hint */ }

// 7. approved, locked (CS-232), --approved: every look the user approved, drawn again and compared (dev/tools/approved.mjs, ~3 min)
if (flag('--approved')) { const ta = Date.now();
  try { const out = execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'approved.mjs')], { stdio: 'pipe', timeout: 900000 * SLACK }).toString(); const n = (out.match(/^same /gm) || []).length; say(true, 'approved', `${n} approved looks drawn the same`, Date.now() - ta); }
  catch (e) { say(false, 'approved', (String(e.stdout || '').split('\n').filter((l) => /^MOVED|^new|failed|threw/.test(l)).join(' · ') || String(e.message).split('\n')[0]).slice(0, 300), Date.now() - ta); }
}
// 6. the moment (CS-232), --moment-pages: a fight recorded in one page replays in another, the same every second (js/replay.js).
// If it splits, a moment the user saves won't show what they saw.
if (flag('--moment-pages')) { const tm = Date.now(); // (30 s, so only asked for: the page check 'moment' replays in the same page)
  try { const j = JSON.parse(execFileSync(process.execPath, [path.join(ROOT, 'dev', 'tools', 'moment.mjs'), 'selftest'], { stdio: 'pipe', timeout: 120000 * SLACK }).toString().trim().split('\n').pop());
    say(j.ok, 'moment pages', j.ok ? `${j.frames} frames replayed, ${j.checked} of ${j.checked} hashes the same` : `split: ${j.drift ? 'at ' + j.drift.sec + ' s' : j.errs[0] || 'frames ' + j.frames + ' of ' + j.recorded}`, Date.now() - tm); }
  catch (e) { say(false, 'moment pages', (String(e.stdout || '') + String(e.stderr || '')).split('\n').filter(Boolean).pop()?.slice(0, 200) || String(e.message).split('\n')[0], Date.now() - tm); }
}

// Approval baselines (the motion manual's idea, for AGENTS rule 12: never dull what the user approved). --save-baseline keeps
// every check's numbers in dev/baseline.json (commit it when the user approves a build); a full run then lists any number
// that moved more than 15%. A drift is a question, not a failure: tuning moves numbers on purpose. Subset runs (--only)
// start from different leftovers, so they aren't compared.
const BASE = path.join(ROOT, 'dev', 'baseline.json');
const nums = (r) => { const o = {}; if (r.data && typeof r.data === 'object' && !Array.isArray(r.data)) for (const [k, v] of Object.entries(r.data)) if (typeof v === 'number') o[k] = v; return o; };
if (flag('--save-baseline')) {
  const b = { at: new Date().toISOString(), seed: SEED, commit: (() => { try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT }).toString().trim(); } catch (e) { return '?'; } })(), checks: {} };
  for (const r of results) { const n = nums(r); if (Object.keys(n).length) b.checks[r.name] = n; }
  fs.writeFileSync(BASE, JSON.stringify(b, null, 1)); console.log(`baseline saved: dev/baseline.json (${Object.keys(b.checks).length} checks)`);
} else if (!ONLY && !PART && fs.existsSync(BASE)) {
  const b = JSON.parse(fs.readFileSync(BASE, 'utf8')), drift = [];
  for (const r of results) { const was = b.checks[r.name]; if (!was) continue; const now = nums(r);
    for (const [k, v] of Object.entries(was)) { const n = now[k]; if (n === undefined) { drift.push(`${r.name}.${k} gone`); continue; } const d = Math.abs(n - v) / Math.max(1, Math.abs(v)); if (d > 0.15) drift.push(`${r.name}.${k} ${v}→${n}`); } }
  // (a boot failure used to print "matches" here: it compared only the checks that ran, 2026-10-05)
  const notRun = Object.keys(b.checks).filter((n) => !results.some((r) => r.name === n && r.ok !== false));
  say(notRun.length ? false : drift.length ? 'warn' : true, 'baseline', notRun.length ? `not compared: ${notRun.join(', ')} didn't run or failed` : drift.length ? `moved since ${b.commit}: ${drift.join(', ')}` : `matches ${b.commit}`);
}
const failed = results.filter((r) => r.ok === false), warned = results.filter((r) => r.ok === 'warn');
fs.mkdirSync(SHOTS, { recursive: true });
fs.writeFileSync(path.join(SHOTS, 'check.json'), JSON.stringify({ at: new Date().toISOString(), seed: SEED, results }, null, 1));
console.log(`\n${results.length - failed.length - warned.length} passed · ${warned.length} warnings · ${failed.length} failed · ${((Date.now() - t0) / 1000).toFixed(1)} s · dev/shots/check.json`);
process.exit(failed.length ? 1 : 0);
