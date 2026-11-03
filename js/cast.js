// ─── Counterstance · the cast: Tombaugh's people built like the heroes (CS-191) ──────────────────────────────────────────────────────────
// The card: "the seven enemy types and the townsfolk are shadows in clothes on the heroes' build, told apart at a glance from the play
// camera, seven to twenty at once on a phone's budget" (the user, 2026-10-07: "Enemies will be like our player characters"; 2026-10-19:
// "design enemy models eventually!"). HQ, 2026-10-28: "Tombaugh's people, not feudal Japan" (FB-014: "we have too much samurai, japan katana
// lingo"): the taken are the colony's own; and "the ink figure's law holds for the cast: near-black shapes with a crisp rim, as the heroes
// are. Colour only as small accents (a visor, a band, a hazard stripe, the taken's blue eyes)".
// The method (docs/guide/models-from-sheets.md): one continuous envelope a person, the clothes as swells and hems of that same surface,
// never parts bolted on. Here: rings lofted along the rig's own bones (the torso, the head, each arm and leg), each ring a rounded square
// (a superellipse), the garments as further rings outside the body's (a jacket's shell and its open skirt, a collar, a cuff), all of it in
// one geometry, GPU-skinned to eleven bones taken from the rig's joints each frame, its colours and its few lit accents in the vertices:
// one draw call a person, the ink shader's own light (dress.js's makeShadow, its vertex shader given three's skinning). dress.js is used as
// a library, never edited. A CastFigure is the rig's Figure (its weapons, its eye, its accessories, its update) with the mannequin's
// seventeen primitives hidden and this one mesh in their place. Localhost first: pause → Try options → The cast (today's mannequins, A).
'use strict';

// the ink shader, skinned, its albedo and its accents per vertex (aCol; aEm: a small light of the vertex's own colour)
const CAST_VS = InkShader.vertexShader
  .replace('#include <clipping_planes_pars_vertex>', '#include <clipping_planes_pars_vertex>\n    #include <skinning_pars_vertex>\n    attribute vec3 aCol; attribute float aEm; varying vec3 vCol; varying float vEm;')
  .replace('vec4 wp = modelMatrix * vec4(position, 1.0);', 'vec3 transformed = vec3(position); vec3 objectNormal = vec3(normal);\n      #include <skinbase_vertex>\n      #include <skinnormal_vertex>\n      #include <skinning_vertex>\n      vCol = aCol; vEm = aEm;\n      vec4 wp = modelMatrix * vec4(transformed, 1.0);')
  .replace('vN = normalize(transpose(inverse(nm)) * normal);', 'vN = normalize(transpose(inverse(nm)) * objectNormal);');
const CAST_FS = (() => { const f = ShadowShader.fragmentShader, i = f.indexOf('void main() {') + 'void main() {'.length;
  return f.slice(0, i).replace('varying vec3 vN; varying vec3 vW; varying vec3 vV;', 'varying vec3 vN; varying vec3 vW; varying vec3 vV; varying vec3 vCol; varying float vEm;')
    + '\n      vec3 alb = uAlbedo * vCol;' + f.slice(i).replace(/uAlbedo/g, 'alb').replace('gl_FragColor = vec4(col, uAlpha);', 'col += vCol * vEm * 2.4 * (0.4 + 0.6 * uLit);\n      gl_FragColor = vec4(col, uAlpha);'); })();
function castMaterial() { const m = makeShadow('#ffffff', { side: THREE.DoubleSide }); m.vertexShader = CAST_VS; m.fragmentShader = CAST_FS; m.needsUpdate = true; return m; }

// ── the bones: eleven, from the rig's joints (in the figure's own space, so its group's squash and a body's lie carry them as they carry
// the rest of the figure); X the body's right, Y along the bone, Z its front ──
const CAST_BONES = ['torso', 'head', 'uaR', 'faR', 'uaL', 'faL', 'thR', 'shR', 'thL', 'shL'];
const _cX = new THREE.Vector3(), _cY = new THREE.Vector3(), _cZ = new THREE.Vector3(), _cM = new THREE.Matrix4();
function castBoneEnds(J, k) {
  switch (k) {
    case 'torso': return [J.hip, J.neck]; case 'head': return [J.neck, J.head];
    case 'uaR': return [J.shR, J.elR]; case 'faR': return [J.elR, J.haR]; case 'uaL': return [J.shL, J.elL]; case 'faL': return [J.elL, J.haL];
    case 'thR': return [J.hpR, J.knR]; case 'shR': return [J.knR, J.ftR]; case 'thL': return [J.hpL, J.knL]; case 'shL': return [J.knL, J.ftL];
  }
}
function castBoneMatrix(J, k, flip, out) {
  const [a, b] = castBoneEnds(J, k); _cY.subVectors(b, a); const L = _cY.length() || 1; _cY.divideScalar(L);
  if (k === 'torso') _cY.copy(J.torsoUp);
  _cX.copy(J.cRt).addScaledVector(_cY, -J.cRt.dot(_cY)); if (_cX.lengthSq() < 1e-6) _cX.copy(J.Rt).addScaledVector(_cY, -J.Rt.dot(_cY)); _cX.normalize(); if (flip) _cX.negate();
  _cZ.crossVectors(_cX, _cY); return out.makeBasis(_cX, _cY, _cZ).setPosition(a);
}

// ── the envelope builder: rings in a bone's own frame (y along it, in metres; x right, z front), each a rounded square; weights by a rule
// per vertex; colours and accents per ring ──
class CastShape {
  constructor() { this.p = []; this.c = []; this.e = []; this.si = []; this.sw = []; this.ix = []; }
  vert(x, y, z, bind, w, col, em) {
    _cX.set(x, y, z); if (bind) _cX.applyMatrix4(bind); this.p.push(_cX.x, _cX.y, _cX.z); this.c.push(col.r, col.g, col.b); this.e.push(em);
    const ws = w.slice(0, 4).sort((q, r) => r[1] - q[1]), tot = ws.reduce((q, r) => q + r[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(ws[i] ? ws[i][0] : 0); this.sw.push(ws[i] ? ws[i][1] / tot : 0); }
    return this.p.length / 3 - 1;
  }
  // a loft: rows [y, rx, rz, opts?] (opts: { col, em, dx, dz (the ring's centre), pow }); open: [from, to] angles (radians from the front,
  // the arc left without faces: a jacket's open front); weight(x, y, z) → [[bone, w], ...]; caps at the ends unless open
  loft(bind, rows, { n = 14, pow = 2.4, col, em = 0, weight, cap = [true, true], open = null }) {
    const base = this.p.length / 3, C = new THREE.Color(), rings = [];
    for (const [y, rx, rz, o = {}] of rows) {
      const ring = []; C.set(o.col || col); const e = o.em ?? em, pw = o.pow || pow;
      for (let i = 0; i < n; i++) { const th = i / n * TAU, c = Math.cos(th), s = Math.sin(th), px = Math.sign(s) * Math.pow(Math.abs(s), 2 / pw) * rx + (o.dx || 0), pz = Math.sign(c) * Math.pow(Math.abs(c), 2 / pw) * rz + (o.dz || 0);
        ring.push(this.vert(px, y, pz, bind, weight(px, y, pz), C, e)); }
      rings.push(ring);
    }
    const skip = (i) => { if (!open) return false; let th = (i + 0.5) / n * TAU; if (th > Math.PI) th -= TAU; return th > open[0] && th < open[1]; };
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { if (skip(i)) continue; const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][i], d = rings[r + 1][(i + 1) % n]; this.ix.push(a, c, b, b, c, d); }
    if (!open) for (const [end, k] of [[0, cap[0]], [rings.length - 1, cap[1]]]) { if (!k) continue; const [y, rx, rz, o = {}] = rows[end]; C.set(o.col || col); const cv = this.vert(o.dx || 0, y + (end ? 0.002 : -0.002), o.dz || 0, bind, weight(0, y, 0), C, o.em ?? em); const R = rings[end];
      for (let i = 0; i < n; i++) end ? this.ix.push(R[i], R[(i + 1) % n], cv) : this.ix.push(R[(i + 1) % n], R[i], cv); }
    return base;
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aEm', new THREE.Float32BufferAttribute(this.e, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.ix); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 50; return g; // (skinned: the bounds of the bind pose don't hold, so never culled by them)
  }
}

// ── the body: the heroes' approved surface, retargeted (HQ, 2026-10-28, on the first Hal, "a box in a skirt": "Every cast body starts from
// the heroes' approved body sections (body A, from suitShape and its measured rows: Clyde's for broad builds, Vee's for slight ones),
// rescaled per person (height, shoulder width, mass ...), so the anatomy and the smoothness are already the user's") ──
// The template is a hero's skin bind (dress.js suitBind: its vertices, triangles and ring weights, its bind pose's joints). Each ring maps
// to the cast's bones by its part and how far along its limb it lies (the elbow and the knee blended); each vertex is read in its main
// bone's frame on the hero's bind and set in the person's, its length along the bone and its girth across it scaled by the person's build
// against the hero's. The hero's head (past its body's triangles) is left out: a person has a plain head of their own.
const CAST_TPL = {};
function castTemplate(who) {
  if (CAST_TPL[who]) return CAST_TPL[who];
  const b = BUILD[who], B = suitBind(who, b, DRESS[who]), J = B.J, flip = J.cRt.clone().cross(J.torsoUp).dot(J.F) < 0, par = skinParams(B);
  const ringB = new Array(B.nS), eA = b.ua / (b.ua + b.fa), eL = b.th / (b.th + b.sh), mid = (u, e, a, c) => { const w = clamp01((u - e + 0.05) / 0.1); return [[a, 1 - w], [c, w]]; };
  for (const q of B.parts) for (let i = 0; i < q.n; i++) { const u = q.rp[i], k = q.k0 + i, sd = q.name.slice(-1);
    ringB[k] = q.name === 'torso' ? [['torso', 1]] : q.name === 'neck' ? [['torso', 1 - u], ['head', u]] : q.name[0] === 'a' ? mid(u, eA, 'ua' + sd, 'fa' + sd) : mid(u, eL, 'th' + sd, 'sh' + sd); }
  const n = B.n, W = [], main = new Array(n);
  for (let v = 0; v < n; v++) { const agg = {}; for (let e = 0; e < B.cnt[v]; e++) for (const [bn, w] of ringB[B.ii[v * 6 + e]]) agg[bn] = (agg[bn] || 0) + w * B.ww[v * 6 + e];
    const L = Object.entries(agg).filter(([, w]) => w > 0.01); W.push(L); main[v] = L.reduce((q, r) => r[1] > q[1] ? r : q)[0]; }
  const M = {}, inv = {}, len = {}; for (const k of CAST_BONES) { M[k] = castBoneMatrix(J, k, flip, new THREE.Matrix4()); inv[k] = M[k].clone().invert(); const [a, c] = castBoneEnds(J, k); len[k] = a.distanceTo(c); }
  return (CAST_TPL[who] = { who, b, B, J, par, W, main, inv, len, tris: B.nBody });
}
// the person's girth against the hero's, per bone, along it (HQ, 2026-10-28: "Girth by anatomy, not uniformly. A heavy man is thick in the
// torso, the neck, the upper arms and the thighs. His forearms, wrists, hands, calves and ankles stay near normal ... so the hero's tapers
// survive the retarget"): o.girth { bone: [at its root, at its end] } relative, times the person's scale against the hero's
const CAST_GIRTH = { torso: [1, 1], head: [1, 1], ua: [1, 1], fa: [1, 1], th: [1, 1], sh: [1, 1] };
function castGirth(T, X, girth = CAST_GIRTH) { const k = X.s / 1, G = {}; for (const bn of CAST_BONES) { const g = girth[bn === 'torso' || bn === 'head' ? bn : bn.slice(0, 2)] || [1, 1], gz = g.length > 2 ? [g[2], g[3]] : g; G[bn] = (t) => [k * lerp(g[0], g[1], clamp01(t)), k * lerp(gz[0], gz[1], clamp01(t))]; } return G; } // (an entry [across at its root, at its end] or [... , deep at its root, at its end]: a belly, a flat chest)
// a template vertex (at p, the hero's bind) into the person's bind
const _rv = new THREE.Vector3();
function castPlace(T, X, G, k, p, out) { const L = X.L[k] / T.len[k]; _rv.copy(p).applyMatrix4(T.inv[k]); const g = G[k](_rv.y / T.len[k]); _rv.set(_rv.x * g[0], _rv.y * L, _rv.z * g[1]); return out.copy(_rv).applyMatrix4(X.B[k]); }
// the body and a shell over it into the shape: o.col(part, v) → colour; o.shell: { off, keep(v) → bool, open(v) → bool, col } (a garment
// lofted the same distance outside the body all over, the way the heroes' clothes are)
function castFromTemplate(S, X, T, o) {
  { const gT = (o.girth && o.girth.torso) || [1, 1]; X.tw = T.b.r.torsoW * X.s * gT[0]; X.td = T.b.r.torsoD * X.s * (gT.length > 2 ? gT[2] : gT[0]); } // (the body's own width and depth at the hips: the garments' measure)
  const B = T.B, G = castGirth(T, X, o.girth), n = B.n, P0 = B.p0, N0 = B.n0, par = T.par, ids = new Array(n), C = new THREE.Color(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const wOf = (v) => T.W[v].map(([bn, w]) => [X.i[bn], w]);
  const hid = (v) => !!o.hide && o.hide(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3]), id = (v) => { if (ids[v] === undefined) { p.set(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); castPlace(T, X, G, T.main[v], p, q); C.set(o.col(par[v * 4], par[v * 4 + 1], v)); ids[v] = S.vert(q.x, q.y, q.z, null, wOf(v), C, 0); (S.body || (S.body = new Set())).add(ids[v]); } return ids[v]; };
  for (let t = 0; t < T.tris; t++) { const a = B.idx[t * 3], c = B.idx[t * 3 + 1], d = B.idx[t * 3 + 2]; if (hid(a) && hid(c) && hid(d)) continue; S.ix.push(id(a), id(c), id(d)); }
  if (!X.anat) { X.anat = []; for (let v = 0; v < n; v++) { p.set(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); castPlace(T, X, G, T.main[v], p, q); X.anat.push([T.main[v], q.x, q.y, q.z]); } } // (the body where it lies, drawn or under a garment: the gate's anatomy) // (the body under a garment, hidden all round, isn't drawn: the budget)
  for (const sh of [].concat(o.shell || [], o.shells || [])) {
  const sid = new Array(n).fill(-1); C.set(sh.col);
  for (let v = 0; v < n; v++) { if (!sh.keep(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3])) continue; const off = typeof sh.off === 'function' ? sh.off(par[v * 4], par[v * 4 + 1]) : sh.off; p.set(P0[v * 3] + N0[v * 3] * off, P0[v * 3 + 1] + N0[v * 3 + 1] * off, P0[v * 3 + 2] + N0[v * 3 + 2] * off); castPlace(T, X, G, T.main[v], p, q); sid[v] = S.vert(q.x, q.y, q.z, null, wOf(v), C, 0); }
  const gap = (v) => !!sh.open && sh.open(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3]);
  for (let t = 0; t < T.tris; t++) { const a = B.idx[t * 3], c = B.idx[t * 3 + 1], d = B.idx[t * 3 + 2]; if (sid[a] < 0 || sid[c] < 0 || sid[d] < 0 || gap(a) || gap(c) || gap(d)) continue; S.ix.push(sid[a], sid[c], sid[d]); } } // (each garment its own shell: a jacket, trousers, a robe)
}
// the head: the approved sheet heads' envelope (dress.js headField, marched as sheetHead marches it, on a coarser grid), its sections the
// person's (Hal: Clyde's, the jaw broader), sized to the heroes' ratio (7.5 heads tall, HQ: "the heroes' head family ... with plainer
// features, a jaw and a brow line at his build"); no eyes cut: the rig's glint is the eye (blue on the taken)
function castHeight(X) { return X.Jb.head.y * 15 / 14.1; } // (the head's middle at its height less half a head: 7.5 heads tall)
function castSheetHead(S, X, H, col) {
  const L = castHeight(X) / 15, HL = X.L.head, g = new THREE.SphereGeometry(1, 30, 22), P = g.attributes.position, C = new THREE.Color(col), d = new THREE.Vector3(), Q = [0, 0, 0], base = S.p.length / 3;
  for (let i = 0; i < P.count; i++) { d.set(P.getX(i), P.getY(i), P.getZ(i)).normalize(); headPoint(H, d.x, d.y, d.z, Q); _cX.set(-Q[0] * L, HL + Q[1] * L, Q[2] * L).applyMatrix4(X.B.head); S.vert(_cX.x, _cX.y, _cX.z, null, [[X.i.head, 1]], C, 0); }
  const ix = g.index.array; for (let t = 0; t < ix.length; t++) S.ix.push(base + ix[t]); X.headL = L; return L;
}
// the hands. 'fist': the cast's own (HQ, 2026-10-28: "A tight fist ... a new hand shape for the cast, closed, the knuckles forward. The
// heroes' approved hands stay as they are"): one rounded block from the wrist to the knuckles, the fingers rolled under it into the palm,
// the knuckles its far edge, the thumb a ridge across the front; a number: the heroes' own hand (dress.js openHandGeometry) at that curl (0
// relaxed). The hand 0.108 of the height (HQ); its frame in the forearm's (y along it from the wrist, the thumb forward, the palm toward
// the body; the left mirrored)
function castHands(S, X, col, shape = 'fist') {
  const k = 0.108 * castHeight(X) / 0.21, C = new THREE.Color(col);
  for (const sd of ['R', 'L']) { const bn = 'fa' + sd, L = X.L[bn], m = sd === 'R' ? 1 : -1, w = [[X.i[bn], 1]];
    if (shape === 'fist') { // rows along the hand [y, half across, half thick, toward the palm] in hand metres; the bone frame's x is the palm's way, z the thumb's
      const rows = [[-0.01, 0.028, 0.022, 0], [0.02, 0.04, 0.027, 0.004], [0.05, 0.046, 0.036, 0.012], [0.075, 0.047, 0.041, 0.016], [0.092, 0.044, 0.039, 0.015], [0.103, 0.036, 0.032, 0.012], [0.109, 0.02, 0.018, 0.01]];
      S.loft(X.B[bn], rows.map(([y, ac, th, pz]) => [L + y * k, th * k, ac * k, { dx: -pz * k * m }]), { col, n: 18, pow: 3, weight: () => w });
      S.loft(X.B[bn], [[L + 0.035 * k, 0.012 * k, 0.012 * k, { dx: -0.034 * k * m, dz: 0.02 * k }], [L + 0.07 * k, 0.012 * k, 0.014 * k, { dx: -0.044 * k * m, dz: 0.012 * k }], [L + 0.085 * k, 0.008 * k, 0.01 * k, { dx: -0.046 * k * m, dz: 0.004 * k }]], { col, n: 10, pow: 2, weight: () => w }); // (the thumb over the folded fingers)
      continue; }
    const g = openHandGeometry(shape), P = g.attributes.position, ix = g.index.array, base = S.p.length / 3;
    for (let i = 0; i < P.count; i++) { const hx = P.getX(i) * k, hy = P.getY(i) * k, hz = P.getZ(i) * k; _cX.set(-hz * m, L + hy, hx).applyMatrix4(X.B[bn]); S.vert(_cX.x, _cX.y, _cX.z, null, w, C, 0); }
    for (let t = 0; t < ix.length; t += 3) sd === 'R' ? S.ix.push(base + ix[t], base + ix[t + 1], base + ix[t + 2]) : S.ix.push(base + ix[t], base + ix[t + 2], base + ix[t + 1]);
    g.dispose(); }
}
// a strap round the body, across the chest from one shoulder to the other hip (side: the shoulder it's over, 1 the right), a flat band on
// the torso's surface outside the garments (out)
function castStrap(S, X, side, col, out = 0.05, w = 0.05) {
  const s = X.s, tw = X.tw * 1.05, td = X.td * 1.1, TL = X.L.torso, n = 40, base = S.p.length / 3, C = new THREE.Color(col), sgn = X.w.right ? side : -side;
  for (let i = 0; i < n; i++) { const th = i / n * TAU, x = Math.sin(th) * (tw + out * s), z = Math.cos(th) * (td + out * s), y = TL * 0.55 + Math.sin(th) * sgn * TL * 0.42;
    for (const dy of [-w * s / 2, w * s / 2]) { _cX.set(x, y + dy, z).applyMatrix4(X.B.torso); S.vert(_cX.x, _cX.y, _cX.z, null, [[X.i.torso, 1]], C, 0); } }
  for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; S.ix.push(a, b, a + 1, b, b + 1, a + 1); }
}
// a bag at the hip (side 1 the right), a rounded box, its strap over the other shoulder
function castBag(S, X, side, col, size = [0.06, 0.14, 0.1]) { const s = X.s, tw = X.tw, TL = X.L.torso, sx = (X.w.right ? side : -side) * (tw + size[0] * s);
  S.loft(X.B.torso, [[-0.12 * TL, size[0] * s * 0.7, size[2] * s * 0.9, { dx: sx }], [-0.05 * TL, size[0] * s, size[2] * s, { dx: sx }], [0.2 * TL, size[0] * s, size[2] * s, { dx: sx }], [0.26 * TL, size[0] * s * 0.6, size[2] * s * 0.7, { dx: sx }]], { col, n: 16, pow: 4, weight: () => [[X.i.torso, 1]] }); return sx; }
// a cap on the head (Tobias's: a flat cap, its peak forward)
function castCap(S, X, col) { const L = X.headL, HL = X.L.head;
  S.loft(X.B.head, [[HL + 0.42 * L, 0.98 * L, 1.0 * L, { dz: 0.02 * L }], [HL + 0.62 * L, 1.02 * L, 1.18 * L, { dz: 0.18 * L }], [HL + 0.78 * L, 0.92 * L, 1.06 * L, { dz: 0.1 * L }], [HL + 0.92 * L, 0.5 * L, 0.6 * L, { dz: 0.04 * L }]], { col, n: 24, pow: 2, weight: () => [[X.i.head, 1]] }); }
// the feet: the heroes' own (dress.js sockFootGeometry, his at 1.12), scaled by the person's height against Clyde's, every third row and every
// second column of its grid (the budget), the ankle on the ground at the shin's end, up along the shin
function castFeet(S, X, col) {
  const T = castTemplate('clyde'), k = 1.12 * castHeight(X) / (T.J.head.y * 15 / 14.1), C = new THREE.Color(col), R0 = 21, Z0 = 46;
  for (const sd of ['R', 'L']) { const g = sockFootGeometry(sd === 'R' ? 1 : -1, k), P = g.attributes.position, bn = 'sh' + sd, L = X.L[bn], rows = [], base = S.p.length / 3;
    for (let zi = 0; zi < Z0; zi += zi + 3 >= Z0 && zi !== Z0 - 1 ? Z0 - 1 - zi : 3) rows.push(zi);
    const cols = []; for (let j = 0; j < R0 - 1; j += 2) cols.push(j);
    for (const zi of rows) for (const j of cols) { const q = zi * R0 + j; _cX.set(P.getX(q), L - P.getY(q), P.getZ(q)).applyMatrix4(X.B[bn]); S.vert(_cX.x, _cX.y, _cX.z, null, [[X.i[bn], 1]], C, 0); }
    const nc = cols.length; for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < nc; c++) { const a = base + r * nc + c, b = base + r * nc + (c + 1) % nc; S.ix.push(a, b, a + nc, b, b + nc, a + nc); }
    g.dispose(); }
}

// near-black cloth, the ink's law; accents small (HQ: "a visor, a band, a hazard stripe")
const CAST_INK = { skin: '#17151a', shirt: '#16151b', jacket: '#1d2027', trousers: '#141318', boots: '#0d0c11', band: '#d8a640' };
// a band round a limb (an accent's colour, lit a little)
function castBand(S, X, bone, at, w, col = CAST_INK.band, em = 0.35, out = 0) { const k = X.L[bone], rr = X.r[bone.slice(0, 2)] * X.s * 1.12 + out; S.loft(X.B[bone], [[k * at - w / 2, rr, rr], [k * at + w / 2, rr, rr]], { col, em, n: 20, pow: 2, cap: [false, false], weight: () => [[X.i[bone], 1]] }); }

// the cast's heads: the approved sheet heads' sections, reshaped per person (dress.js HEAD_SHEET: [height, half-width, face, back])
const CAST_HEADS = {
  hal: { c0: HEAD_SHEET.clyde.c0, c1: HEAD_SHEET.clyde.c1, sections: HEAD_SHEET.clyde.sections.map(([y, w, f, b]) => [y, w * (y < -0.3 ? 1.12 : 1.04), f, b]) }, // (Clyde's, the jaw broader)
  priest: { c0: HEAD_SHEET.clyde.c0, c1: HEAD_SHEET.clyde.c1, sections: HEAD_SHEET.clyde.sections.map(([y, w, f, b]) => [y, w * (y < -0.3 ? 0.94 : 0.98), f, b * 1.02]) }, // (a longer, narrower jaw)
  tobias: { c0: HEAD_SHEET.clyde.c0, c1: HEAD_SHEET.clyde.c1, sections: HEAD_SHEET.clyde.sections.map(([y, w, f, b]) => [y, w * (y < -0.3 ? 1.06 : 1.02), f * (y < -0.5 ? 0.97 : 1), b]) },
  noor: { c0: HEAD_SHEET.vee.c0, c1: HEAD_SHEET.vee.c1, sections: HEAD_SHEET.vee.sections },
  rafe: { c0: HEAD_SHEET.clyde.c0, c1: HEAD_SHEET.clyde.c1, sections: HEAD_SHEET.clyde.sections.map(([y, w, f, b]) => [y, w * (y < -0.3 ? 0.98 : 1), f, b]) },
};
// the garments as shells over a template's body (its parts: 0 the torso, 1 the neck, 2-3 the arms, 4-5 the legs, 6 the hips' bridges,
// 7 the shoulders'; v how far along: the torso's from the hip, a limb's from its root), each the body's own surface pushed out along its
// normals, and what each hides of the body under it (only what it covers all round)
const front = (x, z) => Math.abs(Math.atan2(x, z));
const CAST_WEAR = {
  // a jacket from the collar to the hips and the sleeves (open: its front open below the chest)
  // (clothes hang: the hem stands off the hips, the cuff off the wrist; the trousers fall nearly straight from the thigh, looser to the ankle)
  jacket: (col, { open = false, top = -0.02, sleeve = 0.93 } = {}) => ({ off: (part, v) => part === 2 || part === 3 ? 0.012 + 0.018 * sstep(0.7, sleeve, v) : 0.03 + 0.03 * (1 - sstep(top, top + 0.18, v)), col, keep: (part, v) => (part === 0 && v > top) || part === 7 || ((part === 2 || part === 3) && v < sleeve), open: open ? (part, v, x, z) => part === 0 && v < 0.78 && front(x, z) < 0.3 : null }),
  jacketHides: (open = false, top = -0.02) => (part, v, x, z) => (part === 0 && v > top + 0.07 && v < 0.9 && !(open && v < 0.8 && front(x, z) < 0.45)) || part === 7 || ((part === 2 || part === 3) && v > 0.04 && v < 0.88),
  // trousers (HQ, 2026-10-28: "Trousers as a loose shell over the legs ... The heroes read as "shadows in the shapes of their clothes""): the
  // hips from the waist and the legs to the ankle, loose
  trousers: (col, off = 0.024) => ({ off: (part, v) => part === 4 || part === 5 ? off + 0.045 * sstep(0.45, 0.9, v) : off, col, keep: (part, v) => ((part === 4 || part === 5) && v < 0.9) || part === 6 || (part === 0 && v < 0.08) }),
  trousersHide: (part, v) => ((part === 4 || part === 5) && v > 0.03 && v < 0.84) || part === 6 || (part === 0 && v < 0.03),
};
const anyOf = (...fs) => (...a) => fs.some((f) => f && f(...a));
// a skirt from inside a garment's hem down (a coat's to mid-thigh, a robe's to the ankle), round and flaring; open at the front or closed;
// its lower rows swing with the thighs by side (k)
function castSkirt(S, X, col, { to, flare = 1.12, open = null, k = 1.1, from = 0.16 } = {}) {
  const s = X.s, tw = X.tw, td = X.td, TL = X.L.torso, H = -to, o = 0.035 * s, I = X.i, W = X.w;
  S.loft(X.B.torso, [[from * TL, tw * 0.92 + o * 0.5, td * 0.94 + o * 0.5], [0.0, tw + o, td * 1.03 + o], [H * 0.5, tw * lerp(1, flare, 0.5) + o, td * lerp(1.03, flare * 1.04, 0.5) + o], [H, tw * flare + o, td * flare * 1.04 + o]],
    { col, n: 36, pow: 2, open, cap: [false, false], weight: (x, y) => y < 0 ? [[I.torso, 1], [x > 0 === W.right ? I.thR : I.thL, clamp01(y / H) * k]] : [[I.torso, 1]] });
}
const CAST = {
  // Hal (Storyboard: "a security officer at the reactor, a regular at the garage"; "a big figure ... his wrist servo"): Clyde's body, broader
  // and heavier (BUILD.hal), at 1.45; HQ, 2026-10-28: "Hal's security jacket ... shoulders to mid-thigh, open at the front, a collar", "the
  // same smooth surface the heroes' clothes are. Round sections": a shell 3 cm out over the torso and the sleeves, open below the chest, its
  // skirt to mid-thigh swinging with the thighs, a soft rolled collar; his station's amber band on the left sleeve; the servo's light stays
  // the rig's accessory (boss.js)
  hal(S, X) {
    const T = castTemplate('clyde'), s = X.s, I = X.i, W = X.w, TL = X.L.torso;
    const girth = { torso: [1.35, 1.35], head: [1.35, 1.3], ua: [1.25, 1.12], fa: [1.1, 1.0], th: [1.25, 1.12], sh: [1.1, 1.0] }; // (HQ's numbers: heavy in the trunk, the neck, the upper arms and thighs; the wrists, hands and ankles near the hero's)
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? CAST_INK.trousers : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(true), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket(CAST_INK.jacket, { open: true }), CAST_WEAR.trousers(CAST_INK.trousers, 0.03)] }); // (his cargo trousers loose: 3 cm)
    castSheetHead(S, X, CAST_HEADS.hal, CAST_INK.skin); castHands(S, X, CAST_INK.skin, 'fist'); castFeet(S, X, CAST_INK.boots);
    castSkirt(S, X, CAST_INK.jacket, { to: 0.55 * X.L.thR, flare: 1.12, open: [-0.3, 0.3] }); // (the jacket's skirt to mid-thigh, open at the front)
    // the soft collar, rolled round the neck's root, open at the throat; it lies on the shoulders over the jacket's opening and rolls up to the neck (no ledge)
    const rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.84, rn * 3.3, rn * 2.7, { dz: -0.01 * s }], [TL * 0.93, rn * 3.0, rn * 2.6, { dz: -0.015 * s }], [TL * 1.0, rn * 2.45, rn * 2.15, { dz: -0.02 * s }], [TL * 1.04, rn * 1.95, rn * 1.75, { dz: -0.02 * s }]], { col: CAST_INK.jacket, n: 32, pow: 2, open: [-0.55, 0.55], weight: () => [[I.torso, 1]] });
    castBand(S, X, 'uaL', 0.5, 0.05 * s, CAST_INK.band, 0.35, 0.03 * s);
  },
  // the priest (Storyboard: "The priest is a bald man in plain church robes"): Clyde's body, slighter; a robe, closed, from the collar to the
  // ankle, its sleeves wide; the head bare; the hands relaxed and clasped before him. Nothing more (the canon's twist is never shown)
  priest(S, X) {
    const T = castTemplate('clyde'), robe = '#19181f';
    castFromTemplate(S, X, T, { col: () => robe, hide: anyOf(CAST_WEAR.jacketHides(false), (part, v) => ((part === 4 || part === 5) && v > 0.02 && v < 0.84) || part === 6 || (part === 0 && v < 0.05)),
      shells: [{ off: (part) => part === 2 || part === 3 ? 0.03 : 0.035, col: robe, keep: (part, v) => (part === 0 && v > -0.02) || part === 7 || ((part === 2 || part === 3) && v < 0.9) }] });
    castSkirt(S, X, robe, { to: (X.L.thR + X.L.shR) * 0.92, flare: 1.38, k: 0.45 });
    castSheetHead(S, X, CAST_HEADS.priest, CAST_INK.skin); castHands(S, X, CAST_INK.skin, 0); castFeet(S, X, CAST_INK.boots);
  },
  // Old Tobias (Storyboard: "a retired dock worker with a cheap implant"): HQ, 2026-10-28, "old and soft (a belly, round shoulders, a
  // deeper stoop, shorter)" and "Tobias's heavy work coat": Clyde's body made ordinary (thick and deep at the belly, narrow at the shoulders,
  // thin arms), a heavy coat to the knee, closed, its collar up; trousers; the flat cap
  tobias(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [1.12, 0.86, 1.4, 0.92], head: [1.0, 1.0], ua: [0.86, 0.84], fa: [0.88, 0.9], th: [0.94, 0.9], sh: [0.94, 0.95] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#16151a' : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(false), CAST_WEAR.trousersHide), shells: [{ ...CAST_WEAR.jacket('#1e1c1a'), off: (part, v) => part === 2 || part === 3 ? 0.03 : 0.05 }, CAST_WEAR.trousers('#16151a')] });
    castSkirt(S, X, '#1e1c1a', { to: X.L.thR * 0.98, flare: 1.18, k: 2.2 }); // (its hem follows his thighs, not his stooped back: a coat hangs)
    const TL = X.L.torso, rn = X.b.r.neck * X.s; S.loft(X.B.torso, [[TL * 0.84, rn * 3.4, rn * 3.0, { dz: -0.01 * X.s }], [TL * 0.96, rn * 3.1, rn * 2.9, { dz: -0.02 * X.s }], [TL * 1.06, rn * 2.6, rn * 2.4, { dz: -0.03 * X.s }]], { col: '#1e1c1a', n: 28, pow: 2, open: [-0.4, 0.4], weight: () => [[X.i.torso, 1]] }); // (the coat's collar turned up)
    castSheetHead(S, X, CAST_HEADS.tobias, CAST_INK.skin); castCap(S, X, '#1b1a1c'); castHands(S, X, CAST_INK.skin, 0.3); castFeet(S, X, CAST_INK.boots);
  },
  // Noor (Storyboard: "a courier who bought two delivery drones from them"): HQ, 2026-10-28, "wiry rather than Vee's curves" and "her
  // courier helmet worn on her head (its dome reads at any distance) and her drones flying near her shoulders": Vee's body made lean, a
  // cropped jacket, leggings, the bag on its strap, the helmet on, its visor's ring lit, her two drones at her shoulders (o.drones: false
  // when they aren't with her)
  noor(S, X, o = {}) {
    const T = castTemplate('vee'), girth = { torso: [0.92, 0.9, 0.82, 0.8], ua: [0.9, 0.9], fa: [0.92, 0.95], th: [0.9, 0.92], sh: [0.94, 0.96] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#121116' : CAST_INK.shirt,
      hide: CAST_WEAR.jacketHides(false, 0.42), shells: [CAST_WEAR.jacket('#1c1e24', { top: 0.42 })] });
    const L = castSheetHead(S, X, CAST_HEADS.noor, CAST_INK.skin), HL = X.L.head; castHands(S, X, CAST_INK.skin, 0); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL - 0.45 * L, 1.12 * L, 1.18 * L, { dz: -0.06 * L }], [HL - 0.1 * L, 1.22 * L, 1.3 * L, { dz: -0.02 * L }], [HL + 0.02 * L, 1.23 * L, 1.31 * L, { col: '#7fd8ff', em: 0.45 }], [HL + 0.12 * L, 1.22 * L, 1.3 * L], [HL + 0.6 * L, 1.12 * L, 1.18 * L], [HL + 1.05 * L, 0.7 * L, 0.74 * L], [HL + 1.28 * L, 0.12 * L, 0.12 * L]], { col: '#1d1e24', n: 26, pow: 2, weight: () => [[X.i.head, 1]] }); // (the courier's helmet on: its dome, its visor's ring lit)
    castBag(S, X, -1, '#16151b', [0.06, 0.15, 0.12]); castStrap(S, X, 1, '#141318', 0.035, 0.04);
    if (o.drones !== false) { const TL = X.L.torso, s = X.s; for (const sd of [-1, 1]) { const dx = sd * (X.tw + 0.42 * s), y = TL + 0.22 * s; // (her two drones, hovering off her shoulders)
      S.loft(X.B.torso, [[y - 0.03 * s, 0.05 * s, 0.05 * s, { dx }], [y - 0.01 * s, 0.13 * s, 0.13 * s, { dx }], [y + 0.02 * s, 0.13 * s, 0.13 * s, { dx, col: '#7fd8ff', em: 0.4 }], [y + 0.035 * s, 0.06 * s, 0.06 * s, { dx }]], { col: '#1b1c22', n: 16, pow: 2, weight: () => [[X.i.torso, 1]] }); } }
  },
  // Rafe (Storyboard: "a bag over his shoulder"; a technician at the implant maker's Pluto depot): HQ, 2026-10-28, "average (narrower
  // shoulders, a flatter chest, thinner arms)" and "Rafe's depot jacket as a real jacket (to mid-thigh with a stand collar ...) and the
  // satchel larger, riding on his hip": Clyde's body made ordinary, the depot's long jacket closed, its stand collar, its small badge lit,
  // trousers, the big satchel on its strap across him
  rafe(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.96, 0.84, 0.92, 0.84], ua: [0.84, 0.86], fa: [0.88, 0.92], th: [0.92, 0.94], sh: [0.94, 0.96] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? CAST_INK.trousers : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(false), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket('#1b1f26'), CAST_WEAR.trousers(CAST_INK.trousers)] });
    castSkirt(S, X, '#1b1f26', { to: X.L.thR * 0.5, flare: 1.06, k: 1 });
    const TL = X.L.torso, s = X.s, rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.9, rn * 2.4, rn * 2.2, { dz: -0.01 * s }], [TL + 0.04 * s, rn * 2.0, rn * 1.85, { dz: -0.01 * s }], [TL + 0.1 * s, rn * 1.9, rn * 1.75, { dz: -0.01 * s }]], { col: '#1b1f26', n: 28, pow: 2, open: [-0.25, 0.25], weight: () => [[X.i.torso, 1]] }); // (the stand collar)
    castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin); castHands(S, X, CAST_INK.skin, 0.1); castFeet(S, X, CAST_INK.boots);
    castBag(S, X, 1, '#1a1814', [0.09, 0.2, 0.17]); castStrap(S, X, -1, '#15130f', 0.05, 0.05);
    const bx = (X.w.right ? -1 : 1) * X.tw * 0.45; S.loft(X.B.torso, [[0.66 * TL, 0.02 * s, 0.03 * s, { dx: bx, dz: X.td + 0.04 * s }], [0.71 * TL, 0.02 * s, 0.03 * s, { dx: bx, dz: X.td + 0.04 * s }]], { col: '#7fe0d0', em: 0.5, n: 10, pow: 3, weight: () => [[X.i.torso, 1]] }); // (the depot's badge, small)
  },
  // ── the seven kinds (HQ, 2026-10-29: "the seven kinds ... the pairing: swordsman = dock crew, gunner = police, brute = reactor security,
  // Hal's own kind, dancer = clubgoers, caster = crane crew"; "the duelist and the herald go wherever the canon puts such people, each
  // keeping its silhouette"): Tombaugh's working people, each a civilian build with one shape that changes its silhouette ──
  // the dock crew: a hard hat, a padded work vest (no sleeves: the arms its long-sleeved top), a high collar, heavy trousers into boots, the
  // vest's hazard stripe at its back
  dock(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.98, 0.92, 1.0, 0.92], ua: [0.92, 0.94], fa: [0.95, 0.97], th: [0.98, 0.98], sh: [0.98, 0.98] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#151418' : '#17161b',
      hide: anyOf((part, v) => (part === 0 && v > 0.1 && v < 0.88) || part === 7, CAST_WEAR.trousersHide), shells: [{ off: 0.085, col: '#1c1d22', keep: (part, v) => (part === 0 && v > -0.02) || part === 7 }, CAST_WEAR.trousers('#151418', 0.03)] });
    const TL = X.L.torso, s = X.s, rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.88, rn * 2.8, rn * 2.6], [TL * 1.0, rn * 2.3, rn * 2.15], [TL * 1.08, rn * 2.0, rn * 1.9]], { col: '#1c1d22', n: 24, pow: 2, weight: () => [[X.i.torso, 1]] }); // (the high collar)
    S.loft(X.B.torso, [[TL * 0.5, X.tw * 0.5, 0.012 * s, { dz: -X.td - 0.058 * s }], [TL * 0.55, X.tw * 0.5, 0.012 * s, { dz: -X.td - 0.058 * s }]], { col: '#ff8a3a', em: 0.45, n: 8, pow: 4, weight: () => [[X.i.torso, 1]] }); // (the hazard stripe on the vest's back)
    const L = castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin), HL = X.L.head; castHands(S, X, '#1b1a1f', 'fist'); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL + 0.12 * L, 1.85 * L, 1.95 * L, { dz: 0.1 * L }], [HL + 0.17 * L, 1.85 * L, 1.95 * L, { dz: 0.1 * L }], [HL + 0.22 * L, 1.18 * L, 1.26 * L], [HL + 0.8 * L, 1.14 * L, 1.2 * L], [HL + 1.2 * L, 0.66 * L, 0.7 * L], [HL + 1.34 * L, 0.1 * L, 0.1 * L]], { col: '#202127', n: 24, pow: 2, weight: () => [[X.i.head, 1]] }); // (the hard hat, its brim)
  },
  // the police (the gunner): a fitted armoured jacket with shoulder plates, a peaked cap with its badge's small light, a belt, trousers
  police(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.96, 0.9, 0.95, 0.9], ua: [0.92, 0.94], fa: [0.95, 0.97], th: [0.96, 0.96], sh: [0.97, 0.97] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#131217' : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(false), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket('#1a1c22'), CAST_WEAR.trousers('#131217')] });
    const TL = X.L.torso, s = X.s; for (const sd of [-1, 1]) { const dx = sd * (X.tw * 0.95 + 0.03 * s); S.loft(X.B.torso, [[TL * 0.8, 0.05 * s, 0.07 * s, { dx: dx * 0.96 }], [TL * 0.9, 0.11 * s, 0.11 * s, { dx }], [TL * 1.0, 0.09 * s, 0.1 * s, { dx: dx * 0.94 }], [TL * 1.04, 0.03 * s, 0.04 * s, { dx: dx * 0.9 }]], { col: '#22242b', n: 16, pow: 2.6, weight: () => [[X.i.torso, 1]] }); } // (the shoulder plates)
    S.loft(X.B.torso, [[-0.02 * TL, X.tw + 0.045 * s, X.td + 0.045 * s], [0.06 * TL, X.tw + 0.045 * s, X.td + 0.045 * s]], { col: '#121116', n: 28, pow: 2.4, cap: [false, false], weight: () => [[X.i.torso, 1]] }); // (the belt)
    const L = castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin), HL = X.L.head; castHands(S, X, CAST_INK.skin, 0.4); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL + 0.3 * L, 1.02 * L, 1.06 * L], [HL + 0.36 * L, 1.06 * L, 1.42 * L, { dz: 0.3 * L }], [HL + 0.42 * L, 1.04 * L, 1.1 * L], [HL + 0.62 * L, 1.06 * L, 1.1 * L, { col: '#e8eef8', em: 0.0 }], [HL + 0.9 * L, 1.12 * L, 1.18 * L, { dz: 0.04 * L }], [HL + 1.02 * L, 0.5 * L, 0.54 * L]], { col: '#1a1b21', n: 24, pow: 2, weight: () => [[X.i.head, 1]] }); // (the peaked cap)
    S.loft(X.B.head, [[HL + 0.58 * L, 0.06 * L, 0.03 * L, { dz: 1.1 * L }], [HL + 0.7 * L, 0.06 * L, 0.03 * L, { dz: 1.1 * L }]], { col: '#eef4ff', em: 0.5, n: 8, pow: 2, weight: () => [[X.i.head, 1]] }); // (the cap's badge, a small pale light)
  },
  // reactor security (the brute; Hal's kind): Hal's jacket over a padded vest, heavier, gloved fists, the station's amber band
  security(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [1.4, 1.38], head: [1.35, 1.3], ua: [1.28, 1.14], fa: [1.12, 1.02], th: [1.26, 1.12], sh: [1.1, 1.0] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? CAST_INK.trousers : '#1a1b20',
      hide: anyOf(CAST_WEAR.jacketHides(true), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket(CAST_INK.jacket, { open: true }), CAST_WEAR.trousers(CAST_INK.trousers, 0.03)] });
    castSkirt(S, X, CAST_INK.jacket, { to: 0.5 * X.L.thR, flare: 1.1, open: [-0.3, 0.3] });
    castSheetHead(S, X, CAST_HEADS.hal, CAST_INK.skin); castHands(S, X, '#1b1a1f', 'fist'); castFeet(S, X, CAST_INK.boots);
    castBand(S, X, 'uaL', 0.5, 0.05 * X.s, CAST_INK.band, 0.35, 0.03 * X.s);
  },
  // the clubgoers (the dancer): Vee's body, wiry; a short fitted jacket, wide trousers flaring from the knee, the club's half-mask (a pale
  // band at the eyes), the jacket's thin pink line
  clubgoer(S, X) {
    const T = castTemplate('vee'), girth = { torso: [0.9, 0.9, 0.82, 0.8], ua: [0.9, 0.9], fa: [0.92, 0.95], th: [0.9, 0.92], sh: [0.94, 0.96] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#131217' : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(false, 0.35), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket('#1b1c22', { top: 0.35 }), { ...CAST_WEAR.trousers('#131217', 0.02), off: (part, v) => part === 4 || part === 5 ? 0.02 + 0.11 * sstep(0.4, 0.92, v) : 0.02 }] });
    const TL = X.L.torso, s = X.s; S.loft(X.B.torso, [[TL * 0.35, X.tw * 1.04 + 0.04 * s, X.td * 1.06 + 0.04 * s], [TL * 0.37, X.tw * 1.04 + 0.04 * s, X.td * 1.06 + 0.04 * s]], { col: '#ff5aa8', em: 0.5, n: 28, pow: 2.2, cap: [false, false], weight: () => [[X.i.torso, 1]] }); // (the pink line at the jacket's hem)
    const L = castSheetHead(S, X, CAST_HEADS.noor, CAST_INK.skin), HL = X.L.head; castHands(S, X, CAST_INK.skin, 0.5); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL - 0.02 * L, 1.0 * L, 1.06 * L, { dz: 0.06 * L }], [HL + 0.2 * L, 1.0 * L, 1.06 * L, { dz: 0.06 * L }]], { col: '#d8d2c8', em: 0.06, n: 24, pow: 2, cap: [false, false], weight: () => [[X.i.head, 1]] }); // (the half-mask)
  },
  // the crane crew (the caster): slight; a close work suit (the body itself), the climbing harness's straps, the thruster pack at the back
  // with its two vents lit, the ring of the sensor collar round the neck
  crane(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.88, 0.84, 0.86, 0.82], ua: [0.84, 0.86], fa: [0.88, 0.92], th: [0.88, 0.9], sh: [0.92, 0.94] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : '#18181e' });
    castStrap(S, X, 1, '#121116', 0.02, 0.035); castStrap(S, X, -1, '#121116', 0.02, 0.035);
    const TL = X.L.torso, s = X.s, dz = -X.td - 0.09 * s; S.loft(X.B.torso, [[TL * 0.3, 0.13 * s, 0.06 * s, { dz }], [TL * 0.35, 0.16 * s, 0.08 * s, { dz }], [TL * 0.85, 0.16 * s, 0.08 * s, { dz }], [TL * 0.9, 0.12 * s, 0.06 * s, { dz }]], { col: '#1f2026', n: 16, pow: 4, weight: () => [[X.i.torso, 1]] }); // (the thruster pack)
    for (const sd of [-1, 1]) S.loft(X.B.torso, [[TL * 0.24, 0.035 * s, 0.035 * s, { dz: dz - 0.01 * s, dx: sd * 0.07 * s }], [TL * 0.31, 0.04 * s, 0.04 * s, { dz: dz - 0.01 * s, dx: sd * 0.07 * s, col: '#ff8a3a', em: 0.6 }]], { col: '#1f2026', n: 10, pow: 2, weight: () => [[X.i.torso, 1]] }); // (its vents, lit)
    const rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.98, rn * 3.0, rn * 3.0], [TL * 1.03, rn * 3.6, rn * 3.6, { col: '#7fd8ff', em: 0.25 }], [TL * 1.08, rn * 3.0, rn * 3.0]], { col: '#202127', n: 28, pow: 2, weight: () => [[X.i.torso, 1]] }); // (the sensor collar's ring)
    castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin); castHands(S, X, CAST_INK.skin, 0.2); castFeet(S, X, CAST_INK.boots);
  },
  // the duelist (Kagerō; PROJECT0 §2: "fighter suits ... run on fusion micro-reactors"): a suit fighter, lean, in a long duster flaring to
  // the ankles, open at the front, its collar high
  duelist(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.94, 0.92, 0.92, 0.9], ua: [0.92, 0.94], fa: [0.95, 0.97], th: [0.95, 0.95], sh: [0.97, 0.97] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#141318' : '#18171d',
      hide: anyOf(CAST_WEAR.jacketHides(true), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket('#1c1d23', { open: true }), CAST_WEAR.trousers('#141318')] });
    castSkirt(S, X, '#1c1d23', { to: (X.L.thR + X.L.shR) * 0.92, flare: 1.45, open: [-0.35, 0.35], k: 0.55 });
    const TL = X.L.torso, s = X.s, rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.86, rn * 3.0, rn * 2.7, { dz: -0.01 * s }], [TL * 1.02, rn * 2.6, rn * 2.4, { dz: -0.02 * s }], [TL * 1.14, rn * 2.4, rn * 2.2, { dz: -0.03 * s }]], { col: '#1c1d23', n: 28, pow: 2, open: [-0.5, 0.5], weight: () => [[X.i.torso, 1]] }); // (the high collar)
    castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin); castHands(S, X, '#1b1a1f', 0.6); castFeet(S, X, CAST_INK.boots);
  },
  // the herald (The One Cut; the canon's reactor at Tombaugh's heart): a core technician in a sealed radiation suit, a smooth column from
  // the hood to the ankle, the hood's visor a narrow lit slit
  herald(S, X) {
    const T = castTemplate('clyde'), suit = '#1d1e24';
    castFromTemplate(S, X, T, { col: () => suit, hide: anyOf(CAST_WEAR.jacketHides(false), (part, v) => ((part === 4 || part === 5) && v > 0.02 && v < 0.86) || part === 6 || (part === 0 && v < 0.05)),
      shells: [{ off: (part) => part === 2 || part === 3 ? 0.045 : 0.06, col: suit, keep: (part, v) => (part === 0 && v > -0.02) || part === 7 || ((part === 2 || part === 3) && v < 0.95) }] });
    castSkirt(S, X, suit, { to: (X.L.thR + X.L.shR) * 0.95, flare: 1.18, k: 0.5 });
    const L = castSheetHead(S, X, CAST_HEADS.rafe, suit), HL = X.L.head, TL = X.L.torso, s = X.s;
    S.loft(X.B.head, [[0.0, X.tw * 0.7, X.td * 1.1], [HL - 0.6 * L, 1.35 * L, 1.45 * L], [HL + 0.1 * L, 1.32 * L, 1.42 * L], [HL + 0.12 * L, 1.33 * L, 1.43 * L, { col: '#bfe8ff', em: 0.35 }], [HL + 0.2 * L, 1.32 * L, 1.42 * L], [HL + 1.0 * L, 1.18 * L, 1.24 * L], [HL + 1.6 * L, 0.5 * L, 0.55 * L], [HL + 1.75 * L, 0.08 * L, 0.08 * L]], { col: suit, n: 24, pow: 2, weight: (x, y) => y < HL - 0.6 * L ? [[X.i.head, 1], [X.i.torso, 0.8]] : [[X.i.head, 1]] }); // (the sealed hood, tall, its visor's slit)
    castHands(S, X, suit, 0.6); castFeet(S, X, CAST_INK.boots);
  },
  // ── the townsfolk (HQ, 2026-10-29: "the seven kinds and the townsfolk"; CS-191: "the townsfolk are shadows in clothes"): Tombaugh's
  // ordinary people, each from a seed (castTownsfolk: who, how built, what they wear): a man's or a woman's template made ordinary, one
  // shape that changes the silhouette (a hoodie, its hood up or down; a long coat; a skirt), a cap or a bag now and then, one small light
  // (HQ: "dark tones with one small accent each, never coloured clothes") ──
  townsfolk(S, X, o) {
    const W = castTownsfolk(o.seed || 1), r = W.r, T = castTemplate(W.fem ? 'vee' : 'clyde'), g = W.girth, top = W.top, s = X.s, TL = X.L.torso;
    const cTop = ['#1b1c22', '#1d1b1f', '#1a1d1f', '#1e1d1a'][W.pal], cLeg = ['#141318', '#16151a', '#131417'][W.pal % 3];
    const shells = [], hides = [];
    if (top !== 'tee') { shells.push(CAST_WEAR.jacket(cTop, { top: top === 'crop' ? 0.4 : -0.02 })); hides.push(CAST_WEAR.jacketHides(false, top === 'crop' ? 0.4 : -0.02)); }
    if (W.legs === 'trousers') { shells.push(CAST_WEAR.trousers(cLeg, W.loose)); hides.push(CAST_WEAR.trousersHide); }
    castFromTemplate(S, X, T, { girth: g, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? cLeg : cTop, hide: anyOf(...hides), shells });
    if (top === 'coat') castSkirt(S, X, cTop, { to: X.L.thR * W.coatLen, flare: 1.12, open: W.open ? [-0.3, 0.3] : null, k: 1 });
    if (W.legs === 'skirt') castSkirt(S, X, cLeg, { to: X.L.thR * 0.95, flare: 1.18, k: 1.4, from: 0.04 });
    const L = castSheetHead(S, X, W.fem ? CAST_HEADS.noor : CAST_HEADS.rafe, CAST_INK.skin), HL = X.L.head;
    castHands(S, X, CAST_INK.skin, r() * 0.4); castFeet(S, X, CAST_INK.boots);
    if (top === 'hoodie') { const rn = X.b.r.neck * s;
      if (W.hoodUp) S.loft(X.B.head, [[HL - 0.9 * L, 1.15 * L, 1.1 * L, { dz: -0.15 * L }], [HL - 0.2 * L, 1.22 * L, 1.28 * L, { dz: -0.06 * L }], [HL + 0.5 * L, 1.16 * L, 1.24 * L, { dz: -0.08 * L }], [HL + 1.05 * L, 0.72 * L, 0.8 * L, { dz: -0.12 * L }], [HL + 1.25 * L, 0.12 * L, 0.12 * L, { dz: -0.16 * L }]], { col: cTop, n: 22, pow: 2, open: [-0.75, 0.75], weight: () => [[X.i.head, 1]] }); // (the hood up, its face open)
      else S.loft(X.B.torso, [[TL * 0.9, rn * 2.6, rn * 2.4, { dz: -0.06 * s }], [TL * 0.98, rn * 3.0, rn * 2.9, { dz: -0.09 * s }], [TL * 1.05, rn * 2.4, rn * 2.4, { dz: -0.1 * s }]], { col: cTop, n: 22, pow: 2, open: [-0.6, 0.6], weight: () => [[X.i.torso, 1]] }); } // (the hood down, bunched at the nape)
    if (W.cap) castCap(S, X, '#1b1b20');
    if (W.bag) { castBag(S, X, W.bagSide, '#18171c', [0.05, 0.13, 0.11]); castStrap(S, X, -W.bagSide, '#141318', 0.03, 0.035); }
    const acc = ['#ff8a3a', '#7fd8ff', '#ff5aa8', '#d8a640', '#9dff7a'][W.accent]; // (the one small light: a band on a sleeve or a line at the collar)
    if (W.accentAt === 'arm' && top !== 'tee') castBand(S, X, W.accentSide > 0 ? 'uaR' : 'uaL', 0.55, 0.025 * s, acc, 0.45, 0.02 * s);
    else S.loft(X.B.torso, [[TL * 0.97, X.b.r.neck * s * 2.0, X.b.r.neck * s * 1.9], [TL * 0.99, X.b.r.neck * s * 2.0, X.b.r.neck * s * 1.9]], { col: acc, em: 0.45, n: 18, pow: 2, cap: [false, false], weight: () => [[X.i.torso, 1]] });
  },
};
// the people's builds: a hero's rig, rescaled (Hal: Clyde's, broader and heavier: the shoulders, the girth, a little more torso)
BUILD.hal = { ...BUILD.clyde, torso: BUILD.clyde.torso * 1.06, sw: BUILD.clyde.sw * 1.28, r: { ...BUILD.clyde.r, torsoW: BUILD.clyde.r.torsoW * 1.3, torsoD: BUILD.clyde.r.torsoD * 1.4, ua: BUILD.clyde.r.ua * 1.35, fa: BUILD.clyde.r.fa * 1.3, th: BUILD.clyde.r.th * 1.3, sh: BUILD.clyde.r.sh * 1.22, neck: BUILD.clyde.r.neck * 1.3 } };
BUILD.priest = { ...BUILD.clyde, r: Object.fromEntries(Object.entries(BUILD.clyde.r).map(([k, v]) => [k, v * 0.92])) };
BUILD.tobias = { ...BUILD.clyde, torso: BUILD.clyde.torso * 0.95, sw: BUILD.clyde.sw * 0.88 }; // (an old man's narrow shoulders; his girth is his body's: tobias's girth)
BUILD.noor = { ...BUILD.vee }; BUILD.rafe = { ...BUILD.clyde, sw: BUILD.clyde.sw * 0.88 }; // (an ordinary man's shoulders)
// the people of the story: their build, scale, stance and eyes (the story's scenes make them: Cast.person)
A.CAST_REST = PD({ rR: 0.26, aR: 78, yR: -0.55, rL: 0.26, aL: -78, yL: -0.55, grip: 0, fRx: 0.11, fLx: -0.11, fRz: 0.01, fLz: -0.01 });
A.CAST_CLASP = PD({ rR: 0.2, aR: 22, yR: -0.45, rL: 0.2, aL: -22, yL: -0.45, grip: 0, fRx: 0.1, fLx: -0.1 });
A.CAST_STOOP = PD({ lean: 26, hdP: -22, hy: -0.05, rR: 0.27, aR: 70, yR: -0.5, rL: 0.27, aL: -70, yL: -0.5, grip: 0, fRx: 0.12, fLx: -0.12, fRz: 0.03, fLz: -0.03 });
// a townsperson from a seed: who, how built, what they wear (a seeded stream of its own: what is only seen draws on its own dice)
function castTownsfolk(seed) {
  let a = (seed * 2654435761) >>> 0; const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const fem = r() < 0.5, heavy = r(), tall = r(), pick = (l) => l[Math.floor(r() * l.length)];
  const top = pick(fem ? ['tee', 'crop', 'hoodie', 'coat', 'coat'] : ['tee', 'hoodie', 'hoodie', 'coat', 'coat']), legs = fem && r() < 0.45 ? 'skirt' : 'trousers';
  const k = 0.84 + heavy * 0.36, girth = { torso: [k * (fem ? 0.92 : 0.95), k * (fem ? 0.88 : 0.86), k * (0.9 + heavy * 0.35), k * 0.88], ua: [0.84 + heavy * 0.12, 0.86 + heavy * 0.1], fa: [0.9, 0.94], th: [0.88 + heavy * 0.14, 0.9 + heavy * 0.08], sh: [0.94, 0.96] };
  return { r, fem, top, legs, girth, build: fem ? 'noor' : 'rafe', scale: (fem ? 0.93 : 0.97) + tall * 0.1, stance: 'CAST_REST', hoodUp: r() < 0.45, cap: top !== 'hoodie' && r() < 0.3, bag: r() < 0.35, bagSide: r() < 0.5 ? 1 : -1,
    coatLen: 0.4 + r() * 0.55, open: r() < 0.5, loose: 0.02 + r() * 0.02, pal: Math.floor(r() * 4), accent: Math.floor(r() * 5), accentAt: r() < 0.5 ? 'arm' : 'collar', accentSide: r() < 0.5 ? 1 : -1 };
}
// the enemies' kinds to the cast's people (cast.js figure()), and what they hold there (reactor security fights with its fists)
const CAST_ENEMY = { ronin: 'dock', gunner: 'police', brute: 'security', dancer: 'clubgoer', caster: 'crane', duelist: 'duelist', herald: 'herald' }, CAST_WEAPON = { security: 'none' };
const CAST_PEOPLE = { priest: { build: 'priest', scale: 1, stance: 'CAST_CLASP' }, tobias: { build: 'tobias', scale: 0.9, stance: 'CAST_STOOP' }, noor: { build: 'noor', scale: 1, stance: 'CAST_REST' }, rafe: { build: 'rafe', scale: 1, stance: 'CAST_REST' } };
// a brawler's guard (HQ: "fists loose and low, or up in a guard. Not the brute's club grip"): the fists up before the chin, the lead foot forward
A.HAL_STANCE = PD({ hy: -0.06, lean: 8, hdP: 4, rR: 0.3, aR: 20, yR: -0.1, rL: 0.32, aL: -16, yL: -0.06, grip: 0, bP: 0, bY: 0, fRx: 0.17, fRz: -0.1, fLx: -0.17, fLz: 0.16 });

// ── the tools (HQ, 2026-10-29: "The katanas are the last samurai thing on the enemies ... Give each kind its own tool at the same length
// and reach, so the moves, the reads and the hit boxes stay exactly as they are and only the mesh changes"): each weapon group the rig's
// Figure made (it rides the hand, J.bDir / J.lDir, +y along the blade from the hand) keeps its place and its length (build.blade, the
// rig's reach: the tip, J.tip, is the rig's, not the mesh's); only what is in it changes. The tool's body is the figure's blade material,
// so the glint before a blow still lands on it (glintBlade); its accents a small light of their own ──
const CAST_TOOL_GLOW = { cutter: '#ff7a2a', staff: '#9fe0ff' };
function castTools(fig, kind) {
  const tool = { dock: ['cutter'], clubgoer: ['bottle', 'knife'], duelist: ['blade'], herald: ['staff'] }[kind]; if (!tool || !fig.weaponParts) return;
  const len = fig.build.blade, hilt = fig.build.hilt || 0.2, dark = new THREE.MeshBasicMaterial({ color: '#1a191e', fog: true }), glow = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  const M = (geo, mat, y = 0, x = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  fig.weaponParts.forEach((w, i) => {
    const what = tool[Math.min(i, tool.length - 1)], L = w.key === 'L' ? len * 0.72 : len, g = w.g; for (const c of [...g.children]) g.remove(c);
    const parts = [];
    if (what === 'cutter') { // a salvage cutter: a long dark flat bar, heated along its edge (the edge its only light: the ink law), a wrapped grip
      parts.push(M(new THREE.BoxGeometry(0.05, L * 0.97, 0.014), dark, L * 0.5), M(new THREE.BoxGeometry(0.012, L * 0.9, 0.02), glow(CAST_TOOL_GLOW.cutter), L * 0.52, 0.029), M(new THREE.CylinderGeometry(0.02, 0.022, hilt, 8), dark, -hilt / 2), M(new THREE.BoxGeometry(0.07, 0.03, 0.03), dark, 0.0)); }
    if (what === 'blade') { // a straight fighting blade from the suit fighters' world: a flat straight blade, a narrow guard, a ridged grip
      parts.push(M(new THREE.BoxGeometry(0.038, L * 0.88, 0.008), fig.bladeMat, L * 0.44), M(new THREE.ConeGeometry(0.027, L * 0.12, 4), fig.bladeMat, L * 0.94), M(new THREE.BoxGeometry(0.1, 0.018, 0.026), dark, 0.0), M(new THREE.CylinderGeometry(0.017, 0.019, hilt, 8), dark, -hilt / 2));
      const e = M(new THREE.CylinderGeometry(0.0022, 0.0022, L * 0.9, 4), fig.edgeMat, L * 0.47); parts.push(e); }
    if (what === 'staff') { // a long sealed-cell staff: a dark pole, a sealed cell near its head lit cold (its light), a cap
      parts.push(M(new THREE.CylinderGeometry(0.022, 0.024, L + hilt, 8), dark, (L - hilt) / 2), M(new THREE.CylinderGeometry(0.042, 0.042, 0.22, 10), dark, L * 0.84), M(new THREE.CylinderGeometry(0.046, 0.046, 0.15, 10), glow(CAST_TOOL_GLOW.staff), L * 0.84), M(new THREE.SphereGeometry(0.035, 10, 8), dark, L + 0.01)); }
    if (what === 'bottle') { // what a club gives you: a broken bottle held by its neck, its jagged end out
      const body = new THREE.CylinderGeometry(0.04, 0.042, L * 0.4, 9, 1, true), p = body.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) p.setY(k, p.getY(k) + (Math.sin(k * 2.7) * 0.5 + 0.5) * L * 0.12); body.computeVertexNormals();
      const b = M(body, fig.bladeMat, L * 0.42); b.material = fig.bladeMat; parts.push(b, M(new THREE.CylinderGeometry(0.014, 0.02, L * 0.24, 8), fig.bladeMat, L * 0.1), M(new THREE.CylinderGeometry(0.024, 0.04, L * 0.08, 9), fig.bladeMat, L * 0.25)); }
    if (what === 'knife') { // a short knife
      parts.push(M(new THREE.BoxGeometry(0.03, L * 0.55, 0.006), fig.bladeMat, L * 0.32), M(new THREE.ConeGeometry(0.021, L * 0.14, 4), fig.bladeMat, L * 0.66), M(new THREE.CylinderGeometry(0.014, 0.016, hilt * 0.7, 8), dark, -hilt * 0.35)); }
    for (const q of parts) g.add(q);
    const off = new THREE.Object3D(); off.visible = false; w.saya = off; w.kojiri = off; w.bm = parts[0]; w.edge = parts.find((q) => q.material === fig.edgeMat) || off; if (w.habaki) w.habaki = off; // (no scabbard: the iai's sheath shows nothing; the growing blade's scale rides the tool)
  });
}

// ── the figure ──
class CastFigure extends Figure {
  constructor(build, opts) {
    super(build, { ...opts, weapon: opts.weapon ?? 'none' }); this.kind = opts.cast; this.castOpts = opts.castOpts; this.eye.material.color.set(opts.eyes || '#5ac8ff'); this.castMat = castMaterial(); this.castMat.uniforms.uRim.value.set(opts.rim || '#efe8d8');
    for (const m of [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL]) { m.visible = false; m.userData.castHidden = true; }
    this.body = null; // (built at the first update: the entity's own scale is known only then)
    castTools(this, opts.cast);
  }
  build0(ent) {
    const b = this.build, s = ent.scale || 1, J = newJoints(), B0 = { build: b, scale: s, x: 0, y: 0, z: 0, yaw: 0, anim: { pose: copyPose(ent.stancePose || A.B_STANCE) } }; solveRig(B0, J, B0.anim.pose);
    const flip = J.cRt.clone().cross(J.torsoUp).dot(J.F) < 0; this.flip = flip; // (X × Y the front)
    const X = { b, s, r: b.r, B: {}, L: {}, i: {}, w: {}, Jb: J }; CAST_BONES.forEach((k, i) => { X.i[k] = i; X.B[k] = castBoneMatrix(J, k, flip, new THREE.Matrix4()); const [a, c] = castBoneEnds(J, k); X.L[k] = a.distanceTo(c); });
    X.r = { ...b.r }; X.w.right = new THREE.Vector3().subVectors(J.hpR, J.hip).applyMatrix4(new THREE.Matrix4().copy(X.B.torso).invert().setPosition(0, 0, 0)).x > 0; // (which side local +x is: the right thigh's)
    const S = new CastShape(); (CAST[this.kind] || CAST.hal)(S, X, this.castOpts || {});
    // each limb's sections in the person's bind, for the gate (HQ: "each joint's section narrower than the segment above and below it, as
    // on Clyde"): the mean distance of its own vertices from the bone's axis, in eight bins along it
    { const inv = {}, sec = {}; for (const k of CAST_BONES) { inv[k] = X.B[k].clone().invert(); sec[k] = Array.from({ length: 8 }, () => [0, 0]); } const v = new THREE.Vector3();
      for (const [k, x, y, z] of X.anat || []) {
        v.set(x, y, z).applyMatrix4(inv[k]); const t = v.y / X.L[k]; if (t < 0 || t >= 1) continue; const b8 = sec[k][Math.floor(t * 8)]; b8[0] += Math.hypot(v.x, v.z); b8[1]++; }
      this.sections = Object.fromEntries(Object.entries(sec).map(([k, a]) => [k, a.map(([sum, n]) => n ? +(sum / n).toFixed(3) : 0)])); this.height = castHeight(X); }
    const bones = CAST_BONES.map(() => new THREE.Bone()), inv = CAST_BONES.map((k) => X.B[k].clone().invert());
    const mesh = new THREE.SkinnedMesh(S.geometry(), this.castMat); mesh.frustumCulled = false; mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
    for (const bn of bones) bn.matrixAutoUpdate = false;
    this.group.add(mesh); this.body = mesh; this.bones = bones; this.verts = S.p.length / 3;
  }
  update(J, ent) {
    if (this.farHid) { this.group.visible = true; this.farHid = false; } // (last frame's far tier: back, and decided again below)
    super.update(J, ent); if (!this.body) this.build0(ent);
    CAST_BONES.forEach((k, i) => castBoneMatrix(J, k, this.flip, this.bones[i].matrixWorld));
    const s = ent.scale || 1; this.eye.position.copy(J.head).addScaledVector(J.faceF, this.build.headR * s * 1.18 * 0.98).addScaledVector(_U, 0.01 * s).addScaledVector(J.cRt, 0.03 * s); this.eye.scale.setScalar(s * 0.8); // (on the plain head's face: the taken's eye, blue)
    if (!CastFar.warmed) CastFar.warm(this);
    if (!this.baking && this.group.visible && CastFar.take(this, ent)) { this.group.visible = false; this.farHid = true; }
  }
  setVisible(v) { this.farHid = false; super.setVisible(v); } // (a scene's own hiding wins over the far tier's)
  setRim(c, i) { super.setRim(c, i); this.castMat.uniforms.uRim.value.set(c); if (i !== undefined) this.castMat.uniforms.uRimI.value = i; }
  setHit(v) { super.setHit(v); this.castMat.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); this.castMat.uniforms.uVein.value = v; this.castMat.uniforms.uVeinT.value = t; }
  setHeadVisible(v) { super.setHeadVisible(v); this.head.visible = false; if (this.neckM) this.neckM.visible = false; }
}
const Cast = {
  // a person of the story as an actor: { build, scale, x, y, z, yaw, stancePose, anim, J, fig } (a scene poses it: solveRig, fig.update)
  person(who, x = 0, z = 0, yaw = 0, opts = {}) { const P = who === 'townsfolk' ? castTownsfolk(opts.seed || 1) : CAST_PEOPLE[who], b = BUILD[P.build], pose = A[P.stance];
    const e = { who, build: b, scale: P.scale, x, y: World.groundAt(x, z), z, yaw, vx: 0, vz: 0, time: 0, stancePose: pose, anim: { pose: copyPose(pose) }, J: newJoints() };
    e.scale = P.scale; e.fig = new CastFigure(b, { cast: who, castOpts: { seed: opts.seed || 1 }, rim: opts.rim || '#efe8d8', eyes: opts.eyes || '#e8e0d8' }); e.draw = () => { solveRig(e, e.J); e.fig.update(e.J, e); }; e.draw(); return e; },
  // which figure an enemy of this config wears: the cast's when the option is on and it has a person (cfg.cast), else today's
  kind(cfg, type) { const k = cfg.cast || CAST_ENEMY[type]; return Variant.is('cast', 'B') && k && CAST[k] ? k : null; },
  figure(build, opts, cfg, type) { const k = this.kind(cfg, type); return k ? new CastFigure(build, { ...opts, cast: k, castOpts: cfg && cfg.castOpts, weapon: CAST_WEAPON[k] ?? opts.weapon, accessories: (opts.accessories || []).filter((a) => a === 'servo') }) : new Figure(build, opts); }, // (the old figure's hats, horns, halo and robe are not the colony's: only Hal's servo stays)
};
// ── the far tier (HQ, 2026-10-29: "the instanced far tier for crowds past about 25 m") ──
// A person of the cast who isn't fighting (an enemy keeps its own body: its tells are read at any distance), farther than CAST_FAR from the
// camera, is drawn as an instance of its shape's silhouette instead of its skinned body: the body baked twice in its own walk (each foot
// forward: kidPose at two phases), merged with what it holds (not the ground's shadow: nothing see-through), reduced by vertex clustering to a few hundred points, and blended between the
// two by the person's gait phase in the vertex shader (standing still: halfway, the feet together). One draw per shape for the whole crowd.
// Shapes are cached per person's shape (a kind and its scale; a townsperson by its seed, so no one turns into someone else at the line);
// near-black with the person's own rim at the silhouette's edge (the ink's law at a distance), the parry's light cut riding on it (Lit).
// On the cast's Try row (B) only.
const CAST_FAR = 25, CAST_FAR_GRID = 0.06;
const CastFar = {
  kinds: {}, m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), yAx: new THREE.Vector3(0, 1, 0),
  off: false, bakeMs: 0, // (off: every far person on its own body again: the harness's before and after)
  take(fig, ent) {
    if (this.off || !Variant.is('cast', 'B') || (typeof Enemy !== 'undefined' && ent instanceof Enemy) || !R.camera) return false;
    const c = R.camera.position, dx = ent.x - c.x, dz = ent.z - c.z, far = ent.farAt || CAST_FAR; if (dx * dx + dz * dz < far * far) return false; // (ent.farAt: a person's own reach, nearer for a still crowd: Chapter 5's road, CS-030)
    const key = fig.kind + '|' + (fig.kind === 'townsfolk' ? (fig.castOpts && fig.castOpts.seed || 1) : (ent.scale || 1).toFixed(2));
    let K = this.kinds[key]; if (!K) { if (this.baked) return false; this.baked = true; const t0 = performance.now(); // (one shape baked a frame, about 4 ms: the rest on their bodies till their turn)
      K = this.kinds[key] = this.make(this.bake(fig, ent), fig); this.bakeMs += performance.now() - t0; }
    if (K.n >= K.cap) this.grow(K);
    const s = ent.scale || 1, legK = (fig.build.th + fig.build.sh) / 0.96, mv = clamp01(Math.hypot(ent.vx || 0, ent.vz || 0) / (s * legK) / 0.6);
    this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.one); K.mesh.setMatrixAt(K.n, this.m);
    K.w.array[K.n] = 0.5 - 0.5 * Math.sin(ent.runPhase || 0) * mv; K.n++; return true;
  },
  // the two frames: the figure itself posed in its walk at the origin, read back skinned (the body) and placed (what it holds), in its own frame
  bake(fig, ent) {
    const s = ent.scale || 1, pose = {}, J = newJoints(), frames = [], probe = { ...ent, x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 1.3 * s, time: 0, act: null, sway: 0, age: 'adult', anim: { pose } };
    fig.baking = true; const vis0 = fig.group.visible; fig.group.visible = true;
    for (const ph of [Math.PI / 2, Math.PI * 1.5]) {
      probe.runPhase = ph; kidPose(probe, pose); solveRig(probe, J, pose); fig.update(J, probe); fig.group.updateMatrixWorld(true); fig.body.skeleton.update();
      const P = [], I = []; const add = (mesh, skin) => { const g = mesh.geometry, a = g.attributes.position, o = P.length / 3; for (let i = 0; i < a.count; i++) { this.v.fromBufferAttribute(a, i); if (skin) mesh.applyBoneTransform(i, this.v); this.v.applyMatrix4(mesh.matrixWorld); P.push(this.v.x, this.v.y, this.v.z); } if (g.index) for (const k of g.index.array) I.push(o + k); else for (let i = 0; i < a.count; i++) I.push(o + i); };
      const shown = (o) => { for (let q = o; q && q !== fig.group; q = q.parent) if (!q.visible) return false; return true; };
      fig.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && shown(o) && !(o.material && (o.material.blending === THREE.AdditiveBlending || o.material.transparent))) add(o, o === fig.body); });
      frames.push({ P, I });
    }
    fig.baking = false; fig.group.visible = vis0;
    return this.reduce(frames[0], frames[1].P);
  },
  // vertex clustering: every point snapped to a grid (on the two frames' middle), each cell one point, its members' mean in either frame;
  // triangles that collapse go, and so do duplicates
  reduce(A, P1) {
    const P0 = A.P, n = P0.length / 3, cell = new Map(), of = new Int32Array(n), sum0 = [], sum1 = [], cnt = [];
    for (let i = 0; i < n; i++) {
      const k = [0, 1, 2].map((c) => Math.round((P0[i * 3 + c] + P1[i * 3 + c]) * 0.5 / CAST_FAR_GRID)).join(',');
      let id = cell.get(k); if (id === undefined) { id = cnt.length; cell.set(k, id); cnt.push(0); sum0.push(0, 0, 0); sum1.push(0, 0, 0); }
      of[i] = id; cnt[id]++; for (let c = 0; c < 3; c++) { sum0[id * 3 + c] += P0[i * 3 + c]; sum1[id * 3 + c] += P1[i * 3 + c]; }
    }
    for (let id = 0; id < cnt.length; id++) for (let c = 0; c < 3; c++) { sum0[id * 3 + c] /= cnt[id]; sum1[id * 3 + c] /= cnt[id]; }
    const idx = [], seen = new Set();
    for (let t = 0; t < A.I.length; t += 3) { const a = of[A.I[t]], b = of[A.I[t + 1]], c = of[A.I[t + 2]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(k)) continue; seen.add(k); idx.push(a, b, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sum0, 3)); g.setAttribute('p1', new THREE.Float32BufferAttribute(sum1, 3)); g.setIndex(idx);
    g.computeVertexNormals(); g.userData.verts = cnt.length; g.userData.from = n; return g;
  },
  // the silhouette's ink: near-black, and the person's rim where its surface turns away from the eye (a cheap fresnel, a third as bright)
  material(fig) {
    const u = fig.castMat.uniforms, m = Lit.shader(new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uBase: { value: new THREE.Color('#08070c') }, uRim: { value: u.uRim.value.clone() }, uRimI: { value: (u.uRimI ? u.uRimI.value : 1) * 0.35 }, uLit: { value: 1 } }]),
      vertexShader: '#include <common>\n#include <fog_pars_vertex>\nattribute vec3 p1;\nattribute float aW;\nvarying vec3 vN;\nvarying vec3 vV;\nvoid main() { vec4 w = modelMatrix * instanceMatrix * vec4(mix(position, p1, aW), 1.0); vN = mat3(modelMatrix * instanceMatrix) * normal; vV = cameraPosition - w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform vec3 uBase;\nuniform vec3 uRim;\nuniform float uRimI;\nuniform float uLit;\nvarying vec3 vN;\nvarying vec3 vV;\nvoid main() { float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0); gl_FragColor = vec4((uBase + uRim * f * uRimI) * uLit, 1.0);\n#include <fog_fragment>\n}' }));
    return m;
  },
  make(geo, fig, cap = 32) {
    const K = { geo, cap, n: 0, mat: this.material(fig), w: new THREE.InstancedBufferAttribute(new Float32Array(cap), 1) }; geo.setAttribute('aW', K.w);
    K.mesh = new THREE.InstancedMesh(geo, K.mat, cap); K.mesh.frustumCulled = false; K.mesh.count = 0; K.mesh.userData.castFar = true; return K;
  },
  grow(K) { const old = K.mesh, w0 = K.w; K.cap *= 2; K.w = new THREE.InstancedBufferAttribute(new Float32Array(K.cap), 1); K.w.array.set(w0.array); K.geo.setAttribute('aW', K.w);
    K.mesh = new THREE.InstancedMesh(K.geo, K.mat, K.cap); K.mesh.frustumCulled = false; K.mesh.userData.castFar = true; K.mesh.instanceMatrix.array.set(old.instanceMatrix.array); if (old.parent) old.parent.remove(old); old.dispose(); },
  // the far ink's program linked off the frame when the first of the cast is drawn (three.js's compileAsync), not on the frame the first
  // person crosses the line (it cost that frame about 30 ms)
  warm(fig) {
    this.warmed = true; if (!R.renderer || !R.camera) return; const g = new THREE.BoxGeometry(0.1, 0.1, 0.1); g.setAttribute('p1', g.attributes.position.clone()); g.setAttribute('aW', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
    const m = new THREE.InstancedMesh(g, this.material(fig), 1), done = () => { g.dispose(); m.material.dispose(); };
    try { (R.renderer.compileAsync ? R.renderer.compileAsync(m, R.camera, R.scene) : Promise.resolve(R.renderer.compile(m, R.camera, R.scene))).then(done, done); } catch (e) { done(); }
  },
  // a still person pinned into the far tier (Chapter 5's crowd, CS-030; HQ, 2026-11-02: "posed once in cast.js's far tier and never ticked"):
  // written once into its shape's own pinned block, drawn every frame with nothing more done for it, until unpinned (woken, or come near)
  pin(fig, ent) {
    if (this.off || !Variant.is('cast', 'B') || !R.camera || ent.farPin) return !!ent.farPin; const key = fig.kind + '|' + (fig.kind === 'townsfolk' ? (fig.castOpts && fig.castOpts.seed || 1) : (ent.scale || 1).toFixed(2));
    let K = this.kinds[key]; if (!K) { if (this.baked) return false; this.baked = true; const t0 = performance.now(); K = this.kinds[key] = this.make(this.bake(fig, ent), fig); this.bakeMs += performance.now() - t0; }
    const Q = K.pin || (K.pin = Object.assign(this.make(K.geo.clone(), fig), { list: [], dirty: true })); Q.list.push(ent); Q.dirty = true; ent.farPin = Q; fig.group.visible = false; fig.farHid = true; return true;
  },
  unpin(fig, ent) { const Q = ent.farPin; if (!Q) return; Q.list.splice(Q.list.indexOf(ent), 1); Q.dirty = true; ent.farPin = null; },
  // a pinned one moved or turned: only its own slot written again (a crowd closing in steps a few of each shape every frame)
  pinMove(ent) { const Q = ent.farPin; if (!Q) return; if (!Q.dirty) (Q.moved || (Q.moved = new Set())).add(ent); },
  pinFlush(Q) {
    if (!Q.dirty && Q.moved && Q.moved.size) { for (const ent of Q.moved) { const i = Q.list.indexOf(ent); if (i < 0) continue; this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.one); Q.mesh.setMatrixAt(i, this.m); } Q.moved.clear(); Q.mesh.instanceMatrix.needsUpdate = true; return; }
    if (!Q.dirty) return; Q.dirty = false; if (Q.moved) Q.moved.clear(); while (Q.list.length > Q.cap) this.grow(Q);
    Q.list.forEach((ent, i) => { this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.one); Q.mesh.setMatrixAt(i, this.m); Q.w.array[i] = 0.5; });
    if (Q.list.length && Q.mesh.parent !== R.scene) R.scene.add(Q.mesh); Q.mesh.count = Q.list.length; Q.mesh.instanceMatrix.needsUpdate = true; Q.w.needsUpdate = true;
  },
  // before each render: this frame's far people drawn, and the count started again for the next
  flush() { this.baked = false; for (const K of Object.values(this.kinds)) { if (K.pin) this.pinFlush(K.pin); const m = K.mesh; if (K.n && m.parent !== R.scene) R.scene.add(m); m.count = K.n; m.instanceMatrix.needsUpdate = true; K.w.needsUpdate = true; K.n = 0; } },
  count() { let n = 0; for (const K of Object.values(this.kinds)) n += K.mesh.count; return n; },
};
{ const r0 = R.render; R.render = function (...a) { CastFar.flush(); return r0.apply(this, a); }; }
// the cast by default (HQ, 2026-10-30, rule 12's liberty on its glance pass: the user meets it in play); today's mannequins stay the other
// option until the user picks
Variant.defs.cast = { dev: true, def: 'B', name: 'The cast (CS-191)', short: 'Cast', group: 'both',
  opts: [['A', 'Today', 'the ink mannequins'], ['B', 'The cast', "Tombaugh's people built like the heroes: one surface each, clothes and all (Hal first; the rest follow)"]] };
