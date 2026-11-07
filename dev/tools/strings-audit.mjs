// Every on-screen string the lines audit can't read (HQ, 2026-11-04: "extending lines-audit to the strings it can't read, the mechanical
// checks only ... every on-screen prompt names the right key for each control scheme (no stale key names), and nothing in any string hints
// at Project_0's twist (rule 14)"): the town's barks and doors, the news, objectives, cards, notes, prompts, menus. Reads each quoted
// string in js/*.js that reads as words (two or more, letters, no code), outside comments and console calls, and lists:
//   text   double spaces, a space before punctuation, a doubled word, an unclosed quote or bracket
//   key    a key named by hand in a prompt ("HOLD F", "Press E"): the control schemes' labels come from Input.label(action)
//   canon  a word that leans on Project_0's twist (PROJECT0 §4: the watchers, the aliens): for HQ to read, never fixed here (rule 14)
//   node dev/tools/strings-audit.mjs [--json] [--kind text|key|canon]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), JSON_ = args.includes('--json'), only = args.includes('--kind') ? args[args.indexOf('--kind') + 1] : null;
const Q = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\$]|\\.)*`/g;
const unq = (s) => s.slice(1, -1).replace(/\\(['"`\\])/g, '$1').replace(/\\n/g, ' ');
// words: two or more, mostly letters, nothing that reads as code, a selector, a path, a colour, a font or a shader
const prose = (t) => /[a-z]/i.test(t) && /\S\s+\S/.test(t) && !/[{};=<>\\|]|=>|\$\{|#[0-9a-f]{3}\b|\bpx\b|\.(js|mjs|png|jpg|glb|json|wav|flac)\b|^\s*(vec|float|uniform|varying|void|gl_)|rgba?\(|\bvar\(|\bcalc\(|texture2D|\bu[A-Z]\w+|[*+]\s*\(|\b\d+(\.\d+)?(ms|s|m|vh|vw|em)\b/.test(t) && (t.match(/[a-z]/gi) || []).length / t.length > 0.55;
const KEY = /\b(HOLD|PRESS|TAP|HIT|CLICK|Hold|Press|Tap)\s+(SPACE|Space|L\.?SHIFT|SHIFT|Shift|CTRL|Ctrl|ALT|Alt|TAB|Tab|ESC|Esc|ENTER|Enter|[A-Z](?![a-z])|R-Click|L-Click|Mouse\s?\d)\b/;
// (PROJECT0 §4's twist: the war watched as a show by beings beyond the world; the priest's kind. The priest's own "God" and "the Lord" are
// his church's words and stay; these lean further)
const CANON = /\b(simulation|simulated|stream(ed|ing)?|audience|viewers?|spectators?|the show|ratings|alien|aliens|hive|not human|inhuman|something else wearing|from (very )?far away|watching (us|this|you)|they('re| are) watching|content)\b/i;
const out = [];
for (const f of fs.readdirSync(path.join(root, 'js')).filter((f) => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(root, 'js', f), 'utf8'); let lineNo = 0;
  for (const raw of src.split('\n')) {
    lineNo++; const cut = (() => { let q = null; for (let i = 0; i < raw.length; i++) { const c = raw[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; } else if (c === '"' || c === "'" || c === '`') q = c; else if (c === '/' && raw[i + 1] === '/') return i; } return raw.length; })();
    const code = raw.slice(0, cut); if (/console\.(log|warn|error)|throw new|new Error/.test(code)) continue;
    for (const m of code.matchAll(Q)) {
      const t = unq(m[0]); if (!prose(t)) continue; const why = [];
      if (/ {2,}/.test(t.trim())) why.push(['text', 'double space']);
      if (/\s[,.!?;:](\s|$)/.test(t)) why.push(['text', 'space before punctuation']);
      const dup = /\b([a-z]{2,})\s+\1\b/i.exec(t); if (dup && !/^(no|bye|ha|very|now|go|run|the walls?)$/i.test(dup[1])) why.push(['text', `"${dup[1]} ${dup[1]}"`]);
      if (((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length) || ((t.match(/"/g) || []).length % 2) || ((t.match(/“/g) || []).length !== (t.match(/”/g) || []).length)) why.push(['text', 'unclosed quote or bracket']);
      const k = KEY.exec(t); if (k) why.push(['key', `"${k[0]}" named by hand`]);
      const c = CANON.exec(t); if (c) why.push(['canon', `"${c[0]}"`]);
      for (const [kind, w] of why) if (!only || only === kind) out.push({ at: `js/${f}:${lineNo}`, kind, why: w, text: t.slice(0, 140) });
    }
  }
}
if (JSON_) console.log(JSON.stringify(out, null, 1));
else { for (const o of out) console.log(`${o.kind.padEnd(5)} ${o.at}  ${o.why}  · ${o.text}`); const n = (k) => out.filter((o) => o.kind === k).length; console.log(`\n${n('text')} text, ${n('key')} key, ${n('canon')} canon`); }
