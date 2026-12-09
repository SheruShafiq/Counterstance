// core audit: the implicit dependency graph between the classic scripts (who uses whose top-level names), its cycles,
// and the top-level evaluations that make load order matter (a name from a later file used at load time).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const ts = createRequire(import.meta.url)('typescript');
const R = '/Users/sheru/Documents/DEV_Personal/Counterstance/';
const order = JSON.parse(fs.readFileSync(R + 'index.html', 'utf8').match(/const files = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const syms = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const owner = new Map(); for (const s of syms) if (!s.name.includes('.') && !s.name.includes('#')) owner.set(s.name, s.file.replace('js/', '').replace('.js', ''));
const edges = {}, loadTime = [];
for (const f of order) {
  const src = fs.readFileSync(`${R}js/${f}.js`, 'utf8'), sf = ts.createSourceFile(f, src, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const uses = new Map();
  const visit = (n, depthFn) => {
    if (ts.isIdentifier(n) && owner.has(n.escapedText) && owner.get(n.escapedText) !== f) {
      const p = n.parent; if (!(ts.isPropertyAccessExpression(p) && p.name === n) && !(ts.isPropertyAssignment(p) && p.name === n) && !ts.isMethodDeclaration(p)) {
        const o = owner.get(n.escapedText); uses.set(o, (uses.get(o) || 0) + 1);
        if (!depthFn && order.indexOf(o) > order.indexOf(f)) loadTime.push(`${f}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} uses ${n.escapedText} (${o}.js, loads later)`);
      }
    }
    const inFn = depthFn || ts.isFunctionLike(n) || ts.isClassDeclaration(n) && false;
    ts.forEachChild(n, (c) => visit(c, inFn || ts.isFunctionLike(c)));
  };
  visit(sf, false);
  edges[f] = Object.fromEntries([...uses.entries()].sort((a, b) => b[1] - a[1]));
}
// cycles among files (strongly connected components, Tarjan)
let idx = 0; const st = [], on = new Set(), I = {}, low = {}, sccs = [];
const sc = (v) => { I[v] = low[v] = idx++; st.push(v); on.add(v); for (const w of Object.keys(edges[v] || {})) { if (I[w] === undefined) { sc(w); low[v] = Math.min(low[v], low[w]); } else if (on.has(w)) low[v] = Math.min(low[v], I[w]); } if (low[v] === I[v]) { const c = []; let w; do { w = st.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1) sccs.push(c); } };
for (const f of order) if (I[f] === undefined) sc(f);
const fanOut = Object.fromEntries(order.map((f) => [f, Object.keys(edges[f]).length]));
const fanIn = {}; for (const f of order) for (const o of Object.keys(edges[f])) fanIn[o] = (fanIn[o] || 0) + 1;
console.log(JSON.stringify({ biggestCycle: sccs.map((c) => c.length), cycleMembers: sccs.map((c) => c.sort().join(' ')), fanOut, fanIn, loadTimeForwardRefs: loadTime }, null, 1));
