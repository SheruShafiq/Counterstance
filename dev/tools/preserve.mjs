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
//   2. this machine's chats (~/.claude/projects/<this checkout>/*.jsonl): every image the user pasted goes to
//      dev/refs/chat/<date>-<session>-<words>/NN.<ext> with an index.md (when, and what the user said with it); every x.com, twitter.com,
//      youtube.com and youtu.be link the user sent goes to dev/refs/chat/links.md (--links fetches each beside it, under links/<id>.*);
//      every ~/Desktop or ~/Downloads media path the user named is listed as still here or gone;
//   3. ~/Desktop and ~/Downloads: video, gif and image files not in the repo by content are listed (not copied: the user says which).
import { execFileSync, spawnSync } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const argv = process.argv.slice(2), dry = argv.includes('--dry'), links = argv.includes('--links');
const session = argv.includes('--session') ? path.resolve(argv[argv.indexOf('--session') + 1]) : null; // (one chat: the Stop hook, .claude/hooks/capture-paste.mjs)
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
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

// 2. This machine's chats.
const proj = path.join(os.homedir(), '.claude', 'projects', ROOT.replace(/[\/.]/g, '-').replace(/[^A-Za-z0-9-]/g, '-'));
const CHAT = 'dev/refs/chat', LINK = /https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com|youtu\.be|youtube\.com)\/[^\s)\]"'<>]+/g;
const PATHS = /\/Users\/[^\s"')\]]+?\.(?:mp4|mov|m4v|webm|mkv|gif|png|jpe?g|webp|heic)/gi;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 5).join('-');
const linkRows = new Map(), named = new Map(); let images = 0, imgDupes = 0, sessions = 0;
const seenImg = new Set();
// Wanted: references the user knows they gave and no machine has yet (dev/refs/WANTED.md, a row each; its words become one pattern).
const WANTED = []; { const p = path.join(ROOT, 'dev/refs/WANTED.md'); if (fs.existsSync(p)) for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
  const m = l.match(/^\| ([^|]+?) \| `([^`]+)` \|/); if (m) WANTED.push({ name: m[1].trim(), words: m[2].split(' / ').map((w) => w.trim()).filter(Boolean), hits: [], files: [] }); } }
for (const w of WANTED) w.re = new RegExp(w.words.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
const chats = session ? [session] : fs.existsSync(proj) ? fs.readdirSync(proj).filter((f) => f.endsWith('.jsonl')).sort().map((f) => path.join(proj, f)) : [];
for (const file of chats) {
  const sid = path.basename(file).slice(0, 8); let first = '', day = '', n = 0, index = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('"type":"user"')) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    if (d.type !== 'user') continue;
    const c = d.message && d.message.content, ts = (d.timestamp || '').slice(0, 16).replace('T', ' ');
    const parts = typeof c === 'string' ? [{ type: 'text', text: c }] : Array.isArray(c) ? c : [];
    let text = '';
    for (const p of parts) if (p && p.type === 'text' && !/^<|tool_result/.test(p.text.slice(0, 40))) text += p.text + '\n';
    if (!first && text.trim()) { first = text.trim().slice(0, 80); day = ts.slice(0, 10); }
    for (const m of text.matchAll(LINK)) { const u = m[0].replace(/[?&]s=\d+$/, ''); if (!linkRows.has(u)) linkRows.set(u, `${ts} · ${sid} · ${text.trim().replace(/\s+/g, ' ').slice(0, 140)}`); }
    for (const m of text.matchAll(PATHS)) if (!named.has(m[0])) named.set(m[0], fs.existsSync(m[0]) ? 'still here' : 'gone');
    const imgs = parts.filter((p) => p && p.type === 'image' && p.source && p.source.data);
    const shown = (imgs.length || PATHS.test(text) || LINK.test(text)) && !/^This session is being continued/.test(text.trim()), hit = shown ? WANTED.filter((w) => w.re.test(text)) : []; PATHS.lastIndex = LINK.lastIndex = 0;
    for (const w of hit) w.hits.push(`${ts} ${sid}: ${text.trim().replace(/\s+/g, ' ').slice(0, 130)}${imgs.length ? ` [${imgs.length} image(s)]` : ''}`);
    if (!imgs.length) continue;
    const dir = path.join(CHAT, `${day || ts.slice(0, 10)}-${sid}-${slug(first) || 'chat'}`);
    for (const im of imgs) {
      const buf = Buffer.from(im.source.data, 'base64'), h = sha256(buf);
      if (known(buf) || seenImg.has(h)) { imgDupes++; continue; }
      seenImg.add(h); n++; images++;
      const ext = (im.source.media_type || 'image/png').split('/')[1].replace('jpeg', 'jpg'), name = `${String(n).padStart(2, '0')}.${ext}`;
      if (!dry) { fs.mkdirSync(path.join(ROOT, dir), { recursive: true }); fs.writeFileSync(path.join(ROOT, dir, name), buf); toCommit.add(path.posix.join(dir, name)); }
      index.push(`- **${name}**${hit.length ? ' · WANTED: ' + hit.map((w) => w.name).join('; ') : ''} · ${ts} · ${text.trim().replace(/\s+/g, ' ').slice(0, 300) || '(no words with it)'}`);
    }
  }
  if (index.length) {
    sessions++;
    if (!dry) { const p = path.join(ROOT, CHAT, `${day}-${sid}-${slug(first) || 'chat'}`, 'index.md'); fs.writeFileSync(p, `# Pasted by the user, session ${sid} (${day}): ${first}\n\nFrom this machine's chat transcript (${os.hostname()}), kept by dev/tools/preserve.mjs.\n\n${index.join('\n')}\n`); toCommit.add(path.relative(ROOT, p)); }
  }
}
say(`chats: ${images} pasted image(s) from ${sessions} session(s) ${dry ? 'would go' : 'went'} to ${CHAT}/ (${imgDupes} already in the repo or repeated); ${linkRows.size} link(s); ${named.size} file path(s) the user named (${[...named.values()].filter((v) => v === 'gone').length} gone)`);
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
  const id = (u.match(/(?:status|v=|youtu\.be\/|shorts\/)[\/=]?([A-Za-z0-9_-]{6,})/) || [])[1];
  if (!id || git('ls-files', '-z', '--', 'dev/refs').includes(id)) continue; // (already fetched somewhere under dev/refs)
  const dir = path.join(ROOT, CHAT, 'links'); fs.mkdirSync(dir, { recursive: true }); const before = new Set(fs.readdirSync(dir));
  const r = spawnSync('yt-dlp', ['-q', '--no-warnings', '--no-playlist', '-o', `${CHAT}/links/%(id)s.%(ext)s`, u], { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] });
  const got = fs.readdirSync(dir).filter((f) => !before.has(f) && !/\.part$/.test(f)); // (yt-dlp names a tweet's video by its media id, not the post's)
  for (const f of got) toCommit.add(`${CHAT}/links/${f}`);
  if (r.status === 0 && got.length) say(`  fetched ${u} → ${got.join(', ')}`); else say(`  could not fetch ${u}: ${r.stderr.toString().trim().split('\n').pop() || 'no media'}`);
}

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

// 3. Loose media on the Desktop and in Downloads.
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
