#!/usr/bin/env node
// Dev-only: where a name is defined (the code atlas, 2026-10-05). Replaces the hand-kept code map in BOARD.md, which drifted (up to
// 101% off in line counts, dress.js missing). Classic scripts share one global scope, so the map is global: it follows the code's
// own extension idioms (Object.assign(X, {...}), X.k = ..., defineHero('id', {...}), class members, members of top-level objects)
// and flags a member a later file redefines (the later one wins). Parsed with TypeScript's parser (no type-checking), ~2 s.
//   node dev/tools/atlas.mjs Combat.answer       every symbol whose name contains it: file:line (+lines), purpose
//   node dev/tools/atlas.mjs Combat.answer --body  the same, then the top hit's source (the one that wins), numbered, so no
//                                                second read before an edit (the one idea worth taking from zero-hop-code-skill, 2026-10-14)
//   node dev/tools/atlas.mjs --file combat       the outline of one file
//   node dev/tools/atlas.mjs --overrides         members defined twice (which one wins)
//   node dev/tools/atlas.mjs --all > atlas.txt   the whole map (~20k tokens; the brief, --all --brief, ~8k)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const ts = require('typescript');

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const order = JSON.parse(html.match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));

const syms = []; // { name, file, line, kind, doc, lines }
function lineOf(sf, pos) { return sf.getLineAndCharacterOfPosition(pos).line + 1; }
function purpose(sf, node, src) {
  // trailing comment on the node's first line, else the comment block right above it
  const start = node.getStart(sf), line = lineOf(sf, start), text = src.split('\n');
  const first = text[line - 1] || '';
  const tr = first.match(/\/\/\s?(.*)$/); // crude, but comments in this code are // only
  let doc = '';
  const lead = ts.getLeadingCommentRanges(src, node.getFullStart()) || [];
  if (lead.length) doc = lead.map((c) => src.slice(c.pos, c.end).replace(/^\/\/\s?|^\/\*+|\*+\/$/g, '').trim()).join(' ');
  if (!doc && tr && !/['"`]/.test(first.slice(first.indexOf('//') - 1, first.indexOf('//')))) doc = tr[1];
  return doc.replace(/\s+/g, ' ').slice(0, 110);
}
function addMembers(owner, obj, sf, src, file, how) {
  for (const p of obj.properties) {
    const nm = p.name && (p.name.escapedText || p.name.text); if (!nm) continue;
    const isFn = ts.isMethodDeclaration(p) || ts.isGetAccessor(p) || (ts.isPropertyAssignment(p) && p.initializer && (ts.isFunctionExpression(p.initializer) || ts.isArrowFunction(p.initializer)));
    if (!isFn && how !== 'table') continue; // data members of big state objects are noise; tables keep theirs
    const s = lineOf(sf, p.getStart(sf)), e = lineOf(sf, p.end);
    syms.push({ name: `${owner}.${nm}`, file, line: s, lines: e - s + 1, kind: isFn ? 'method' : 'entry', via: how, doc: purpose(sf, p, src) });
  }
}
for (const f of order) {
  const file = `js/${f}.js`, src = fs.readFileSync(path.join(repo, file), 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        const nm = d.name.escapedText; if (!nm) continue;
        const s = lineOf(sf, st.getStart(sf)), e = lineOf(sf, st.end), init = d.initializer;
        const kind = init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) ? 'function' : init && ts.isObjectLiteralExpression(init) ? 'object' : 'const';
        syms.push({ name: nm, file, line: s, lines: e - s + 1, kind, doc: purpose(sf, st, src) });
        if (init && ts.isObjectLiteralExpression(init)) {
          const fnCount = init.properties.filter((p) => ts.isMethodDeclaration(p)).length;
          addMembers(nm, init, sf, src, file, fnCount ? 'literal' : 'table'); // a table of data (ATTACKS, ETYPES, MV) lists its keys
        }
      }
    } else if (ts.isFunctionDeclaration(st) && st.name) {
      syms.push({ name: st.name.escapedText, file, line: lineOf(sf, st.getStart(sf)), lines: lineOf(sf, st.end) - lineOf(sf, st.getStart(sf)) + 1, kind: 'function', doc: purpose(sf, st, src) });
    } else if (ts.isClassDeclaration(st) && st.name) {
      const cn = st.name.escapedText;
      syms.push({ name: cn, file, line: lineOf(sf, st.getStart(sf)), lines: lineOf(sf, st.end) - lineOf(sf, st.getStart(sf)) + 1, kind: 'class', doc: purpose(sf, st, src) });
      for (const m of st.members) if (m.name && (m.name.escapedText || m.name.text)) syms.push({ name: `${cn}#${m.name.escapedText || m.name.text}`, file, line: lineOf(sf, m.getStart(sf)), lines: lineOf(sf, m.end) - lineOf(sf, m.getStart(sf)) + 1, kind: 'method', doc: purpose(sf, m, src) });
    } else if (ts.isExpressionStatement(st)) {
      const ex = st.expression;
      // Object.assign(X, { ... })
      if (ts.isCallExpression(ex) && ex.expression.getText(sf) === 'Object.assign' && ex.arguments.length === 2 && ts.isIdentifier(ex.arguments[0]) && ts.isObjectLiteralExpression(ex.arguments[1])) addMembers(ex.arguments[0].escapedText, ex.arguments[1], sf, src, file, 'Object.assign');
      // defineHero('id', { ... })
      else if (ts.isCallExpression(ex) && ex.expression.getText(sf) === 'defineHero' && ex.arguments[1] && ts.isObjectLiteralExpression(ex.arguments[1])) addMembers(`HEROES.${ex.arguments[0].text}`, ex.arguments[1], sf, src, file, 'defineHero');
      // X.k = ... / X.k.j = ...
      else if (ts.isBinaryExpression(ex) && ex.operatorToken.kind === ts.SyntaxKind.EqualsToken && ts.isPropertyAccessExpression(ex.left)) {
        const s = lineOf(sf, st.getStart(sf));
        syms.push({ name: ex.left.getText(sf), file, line: s, lines: lineOf(sf, st.end) - s + 1, kind: 'assign', doc: purpose(sf, st, src) });
      }
    }
  }
}
// later definitions win (load order): mark the overridden ones
const byName = new Map();
for (const s of syms) { if (!byName.has(s.name)) byName.set(s.name, []); byName.get(s.name).push(s); }
const dups = [...byName.entries()].filter(([, v]) => v.length > 1 && v.some((x) => x.kind === 'method' || x.kind === 'function'));

const short = (s) => `${s.file.replace('js/', '')}:${s.line}`;
const fmt = (s, brief) => { const d = byName.get(s.name), over = d.length > 1 && d[d.length - 1] !== s ? ` [REPLACED by ${short(d[d.length - 1])}]` : d.length > 1 ? ` [replaces ${d.slice(0, -1).map(short).join(', ')}]` : '';
  return `${s.name}  ${short(s)}${s.lines > 1 ? ` (${s.lines} lines)` : ''}${over}${!brief && s.doc ? ' — ' + s.doc : ''}`; };
const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
if (args.includes('--overrides')) for (const [n, v] of dups) console.log(`${n}: ${v.map(short).join(' → ')} (the last wins)`);
else if (opt('--file')) { const f = opt('--file').replace(/^js\//, '').replace(/\.js$/, ''); for (const s of syms.filter((x) => x.file === `js/${f}.js`)) console.log(fmt(s)); }
else if (args.includes('--all')) { let cur = ''; for (const s of syms) { if (s.file !== cur) { cur = s.file; console.log(`# ${cur}`); } console.log(fmt(s, args.includes('--brief'))); } }
else if (args.find((a) => !a.startsWith('--'))) { const q = args.find((a) => !a.startsWith('--')), ql = q.toLowerCase(); let hits = syms.filter((s) => s.name.includes(q)); if (!hits.length) hits = syms.filter((s) => s.name.toLowerCase().includes(ql));
  hits.sort((a, b) => (a.name === q ? -1 : 0) - (b.name === q ? -1 : 0) || a.name.length - b.name.length); for (const s of hits.slice(0, 40)) console.log(fmt(s)); if (hits.length > 40) console.log(`… ${hits.length - 40} more`); if (!hits.length) console.log(`nothing named like "${q}" (try a shorter part, or grep)`);
  if (args.includes('--body') && hits.length) { const d = byName.get(hits[0].name), w = d[d.length - 1], src = fs.readFileSync(path.join(repo, w.file), 'utf8').split('\n'), cap = 200, n = Math.min(w.lines, cap); // the winner, if a later file redefines it
    console.log(`\n── ${w.name}  ${w.file}:${w.line}-${w.line + w.lines - 1}`); for (let i = 0; i < n; i++) console.log(`${String(w.line + i).padStart(5)}  ${src[w.line - 1 + i]}`);
    if (w.lines > cap) console.log(`… ${w.lines - cap} more lines: read ${w.file} from line ${w.line + cap}`); } }
else { console.error('usage: node dev/tools/atlas.mjs <name> [--body] · --file <file> · --overrides · --all [--brief]'); process.exit(2); }
