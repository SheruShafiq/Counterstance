// the rectangle: zero one quad type at a time in the additive system and re-render the held contact frame
const grab = () => { const gl = document.getElementById('gl'); const c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; };
// rectangle detector: mean luma in a thin column just inside vs just outside the box's left edge, scanned for the strongest step
const lumaCol = (c, y0, y1) => { const d = c.getContext('2d').getImageData(0, y0, c.width, y1 - y0).data, w = c.width, col = new Float32Array(w); for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; col[x] += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; } return col.map((v) => v / (y1 - y0)); };
const dfx = Deflect.fx.bind(Deflect); let parried = null; Deflect.fx = function (s, cls) { parried = { cls, x: s.x, y: s.y, z: s.z }; return dfx(s, cls); };
__cam(null); __reseed(5); __stageSingle(); __run(0.05);
for (let i = 0; i < 360 && !parried; i++) __run(1 / 60);
__run(2 / 60);
const A = FX.add_, al = A.at.iCol.array.slice(), types = A.at.iMisc.array; const res = {};
const cy = Math.round(R.toScreen(parried.x, parried.y, parried.z)[1]);
const measure = (name) => { R.render(); const c = grab(), col = lumaCol(c, cy + 60, cy + 140); let best = 0, at = 0; for (let x = 4; x < col.length - 4; x++) { const step = Math.abs(col[x + 3] - col[x - 3]); if (step > best) { best = step; at = x; } } res[name] = { maxColumnStep: +best.toFixed(1), at }; };
measure('all');
const counts = {}; for (let i = 0; i < A.n; i++) counts[types[i * 3]] = (counts[types[i * 3]] || 0) + 1;
for (const t of Object.keys(counts)) { for (let i = 0; i < A.n; i++) A.at.iCol.array[i * 4 + 3] = types[i * 3] == t ? 0 : al[i * 4 + 3]; A.at.iCol.needsUpdate = true; measure('no type ' + t + ' (' + counts[t] + ')'); }
for (let i = 0; i < A.n; i++) A.at.iCol.array[i * 4 + 3] = al[i * 4 + 3]; A.at.iCol.needsUpdate = true;
// the big ones: list quads with size > 0.3 m
const big = []; for (let i = 0; i < A.n; i++) if (A.at.iSize.array[i * 2] > 0.3) big.push({ type: types[i * 3], sx: +A.at.iSize.array[i * 2].toFixed(2), sy: +A.at.iSize.array[i * 2 + 1].toFixed(3), col: [...A.at.iCol.array.slice(i * 4, i * 4 + 4)].map((v) => +v.toFixed(2)), dir: [...A.at.iDir.array.slice(i * 3, i * 3 + 3)].map((v) => +v.toFixed(2)) });
return { parried: parried.cls, res, counts, big };
