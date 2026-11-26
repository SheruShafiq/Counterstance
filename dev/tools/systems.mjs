#!/usr/bin/env node
// Dev-only: the systems map, printed at every session start beside the digest (2026-10-14). The docs diet (2026-10-05) left the code's
// shape in docs/guide/architecture.md, read "when the work needs it", and sessions building a feature didn't know what already existed:
// the user, FB-720: "You keep building small individual components rather than systems ... I asked for impact on ground you made one
// decal design and have been hammering it everywhere". Generated from the code every time (never by hand, so it can't go stale):
// the shared systems first (what other files call, and how often: extend these), then every file in load order with what it owns.
//   node dev/tools/systems.mjs            the map (~3-4k tokens)
//   node dev/tools/systems.mjs Fx         one system: every member other files call, and who calls it
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const order = JSON.parse(html.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));

// a file's code without its // comments (a name in a comment isn't a use); strings stay, a // inside one is rare enough here
const strip = (src) => src.replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const files = order.map((f) => {
  const src = fs.readFileSync(path.join(repo, 'js', f + '.js'), 'utf8'), code = strip(src);
  const head = (src.split('\n').find((l) => l.startsWith('//')) || '').replace(/^\/\/\s*/, '').replace(/^─+\s*/, '')
    .replace(/^Counterstance( 3D)?\s*·\s*/, '').replace(/[\s─�]+$/, '').trim();
  const defs = [...code.matchAll(/^(?:const|let|var|function|class)\s+([A-Z][\w$]*)/gm)].map((m) => m[1]);
  const adds = [...new Set([...code.matchAll(/^Object\.assign\((\w+),/gm)].map((m) => m[1]))];
  return { f, src, code, head, defs, adds, lines: src.split('\n').length };
});
const owner = new Map(); for (const x of files) for (const d of x.defs) if (!owner.has(d)) owner.set(d, x.f);

// who uses each global from outside its own file, and which members
const use = new Map(); // name -> { files: Set, members: Map(member -> count) }
for (const [name, home] of owner) {
  const u = { files: new Set(), members: new Map() }, re = new RegExp(`(?<![\\w$.])${name.replace('$', '\\$')}\\b(?:\\.(\\w+))?`, 'g');
  // a file with its own local or parameter of the same name (const P = Player, (A, b) => ...) is shadowing it, not using it
  const own = new RegExp(`(?:\\b(?:const|let|var)\\s+|[(,{]\\s*)${name.replace('$', '\\$')}\\s*(?:[=,)}]|=>)`);
  for (const x of files) {
    if (x.f === home || own.test(x.code)) continue;
    let hit = false;
    for (const m of x.code.matchAll(re)) { hit = true; if (m[1]) u.members.set(m[1], (u.members.get(m[1]) || 0) + 1); }
    if (hit) u.files.add(x.f);
  }
  use.set(name, u);
}
const top = (u, n) => [...u.members].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => `${k}${c > 1 ? '×' + c : ''}`).join(' ');

const q = process.argv[2];
if (q) {
  const u = use.get(q); if (!u) { console.log(`no top-level global named ${q} (node dev/tools/atlas.mjs ${q} finds members)`); process.exit(1); }
  const extra = files.filter((x) => x.adds.includes(q)).map((x) => x.f);
  console.log(`${q}: defined in js/${owner.get(q)}.js${extra.length ? `, extended by ${extra.map((f) => `js/${f}.js`).join(', ')}` : ''}; used by ${u.files.size} other files: ${[...u.files].join(', ')}`);
  console.log(`members called from outside: ${top(u, 99) || '(the name itself only)'}`);
  process.exit(0);
}

const out = [];
out.push('# The systems map (generated from the code at session start: node dev/tools/systems.mjs; one system: ... systems.mjs <Name>)');
out.push('BUILD THE SYSTEM, NOT THE PIECE (CLAUDE.md, "Systems, not hacks"): before adding a feature, find the system below that already owns it and extend it, so every');
out.push('case falls out of one rule. If none fits, build it as a system other files can call, not a one-off in the file you happen to be in.');
out.push('Classic scripts, one global scope, loaded in this order (index.html `files`); a later file can extend an earlier global (Object.assign).');
out.push('');
out.push('## Shared systems (used by the most other files: their most-called members)');
const hubs = [...use].filter(([, u]) => u.files.size >= 4).sort((a, b) => b[1].files.size - a[1].files.size).slice(0, 34);
for (const [n, u] of hubs) out.push(`${n} (${owner.get(n)}.js, ${u.files.size} files): ${top(u, 9) || '(a value, used whole)'}`);
out.push('');
out.push('## Every file, in load order: lines · what it is · what it owns (others call these) · +N kept to itself');
for (const x of files) {
  const shared = x.defs.filter((d) => owner.get(d) === x.f && use.get(d).files.size).sort((a, b) => use.get(b).files.size - use.get(a).files.size);
  const own = x.defs.length - shared.length;
  const parts = [`${x.f} ${x.lines} · ${x.head.slice(0, 120)}`];
  if (shared.length) parts.push(`owns ${shared.slice(0, 7).join(' ')}${shared.length > 7 ? ` +${shared.length - 7} more` : ''}`);
  if (x.adds.length) parts.push(`extends ${x.adds.join(' ')}`);
  if (own) parts.push(`+${own} internal`);
  out.push(parts.join(' · '));
}
// the dev tools: every name, and in full the ones marked '// @system' (a tool built for every case, not one: read before building another)
{ const dir = path.join(repo, 'dev', 'tools'), names = fs.readdirSync(dir).filter((f) => /\.(mjs|py)$/.test(f)).sort(), sys = [];
  for (const f of names) { const src = fs.readFileSync(path.join(dir, f), 'utf8'); if (/^\/\/ @system\b/m.test(src)) sys.push(`dev/tools/${f}: ${src.split('\n').slice(0, 2).join(' ').replace(/\/\/\s*(Dev-only:\s*)?/g, '').slice(0, 330)}`); }
  out.push(''); out.push('## Dev tools (dev/tools; the systems among them in full, marked // @system)'); for (const l of sys) out.push(l);
  out.push(names.map((f) => f.replace(/\.(mjs|py)$/, '')).join(' ')); }
console.log(out.join('\n'));
