#!/usr/bin/env node
// Dev-only: the retroactive check, for every machine the user has worked on (2026-10-15: "for other machines where I have been working,
// there's probably also work like this references, research docs that they didn't commit ... commit everything (checking for dupes and
// conflicts ofc) to github to preserve all our hardwork"; "I want all of them too if possible").
//   node dev/tools/preserve.mjs             find what this machine holds that the repo doesn't, then commit and push it (resync + safe-commit)
//   node dev/tools/preserve.mjs --dry       find and list only
//   node dev/tools/preserve.mjs --links     also download every Twitter/X and YouTube link found in this machine's chats (yt-dlp)
//   node dev/tools/preserve.mjs --session <transcript.jsonl>   one chat only, run by the Stop hook after every turn (capture on paste)
// Where it looks, and what it does with each find (a file whose exact content the repo already holds under any path is a duplicate: skipped):
//   1. the checkout: untracked files under dev/refs, docs, dev/trailer/out, dev/music/out and handoff are committed; a tracked shared doc
//      with uncommitted lines is only listed: that is a merge by hand (AGENTS §4.7, <path>=<file>), never an automatic commit;
//   2. this machine's chats (Claude Code's ~/.claude/projects/<this checkout>/*.jsonl and Codex's ~/.codex/sessions/** run in this checkout;
//      only what the user typed, never tool output or another session's message): every image the user pasted goes to
//      dev/refs/chat/<date>-<session>-<words>/NN.<ext> with an index.md (when, and what the user said with it); every file the user named
//      (@"..." or a ~/ or /Users/ path) anywhere in their home folder, the Photos library's originals too, is copied beside them, that file
//      alone; every http(s) link the user typed (not localhost or example.com) goes to dev/refs/chat/links.md (--links fetches the Twitter/X
//      and YouTube ones beside it, under links/<id>.*), with every named path, still here or gone;
//   3. ~/Movies/CounterstanceRefs/**: every file not in the repo goes to dev/refs/clips/<the same subpath> (its home since 590c5bf);
//   4. ~/Desktop and ~/Downloads: video, gif and image files not in the repo by content are listed (not copied: the user says which).
// Its fixtures: node dev/hook-tests/preserve.mjs (dev/check.mjs runs it).
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import { execFileSync, spawnSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

// The checkout this looks at: the real one even when this file runs from check.mjs's snapshot copy (CS_SNAPSHOT_OF; the snapshot leaves
// dev/refs out, export-ignore, so from there every reference read as deleted and safe-commit's check failed on every commit, 2026-10-17),
// and with the real index (safe-commit's private index has no stat cache: git would rehash every file).
const ROOT = process.env.CS_SNAPSHOT_OF || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), dry = argv.includes('--dry'), links = argv.includes('--links');
const session = argv.includes('--session') ? path.resolve(argv[argv.indexOf('--session') + 1]) : null; // (one chat: the Stop hook, .claude/hooks/capture-paste.mjs)
const gitEnv = { ...process.env }; delete gitEnv.GIT_INDEX_FILE;
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 1 << 28, env: gitEnv }).toString();
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const blobSha1 = (buf) => crypto.createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const WATCH = ['dev/refs', 'docs', 'dev/trailer/out', 'dev/music/out', 'handoff'];
const MEDIA = /\.(mp4|mov|m4v|webm|mkv|gif|png|jpe?g|webp|heic|mp3|wav|m4a)$/i; // (no pdf: Downloads holds the user's own papers)
const out = [], toCommit = new Set();
const say = (s) => { out.push(s); console.log(s); };

// What the repo already holds, by content: plain blobs by sha1, LFS files by sha256.
const have = new Set();
for (const l of git('ls-files', '-s', '-z').split('\0')) if (l) have.add(l.split(/\s/)[1]);
for (const l of git('lfs', 'ls-files', '-l').split('\n')) if (l.length > 64) have.add(l.slice(0, 64));
const known = (buf) => have.has(blobSha1(buf)) || have.has(sha256(buf));

// 1. The checkout.
const untracked = session ? [] : git('ls-files', '--others', '--exclude-standard', '-z', '--', ...WATCH.filter((d) => fs.existsSync(path.join(ROOT, d)))).split('\0').filter(Boolean);
const dupes = [];
for (const f of untracked) {
  const buf = fs.readFileSync(path.join(ROOT, f));
  if (known(buf)) dupes.push(f); else toCommit.add(f);
}
const modified = session ? [] : git('diff', '--name-only', '-z', '--', ...WATCH).split('\0').filter(Boolean);
if (!session) say(`checkout: ${toCommit.size} untracked file(s) to commit under ${WATCH.join(', ')}${dupes.length ? `; ${dupes.length} duplicate(s) of committed content skipped` : ''}`);
if (modified.length) say(`  tracked docs with uncommitted lines (merge by hand, never automatic): ${modified.join(', ')}`);

// 2. This machine's chats: Claude Code's (~/.claude/projects/<this checkout>/*.jsonl) and Codex's (~/.codex/sessions/**, those run here).
// Only what the user typed counts: never tool output, a summary, a system note or another session's message (origin "peer").
const HOME = os.homedir(), proj = path.join(HOME, '.claude', 'projects', ROOT.replace(/[\/.]/g, '-').replace(/[^A-Za-z0-9-]/g, '-'));
const CHAT = 'dev/refs/chat', MEDIA_LINK = /https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com|youtu\.be|youtube\.com)\//;
const URLS = /https?:\/\/[^\s)\]"'<>`]+/g; // (every link the user typed: github.com/shader-effects-inc/shaders was missed on 2026-10-15)
const NOT_REF = /^https?:\/\/(?:localhost|127\.[\d.]+|0\.0\.0\.0|\[::1\]|[^\/:?#]*\.localhost|(?:[^\/:?#]*\.)?example\.(?:com|org|net))(?:[:\/?#]|$)/i;
const REFEXT = /\.(mp4|mov|m4v|webm|mkv|gif|png|jpe?g|webp|heic|mp3|wav|m4a|pdf)$/i;
// A path the user named: @"..." (how the app attaches a file, spaces and all) or a bare ~/ or /Users/ path with a media extension.
const PATHS = /@"([^"\n]+)"|(?:^|[\s(])@?((?:~|\/Users\/[^\/\s]+)\/[^\s"')\]]+?\.(?:mp4|mov|m4v|webm|mkv|gif|png|jpe?g|webp|heic|mp3|wav|m4a|pdf))(?=[\s"')\],.;:!?]|$)/gim;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 5).join('-');
const linkRows = new Map(), named = new Map(); let images = 0, imgDupes = 0, namedFiles = 0, sessions = 0;
const seen = new Set(), plan = [];
// Wanted: references the user knows they gave and no machine has yet (dev/refs/WANTED.md, a row each; its words become one pattern).
const WANTED = []; { const p = path.join(ROOT, 'dev/refs/WANTED.md'); if (fs.existsSync(p)) for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
  const m = l.match(/^\| ([^|]+?) \| `([^`]+)` \|/); if (m) WANTED.push({ name: m[1].trim(), words: m[2].split(' / ').map((w) => w.trim()).filter(Boolean), hits: [], files: [] }); } }
for (const w of WANTED) w.re = new RegExp(w.words.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
const walk = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []); } catch { return []; } };
const human = (d) => !d.isMeta && !d.isCompactSummary && !d.isSidechain && !d.toolUseResult && (!d.origin || d.origin.kind === 'human');
const dataImage = (u) => { const m = /^data:([^;]+);base64,(.+)$/s.exec(u || ''); return m && { type: 'image', source: { media_type: m[1], data: m[2] } }; };
const inRoot = (f) => f === ROOT || f.startsWith(ROOT + path.sep);
// One chat, either kind, as the user's messages: { ts, text, imgs }. A Codex chat run in another folder is not this game's: null.
function readChat(file) {
  let sid = path.basename(file, '.jsonl').replace(/^rollout-[\dT:-]+?-(?=[0-9a-f]{8}-)/, '').slice(0, 8), cwd = null; const msgs = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"user"') && !line.includes('"session_meta"')) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    let parts;
    if (d.type === 'session_meta' && d.payload) { cwd = d.payload.cwd || cwd; if (d.payload.id) sid = String(d.payload.id).slice(0, 8); continue; }
    if (d.type === 'user' && d.message) { if (!human(d)) continue; const c = d.message.content; parts = typeof c === 'string' ? [{ type: 'text', text: c }] : Array.isArray(c) ? c : []; }
    else if (d.type === 'response_item' && d.payload && d.payload.type === 'message' && d.payload.role === 'user')
      parts = (d.payload.content || []).map((p) => p && (p.type === 'input_text' ? { type: 'text', text: p.text } : p.type === 'input_image' ? dataImage(p.image_url) : null));
    else continue;
    let text = '';
    for (const p of parts) if (p && p.type === 'text' && typeof p.text === 'string') { const t = p.text.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, ''); if (t.trim() && !/^\s*(<|# AGENTS\.md instructions)|tool_result/.test(t.slice(0, 40))) text += t + '\n'; }
    if (/^This session is being continued/.test(text.trim())) continue;
    msgs.push({ ts: (d.timestamp || '').slice(0, 16).replace('T', ' '), text, imgs: parts.filter((p) => p && p.type === 'image' && p.source && p.source.data) });
  }
  return cwd && !inRoot(path.resolve(cwd)) ? null : { sid, msgs };
}
// The next free name in a folder, so a later turn of the same chat never writes over what an earlier one kept (capture on paste).
const freeName = (dir, base) => { if (!fs.existsSync(path.join(ROOT, dir, base))) return base; const e = path.extname(base), b = base.slice(0, -e.length || undefined);
  for (let i = 2; ; i++) if (!fs.existsSync(path.join(ROOT, dir, `${b}-${i}${e}`))) return `${b}-${i}${e}`; };
const nextNum = (dir, ext) => { const used = fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).map((f) => parseInt(f, 10)).filter((n) => n > 0) : [];
  for (let i = 1; ; i++) if (!used.includes(i) && !plan.some((p) => p.dir === dir && p.n === i)) return { n: i, name: `${String(i).padStart(2, '0')}.${ext}` }; };
const codexDirs = ['sessions', 'archived_sessions'].map((d) => path.join(HOME, '.codex', d));
const chats = session ? [session] : [...(fs.existsSync(proj) ? fs.readdirSync(proj).filter((f) => f.endsWith('.jsonl')).sort().map((f) => path.join(proj, f)) : []), ...codexDirs.flatMap(walk).filter((f) => f.endsWith('.jsonl')).sort()];
for (const file of chats) {
  const chat = readChat(file); if (!chat) continue;
  const { sid } = chat; let first = '', day = '', index = [];
  for (const { ts, text, imgs } of chat.msgs) {
    if (!first && text.trim()) { first = text.trim().slice(0, 80); day = ts.slice(0, 10); }
    const dir = path.posix.join(CHAT, `${day || ts.slice(0, 10)}-${sid}-${slug(first) || 'chat'}`), words = text.trim().replace(/\s+/g, ' ');
    const urls = [...text.matchAll(URLS)].map((m) => m[0].replace(/[.,;:!?*]+$/, '').replace(/[?&]s=\d+$/, '')).filter((u) => !NOT_REF.test(u));
    for (const u of urls) if (!linkRows.has(u)) linkRows.set(u, `${ts} · ${sid} · ${words.slice(0, 140)}`);
    const paths = [...text.matchAll(PATHS)].map((m) => (m[1] || m[2]).trim().replace(/^~(?=\/)/, HOME)).filter((f) => REFEXT.test(f));
    const shown = imgs.length || paths.length || urls.some((u) => MEDIA_LINK.test(u)), hit = shown ? WANTED.filter((w) => w.re.test(text)) : [];
    for (const w of hit) w.hits.push(`${ts} ${sid}: ${words.slice(0, 130)}${imgs.length ? ` [${imgs.length} image(s)]` : ''}`);
    const said = `${hit.length ? ' · WANTED: ' + hit.map((w) => w.name).join('; ') : ''} · ${ts} · ${words.slice(0, 300) || '(no words with it)'}`;
    for (const im of imgs) {
      const buf = Buffer.from(im.source.data, 'base64'), h = sha256(buf);
      if (known(buf) || seen.has(h)) { imgDupes++; continue; }
      seen.add(h); images++;
      const { n, name } = nextNum(dir, (im.source.media_type || 'image/png').split('/')[1].replace('jpeg', 'jpg'));
      plan.push({ dir, n, name, buf }); index.push({ dir, line: `- **${name}**${said}` });
    }
    // A file the user named, anywhere in their home folder (the Photos library's originals too: a chat named the wife's two pages there on
    // 2026-10-09): that file alone is copied, never the folder around it (the rest of the library is the user's own photos).
    for (const f of paths) {
      let real = f, st = null; try { real = fs.realpathSync(f); st = fs.statSync(real); } catch {}
      if (!named.has(f)) named.set(f, st ? 'still here' : 'gone');
      if (!st || !st.isFile() || !real.startsWith(HOME + path.sep) || inRoot(real) || /[\\/]\./.test(real.slice(HOME.length))) continue;
      const buf = fs.readFileSync(real), h = sha256(buf);
      if (known(buf) || seen.has(h)) continue;
      seen.add(h); namedFiles++;
      const name = freeName(dir, path.basename(real).replace(/[^\w.() -]+/g, '_'));
      plan.push({ dir, name, buf, from: real }); index.push({ dir, line: `- **${name}** (${f.replace(HOME, '~')})${said}` });
    }
  }
  if (!index.length) continue;
  sessions++;
  for (const dir of new Set(index.map((x) => x.dir))) {
    const p = path.join(ROOT, dir, 'index.md'), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : `# Pasted by the user, session ${sid} (${day}): ${first}\n\nFrom this machine's chat transcript (${os.hostname()}), kept by dev/tools/preserve.mjs.\n\n`;
    const add = index.filter((x) => x.dir === dir).map((x) => x.line + '\n').join('');
    if (!dry) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, old.replace(/\n*$/, '\n') + add); toCommit.add(path.relative(ROOT, p)); }
  }
}
for (const x of plan) if (!dry) { fs.mkdirSync(path.join(ROOT, x.dir), { recursive: true }); fs.writeFileSync(path.join(ROOT, x.dir, x.name), x.buf); toCommit.add(path.posix.join(x.dir, x.name)); }
say(`chats: ${chats.length} transcript(s); ${images} pasted image(s) and ${namedFiles} named file(s) from ${sessions} session(s) ${dry ? 'would go' : 'went'} to ${CHAT}/ (${imgDupes} image(s) already in the repo or repeated); ${linkRows.size} link(s); ${named.size} file path(s) the user named (${[...named.values()].filter((v) => v === 'gone').length} gone)`);
for (const x of plan.filter((x) => x.from).slice(0, 30)) say(`    + ${x.dir}/${x.name} ← ${x.from.replace(HOME, '~').split(path.sep).join('/')}`);
if (linkRows.size || named.size) {
  const p = path.join(ROOT, CHAT, 'links.md'), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '# Links and files the user sent in chat\n\nKept by dev/tools/preserve.mjs from each machine\'s transcripts; `--links` downloads each under links/.\n';
  let add = '';
  for (const [u, ctx] of linkRows) if (!old.includes(u)) add += `- ${u} · ${ctx}\n`;
  for (const [f, st] of named) if (!old.includes(f)) add += `- file ${f} · ${st} on ${os.hostname()}\n`;
  if (add && !dry) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, old + add); toCommit.add(path.relative(ROOT, p)); }
  if (add) say(`  new in links.md:\n${add.trimEnd().split('\n').map((l) => '    ' + l.slice(0, 160)).join('\n')}`);
}
const linksOld = fs.existsSync(path.join(ROOT, CHAT, 'links.md')) ? fs.readFileSync(path.join(ROOT, CHAT, 'links.md'), 'utf8') : '';
if (links && !dry) for (const u of linkRows.keys()) {
  if (linksOld.includes(u)) continue; // (seen before: fetched then, or it had no media)
  if (!MEDIA_LINK.test(u)) continue; // (yt-dlp is for Twitter/X and YouTube: a github or docs link is kept as a row only)
  const id = (u.match(/(?:status|v=|youtu\.be\/|shorts\/)[\/=]?([A-Za-z0-9_-]{6,})/) || [])[1];
  if (!id || git('ls-files', '-z', '--', 'dev/refs').includes(id)) continue; // (already fetched somewhere under dev/refs)
  const dir = path.join(ROOT, CHAT, 'links'); fs.mkdirSync(dir, { recursive: true }); const before = new Set(fs.readdirSync(dir));
  const r = spawnSync('yt-dlp', ['-q', '--no-warnings', '--no-playlist', '-o', `${CHAT}/links/%(id)s.%(ext)s`, u], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] });
  const got = fs.readdirSync(dir).filter((f) => !before.has(f) && !/\.part$/.test(f)); // (yt-dlp names a tweet's video by its media id, not the post's)
  for (const f of got) toCommit.add(`${CHAT}/links/${f}`);
  if (r.status === 0 && got.length) say(`  fetched ${u} → ${got.join(', ')}`); else say(`  could not fetch ${u}: ${r.stderr.toString().trim().split('\n').pop() || 'no media'}`);
}

// The reference clips folder (~/Movies/CounterstanceRefs, where the 2026-10-09 recordings, 2B's chapters and the Apex slides lived only on
// one Mac until 590c5bf): every file not in the repo by content goes to dev/refs/clips/<the same subpath>, their home now (its README).
const CLIPS = path.join(HOME, 'Movies', 'CounterstanceRefs'), clips = [];
if (!session) for (const f of walk(CLIPS)) {
  let buf; try { buf = fs.readFileSync(f); } catch { continue; } const h = sha256(buf);
  if (known(buf) || seen.has(h)) continue; seen.add(h);
  const rel = path.relative(CLIPS, f).split(path.sep).join('/'), at = path.posix.join('dev/refs/clips', rel), dest = path.join(ROOT, at);
  if (fs.existsSync(dest) && sha256(fs.readFileSync(dest)) === h) continue; // (copied before, not committed yet: the checkout pass has it)
  const name = path.posix.join(path.posix.dirname(at), freeName(path.posix.dirname(at), path.posix.basename(at))); clips.push(`${name} ← ${f.replace(HOME, '~').split(path.sep).join('/')}`); // (forward slashes on Windows too: one report everywhere)
  if (!dry) { fs.mkdirSync(path.dirname(path.join(ROOT, name)), { recursive: true }); fs.writeFileSync(path.join(ROOT, name), buf); toCommit.add(name); }
}
if (!session) say(`clips: ${clips.length} file(s) in ~/Movies/CounterstanceRefs not in the repo ${dry ? 'would go' : 'went'} to dev/refs/clips/${fs.existsSync(CLIPS) ? '' : ' (no such folder here)'}`);
for (const c of clips.slice(0, 30)) say(`    + ${c}`);

// The wanted list, on disk: a file named like one of its words, in the user's folders, is copied in.
const HOMES = ['Desktop', 'Downloads', 'Movies', 'Pictures', 'Documents'].map((d) => path.join(os.homedir(), d)).filter((d) => fs.existsSync(d));
for (const w of WANTED) {
  if (session) { if (w.hits.length) say(`wanted, ${w.name}: ${w.hits.length} message(s) in this chat with images, a path or a link`); continue; }
  const names = w.words.filter((x) => x.length > 3), args = ['-L', ...HOMES, '-maxdepth', '4', '-type', 'f', '-not', '-path', `${ROOT}/*`, '(', ...names.flatMap((x, i) => (i ? ['-o'] : []).concat(['-iname', `*${x}*`])), ')'];
  const found = names.length ? spawnSync('find', args, { encoding: 'utf8', maxBuffer: 1 << 24 }).stdout.split('\n').filter((f) => f && MEDIA.test(f)) : [];
  for (const f of found) { let buf; try { buf = fs.readFileSync(f); } catch { continue; } if (known(buf)) continue;
    const dest = path.posix.join('dev/refs/wanted', slug(w.name), path.basename(f)); w.files.push(f);
    if (!dry) { fs.mkdirSync(path.dirname(path.join(ROOT, dest)), { recursive: true }); fs.copyFileSync(f, path.join(ROOT, dest)); toCommit.add(dest); } }
  say(`wanted, ${w.name}: ${w.hits.length ? `${w.hits.length} chat message(s) here with images, a path or a link` : 'nothing in this machine\'s chats'}; ${w.files.length ? `${w.files.length} file(s) on disk ${dry ? 'would go' : 'went'} to dev/refs/wanted/${slug(w.name)}/` : 'no file on disk'}`);
  for (const h of w.hits.slice(0, 4)) say(`    ${h}`);
  for (const f of w.files.slice(0, 4)) say(`    ${f}`);
}

// 4. Loose media on the Desktop and in Downloads.
const loose = [];
if (!session) for (const d of ['Desktop', 'Downloads']) { const dir = path.join(os.homedir(), d); if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) if (MEDIA.test(f)) { const p = path.join(dir, f); try { const st = fs.statSync(p); if (st.isFile() && !known(fs.readFileSync(p))) loose.push(`${p} (${(st.size / 1048576).toFixed(1)} MB)`); } catch {} } }
const record = out.length; // (the commit message carries what was committed, never the loose list: the user's Desktop and Downloads are theirs)
if (!session) say(loose.length ? `loose media not in the repo, in ~/Desktop and ~/Downloads (say which to keep; dev/refs/<topic>/):\n${loose.map((l) => '    ' + l).join('\n')}` : 'no loose media on the Desktop or in Downloads');

if (dry || !toCommit.size) { say(dry ? '(dry run: nothing written)' : 'nothing to commit'); process.exit(0); }
// Commit, through the one door (AGENTS §4.7).
const r0 = spawnSync(process.execPath, ['dev/tools/resync.mjs'], { cwd: ROOT, stdio: 'inherit' }); if (r0.status !== 0) process.exit(1);
const msg = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cs-preserve-')), 'msg.txt'), files = [...toCommit];
fs.writeFileSync(msg, `${session ? `Pasted in chat, kept: ${files.length} file(s) from session ${path.basename(session).slice(0, 8)} (capture on paste, dev/tools/preserve.mjs --session)` : `Preserved from ${os.hostname()}: ${files.length} file(s) this machine held that the repo didn't (dev/tools/preserve.mjs)`}\n\nAsked: "commit everything (checking for dupes and conflicts ofc) to github to preserve all our hardwork" (2026-10-15).\n${out.slice(0, record).join('\n')}\nChecked: every file deduplicated by content against the repo (blob sha1 and LFS sha256) before adding.\nNot checked: node dev/check.mjs (references and notes only, nothing the game loads).\n`);
const r = spawnSync(process.execPath, ['dev/tools/safe-commit.mjs', '--msg', msg, '--push', ...files], { cwd: ROOT, stdio: 'inherit' });
process.exit(r.status);
