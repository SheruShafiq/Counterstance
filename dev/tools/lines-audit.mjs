// Every story line in the game against Storyboard.md (HQ, 2026-11-03: "audit every story line in the game against Storyboard.md ...
// typos, truncations, lines that cut mid-word, speakers' names, any line that runs off its box"). Reads the { who, text } lines in js/*.js
// (Dialogue.talk / aside, the scenes' line lists; a text array's every variant), normalises both sides (case, quotes, dashes, punctuation,
// the storyboard's stage directions) and prints each line the storyboard doesn't hold, with its file:line, its speaker, why, and the
// storyboard's nearest line (a typo or a cut sits near its line). Lines marked "(written" in their comment are the game's own (left out
// unless --all). Then the other way: each storyboard line with a speaker the game never says (a cut, a truncation, or a beat not built).
//   node dev/tools/lines-audit.mjs [--all] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), ALL = args.includes('--all'), JSON_ = args.includes('--json');
const norm = (t) => t.toLowerCase().replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[—–-]/g, ' ').replace(/\*/g, '').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
// (the storyboard's stage directions, *(beat)*, *(scrolling)*, are not spoken)
const dir = (t) => t.replace(/\*\([^)]*\)\*/g, ' ').replace(/\([^)]*\)/g, ' ');
const SB = fs.readFileSync(path.join(root, 'Storyboard.md'), 'utf8'), sb = norm(dir(SB)), sbLines = SB.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 3);
// the storyboard's spoken lines, each with its speaker ("- **WHO:** text", a stage direction before the name allowed): a line the game says
// in the storyboard's words must be said by one of the storyboard's speakers of those words (story QA, 2026-11-04, from the retired
// dev/tools/lines.mjs; an echo, "Brown." / "Brown.", has both)
const spk = (w) => String(w).toUpperCase().replace(/^THE /, '').trim();
const sbSaid = SB.split(/\r?\n/).map((l) => /^\s*[-*]\s+(?:\*\([^)]*\)\*\s*)?\*\*([^*:]+):\*\*\s*(.*)$/.exec(l)).filter(Boolean).map((m) => ({ who: spk(m[1]), text: norm(dir(m[2])) }));
const words = (t) => new Set(norm(t).split(' ').filter(Boolean));
const nearest = (t) => { const a = words(t); let best = null, bs = 0; for (const l of sbLines) { const b = words(l); let n = 0; for (const w of a) if (b.has(w)) n++; const sc = n / Math.max(1, a.size); if (sc > bs) { bs = sc; best = l; } } return bs >= 0.6 ? { line: best.slice(0, 160), score: +bs.toFixed(2) } : null; };
// (v / c: cutscene.js's own keys for the two)
const WHO = new Set(['VEE', 'CLYDE', 'TOBIAS', 'RAFE', 'OKAFOR', 'HAL', 'MARA', 'NOOR', 'BROADCAST', 'NEWS', 'RADIO', 'PA', 'PRIEST', 'THE PRIEST', 'KID', 'VOICE', 'IMPLANT', 'PLANET AI', 'DRONE', 'STALL', 'OLD TOBIAS', 'THE MAN', 'V', 'C']);
// a quoted JS string: '...', "..." or `...` (no ${})
const Q = String.raw`'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|\x60(?:[^\x60\\$]|\\.)*\x60`;
const re = new RegExp(String.raw`who:\s*(${Q})\s*,\s*text:\s*(\[(?:\s*(?:${Q})\s*,?)+\]|${Q})`, 'g');
const reP = new RegExp(String.raw`\[\s*(${Q})\s*,\s*(${Q})\s*\]`, 'g'), reS = new RegExp(String.raw`(['"])([A-Z][A-Z .]+): ((?:(?!\1)[^\\]|\\.)*)\1`, 'g');
const unq = (s) => { const q = s[0], b = s.slice(1, -1); return q === '`' ? b : b.replace(/\\(['"\\])/g, '$1'); };
const out = [], spoken = [];
for (const f of fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(root, 'js', f), 'utf8'), L = src.split('\n');
  // the three shapes: { who, text } (a text array's every variant); ['WHO', 'text'] pairs (day2.js's before/after); 'WHO: text' strings
  // (campaign.js's walk lines)
  const found = [...[...src.matchAll(re)].map((m) => ({ i: m.index, who: unq(m[1]), texts: m[2].startsWith('[') ? [...m[2].matchAll(new RegExp(Q, 'g'))].map((x) => unq(x[0])) : [unq(m[2])] })),
    ...[...src.matchAll(reP)].map((m) => ({ i: m.index, who: unq(m[1]), texts: [unq(m[2])] })).filter((o) => /^[A-Z][A-Z .]+$/.test(o.who) && /[a-z].* /.test(o.texts[0])),
    ...[...src.matchAll(reS)].map((m) => ({ i: m.index, who: m[2], texts: [m[3].replace(/\\(['"\\])/g, '$1')] })).filter((o) => WHO.has(o.who))];
  for (const m of found) {
    const line = src.slice(0, m.i).split('\n').length, who = m.who, texts = m.texts, written = /\(written/.test(L.slice(Math.max(0, line - 8), line + 1).join('\n'));
    // (a line quoted in a comment is the storyboard's, not the game's)
    const c0 = src.lastIndexOf('\n', m.i - 1) + 1, cm = src.indexOf('//', c0); if (cm >= 0 && cm < m.i && !src.slice(c0, cm).includes('\n')) continue;
    for (const text of texts) {
      spoken.push(norm(text)); const why = []; let near = null;
      if (!sb.includes(norm(text))) { if (written) why.push('written'); else { why.push('not in the storyboard'); near = nearest(text); } }
      if (who && !WHO.has(who.toUpperCase())) why.push(`speaker "${who}"`);
      { const n = norm(text), by = n.length > 1 ? sbSaid.filter((q) => (' ' + q.text + ' ').includes(' ' + n + ' ')) : []; if (by.length && who && !written && !/^[vc]$/i.test(who) && !by.some((q) => q.who === spk(who))) why.push(`said by ${who}, the storyboard's ${[...new Set(by.map((q) => q.who))].join(' or ')}`); }
      if (text !== text.toUpperCase() && /[a-z]$/i.test(text.trim())) why.push('ends without punctuation');
      if (text.length > 150) why.push(`${text.length} chars (past three rows)`);
      if (/\s{2,}|\s[,.!?]/.test(text)) why.push('spacing');
      const flagged = why.some((w) => w !== 'written');
      if (flagged || ALL) out.push({ at: `js/${f}:${line}`, who, text, why, near });
    }
  }
}
// the other way: each storyboard line with a speaker (- **WHO:** text) the game never says
const game = spoken.join(' '), missing = [];
SB.split(/\r?\n/).forEach((l, i) => { const m = /^-\s*\*\*([A-Z][A-Z .']+):\*\*\s*(.+)$/.exec(l.trim()); if (!m) return; const gone = dir(m[2]).split(/(?<=[.!?])\s+/).map(norm).filter((t) => t.length > 2 && !game.includes(t)); if (gone.length) missing.push({ at: `Storyboard.md:${i + 1}`, who: m[1], text: m[2].slice(0, 160), gone }); }); // (by sentence: the game splits a long line across boxes)
if (JSON_) console.log(JSON.stringify({ out, missing }, null, 1));
else {
  for (const o of out) console.log(`${o.at}  ${o.who}: ${o.text}  [${o.why.join('; ')}]${o.near ? `\n    ~ ${o.near.score}: ${o.near.line}` : ''}`);
  console.log(`\n${out.length} line(s)${ALL ? '' : ' flagged'}\n\nthe storyboard's spoken lines the game doesn't say:`);
  for (const o of missing) console.log(`${o.at}  ${o.who}: ${o.text}`);
  console.log(`\n${missing.length} storyboard line(s) not in the game`);
}
