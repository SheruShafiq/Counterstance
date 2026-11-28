// ─── Counterstance · the cast: Tombaugh's people built like the heroes (CS-191) ──────────────────────────────────────────────────────────
// The card: "the seven enemy types and the townsfolk are shadows in clothes on the heroes' build, told apart at a glance from the play
// camera, seven to twenty at once on a phone's budget" (the user, 2026-10-07: "Enemies will be like our player characters"; 2026-10-19:
// "design enemy models eventually!"). HQ, 2026-10-28: "Tombaugh's people, not feudal Japan" (FB-014: "we have too much samurai, japan katana
// lingo"): the taken are the colony's own; and "the ink figure's law holds for the cast: near-black shapes with a crisp rim, as the heroes
// are. Colour only as small accents (a visor, a band, a hazard stripe, the taken's blue eyes)".
// The method (docs/guide/models-from-sheets.md): one continuous envelope a person, the clothes as swells and hems of that same surface,
// never parts bolted on. Here: rings lofted along the rig's own bones (the torso, the head, each arm and leg), each ring a rounded square
// (a superellipse), the garments as further rings outside the body's (a jacket's shell and its open skirt, a collar, a cuff), all of it in
// one geometry, GPU-skinned to twelve bones taken from the rig's joints each frame, its colours and its few lit accents in the vertices:
// one draw call a person, the ink shader's own light (dress.js's makeShadow, its vertex shader given three's skinning). dress.js is used as
// a library, never edited. A CastFigure is the rig's Figure (its weapons, its eye, its accessories, its update) with the mannequin's
// seventeen primitives hidden and this one mesh in their place. Localhost first: pause → Try options → The cast (today's mannequins, A).
'use strict';

// the shadow, skinned (three's skinning, by the node material), its albedo, finish and accents per vertex (aCol; aFinish, a sheen; aEm: a
// small light of the vertex's own colour): js/webgpu/figure.js, userData.castBody
function castMaterial() { const m = makeShadow('#ffffff', { side: THREE.DoubleSide, keep: 0.46 }); m.userData.castBody = true; m.needsUpdate = true; return m; }

// ── the bones from the rig's joints (in the figure's own space, so its group's squash and a body's lie carry them as they carry
// the rest of the figure); X the body's right, Y along the bone, Z its front ──
const CAST_BONES = ['torso', 'head', 'uaR', 'faR', 'uaL', 'faL', 'thR', 'shR', 'thL', 'shL'];
const TOMBAUGH_WORKERS = typeof location !== 'undefined' && new URLSearchParams(location.search).get('tombaughWorkers') === '1';
const CAST_SKIN_BONES = TOMBAUGH_WORKERS ? [...CAST_BONES, 'ftR', 'ftL'] : CAST_BONES;
const _cX = new THREE.Vector3(), _cY = new THREE.Vector3(), _cZ = new THREE.Vector3(), _cM = new THREE.Matrix4();
const CAST_ENDS = { torso: ['hip', 'neck'], head: ['neck', 'head'], uaR: ['shR', 'elR'], faR: ['elR', 'haR'], uaL: ['shL', 'elL'], faL: ['elL', 'haL'],
  thR: ['hpR', 'knR'], shR: ['knR', 'ftR'], thL: ['hpL', 'knL'], shL: ['knL', 'ftL'] };
function castBoneMatrix(J, k, flip, out, pose) {
  if (k === 'ftR' || k === 'ftL') {
    const right = k === 'ftR', turn = pose ? (right ? pose.fRa : pose.fLa) : 0, pitch = pose ? (right ? pose.tR : pose.tL) : 0;
    return out.makeRotationY(Math.atan2(J.F.x, J.F.z) - turn - (right ? 0.1 : -0.1)).multiply(_cM.makeRotationX(pitch)).setPosition(J[k]);
  }
  const ends = CAST_ENDS[k], a = J[ends[0]], b = J[ends[1]]; _cY.subVectors(b, a); const L = _cY.length() || 1; _cY.divideScalar(L);
  if (k === 'torso') _cY.copy(J.torsoUp);
  if (TOMBAUGH_WORKERS && k === 'head') { // the skull turns with the gaze, including a townsperson looking over a shoulder
    _cX.crossVectors(_cY, J.faceF); if (_cX.lengthSq() > 1e-6) { _cX.normalize(); return out.makeBasis(_cX, _cY, _cZ.crossVectors(_cX, _cY)).setPosition(a); }
  }
  _cX.copy(J.cRt).addScaledVector(_cY, -J.cRt.dot(_cY)); if (_cX.lengthSq() < 1e-6) _cX.copy(J.Rt).addScaledVector(_cY, -J.Rt.dot(_cY)); _cX.normalize(); if (flip) _cX.negate();
  _cZ.crossVectors(_cX, _cY); return out.makeBasis(_cX, _cY, _cZ).setPosition(a);
}

// ── the envelope builder: rings in a bone's own frame (y along it, in metres; x right, z front), each a rounded square; weights by a rule
// per vertex; colours and accents per ring ──
class CastShape {
  constructor() { this.p = []; this.c = []; this.e = []; this.si = []; this.sw = []; this.ix = []; this.finish = []; }
  vert(x, y, z, bind, w, col, em, finish = 0) {
    _cX.set(x, y, z); if (bind) _cX.applyMatrix4(bind); this.p.push(_cX.x, _cX.y, _cX.z); this.c.push(col.r, col.g, col.b); this.e.push(em); if (TOMBAUGH_WORKERS) this.finish.push(Math.round(255 * finish));
    const ws = w.slice(0, 4).sort((q, r) => r[1] - q[1]), tot = ws.reduce((q, r) => q + r[1], 0) || 1;
    for (let i = 0; i < 4; i++) { this.si.push(ws[i] ? ws[i][0] : 0); this.sw.push(ws[i] ? ws[i][1] / tot : 0); }
    return this.p.length / 3 - 1;
  }
  // a loft: rows [y, rx, rz, opts?] (opts: { col, em, dx, dz (the ring's centre), pow }); open: [from, to] angles (radians from the front,
  // the arc left without faces: a jacket's open front); weight(x, y, z) → [[bone, w], ...]; caps at the ends unless open
  loft(bind, rows, { n = 14, pow = 2.4, col, em = 0, finish = 0, weight, cap = [true, true], open = null }) {
    if (this.lod) n = Math.max(6, Math.round(n * 0.7)); // (a look over the vertex cap, built again: fewer sides round each loft)
    const base = this.p.length / 3, C = new THREE.Color(), rings = [];
    for (const [y, rx, rz, o = {}] of rows) {
      const ring = []; C.set(o.col || col); const e = o.em ?? em, pw = o.pow || pow;
      for (let i = 0; i < n; i++) { const th = i / n * TAU, c = Math.cos(th), s = Math.sin(th), px = Math.sign(s) * Math.pow(Math.abs(s), 2 / pw) * rx + (o.dx || 0), pz = Math.sign(c) * Math.pow(Math.abs(c), 2 / pw) * rz + (o.dz || 0);
        ring.push(this.vert(px, y, pz, bind, weight(px, y, pz), C, e, finish)); }
      rings.push(ring);
    }
    const skip = (i) => { if (!open) return false; let th = (i + 0.5) / n * TAU; if (th > Math.PI) th -= TAU; return th > open[0] && th < open[1]; };
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { if (skip(i)) continue; const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][i], d = rings[r + 1][(i + 1) % n]; this.ix.push(a, c, b, b, c, d); }
    if (!open) for (const [end, k] of [[0, cap[0]], [rings.length - 1, cap[1]]]) { if (!k) continue; const [y, rx, rz, o = {}] = rows[end]; C.set(o.col || col); const cv = this.vert(o.dx || 0, y + (end ? 0.002 : -0.002), o.dz || 0, bind, weight(0, y, 0), C, o.em ?? em, finish); const R = rings[end];
      for (let i = 0; i < n; i++) end ? this.ix.push(R[i], R[(i + 1) % n], cv) : this.ix.push(R[(i + 1) % n], R[i], cv); }
    return base;
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aEm', new THREE.Float32BufferAttribute(this.e, 1)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    if (TOMBAUGH_WORKERS) g.setAttribute('aFinish', new THREE.Uint8BufferAttribute(this.finish, 1, true));
    g.setIndex(this.ix); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 50; return g; // (skinned: the bounds of the bind pose don't hold, so never culled by them)
  }
}

// ── the body: the heroes' approved surface, retargeted (HQ, 2026-10-28, on the first Hal, "a box in a skirt": "Every cast body starts from
// the heroes' approved body sections (body A, from suitShape and its measured rows: Clyde's for broad builds, Vee's for slight ones),
// rescaled per person (height, shoulder width, mass ...), so the anatomy and the smoothness are already the user's") ──
// The template is a hero's skin bind (dress.js suitBind: its vertices, triangles and ring weights, its bind pose's joints). Each ring maps
// to the cast's bones by its part and how far along its limb it lies (the elbow and the knee blended); each vertex is read in its main
// bone's frame on the hero's bind and set in the person's, its length along the bone and its girth across it scaled by the person's build
// against the hero's. The hero's head is left out (a person has a plain head of their own), never the neck: the bind keeps the neck's triangles
// after its body's (so first person can leave them out), and a template of the body's alone drew every person headless on a gap, the head
// floating over the collar, worst hunched or looking down (HQ, 2026-11-09, the birth's dad).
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
  const M = {}, inv = {}, len = {}; for (const k of CAST_BONES) { M[k] = castBoneMatrix(J, k, flip, new THREE.Matrix4()); inv[k] = M[k].clone().invert(); const [a, c] = CAST_ENDS[k]; len[k] = J[a].distanceTo(J[c]); }
  return (CAST_TPL[who] = { who, b, B, J, par, W, main, inv, len, tris: B.idx.length / 3 });
}
// the person's girth against the hero's, per bone, along it (HQ, 2026-10-28: "Girth by anatomy, not uniformly. A heavy man is thick in the
// torso, the neck, the upper arms and the thighs. His forearms, wrists, hands, calves and ankles stay near normal ... so the hero's tapers
// survive the retarget"): o.girth { bone: [at its root, at its end] } relative, times the person's scale against the hero's
const CAST_GIRTH = { torso: [1, 1], head: [1, 1], ua: [1, 1], fa: [1, 1], th: [1, 1], sh: [1, 1] };
function castGirth(T, X, girth = CAST_GIRTH) { const k = X.s / 1, G = {}; for (const bn of CAST_BONES) { const grp = bn === 'torso' || bn === 'head' ? bn : bn.slice(0, 2), g = girth[grp] || [1, 1], gz = g.length > 2 ? [g[2], g[3]] : g, j = (X.gj && X.gj[grp]) || 1; G[bn] = (t) => [k * j * lerp(g[0], g[1], clamp01(t)), k * j * lerp(gz[0], gz[1], clamp01(t))]; } return G; } // (X.gj: a person's own girth against their kind's, CS-191's variety) // (an entry [across at its root, at its end] or [... , deep at its root, at its end]: a belly, a flat chest)
// a template vertex (at p, the hero's bind) into the person's bind
const _rv = new THREE.Vector3();
function castPlace(T, X, G, k, p, out) { const L = X.L[k] / T.len[k]; _rv.copy(p).applyMatrix4(T.inv[k]); const g = G[k](_rv.y / T.len[k]); _rv.set(_rv.x * g[0], _rv.y * L, _rv.z * g[1]); return out.copy(_rv).applyMatrix4(X.B[k]); }
// the body and a shell over it into the shape: o.col(part, v) → colour; o.shell: { off, keep(v) → bool, open(v) → bool, col } (a garment
// lofted the same distance outside the body all over, the way the heroes' clothes are)
// (as steps, a yield every 1,024 triangles or points: the seamless lane, 2026-11-08, CastAhead)
function castFromTemplate(S, X, T, o) { castRun(castFromTemplateSteps(S, X, T, o)); }
function* castFromTemplateSteps(S, X, T, o) {
  { const gT = (o.girth && o.girth.torso) || [1, 1]; X.tw = T.b.r.torsoW * X.s * gT[0]; X.td = T.b.r.torsoD * X.s * (gT.length > 2 ? gT[2] : gT[0]); } // (the body's own width and depth at the hips: the garments' measure)
  const B = T.B, G = castGirth(T, X, o.girth), n = B.n, P0 = B.p0, N0 = B.n0, par = T.par, ids = new Array(n), C = new THREE.Color(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const wOf = (v) => T.W[v].map(([bn, w]) => [X.i[bn], w]);
  const hid = (v) => !!o.hide && o.hide(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3]), id = (v) => { if (ids[v] === undefined) { p.set(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); castPlace(T, X, G, T.main[v], p, q); C.set(o.col(par[v * 4], par[v * 4 + 1], v)); ids[v] = S.vert(q.x, q.y, q.z, null, wOf(v), C, 0); (S.body || (S.body = new Set())).add(ids[v]); } return ids[v]; };
  for (let t = 0; t < T.tris; t++) { if ((t & 1023) === 1023) yield; const a = B.idx[t * 3], c = B.idx[t * 3 + 1], d = B.idx[t * 3 + 2]; if (hid(a) && hid(c) && hid(d)) continue; S.ix.push(id(a), id(c), id(d)); }
  if (!X.anat) { X.anat = []; for (let v = 0; v < n; v++) { if ((v & 1023) === 1023) yield; p.set(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); castPlace(T, X, G, T.main[v], p, q); X.anat.push([T.main[v], q.x, q.y, q.z]); } } // (the body where it lies, drawn or under a garment: the gate's anatomy) // (the body under a garment, hidden all round, isn't drawn: the budget)
  for (const sh of [].concat(o.shell || [], o.shells || [])) {
  const sid = new Array(n).fill(-1); C.set(sh.col);
  for (let v = 0; v < n; v++) { if ((v & 1023) === 1023) yield; if (!sh.keep(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3])) continue; const off = typeof sh.off === 'function' ? sh.off(par[v * 4], par[v * 4 + 1]) : sh.off; p.set(P0[v * 3] + N0[v * 3] * off, P0[v * 3 + 1] + N0[v * 3 + 1] * off, P0[v * 3 + 2] + N0[v * 3 + 2] * off); castPlace(T, X, G, T.main[v], p, q); sid[v] = S.vert(q.x, q.y, q.z, null, wOf(v), C, 0); }
  const gap = (v) => !!sh.open && sh.open(par[v * 4], par[v * 4 + 1], par[v * 4 + 2], par[v * 4 + 3]);
  for (let t = 0; t < T.tris; t++) { if ((t & 1023) === 1023) yield; const a = B.idx[t * 3], c = B.idx[t * 3 + 1], d = B.idx[t * 3 + 2]; if (sid[a] < 0 || sid[c] < 0 || sid[d] < 0 || gap(a) || gap(c) || gap(d)) continue; S.ix.push(sid[a], sid[c], sid[d]); } } // (each garment its own shell: a jacket, trousers, a robe)
}
// the head: the approved sheet heads' envelope (dress.js headField, marched as sheetHead marches it, on a coarser grid), its sections the
// person's (Hal: Clyde's, the jaw broader), sized to the heroes' ratio (7.5 heads tall, HQ: "the heroes' head family ... with plainer
// features, a jaw and a brow line at his build"); no eyes cut: the rig's glint is the eye (blue on the taken)
function castHeight(X) { return X.Jb.head.y * 15 / 14.1; } // (the head's middle at its height less half a head: 7.5 heads tall)
// (as steps, a yield every 64 of its 713 points: about 1 ms each on the PC, a look made ahead a slice a frame, CastAhead; the seamless
// lane, 2026-11-08: the head was 7 of a look's 13-17 ms)
function* castSheetHeadSteps(S, X, H, col) {
  if (X.hv) H = castHeadVar(H, X.hv); // (a person's own head, CS-191's variety; the named people keep theirs)
  const L = castHeight(X) / 15 * (X.headK || 1), HL = X.L.head, g = S.lod ? new THREE.SphereGeometry(1, 26, 20) : new THREE.SphereGeometry(1, 30, 22), P = g.attributes.position, C = new THREE.Color(col), d = new THREE.Vector3(), Q = [0, 0, 0], base = S.p.length / 3;
  // (a look over the vertex cap, built again: the same envelope on a coarser march, 567 points for 713; the neck's 60 or so put nine looks
  // in 400 over, 2026-11-09)
  for (let i = 0; i < P.count; i++) { d.set(P.getX(i), P.getY(i), P.getZ(i)).normalize(); headPoint(H, d.x, d.y, d.z, Q); _cX.set(-Q[0] * L, HL + Q[1] * L, Q[2] * L).applyMatrix4(X.B.head); S.vert(_cX.x, _cX.y, _cX.z, null, [[X.i.head, 1]], C, 0, col === CAST_INK.skin ? HEAD_SHEEN : 0); if ((i & 63) === 63) yield; }
  const ix = g.index.array; for (let t = 0; t < ix.length; t++) S.ix.push(base + ix[t]); X.headL = L; X.H = H; g.dispose(); return L;
}
// steps run straight through: the same numbers as one go
const castRun = (it) => { let r; while (!(r = it.next()).done); return r.value; };
function castSheetHead(S, X, H, col) { return castRun(castSheetHeadSteps(S, X, H, col)); }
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
  const s = X.s, tw = X.tw * 1.05, td = X.td * 1.1, TL = X.L.torso, n = TOMBAUGH_WORKERS && S.lod ? 24 : 40, base = S.p.length / 3, C = new THREE.Color(col), sgn = X.w.right ? side : -side;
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
// second column of its grid. Each shoe rides its own planted ankle and toe-off, even when the shin leans.
function castFeet(S, X, col) {
  const T = castTemplate('clyde'), k = 1.12 * castHeight(X) / (T.J.head.y * 15 / 14.1), C = new THREE.Color(col), R0 = 21, Z0 = 46;
  for (const sd of ['R', 'L']) { const g = sockFootGeometry(sd === 'R' ? 1 : -1, k), P = g.attributes.position, bn = (TOMBAUGH_WORKERS ? 'ft' : 'sh') + sd, rows = [], base = S.p.length / 3;
    for (let zi = 0; zi < Z0; zi += zi + 3 >= Z0 && zi !== Z0 - 1 ? Z0 - 1 - zi : 3) rows.push(zi);
    const cols = []; for (let j = 0; j < R0 - 1; j += 2) cols.push(j);
    for (const zi of rows) for (const j of cols) { const q = zi * R0 + j; S.vert(P.getX(q), TOMBAUGH_WORKERS ? P.getY(q) : X.L[bn] - P.getY(q), P.getZ(q), X.B[bn], [[X.i[bn], 1]], C, 0); }
    const nc = cols.length; for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < nc; c++) { const a = base + r * nc + c, b = base + r * nc + (c + 1) % nc; S.ix.push(a, b, a + nc, b, b + nc, a + nc); }
    g.dispose(); }
}

// near-black cloth, the ink's law; accents small (HQ: "a visor, a band, a hazard stripe")
const CAST_INK = { skin: '#17151a', shirt: '#16151b', jacket: '#1d2027', trousers: '#141318', boots: '#0d0c11', band: '#d8a640' };

// Tombaugh workwear. The two trades can be read from the back as well: the cutter's crossed webbing and split
// leather apron, the reactor crew's high quilted yoke and one load-bearing sleeve. All pieces skin with the clothes.
function castWorkwear(S, X, trade) {
  if (trade !== 'dock' && trade !== 'reactor') return;
  const s = X.s, t = X.L.torso, w = X.tw, d = X.td, torso = () => [[X.i.torso, 1]];
  for (const foot of ['ftR', 'ftL']) {
    const sole = [[0.004, 0.061, 0.145, 0.071], [0.017, 0.07, 0.151, 0.072], [0.034, 0.07, 0.15, 0.072],
      [0.043, 0.066, 0.144, 0.07], [0.065, 0.063, 0.132, 0.064], [0.093, 0.058, 0.095, 0.032], [0.15, 0.053, 0.06, 0.003]];
    S.loft(X.B[foot], sole.map(([y, x, z, centre], i) => [y * s, x * s, z * s, { dz: centre * s, col: i === 2 ? '#5c5146' : i < 2 ? '#202127' : '#302e2d' }]),
      { n: 14, pow: 3.3, col: '#302e2d', finish: 0.055, weight: () => [[X.i[foot], 1]] });
  }
  if (trade === 'dock') {
    // Each panel follows the thigh underneath it, including where the bent knee sits in the bind.
    const inv = X.B.torso.clone().invert(), levels = [[0.70 * t, 0.62, 0.88], [0.48 * t, 0.71, 1.04], [0.14 * t, 0.92, 1.22],
      [0, 1, 1.36], [-0.20 * s, 1.08, 1.34], [-0.40 * s, 1.12, 1.29]];
    for (const side of [-1, 1]) {
      const sd = (side > 0) === X.w.right ? 'R' : 'L', thigh = X.i['th' + sd], base = S.p.length / 3, panels = 9;
      const hip = X.Jb['hp' + sd].clone().applyMatrix4(inv), knee = X.Jb['kn' + sd].clone().applyMatrix4(inv);
      for (let row = 0; row < levels.length; row++) {
        const [y, width, arc] = levels[row], hem = row === levels.length - 1, col = new THREE.Color();
        const leg = clamp01((hip.y - y) / Math.max(0.01, hip.y - knee.y)), dz = (knee.z - hip.z) * leg, dx = (knee.x - hip.x) * leg;
        for (let i = 0; i <= panels; i++) {
          const u = i / panels, a = 0.025 + arc * u, fold = Math.sin(u * Math.PI * 3) * 0.012 * s;
          const x = side * (Math.sin(a) * (w + 0.07 * s) * width + (hem ? 0.014 * s : 0)) + dx;
          col.set(hem || i === 0 ? '#655345' : row === 2 ? '#44382f' : '#514238');
          S.vert(x, y + (hem ? (0.08 * u + 0.048 * (side > 0 ? 1 : 0)) * s : 0), dz + Math.cos(a) * (d + (0.10 + 0.065 * leg) * s) + fold,
            X.B.torso, [[X.i.torso, 1 - leg], [thigh, leg]], col, 0, 0.05);
        }
      }
      for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < panels; i++) { const a = base + j * (panels + 1) + i, b = a + panels + 1;
        if (side > 0) S.ix.push(a, b, a + 1, a + 1, b, b + 1); else S.ix.push(a, a + 1, b, a + 1, b + 1, b); }
      // Sewn to the bib in front, over the shoulder and across the back to the opposite hip. A loop round the
      // chest left the webbing hanging past the elbows when the worker brought both hands to the apron.
      const strap = S.p.length / 3, leather = new THREE.Color('#655447'), clasp = new THREE.Color('#968774');
      const path = [[0.62, 0.42, 0.88], [0.66, 0.43, 0.9], [0.685, 0.44, 0.9], [0.82, 0.66, 0.83],
        [0.98, 0.81, 0.62], [1.025, 0.83, 0.19], [1.005, 0.81, -0.32], [0.9, 0.72, -0.75],
        [0.67, 0.42, -0.98], [0.45, 0, -1.03], [0.25, -0.42, -0.94], [0.08, -0.79, -0.7]];
      for (const [j, [height, across, depth]] of path.entries()) {
        for (const edge of [-1, 1]) S.vert(side * across * w + edge * 0.016 * s, height * t, depth * (d + (depth < 0 ? 0.075 : 0.106) * s),
          X.B.torso, torso(), j === 1 || j === 2 ? clasp : leather, 0, j === 1 || j === 2 ? 0.12 : 0.025);
        if (j) { const a = strap + (j - 1) * 2; S.ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
    }
    S.loft(X.B.torso, [[0.045 * t, w + 0.046 * s, d + 0.065 * s], [0.115 * t, w + 0.046 * s, d + 0.065 * s]],
      { col: '#493e37', finish: 0.03, n: 18, pow: 2.6, cap: [false, false], weight: torso });
    return;
  }
  const collar = X.b.r.neck * s;
  S.loft(X.B.torso, [[t * 0.51, w * 1.12, d + 0.055 * s], [t * 0.68, w * 1.19, d + 0.075 * s],
    [t * 0.88, w * 1.24, d + 0.07 * s, { col: '#424950' }], [t * 1.01, w, d + 0.035 * s],
    [t * 1.11, collar * 1.9, collar * 1.8]], { n: 18, pow: 3, col: '#30363c', open: [-0.3, 0.3], cap: [false, false], weight: torso });
  const bone = 'faL', l = X.L[bone], r = X.r.fa * s, wrist = () => [[X.i[bone], 1]];
  S.loft(X.B[bone], [[0.10 * l, r * 1.25, r * 1.23], [0.22 * l, r * 1.75, r * 1.55, { col: '#53606a' }],
    [0.36 * l, r * 1.72, r * 1.48], [0.71 * l, r * 1.5, r * 1.4], [0.82 * l, r * 1.4, r * 1.32, { col: '#59626a' }],
    [0.98 * l, r * 1.18, r * 1.13]], { n: 12, pow: 3.4, col: '#30353a', finish: 0.08, weight: wrist });
  for (const side of [-1, 1]) {
    const dx = side * r * 1.42;
    S.loft(X.B[bone], [[l * 0.28, r * 0.22, r * 0.35, { dx }], [l * 0.33, r * 0.32, r * 0.4, { dx }],
      [l * 0.66, r * 0.22, r * 0.32, { dx: dx * 0.9 }], [l * 0.78, r * 0.18, r * 0.28, { dx: dx * 0.82 }]],
      { n: 8, pow: 3, col: '#71716b', finish: 0.15, weight: wrist });
  }
}
// a band round a limb (an accent's colour, lit a little)
function castBand(S, X, bone, at, w, col = CAST_INK.band, em = 0.35, out = 0, n = 20) { const k = X.L[bone], rr = X.r[bone.slice(0, 2)] * X.s * 1.12 + out; S.loft(X.B[bone], [[k * at - w / 2, rr, rr], [k * at + w / 2, rr, rr]], { col, em, n, pow: 2, cap: [false, false], weight: () => [[X.i[bone], 1]] }); }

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
  // wide trousers: wide from the hip and straight down to the floor (a flare from the knee read as a 70s bell-bottom, 2026-11-23)
  wide: (col) => ({ ...CAST_WEAR.trousers(col, 0.03), off: (part, v) => part === 4 || part === 5 ? 0.03 + 0.055 * sstep(0.04, 0.42, v) + 0.02 * sstep(0.6, 0.95, v) : 0.03 }),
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
// ── the variety (the user, 2026-11-04, playing the campaign: "The characters around also look extremely generic"; CS-191's card: "told
// apart at a glance"): a person is a seeded profile (an age, a build, a trade that picks the clothes' silhouette, hair and headwear, an
// implant's one small light, a persona: how they stand, idle and walk), in their district's tint of the ink. The silhouette carries it (the
// ink's law: near-black shapes, a rim, colour only in small lights), so the shapes differ: heights from 1.55 to 1.95, a stoop or a straight
// back, a hood, a bob, a hard hat, a long coat or a puffer, hands in pockets or arms crossed. Visual only: its own dice, never the game's ──
function castRng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the families (h: height, g: width, d: the trunk's depth, the belly; limb: the limbs' girth); a real human range, never caricature
const CAST_FAM = { avg: { h: 1, g: 1, d: 1, limb: 1 }, tall: { h: 1.045, g: 0.9, d: 0.9, limb: 0.9 }, heavy: { h: 0.99, g: 1.14, d: 1.3, limb: 1.12 }, small: { h: 0.93, g: 0.92, d: 0.94, limb: 0.92 },
  stout: { h: 0.94, g: 1.12, d: 1.12, limb: 1.12 }, old: { h: 0.97, g: 0.95, d: 1, limb: 0.94 } };
const castPickW = (r, l) => { let s = 0; for (const q of l) s += q[1]; let u = r() * s; for (const q of l) { if ((u -= q[1]) < 0) return q[0]; } return l[l.length - 1][0]; };
// how many looks a crowd draws from (each a far-tier shape: one bake, one instanced draw): Chapter 5's and 7's crowds; prime, so a stride
// through it meets every one
const CAST_LOOKS = 41;
// the crowd's palette: the 41 most distinct of the first 200 townsfolk as Chapter 5 shows them (taken, from the play camera at 10 m), each
// added the one whose silhouette was farthest from those kept (dev/scenarios/cast-silhouette.js --arg pick=200, 2026-11-05: the worst
// pair's IoU 0.928 with seeds 1-41, 0.839 with these; near twins over 0.9 from 10 to 0). Chapters 5 and 7 draw their people from it
const CAST_CROWD = [1, 3, 12, 16, 19, 20, 21, 25, 29, 44, 45, 58, 59, 74, 75, 77, 84, 91, 96, 101, 103, 108, 112, 113, 118, 122, 123, 133, 135, 145, 146, 157, 158, 164, 165, 166, 169, 177, 180, 191, 199];
// the districts (HQ, 2026-11-04): the ink pulled a little toward each place's own dark (tint), and the small lights its people wear (acc),
// never blue or cyan (HQ, the same day: the taken's blue eyes are the canon's tell, PROJECT0 §7; a crowd's blue must be theirs alone)
const CAST_DISTRICT = {
  home: { tint: '#2c2016', acc: ['#ffb060', '#ff8a3a', '#d8a640', '#ffd9a0'] }, // (Pod Row: warm umber, the garage's amber)
  chapel: { tint: '#24221f', acc: ['#ffd9a0', '#d8a640', '#ff8a3a'] }, // (ash)
  approach: { tint: '#2a1c28', acc: ['#ff5aa8', '#ffb060', '#ffd06a', '#c8a0ff'] }, // (the Long Streets: plum, the signs)
  club: { tint: '#2c1830', acc: ['#ff5aa8', '#ff8a3a', '#c8a0ff', '#9dff7a'] },
  strip: { tint: '#2e1a26', acc: ['#ff5aa8', '#ffcf86', '#c8a0ff'] },
  yard: { tint: '#2c1f14', acc: ['#ff8a3a', '#d8a640', '#9dff7a'] }, // (rust)
  works: { tint: '#2a1e12', acc: ['#ff8a3a', '#ffd06a', '#d8a640'] },
  ring: { tint: '#18261f', acc: ['#9dff7a', '#ffb060', '#d8a640'] }, // (the Lower Ring: green-grey)
  port: { tint: '#16212c', acc: ['#ff8a3a', '#ffd06a', '#f4ece0'] }, // (the spaceport: cold steel, hazard amber)
  line: { tint: '#1c2128', acc: ['#ff4a3a', '#f4ece0', '#ffb060'] },
  roof: { tint: '#1a1c26', acc: ['#ff8a3a', '#ffb060'] },
  none: { tint: '#1e1e24', acc: ['#ff8a3a', '#ffb060', '#ff5aa8', '#d8a640', '#9dff7a'] },
};
// the place a look is built for: the campaign's, or the next place's while it is built ahead (Cast.warm, the seamless lane, 2026-11-05)
let _castPlace = null; const castPlaceNow = () => _castPlace !== null ? _castPlace : (typeof Game !== 'undefined' && Game.mode === 'campaign' && typeof Campaign !== 'undefined' ? Campaign.place || '' : '');
function castDistrict(id) { const p = id || castPlaceNow() || null; return CAST_DISTRICT[p] || CAST_DISTRICT.none; }
const _tc = new THREE.Color(), _td = new THREE.Color();
function castTint(col, D, k = 0.4) { return '#' + _tc.set(col).lerp(_td.set(D.tint), k).getHexString(); }
// a person's own head: the sheet heads' sections reshaped (the jaw, the cheeks, the crown, the chin), the heroes' own never touched
function castHeadVar(H, r) { const jaw = 0.9 + r() * 0.2, chk = 0.95 + r() * 0.1, cr = 0.96 + r() * 0.08, chin = 0.95 + r() * 0.1;
  return { c0: H.c0, c1: H.c1, sections: H.sections.map(([y, w, f, b]) => [y, w * (y < -0.3 ? jaw : y < 0.1 ? chk : cr), f * (y < -0.5 ? chin : 1), b * (y > 0.1 ? cr : 1)]) }; }
// a shell over the head (hair, a beard): the head's own surface (dress.js headPoint, marched as castSheetHead marches it) pushed out along
// its ray where keep(d) holds, off(d) head units out, drop(d) how far it falls (a long cut down the back)
function castHeadShell(S, X, keep, off, col, o) { castRun(castHeadShellSteps(S, X, keep, off, col, o)); }
function* castHeadShellSteps(S, X, keep, off, col, { drop = null, seg = [20, 14] } = {}) {
  const H = X.H, L = X.headL, HL = X.L.head, g = new THREE.SphereGeometry(1, seg[0], seg[1]), P = g.attributes.position, C = new THREE.Color(col), d = new THREE.Vector3(), Q = [0, 0, 0], id = new Int32Array(P.count).fill(-1), w = [[X.i.head, 1]];
  for (let i = 0; i < P.count; i++) { if ((i & 63) === 63) yield; d.set(P.getX(i), P.getY(i), P.getZ(i)).normalize(); if (!keep(d)) continue; headPoint(H, d.x, d.y, d.z, Q); const o = off(d), dy = drop ? drop(d) : 0;
    _cX.set(-(Q[0] + d.x * o) * L, HL + (Q[1] + d.y * o - dy) * L, (Q[2] + d.z * o) * L).applyMatrix4(X.B.head); id[i] = S.vert(_cX.x, _cX.y, _cX.z, null, w, C, 0); }
  const ix = g.index.array; for (let t = 0; t < ix.length; t += 3) { const a = id[ix[t]], b = id[ix[t + 1]], c = id[ix[t + 2]]; if (a < 0 || b < 0 || c < 0) continue; S.ix.push(a, b, c); }
  g.dispose();
}
// the hairline: how low the hair comes at the front, the sides and the back (d.y on the head's ray)
const castLine = (d, front, side, back) => d.z >= 0 ? lerp(side, front, d.z) : lerp(side, back, -d.z);
const castFace = (d) => d.z > 0.45 && d.y < 0.38 && Math.abs(d.x) < 0.75; // (the face, never covered)
const CAST_HAIR = {
  buzz: { keep: (d) => d.y > castLine(d, 0.42, 0.1, -0.35), off: () => 0.06 },
  crop: { keep: (d) => d.y > castLine(d, 0.38, 0.0, -0.42), off: (d) => 0.15 + 0.3 * Math.max(d.y, 0) + 0.12 * Math.max(d.z, 0) * Math.max(d.y, 0) },
  swept: { keep: (d) => d.y > castLine(d, 0.34, 0.0, -0.42), off: (d) => 0.15 + 0.38 * Math.max(d.y, 0) * (0.55 + 0.45 * d.x) + 0.16 * Math.max(d.z, 0) * Math.max(d.y, 0) },
  thin: { keep: (d) => d.y > castLine(d, 0.9, 0.0, -0.4) && d.y < 0.55, off: () => 0.08 }, // (an old man's: the sides and the back, the crown bare)
  bob: { keep: (d) => d.y > castLine(d, 0.3, -0.62, -0.68) && !castFace(d), off: (d) => 0.26 + 0.16 * Math.max(d.y, 0) + 0.2 * Math.max(-d.y, 0) * (1 - 0.5 * Math.max(d.z, 0)) }, // (full at the jaw, the cut's line)
  long: { keep: (d) => d.y > castLine(d, 0.34, -0.4, -0.5) && !castFace(d), off: (d) => 0.22 + 0.14 * Math.max(d.y, 0) + 0.08 * Math.max(-d.y, 0), drop: (d) => d.z < 0.35 && d.y < 0.25 ? (0.25 - d.y) * (1.6 + 1.2 * Math.max(-d.z, 0)) : 0 }, // (past the shoulders at the back)
  volume: { keep: (d) => d.y > castLine(d, 0.3, -0.25, -0.55) && !castFace(d), off: (d) => 0.46 + 0.22 * Math.max(d.y, 0) },
  undercut: { keep: (d) => d.y > castLine(d, 0.4, 0.15, -0.3), off: (d) => Math.abs(d.x) < 0.36 && d.y > 0.1 ? 0.12 + 0.42 * d.y : 0.04 },
  quiff: { keep: (d) => d.y > castLine(d, 0.36, 0.05, -0.4), off: (d) => 0.11 + 0.75 * Math.max(d.z, 0) * Math.max(d.y - 0.2, 0) + 0.18 * Math.max(d.y, 0) }, // (swept up off the brow)
  tied: { keep: (d) => d.y > castLine(d, 0.38, -0.05, -0.45), off: (d) => 0.1 + 0.06 * Math.max(d.y, 0) }, // (scraped back: a bun or a tail rides on it, castHairTie)
  afro: { keep: (d) => d.y > castLine(d, 0.26, -0.3, -0.6) && !castFace(d), off: (d) => 0.72 + 0.3 * Math.max(d.y, 0) + 0.1 * Math.max(-d.z, 0) }, // (the biggest head outline there is)
  mohawk: { keep: (d) => d.y > castLine(d, 0.5, 0.2, -0.3) && Math.abs(d.x) < 0.2, off: (d) => 0.08 + 0.55 * Math.max(d.y, 0) }, // (a crest, the sides shaved)
};
// a bun or a tail at the back of the head (on 'tied')
function castHairTie(S, X, col, tail) { const L = X.headL, HL = X.L.head, w = () => [[X.i.head, 1]];
  if (!tail) { S.loft(X.B.head, [[HL + 0.2 * L, 0.28 * L, 0.28 * L, { dz: -1.04 * L }], [HL + 0.46 * L, 0.6 * L, 0.56 * L, { dz: -1.3 * L }], [HL + 0.84 * L, 0.56 * L, 0.52 * L, { dz: -1.3 * L }], [HL + 1.1 * L, 0.16 * L, 0.16 * L, { dz: -1.12 * L }]], { col, n: 14, pow: 2, weight: w }); return; }
  S.loft(X.B.head, [[HL + 0.36 * L, 0.2 * L, 0.2 * L, { dz: -1.06 * L }], [HL + 0.14 * L, 0.32 * L, 0.28 * L, { dz: -1.26 * L }], [HL - 0.5 * L, 0.3 * L, 0.24 * L, { dz: -1.4 * L }], [HL - 1.3 * L, 0.22 * L, 0.17 * L, { dz: -1.42 * L }], [HL - 1.95 * L, 0.05 * L, 0.05 * L, { dz: -1.34 * L }]], { col, n: 12, pow: 2, weight: w }); }
// hair reads as hair, not a bigger skull, by its broken edge: each style's thickness tousled by a seeded lumpiness (tz: how much)
function castHair(S, X, style, col, tz) { castRun(castHairSteps(S, X, style, col, tz)); }
function* castHairSteps(S, X, style, col, tz = 0.4) { const H = CAST_HAIR[style]; if (!H) return; const a = (X.hv ? X.hv() : 0.5) * 9, n = (d) => Math.sin(d.x * 11 + a) * Math.sin(d.y * 9 - a * 0.7) * Math.sin(d.z * 10 + a * 1.3);
  // (the edge thinned: a shell as thick at its hairline as on the crown read as a helmet, 2026-11-23; how far in from the edge, by the
  // keep a step and two steps down the head)
  const _d = new THREE.Vector3(), below = (d, k) => H.keep(_d.set(d.x, d.y - k, d.z).normalize()), edge = (d) => below(d, 0.16) ? 1 : below(d, 0.07) ? 0.62 : 0.3;
  yield* castHeadShellSteps(S, X, H.keep, (d) => (H.off(d) * (1 + tz * n(d)) + 0.03 * Math.max(0, n(d))) * edge(d), col, { drop: H.drop }); }
// a beard: stubble close on the jaw, or full, falling a little
function castBeard(S, X, full, col) { castHeadShell(S, X, (d) => d.y < -0.12 && d.z > -0.15 && d.y > -0.99 && !(d.z > 0.6 && d.y > -0.32 && Math.abs(d.x) < 0.35), (d) => full ? 0.08 + 0.18 * Math.max(-d.y - 0.45, 0) : 0.025, col, { drop: full ? (d) => 0.12 * Math.max(-d.y - 0.6, 0) * Math.max(d.z, 0) : null }); }
// headwear: a beanie, headphones, a hard hat, a visor pushed up, a headband
function castBeanie(S, X, col, cuff) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 0.22 * L, 1.1 * L, 1.16 * L, { dz: -0.04 * L }], [HL + 0.36 * L, 1.1 * L, 1.16 * L, { dz: -0.04 * L, col: cuff || col }], [HL + 0.7 * L, 1.05 * L, 1.1 * L, { dz: -0.06 * L }], [HL + 1.05 * L, 0.78 * L, 0.84 * L, { dz: -0.12 * L }], [HL + 1.28 * L, 0.3 * L, 0.32 * L, { dz: -0.18 * L }]], { col, n: 22, pow: 2, weight: () => [[X.i.head, 1]] }); }
// (its brim wide at the sides and the back, short at the front: a front brim out past the face hid a taken's glint from the play camera at
// 10 and 25 m, dev/scenarios/cast-silhouette.js; the thinking room, 2026-11-05)
function castHardHat(S, X, col) {
  if (!TOMBAUGH_WORKERS) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 0.12 * L, 1.78 * L, 1.52 * L, { dz: -0.36 * L }], [HL + 0.17 * L, 1.78 * L, 1.52 * L, { dz: -0.36 * L }], [HL + 0.22 * L, 1.18 * L, 1.26 * L], [HL + 0.8 * L, 1.14 * L, 1.2 * L], [HL + 1.2 * L, 0.66 * L, 0.7 * L], [HL + 1.34 * L, 0.1 * L, 0.1 * L]], { col, n: 24, pow: 2, weight: () => [[X.i.head, 1]] }); return; }
  const l = X.headL, h = X.L.head, head = () => [[X.i.head, 1]];
  S.loft(X.B.head, [[h + 0.35 * l, 1.09 * l, 1.23 * l], [h + 0.4 * l, 1.2 * l, 1.5 * l, { dz: 0.22 * l }],
    [h + 0.47 * l, 1.18 * l, 1.47 * l, { dz: 0.22 * l, col: '#555658' }], [h + 0.54 * l, 1.1 * l, 1.18 * l],
    [h + 0.93 * l, 1.05 * l, 1.12 * l], [h + 1.18 * l, 0.76 * l, 0.84 * l], [h + 1.28 * l, 0.42 * l, 0.62 * l]], { col, n: 20, pow: 2.6, weight: head });
  S.loft(X.B.head, [[h + 1.08 * l, 0.19 * l, 0.92 * l], [h + 1.34 * l, 0.15 * l, 0.63 * l]], { col: '#424447', n: 10, pow: 3.5, weight: head });
}
function castPhones(S, X, col, acc) { const L = X.headL, HL = X.L.head; for (const sd of [-1, 1]) S.loft(X.B.head, [[HL - 0.36 * L, 0.16 * L, 0.26 * L, { dx: sd * 1.02 * L, dz: -0.05 * L }], [HL - 0.2 * L, 0.2 * L, 0.34 * L, { dx: sd * 1.06 * L, dz: -0.05 * L }], [HL + 0.12 * L, 0.2 * L, 0.34 * L, { dx: sd * 1.06 * L, dz: -0.05 * L, col: '#24242a' }], [HL + 0.26 * L, 0.14 * L, 0.24 * L, { dx: sd * 1.02 * L, dz: -0.05 * L }]], { col, n: 12, pow: 2.4, weight: () => [[X.i.head, 1]] });
  S.loft(X.B.head, [[HL + 0.95 * L, 1.1 * L, 0.12 * L, { dz: -0.08 * L }], [HL + 1.02 * L, 0.98 * L, 0.12 * L, { dz: -0.08 * L }], [HL + 1.12 * L, 0.5 * L, 0.12 * L, { dz: -0.08 * L }]], { col, n: 16, pow: 2, weight: () => [[X.i.head, 1]] }); } // (the band over the crown)
// (the visor pushed up on the brow and dark: nothing lit on a townsperson's face, nothing over the eyes; HQ, 2026-11-04)
function castVisor(S, X, acc) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 0.5 * L, 1.1 * L, 1.18 * L, { dz: 0.02 * L }], [HL + 0.66 * L, 1.08 * L, 1.16 * L, { dz: 0.0 * L }]], { col: '#1f1f25', n: 24, pow: 2, cap: [false, false], open: [2.0, 3.2], weight: () => [[X.i.head, 1]] }); }
// the silhouette's pieces (the thinking room, 2026-11-05: "the silhouette is the face"; Fan Ho's street photographs: working people told apart
// by their loads, posture and the light): a bun high on the crown, a beanie's pom, a brimmed hat, a crate carried before the chest, a long case
// slung on the back, a bag in the hand
function castTopknot(S, X, col) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 1.02 * L, 0.2 * L, 0.2 * L, { dz: -0.28 * L }], [HL + 1.16 * L, 0.42 * L, 0.4 * L, { dz: -0.32 * L }], [HL + 1.42 * L, 0.4 * L, 0.38 * L, { dz: -0.34 * L }], [HL + 1.58 * L, 0.1 * L, 0.1 * L, { dz: -0.34 * L }]], { col, n: 12, pow: 2, weight: () => [[X.i.head, 1]] }); }
function castPom(S, X, col) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 1.22 * L, 0.12 * L, 0.12 * L, { dz: -0.18 * L }], [HL + 1.34 * L, 0.34 * L, 0.34 * L, { dz: -0.2 * L }], [HL + 1.56 * L, 0.32 * L, 0.32 * L, { dz: -0.2 * L }], [HL + 1.68 * L, 0.06 * L, 0.06 * L, { dz: -0.2 * L }]], { col, n: 10, pow: 2, weight: () => [[X.i.head, 1]] }); }
// (a brimmed hat: wide at the sides and the back, the front brim short and turned up, so a taken's glint under it still shows from the play camera)
function castBrimHat(S, X, col) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 0.4 * L, 1.62 * L, 1.5 * L, { dz: -0.22 * L }], [HL + 0.47 * L, 1.62 * L, 1.5 * L, { dz: -0.22 * L }], [HL + 0.5 * L, 1.1 * L, 1.16 * L, { dz: -0.02 * L }], [HL + 1.0 * L, 1.04 * L, 1.1 * L, { dz: -0.04 * L }], [HL + 1.16 * L, 0.86 * L, 0.92 * L, { dz: -0.06 * L }], [HL + 1.22 * L, 0.2 * L, 0.2 * L, { dz: -0.06 * L }]], { col, n: 20, pow: 2, weight: () => [[X.i.head, 1]] }); }
function castCrate(S, X, col) { const s = X.s, TL = X.L.torso, dz = X.td + 0.2 * s, w = () => [[X.i.torso, 1]]; S.loft(X.B.torso, [[TL * 0.36, X.tw * 1.05, 0.17 * s, { dz }], [TL * 0.38, X.tw * 1.15, 0.19 * s, { dz }], [TL * 0.88, X.tw * 1.15, 0.19 * s, { dz }], [TL * 0.9, X.tw * 1.05, 0.17 * s, { dz }]], { col, n: 8, pow: 6, weight: w }); }
function castCase(S, X, col) { const s = X.s, TL = X.L.torso, dz = -X.td - 0.07 * s, sd = X.w.right ? 1 : -1; S.loft(X.B.torso, [[-TL * 0.32, 0.05 * s, 0.05 * s, { dx: -sd * X.tw * 0.75, dz }], [-TL * 0.28, 0.065 * s, 0.065 * s, { dx: -sd * X.tw * 0.7, dz }], [TL * 1.28, 0.065 * s, 0.065 * s, { dx: sd * X.tw * 0.75, dz }], [TL * 1.32, 0.05 * s, 0.05 * s, { dx: sd * X.tw * 0.78, dz }]], { col, n: 10, pow: 2, weight: () => [[X.i.torso, 1]] }); }
function castHandBag(S, X, side, col) { const s = X.s, bn = side > 0 ? 'faR' : 'faL', L = X.L[bn], w = () => [[X.i[bn], 1]]; S.loft(X.B[bn], [[L + 0.1 * s, 0.02 * s, 0.02 * s], [L + 0.14 * s, 0.045 * s, 0.1 * s], [L + 0.33 * s, 0.05 * s, 0.115 * s], [L + 0.36 * s, 0.035 * s, 0.085 * s]], { col, n: 10, pow: 4, weight: w }); }
// the umbrella (the thinking room, 2026-11-05): a prop in the right hand, not the body, so it can go: shown on the living where it rains,
// never on the taken (a canopy would hide the head and its blue from the play camera), and when a crowd turns, the umbrellas drop and roll
let CAST_UMB = null; const CAST_DROPS = [];
function castUmbrellaMesh() { if (!CAST_UMB) { const can = new THREE.ConeGeometry(0.52, 0.2, 8, 1, true), sh = new THREE.CylinderGeometry(0.009, 0.009, 0.98, 5), pts = []; can.translate(0, 0.86, 0); sh.translate(0, 0.42, 0);
    for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * 0.52, 0.76, Math.sin(a) * 0.52)); }
    CAST_UMB = { can, sh, edge: new THREE.BufferGeometry().setFromPoints(pts), m: new THREE.MeshBasicMaterial({ color: '#141318', fog: true, side: THREE.DoubleSide }), rim: new THREE.LineBasicMaterial({ color: '#d8d0c4', transparent: true, opacity: 0.5, fog: true }) }; }
  const g = new THREE.Group(), U = CAST_UMB; g.add(new THREE.Mesh(U.can, U.m), new THREE.Mesh(U.sh, U.m), new THREE.Line(U.edge, U.rim)); g.traverse((o) => { o.frustumCulled = false; }); return g; }
const castRaining = () => typeof World !== 'undefined' && !!World.rain && World.rain.visible;
const castTakenEye = (fig) => { const ey = fig && fig.eye && fig.eye.material.color; return !!ey && ey.b > 0.8 && ey.r < 0.5; };
function castUmbrella(fig, J, ent) {
  const taken = castTakenEye(fig), want = fig.umbWant = !taken && castRaining() && fig.group.visible, on = want && !!fig.umbHeld;
  if (!fig.umb) { if (!on) return; fig.umb = castUmbrellaMesh(); fig.group.add(fig.umb); }
  if (fig.umbOn && taken) castUmbrellaDrop(fig, ent); // (the crowd turns: the umbrellas fall)
  fig.umbOn = on; fig.umb.visible = on; if (!on) return;
  fig.umb.scale.setScalar(ent.scale || 1); fig.umb.position.copy(J.haR); fig.umb.rotation.set(0.1, ent.yaw || 0, 0.06, 'YXZ');
}
function castUmbrellaDrop(fig, ent) { const m = castUmbrellaMesh(); fig.umb.getWorldPosition(m.position); fig.umb.getWorldQuaternion(m.quaternion); m.scale.copy(fig.umb.scale); R.scene.add(m);
  const a = crand(0, TAU); CAST_DROPS.push({ m, v: new THREE.Vector3(Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.7), wx: crand(1.5, 3.5) * (crand() < 0.5 ? 1 : -1), wz: crand(-2, 2), gy: ent.y || 0, t: 0, place: typeof Campaign !== 'undefined' ? Campaign.place : '' }); }
// the dropped ones: they fall, bounce once, settle on their side and roll to a stop; gone after 25 s or a change of place
function castDropsTick() { if (!CAST_DROPS.length || typeof Time === 'undefined') return; const t = Time.real; if (castDropsTick.t === t) return; const dt = Math.min(0.05, Math.max(0, t - (castDropsTick.t ?? t))); castDropsTick.t = t;
  const place = typeof Campaign !== 'undefined' ? Campaign.place : '';
  for (let i = CAST_DROPS.length - 1; i >= 0; i--) { const d = CAST_DROPS[i], m = d.m; d.t += dt;
    if (d.t > 25 || d.place !== place || !m.parent) { if (m.parent) m.parent.remove(m); CAST_DROPS.splice(i, 1); continue; }
    if (!d.down) { d.v.y -= 9.8 * dt; m.position.addScaledVector(d.v, dt); m.rotation.x += d.wx * dt; m.rotation.z += d.wz * dt;
      if (m.position.y < d.gy + 0.08 * m.scale.x) { m.position.y = d.gy + 0.08 * m.scale.x; if (d.v.y < -1.2) { d.v.y *= -0.25; d.v.x *= 0.5; d.v.z *= 0.5; } else d.down = true; } }
    else { const k = Math.min(1, dt * 3); m.rotation.x += (Math.sign(m.rotation.x || 1) * 1.25 - m.rotation.x) * k; m.rotation.z *= 1 - k; d.v.multiplyScalar(1 - Math.min(1, dt * 1.6)); m.position.x += d.v.x * dt; m.position.z += d.v.z * dt; m.rotation.y += Math.hypot(d.v.x, d.v.z) * dt * 2; } } }
function castHeadband(S, X, col) { const L = X.headL, HL = X.L.head; S.loft(X.B.head, [[HL + 0.36 * L, 1.06 * L, 1.12 * L, { dz: -0.02 * L }], [HL + 0.5 * L, 1.04 * L, 1.1 * L, { dz: -0.02 * L }]], { col, n: 22, pow: 2, cap: [false, false], weight: () => [[X.i.head, 1]] }); }
// implant hardware (the canon's colony runs on cheap implants: Old Tobias's, the depot's): a small dark piece on the head, unlit, and its one
// light at the wrist (HQ, 2026-11-04: nothing lit on a townsperson's head; the eyes' glint is the taken's tell). A 'lens' is worn at the temple
function castImplant(S, X, what, acc, side) { const L = X.headL, HL = X.L.head, s = X.s, hw = () => [[X.i.head, 1]], sd = side;
  if (what === 'temple' || what === 'lens') S.loft(X.B.head, [[HL + 0.05 * L, 0.05 * L, 0.12 * L, { dx: sd * 0.98 * L, dz: 0.4 * L }], [HL + 0.3 * L, 0.06 * L, 0.14 * L, { dx: sd * 0.98 * L, dz: 0.4 * L, col: '#2a2b32' }], [HL + 0.42 * L, 0.04 * L, 0.1 * L, { dx: sd * 0.96 * L, dz: 0.4 * L }]], { col: '#1d1e24', n: 8, pow: 3, weight: hw });
  if (what === 'ear') S.loft(X.B.head, [[HL - 0.32 * L, 0.08 * L, 0.14 * L, { dx: sd * 1.0 * L, dz: -0.02 * L }], [HL - 0.08 * L, 0.12 * L, 0.2 * L, { dx: sd * 1.04 * L, dz: -0.02 * L, col: '#2a2b32' }], [HL + 0.14 * L, 0.07 * L, 0.12 * L, { dx: sd * 1.0 * L, dz: -0.02 * L }]], { col: '#1d1e24', n: 10, pow: 2.5, weight: hw });
  if (what === 'jaw') S.loft(X.B.head, [[HL - 0.82 * L, 0.05 * L, 0.3 * L, { dx: sd * 0.7 * L, dz: 0.2 * L }], [HL - 0.6 * L, 0.06 * L, 0.36 * L, { dx: sd * 0.84 * L, dz: 0.18 * L, col: '#2a2b32' }], [HL - 0.3 * L, 0.05 * L, 0.3 * L, { dx: sd * 0.92 * L, dz: 0.12 * L }]], { col: '#1f2026', n: 8, pow: 3, weight: hw });
  // (a nape's ports unlit are lost in the ink: only their light at the wrist)
  castBand(S, X, sd > 0 ? 'faR' : 'faL', 0.72, 0.05 * s, acc, 0.5, 0.012 * s, 12);
}
const CAST_IMPLANTS = ['temple', 'ear', 'lens', 'jaw', 'nape', 'cuff'];
// the persona's rests (HQ: how a person stands is who they are): hands in pockets, arms crossed, hands behind, a hip cocked, a phone
A.CAST_POCKETS = PD({ rR: 0.21, aR: 58, yR: -0.4, rL: 0.21, aL: -58, yL: -0.4, grip: 0, fRx: 0.11, fLx: -0.11 });
A.CAST_CROSS = PD({ rR: 0.17, aR: -12, yR: -0.27, rL: 0.17, aL: 14, yL: -0.24, grip: 0, fRx: 0.12, fLx: -0.12 });
A.CAST_BEHIND = PD({ rR: 0.17, aR: 158, yR: -0.48, rL: 0.17, aL: -158, yL: -0.48, grip: 0, fRx: 0.1, fLx: -0.1 });
A.CAST_HIP = PD({ rR: 0.28, aR: 100, yR: -0.33, rL: 0.26, aL: -80, yL: -0.55, grip: 0, roll: 3, fRx: 0.15, fLx: -0.09 });
A.CAST_UMBRELLA = PD({ rR: 0.26, aR: 22, yR: -0.3, rL: 0.24, aL: -70, yL: -0.52, grip: 0.9, fRx: 0.1, fLx: -0.1 }); // (the right hand up on the shaft before the chest)
A.CAST_SMOKE = PD({ rR: 0.16, aR: 8, yR: 0.02, rL: 0.21, aL: -58, yL: -0.4, grip: 0 }); // (the right hand at the mouth)
A.CAST_PHONE = PD({ rR: 0.27, aR: 14, yR: -0.26, rL: 0.25, aL: -50, yL: -0.36, grip: 0, hdP: 18, fRx: 0.1, fLx: -0.1 });
const CAST_ARMS = ['rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'grip'];
const CAST_WORK_IDLE = {
  dock: PD({ rR: 0.21, aR: -15, yR: -0.43, rL: 0.23, aL: -42, yL: -0.53, grip: 0, hdP: 17, cYaw: 10 }),
  reactor: PD({ rR: 0.24, aR: -28, yR: -0.24, rL: 0.31, aL: 8, yL: -0.19, grip: 0, hdP: 24, cYaw: -12 }),
};
// the persona applied on the person's own pose, every frame, after whatever drives it (a walk, a hold, a scene's own act): the rest's arms
// only where the arms just hang (a scene's gesture is the scene's), the posture added (a lean, the head's carry), a weight shift and a look
// round when still, the walk's own swing, bounce and limp; the taken (blue eyes) lose it together (the thinking room, 2026-11-05: Inside's
// crowds move as one; "the hack erases a person's life, not their shape"): their own bodies, one stance, their heads turning in sync
function castPersonaOn(out, e, Q) {
  if (e.fig) e.fig.umbHeld = false; // (an umbrella shows only while this frame's persona has the hand on it: a scene's own pose, a kerb, a gesture, puts it away)
  if (typeof MBClips !== 'undefined' && e.anim && e.anim.proc === MBClips.pose) return; // (a MotionBricks clip carries its own body)
  const v = Math.hypot(e.vx || 0, e.vz || 0), still = v < 0.12, t = (e.time || 0) + Q.ph, ey = e.fig && e.fig.eye && e.fig.eye.material.color, taken = !!ey && ey.b > 0.8 && ey.r < 0.5;
  const hang = out.yR < -0.4 && out.yL < -0.4 && Math.abs(Math.abs(out.aR) - 1.37) < 0.3 && Math.abs(Math.abs(out.aL) - 1.37) < 0.3;
  // standing, the hip lifted onto near-straight legs (the rest's hip left every townsperson's knees bent ~32°, a fighter's crouch in profile;
  // HQ's reset, 2026-11-06): with their legs' soft reach (legSoft) 3.8 cm of the build puts the knees at ~12°, the old's 2.5 cm at ~19°
  if (still && Math.abs(out.hy || 0) < 0.1) out.hy = (out.hy || 0) + (Q.lift || 0.038);
  if (taken) { if (still && !e.lookAt) out.hdY = (out.hdY || 0) + 0.34 * clamp(1.8 * Math.sin((typeof Time !== 'undefined' ? Time.game : 0) * 0.37), -1, 1); return; } // (the one clock: every taken head the same way at once, held, then turned)
  const umb = Q.umbrella && e.fig && e.fig.umbWant, rest = umb ? A.CAST_UMBRELLA : Q.rest;
  if (hang && rest && (still || Q.pockets || umb)) { for (const k of CAST_ARMS) out[k] = rest[k]; if (umb) e.fig.umbHeld = true; }
  else if (hang && !still) { out.aR = 1.38 + (out.aR - 1.38) * Q.swing; out.aL = -1.38 + (out.aL + 1.38) * Q.swing; }
  out.lean = (out.lean || 0) + Q.lean; out.hdP = (out.hdP || 0) + Q.hdP; out.roll = (out.roll || 0) + Q.roll * (still ? 1 : 0.4);
  if (!still) { const k = clamp01(v / 1.2); out.hy = (out.hy || 0) + Q.bounce * Math.abs(Math.sin(e.runPhase || 0)) * k; out.roll += Q.limp * Math.sin(e.runPhase || 0) * k; return; }
  out.hy = (out.hy || 0) - 0.006 * (1 + Math.sin(t * Q.fr * 0.5)); out.roll += 0.025 * Math.sin(t * Q.fr * 0.5) * Q.shift; // (the weight from foot to foot)
  if (Q.smoke && hang) { const u = (t * 0.11) % 1, k = u < 0.16 ? Math.sin(u / 0.16 * Math.PI) : 0; if (k > 0) for (const n of ['rR', 'aR', 'yR']) out[n] += (A.CAST_SMOKE[n] - out[n]) * k; } // (a drag, every nine seconds or so)
  if (!e.lookAt) out.hdY = (out.hdY || 0) + Q.look * (Math.sin(t * 0.31 * Q.fr) + 0.5 * Math.sin(t * 0.83 * Q.fr + 1.3)); // (looking round)
  if (hang && Q.work && !e.lookAt) { // hands come up, the gaze follows, a small tug, then the weight settles again
    const u = (t * 0.105) % 1, reach = sstep(0.15, 0.25, u) * (1 - sstep(0.42, 0.55, u)), look = sstep(0.11, 0.21, u) * (1 - sstep(0.44, 0.59, u));
    for (const n of CAST_ARMS) out[n] += (Q.work[n] - out[n]) * reach;
    out.yR -= 0.055 * Math.sin(Math.PI * sstep(0.28, 0.39, u)) * reach;
    out.hdP += Q.work.hdP * look; out.cYaw += Q.work.cYaw * reach;
  }
}
// hooked once on a person's animator: its pose done, the persona on it
function castPersona(fig, ent) {
  const an = ent && ent.anim; if (!an || an.castPersona || !fig.persona || typeof an.update !== 'function') return; an.castPersona = fig.persona;
  const u0 = an.update; an.update = function () { const r = u0.apply(this, arguments); if (this.castPersona && this.pose) castPersonaOn(this.pose, ent, this.castPersona); return r; };
}
// a persona from a person's age and dice
function castPersonaOf(r, age, trade, x = {}) {
  const rests = age === 'old' ? [['CAST_STOOP', 3], ['CAST_BEHIND', 3], ['CAST_CLASP', 2], ['CAST_REST', 2]] : age === 'young' ? [['CAST_POCKETS', 3], ['CAST_PHONE', 3], ['CAST_HIP', 2], ['CAST_CROSS', 2], ['CAST_REST', 1]]
    : [['CAST_POCKETS', 3], ['CAST_CROSS', 2], ['CAST_REST', 2.2], ['CAST_HIP', 1.5], ['CAST_PHONE', 1.5], ['CAST_BEHIND', 1]];
  const rest0 = castPickW(r, rests), d = Math.PI / 180, rest = x.carry === 'crate' ? 'CAST_CROSS' : x.carry === 'bag' && rest0 !== 'CAST_HIP' ? 'CAST_REST' : rest0; // (a crate in the arms before the chest, held walking too; a bag in the hand, that arm hanging)
  const P = { umbrella: !!x.umbrella, rest: A[rest], restName: rest, pockets: (rest0 === 'CAST_POCKETS' && r() < 0.6 && rest === 'CAST_POCKETS') || x.carry === 'crate', ph: r() * 40, fr: 0.7 + r() * 0.7, shift: 0.5 + r(), look: (0.08 + r() * 0.16) * (trade === 'club' ? 1.4 : 1),
    lean: (age === 'old' ? (rest === 'CAST_STOOP' ? 0 : 12 + r() * 10) : age === 'young' ? -2 + r() * 6 : r() * 6) * d, hdP: (age === 'old' ? 4 + r() * 8 : -4 + r() * 10) * d, roll: (-2 + r() * 4) * d,
    swing: age === 'old' ? 0.35 + r() * 0.25 : 0.7 + r() * 0.6, bounce: (age === 'young' ? 0.02 : 0.005) + r() * 0.02, limp: age === 'old' && r() < 0.4 ? 0.05 : r() < 0.06 ? 0.04 : 0 };
  // the family in the posture (HQ's reset: the old bent and slower beside the parents): the heavy carried back on a wider sway, the tall
  // with the head forward; pace is the walk's speed for a scene that walks them (Cast.group, the lanes' own walkers)
  const f = x.fam; if (f === 'heavy') { P.lean -= 4 * d; P.swing *= 0.8; P.shift *= 1.4; } else if (f === 'tall') P.hdP += 6 * d; else if (f === 'stout') P.swing *= 0.85;
  P.pace = { old: 0.72, heavy: 0.88, tall: 1.06, small: 1.04 }[f] || 1; P.smoke = !!x.smoke; P.lift = age === 'old' ? 0.025 : 0.038;
  P.work = TOMBAUGH_WORKERS && !x.carry && !x.umbrella && !x.smoke && rest !== 'CAST_PHONE' ? CAST_WORK_IDLE[trade] : null; return P;
}
// the kinds' variety (the enemies): the kind's own shapes kept (its hat, its coat, its read in a fight) and round them a person's own: the
// girth (X.gj, set before the kind is built), hair, a beard, an implant. Mesh only: the rig, the scale and the reach are the kind's
const CAST_SLICE = typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search);
const CAST_KIND_HAIR = { taken: [null], dock: ['crop', 'buzz', 'tied'], police: ['crop', 'buzz', 'tied'], security: ['buzz', 'crop', null, 'swept', 'quiff'], clubgoer: ['volume', 'undercut', 'bob', 'long', 'tied', 'swept', 'quiff'], crane: ['crop', 'tied', 'buzz', 'undercut', 'bob', 'quiff'], duelist: ['long', 'tied', 'swept', 'undercut', 'crop', 'quiff'] };
function castVary(S, X, kind, r) {
  const styles = CAST_KIND_HAIR[kind]; if (!styles || kind === 'taken') return; /* (the Taken: their dice their own, no hair, beard or implant over the shade's) */ const D = castDistrict(), hairC = ['#121014', '#18130f', '#141418', '#2e2c2a'][Math.floor(r() * 4)];
  const style = styles[Math.floor(r() * styles.length)]; if (style) { castHair(S, X, style, hairC); if (style === 'tied') castHairTie(S, X, hairC, r() < 0.5); }
  if (!X.fem && r() < 0.45) castBeard(S, X, r() < 0.5, hairC);
  if (r() < 0.45) castImplant(S, X, CAST_IMPLANTS[Math.floor(r() * CAST_IMPLANTS.length)], D.acc[Math.floor(r() * D.acc.length)], r() < 0.5 ? 1 : -1);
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
  // cropped jacket, leggings, the bag on its strap, the helmet on, its visor's ring dark (her drones keep the cyan), her two drones at her shoulders (o.drones: false
  // when they aren't with her)
  noor(S, X, o = {}) {
    const T = castTemplate('vee'), girth = { torso: [0.92, 0.9, 0.82, 0.8], ua: [0.9, 0.9], fa: [0.92, 0.95], th: [0.9, 0.92], sh: [0.94, 0.96] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#121116' : CAST_INK.shirt,
      hide: CAST_WEAR.jacketHides(false, 0.42), shells: [CAST_WEAR.jacket('#1c1e24', { top: 0.42 })] });
    const L = castSheetHead(S, X, CAST_HEADS.noor, CAST_INK.skin), HL = X.L.head; castHands(S, X, CAST_INK.skin, 0); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL - 0.45 * L, 1.12 * L, 1.18 * L, { dz: -0.06 * L }], [HL - 0.1 * L, 1.22 * L, 1.3 * L, { dz: -0.02 * L }], [HL + 0.02 * L, 1.23 * L, 1.31 * L, { col: '#2a2b32' }], [HL + 0.12 * L, 1.22 * L, 1.3 * L], [HL + 0.6 * L, 1.12 * L, 1.18 * L], [HL + 1.05 * L, 0.7 * L, 0.74 * L], [HL + 1.28 * L, 0.12 * L, 0.12 * L]], { col: '#1d1e24', n: 26, pow: 2, weight: () => [[X.i.head, 1]] }); // (the courier's helmet on: its dome, its visor's ring dark: lit cyan it was a false tell at the garage on Day 2 and outshone her blue on the roof; the thinking room, 2026-11-05)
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
    if (TOMBAUGH_WORKERS) {
      castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin); castHands(S, X, '#272527', 'fist');
      castHardHat(S, X, '#3d4143'); castWorkwear(S, X, 'dock');
    } else {
      const L = castSheetHead(S, X, CAST_HEADS.rafe, CAST_INK.skin), HL = X.L.head; castHands(S, X, '#1b1a1f', 'fist'); castFeet(S, X, CAST_INK.boots);
      S.loft(X.B.head, [[HL + 0.12 * L, 1.85 * L, 1.95 * L, { dz: 0.1 * L }], [HL + 0.17 * L, 1.85 * L, 1.95 * L, { dz: 0.1 * L }], [HL + 0.22 * L, 1.18 * L, 1.26 * L], [HL + 0.8 * L, 1.14 * L, 1.2 * L], [HL + 1.2 * L, 0.66 * L, 0.7 * L], [HL + 1.34 * L, 0.1 * L, 0.1 * L]], { col: '#202127', n: 24, pow: 2, weight: () => [[X.i.head, 1]] }); // (the hard hat, its brim)
    }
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
    castSheetHead(S, X, CAST_HEADS.hal, CAST_INK.skin); castHands(S, X, '#1b1a1f', 'fist');
    castBand(S, X, 'uaL', 0.5, 0.05 * X.s, CAST_INK.band, 0.35, 0.03 * X.s);
    if (TOMBAUGH_WORKERS) castWorkwear(S, X, 'reactor');
    else castFeet(S, X, CAST_INK.boots);
  },
  // the club slice's Taken (?slice=club, 2026-11-28; dev/targets/club_fight_close.jpg, CLAUDE.md's faceless-shade law): every enemy the same
  // shade, whatever the game's kind: a dark-matte pressure suit, a slate-charcoal working coat draped open over it to the knee, a wrap at the
  // throat, a smooth featureless head under a swept hood or swept hair, two eyes and the implant behind the ear lit (aEm: the overload's
  // blue, js/webgpu/figure.js), no hats. Its tools stay the kind's (CAST.figure)
  taken(S, X) {
    const r = X.hv || Math.random, T = castTemplate('clyde'), j = 0.94 + r() * 0.12;
    const girth = { torso: [0.96 * j, 0.9, 0.96 * j, 0.9], ua: [0.9, 0.9], fa: [0.92, 0.95], th: [0.95, 0.95], sh: [0.96, 0.96] };
    const suit = '#17181d', coat = ['#3a3f48', '#353a42', '#41454d'][Math.floor(r() * 3)], wrap = '#4a4e56', hoodC = '#2f333b', blue = '#4aa8ff';
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? '#141519' : suit,
      hide: anyOf(CAST_WEAR.jacketHides(true), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket(coat, { open: true }), CAST_WEAR.trousers(suit, 0.022)] });
    castSkirt(S, X, coat, { to: (X.L.thR + X.L.shR * 0.25) * (0.92 + r() * 0.12), flare: 1.3, open: [-0.42, 0.42], k: 1.3 }); // (the coat's skirt to the knee, open, swinging with the thighs)
    const TL = X.L.torso, s = X.s, rn = X.b.r.neck * s;
    S.loft(X.B.torso, [[TL * 0.8, rn * 3.6, rn * 3.0, { dz: 0.01 * s }], [TL * 0.9, rn * 3.4, rn * 3.0, { dz: 0.005 * s }], [TL * 0.98, rn * 2.7, rn * 2.4], [TL * 1.05, rn * 2.05, rn * 1.9, { dz: -0.01 * s }]], { col: wrap, n: 28, pow: 2, weight: () => [[X.i.torso, 1]] }); // (the wrap round the throat)
    const L = castSheetHead(S, X, CAST_HEADS.rafe, '#121317'), HL = X.L.head, H = X.H, Q = [0, 0, 0], w = () => [[X.i.head, 1]];
    const on = (x, y, z, out = 0) => { const n = Math.hypot(x, y, z); headPoint(H, x / n, y / n, z / n, Q); return [-Q[0] * L * (1 + out), HL + Q[1] * L, Q[2] * L * (1 + out)]; };
    const hood = r() < 0.55;
    if (hood) S.loft(X.B.head, [[HL - 0.95 * L, 1.2 * L, 1.12 * L, { dz: -0.2 * L }], [HL - 0.25 * L, 1.26 * L, 1.3 * L, { dz: -0.1 * L }], [HL + 0.45 * L, 1.2 * L, 1.3 * L, { dz: -0.14 * L }], [HL + 0.95 * L, 0.8 * L, 0.98 * L, { dz: -0.32 * L }], [HL + 1.12 * L, 0.22 * L, 0.3 * L, { dz: -0.62 * L }]],
      { col: hoodC, n: 24, pow: 2, open: [-0.8, 0.8], weight: w }); // (the hood up, swept back to a point behind: the face open)
    else castHair(S, X, 'swept', '#101014');
    for (const sd of [-1, 1]) { const [x, y, z] = on(sd * 0.36, 0.06, 0.93, 0.03); // the eyes: two slits of the overload's blue
      S.loft(X.B.head, [[y - 0.045 * L, 0.06 * L, 0.02 * L, { dx: x, dz: z }], [y, 0.15 * L, 0.04 * L, { dx: x, dz: z }], [y + 0.035 * L, 0.08 * L, 0.02 * L, { dx: x, dz: z }]], { col: blue, em: 1, n: 10, pow: 2, weight: w }); }
    { const sd = r() < 0.5 ? 1 : -1, [x, y, z] = on(sd * 0.98, -0.12, -0.25, hood ? 0.32 : 0.05); // the implant behind the ear: a lit ring
      S.loft(X.B.head, [[y - 0.13 * L, 0.02 * L, 0.06 * L, { dx: x, dz: z }], [y - 0.06 * L, 0.035 * L, 0.15 * L, { dx: x, dz: z }], [y + 0.06 * L, 0.035 * L, 0.15 * L, { dx: x, dz: z }], [y + 0.13 * L, 0.02 * L, 0.06 * L, { dx: x, dz: z }]], { col: blue, em: 0.9, n: 14, pow: 2, weight: w }); }
    castHands(S, X, '#141519', 'fist'); castFeet(S, X, CAST_INK.boots);
  },
  // the clubgoers (the dancer): Vee's body, wiry; a short fitted jacket, wide trousers flaring from the knee, the club's half-mask (an ink-dark
  // band at the eyes), the jacket's thin pink line
  clubgoer(S, X) {
    const T = castTemplate('vee'), girth = { torso: [0.9, 0.9, 0.82, 0.8], ua: [0.9, 0.9], fa: [0.92, 0.95], th: [0.9, 0.92], sh: [0.94, 0.96] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? '#131217' : CAST_INK.shirt,
      hide: anyOf(CAST_WEAR.jacketHides(false, 0.35), CAST_WEAR.trousersHide), shells: [CAST_WEAR.jacket('#1b1c22', { top: 0.35 }), CAST_WEAR.wide('#131217')] });
    const TL = X.L.torso, s = X.s; S.loft(X.B.torso, [[TL * 0.35, X.tw * 1.04 + 0.04 * s, X.td * 1.06 + 0.04 * s], [TL * 0.37, X.tw * 1.04 + 0.04 * s, X.td * 1.06 + 0.04 * s]], { col: '#ff5aa8', em: 0.5, n: 28, pow: 2.2, cap: [false, false], weight: () => [[X.i.torso, 1]] }); // (the pink line at the jacket's hem)
    const L = castSheetHead(S, X, CAST_HEADS.noor, CAST_INK.skin), HL = X.L.head; castHands(S, X, CAST_INK.skin, 0.5); castFeet(S, X, CAST_INK.boots);
    S.loft(X.B.head, [[HL - 0.02 * L, 1.0 * L, 1.06 * L, { dz: 0.06 * L }], [HL + 0.2 * L, 1.0 * L, 1.06 * L, { dz: 0.06 * L }]], { col: '#1c1b21', n: 24, pow: 2, cap: [false, false], weight: () => [[X.i.head, 1]] }); // (the half-mask, ink-dark: pale, it took the club's teal round the taken's glint just as the first blue eyes show; the thinking room, 2026-11-05)
  },
  // the crane crew (the caster): slight; a close work suit (the body itself), the climbing harness's straps, the thruster pack at the back
  // with its two vents lit, the ring of the sensor collar round the neck
  crane(S, X) {
    const T = castTemplate('clyde'), girth = { torso: [0.88, 0.84, 0.86, 0.82], ua: [0.84, 0.86], fa: [0.88, 0.92], th: [0.88, 0.9], sh: [0.92, 0.94] };
    castFromTemplate(S, X, T, { girth, col: (part) => part === 1 ? CAST_INK.skin : '#18181e' });
    castStrap(S, X, 1, '#121116', 0.02, 0.035); castStrap(S, X, -1, '#121116', 0.02, 0.035);
    const TL = X.L.torso, s = X.s, dz = -X.td - 0.09 * s; S.loft(X.B.torso, [[TL * 0.3, 0.13 * s, 0.06 * s, { dz }], [TL * 0.35, 0.16 * s, 0.08 * s, { dz }], [TL * 0.85, 0.16 * s, 0.08 * s, { dz }], [TL * 0.9, 0.12 * s, 0.06 * s, { dz }]], { col: '#1f2026', n: 16, pow: 4, weight: () => [[X.i.torso, 1]] }); // (the thruster pack)
    for (const sd of [-1, 1]) S.loft(X.B.torso, [[TL * 0.24, 0.035 * s, 0.035 * s, { dz: dz - 0.01 * s, dx: sd * 0.07 * s }], [TL * 0.31, 0.04 * s, 0.04 * s, { dz: dz - 0.01 * s, dx: sd * 0.07 * s, col: '#ff8a3a', em: 0.6 }]], { col: '#1f2026', n: 10, pow: 2, weight: () => [[X.i.torso, 1]] }); // (its vents, lit)
    const rn = X.b.r.neck * s; S.loft(X.B.torso, [[TL * 0.98, rn * 3.0, rn * 3.0], [TL * 1.03, rn * 3.6, rn * 3.6, { col: '#ff8a3a', em: 0.25 }], [TL * 1.08, rn * 3.0, rn * 3.0]], { col: '#202127', n: 28, pow: 2, weight: () => [[X.i.torso, 1]] }); // (the sensor collar's ring, its vents' amber: cyan, it stood in Day 2's taken crowd and stayed lit on the dead; the thinking room, 2026-11-05)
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
  // ── the townsfolk (CS-191: "the townsfolk are shadows in clothes"; the user, 2026-11-04: "The characters around also look extremely
  // generic"): Tombaugh's ordinary people, each from a seed (castTownsfolk: who, how old, how built, their trade, what they wear, their hair
  // and headwear, an implant, how they stand): a man's or a woman's template made that person, the clothes' silhouette by their trade, the
  // ink tinted by their district, one or two small lights (HQ: "dark tones with one small accent each, never coloured clothes") ──
  townsfolk(S, X, o) { castRun(CAST_STEPS.townsfolk(S, X, o)); },
};
// a builder as steps (a yield between its pieces, the head's march inside), for a look made ahead a slice a frame (CastAhead)
const CAST_STEPS = {
  *townsfolk(S, X, o) {
    const W = castTownsfolk(o.seed || 1, o), r = W.r; if (W.child) X.headK = 1.3; const T = castTemplate(W.fem ? 'vee' : 'clyde'), g = W.girth, top = W.top, s = X.s, TL = X.L.torso, rn = X.b.r.neck * s, D = castDistrict(o.district);
    const cTop = castTint(W.cTop, D, 0.45), cLeg = castTint(W.cLeg, D, 0.3), cHair = W.cHair, acc = D.acc[W.accent % D.acc.length], sleeve = top === 'tee' ? 0.38 : 2;
    const shells = [], hides = [], hem = { crop: 0.4, vest: -0.02 }[top] ?? -0.02;
    if (top === 'vest' || top === 'puffer') { const off = top === 'puffer' ? 0.1 : 0.075; shells.push({ off: (part, v) => part === 2 || part === 3 ? (top === 'puffer' ? 0.055 : 0.035) + 0.015 * sstep(0.6, 0.9, v) : off, col: cTop, keep: (part, v) => (part === 0 && v > -0.02) || part === 7 || (top === 'puffer' && (part === 2 || part === 3) && v < 0.92) }); hides.push((part, v) => (part === 0 && v > 0.1 && v < 0.88) || part === 7 || (top === 'puffer' && (part === 2 || part === 3) && v > 0.04 && v < 0.86)); }
    else if (top === 'coveralls') { shells.push({ off: (part, v) => part === 4 || part === 5 ? 0.03 + 0.03 * sstep(0.5, 0.9, v) : 0.03, col: cTop, keep: (part, v) => part !== 1 && !((part === 2 || part === 3) && v > 0.92) && !((part === 4 || part === 5) && v > 0.92) }); hides.push((part, v) => (part === 0 && v > 0.02 && v < 0.9) || part === 6 || part === 7 || ((part === 2 || part === 3) && v > 0.04 && v < 0.88) || ((part === 4 || part === 5) && v > 0.03 && v < 0.86)); }
    else if (top !== 'tee') { shells.push(CAST_WEAR.jacket(cTop, { top: hem, open: W.open && top !== 'hoodie' })); hides.push(CAST_WEAR.jacketHides(W.open && top !== 'hoodie', hem)); }
    if (top !== 'coveralls') { if (W.legs === 'trousers' || W.legs === 'cargo') { shells.push(CAST_WEAR.trousers(cLeg, W.legs === 'cargo' ? 0.034 : W.loose)); hides.push(CAST_WEAR.trousersHide); }
      if (W.legs === 'wide') { shells.push(CAST_WEAR.wide(cLeg)); hides.push(CAST_WEAR.trousersHide); } }
    yield* castFromTemplateSteps(S, X, T, { girth: g, col: (part, v) => part === 1 ? CAST_INK.skin : part >= 4 && part <= 6 ? (top === 'coveralls' ? cTop : cLeg) : (part === 2 || part === 3) && v > sleeve ? CAST_INK.skin : cTop, hide: anyOf(...hides), shells }); yield;
    if (top === 'coat') castSkirt(S, X, cTop, { to: X.L.thR * W.coatLen, flare: 1.12, open: W.open ? [-0.3, 0.3] : null, k: 1 });
    if (top === 'longcoat') castSkirt(S, X, cTop, { to: (X.L.thR + X.L.shR) * (0.48 + W.coatLen * 0.16), flare: 1.16, open: [-0.4, 0.4], k: 0.7 }); // (a long coat, open, to the knee or the calf and never the ankle: an ankle-long duster is the duelist's; the thinking room, 2026-11-05)
    if (W.legs === 'skirt' && top !== 'longcoat') castSkirt(S, X, cLeg, { to: X.L.thR * W.skirtLen, flare: 1.18, k: 1.4, from: 0.04 });
    if (top === 'puffer' || top === 'coat' || top === 'longcoat') { if (W.collar) S.loft(X.B.torso, [[TL * 0.88, rn * 2.6, rn * 2.3, { dz: -0.01 * s }], [TL * 1.0, rn * 2.25, rn * 2.05, { dz: -0.02 * s }], [TL * 1.1, rn * 2.05, rn * 1.9, { dz: -0.03 * s }]], { col: cTop, n: 24, pow: 2, open: [-0.45, 0.45], weight: () => [[X.i.torso, 1]] }); } // (a collar up)
    if (top === 'coveralls') S.loft(X.B.torso, [[TL * 0.1, 0.006 * s, 0.006 * s, { dz: X.td + 0.035 * s }], [TL * 0.95, 0.006 * s, 0.006 * s, { dz: X.td + 0.03 * s }]], { col: castTint('#2a2b31', D, 0.3), n: 6, pow: 2, weight: () => [[X.i.torso, 1]] }); // (the zip)
    if (W.scarf) S.loft(X.B.torso, [[TL * 0.9, rn * 2.7, rn * 2.6], [TL * 0.97, rn * 2.9, rn * 2.8], [TL * 1.05, rn * 2.4, rn * 2.3]], { col: castTint('#1e1c21', D, 0.5), n: 20, pow: 2, weight: () => [[X.i.torso, 1]] });
    yield; X.hv = r; const L = yield* castSheetHeadSteps(S, X, W.fem || W.child ? CAST_HEADS.noor : CAST_HEADS.rafe, CAST_INK.skin), HL = X.L.head; // (a child's softer face: the slighter sheet head)
    // (a relaxed half-fist: open fingers hanging read as claws; HQ, 2026-11-04)
    castHands(S, X, W.gloves ? '#121116' : CAST_INK.skin, 0.55 + r() * 0.35); yield; const workwear = TOMBAUGH_WORKERS && !o.wear && !W.child && (W.trade === 'dock' || W.trade === 'reactor'); if (!workwear) castFeet(S, X, CAST_INK.boots); yield;
    // the head: the hood, or the hair and what's on it
    if (top === 'hoodie' && W.hoodUp) S.loft(X.B.head, [[HL - 0.9 * L, 1.15 * L, 1.1 * L, { dz: -0.15 * L }], [HL - 0.2 * L, 1.22 * L, 1.28 * L, { dz: -0.06 * L }], [HL + 0.5 * L, 1.16 * L, 1.24 * L, { dz: -0.08 * L }], [HL + 1.05 * L, 0.72 * L, 0.8 * L, { dz: -0.12 * L }], [HL + 1.25 * L, 0.12 * L, 0.12 * L, { dz: -0.16 * L }]], { col: cTop, n: 22, pow: 2, open: [-0.75, 0.75], weight: () => [[X.i.head, 1]] }); // (the hood up, its face open)
    else { if (top === 'hoodie') S.loft(X.B.torso, [[TL * 0.9, rn * 2.6, rn * 2.4, { dz: -0.06 * s }], [TL * 0.98, rn * 3.0, rn * 2.9, { dz: -0.09 * s }], [TL * 1.05, rn * 2.4, rn * 2.4, { dz: -0.1 * s }]], { col: cTop, n: 22, pow: 2, open: [-0.6, 0.6], weight: () => [[X.i.torso, 1]] }); // (the hood down, bunched at the nape)
      // (under a beanie or a hard hat only what hangs below it)
      const hw = W.hat; if (hw !== 'beanie' && hw !== 'hardhat' && !(hw === 'cap' && W.brim)) yield* castHairSteps(S, X, W.hair, cHair); if (W.topknot && !hw) castTopknot(S, X, cHair); if (W.pom && hw === 'beanie') castPom(S, X, castTint('#1c1b20', D, 0.5)); if ((W.hair === 'tied' && !(W.topknot && !hw)) || (W.hair === 'long' && (hw === 'beanie' || hw === 'hardhat'))) castHairTie(S, X, cHair, W.tail || W.hair === 'long'); if (hw === 'cap') (W.brim ? castBrimHat : castCap)(S, X, castTint('#1b1b20', D, 0.4)); if (hw === 'beanie') castBeanie(S, X, castTint('#1c1b20', D, 0.5), null); if (hw === 'hardhat') castHardHat(S, X, castTint('#24252b', D, 0.3));
      if (hw === 'phones') castPhones(S, X, '#1a1a20', acc); if (hw === 'visor') castVisor(S, X, acc); if (hw === 'band') castHeadband(S, X, castTint('#26222a', D, 0.5)); }
    yield; if (W.beard) castBeard(S, X, W.beard === 'full', cHair);
    if (workwear) castWorkwear(S, X, W.trade);
    if (W.bag === 'hip') { castBag(S, X, W.bagSide, '#18171c', [0.05, 0.13, 0.11]); castStrap(S, X, -W.bagSide, '#141318', 0.03, 0.035); }
    if (W.bag === 'pack') S.loft(X.B.torso, [[TL * 0.22, X.tw * 0.7, 0.07 * s, { dz: -X.td - 0.12 * s }], [TL * 0.3, X.tw * 0.86, 0.12 * s, { dz: -X.td - 0.14 * s }], [TL * 0.9, X.tw * 0.82, 0.12 * s, { dz: -X.td - 0.13 * s }], [TL * 1.0, X.tw * 0.55, 0.06 * s, { dz: -X.td - 0.1 * s }]], { col: '#17161b', n: 16, pow: 3.4, weight: () => [[X.i.torso, 1]] }); // (a pack on the back)
    // the small lights: an implant, or the trade's mark, or a band or a line at the collar
    if (W.implant) castImplant(S, X, W.implant, acc, W.accentSide);
    if (W.trade === 'dock' || W.trade === 'port') S.loft(X.B.torso, [[TL * 0.5, X.tw * 0.5, 0.012 * s, { dz: -X.td - (top === 'vest' || top === 'puffer' ? 0.08 : 0.04) * s }], [TL * 0.55, X.tw * 0.5, 0.012 * s, { dz: -X.td - (top === 'vest' || top === 'puffer' ? 0.08 : 0.04) * s }]], { col: W.trade === 'dock' ? '#ff8a3a' : '#f4ece0', em: 0.4, n: 8, pow: 4, weight: () => [[X.i.torso, 1]] }); // (the hazard stripe on the back)
    else if (W.trade === 'reactor' && top !== 'tee') castBand(S, X, 'uaL', 0.5, 0.04 * s, CAST_INK.band, 0.35, 0.03 * s); // (the station's amber band)
    // (the arm's and the wrist's bands are gone, highlights without a meaning; HQ's reset, 2026-11-06: an ember, a phone's glow instead)
    S.handPropsAt = S.ix.length;
    if (W.carry === 'crate') castCrate(S, X, castTint('#221f1c', D, 0.4)); if (W.carry === 'case') castCase(S, X, '#16151a'); if (W.carry === 'bag') castHandBag(S, X, W.umbrella ? -1 : W.bagSide, '#17161b');
    { const L2 = X.L.faR, w2 = () => [[X.i.faR, 1]];
      if (W.smoke) S.loft(X.B.faR, [[L2 + 0.1 * s, 0.005 * s, 0.005 * s, { dz: 0.03 * s }], [L2 + 0.112 * s, 0.006 * s, 0.006 * s, { dz: 0.034 * s }]], { col: '#ff7a2a', em: 1, n: 6, pow: 2, weight: w2 }); // (the ember between the fingers)
      else if (W.persona && W.persona.restName === 'CAST_PHONE') S.loft(X.B.faR, [[L2 + 0.07 * s, 0.03 * s, 0.006 * s, { dz: 0.02 * s }], [L2 + 0.13 * s, 0.03 * s, 0.006 * s, { dz: 0.02 * s }]], { col: '#e8e4dc', em: 0.5, n: 4, pow: 8, weight: w2 }); } // (the phone's screen, lit)
    // (the other light a band at the wrist, never at the collar: a collar's light sits ~18 cm from the head's centre, inside the 25 cm the
    // taken's eyes keep clear in a crowd; HQ, 2026-11-04)
    X.persona = W.persona;
  },
};
// the people's builds: a hero's rig, rescaled (Hal: Clyde's, broader and heavier: the shoulders, the girth, a little more torso)
BUILD.hal = { ...BUILD.clyde, torso: BUILD.clyde.torso * 1.06, sw: BUILD.clyde.sw * 1.28, r: { ...BUILD.clyde.r, torsoW: BUILD.clyde.r.torsoW * 1.3, torsoD: BUILD.clyde.r.torsoD * 1.4, ua: BUILD.clyde.r.ua * 1.35, fa: BUILD.clyde.r.fa * 1.3, th: BUILD.clyde.r.th * 1.3, sh: BUILD.clyde.r.sh * 1.22, neck: BUILD.clyde.r.neck * 1.3 } };
BUILD.priest = { ...BUILD.clyde, r: Object.fromEntries(Object.entries(BUILD.clyde.r).map(([k, v]) => [k, v * 0.92])) };
BUILD.tobias = { ...BUILD.clyde, torso: BUILD.clyde.torso * 0.95, sw: BUILD.clyde.sw * 0.88 }; // (an old man's narrow shoulders; his girth is his body's: tobias's girth)
BUILD.noor = { ...BUILD.vee }; BUILD.rafe = { ...BUILD.clyde, sw: BUILD.clyde.sw * 0.88 }; // (an ordinary man's shoulders)
// the townsfolk's rigs (CS-191's variety): an ordinary man's and woman's, broad, old (shorter in the trunk, narrower), tall and thin
BUILD.folkM = { ...BUILD.rafe }; BUILD.folkMb = { ...BUILD.clyde, sw: BUILD.clyde.sw * 0.97 }; BUILD.folkMo = { ...BUILD.clyde, torso: BUILD.clyde.torso * 0.95, sw: BUILD.clyde.sw * 0.84 }; BUILD.folkMt = { ...BUILD.clyde, torso: BUILD.clyde.torso * 1.04, sw: BUILD.clyde.sw * 0.84 };
// a child's (the town-life lane, 2026-11-04: two children in Chapel Square; the user, the same day, on the babies: "sized down versions of
// our characters"): shorter in the limbs and the trunk, narrow, the head an adult's size (about 6 heads tall, not 7.5), never a shrunk adult
BUILD.folkK = { ...BUILD.vee, th: 0.42, sh: 0.44, hipH: 0.86, torso: 0.43, neck: 0.055, ua: 0.235, fa: 0.215, sw: 0.125, r: Object.fromEntries(Object.entries(BUILD.vee.r).map(([k, v]) => [k, v * 0.84])) };
BUILD.folkF = { ...BUILD.vee }; BUILD.folkFb = { ...BUILD.vee, sw: BUILD.vee.sw * 1.06 }; BUILD.folkFo = { ...BUILD.vee, torso: BUILD.vee.torso * 0.96, sw: BUILD.vee.sw * 0.92 };
// (their legs' soft reach 1.2%, not the rig's 4%: standing, a townsperson's knees near straight, not a fighter's crouch; rig.js ik3, HQ's reset)
for (const k of ['folkM', 'folkMb', 'folkMo', 'folkMt', 'folkK', 'folkF', 'folkFb', 'folkFo']) BUILD[k].legSoft = 0.012;
// the people of the story: their build, scale, stance and eyes (the story's scenes make them: Cast.person)
// the town-life lane's two (2026-11-05, for its kerb sitters and talking pairs, TownScenes): sitting on a 0.2 m kerb (the root on the road,
// the hip just above the kerb's top), knees up, forearms on the knees, the head a little down; and talking, one hand out at the chest
A.CAST_KERB = PD({ hy: -0.64, hz: -0.06, lean: 30, hdP: -12, rR: 0.46, aR: 12, yR: -0.42, rL: 0.46, aL: -12, yL: -0.42, grip: 0, fRx: 0.17, fLx: -0.17, fRz: 0.42, fLz: 0.4, fRy: 0, fLy: 0 });
A.CAST_TALK = PD({ rR: 0.5, aR: 24, yR: -0.3, rL: 0.26, aL: -78, yL: -0.55, grip: 0, hdP: -3, fRx: 0.11, fLx: -0.11, fRz: 0.03, fLz: -0.03 });
A.CAST_REST = PD({ rR: 0.26, aR: 78, yR: -0.55, rL: 0.26, aL: -78, yL: -0.55, grip: 0, fRx: 0.11, fLx: -0.11, fRz: 0.01, fLz: -0.01 });
A.CAST_CLASP = PD({ rR: 0.2, aR: 22, yR: -0.45, rL: 0.2, aL: -22, yL: -0.45, grip: 0, fRx: 0.1, fLx: -0.1 });
A.CAST_STOOP = PD({ lean: 26, hdP: -22, hy: -0.05, rR: 0.27, aR: 70, yR: -0.5, rL: 0.27, aL: -70, yL: -0.5, grip: 0, fRx: 0.12, fLx: -0.12, fRz: 0.03, fLz: -0.03 });
// a townsperson from a seed: who, how old, how built, their trade, what they wear, hair and headwear, an implant, how they stand (a seeded
// stream of its own: what is only seen draws on its own dice). o.trade: what the place's builder named them for (dock, port, reactor,
// club), else anyone's
const CAST_TRADE_OF = { ronin: 'dock', gunner: 'port', brute: 'reactor', dancer: 'club', caster: 'port' };
function castTownsfolk(seed, o = {}) {
  if (o.wear) { const W = castTownsfolk(seed, { ...o, wear: null }); Object.assign(W, o.wear); if (W.top !== 'hoodie') W.hoodUp = false; if (W.hat && ['volume', 'swept', 'undercut', 'bob', 'afro', 'mohawk'].includes(W.hair)) W.hair = 'crop'; if (W.top === 'coveralls') W.legs = 'coveralls'; else if (W.legs === 'coveralls') W.legs = 'trousers'; return W; } // (the dice first, then what the occasion puts on them: the face, the build and the stance stay the seed's)
  if (o.age === 'child') return castChild(seed);
  const r = castRng(seed + (o.trade ? { dock: 7001, port: 7103, reactor: 7207, club: 7307 }[o.trade] || 0 : 0)), W = castPickW, trade = o.trade || null;
  const fem = r() < 0.5, age = W(r, [['young', 0.24], ['adult', 0.38], ['middle', 0.24], ['old', 0.14]]), old = age === 'old', mid = age === 'middle';
  const heavy = old ? r() * 0.6 : mid ? 0.3 + r() * 0.7 : age === 'young' ? r() * 0.45 : r() * 0.9, tall = r();
  const tops = trade === 'dock' ? [['vest', 3], ['puffer', 2], ['coveralls', 2], ['hoodie', 1]] : trade === 'port' ? [['coveralls', 3], ['jacket', 2], ['puffer', 1]] : trade === 'reactor' ? [['jacket', 3], ['coat', 1]]
    : trade === 'club' ? [[fem ? 'crop' : 'tee', 2], ['jacket', 2], ['longcoat', 1.5], ['hoodie', 1]] : old ? [['coat', 3], ['longcoat', 2], ['jacket', 2], ['puffer', 1]]
    : fem ? [['tee', 1.5], ['crop', 1.5], ['hoodie', 2], ['jacket', 2.2], ['coat', 2], ['longcoat', 0.9], ['puffer', 1.2]] : [['tee', 2], ['hoodie', 3], ['jacket', 2.4], ['coat', 2], ['longcoat', 0.8], ['puffer', 1.5]];
  const top = W(r, tops), work = trade === 'dock' || trade === 'port';
  let legs = top === 'coveralls' ? 'coveralls' : fem && !work && r() < (trade === 'club' ? 0.3 : 0.32) ? 'skirt' : r() < (trade === 'club' ? 0.4 : 0.12) ? 'wide' : work && r() < 0.6 ? 'cargo' : 'trousers';
  const hoodUp = top === 'hoodie' && r() < 0.45;
  let hair = old ? (fem ? W(r, [['bob', 2], ['tied', 3], ['crop', 1]]) : W(r, [['thin', 3], [null, 2], ['buzz', 1], ['crop', 1]]))
    : fem ? W(r, [['bob', 2], ['long', 2], ['tied', 2.5], ['volume', 1], ['crop', 1], ['undercut', 0.8], ['swept', 0.5]]) : W(r, [['crop', 2.5], ['buzz', 1.6], ['swept', 1.6], ['quiff', 1.6], ['tied', 0.5], ['volume', 1], ['undercut', 1], ['long', 0.5], [null, mid ? 1.5 : 0.6]]);
  const hat = hoodUp ? null : W(r, trade === 'dock' ? [[null, 2], ['hardhat', 2], ['beanie', 2]] : trade === 'port' ? [[null, 3], ['cap', 2], ['hardhat', 1]] : trade === 'club' ? [[null, 5], ['visor', 1.5], ['phones', 1]]
    : old ? [[null, 4], ['cap', 2], ['beanie', 1]] : [[null, 6], ['cap', 1.2], ['beanie', 1.4], ['phones', age === 'young' ? 1.5 : 0.4], ['band', 0.4]]);
  if ((hat === 'cap' || hat === 'beanie' || hat === 'hardhat') && ['volume', 'swept', 'undercut', 'bob'].includes(hair)) hair = 'crop';
  const k = 0.84 + heavy * 0.4, girth = { torso: [k * (fem ? 0.92 : 0.95) * (old ? 0.95 : 1), k * (fem ? 0.88 : 0.86) * (old ? 0.92 : 1), k * (0.9 + heavy * 0.4 + (mid ? 0.15 : 0)), k * 0.88 * (old ? 0.94 : 1)], ua: [0.82 + heavy * 0.14 - (old ? 0.04 : 0), 0.84 + heavy * 0.1], fa: [0.88 + heavy * 0.04, 0.93], th: [0.86 + heavy * 0.16, 0.9 + heavy * 0.08], sh: [0.93, 0.96] };
  const sc = fem ? { young: [0.86, 0.95], adult: [0.87, 0.99], middle: [0.86, 0.96], old: [0.83, 0.92] }[age] : { young: [0.92, 1.0], adult: [0.93, 1.06], middle: [0.92, 1.02], old: [0.88, 0.96] }[age];
  const build = fem ? (old ? 'folkFo' : heavy > 0.65 ? 'folkFb' : 'folkF') : (old ? 'folkMo' : heavy > 0.7 ? 'folkMb' : tall > 0.75 && heavy < 0.4 ? 'folkMt' : 'folkM');
  const grey = old ? r() < 0.75 : mid && r() < 0.25, cHair = grey ? (r() < 0.5 ? '#34322f' : '#2a2826') : ['#121014', '#18130f', '#141418', '#1c1712'][Math.floor(r() * 4)];
  const beard = fem ? null : W(r, age === 'young' ? [[null, 0.85], ['stubble', 0.15]] : [[null, 0.5], ['stubble', 0.25], ['full', 0.25]]);
  let bag = W(r, [[null, 1 - 0.22 - (age === 'young' ? 0.3 : 0.15)], ['hip', 0.22], ['pack', age === 'young' ? 0.3 : 0.15]]);
  // the silhouette's extras (the thinking room, 2026-11-05: head outlines first, then loads): their own dice, so the profile's stay the seed's
  const q = castRng(seed * 31 + 977 + (o.trade ? 13 : 0)), Q = [q(), q(), q(), q(), q(), q(), q(), q()];
  if (!hat && !hoodUp && hair === 'volume' && Q[0] < 0.55) hair = 'afro'; else if (!hat && !hoodUp && hair === 'undercut' && !fem && !old && Q[0] < 0.5) hair = 'mohawk';
  let carry = bag === 'pack' ? null : trade === 'dock' && Q[4] < 0.3 ? 'crate' : trade !== 'club' && Q[4] < 0.12 ? 'case' : !bag && Q[4] > 0.82 ? 'bag' : null;
  // no one left plain: Chapter 5's near twins at 10 m were all one man (short hair, no hat, trousers, nothing carried; cast-silhouette.js,
  // 2026-11-05), so a person with no outline of their own gets one: a pack, a bag at the hip or in the hand, a long case, wide trousers
  if (!hat && !hoodUp && !bag && !carry && legs === 'trousers' && top !== 'longcoat' && [null, 'buzz', 'crop', 'swept', 'quiff', 'thin', 'tied'].includes(hair)) {
    const u = Q[6]; if (u < 0.3) bag = 'pack'; else if (u < 0.48) bag = 'hip'; else if (u < 0.64 && trade !== 'club') carry = 'case'; else if (u < 0.8) carry = 'bag'; else legs = 'wide'; }
  const umbrella = !hoodUp && hat !== 'hardhat' && trade !== 'club' && carry !== 'crate' && Q[5] < 0.18;
  // the body's family (HQ's reset, 2026-11-06; FB-1214: "extremely generic"; TF2: classes told apart by proportions first, then hats and
  // loads): the mass and the height a person reads by at the play camera, in a real human range (HQ: "never caricature", the heroes the
  // most elegant bodies on screen); on the second dice, after their fields, so the profile's stay the seed's
  const fam = old ? 'old' : castPickW(() => Q[7], [['avg', 2.4], ['tall', heavy < 0.5 ? 1.4 : 0.2], ['heavy', 0.4 + heavy * 1.6], ['small', fem ? 1.2 : 0.5], ['stout', fem ? 0.4 : 1]]), F = CAST_FAM[fam];
  girth.torso = [girth.torso[0] * F.g, girth.torso[1] * F.g, girth.torso[2] * F.d, girth.torso[3] * F.g]; for (const k of ['ua', 'fa', 'th']) girth[k] = girth[k].map((v) => v * F.limb);
  // the one small light that means something (the opening shot's rule: nothing on screen without a meaning): a cigarette's ember
  const smoke = !umbrella && carry !== 'crate' && trade !== 'club' && q() < (old ? 0.1 : 0.14);
  return { topknot: fem && hair === 'tied' && !hat && Q[1] < 0.4, pom: hat === 'beanie' && Q[2] < 0.45, brim: hat === 'cap' && Q[3] < (old ? 0.6 : 0.2), carry, umbrella, r, seed, fem, age, trade, top, legs, girth, build, scale: lerp(sc[0], sc[1], tall) * F.h, fam, smoke, stance: 'CAST_REST', hoodUp, hair, tail: r() < 0.5, hat, cuffLit: r() < 0.25, beard, bag, bagSide: r() < 0.5 ? 1 : -1,
    coatLen: 0.4 + r() * 0.55, skirtLen: 0.55 + r() * 0.6, open: r() < 0.5, loose: 0.02 + r() * 0.02, collar: r() < 0.5, scarf: !hoodUp && r() < (old ? 0.3 : 0.15), gloves: work && r() < 0.6,
    cTop: ['#1b1c22', '#1d1b1f', '#1a1d1f', '#1e1d1a', '#201d22'][Math.floor(r() * 5)], cLeg: ['#141318', '#16151a', '#131417'][Math.floor(r() * 3)],
    implant: r() < (old ? 0.3 : 0.5) ? CAST_IMPLANTS[Math.floor(r() * CAST_IMPLANTS.length)] : null, accent: Math.floor(r() * 8), accentAt: r() < 0.5 ? 'arm' : 'collar', accentSide: r() < 0.5 ? 1 : -1,
    persona: castPersonaOf(r, age, trade, { carry, umbrella, fam, smoke }) };
}
// a child from a seed: a girl or a boy of about six to eleven (1.05-1.35 m), a child's clothes, hair and stances, no beard, no implant; their
// one light at the wrist (an upper arm's band sits inside the 25 cm round the head the taken's eyes keep clear; the die still drawn)
function castChild(seed) {
  const r = castRng(seed * 13 + 5003), W = castPickW, fem = r() < 0.5, top = W(r, [['tee', 2], ['hoodie', 3], ['jacket', 2], ['puffer', 2]]), hoodUp = top === 'hoodie' && r() < 0.3;
  const hair = fem ? W(r, [['bob', 2], ['tied', 3], ['long', 2], ['volume', 1]]) : W(r, [['crop', 3], ['buzz', 1], ['swept', 1], ['volume', 1]]), hat = hoodUp ? null : W(r, [[null, 5], ['beanie', 1.5], ['cap', 1]]);
  const girth = { torso: [0.86, 0.84, 0.88, 0.84], ua: [0.84, 0.86], fa: [0.88, 0.92], th: [0.86, 0.9], sh: [0.92, 0.95] }, persona = castPersonaOf(r, 'young', null);
  Object.assign(persona, { rest: A[W(r, [['CAST_REST', 2], ['CAST_POCKETS', 1], ['CAST_BEHIND', 1.5], ['CAST_HIP', 1]])], look: 0.25 + r() * 0.2, bounce: 0.04 + r() * 0.03, swing: 1 + r() * 0.3, fr: 1.2 + r() * 0.6 });
  return { r, seed: seed * 13 + 5003, fem, age: 'child', child: true, trade: null, top, legs: fem && r() < 0.35 ? 'skirt' : 'trousers', girth, build: 'folkK', scale: 0.7 + r() * 0.17, stance: 'CAST_REST', hoodUp, hair: hat && hair !== 'tied' && hair !== 'long' ? 'crop' : hair, tail: r() < 0.5, hat, cuffLit: false,
    beard: null, bag: r() < 0.35 ? 'pack' : null, bagSide: 1, coatLen: 0.4, skirtLen: 0.7 + r() * 0.3, open: false, loose: 0.02, collar: false, scarf: r() < 0.2, gloves: false, implant: null, accent: Math.floor(r() * 8), accentAt: (r(), 'wrist'), accentSide: r() < 0.5 ? 1 : -1,
    cTop: ['#1b1c22', '#1d1b1f', '#1a1d1f', '#1e1d1a', '#201d22'][Math.floor(r() * 5)], cLeg: ['#141318', '#16151a', '#131417'][Math.floor(r() * 3)], cHair: ['#121014', '#18130f', '#141418', '#1c1712'][Math.floor(r() * 4)], persona };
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
    if (!TOMBAUGH_WORKERS && what === 'cutter') { // a salvage cutter: a long dark flat bar, heated along its edge (the edge its only light: the ink law), a wrapped grip
      parts.push(M(new THREE.BoxGeometry(0.05, L * 0.97, 0.014), dark, L * 0.5), M(new THREE.BoxGeometry(0.012, L * 0.9, 0.02), glow(CAST_TOOL_GLOW.cutter), L * 0.52, 0.029), M(new THREE.CylinderGeometry(0.02, 0.022, hilt, 8), dark, -hilt / 2), M(new THREE.BoxGeometry(0.07, 0.03, 0.03), dark, 0.0)); }
    else if (what === 'cutter') { // the open jaw at the far end reads in silhouette; only its short inner electrode burns
      const jaw = new THREE.Shape(); jaw.moveTo(-0.034, 0); jaw.lineTo(0.045, 0); jaw.lineTo(0.066, L * 0.69); jaw.lineTo(0.16, L * 0.79);
      jaw.lineTo(0.145, L * 0.93); jaw.lineTo(0.078, L * 0.84); jaw.lineTo(0.016, L * 0.81); jaw.lineTo(-0.014, L * 0.84); jaw.lineTo(0.03, L * 0.98); jaw.lineTo(-0.052, L); jaw.lineTo(-0.09, L * 0.8); jaw.closePath();
      const shell = new THREE.ExtrudeGeometry(jaw, { depth: 0.048, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.009, bevelThickness: 0.008 }); shell.translate(0, 0, -0.024);
      const steel = new THREE.MeshStandardMaterial({ color: '#62676a', roughness: 0.54, metalness: 0.35 });
      fig.bladeBase.copy(steel.color); steel.color = fig.bladeMat.color; // the cutter catches the same parry light as the other drawn tools
      const contact = M(new THREE.BoxGeometry(0.017, L * 0.14, 0.069), glow(CAST_TOOL_GLOW.cutter), L * 0.91, -0.008);
      contact.rotation.z = -0.28;
      const pivot = M(new THREE.CylinderGeometry(0.037, 0.037, 0.079, 10), dark, L * 0.755, 0.02); pivot.rotation.x = Math.PI / 2;
      parts.push(M(shell, steel), contact, pivot, M(new THREE.BoxGeometry(0.103, 0.18, 0.088), dark, L * 0.21),
        M(new THREE.CylinderGeometry(0.027, 0.032, hilt, 8), dark, -hilt / 2)); }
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

// the looks' cache: a key per look (the kind, its options, the rig and stance by identity, the scale, the district, an enemy's own dice)
const CAST_LOOKC = Object.assign(new Map(), { hits: 0, built: 0 }), _castIds = new WeakMap(); let _castIdN = 0;
const castId = (o) => { if (!o || typeof o !== 'object') return String(o); let i = _castIds.get(o); if (i === undefined) _castIds.set(o, (i = ++_castIdN)); return i; };
function castLookKey(fig, ent) { const D = castPlaceNow();
  return [fig.kind, JSON.stringify(fig.castOpts || {}), castId(fig.build), castId(fig.bindPose || ent.stancePose || A.B_STANCE), (ent.scale || 1).toFixed(3), D, CAST_KIND_HAIR[fig.kind] ? fig.vseed : ''].join('|'); }
// a look's build as steps (fig: its kind, build, options and dice; ent: its scale and stance; key: its place in the cache): the figure's
// build0 runs them straight through, CastAhead a few ms a frame (the seamless lane, 2026-11-08). Returns the look, cached
function* castLookSteps(fig, ent, key) {
    const b = fig.build, s = ent.scale || 1, J = newJoints(), B0 = { build: b, scale: s, x: 0, y: 0, z: 0, yaw: 0, anim: { pose: copyPose(fig.bindPose || ent.stancePose || A.B_STANCE) } }; solveRig(B0, J, B0.anim.pose);
    const flip = J.cRt.clone().cross(J.torsoUp).dot(J.F) < 0; // (X × Y the front)
    // (built again with fewer sides when a townsperson's look is over the 6,000-vertex cap: the cap held for every seed, cast-silhouette.js)
    const mk = function* (lod) { const X = { b, s, r: b.r, B: {}, L: {}, i: {}, w: {}, Jb: J };
    CAST_SKIN_BONES.forEach((k, i) => { X.i[k] = i; X.B[k] = castBoneMatrix(J, k, flip, new THREE.Matrix4(), B0.anim.pose); });
    for (const k of CAST_BONES) { const [a, c] = CAST_ENDS[k]; X.L[k] = J[a].distanceTo(J[c]); }
    X.r = { ...b.r }; X.w.right = new THREE.Vector3().subVectors(J.hpR, J.hip).applyMatrix4(new THREE.Matrix4().copy(X.B.torso).invert().setPosition(0, 0, 0)).x > 0; // (which side local +x is: the right thigh's)
    const vr = CAST_KIND_HAIR[fig.kind] ? castRng(fig.vseed) : null; X.fem = fig.kind === 'clubgoer'; // (an enemy's own person: CS-191's variety; the clubgoers are on Vee's body)
    if (vr) { const j = () => 0.93 + vr() * 0.14; X.gj = { torso: j(), ua: j(), fa: 0.97 + vr() * 0.06, th: j(), sh: 0.97 + vr() * 0.06 }; X.hv = vr; }
    const S = new CastShape(); S.lod = lod; if (CAST_STEPS[fig.kind]) yield* CAST_STEPS[fig.kind](S, X, fig.castOpts || {}); else (CAST[fig.kind] || CAST.hal)(S, X, fig.castOpts || {}); if (vr) castVary(S, X, fig.kind, vr); return { X, S }; };
    let { X, S } = yield* mk(0); if ((TOMBAUGH_WORKERS || fig.kind === 'townsfolk') && S.p.length / 3 > 5960) { yield; ({ X, S } = yield* mk(1)); }
    yield;
    // each limb's sections in the person's bind, for the gate (HQ: "each joint's section narrower than the segment above and below it, as
    // on Clyde"): the mean distance of its own vertices from the bone's axis, in eight bins along it
    let sections; { const inv = {}, sec = {}; for (const k of CAST_BONES) { inv[k] = X.B[k].clone().invert(); sec[k] = Array.from({ length: 8 }, () => [0, 0]); } const v = new THREE.Vector3();
      for (const [k, x, y, z] of X.anat || []) {
        v.set(x, y, z).applyMatrix4(inv[k]); const t = v.y / X.L[k]; if (t < 0 || t >= 1) continue; const b8 = sec[k][Math.floor(t * 8)]; b8[0] += Math.hypot(v.x, v.z); b8[1]++; }
      sections = Object.fromEntries(Object.entries(sec).map(([k, a]) => [k, a.map(([sum, n]) => n ? +(sum / n).toFixed(3) : 0)])); }
    yield;
    const L = { geo: S.geometry(), inv: CAST_SKIN_BONES.map((k) => X.B[k].clone().invert()), flip, sections, height: castHeight(X), verts: S.p.length / 3, persona: X.persona || null, handPropsAt: S.handPropsAt };
    const had = CAST_LOOKC.get(key); if (had) { L.geo.dispose(); return had; } // (built by the game while this was made ahead: theirs stays)
    CAST_LOOKC.set(key, L); CAST_LOOKC.built++; return L;
}
// looks made ahead (the seamless lane, 2026-11-08: the club's 12 dancers built on its first frame, 167 ms of a 201 ms hop): each a job of
// castLookSteps in the place it will stand in; run(ms) makes them a few ms a frame (the Streamer, once the next place is built). A look the
// game built meanwhile is left as it is
const CastAhead = { q: [],
  push(who, opts = {}, place = '', pose = null) { const P = who === 'townsfolk' ? castTownsfolk(opts.seed || 1, opts) : CAST_PEOPLE[who]; if (!P) return null;
    const fig = { kind: who, castOpts: { seed: opts.seed || 1, trade: opts.trade, district: opts.district, age: opts.age, wear: opts.wear }, build: BUILD[P.build], vseed: 0 }, ent = { scale: P.scale, stancePose: pose || A[P.stance] };
    _castPlace = place || ''; let key; try { key = castLookKey(fig, ent); } finally { _castPlace = null; }
    if (!CAST_LOOKC.has(key) && !this.q.some((j) => j.key === key)) this.q.push({ key, place: place || '', it: null, fig, ent }); return key; }, // (its key: CAST_LOOKC.get(key) once made)
  run(ms) { const end = performance.now() + ms;
    while (this.q.length && performance.now() < end) { const j = this.q[0]; if (!j.it && CAST_LOOKC.has(j.key)) { this.q.shift(); continue; }
      _castPlace = j.place; let done; try { if (!j.it) j.it = castLookSteps(j.fig, j.ent, j.key); done = j.it.next().done; } catch (e) { console.warn('cast ahead', e); done = true; } finally { _castPlace = null; }
      if (done) this.q.shift(); }
    return this.q.length; },
  clear() { this.q.length = 0; },
};
// ── the figure ──
class CastFigure extends Figure {
  constructor(build, opts) {
    super(build, { ...opts, weapon: opts.weapon ?? 'none' }); this.kind = opts.cast; this.castOpts = opts.castOpts; this.eye.material.color.set(opts.eyes || '#5ac8ff'); this.castMat = castMaterial(); this.castMat.uniforms.uRim.value.set(opts.rim || '#efe8d8'); if (opts.cast === 'townsfolk') { const u = this.castMat.uniforms; u.uBandLo.value = 0.72; u.uBandHi.value = 0.94; this.castMat._rimK = 0.7; u.uRimI.value = 0.7; } // (the townsfolk's line under the heroes', so the heroes lead; HQ's reset, 2026-11-06)
    for (const m of [this.torso, this.pelvis, this.head, this.neckM, this.uaR, this.faR, this.uaL, this.faL, this.thR, this.shR, this.thL, this.shL, this.handR, this.handL, this.footR, this.footL]) { m.visible = false; m.userData.castHidden = true; }
    this.body = null; // (built at the first update: the entity's own scale is known only then)
    this.bindPose = opts.bindPose; castTools(this, opts.tools || opts.cast); this.vseed = (opts.castOpts && opts.castOpts.vseed) || (CastFigure.n = (CastFigure.n || 0) + 1) * 7919; // (an enemy's own dice: the order it was made in)
  }
  // one build per look (the seamless lane, 2026-11-04, measured on the PC: entering Chapter 5 froze 9-15 s, each of the road's 519 spending
  // ~41 ms here, and a big place's first frame was mostly this: the Long Streets 503 of 628 ms): a person's body is fixed by its kind, its
  // options (a seed, a trade), its rig, scale and stance, the district and (an enemy's) own dice, so the geometry, the bind and what the gate
  // reads are made once per look and shared; each figure keeps its own material, skeleton and bones
  build0(ent) {
    const key = castLookKey(this, ent); let C = CAST_LOOKC.get(key); if (C) CAST_LOOKC.hits++; else C = castRun(castLookSteps(this, ent, key));
    this.flip = C.flip; this.sections = C.sections; this.height = C.height; this.place(C, ent);
  }
  // a look's body on this figure: its own skeleton and bones over the shared geometry, the persona hooked on its own animator
  place(L, ent) {
    let geo = L.geo;
    if (this.bindPose && L.handPropsAt < geo.index.count) { // same skinned clothes, with the civilian's hands free to fight
      if (!L.freeHands) { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); g.setDrawRange(0, L.handPropsAt); g.boundingSphere = geo.boundingSphere; L.freeHands = g; }
      geo = L.freeHands;
    }
    const bones = CAST_SKIN_BONES.map(() => new THREE.Bone()), mesh = new THREE.SkinnedMesh(geo, this.castMat); mesh.frustumCulled = false; mesh.userData.shared = true; mesh.bind(new THREE.Skeleton(bones, L.inv.map((m) => m.clone())), new THREE.Matrix4());
    for (const bn of bones) bn.matrixAutoUpdate = false;
    this.group.add(mesh); this.body = mesh; this.bones = bones; this.verts = L.verts;
    if (L.persona && !(typeof Enemy !== 'undefined' && ent instanceof Enemy)) { this.persona = L.persona; castPersona(this, ent); }
  }
  dispose() { if (this.body && this.body.userData.shared) this.group.remove(this.body); super.dispose(); } // (the shared body stays the look's: the next of that look reuses it)
  update(J, ent) {
    if (this.farHid) { this.group.visible = true; this.farHid = false; } // (last frame's far tier: back, and decided again below)
    super.update(J, ent); if (!this.body) this.build0(ent);
    for (let i = 0; i < CAST_SKIN_BONES.length; i++) castBoneMatrix(J, CAST_SKIN_BONES[i], this.flip, this.bones[i].matrixWorld, ent.anim.pose);
    const s = ent.scale || 1; this.eye.position.copy(J.head).addScaledVector(J.faceF, this.build.headR * s * 1.18 * 0.98).addScaledVector(_U, 0.01 * s).addScaledVector(J.cRt, 0.03 * s); this.eye.scale.setScalar(s * 0.8); // (on the plain head's face: the taken's eye, blue)
    if (this.persona && this.persona.umbrella) castUmbrella(this, J, ent); castDropsTick();
    if (!CastFar.warmed) CastFar.warm(this);
    if (!this.baking && this.group.visible && CastFar.take(this, ent)) { this.group.visible = false; this.farHid = true; }
  }
  setVisible(v) { this.farHid = false; super.setVisible(v); } // (a scene's own hiding wins over the far tier's)
  setRim(c, i) { super.setRim(c, i); this.castMat.uniforms.uRim.value.set(c); if (i !== undefined) this.castMat.uniforms.uRimI.value = i * (this.castMat._rimK || 1); }
  setHit(v) { super.setHit(v); this.castMat.uniforms.uHit.value = v; }
  setVein(v, t) { super.setVein(v, t); this.castMat.uniforms.uVein.value = v; this.castMat.uniforms.uVeinT.value = t; }
  setHeadVisible(v) { super.setHeadVisible(v); this.head.visible = false; if (this.neckM) this.neckM.visible = false; }
}
const Cast = {
  // a person of the story as an actor: { build, scale, x, y, z, yaw, stancePose, anim, J, fig } (a scene poses it: solveRig, fig.update)
  // (opts.y: where it stands, or opts.fromY: the ground found below that height; indoors World.groundAt from the sky is the roof: the
  // prologue lane's chapel pews, 2026-11-07, guests on the roof at 10.8 m)
  person(who, x = 0, z = 0, yaw = 0, opts = {}) { const P = who === 'townsfolk' ? castTownsfolk(opts.seed || 1, opts) : CAST_PEOPLE[who], b = BUILD[P.build], pose = A[P.stance];
    const e = { who, build: b, scale: P.scale, x, y: opts.y !== undefined ? opts.y : World.groundAt(x, z, opts.fromY), z, yaw, vx: 0, vz: 0, time: 0, stancePose: pose, anim: { pose: copyPose(pose) }, J: newJoints() };
    e.scale = P.scale; e.fig = new CastFigure(b, { cast: who, castOpts: { seed: opts.seed || 1, trade: opts.trade, district: opts.district, age: opts.age, wear: opts.wear }, rim: opts.rim || '#efe8d8', eyes: opts.eyes || '#e8e0d8' }); e.base = copyPose(pose); e.draw = () => { copyPose(e.base, e.anim.pose); if (e.fig.persona) castPersonaOn(e.anim.pose, e, e.fig.persona); solveRig(e, e.J); e.fig.update(e.J, e); }; e.draw(); return e; }, // (the persona on a fresh copy of the stance each draw)
  // a look built into the cache ahead of its first frame, with no figure (the seamless lane, 2026-11-05: Chapter 5's road spent 925 ms in
  // build0 on the frame after the hop): the same key Cast.person's figure will ask for in that place, so its build0 is a hit. who and opts
  // as Cast.person's (seed, trade, district, age, wear); place the campaign place it will stand in. Not the enemies (their dice are the
  // order they were made in). Queued on CastAhead and the queue moved on by WARM_MS (the cast lane, 2026-11-09: built in one go it was 22-37 ms
  // a look under load, the prologue lane's measure); whoever warms keeps calling Cast.ahead() each frame until it says 0. now: built before
  // it returns (a check, a cut that needs it this frame). Returns true when the look is new (queued or built), false when it was already there
  warm(who, opts = {}, place = null, now = false) { const P = who === 'townsfolk' ? castTownsfolk(opts.seed || 1, opts) : CAST_PEOPLE[who]; if (!P) return false;
    const key = CastAhead.push(who, opts, place === null ? castPlaceNow() : place || ''); if (!key || CAST_LOOKC.has(key)) return false;
    if (now) { const i = CastAhead.q.findIndex((j) => j.key === key), j = i >= 0 && CastAhead.q.splice(i, 1)[0]; if (j) { _castPlace = j.place; try { if (j.it) while (!j.it.next().done); else castRun(castLookSteps(j.fig, j.ent, j.key)); } finally { _castPlace = null; } } } else CastAhead.run(this.WARM_MS);
    return true; },
  WARM_MS: 4,
  // the warmed looks' queue moved on a slice (WARM_MS); how many are left
  ahead() { return CastAhead.q.length ? CastAhead.run(this.WARM_MS) : 0; },
  // a small group with a relation, where a lane stands it (HQ's reset, 2026-11-06: a crowd spread evenly, each alone, read as extras; Fan Ho's
  // one figure against the light, Inside's crowds of one intent): 'talk' (two facing, open to the front, one talking with a hand), 'family'
  // (two adults and a child between them), 'queue' (n, opts.n, in a line behind x, z, facing yaw), 'smoker' (one alone, the ember), 'kerb'
  // (one sat on a 0.2 m kerb), 'pair' (two side by side). Cast.person actors (the lane draws each, e.draw(), and walks them at
  // e.fig.persona.pace); the seeds from opts.seed up, so a group is the same people every time; opts as Cast.person's (district, trade, rim)
  // (its pose drawn once as it is made, out of the far tier: made at a cut with the camera far away, that one draw hid the group for good
  // when the lane drew it no more; the prologue lane, 2026-11-07)
  group(kind, x, z, yaw = 0, opts = {}) { let sd = opts.seed || 1; const out = [], fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), o0 = { ...opts, n: undefined };
    const next = (ok) => { for (let i = 0; i < 600; i++) { const W = castTownsfolk(sd, o0); sd++; if (!ok || ok(W)) return sd - 1; } return sd - 1; };
    const add = (dx, dz, yw, seed, o = {}, pose = null) => { const p = Cast.person('townsfolk', x + rx * dx + fx * dz, z + rz * dx + fz * dz, yw, { ...o0, ...o, seed }); if (pose) { p.base = copyPose(pose); p.fig.baking = true; try { p.draw(); } finally { p.fig.baking = false; } } out.push(p); return p; };
    const adult = (W) => W.age === 'adult' || W.age === 'middle';
    if (kind === 'talk') { add(-0.55, 0, yaw + Math.PI / 2 - 0.3, next(), {}, A.CAST_TALK); add(0.55, 0, yaw - Math.PI / 2 + 0.3, next()); }
    else if (kind === 'family') { const a = next((W) => adult(W) && W.fem), b = next((W) => adult(W) && !W.fem); add(-0.5, 0, yaw, a); add(0, -0.05, yaw, next(), { age: 'child' }); add(0.5, 0, yaw, b); }
    else if (kind === 'queue') { const n = opts.n || 4; for (let i = 0; i < n; i++) { const j = castRng(sd * 7 + i)(); add((j - 0.5) * 0.24, -i * 0.78, yaw + (j - 0.5) * 0.3, next()); } }
    else if (kind === 'smoker') add(0, 0, yaw, next((W) => W.smoke));
    else if (kind === 'kerb') add(0, 0, yaw, next(), {}, A.CAST_KERB);
    else if (kind === 'pair') { add(-0.32, 0, yaw, next()); add(0.32, 0, yaw, next()); }
    return out; },
  // a story person's own cast body for a scene's walker (the garage's regulars): its build, scale and stance, or null with the option off
  actor(id) { if (!Variant.is('cast', 'B')) return null; if (id === 'hal') return { build: 'hal', scale: 1.45, stance: 'CAST_REST' }; return CAST_PEOPLE[id] || null; },
  // a place's own seed for its i-th person (the same i in two places is two people)
  local(i, place) { const p = place !== undefined ? place || '' : castPlaceNow(); let h = 2166136261; for (let k = 0; k < p.length; k++) h = Math.imul(h ^ p.charCodeAt(k), 16777619) >>> 0; return 1 + ((Math.imul(i + 1, 2654435761) ^ h) >>> 0) % 99991; },
  // a far crowd's looks (the club's mezzanines and floor's edge, a scene's own instanced crowd): n of a place's people baked into far-tier
  // silhouettes (ink, at rest), each an InstancedMesh of cap slots the scene places and bobs itself (setMatrixAt, count; add it to the scene,
  // dispose it after). About 4 ms a look, at once: call it on entering, not on a frame of play
  crowd(n, o = {}) { const out = []; for (let i = 0; i < n; i++) { const p = Cast.person('townsfolk', 0, -400, 0, { seed: Cast.local((o.seed0 || 200) + i), trade: o.trade }), K = CastFar.make(CastFar.bake(p.fig, p), p.fig, o.cap || 16);
      K.w.array.fill(0.5); K.w.needsUpdate = true; K.mesh.count = 0; K.mesh.userData.castFar = false; p.fig.setVisible(false); p.fig.dispose(); out.push(K.mesh); } return out; },
  // which figure an enemy of this config wears: the cast's when the option is on and it has a person (cfg.cast), else today's
  resident(w) { const f = w.fig; return f instanceof CastFigure ? { who: f.kind, ...f.castOpts } : null; },
  take(w, opts) {
    if (!TOMBAUGH_WORKERS) return Enemies.spawn(w.kind, w.x, w.z, { ...opts, spawn: 'none' });
    const resident = this.resident(w), type = resident ? (resident.trade === 'reactor' ? 'brute' : 'ronin') : w.kind;
    return Enemies.spawn(type, w.x, w.z, { ...opts, spawn: 'none', resident, y: w.y });
  },
  takenConfig(cfg, type, resident) {
    if (!TOMBAUGH_WORKERS || !resident) return cfg;
    const { who, ...opts } = resident, P = who === 'townsfolk' ? castTownsfolk(opts.seed || 1, opts) : CAST_PEOPLE[who];
    if (!P) return cfg;
    const unarmed = opts.trade !== 'dock' && opts.trade !== 'reactor';
    return { ...cfg, build: P.build, scale: P.scale, cast: who, castOpts: opts, bindPose: A[P.stance], unarmed,
      tools: unarmed ? null : CAST_ENEMY[type], weapon: unarmed ? 'none' : cfg.weapon, smear: unarmed ? false : cfg.smear };
  },
  kind(cfg, type) { const k = cfg.cast || CAST_ENEMY[type]; return Variant.is('cast', 'B') && k && CAST[k] ? (CAST_SLICE ? 'taken' : k) : null; }, // (the club slice: every enemy the Taken shade)
  figure(build, opts, cfg, type) { const k = this.kind(cfg, type), k0 = k === 'taken' ? cfg.cast || CAST_ENEMY[type] : k; return k ? new CastFigure(build, { ...opts, cast: k, castOpts: cfg.castOpts, bindPose: cfg.bindPose || opts.bindPose, tools: cfg.tools || (k0 !== k ? k0 : undefined), weapon: CAST_WEAPON[cfg.tools || k0] ?? opts.weapon, accessories: (opts.accessories || []).filter((a) => a === 'servo') }) : new Figure(build, opts); },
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
// a far shape's key: a townsperson by their seed and trade (their own scale rides the instance: CS-191's variety), anyone else by kind and scale
function castFarKey(fig, ent) { const o = fig.castOpts || {}; return fig.kind + '|' + (fig.kind === 'townsfolk' ? (o.seed || 1) + (o.trade ? '|' + o.trade : '') + (o.age ? '|' + o.age : '') + (o.wear ? '|' + JSON.stringify(o.wear) : '') : (ent.scale || 1).toFixed(2)); }
const CastFar = {
  kinds: {}, sc: new THREE.Vector3(1, 1, 1), m: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), yAx: new THREE.Vector3(0, 1, 0),
  off: false, bakeMs: 0, // (off: every far person on its own body again: the harness's before and after)
  take(fig, ent) {
    if (this.off || !Variant.is('cast', 'B') || (typeof Enemy !== 'undefined' && ent instanceof Enemy) || !R.camera) return false;
    const c = R.camera.position, dx = ent.x - c.x, dz = ent.z - c.z, far = ent.farAt || CAST_FAR; if (dx * dx + dz * dz < far * far) return false; // (ent.farAt: a person's own reach, nearer for a still crowd: Chapter 5's road, CS-030)
    const key = castFarKey(fig, ent);
    let K = this.kinds[key]; if (!K) { if (this.baked) return false; this.baked = true; const t0 = performance.now(); // (one shape baked a frame, about 4 ms: the rest on their bodies till their turn)
      K = this.kinds[key] = this.make(this.bake(fig, ent), fig); K.s0 = ent.scale || 1; this.bakeMs += performance.now() - t0; }
    if (K.n >= K.cap) this.grow(K);
    const s = ent.scale || 1, legK = (fig.build.th + fig.build.sh) / 0.96, mv = clamp01(Math.hypot(ent.vx || 0, ent.vz || 0) / (s * legK) / 0.6);
    this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.sc.setScalar(s / (K.s0 || s))); K.mesh.setMatrixAt(K.n, this.m);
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
    const u = fig.castMat.uniforms; return Lit.shader(WGPU.Looks.farInk('#08070c', u.uRim.value, (u.uRimI ? u.uRimI.value : 1) * 0.35)); // (js/webgpu/looks.js)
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
    if (this.off || !Variant.is('cast', 'B') || !R.camera || ent.farPin) return !!ent.farPin; const key = castFarKey(fig, ent);
    let K = this.kinds[key]; if (!K) { const t0 = performance.now(); K = this.kinds[key] = this.make(this.bake(fig, ent), fig); K.s0 = ent.scale || 1; this.bakeMs += performance.now() - t0; } // (no one-a-frame guard here: a still crowd's looks are baked on its first frame, so none of it is left on its full body; the seamless lane, 2026-11-04)
    const Q = K.pin || (K.pin = Object.assign(this.make(K.geo.clone(), fig), { list: [], dirty: true, s0: K.s0 })); Q.list.push(ent); Q.dirty = true; ent.farPin = Q; fig.group.visible = false; fig.farHid = true; return true;
  },
  unpin(fig, ent) { const Q = ent.farPin; if (!Q) return; Q.list.splice(Q.list.indexOf(ent), 1); Q.dirty = true; ent.farPin = null; },
  // a pinned one moved or turned: only its own slot written again (a crowd closing in steps a few of each shape every frame)
  pinMove(ent) { const Q = ent.farPin; if (!Q) return; if (!Q.dirty) (Q.moved || (Q.moved = new Set())).add(ent); },
  pinFlush(Q) {
    if (!Q.dirty && Q.moved && Q.moved.size) { for (const ent of Q.moved) { const i = Q.list.indexOf(ent); if (i < 0) continue; this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.sc.setScalar((ent.scale || 1) / (Q.s0 || ent.scale || 1))); Q.mesh.setMatrixAt(i, this.m); } Q.moved.clear(); Q.mesh.instanceMatrix.needsUpdate = true; return; }
    if (!Q.dirty) return; Q.dirty = false; if (Q.moved) Q.moved.clear(); while (Q.list.length > Q.cap) this.grow(Q);
    Q.list.forEach((ent, i) => { this.q.setFromAxisAngle(this.yAx, ent.yaw || 0); this.m.compose(this.v.set(ent.x, ent.y || 0, ent.z), this.q, this.sc.setScalar((ent.scale || 1) / (Q.s0 || ent.scale || 1))); Q.mesh.setMatrixAt(i, this.m); Q.w.array[i] = 0.5; });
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
