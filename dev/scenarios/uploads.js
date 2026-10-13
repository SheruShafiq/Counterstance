// What's uploaded to the GPU every frame, and which materials are rebuilt every frame (CS-139, 2026-10-12): every buffer attribute whose
// version moves frame to frame (its size, its owner's names up the tree), and every material whose version moves (needsUpdate each
// frame makes three.js look its program up again: getParameters, getProgramCacheKey).
//   node dev/tools/run.mjs dev/scenarios/uploads.js [--arg scene=town|dojo|fight] [--arg frames=30]
const N = ARGS.frames || 30, scene = ARGS.scene || 'town';
if (scene === 'town') Campaign.start(null, 'approach'); else Game.startPlayground(9);
__run(1);
const attrs = new Map(), mats = new Map(), owner = (o) => { const p = []; for (let q = o; q && p.length < 5; q = q.parent) p.push(q.name || q.type); return p.join(' < '); };
const snap = () => R.scene.traverse((o) => { const g = o.geometry; if (g) { for (const k in g.attributes) { const a = g.attributes[k]; if (!attrs.has(a)) attrs.set(a, { v: a.version, k, o }); } if (g.index && !attrs.has(g.index)) attrs.set(g.index, { v: g.index.version, k: 'index', o }); }
  if (o.isInstancedMesh) { for (const a of [o.instanceMatrix, o.instanceColor]) if (a && !attrs.has(a)) attrs.set(a, { v: a.version, k: a === o.instanceMatrix ? 'instanceMatrix' : 'instanceColor', o }); }
  for (const m of [].concat(o.material || [])) if (!mats.has(m)) mats.set(m, { v: m.version, o }); });
snap(); __run(N / 60); snap();
const up = []; for (const [a, x] of attrs) { const d = a.version - x.v; if (d > 0) { const r = a.updateRanges && a.updateRanges.length ? a.updateRanges.reduce((s, q) => s + q.count, 0) * a.array.BYTES_PER_ELEMENT : a.array.byteLength; up.push({ what: x.k, perFrame: +(d / N).toFixed(2), kb: Math.round(r / 1024), count: a.count, owner: owner(x.o) }); } }
up.sort((a, b) => b.kb * b.perFrame - a.kb * a.perFrame);
const mm = []; for (const [m, x] of mats) { const d = m.version - x.v; if (d > 0) mm.push({ type: m.type, name: m.name, perFrame: +(d / N).toFixed(2), owner: owner(x.o) }); }
return { kbPerFrame: Math.round(up.reduce((s, u) => s + u.kb * u.perFrame, 0)), uploads: up.slice(0, 20), materialsRebuilt: mm };
