// core audit, experiment (b): a symbol map of the game (symbol -> file:line -> one-line purpose), built with
// TypeScript's parser (no type-checking). Classic scripts share one global scope, so the map is global too.
// It follows the codebase's own extension idioms: Object.assign(X, {...}), X.k = function, defineHero('id', {...}),
// class methods, and members of top-level object literals. It flags a member defined twice (the later file wins).
//   node symmap.mjs <repo> [--json out.json] [--md out.md] [--brief out.txt]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const ts = require('typescript');

const repo = process.argv[2];
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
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
const lines = [];
let cur = '';
for (const s of syms) {
  if (s.file !== cur) { cur = s.file; lines.push(`# ${cur}`); }
  const d = byName.get(s.name), over = d.length > 1 && d[d.length - 1] !== s ? ` [OVERRIDDEN by ${short(d[d.length - 1])}]` : '';
  lines.push(`${s.name} ${s.line}${s.lines > 1 ? '+' + s.lines : ''}${over}${s.doc ? ' — ' + s.doc : ''}`);
}
const txt = lines.join('\n') + '\n';
if (arg('--md')) fs.writeFileSync(arg('--md'), txt);
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(syms));
// a brief: names and lines only, no purpose (the cheapest map)
const brief = lines.map((l) => l.replace(/ — .*$/, '')).join('\n') + '\n';
if (arg('--brief')) fs.writeFileSync(arg('--brief'), brief);
const kinds = {}; for (const s of syms) kinds[s.kind] = (kinds[s.kind] || 0) + 1;
console.log(JSON.stringify({ symbols: syms.length, kinds, withPurpose: syms.filter((s) => s.doc).length, mapBytes: txt.length, mapTokensApprox: Math.round(txt.length / 4), briefBytes: brief.length, briefTokensApprox: Math.round(brief.length / 4),
  duplicates: dups.map(([n, v]) => `${n}: ${v.map(short).join(' -> ')}`) }, null, 1));
