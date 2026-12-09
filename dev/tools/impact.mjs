// Dev-only: the impact map (HQ, 2026-11-02, FB-1205: "for each js/ file, the checks and scenarios ... that exercise it, derived rather than
// hand-kept"): read fresh on every call, never stored, so it can't go stale. Each js/ file's globals (its top-level const, let, var, class
// and function names) against the names each check reads: a page check in dev/checks.js with the helpers it calls (fresh() reads Game,
// Player, Enemies... so a change in those files picks every check), each co-op script check.mjs runs, each scenario in dev/scenarios.
// What it can't see: a file that only wraps another's method (chapter4.js's Campaign.objective) counts through its own globals, not the
// wrapped one's; a string that names a place ('strip') isn't a name. `node dev/check.mjs --changed` runs the static checks and what this
// picks: for the reruns between landings; the landing's whole check stays the proof.
//   node dev/tools/impact.mjs [js/town.js ...]   the checks, co-op scripts and scenarios each file is read by (no files: what's changed)
//   node dev/tools/impact.mjs --map              every js/ file's counts
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT0 = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ID = /[A-Za-z_$][\w$]*/g;
// (comments and string literals out, so a word in a message or a note isn't a read; template literals stay: their ${...} is code)
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:\\])\/\/.*$/gm, '$1').replace(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "''");
// (a name read, not a property: x.reset and { reset: ... } aren't title.js's reset)
const idents = (s) => new Set(strip(s).replace(/\$\{/g, ' {').match(/(?<![\w$.])[A-Za-z_$][\w$]*(?!\s*:(?!:))|(?<=\?\s*)[A-Za-z_$][\w$]*/g) || []);
// the names a line declares at its top level: the first, and every later one after a comma outside brackets (const a = 1, B = 2)
const declared = (line) => {
  const m = /^(?:export\s+)?(?:const|let|var|class|function\*?|async\s+function)\s+([A-Za-z_$][\w$]*)/.exec(line); if (!m) return [];
  const out = [m[1]]; if (!/^(?:export\s+)?(?:const|let|var)\b/.test(line)) return out;
  let d = 0; const s = strip(line);
  for (let i = 0; i < s.length; i++) { const c = s[i]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && d === 0) { const n = /^\s*([A-Za-z_$][\w$]*)\s*=(?!=)/.exec(s.slice(i + 1)); if (n) out.push(n[1]); } }
  return out;
};
// the lines that start at the file's top level: bracket depth 0 (title.js's whole body sits unindented inside const Title = (() => { ... })())
const topLines = (src) => { const L = src.split('\n'), out = []; let d = 0;
  for (const raw of L) { if (d === 0) out.push(raw); const s = strip(raw).replace(/`(?:\\.|[^`\\])*`/g, '``'); for (const c of s) { if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d = Math.max(0, d - 1); } }
  return out; };
// js/: name → the files that declare it at their top level
export function globals(ROOT = ROOT0) {
  const by = new Map(), files = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js'));
  const add = (n, f) => { if (!by.has(n)) by.set(n, new Set()); by.get(n).add('js/' + f); }, ext = [];
  for (const f of files) for (const line of topLines(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8'))) { for (const n of declared(line)) add(n, f);
    // (a file that extends another's global at its top level shares it: movement.js is Object.assign(Player, {...}), so every check that
    // moves the player reads it; it mapped to 2 checks until 2026-11-02, the hook's fix)
    const m = /^Object\.assign\(\s*([A-Za-z_$][\w$]*)\s*,/.exec(line) || /^([A-Za-z_$][\w$]*)\.[A-Za-z_$][\w$]*\s*=(?!=)/.exec(line); if (m) ext.push([m[1], f]); }
  for (const [n, f] of ext) if (by.has(n)) add(n, f);
  // (a part split out of another file, its header saying "(from dress.js, 2026-12-09)", shares that file's names: what read the whole
  // file before the split reads each part, so dress-heads.js isn't "read by no check" for want of a check naming HAIR)
  for (const f of files) { const m = /\(from ([\w-]+\.js), \d{4}-\d{2}-\d{2}/.exec(fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').slice(0, 400));
    if (m && files.includes(m[1])) for (const s of by.values()) if (s.has('js/' + m[1])) s.add('js/' + f); }
  return by;
}
// dev/checks.js cut at its top-level statements: each check(...) with its own text, each helper (const fresh = ...) with its own
export function checkChunks(src) {
  const L = src.split('\n'), starts = []; L.forEach((l, i) => { if (/^[A-Za-z_$]/.test(l)) starts.push(i); });
  const checks = [], helpers = new Map();
  starts.forEach((s, k) => { const text = L.slice(s, k + 1 < starts.length ? starts[k + 1] : L.length).join('\n');
    const c = /^check\((['"`])((?:\\.|(?!\1).)*)\1/.exec(L[s]); if (c) { checks.push({ name: c[2].replace(/\\(.)/g, '$1'), text }); return; }
    for (const n of declared(L[s])) helpers.set(n, text); });
  return { checks, helpers };
}
const filesOf = (names, G) => { const out = new Set(); for (const n of names) if (G.has(n)) for (const f of G.get(n)) out.add(f); return out; };
// a script's own names (its consts, lets, functions and parameters it declares) aren't the game's: a co-op script's local S isn't render.js's
const ownNames = (s) => { const t = strip(s), out = new Set([...t.matchAll(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  // (and its parameters and destructured names: (P, dt) => ..., function (e, h), const [a, b] = ..., for (const { x } of ...), e => ...)
  for (const m of t.matchAll(/\(([^()]*)\)\s*=>|\bfunction\s*[\w$]*\s*\(([^()]*)\)|\b(?:const|let|var)\s*[[{]([^\]}=]*)[\]}]/g)) for (const n of (m[1] ?? m[2] ?? m[3] ?? '').match(ID) || []) out.add(n);
  for (const m of t.matchAll(/(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*=>/g)) out.add(m[1]);
  return out; };
const reads0 = (text) => { const own = ownNames(text); return new Set([...idents(text)].filter((n) => !own.has(n))); };
// the co-op scripts check.mjs runs in a whole check, read from its own list
export function coopList(ROOT = ROOT0) { const s = fs.readFileSync(path.join(ROOT, 'dev', 'check.mjs'), 'utf8'), m = [...s.matchAll(/for \(const f of \[([^\]]*)\]/g)].find((q) => q[1].includes('campaign-coop.mjs')); return m ? [...m[1].matchAll(/'([\w.-]+\.mjs)'/g)].map((q) => q[1]) : []; }
// the whole map: js/ file → { checks, coop, scenarios }
export function impactMap(ROOT = ROOT0) {
  const G = globals(ROOT), { checks, helpers } = checkChunks(fs.readFileSync(path.join(ROOT, 'dev', 'checks.js'), 'utf8')), memo = new Map();
  const reads = (text, seen = new Set()) => { const ids = reads0(text), out = new Set(ids); for (const n of ids) if (helpers.has(n) && !seen.has(n)) { seen.add(n); if (!memo.has(n)) memo.set(n, reads(helpers.get(n), seen)); for (const x of memo.get(n)) out.add(x); } return out; };
  const map = new Map(), add = (f, k, v) => { if (!map.has(f)) map.set(f, { checks: [], coop: [], scenarios: [] }); map.get(f)[k].push(v); };
  for (const c of checks) for (const f of filesOf(reads(c.text), G)) add(f, 'checks', c.name);
  const scan = (file) => filesOf(reads0(fs.readFileSync(file, 'utf8')), G);
  for (const f of coopList(ROOT)) { const p = path.join(ROOT, 'dev', f); if (fs.existsSync(p)) for (const j of scan(p)) add(j, 'coop', f); }
  const sd = path.join(ROOT, 'dev', 'scenarios'); for (const f of fs.readdirSync(sd).filter((q) => q.endsWith('.js'))) for (const j of scan(path.join(sd, f))) add(j, 'scenarios', f);
  return { map, checks: checks.map((c) => c.name) };
}
// what's changed on disk against HEAD (staged, unstaged and new): js/, dev/checks.js and the co-op scripts
export function changedFiles(ROOT = ROOT0) {
  const git = (a) => execFileSync('git', a, { cwd: ROOT }).toString().split('\n').filter(Boolean);
  return [...new Set([...git(['diff', '--name-only', 'HEAD']), ...git(['ls-files', '--others', '--exclude-standard', 'js', 'dev'])])];
}
// what a set of changed files picks: every check, co-op script and scenario that reads them; a changed check or co-op script itself
export function pick(files, ROOT = ROOT0) {
  const { map, checks } = impactMap(ROOT), coop = coopList(ROOT), out = { checks: new Set(), coop: new Set(), scenarios: new Set(), why: [] };
  for (const f0 of files) { const f = f0.replace(/\\/g, '/').replace(/^\.\//, '');
    if (/^js\/[^/]+\.js$/.test(f)) { const m = map.get(f); out.why.push(`${f}: ${m ? `${m.checks.length} checks, ${m.coop.length} co-op` : 'read by no check'}`); if (m) { m.checks.forEach((n) => out.checks.add(n)); m.coop.forEach((n) => out.coop.add(n)); m.scenarios.forEach((n) => out.scenarios.add(n)); } }
    else if (f === 'dev/checks.js') { // (the checks whose own text changed, and every check a changed helper reaches)
      let head = ''; try { head = execFileSync('git', ['show', 'HEAD:dev/checks.js'], { cwd: ROOT }).toString(); } catch (e) { /* new file */ }
      const a = checkChunks(head), b = checkChunks(fs.readFileSync(path.join(ROOT, f), 'utf8')), old = new Map(a.checks.map((c) => [c.name, c.text]));
      const helpers = [...b.helpers.keys()].filter((n) => a.helpers.get(n) !== b.helpers.get(n)), n0 = out.checks.size;
      for (const c of b.checks) if (old.get(c.name) !== c.text || helpers.some((h) => new RegExp('\\b' + h.replace(/\$/g, '\\$') + '\\b').test(strip(c.text)))) out.checks.add(c.name);
      out.why.push(`${f}: ${out.checks.size - n0} checks changed${helpers.length ? ` (helpers ${helpers.join(', ')})` : ''}`); }
    else if (f.startsWith('dev/') && coop.includes(path.basename(f))) { out.coop.add(path.basename(f)); out.why.push(`${f}: itself`); } }
  return { checks: checks.filter((n, i) => out.checks.has(n) && checks.indexOf(n) === i), coop: coop.filter((n) => out.coop.has(n)), scenarios: [...out.scenarios].sort(), why: out.why, of: checks.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--map')) { const { map, checks } = impactMap(); for (const [f, m] of [...map].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${f.padEnd(24)} ${String(m.checks.length).padStart(3)} of ${checks.length} checks · ${m.coop.length} co-op · ${m.scenarios.length} scenarios`); }
  else { const files = args.length ? args : changedFiles(), p = pick(files); console.log(p.why.join('\n')); console.log(`\n${p.checks.length} of ${p.of} checks: ${p.checks.join(' · ') || '-'}\nco-op: ${p.coop.join(', ') || '-'}\nscenarios: ${p.scenarios.join(', ') || '-'}`); }
}
