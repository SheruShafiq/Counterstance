// core audit: "what runs when X runs?" A static call-graph slice over the shared globals: from a method, the Owner.method
// calls in its body (this.m resolved to its owner), followed to a depth, each with file:line. node callees.mjs Combat.answer 2
import fs from 'node:fs';
import { createRequire } from 'node:module';
const ts = createRequire(import.meta.url)('typescript');
const R = '/Users/sheru/Documents/DEV_Personal/Counterstance/';
const order = JSON.parse(fs.readFileSync(R + 'index.html', 'utf8').match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const bodies = new Map(); // 'Owner.m' -> { node, sf, file }
for (const f of order) {
  const src = fs.readFileSync(`${R}js/${f}.js`, 'utf8'), sf = ts.createSourceFile(f, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const addObj = (owner, obj) => { for (const p of obj.properties) { const nm = p.name && (p.name.escapedText || p.name.text); if (!nm) continue; const fn = ts.isMethodDeclaration(p) ? p : ts.isPropertyAssignment(p) && p.initializer && ts.isFunctionLike(p.initializer) ? p.initializer : null; if (fn) bodies.set(`${owner}.${nm}`, { node: fn, sf, file: f }); } };
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) { if (d.initializer && ts.isObjectLiteralExpression(d.initializer)) addObj(d.name.escapedText, d.initializer); }
    if (ts.isClassDeclaration(st) && st.name) for (const m of st.members) if (ts.isMethodDeclaration(m)) bodies.set(`${st.name.escapedText}.${m.name.escapedText}`, { node: m, sf, file: f });
    if (ts.isExpressionStatement(st) && ts.isCallExpression(st.expression)) { const c = st.expression, t = c.expression.getText(sf); if (t === 'Object.assign' && ts.isIdentifier(c.arguments[0]) && ts.isObjectLiteralExpression(c.arguments[1])) addObj(c.arguments[0].escapedText, c.arguments[1]); if (t === 'defineHero') addObj('HERO_' + c.arguments[0].text, c.arguments[1]); }
  }
}
const [start, depth = 2] = [process.argv[2], +process.argv[3] || 2];
const seen = new Set(); const out = [];
const walk = (key, d, ind) => {
  const b = bodies.get(key); if (!b) return;
  const owner = key.split('.')[0], calls = [];
  const v = (n) => { if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression)) { let o = n.expression.expression.getText(b.sf); if (o === 'this' || o === 'P' && owner === 'Player') o = owner; if (o === 'H' || o === 'this.def' || o === 'Player.def') o = 'HERO'; const k = `${o}.${n.expression.name.escapedText}`; if (!calls.includes(k)) calls.push(k); } ts.forEachChild(n, v); };
  v(b.node);
  for (const k of calls) {
    const t = bodies.get(k), where = t ? `${t.file}.js:${t.sf.getLineAndCharacterOfPosition(t.node.getStart(t.sf)).line + 1}` : (k.startsWith('HERO.') ? 'hero hook (vee.js / clyde.js)' : '');
    if (!t && !k.startsWith('HERO.') && !/^(FX|Sound|Cam|HUD|Time|Net|Input|Touch|Prompt|Deflect|Arcade|Dojo)\./.test(k)) continue; // skip Math., arrays, Sets...
    out.push(`${'  '.repeat(ind)}${k} ${where}${seen.has(k) ? ' (seen)' : ''}`);
    if (!seen.has(k) && d > 1) { seen.add(k); walk(k, d - 1, ind + 1); } else seen.add(k);
  }
};
walk(start, depth, 0);
console.log(`${start} -> ${out.length} calls (depth ${depth})\n` + out.join('\n'));
