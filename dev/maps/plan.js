// The town plan's base, drawn into <svg id="plan"> (CS-030, 2026-10-12): the plain, the shore, the places from tombaugh-places.js,
// in the boards' pencil hand. Shared by the plan's sections (tombaugh-2.html, tombaugh-3.html); a page's own script draws on top
// with the same helpers (px, py, line, circ, el).
const M = window.TOMBAUGH_MAP, X0 = -2750, Y0 = -1500, S = 0.27, H = 1480, WD = 1040; // (one scale both ways: 1 km = 270 px)
const px = (x) => (x - X0) * S, py = (y) => H - (y - Y0) * S, sy = S;
let seed = 5; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const NS = 'http://www.w3.org/2000/svg', svg = document.getElementById('plan');
function el(tag, a, txt) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; svg.appendChild(e); return e; }
function line(pts, o = {}) { const sub = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10)); for (let k = 0; k < n; k++) sub.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } sub.push(pts[pts.length - 1]);
  for (let r = 0; r < (o.once ? 1 : 2); r++) el('path', { d: 'M' + sub.map(([x, y]) => `${(x + (rnd() - .5) * (o.j || 1.4)).toFixed(1)} ${(y + (rnd() - .5) * (o.j || 1.4)).toFixed(1)}`).join(' L') + (o.close ? ' Z' : ''), fill: !r && o.fill ? o.fill : 'none', stroke: o.stroke || '#2a2a2a', 'stroke-width': o.w || 1.3, 'stroke-opacity': r ? .45 : .9, 'stroke-dasharray': o.dash || '', 'stroke-linecap': 'round' }); }
const circ = (x, y, r, o) => line(Array.from({ length: 41 }, (_, i) => [px(x) + r * S * Math.cos(i / 40 * 6.283), py(y) + r * sy * Math.sin(i / 40 * 6.283)]), o);
// the plain east of the shore: its cells; the land west of it, hatched
const shore = M.shore.map(([x, y]) => [px(x), py(y)]);
line([...shore, [WD, py(M.shore[M.shore.length - 1][1])], [WD, H], [shore[0][0], H]], { fill: '#eef0f3', once: true, stroke: 'none' });
line([[shore[shore.length - 1][0], 0], ...shore.slice().reverse(), [shore[0][0], H]], { w: 2.4 });
for (let i = 0; i < 46; i++) { const x = 300 + rnd() * 1400, y = -2000 + rnd() * 6300, sx = px(x); if (sx < 30 + px(200)) continue; const r = 40 + rnd() * 60; line(Array.from({ length: 7 }, (_, k) => [sx + r * Math.cos(k / 6 * 6.283 + i), py(y) + r * .8 * Math.sin(k / 6 * 6.283 + i)]), { w: .5, stroke: '#b7bcc6', once: true, j: 3 }); }
for (let x = 0; x < 1080; x += 9) { for (let y = 0; y < 1010; y += 9) { /* the land: a light stipple */ } }
el('text', { x: 960, y: 260, class: 'lab', 'text-anchor': 'middle', fill: '#556' }, 'SPUTNIK'); el('text', { x: 960, y: 278, class: 'lab', 'text-anchor': 'middle', fill: '#556' }, 'PLANITIA'); el('text', { x: 960, y: 296, class: 'sm', 'text-anchor': 'middle' }, 'the white heart,'); el('text', { x: 960, y: 311, class: 'sm', 'text-anchor': 'middle' }, '3 km below');
el('text', { x: 1030, y: py(0) - 40, class: 'sm redt', 'text-anchor': 'end' }, 'the gate, 40 km →'); el('text', { x: 1030, y: py(0) - 25, class: 'sm', 'text-anchor': 'end' }, '16 km across');
line([[px(-60), py(-950)], [WD - 5, py(-1000)]], { w: 1, stroke: '#c8102e', dash: '6 5', once: true }); el('text', { x: WD - 8, y: py(-1000) + 18, class: 'sm redt', 'text-anchor': 'end' }, 'the gate line →');
el('text', { x: 20, y: H - 20, class: 'lab', fill: '#555' }, 'VIKING TERRA · the upland'); el('text', { x: 12, y: py(-460), class: 'lab' }, '← the implant depot (2.9 km W)'); el('text', { x: 12, y: py(-460) + 18, class: 'lab' }, '← Tombaugh Spaceport (5 km W)');
// the places
for (const p of M.places) {
  if (p.path) { const pts = p.path.map(([x, y]) => [px(x), py(y)]); line(pts, { w: p.id === 'strip' ? 7 : p.id === 'line' ? 1.6 : 4, stroke: p.id === 'line' ? '#c8102e' : p.id === 'strip' ? '#555' : '#333', dash: p.id === 'line' ? '10 6' : '' });
    if (p.id === 'strip') { const k = Math.floor(pts.length * (p.live || 0.5)); line(pts.slice(k), { w: 7, stroke: '#bbb' }); }
    const m = pts[Math.floor(pts.length / 2)]; el('text', { x: m[0] + (p.id === 'strip' ? 14 : 10), y: m[1] + (p.id === 'line' ? 16 : 0), class: 'lab' + (p.id === 'line' ? ' redt' : '') }, p.name); continue; }
  if (p.arc) { const a0 = p.arc[0] * Math.PI / 180, a1 = p.arc[1] * Math.PI / 180; line(Array.from({ length: 31 }, (_, i) => { const a = a0 + (a1 - a0) * i / 30; return [px(p.x + p.r * Math.cos(a)), py(p.y + p.r * Math.sin(a))]; }), { w: 4, stroke: '#333' });
    el('text', { x: px(p.x - p.r) - 8, y: py(p.y) + 4, class: 'lab', 'text-anchor': 'end' }, p.name); continue; }
  if (p.ring) { circ(p.x, p.y, p.r, { w: .8, dash: '3 4', once: true }); el('text', { x: px(p.x) - 4, y: py(p.y + p.r) - 6, class: 'sm', 'text-anchor': 'middle' }, p.name); continue; }
  circ(p.x, p.y, p.r, { w: 1.5 });
  if (p.id === 'heart') { for (let i = 1; i < 6; i++) circ(p.x, p.y, p.r * i / 6, { w: .5, stroke: '#c87a2e', once: true }); el('circle', { cx: px(p.x), cy: py(p.y), r: 6, fill: '#c87a2e' }); }
  if (p.x < X0) continue; const left = (p.x < -1500 && p.id !== 'home') || p.id === 'chapel' || p.id === 'club';
  el('text', { x: px(p.x) + (left ? -p.r * S - 6 : p.r * S + 6), y: py(p.y) + 5, class: 'lab', 'text-anchor': left ? 'end' : 'start' }, p.name);
}
// the bay, steaming
for (let i = 0; i < 26; i++) { const x = px(200 + rnd() * 700), y = py(-300 + rnd() * 500); line(Array.from({ length: 5 }, (_, k) => [x + k * 6, y + Math.sin(k + i) * 2]), { w: .7, stroke: '#c87a2e', once: true, j: 2 }); }
el('text', { x: px(500), y: py(-420), class: 'sm', fill: '#a35a1e' }, 'the steaming bay');
