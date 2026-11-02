#!/usr/bin/env node
// Dev-only: where the project stands, in ~2k tokens, generated from BOARD.md, QUESTIONS and git (the docs diet,
// 2026-10-05: the user, "its also getting enormous and a drag to keep up with"). A session reads this instead of all of BOARD.md
// (33.6k tokens, more than one read returns, so DONE and REJECTED, the lists that protect the user's trust, were the part cut).
// Claude Code prints it at every session start (.claude/hooks/session-start.sh); any other agent runs it first.
//   node dev/tools/digest.mjs
import './hide-windows.mjs'; // (first: no console windows on Windows, 2026-11-02)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (f) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } };
const git = (...a) => { try { return execFileSync('git', ['-C', ROOT, ...a], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } };
const B = read('BOARD.md'), Q = read('docs/QUESTIONS.md');
const section = (n) => { const m = B.match(new RegExp(`^## ${n}\\..*$([\\s\\S]*?)(?=^## \\d|$(?![\\s\\S]))`, 'm')); return m ? m[1] : ''; };
const clean = (t, w) => { t = t.replace(/\*\*|`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim(); return t.length > w ? t.slice(0, w - 1) + '…' : t; };
const cards = (sec, w = 110) => [...sec.matchAll(/^\| (CS-\d+)\s*\| (.*?) \|/gm)].map((m) => `${m[1]} ${clean(m[2], w)}`);
const L = [];
L.push(`# Counterstance, where it stands (generated ${new Date().toISOString().slice(0, 10)} from BOARD.md, QUESTIONS and git: node dev/tools/digest.mjs)`);
L.push('HOW TO WORK WITH THE USER: their second brain, not their executor. Examine every message before you build: challenge it, bring ideas, recommend; they decide. Small fixes and plain go-aheads just get done (AGENTS §2).');
L.push(`git: ${git('log', '-1', '--format=%h %ad %s', '--date=short').slice(0, 120)}`);
const dirty = git('status', '--short').split('\n').filter((l) => l && !/\.DS_Store/.test(l));
if (dirty.length) L.push(`uncommitted here (maybe another agent's work: don't sweep it into your commit): ${dirty.slice(0, 8).map((l) => l.trim()).join(', ')}${dirty.length > 8 ? ` +${dirty.length - 8}` : ''}`);
const loose = git('ls-files', '--others', '--exclude-standard', '--', 'dev/refs', 'docs', 'dev/trailer/out', 'dev/music/out').split('\n').filter(Boolean);
if (loose.length) L.push(`${loose.length} reference(s) or note(s) on this machine not in the repo: node dev/tools/preserve.mjs (--dry to look; AGENTS §1.6)`);
try { const j = JSON.parse(read('dev/shots/check.json')), r = j.results || []; L.push(`last check on this machine: ${j.at.slice(0, 16).replace('T', ' ')} · ${r.filter((x) => x.ok === true).length} pass, ${r.filter((x) => x.ok === 'warn').length} warn, ${r.filter((x) => x.ok === false).length} fail${r.filter((x) => x.ok !== true).map((x) => ` · ${x.ok === false ? 'FAIL' : 'warn'} ${x.name}`).join('')}`); } catch (e) { L.push('last check: none on this machine (node dev/check.mjs)'); }
// the newest frame line per device from dev/perf (CS-139: a number per build; the F3 overlay's report, js/hud.js Perf.report)
try { const dir = path.join(ROOT, 'dev', 'perf'), by = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.txt')).sort()) for (const r of fs.readFileSync(path.join(dir, f), 'utf8').split('== perf report ').slice(1)) { const g = (k) => (r.match(new RegExp(`^${k}: (.*)$`, 'm')) || [, ''])[1], at = r.slice(0, 16); if (!by[g('device')] || at >= by[g('device')].at) by[g('device')] = { at, build: g('build'), gfx: g('graphics').split(' ·')[0], frame: g('frame'), load: g('load').split(' ')[0], scene: g('scene').split(' ·').slice(0, 2).join(' ·') }; }
  const ds = Object.entries(by); if (ds.length) L.push('frames (dev/perf, newest per device):', ...ds.map(([d, v]) => `  ${d} · ${v.at.replace('T', ' ')} · ${v.build} · ${v.gfx} · ${v.scene} · ${v.frame} · Mac load ${v.load}`)); } catch (e) { /* no reports yet */ }
const settle = B.match(/^\*\*Still to be settled\*\*.*$/m); if (settle) L.push(clean(settle[0], 400));
const inProg = cards(section(3)); L.push(`\n## In progress (${inProg.length})`, ...inProg);
const needs = cards(section(1), 90); L.push(`\n## Waiting on the user (${needs.length})`, ...needs);
const tt = cards(section(4), 90); L.push(`\n## To test (${tt.length} batches; the newest 5)`, ...tt.slice(0, 5));
const ready = cards(section(2), 90); L.push(`\n## Ready (${ready.length}; the first 8 by priority)`, ...ready.slice(0, 8));
L.push('\n## Approved: never dull these (rule 12; BOARD.md §5 has the user\'s words)');
for (const m of section(5).matchAll(/^\| ([^|]{2,40}?)\s*\| (.*?)\s*\|\s*$/gm)) { if (/^(Area|-)/.test(m[1])) continue; const bold = [...m[2].matchAll(/\*\*([^*]{3,70})\*\*/g)].map((x) => x[1]); L.push(`- ${m[1].trim()}: ${clean(bold.length ? bold.slice(0, 4).join('; ') : m[2], 150)}`); }
L.push('\n## Rejected: never bring back (BOARD.md §6)');
for (const m of section(6).matchAll(/^\| (.+?)\s*\| (.+?)\s*\|\s*$/gm)) { if (/^(What|-)/.test(m[1])) continue; L.push(`- ${clean(m[1], 120)}`); }
// the commit message is the record since 2026-10-07 (the CHANGELOG repeated it): its subject, and what the pass didn't check
L.push('\n## The last 3 passes (git log; each body has Asked, Checked, Not checked)', ...git('log', '-3', '--format=%h %ad %s%x1f%b%x1e', '--date=short').split('\x1e').filter((c) => c.trim()).map((c) => { const [s, b = ''] = c.trim().split('\x1f'), nc = b.match(/^\**Not checked:?\**:?\s*(.*)$/mi); return `- ${clean(s, 140)}${nc ? `\n  not checked: ${clean(nc[1], 140)}` : ''}`; }));
const open = []; let inOpen = false;
for (const line of Q.split('\n')) { if (/^## /.test(line)) inOpen = /^## Open/i.test(line) || /^## Still to decide/i.test(line); const m = inOpen && line.match(/^(\d{1,3})\. (.*)$/); if (m && !/^\*\*Answered|^Answered|^\*\*Withdrawn/.test(m[2])) open.push([+m[1], clean(m[2], 90)]); }
open.sort((a, b) => b[0] - a[0]);
L.push(`\n## Open questions (${open.length}; the newest 8, docs/QUESTIONS.md)`, ...open.slice(0, 8).map(([n, t]) => `Q${n} ${t}`));
L.push('\nRead next only what the task needs: AGENTS.md says where (docs/guide/ for how the code and the tools work; node dev/tools/doc.mjs to read one section of a big doc).');
console.log(L.join('\n'));
