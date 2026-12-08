// ─── Counterstance · the prologue: from New Game to the chapel doors (CS-030, 2026-10-10) ─────────────────────────────────────────────
// The user, 2026-10-10: "I want to begin setting up the intro section, the first half an hour of the story mode. You click new game, what
// then?"; then, of the plan (Storyboard.md, "Title Screen" and "Opening Montage"): "I like all your suggestions, let's get building, I am
// very curious how we pull these cutscenes off".
// How they're pulled off: a memory is a short scene you play, never one you watch. You move your own child; the camera is a composed shot
// that follows (rule 5 is about the player's view in a fight: there is none here, and the fight at 14 keeps the game's own camera); a moment
// that takes the controller is a few seconds and Esc skips the whole memory. The robot at 14 is a real fight on the real Player, so the
// first parry is the one parry (rule 1). Co-op: each player is their own child in every memory, the children's places cross the link, and
// the next memory starts when both are done.
// The order: the two windows (who you main) → birth → first steps → ages 6-8 → 14-15 → 18-19 → the proposal → the wedding → the chapel
// doors open on Chapel Square at 23:57 and the campaign takes over (campaign.js). Behind Settings → Story prologue until it's whole (rule 15).
'use strict';

// ── the children: the heroes' own bodies (dress.js), younger ───────────────────────────────────────────────────────────────────────────
// k: how young (1 a toddler, 0 grown): shorter legs and arms, narrower shoulders, a bigger head, and none of the grown body's shape (her bust
// and hips, his chest: the forms and the rows' lobes scaled out); s: the whole body's size. Heads into height: ~6 at 7, ~7 at 15.
// The newborn and the toddler are babies, built as babies (BabyFigure below)
// the age each memory's grown children are, for the bodies made ahead of its cut (Prologue.ahead)
// the wedding's guests in the pews (the cast lane's Cast.group, 2026-11-07: a crowd of one-offs reads as extras, a pair or a family reads as
// people who came together): [kind, x off the aisle, the row's z, seed], standing as a church stands for the two coming in (sat, the pews'
// 1.2 m backs hid everyone, the parents too), turned to the aisle to watch them pass; the back rows left empty (23:41, a small wedding late
// at night, the rest out on the square)
const WED_GUESTS = [['pair', -4.2, 18, 401], ['family', 5, 18, 431], ['family', -5.2, 26, 461], ['pair', 3.6, 26, 491], ['pair', -3.4, 30, 521], ['family', 5, 30, 551]];
const wedGuests = (X, fn) => { for (const [k, dx, z, seed] of WED_GUESTS) fn(Cast.group(k, X + dx, z + TownArt.CHAPEL.dz, Math.PI + (dx < 0 ? -0.55 : 0.55), { seed, wear: 'best' })); };
// the looks those groups will ask for, without a body: Cast.group's own seed picks, recorded through a stand-in Cast.person
const wedLooks = () => { const out = [], p0 = Cast.person; Cast.person = (who, x, z, yaw, o) => { out.push([who, o]); return { draw() {} }; }; try { wedGuests(-21, () => {}); } finally { Cast.person = p0; } return out; };
const AHEAD_AGE = { vending: 'child', robot: 'teen', walk: 'adult', proposal: 'adult', wedding: 'adult' };
const KID_AGES = {
  baby: { k: 1, s: 0.44, walk: 0, baby: true }, toddler: { k: 1, s: 0.6, walk: 0.55, baby: true }, child: { k: 0.8, s: 0.7, walk: 1.5, run: 3.4 },
  teen: { k: 0.4, s: 0.93, walk: 1.6, run: 5 }, adult: { k: 0, s: 1, walk: 1.5, run: 5 },
};
function kidBuild(base, k) {
  if (!k) return base;
  const L = 1 - 0.2 * k, A = 1 - 0.12 * k;
  return { ...base, hipH: base.hipH * L, th: base.th * L, sh: base.sh * L, torso: base.torso * (1 - 0.06 * k), ua: base.ua * A, fa: base.fa * A, sw: base.sw * (1 - 0.18 * k), headR: base.headR * (1 + 0.55 * k), neck: base.neck * (1 - 0.3 * k), hipW: (base.hipW || 0.1) * (1 - 0.15 * k), r: { ...base.r } };
}
function kidShape(S, k) { // the suit's torso (suitShape's rows): a child's, straight from the hips to the chest
  const R0 = S.torsoRows, waist = (R0.find((r) => r[0] >= 0.3) || R0[0])[1];
  const rows = R0.map((r) => { const q = r.slice(); q[4] *= 1 - k; q[5] *= 1 - 0.8 * k; if (q[0] < 0.3 && q[0] > -0.15) q[1] = lerp(q[1], Math.min(q[1], waist * 1.1), 0.7 * k); return q; });
  if (R0.form) { const F = R0.form; rows.form = { ...F, bust: { ...F.bust, d: F.bust.d * (1 - k) }, glutes: { ...F.glutes, d: F.glutes.d * (1 - 0.8 * k) } }; }
  return { ...S, torsoRows: rows };
}
function kidFigure(hero, k) { // (suitShape wrapped for this one build, so dress.js stays as approved: the grown bodies never see it)
  const H = HEROES[hero] || HEROES.vee, b = kidBuild(H.build || BUILD.player, k), real = suitShape;
  if (k > 0) suitShape = (who, bb, L) => kidShape(real(who, bb, L), k);
  try { return { fig: H.look ? new HeroFigure(b, H.look, { rim: H.rim, weapon: 'none', accessories: [] }) : new Figure(b, { rim: H.rim, weapon: 'none' }), build: b }; } finally { suitShape = real; }
}

// ── the babies: their own bodies on the same rig (2026-11-04, the user: "Babies still look like sized down versions of our characters....
// which baby has hair this long", FB-1214). A baby is not a small adult, and a grown body squeezed into one tore (her shoulders, his
// athletic chest) and kept a grown face's long oval; so the newborn and the toddler are built as what they are, on the rig the memories
// already pose (the same joints: kidPose and the birth's holds unchanged). The head a quarter of the height, round, the cranium over a
// small face with full cheeks; no neck to speak of; a soft egg of a body, the belly forward; short fat limbs, round at every joint (the
// hands reach the hips), mitten hands, oval feet; the heroes' black and their own rim, two small glints for eyes. No grown hair: the
// newborn bare, the toddler with the seed of each one's own (his cowlick of points, her sprout tied on top). Shapes for the pencil to draw:
// every form a clean round silhouette against the next (pencil.js reads the shapes' edges from depth). Sizes from the growth charts: a
// newborn about 52 cm and four heads tall, a one-year-old about 76 cm and 4.3 (dev/scenarios/kid-sheet.js measures them) ──
const BABY_BUILD = {
  baby: { hipH: 0.4, th: 0.2, sh: 0.18, torso: 0.37, neck: 0.03, headR: 0.162, ua: 0.17, fa: 0.15, sw: 0.115, hipW: 0.07, blade: 0, hilt: 0, r: { torsoW: 0.17, torsoD: 0.155, ua: 0.064, fa: 0.056, th: 0.098, sh: 0.074, neck: 0.06 } },
  toddler: { hipH: 0.48, th: 0.24, sh: 0.22, torso: 0.39, neck: 0.035, headR: 0.168, ua: 0.19, fa: 0.17, sw: 0.12, hipW: 0.075, blade: 0, hilt: 0, r: { torsoW: 0.165, torsoD: 0.15, ua: 0.06, fa: 0.052, th: 0.092, sh: 0.07, neck: 0.06 } },
};
// the two apart from the first frame (HQ, 2026-11-04: "Two identical babies lose the story"): him a little bigger and rounder, her smaller
const BABY_OF = { clyde: { len: 1.05, girth: 1.09 }, vee: { len: 0.96, girth: 0.96 } };
function babyBuild(hero, age) { const B = BABY_BUILD[age], k = BABY_OF[hero] || BABY_OF.vee, out = { r: {} }; for (const [key, v] of Object.entries(B)) if (key !== 'r') out[key] = typeof v === 'number' ? v * k.len : v; for (const [key, v] of Object.entries(B.r)) out.r[key] = v * k.girth * (key === 'torsoW' || key === 'torsoD' ? 1.03 : 1); return out; }
function babyHeadGeometry() { // a sphere filled out to a baby's: the cranium full and a little long behind, the face below its middle, cheeks, a small chin
  const g = new THREE.SphereGeometry(1, 40, 30), p = g.attributes.position, v = new V3(), n = new V3(), bump = (x, y, z, cx, cy, cz, w) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (w * w));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); let { x, y, z } = v;
    const low = sstep(0.15, -0.9, y); x *= 1 - 0.1 * low; z *= 1 - 0.06 * low + (z < 0 ? 0.1 * sstep(0.2, 0.9, y) : 0); y *= 0.94;
    const ch = 0.12 * (bump(x, y, z, 0.5, -0.38, 0.62, 0.32) + bump(x, y, z, -0.5, -0.38, 0.62, 0.32)); // (the cheeks, full)
    v.set(x, y, z); n.copy(v).normalize(); v.addScaledVector(n, ch); if (v.y < -0.75) v.y = -0.75 + (v.y + 0.75) * 0.6; // (the chin's underside flattened toward the throat)
    p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function babyLimbGeometry(r0, r1, len) { // a fat sausage along +Y about its middle: full in the middle, rounded at each end (the joints' balls fill the gaps)
  const prof = [new THREE.Vector2(0, -len / 2 - r0 * 0.6)]; for (let i = 0; i <= 12; i++) { const u = i / 12; prof.push(new THREE.Vector2(lerp(r0, r1, u) * (1 + 0.12 * Math.sin(Math.PI * u)), (u - 0.5) * len)); }
  prof.push(new THREE.Vector2(0, len / 2 + r1 * 0.6)); return new THREE.LatheGeometry(prof, 20);
}
const _kz = new V3(), _kv = new V3(), _kw = new V3(), _ka = new V3(), _kb = new V3(), _kc = new V3(), _kq = new THREE.Quaternion(), _ke = new THREE.Euler(), _km = new THREE.Matrix4();
class BabyFigure {
  constructor(hero, age) {
    const H = HEROES[hero] || HEROES.vee, b = this.build = babyBuild(hero, age), r = b.r, he = hero === 'clyde', D = H.look || {};
    this.group = new THREE.Group(); this.mats = []; this.ropes = []; this.lastPos = null; R.actors.add(this.group);
    const T = (hex, o) => { const m = makeShadow(hex, o); if (m.uniforms.uRim) m.uniforms.uRim.value.set(H.rim || '#efe8d8'); this.mats.push(m); return m; };
    const suit = this.mSuit = T(he ? '#15161b' : '#17151a', { rimK: 1.1 }); this.mHead = suit;
    const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; this.group.add(m); return m; };
    this.headM = mesh(babyHeadGeometry(), suit);
    // the body: an egg, widest at the belly, the belly forward, the shoulders soft and narrow (a lathe along +Y from 0 at the hips to 1)
    { const prof = []; for (let i = 0; i <= 16; i++) { const u = i / 16, w = 0.58 + 0.42 * Math.exp(-(((u - 0.3) / 0.33) ** 2)) - 0.2 * sstep(0.62, 1, u); prof.push(new THREE.Vector2(Math.max(0.001, w * (i === 0 || i === 16 ? 0.4 : 1)), u)); }
      const g = new THREE.LatheGeometry(prof, 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (z > 0) p.setZ(i, z * (1 + 0.4 * Math.exp(-(((y - 0.3) / 0.2) ** 2)))); } g.computeVertexNormals(); this.torso = mesh(g, suit); }
    this.limbs = [['shR', 'elR', r.ua, r.fa * 1.05, b.ua], ['elR', 'haR', r.fa, r.fa * 0.86, b.fa], ['shL', 'elL', r.ua, r.fa * 1.05, b.ua], ['elL', 'haL', r.fa, r.fa * 0.86, b.fa],
      ['hpR', 'knR', r.th, r.sh * 1.05, b.th], ['knR', 'ftR', r.sh, r.sh * 0.82, b.sh], ['hpL', 'knL', r.th, r.sh * 1.05, b.th], ['knL', 'ftL', r.sh, r.sh * 0.82, b.sh]].map(([a, z, r0, r1, len]) => ({ a, z, len, rr: [r0, r1], m: mesh(babyLimbGeometry(r0, r1, len), suit) }));
    const ring = new THREE.TorusGeometry(1, 0.11, 6, 22); this.creases = [];
    for (const L of this.limbs) { const leg = L.a.startsWith('hp') || L.a.startsWith('kn'), upper = L.a.startsWith('hp') || L.a.startsWith('sh'), [r0, r1] = L.rr;
      for (const u of leg ? (upper ? [0.42, 0.72] : [0.9]) : (upper ? [0.55] : [0.86])) this.creases.push({ L, u, rr: lerp(r0, r1, u) * (1 + 0.12 * Math.sin(Math.PI * u)) * 0.98, m: mesh(ring, suit) }); }
    // no neck (HQ, 2026-11-05: "a doll's ball head on a stick ... the chin rests on a soft chest fold, and the head sinks into the shoulders"):
    // a soft fold over the chest's top, as wide as the shoulders, full under the jaw in front, that the head sinks into
    this.neckFold = mesh(new THREE.SphereGeometry(1, 20, 14), suit);
    const ball = new THREE.SphereGeometry(1, 16, 12); this.joints = [['elR', r.fa], ['elL', r.fa], ['knR', r.sh * 1.05], ['knL', r.sh * 1.05], ['shR', r.ua * 1.02], ['shL', r.ua * 1.02], ['hpR', r.th * 0.98], ['hpL', r.th * 0.98]].map(([j, rr]) => ({ j, rr, m: mesh(ball, suit) }));
    this.hands = ['haR', 'haL'].map((j) => ({ j, m: mesh(ball, suit) })); this.feet = ['ftR', 'ftL'].map((j) => ({ j, m: mesh(ball, suit) }));
    // the eyes: two small glints a little below the head's middle, wide apart (a baby's), warm
    const eg = new THREE.SphereGeometry(1, 10, 8), em = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe8cc').multiplyScalar(0.8), fog: true }); this.eyes = [1, -1].map((sx) => ({ sx, m: mesh(eg, em) })); this.eyeMat = em;
    // the seed of the grown hair, on the toddler only: his cowlick of points, her sprout tied on top
    this.tufts = []; { const hm = this.mHair = T(D.hair || '#17110f', { rimK: 0.45 }), cone = new THREE.ConeGeometry(1, 1, 8), k = age === 'toddler' ? 1 : 0.6; // (the newborn has the seed already, smaller)
      for (const [x, z, tilt, len, w] of he ? [[0.05, -0.1, 0.5, 0.42, 0.13], [-0.08, -0.16, 0.7, 0.36, 0.11], [0.12, -0.22, 0.85, 0.3, 0.1]] : [[0, 0.05, 0.12, 0.3, 0.12]]) this.tufts.push({ x, z, tilt, len: len * k, w: w * k, m: mesh(cone, hm) });
      if (!he) this.tufts.push({ x: 0, z: 0.05, tilt: 0.12, len: 0.05, w: 0.07, tie: true, m: mesh(new THREE.TorusGeometry(1, 0.35, 6, 14), suit) }); }
  }
  setVisible(v) { this.group.visible = v; }
  update(J, ent) {
    const b = this.build, r = b.r, s = ent.scale || 1, hr = b.headR * s;
    _ka.copy(J.torsoUp); _kb.copy(J.cRt).addScaledVector(_ka, -J.cRt.dot(_ka)).normalize(); _kc.crossVectors(_kb, _ka); _km.makeBasis(_kb, _ka, _kc);
    this.torso.quaternion.setFromRotationMatrix(_km); this.torso.position.copy(J.hip).addScaledVector(J.torsoUp, -0.09 * s); this.torso.scale.set(r.torsoW * s, (b.torso + 0.1) * s, r.torsoD * s);
    // the head low on the shoulders, facing where the head looks (the rig's faceF), its top up the body's
    _km.lookAt(_kz.set(0, 0, 0), _kv.copy(J.faceF).negate(), J.torsoUp); this.headM.quaternion.setFromRotationMatrix(_km); this.headM.position.copy(J.head).addScaledVector(J.torsoUp, -0.55 * hr).addScaledVector(J.faceF, 0.16 * hr); this.headM.scale.setScalar(hr); // (forward and low, into the shoulders)
    { const top = _kw.copy(J.hip).addScaledVector(J.torsoUp, (b.torso - 0.02) * s), hb = _kv.copy(this.headM.position).addScaledVector(J.torsoUp, -0.62 * hr);
      this.neckFold.quaternion.copy(this.torso.quaternion); this.neckFold.position.lerpVectors(top, hb, 0.35); this.neckFold.scale.set(r.torsoW * 0.8 * s, Math.max(0.5 * hr, top.distanceTo(hb) * 0.7), r.torsoD * 0.8 * s); }
    for (const L of this.limbs) { placeBetween(L.m, J[L.a], J[L.z]); const d = J[L.a].distanceTo(J[L.z]); L.m.scale.set(s, d / L.len, s); }
    for (const q of this.joints) { q.m.position.copy(J[q.j]); q.m.scale.setScalar(q.rr * s); }
    for (const c of this.creases) { const A = J[c.L.a], Z = J[c.L.z]; c.m.position.lerpVectors(A, Z, c.u); _kv.subVectors(Z, A).normalize(); c.m.quaternion.setFromUnitVectors(_kz.set(0, 0, 1), _kv); c.m.scale.set(c.rr * s, c.rr * s, c.rr * s * 1.4); }
    for (const h of this.hands) { h.m.position.copy(J[h.j]); h.m.scale.setScalar(r.fa * 1.25 * s); }
    for (const f of this.feet) { f.m.position.copy(J[f.j]); f.m.position.y += r.sh * 0.55 * s; f.m.quaternion.setFromUnitVectors(_kz.set(0, 0, 1), J.F); f.m.scale.set(r.sh * 1.05 * s, r.sh * 0.48 * s, r.sh * 1.75 * s); } // (flat paddles)
    const hq = this.headM.quaternion, c = this.headM.position;
    for (const e of this.eyes) { e.m.position.copy(c).add(_kv.set(e.sx * 0.38, -0.18, 0.86).applyQuaternion(hq).multiplyScalar(hr)); e.m.scale.setScalar(0.085 * hr); }
    for (const t of this.tufts) { _kv.set(t.x, 0.9, t.z).normalize(); t.m.position.copy(c).add(_kw.copy(_kv).multiplyScalar(t.tie ? 1.02 : 0.97).applyQuaternion(hq).multiplyScalar(hr)); t.m.quaternion.copy(hq).multiply(_kq.setFromEuler(_ke.set(-t.tilt, 0, t.x * 2)));
      if (t.tie) { t.m.position.add(_kw.set(0, 0.08 * hr, 0).applyQuaternion(hq)); t.m.scale.setScalar(t.w * hr); t.m.rotateX(Math.PI / 2); } else { t.m.translateY(t.len * hr * 0.4); t.m.scale.set(t.w * hr * 1.3, t.len * hr * 1.4, t.w * hr * 1.3); } }
  }
  dispose() { R.actors.remove(this.group); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const m of this.mats) { const i = inkMats.indexOf(m); if (i >= 0) inkMats.splice(i, 1); m.dispose(); } this.eyeMat.dispose(); }
}

// a child's body at rest and walking: arms that hang and swing (no sword stance), a toddler's arms up for balance, the head turned to look
const _kp = basePose();
function kidPose(e, out) {
  copyPose(_kp, out);
  if (e.act && e.act(e, out) !== false) return out; // a memory's own pose (sitting, drawing, prying, kneeling, the fall)
  const b = e.build, s = e.scale, legK = (b.th + b.sh) / 0.96, v = Math.hypot(e.vx, e.vz) / (s * legK), mv = clamp01(v / 0.6), tod = e.age === 'toddler';
  const hang = -0.05 - (b.ua + b.fa) * 0.93, sw = Math.cos(e.runPhase), run = clamp01((v - 2) / 4);
  if (v > 0.05) { const g = gaitAt(v), R = footAt(e.runPhase, g), L = footAt(e.runPhase + Math.PI, g); out.fRz = R[0] * legK; out.fRy = R[1] * legK; out.fLz = L[0] * legK; out.fLy = L[1] * legK; out.hy = g.hy * legK + g.bob * legK * Math.abs(Math.sin(e.runPhase)); out.yaw = Math.sin(e.runPhase) * 0.12 * mv; out.cYaw = -out.yaw * 1.2; }
  else { out.fRz = 0.02; out.fLz = -0.02; out.hy = -0.005 * Math.sin(e.time * 1.7); }
  out.fRx = (tod ? 0.13 : 0.1) * legK; out.fLx = -out.fRx;
  if (e.fig instanceof BabyFigure) { out.fRx = 0.2 * legK; out.fLx = -out.fRx; out.hy = (out.hy || 0) - 0.07 * legK; } // (a baby's legs bowed: the feet wide, the hips low, so the knees bend out)
  out.rR = b.sw + 0.04; out.aR = 1.38 + (0.42 + 0.5 * run) * sw * mv; out.yR = hang + 0.1 * run; out.rL = b.sw + 0.04; out.aL = -1.38 + (0.42 + 0.5 * run) * sw * mv; out.yL = hang + 0.1 * run;
  out.lean = 0.04 + 0.22 * run;
  if (tod) { // a toddler: arms up and out for balance, a wide stance, the whole body rocking over each foot, leaning into the walk
    out.rR = out.rL = b.sw + (b.ua + b.fa) * 0.72; out.aR = 1.3; out.aL = -1.3; out.yR = out.yL = -0.14 + 0.04 * Math.sin(e.time * 5); out.roll = Math.sin(e.runPhase) * 0.16 * mv + e.sway; out.lean = 0.1 + 0.16 * mv + e.sway * 0.5; out.hy -= 0.03;
  }
  if (e.post) e.post(e, out); // a hold that keeps the walk's legs and takes only the arms or the head (a hand reaching, a tool carried)
  if (e.lookAt) { const L = e.lookAt, dy = L.y - (e.y + (b.hipH + b.torso + b.neck) * s), dh = Math.hypot(L.x - e.x, L.z - e.z); out.hdY = clamp(wrapAngle(Math.atan2(L.x - e.x, L.z - e.z) - e.yaw - out.yaw - out.cYaw), -1.1, 1.1); out.hdP = clamp(-Math.atan2(dy, dh), -0.7, 0.7); }
  return out;
}

class Kid {
  constructor(hero, age, o = {}) {
    const A = KID_AGES[age]; Object.assign(this, { hero, age, k: A.k, scale: A.s, walk: A.walk, run: A.run || A.walk, x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, vx: 0, vz: 0, time: 0, runPhase: 0, sway: 0, act: null, post: null, lookAt: null, bounds: o.bounds || null, world: !!o.world, net: null });
    if (A.baby) { this.fig = new BabyFigure(hero, age); this.build = this.fig.build; } else { const { fig, build } = kidFigure(hero, A.k); this.fig = fig; this.build = build; } // (a baby's own body; the older children the heroes', younger)
    this.anim = new Animator(); this.J = newJoints(); this.anim.setProc(kidPose, 0.001); this.anim.update(0, this); solveRig(this, this.J);
  }
  // move toward a wanted velocity (world xz, m/s), with the body's own acceleration; collide with the set's bounds or the town
  step(dt, wx, wz, acc = 6) {
    this.vx = damp(this.vx, wx, acc, dt); this.vz = damp(this.vz, wz, acc, dt);
    let nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    if (this.bounds) { const B = this.bounds; nx = clamp(nx, B[0], B[1]); nz = clamp(nz, B[2], B[3]); }
    if (this.world) {
      const hy = this.y + 0.35;
      if (World.solidAt(nx, hy, this.z)) { nx = this.x; this.vx = 0; }
      if (World.solidAt(nx, hy, nz)) { nz = this.z; this.vz = 0; }
      const g = World.groundAt(nx, nz, this.y + 0.45); this.y = g > -50 ? g : this.y;
    }
    this.x = nx; this.z = nz;
    const v = Math.hypot(this.vx, this.vz);
    if (v > 0.08) this.yaw += wrapAngle(Math.atan2(this.vx, this.vz) - this.yaw) * (1 - Math.exp(-10 * dt));
    if (v > 0.03) this.runPhase += gaitRate(v / (this.scale * (this.build.th + this.build.sh) / 0.96)) * dt;
  }
  face(x, z, dt, k = 8) { this.yaw += wrapAngle(Math.atan2(x - this.x, z - this.z) - this.yaw) * (1 - Math.exp(-k * dt)); }
  // the pose animates and solves every frame; the body (a full approved hero's, the solo stand-in's: 1.0 ms of Pod Row's 1.2 ms over the Long
  // Streets on the phone, the playthrough 2026-10-29, off-screen 97% of the walk) is rebuilt only while the camera can see it (rule 8: nothing
  // skipped in time, its cloth's speed reset when it comes back into view). Kid.cull = false for a script's own cameras
  update(dt) {
    this.time += dt; this.anim.update(dt, this); solveRig(this, this.J); if (!Kid.ff && (!Kid.cull || kidSeen(this))) this.fig.update(this.J, this); else this.fig.lastPos = null;
    if (this.k > 0 && this.fig.ropes) for (const r of this.fig.ropes) if (r.band || r.strap) { r.tube.mesh.visible = false; if (r.clip) r.clip.visible = false; if (r.tab) r.tab.visible = false; } // (a child's clothes: no grown straps and ties trailing on the floor)
  }
  head() { return this.J.head; }
  dispose() { this.fig.dispose(); }
}
Kid.cull = true;
// (while a memory is fast-forwarded under black, Prologue.sim: the bodies' poses and joints run every step, their meshes only on the first
// frame shown; the join drew every body's skin and cloth for seconds nobody sees, the wedding's 2.5 s 200 ms at its cut, 2026-11-07)
Kid.ff = false;
const _kidFr = new THREE.Frustum(), _kidM = new THREE.Matrix4(), _kidS = new THREE.Sphere();
function kidSeen(k) { const c = R.camera; c.updateMatrixWorld(); _kidM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); _kidFr.setFromProjectionMatrix(_kidM); _kidS.center.set(k.x, (k.y || 0) + 0.9 * (k.scale || 1), k.z); _kidS.radius = 1.6 * (k.scale || 1); return _kidFr.intersectsSphere(_kidS); } // (a generous sphere: the camera's last frame, and the cloth and the blade reach past the body)

// a grown figure for the parents, the priest and the townsfolk in a memory: Tombaugh's own people (cast.js), each a seeded person of their own
// (2026-11-04, the user: "The characters around also look extremely generic", FB-1214; they were the old capsule mannequins in five builds).
// A family is the same people from the birth to the wedding: each role's seed is the first from its own start that gives that role (a
// woman or a man, of that age), so his mother is always his mother. Each has a build, a height, clothes, hair, a stance and the cast's own
// small life when still (castPersonaOn: the weight shifting, a look round); the priest is the cast's priest. The eyes never the taken's blue
const FOLK = { mom: [true, ['young', 'adult']], dad: [false, ['adult', 'middle']], granma: [true, ['old']], granpa: [false, ['old']], guest: [null, ['young', 'adult', 'middle', 'old']] };
// the two families are drawn first and in one fixed order, each seed used once, so the same eight people come back in every memory and on
// every play, whichever memory asks first; an age is matched only where cast.js gives its people one (2026-11-05: not yet on main)
const _folkSeeds = {}, _folkUsed = new Set(); let _folkDrawn = false;
function folkSeed(key) { // key: 'clyde.mom', 'vee.granpa' ... (the family, the role)
  if (!_folkDrawn) { _folkDrawn = true; for (const fam of ['clyde', 'vee']) for (const role of ['mom', 'dad', 'granma', 'granpa']) folkSeed(fam + '.' + role); }
  if (_folkSeeds[key]) return _folkSeeds[key]; const [fam, role] = key.split('.'), [fem, ages] = FOLK[role] || FOLK.guest; let s = 101; for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) % 9973; const s0 = s;
  for (let n = 0; n < 4000; n++, s++) { const p = castTownsfolk(s); if (!_folkUsed.has(s) && (fem === null || p.fem === fem) && (!p.age || ages.includes(p.age)) && !p.hoodUp && !p.hat && !p.cap && !p.bag && ['tee', 'jacket', 'coat', 'longcoat'].includes(p.top) && p.legs !== 'coveralls' && p.legs !== 'cargo') { _folkUsed.add(s); return (_folkSeeds[key] = s); } } // (dressed for a family's day, HQ 2026-11-04: no hats indoors, no work clothes, no bags; a wardrobe per occasion asked of cast.js)
  while (_folkUsed.has(s0 + n)) n++; _folkUsed.add(s0 + n); return (_folkSeeds[key] = s0 + n); }
// what each one wears for the day (HQ, 2026-11-04: "home clothes at the birth and the first steps, their best at the wedding, no work hats
// indoors"): cast.js's wardrobe on the seed's own person (castTownsfolk's o.wear: the face, build and stance stay the seed's)
function folkWear(seed, fem, occasion) {
  if (occasion === 'best') return { top: fem ? (seed % 2 ? 'longcoat' : 'coat') : (seed % 3 ? 'coat' : 'jacket'), legs: fem && seed % 3 === 0 ? 'skirt' : 'trousers', hat: null, bag: null, hoodUp: false };
  return { top: ['tee', 'hoodie', 'jacket'][seed % 3], legs: 'trousers', hat: null, bag: null, hoodUp: false };
}
class Extra {
  constructor(who, o = {}) {
    Object.assign(this, { x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, scale: o.scale || 1, time: 0, vx: 0, vz: 0, runPhase: 0, stancePose: A.CAST_REST });
    this.anim = new Animator(); this.J = newJoints();
    // (o.fig: a body its caller made, worn as it is, so no old figure is built to be thrown away: the club's 12 dancers built and disposed
    // one each, about 5 of the 11 ms of Club.enter on the club's first frame; the seamless lane, 2026-11-08)
    if (o.fig) { this.build = BUILD[who] || BUILD.player; this.fig = o.fig; }
    else if (who === 'priest') { this.build = BUILD.priest; this.fig = new CastFigure(this.build, { cast: 'priest', rim: o.rim || '#efe8d8', eyes: '#e8e0d8', weapon: 'none' }); }
    else if (typeof CastFigure !== 'undefined' && who.includes('.')) { const seed = folkSeed(who), P = castTownsfolk(seed); P.seed = seed; this.build = BUILD[P.build] || BUILD.player; this.scale = o.scale || P.scale; this.folk = P;
      this.fig = new CastFigure(this.build, { cast: 'townsfolk', castOpts: { seed, district: o.district || 'home', wear: folkWear(seed, P.fem, o.wear || 'home') }, rim: o.rim || '#efe8d8', eyes: '#e8e0d8', weapon: 'none' }); }
    else { this.build = BUILD[who] || BUILD.player; this.fig = new Figure(this.build, { rim: o.rim || '#efe8d8', weapon: 'none', accessories: o.acc || [] }); }
    this.hold(o.pose || PD({ rR: 0.24, aR: 80, yR: -0.52, rL: 0.24, aL: -80, yL: -0.52 }));
  }
  hold(p, blend = 0.001) { this.anim.setProc((e, out) => copyPose(p, out), blend); }
  update(dt) { this.time += dt; this.anim.update(dt, this); solveRig(this, this.J); if (Kid.ff) this.fig.lastPos = null; else this.fig.update(this.J, this); }
  dispose() { this.fig.dispose(); }
}

// ── the overlay: the date stamped like a log line, the implant's boot log, a prompt, a line of dialogue, the fade ──────────────────────
// where the game takes them at the chapel doors (Prologue.finish, doors()): you, the stand-in beside you (NightWalk's 0.9, 0.6), facing the square
// (in co-op the guest's own is the spot beside: the host's on the doors' spot, the two never on one)
const WED_OUT = { get me() { const C = TownArt.CHAPEL; return [C.aisle + 1.5, C.door[1] + 3.5]; }, get other() { const C = TownArt.CHAPEL; return [C.aisle + 2.4, C.door[1] + 4.1]; }, get yaw() { return TownArt.CHAPEL.outYaw; }, F() { return new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }, mine() { return Net.connected && Net.guest_ ? this.other : this.me; } };
const ProUI = {
  el: null,
  make() {
    if (this.el) return this.el;
    const el = document.createElement('div'); el.id = 'pro-ui';
    el.innerHTML = '<div class="pu-fade"></div><div class="pu-bar t"></div><div class="pu-bar b"></div><pre class="pu-boot"></pre><div class="pu-stamp"></div><div class="pu-line"></div><div class="pu-prompt"></div><div class="pu-pick"><span class="l"></span><span class="r"></span></div><div class="pu-wait"></div><div class="pu-skip"></div>';
    const st = document.createElement('style');
    st.textContent = `#pro-ui{position:fixed;inset:0;pointer-events:none;z-index:6;display:none;color:#f4efe4;font:13px/1.6 "Chivo Mono",ui-monospace,Menlo,monospace;letter-spacing:.05em}#pro-ui.on{display:block}
      #pro-ui .pu-fade{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .9s}
      #pro-ui .pu-bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s}#pro-ui .pu-bar.t{top:0}#pro-ui .pu-bar.b{bottom:0}#pro-ui.lb .pu-bar{height:9vh}
      #pro-ui .pu-boot{position:absolute;left:max(6vw,16px);top:14vh;margin:0;white-space:pre;font-size:12px;text-shadow:0 0 6px rgba(255,255,255,.4)}
      #pro-ui .pu-stamp{position:absolute;left:max(4vw,16px);bottom:12vh;color:#ffb65c;opacity:0;transition:opacity .8s;font-size:12px;letter-spacing:.14em}#pro-ui .pu-stamp.on{opacity:.9}
      #pro-ui .pu-line{position:absolute;left:50%;bottom:16vh;transform:translateX(-50%);width:min(640px,88vw);text-align:center;font-size:15px;text-shadow:0 2px 6px #000;opacity:0;transition:opacity .4s}#pro-ui .pu-line.on{opacity:1}
      #pro-ui .pu-prompt{position:absolute;left:50%;bottom:9vh;transform:translateX(-50%);color:#ffd9a0;font-size:12px;letter-spacing:.16em;opacity:0;transition:opacity .3s}#pro-ui .pu-prompt.on{opacity:.95}
      #pro-ui .pu-pick{position:absolute;left:0;right:0;top:66vh;display:flex;justify-content:space-around;font-size:14px;letter-spacing:.12em;opacity:0;transition:opacity .6s}#pro-ui .pu-pick.on{opacity:1}
      #pro-ui .pu-pick span{padding:4px 10px;color:rgba(244,239,228,.45);transition:color .2s}#pro-ui .pu-pick span.sel{color:#ffd9a0;text-shadow:0 0 8px rgba(255,182,92,.6)}#pro-ui .pu-pick span.taken{color:rgba(244,239,228,.18);text-decoration:line-through}
      #pro-ui .pu-wait{position:absolute;right:max(4vw,16px);top:4vh;font-size:11px;color:rgba(244,239,228,.55)}
      #pro-ui .pu-skip{position:absolute;right:max(3vw,16px);bottom:3vh;font-size:11px;color:rgba(244,239,228,.3);letter-spacing:.12em}
      #pro-ui.paper{color:#2a2622}#pro-ui.paper .pu-fade,#pro-ui.paper .pu-bar{background:#f6f3ec}#pro-ui.paper .pu-stamp,#pro-ui.paper .pu-prompt{color:#9a4a16}#pro-ui.paper .pu-boot,#pro-ui.paper .pu-line{text-shadow:none}#pro-ui.paper .pu-skip,#pro-ui.paper .pu-wait{color:rgba(42,38,34,.4)}#pro-ui.paper .pu-pick span{color:rgba(42,38,34,.5);text-shadow:none}#pro-ui.paper .pu-pick span.sel{color:#9a4a16;text-shadow:none}#pro-ui.paper .pu-pick span.taken{color:rgba(42,38,34,.2)}`;
      // (.paper: while the montage is drawn on the sheet (js/pencil.js), the frame is paper: the fade and the bars take its colour, the text its ink)
    document.head.appendChild(st); document.body.appendChild(el); this.el = el; return el;
  },
  q(c) { return this.make().querySelector(c); },
  show(on) { this.make().classList.toggle('on', on); },
  fade(k) { this.q('.pu-fade').style.opacity = k; },
  letterbox(on) { this.make().classList.toggle('lb', on); },
  set(c, text, on = !!text) { if (c === '.pu-prompt' && text && Prologue.live && Prologue.montage && Prologue.M && Descent.SLOTS[Prologue.M.def.id]) { text = ''; on = false; } const e = this.q(c); if (e.textContent !== text) e.textContent = text || ''; e.classList.toggle('on', on); }, // (a watched montage never shows a memory's prompt, not even the frame it's set on: the playthrough's #12)
  boot(text) { const e = this.q('.pu-boot'); if (e.textContent !== text) e.textContent = text; },
};

// ── the sets: rooms built far above the town, closed, so nothing outside shows; the rest are the town's own places (TOMBAUGH) ──────────
const SetKit = {
  mat: {}, lit(color) { return this.mat[color] || (this.mat[color] = Lit.track(new THREE.MeshBasicMaterial({ color }), 'color')); },
  solid(color) { return this.mat['s' + color] || (this.mat['s' + color] = new THREE.MeshLambertMaterial({ color })); },
  box(M, w, h, d, mat, x, y, z, ry = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(M.O.x + x, M.O.y + y, M.O.z + z); m.rotation.y = ry; M.root.add(m); return m; },
  room(M, w, h, d, wall = '#0b090d', floor = '#120f14') { const r = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: wall, side: THREE.BackSide })); r.position.set(M.O.x, M.O.y + h / 2, M.O.z); M.root.add(r); this.box(M, w, 0.02, d, new THREE.MeshBasicMaterial({ color: floor }), 0, 0.001, 0); },
};

// ── the memories' places, from our map (dev/maps/tombaugh-places.js; the user, 2026-10-15: "be creative ... beautifully crafted stylized
// simplicity"): not the campaign's sets, each place one idea in Pod Row's own grammar (pods, portholes, strung lamps), black shapes against
// a little very bright light, the Heart on every skyline where it stands on the map. Built at the memory's origin (M.O), no lights (a light
// added mid-scene recompiles every lit material: cinematics.md §5), basic and lambert materials the game already compiled ──
const Place = {
  rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; },
  add(M, m, x, y, z, ry = 0) { m.position.set(M.O.x + x, M.O.y + y, M.O.z + z); m.rotation.y = ry; M.root.add(m); return m; },
  sky(c, k = 1) { return new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), fog: false }); }, // (the skyline: far, so outside the fog)
  floor(M, w, d, x, z, color = '#0d0e12') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), SetKit.solid(color)); m.rotation.x = -Math.PI / 2; m.position.set(M.O.x + x, M.O.y + 0.002, M.O.z + z); M.root.add(m); return m; },
  // a stack of pods (Pod Row's houses: capsules on their sides), a lit porthole on some, warm or the odd cyan
  pods(M, x, z, n, r, ry = 0, lit = 0.45, face = 1) { const dark = SetKit.solid('#0b0c10'), darker = SetKit.solid('#07080a');
    for (let k = 0; k < n; k++) { const rr = 1.5 - k * 0.1, len = 3 + r() * 1.8, y = 1.55 + k * 2.9, px = x + (r() - 0.5) * 0.7, m = new THREE.Mesh(new THREE.CapsuleGeometry(rr, len, 4, 16), r() < 0.5 ? dark : darker); m.rotation.set(0, ry + (r() - 0.5) * 0.25, Math.PI / 2); m.position.set(M.O.x + px, M.O.y + y, M.O.z + z); M.root.add(m);
      if (r() < lit) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.32 + r() * 0.2, 24), SetKit.lit(r() < 0.85 ? '#ffc888' : '#7adae6')); const nx = Math.sin(ry + (face < 0 ? Math.PI : 0)), nz = Math.cos(ry + (face < 0 ? Math.PI : 0)), along = (r() - 0.5) * len * 0.7;
        p.position.set(M.O.x + px + nx * (rr + 0.03) + Math.cos(ry) * along, M.O.y + y, M.O.z + z + nz * (rr + 0.03) - Math.sin(ry) * along); p.rotation.y = ry + (face < 0 ? Math.PI : 0); M.root.add(p); } } },
  // lamps strung across a street on a sagging cable
  string(M, x0, x1, z, y, sag = 1.2, n = 3, col = '#ffcf86') { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new V3(M.O.x + lerp(x0, x1, u), M.O.y + y - sag * Math.sin(Math.PI * u), M.O.z + z)); }
    M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1c1d22' })));
    for (let i = 1; i <= n; i++) { const p = pts[Math.round(i / (n + 1) * 20)], l = glowSprite(col, 0.8, 0.85); l.position.copy(p).add(new V3(0, -0.22, 0)); M.root.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), SetKit.lit(col)); b.position.copy(l.position); M.root.add(b); } },
  // the Heart on the skyline: the reactor's crag, its radiators lit amber, the beacon on top (cheated near and small: a skyline, not a survey)
  heart(M, x, z, h = 240) { const crag = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.1, h * 0.24, h, 7, 1), this.sky('#050506')); this.add(M, crag, x, h / 2 - 30, z, 0.4);
    for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(h * 0.012, h * 0.2, h * 0.07), this.sky('#ff7a2a', 0.85)); this.add(M, f, x - h * 0.16, h * 0.58, z - h * 0.2 + i * h * 0.065, 0.4); }
    const beam = glowSprite('#fff1dc', h * 0.12, 1); this.add(M, beam, x, h - 24, z); const halo = glowSprite('#ffb65c', h * 1.4, 0.32); this.add(M, halo, x, h * 0.7, z);
    for (const m of [beam, halo]) m.material.fog = false; return crag; },
  // the dome overhead (every quarter of Tombaugh is under glass): its ribs, faint, catching the town's light; and the black sky through it
  dome(M, x, z, R, y0 = -20) { const mat = new THREE.LineBasicMaterial({ color: new THREE.Color('#8a96b4').multiplyScalar(0.22), fog: false });
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, pts = []; for (let j = 0; j <= 32; j++) { const t = j / 32 * Math.PI; pts.push(new V3(M.O.x + x + Math.cos(t) * R * Math.cos(a), M.O.y + y0 + Math.sin(t) * R, M.O.z + z + Math.cos(t) * R * Math.sin(a))); } M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat)); }
    for (const e of [0.35, 0.62, 0.84]) { const pts = []; for (let j = 0; j <= 64; j++) { const t = j / 64 * TAU; pts.push(new V3(M.O.x + x + Math.cos(t) * R * Math.cos(e * Math.PI / 2), M.O.y + y0 + R * Math.sin(e * Math.PI / 2), M.O.z + z + Math.sin(t) * R * Math.cos(e * Math.PI / 2))); } M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat)); } },
  horizon(M, x, z, col = '#3a2a22', R = 1000) { const g = new THREE.SphereGeometry(R, 32, 16), p = g.attributes.position, c = [], C = new THREE.Color(col), K = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const e = p.getY(i) / R, k = e < -0.02 ? 0 : Math.exp(-Math.max(0, e) * 9); K.copy(C).multiplyScalar(k); c.push(K.r, K.g, K.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -5; return this.add(M, m, x, 0, z); },
  // a pool of light on the ground under a lamp (no light: an additive disc, bright at its heart)
  pool(M, x, z, rad, col = '#ffcf86', k = 0.5) { const sm = glowSprite(col, 1, k).material, m = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2, rad * 2), new THREE.MeshBasicMaterial({ map: sm.map, color: sm.color, opacity: k, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; return this.add(M, m, x, 0.02, z); },
  stars(M, x, z, R = 600, n = 900) { const r = this.rnd(31), pos = [], col = [], C = new THREE.Color();
    for (let i = 0; i < n; i++) { const u = 0.08 + r() * 0.92, a = r() * TAU, s = Math.sqrt(1 - u * u), m = Math.pow(r(), 3); pos.push(M.O.x + x + s * Math.cos(a) * R, M.O.y + u * R, M.O.z + z + s * Math.sin(a) * R); C.setRGB(0.85 + 0.15 * r(), 0.86, 0.95 - 0.25 * r()).multiplyScalar(0.25 + 0.75 * m); col.push(C.r, C.g, C.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6 * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); st.frustumCulled = false; M.root.add(st); return st; },
  // a sign: letters on a dark board, lit or dead (a dead sign's tubes still catch a little light)
  sign(M, text, w, h, x, y, z, ry, col = '#ffc779', lit = 1) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(c.height * 0.72)}px sans-serif`; g.lineWidth = c.height * 0.05; g.strokeStyle = lit ? col : '#7a6a62'; if (!lit) g.lineWidth = c.height * 0.08; g.strokeText(text, c.width / 2, c.height * 0.54, c.width * 0.96); if (lit) { g.fillStyle = col; g.globalAlpha = 0.25 * lit; g.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.96); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? Lit.track(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'color') : new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide })); return this.add(M, m, x, y, z, ry); }, // (a dead sign is lit only by what spills on it: HQ, 2026-10-25)
  // a market stall: a counter, a lit awning's underside, goods on the shelf, a hanging bulb
  stall(M, x, z, ry, col, r) { const g = new THREE.Group(); g.position.set(M.O.x + x, M.O.y, M.O.z + z); g.rotation.y = ry; M.root.add(g); const dark = SetKit.solid('#101116');
    const back = new THREE.Mesh(new THREE.BoxGeometry(3, 2.8, 0.2), dark); back.position.set(0, 1.4, -0.9); g.add(back); const counter = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 0.7), SetKit.solid('#16171d')); counter.position.set(0, 0.47, 0.2); g.add(counter);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.06), SetKit.lit(col)); glow.position.set(0, 0.96, 0.56); g.add(glow);
    const aw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 1.6), dark); aw.position.set(0, 2.55, 0.1); aw.rotation.x = 0.22; g.add(aw); const under = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.5), SetKit.lit(mixHex(col, '#000000', 0.55))); under.rotation.x = Math.PI / 2 + 0.22; under.position.set(0, 2.5, 0.1); g.add(under);
    for (let i = 0; i < 6; i++) if (r() < 0.75) { const s = 0.12 + r() * 0.14, b = new THREE.Mesh(new THREE.BoxGeometry(s, s * (0.8 + r()), s), r() < 0.4 ? SetKit.lit(mixHex(col, '#ffffff', 0.3)) : SetKit.solid('#2a2a30')); b.position.set(-1.1 + i * 0.44, 1.0 + s / 2, 0.1); g.add(b); }
    const bulb = glowSprite(col, 1.4, 0.7); bulb.position.set(0.6, 2.2, 0.5); g.add(bulb); return g; },
  // a heap of salvage: stripped pod shells, panels, a drum, tilted every way
  heap(M, x, z, s, r) { const mats = [SetKit.solid('#14151a'), SetKit.solid('#0c0d10'), SetKit.solid('#1b1a1e')];
    for (let i = 0; i < 9; i++) { const k = r(), m = new THREE.Mesh(k < 0.35 ? new THREE.CapsuleGeometry(0.5 * s, 1.2 * s, 3, 10) : k < 0.7 ? new THREE.BoxGeometry((0.6 + r()) * s, (0.3 + r() * 0.6) * s, (0.6 + r()) * s) : new THREE.CylinderGeometry(0.35 * s, 0.35 * s, 0.9 * s, 10), mats[i % 3]);
      const a = r() * TAU, d = r() * 1.6 * s; m.position.set(M.O.x + x + Math.cos(a) * d, M.O.y + (0.3 + r() * (1.6 - d * 0.6)) * s, M.O.z + z + Math.sin(a) * d); m.rotation.set(r() * 1.2, r() * TAU, r() * 1.2); M.root.add(m); } },
};

// ── the flow ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const Prologue = {
  live: false, i: -1, M: null, hero: null, partnerHero: null, waitOther: false, otherDone: -1, sendT: 0, other: null, skipHeld: 0,
  on() { return Settings.get('storyPrologue') !== false; }, // (on unless turned off: a fresh profile's New campaign plays it, 2026-10-31; Continue starts from a save, never here)
  // New Game: the windows first. In co-op the host starts it for both; a guest asks the host
  begin() {
    if (Net.guest_ && !Net.applying) { Net.send('ev', { t: 'pro', k: 'req' }); return; }
    if (Net.host_) Net.send('ev', { t: 'pro', k: 'begin' });
    this.start();
  },
  start(at) {
    Menu.close(); Sound.init(); this.live = true; this.i = -1; this.montage = Descent.on(); this.hero = null; this.partnerHero = null; this.otherDone = -1;
    Game.mode = 'prologue'; Game.state = 'cutscene'; Player.visible = false; Enemies.reset(); Threats.reset(); FX.reset();
    ProUI.show(true); ProUI.fade(1); ProUI.set('.pu-skip', `${Input.label('pause')} · SKIP THIS MEMORY`, true);
    if (this.keys) removeEventListener('keydown', this.keys, true); this.keys = (e) => { if (!this.live) return; if (e.code === 'Escape' && Game.state === 'cutscene') { e.preventDefault(); e.stopPropagation(); this.skipAt = performance.now(); this.skip(); } };
    addEventListener('keydown', this.keys, true);
    if (at === undefined) this.go(0);
  },
  // a partner arriving mid-prologue (the host's side): where we are, to the frame: the memory, its clock, the song's
  joined() { const M = this.M; if (!M || !this.live) return; Net.send('ev', { t: 'pro', k: 'at', i: this.i, mt: M.t, jt: M.f.joinT || 0, song: Descent.songT(), h: this.hero }); },
  // (the guest's side) the same memory, fast-forwarded to the host's clock under black; the song from the host's second
  joinAt(m) {
    if (!this.live) this.start(true); this.partnerHero = m.h || null; const mine = m.h === 'clyde' ? 'vee' : 'clyde'; this.hero = mine; Player.setHero(mine, true);
    if (m.i <= 0) { this.go(0); return; } this.go(m.i); const M = this.M; if (!M) return;
    // (fast-forwarded 6 ms a frame under the black (ffStep, from the Streamer's frame), the veil held (M.f.linking) till it has caught up with
    // the host's clock, which ran on meanwhile; in one go it was one frame of 23-86 ms joining early in a memory and 378 ms late in the
    // wedding: QA's New Game co-op guest frame of 408.8 ms; the seamless lane, 2026-11-08)
    this.ff = { M, m, t0: performance.now(), held: !!M.f.linking, n: 0 }; M.f.linking = true; this.ffStep(6);
  },
  ffStep(ms) { const F = this.ff; if (!F) return; const M = F.M, m = F.m; if (this.M !== M) { this.ff = null; return; }
    const goal = m.mt + (performance.now() - F.t0) / 1000, end = performance.now() + ms;
    while (M.t < goal && F.n++ < 60 * 90 && performance.now() < end) { if (this.montage) Descent.drive(M); this.sim(M, 1 / 60); }
    if (M.t < goal && F.n < 60 * 90) return; this.ff = null;
    if (this.montage && M.f.joinT !== undefined) M.f.joinT = m.jt; if (!F.held) M.f.linking = false;
    if (this.montage && m.song != null) { Descent.song(false, null, true); Descent.song(true, m.song + (performance.now() - F.t0) / 1000); } },
  // a memory's start: under black, the set built, the date stamped, then the picture fades up
  go(i) {
    this.leave(); this.i = i; const def = MEMORIES[i]; if (!def) return this.finish();
    const M = this.M = { def, t: 0, root: new THREE.Group(), O: new V3(0, 400, 0), kids: [], extras: [], done: false, doneT: 0, f: {} };
    R.scene.add(M.root); ProUI.fade(1); ProUI.set('.pu-line', ''); ProUI.set('.pu-prompt', ''); ProUI.boot(''); ProUI.set('.pu-stamp', '');
    Cam.cine = null; Game.state = 'cutscene'; Player.visible = false; Input.clear();
    if (def.place) { World.load(TOMBAUGH.find((p) => p.id === def.place)); }
    def.enter(M, this); if (this.montage) Descent.join(M, this); // (the montage: each memory joined at its key moment)
    { const nx = MEMORIES[i + 1], age = nx && AHEAD_AGE[nx.id]; this.aheadQ = age ? ['vee', 'clyde'].map((h) => [h, KID_AGES[age].k]) : []; this.aheadPlace = this.montage && nx && nx.place ? TOMBAUGH.find((p) => p.id === nx.place) : null; this.placeAsked = false; this.aheadLooks = nx && nx.id === 'wedding' && typeof Cast !== 'undefined' && Cast.group ? true : null; }
    if (def.stamp) setTimeout(() => { if (this.M === M) ProUI.set('.pu-stamp', def.stamp(this.hero || 'vee'), true); }, 400);
    if (this.montage && Descent.SLOTS[def.id]) this.link(M);
    setTimeout(() => { const up = () => { if (this.M !== M) return; if (M.f.linking) { setTimeout(up, 16); return; } ProUI.fade(0); }; up(); }, this.montage && Descent.SLOTS[def.id] ? 160 : def.fadeIn ?? 500); // (the veil lifts once the set's programs are linked: link)
    if (this.montage) Music.stop(0.3); if (def.id === 'birth' && this.montage) Descent.song(true); // (localhost: the opening's own song, js/descent.js)
    if (def.song && Music.playing !== def.song && !this.montage) Music.play(def.song); // (the same tune carries on between memories of one age)
  },
  // a memory's programs linked under the veil (HQ, 2026-11-07, QA: the vending's first frame drew 265 ms compiling 9 programs, and the birth's
  // portrait 1.1 s compiling 7 for the room behind the first shot, frustum culled till then): everything in the scene compiled at the cut into
  // the frame's own target (its key; the lights as the frame has them), the set and the children hidden and the veil held until each program
  // is linked (KHR_parallel_shader_compile: off the thread, polled, Descent.linked; 3 s at most), so no frame waits on a link
  link(M) { const r = R.renderer; if (!R.composer || M.f.linking) return; const rt = r.getRenderTarget(), mats = new Set(); r.setRenderTarget(R.composer.renderTarget1);
    try { for (const m of r.compile(R.scene, R.camera)) mats.add(m); } catch (e) { return; } finally { r.setRenderTarget(rt); }
    for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); } if (!mats.size) return;
    const hid = [M.root, ...M.kids.map((k) => k.fig.group || k.fig.root).filter(Boolean)].filter((o) => o.visible); for (const o of hid) o.visible = false; M.f.linking = true;
    const t1 = performance.now(), poll = () => { for (const m of mats) { const pg = r.properties.get(m).currentProgram; if (!pg || pg.isReady()) mats.delete(m); }
      if (mats.size && performance.now() - t1 < 3000 && this.M === M) { setTimeout(poll, 16); return; } for (const o of hid) o.visible = true; M.f.linking = false; }; poll(); },
  leave() {
    const M = this.M; if (!M) return; this.M = null; Descent.release(M);
    if (M.def.leave) M.def.leave(M, this);
    for (const k of M.kids) k.dispose(); for (const x of M.extras) x.dispose(); R.scene.remove(M.root);
    M.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    const gl = document.getElementById('gl'); gl.style.filter = ''; gl.style.transform = '';
    ProUI.letterbox(false);
  },
  kid(M, hero, age, o) { const k = new Kid(hero, age, o); M.kids.push(k); return k; },
  extra(M, build, o) { const x = new Extra(build, o); M.extras.push(x); return x; },
  // the other child: the partner's, driven by the link in co-op; the memory's own script in solo
  get coop() { return Net.connected; },
  otherHero() { return this.hero === 'clyde' ? 'vee' : 'clyde'; },
  // done: this player's part of the memory is over. Solo: on to the next. Co-op: wait for the partner, then the host moves both on
  done() {
    const M = this.M; if (!M || M.done) return; M.done = true; M.doneT = 0;
    if (!this.coop) return;
    Net.send('ev', { t: 'pro', k: 'done', i: this.i });
  },
  tick(dt) {
    if (!this.live) return;
    const M = this.M; if (!M) return;
    M.t += dt; if (Game.state === 'cutscene') Time.real += dt; // (the bodies' cloth and hair run on Time.real, which only a fight's tick moves)
    const mont = this.montage && Descent.SLOTS[M.def.id]; if (mont) Descent.drive(M);
    this.ahead();
    M.def.tick(M, dt, this);
    { const hud = document.getElementById('hud'); if (hud) hud.style.visibility = mont ? 'hidden' : ''; } // (a watched montage shows no HUD)
    // the skip on the pause press of any device (2026-11-04, the story lane: on a pad there was no skip and the label named a key the player
    // hasn't got): the label in the device's own words, the press taken here (Esc's own keydown above, which a pad never sends)
    if (Game.state === 'cutscene') { ProUI.set('.pu-skip', `${Input.label('pause')} · SKIP THIS MEMORY`, true); if (Input.take('pause', 0.3) && performance.now() - (this.skipAt || 0) > 400) { this.skipAt = performance.now(); this.skip(); return; } }
    if (mont) { ProUI.set('.pu-prompt', ''); if (Descent.due(M) && !(this.coop && Net.guest_)) { if (M.def.id === 'wedding') { this.fin(); this.finish(); } else { ProUI.fade(1); this.next(); } return; } } // (co-op: the host's clock cuts for both; a guest that gets there first holds its last frame for the host's 'go')
    for (const k of M.kids) k.update(dt);
    for (const x of M.extras) x.update(dt);
    if (Game.state === 'cutscene') { World.update(dt, 0.3); FX.update(dt, dt); FX.realTick(dt); Cam.update(dt, null); Music.update(); }
    if (M.def.song && !Music.playing && !this.montage) Music.play(M.def.song); // (the montage plays the song alone: this restarted the lullaby under it, 2026-10-13: "i still hear two sound tracks")
    if (typeof TownArt !== 'undefined' && World.layout && World.layout.kind === 'campaign') TownArt.tick(M.def.clock || 0);
    // the link: my child's place, ~15 times a second
    if (this.coop && M.me) { this.sendT -= dt; if (this.sendT <= 0) { this.sendT = 1 / 15; const k = M.me; Net.send('ev', { t: 'pro', k: 'kid', i: this.i, p: [+k.x.toFixed(3), +k.y.toFixed(3), +k.z.toFixed(3), +k.yaw.toFixed(3), +k.vx.toFixed(2), +k.vz.toFixed(2)], a: M.myAct || '' }); } }
    if (this.coop && M.other && M.other.net) { const n = M.other.net, o = M.other, kk = 1 - Math.exp(-12 * dt); o.x = lerp(o.x, n[0], kk); o.y = lerp(o.y, n[1], kk); o.z = lerp(o.z, n[2], kk); o.yaw += wrapAngle(n[3] - o.yaw) * kk; o.vx = n[4]; o.vz = n[5]; const v = Math.hypot(o.vx, o.vz); if (v > 0.03) o.runPhase += gaitRate(v / (o.scale * (o.build.th + o.build.sh) / 0.96)) * dt; }
    if (M.done && !mont) {
      M.doneT += dt;
      const both = !this.coop || this.otherDone >= this.i;
      ProUI.set('.pu-wait', this.coop && !both ? 'waiting for your partner…' : '', this.coop && !both);
      if (both && M.doneT > (M.def.tail ?? 1.2)) { ProUI.fade(1); if (M.doneT > (M.def.tail ?? 1.2) + 1) { if (!this.coop || Net.host_) { this.next(); } } }
    }
  },
  // the next memory's bodies made ahead (HQ, 2026-11-07, QA's first-hour run: "Each next memory is built at the veil's cut, and the build
  // outlasts the 0.18 s cover", the vending 755 ms, the robot's 753): each new age's body marched its head and made its skin in one go at the
  // cut, 0.3-0.7 s a body. Now, while a memory plays, the next one's ages are built dry, one a frame (DressAhead on: the cold head and
  // skin queued as steps, the dry body thrown away), and the steps run 4 ms a frame (js/dress.js); the cut's own build then finds them made
  ahead() { const Q = this.aheadQ; if (DressAhead.q.length) { DressAhead.run(4); return; }
    if (Q && Q.length) { const [h, k] = Q.shift(); DressAhead.on = true; try { kidFigure(h, k).fig.dispose(); } finally { DressAhead.on = false; } return; }
    // (the wedding's guests: each look built into the cast's cache a frame at a time, Cast.warm, so the cut's Cast.group only places them)
    const W = this.aheadLooks; if (W === true) { this.aheadLooks = wedLooks(); return; } if (W) { const L = W.shift(); if (L) Cast.warm(L[0], L[1], castPlaceNow()); else Cast.ahead(); if (!W.length && !CastAhead.q.length) this.aheadLooks = null; return; }
    // (then the next memory's place, the robot's yard or the wedding's chapel, built by the Streamer a slice a frame: World.load takes it at the
    // cut, js/streamer.js; it was 160 ms of each of those cuts)
    const P = this.aheadPlace; if (!P || typeof Streamer === 'undefined' || World.layout === P) return;
    if (!this.placeAsked) { this.placeAsked = true; Streamer.want(P, Campaign.clock); } if (Streamer.job) Streamer.slice(3); },
  sim(M, dt) { M.t += dt; Time.real += dt; Kid.ff = true; try { M.def.tick(M, dt, this); for (const k of M.kids) k.update(dt); for (const x of M.extras) x.update(dt); } finally { Kid.ff = false; } }, // (a memory's own clock, fast-forwarded under black: Descent.join)
  fin() { if (this.coop) Net.send('ev', { t: 'pro', k: 'fin' }); }, // (the montage is watched together: its end, or either player's skip, ends it on both)
  next() { const i = this.i + 1; if (this.coop && Net.host_) Net.send('ev', { t: 'pro', k: 'go', i, h: this.hero }); this.go(i); },
  // (in the montage, a skip skips the whole of it)
  skip() { const M = this.M; if (!M) return; if (this.montage && Descent.SLOTS[M.def.id]) { this.fin(); this.finish(true); return; } if (M.def.skip) M.def.skip(M, this); if (!M.done) this.done(); M.doneT = 99; },
  // the end of the montage: the chapel doors open on Chapel Square at 23:57, and the campaign takes over (no loading, the same set)
  finish(skipped = false) {
    Descent.song(false); { const hud = document.getElementById('hud'); if (hud) hud.style.visibility = ''; } this.aheadQ = []; this.aheadPlace = null; this.aheadLooks = null; DressAhead.q.length = 0;
    // (seam 1, the hand-over in place: the wedding walks them out to the doors' spot as the song ends; short of it when the clock ran out first,
    // you start where you stand, the camera as it was; the seamless lane, 2026-11-08)
    const W = !skipped && this.M && this.M.def.id === 'wedding' && this.M.me, O = W && !this.coop ? this.M.other : null, Y = WED_OUT.mine(), near = W && Math.hypot(W.x - Y[0], W.z - Y[1]) < 0.6, at = W && !near ? { x: W.x, z: W.z, yaw: W.yaw } : null;
    if (W) this.M.kids = this.M.kids.filter((k) => k !== W && k !== O); // (yours kept a frame, the other's for the night: below)
    this.leave(); this.live = false; removeEventListener('keydown', this.keys, true); ProUI.set('.pu-wait', ''); ProUI.set('.pu-skip', '', false);
    Player.visible = true; Player.scale = 1; if (this.hero) Player.setHero(this.hero, true);
    Campaign.start(null, null, true);
    const P = Player; P.x = at ? at.x : Y[0]; P.z = at ? at.z : Y[1]; P.yaw = at ? at.yaw : WED_OUT.yaw; Cam.yaw = P.yaw - Math.PI; Campaign.safe = { x: P.x, y: 0, z: P.z };
    // (the guest: the host's entry, arriving after its 'fin', would put it at the square's start; it stays where its own walk ended, the camera as is)
    if (W && Net.connected && Net.guest_) { const k = { x: P.x, z: P.z, yaw: P.yaw, cy: Cam.yaw, cp: Cam.pos.clone(), cl: Cam.look.clone() }, e0 = Campaign.enter;
      Campaign.enter = function () { Campaign.enter = e0; const r = e0.apply(this, arguments); Object.assign(Player, { x: k.x, z: k.z, yaw: k.yaw }); Cam.yaw = k.cy; Cam.pos.copy(k.cp); Cam.look.copy(k.cl); Campaign.safe = { x: k.x, y: 0, z: k.z }; return r; }; }
    if (!W) { Cam.look.set(P.x, 1.3, P.z); Cam.pos.set(P.x - Math.sin(P.yaw) * 4, 2.6, P.z - Math.cos(P.yaw) * 4); }
    // (the other's body goes on as the night's stand-in (NightWalk's: the same adult body, so nothing is built and nothing pops: a new one was 15 ms
    // and its first frame unposed); yours shows from the next frame, posed, the couple's own drawn on this one: drawn on its first frame it showed
    // unposed, and the frame between drew neither)
    if (W) { if (O && typeof NightWalk !== 'undefined') { NightWalk.leave(); O.vx = O.vz = 0; O.lookAt = null; O.anim.setProc((e, out) => { kidPose(e, out); NightWalk.pose(e, out); return out; }, 0.001); NightWalk.S = { serial: Campaign.entry, held: false, mate: O }; }
      P.visible = false; const t0 = Campaign.tick; Campaign.tick = function () { Campaign.tick = t0; W.dispose(); P.visible = true; return t0.apply(this, arguments); }; }
    setTimeout(() => { ProUI.fade(0); setTimeout(() => ProUI.show(false), 1000); }, 60);
    Music.stop(4);
    if (!skipped) this.doors(P); // (a skip lands straight in play)
  },
  // the chapel doors open (docs/FIRSTHOUR.md staging 6, HQ 2026-11-04): a composed shot held a breath, wider and higher behind the two of them,
  // the square, the lanterns on the chapel's wall and the Heart over the roofs ahead; then it glides home to the play camera (rule 5: a
  // composed shot that glides back, the player's yaw never turned). The player has the controls all along: a move releases it at once
  doors(P) {
    const F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), pos = new V3(P.x - F.x * 7.5, 3.8, P.z - F.z * 7.5), look = new V3(P.x + F.x * 14, 5.2, P.z + F.z * 14), t0 = performance.now(), cine = { menu: true, k: 1.2, pos, look, fovAdd: 6 };
    Cam.pos.copy(P).setY(2.6).addScaledVector(F, -4); Cam.cine = cine;
    const off = () => { if (Cam.cine === cine) Cam.cine = null; }, step = () => { if (Cam.cine !== cine) return; const st = Input.stick();
      if (Math.hypot(st[0], st[1]) > 0.25 || performance.now() - t0 > 2200 || Game.mode !== 'campaign') { off(); return; } requestAnimationFrame(step); };
    requestAnimationFrame(step); setTimeout(off, 2200); // (the held breath's end, whichever clock runs: a frame's, or the timer's alone)
  },
  // the link (net.js hands every 'pro' message here)
  net(m) {
    switch (m.k) {
      case 'req': if (Net.host_) this.begin(); break;
      case 'begin': if (Net.guest_) this.start(); break;
      case 'pick': this.partnerHero = m.h; if (this.M && this.M.def.onPick) this.M.def.onPick(this.M, m.h);
        if (Net.guest_ && this.hero === m.h && this.M && this.M.def.id !== 'windows') { const o = this.otherHero(); this.hero = o; Player.setHero(o, true); Net.send('ev', { t: 'pro', k: 'pick', h: o }); this.go(this.i); } // (the host's pick came late, the guest already past the windows on the same side: the host's stands, the guest's memory rebuilt on the other side)
        break;
      case 'kid': if (this.M && m.i === this.i && this.M.other) this.M.other.net = m.p, this.M.otherAct = m.a; break;
      case 'ev': if (this.M && m.i === this.i && this.M.def.onEv) this.M.def.onEv(this.M, m.n, m); break;
      case 'done': this.otherDone = Math.max(this.otherDone, m.i); break;
      case 'go': if (Net.guest_) { if (m.h && (this.hero === m.h || !this.hero)) { const o = m.h === 'clyde' ? 'vee' : 'clyde'; this.hero = o; this.partnerHero = m.h; Player.setHero(o, true); } this.go(m.i); } break; // (the host's hero rides every cut: the guest is always the other child, however the picks crossed)
      case 'at': if (Net.guest_) this.joinAt(m); break;
      case 'fin': if (this.live && this.montage) this.finish(); break;
    }
  },
  ev(name, o = {}) { if (this.coop) Net.send('ev', { t: 'pro', k: 'ev', i: this.i, n: name, ...o }); },
};


// ── the prologue's own sounds (rule 9: a sound for every action, all synthesized): small, soft, a child's world ───────────────────────
// Played into the sfx bus (Sound.uiOut, so volume and mute apply), or the music's if that hook isn't there.
const ProSound = {
  nz: null,
  // (the watched montage plays under the song alone: its little synth sounds were "cartoonish", 2026-10-13)
  out() { const c = Sound.ctx; if (!c || c instanceof OfflineAudioContext || !Sound.started) return null; if (Prologue.montage && Prologue.M && Descent.SLOTS[Prologue.M.def.id]) return null; return Sound.uiOut ? Sound.uiOut() : Sound.musicIn(); },
  noise(c) { if (this.nz && this.nz.c === c) return this.nz.b; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nz = { c, b }; return b; },
  env(c, dest, t, a, peak, d) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(dest); return g; },
  tone(c, dest, t, f, d, peak, type = 'sine', f2 = 0, a = 0.004) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(this.env(c, dest, t, a, peak, d)); o.start(t); o.stop(t + a + d + 0.05); },
  hiss(c, dest, t, d, peak, type, f, q = 1, f2 = 0, a = 0.004) { const s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = this.noise(c); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q; s.connect(fl); fl.connect(this.env(c, dest, t, a, peak, d)); s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05); },
  S: {
    heart(c, o, t) { for (const [dt, k] of [[0, 1], [0.21, 0.7]]) { ProSound.tone(c, o, t + dt, 62, 0.16, 0.5 * k, 'sine', 40); ProSound.hiss(c, o, t + dt, 0.05, 0.05 * k, 'lowpass', 300); } },
    boot(c, o, t, n) { ProSound.tone(c, o, t, 1500 + 90 * n, 0.03, 0.05, 'square'); ProSound.tone(c, o, t + 0.035, 2200 + 90 * n, 0.02, 0.025, 'square'); },
    calib(c, o, t) { ProSound.tone(c, o, t, 523, 1.6, 0.09, 'sine', 0, 0.03); ProSound.tone(c, o, t + 0.12, 784, 1.8, 0.08, 'sine', 0, 0.03); ProSound.tone(c, o, t + 0.24, 1046, 2.2, 0.05, 'triangle', 0, 0.05); },
    pat(c, o, t, k) { ProSound.hiss(c, o, t, 0.035, 0.05 * k, 'lowpass', 900); ProSound.tone(c, o, t, 140, 0.05, 0.08 * k, 'sine', 90); },
    plop(c, o, t) { ProSound.tone(c, o, t, 110, 0.14, 0.22, 'sine', 55); ProSound.hiss(c, o, t, 0.09, 0.08, 'lowpass', 700); },
    thud(c, o, t) { ProSound.tone(c, o, t, 90, 0.22, 0.32, 'sine', 42); ProSound.hiss(c, o, t, 0.12, 0.12, 'lowpass', 600); ProSound.hiss(c, o, t + 0.02, 0.06, 0.04, 'bandpass', 1800, 2); },
    scribble(c, o, t) { ProSound.hiss(c, o, t, 0.05 + Math.random() * 0.04, 0.035, 'bandpass', 2400 + Math.random() * 1400, 3, 0, 0.01); },
    bleep(c, o, t) { const f = [880, 1175, 1318, 1568][Math.floor(Math.random() * 4)]; ProSound.tone(c, o, t, f, 0.05, 0.04, 'square'); },
    rattle(c, o, t) { ProSound.hiss(c, o, t, 0.05, 0.08, 'bandpass', 3400, 8); ProSound.tone(c, o, t, 2100 + Math.random() * 600, 0.06, 0.03, 'sine'); },
    dump(c, o, t) { ProSound.tone(c, o, t, 70, 0.3, 0.35, 'sine', 38); ProSound.hiss(c, o, t, 0.25, 0.15, 'lowpass', 900); for (let i = 0; i < 16; i++) { const tt = t + 0.04 + i * 0.04 + Math.random() * 0.05, f = 1400 + Math.random() * 2600; ProSound.tone(c, o, tt, f, 0.12, 0.035, 'sine'); ProSound.tone(c, o, tt, f * 2.76, 0.06, 0.012, 'sine'); ProSound.hiss(c, o, tt, 0.03, 0.03, 'highpass', 3000); } },
    alarm(c, o, t) { for (let i = 0; i < 4; i++) ProSound.tone(c, o, t + i * 0.3, i % 2 ? 660 : 880, 0.26, 0.05, 'triangle'); },
    whir(c, o, t) { const s = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.value = 170; l.frequency.value = 38; lg.gain.value = 26; l.connect(lg); lg.connect(s.frequency); fl.type = 'lowpass'; fl.frequency.value = 900; s.connect(fl); fl.connect(ProSound.env(c, o, t, 0.08, 0.035, 0.5)); s.start(t); l.start(t); s.stop(t + 0.7); l.stop(t + 0.7); },
    brush(c, o, t) { ProSound.hiss(c, o, t, 0.16, 0.03, 'bandpass', 1300, 1.5, 0, 0.06); },
    catch(c, o, t) { ProSound.hiss(c, o, t, 0.12, 0.08, 'bandpass', 1600, 1, 600, 0.01); ProSound.tone(c, o, t + 0.03, 150, 0.12, 0.18, 'sine', 90); ProSound.tone(c, o, t + 0.05, 523, 0.9, 0.05, 'sine', 0, 0.02); },
    ring(c, o, t) { ProSound.tone(c, o, t, 2637, 1.4, 0.05, 'sine', 0, 0.002); ProSound.tone(c, o, t, 3951, 0.7, 0.02, 'sine', 0, 0.002); ProSound.tone(c, o, t + 0.09, 3136, 1.2, 0.025, 'sine', 0, 0.002); },
    spin(c, o, t) { ProSound.hiss(c, o, t, 1.6, 0.06, 'bandpass', 380, 1.2, 1800, 0.4); },
    pick(c, o, t) { for (const f of [98, 147, 196]) ProSound.tone(c, o, t, f, 1.8, 0.07, 'triangle', 0, 0.35); ProSound.tone(c, o, t + 0.2, 587, 1.6, 0.03, 'sine', 0, 0.2); },
    ding(c, o, t) { ProSound.tone(c, o, t, 1568, 1.3, 0.07, 'sine', 0, 0.002); ProSound.tone(c, o, t, 3920, 0.5, 0.012, 'sine', 0, 0.002); ProSound.tone(c, o, t + 0.003, 2349, 0.9, 0.02, 'sine', 0, 0.002); }, // (the pod's done: a kitchen timer's ding)
    ido(c, o, t) { ProSound.tone(c, o, t, 392, 2.2, 0.05, 'sine', 0, 0.3); ProSound.tone(c, o, t, 587, 2.4, 0.04, 'sine', 0, 0.4); },
  },
  last: {},
  play(name, k = 1, gap = 0.03) {
    const now = performance.now() / 1000; if (now - (this.last[name] || -9) < gap) return; this.last[name] = now;
    const fn = this.S[name], o = fn && this.out(); if (!o) return; const c = Sound.ctx;
    try { fn(c, o, c.currentTime + 0.005, k); } catch (e) { /* a sound that fails stays silent */ }
    if (Sound.uiOut) setTimeout(() => { try { o.disconnect(); } catch (e) { /* gone */ } }, 3500);
  },
};

// ── the camera: a composed shot that follows a point, gliding (no cut whip: cuts happen under black) ─────────────────────────────────────
// the mother's face, drawn (HQ, 2026-11-07, on the birth's portrait: "a blank mask with a slot ... it reads like an icon or a robot rather
// than a mother. Give her features in the pencil's own line"): the cast's heads carry no features (the rig's glint is the eye), so the
// one face the story is about is drawn on, in ink: eyes soft and nearly closed, the brows lifted, a smile, the nose's one line, a strand
// of hair across. On the sheet they're drawn in the pencil's ink key (js/pencil.js inks that colour as a line; lit, a dark face's ink
// strokes were too faint for its edges), in the game's own look in dark ink. Laid on her face, square to it, while the portrait holds
function momFace(key) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.strokeStyle = key ? '#ff00ff' : '#1a1210'; g.lineCap = g.lineJoin = 'round';
  const arc = (pts, w) => { g.lineWidth = w * 1.6; g.beginPath(); g.moveTo(pts[0], pts[1]); g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); g.stroke(); };
  for (const sx of [-1, 1]) { const x = 128 + sx * 46; arc([x - 24, 116, x, 130, x + 24, 116], 7); for (const k of [-14, 0, 14]) arc([x + k, 125, x + k * 1.3, 133, x + k * 1.5, 138], 3); arc([x - 26, 88, x + sx * 4, 78, x + 26, 86], 6); }
  arc([128, 128, 120, 158, 134, 166], 4); arc([94, 192, 128, 214, 162, 190], 7); arc([102, 188, 104, 194, 98, 198], 3); arc([154, 188, 152, 194, 158, 198], 3);
  arc([52, 22, 128, 30, 112, 78], 2.2); arc([70, 18, 140, 34, 128, 70], 1.6); // (a strand fallen across the brow: thin and curling, the hair's weight; straight and thick it read as a scar, HQ)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false, depthTest: false })); }
const _fx = new V3(), _fy = new V3(), _fm = new THREE.Matrix4();
function shot(pos, look, k = 2.5, fov = 0, roll = 0) { Cam.cine = { menu: true, k, pos, look, fovAdd: fov, roll }; }
function cutTo(pos, look) { Cam.pos.copy(pos); Cam.look.copy(look); }
// the stick, in the shot's own frame: right on screen is right, up is away from the camera
function stickWorld(scale = 1) { const s = Input.stick(), f = new V3().subVectors(Cam.look, Cam.pos); f.y = 0; f.normalize(); const r = new V3(-f.z, 0, f.x); return [(r.x * s[0] + f.x * s[1]) * scale, (r.z * s[0] + f.z * s[1]) * scale]; }
// or along a fixed way (a street): up is along (fx, fz), right is its right, whatever the shot's angle
function stickAxis(fx, fz, scale = 1) { const s = Input.stick(); return [(-fz * s[0] + fx * s[1]) * scale, (fx * s[0] + fz * s[1]) * scale]; }
const pressed = (...a) => a.some((x) => Input.take(x, 0.2));
const holding = (...a) => a.some((x) => Input.held(x));

// ── props ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
function glowSprite(color, size, opacity = 1) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s; }
// a wall to draw on (first steps): a canvas the crayon paints, its lines glowing
function drawWall(M, w, h, x, y, z) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const tex = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), Lit.track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), 'color'));
  m.position.set(M.O.x + x, M.O.y + y, M.O.z + z); M.root.add(m);
  const W = { m, w, h, last: null, col: '#ffb65c', draw(u, v, col = this.col) { const px = u * c.width, py = (1 - v) * c.height; if (this.last) { g.strokeStyle = col; g.lineWidth = 5; g.shadowColor = col; g.shadowBlur = 8; g.beginPath(); g.moveTo(this.last[0], this.last[1]); g.lineTo(px, py); g.stroke(); tex.needsUpdate = true; } this.last = [px, py]; }, lift() { this.last = null; }, at(u, v) { return new V3(M.O.x + x + (u - 0.5) * w, M.O.y + y + (v - 0.5) * h, M.O.z + z + 0.02); } };
  // a few of hers already there, from before he arrived: a sun, a house, two figures
  W.col = '#f18b9a'; for (let a = 0; a <= TAU + 0.1; a += 0.3) W.draw(0.18 + 0.06 * Math.cos(a), 0.72 + 0.12 * Math.sin(a)); W.lift(); W.col = '#ffb65c';
  for (const [u, v] of [[0.62, 0.2], [0.62, 0.45], [0.72, 0.6], [0.82, 0.45], [0.82, 0.2], [0.62, 0.2]]) W.draw(u, v); W.lift();
  return W;
}
// a lit window with the mother in it: her silhouette against the light, in profile, a hand under her belly (sx: which home)
function windowMat(sx) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 204; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 90, 10, 128, 102, 170);
  gr.addColorStop(0, '#ffe2b0'); gr.addColorStop(0.6, '#ffb65c'); gr.addColorStop(1, '#a8582a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 204);
  g.fillStyle = '#120c0c'; g.save(); g.translate(sx < 0 ? 150 : 106, 0); g.scale(sx < 0 ? 1 : -1, 1); // she faces into the room, toward the other home
  g.beginPath(); g.arc(0, 52, 17, 0, TAU); g.fill(); // the head
  g.beginPath(); g.moveTo(-8, 66); g.quadraticCurveTo(-24, 74, -24, 110); g.lineTo(-22, 204); g.lineTo(26, 204); g.quadraticCurveTo(30, 170, 44, 150); g.quadraticCurveTo(52, 128, 30, 104); g.quadraticCurveTo(14, 92, 10, 66); g.closePath(); g.fill(); // the body, the belly round
  g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#120c0c'; g.beginPath(); g.moveTo(-14, 78); g.quadraticCurveTo(0, 128, 34, 148); g.stroke(); // her arm, the hand under the belly
  g.restore(); g.fillStyle = 'rgba(20,10,8,.85)'; g.fillRect(126, 0, 4, 204); g.fillRect(0, 100, 256, 4); // the window's cross
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return Lit.track(new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.55, 0.55, 0.55) }), 'color');
}
// the vending machine (ages 6-8): a lit front of rows, a port at a child's height, a side panel that comes away
function vendingMachine(M, x, z, yaw) {
  const g = new THREE.Group(); g.position.set(x, M.O.y, z); g.rotation.y = yaw; M.root.add(g);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.95, 0.85), SetKit.solid('#2b3644')); body.position.y = 0.975; g.add(body);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.3), SetKit.lit('#7adae6')); front.position.set(-0.05, 1.2, 0.43); g.add(front);
  for (let r = 0; r < 5; r++) for (let q = 0; q < 4; q++) { const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), SetKit.lit(['#ffb65c', '#f18b9a', '#ffe8c4', '#ff6a3a'][(r + q) % 4])); can.position.set(-0.32 + q * 0.18, 0.7 + r * 0.24, 0.45); g.add(can); }
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.02), SetKit.lit('#ffb65c')); port.position.set(0.38, 0.85, 0.44); g.add(port);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.6, 0.75), SetKit.solid('#37465a')); panel.position.set(0.535, 0.95, 0); g.add(panel);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.18), SetKit.lit('#ffe8c4')); sign.position.set(0, 1.82, 0.431); g.add(sign);
  return { g, panel, front, port, at: (lx, lz) => new V3(x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, 0, z - Math.sin(yaw) * lx + Math.cos(yaw) * lz) };
}
// the security drone: a disc with a light under it, a cone on the ground
function drone(M) {
  const g = new THREE.Group(); M.root.add(g);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 16), SetKit.solid('#3a4252')); g.add(disc);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), SetKit.lit('#ff4a3a')); eye.position.y = -0.08; g.add(eye);
  for (const s of [-1, 1]) { const rot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.05), SetKit.solid('#8a93a3')); rot.position.set(s * 0.42, 0.08, 0); g.add(rot); }
  const halo = glowSprite('#ff6a4a', 1.4, 0.8); halo.position.y = -0.1; g.add(halo);
  return { g, eye, x: 0, y: 0, z: 0 };
}
// their robot (14-15): a NieR-ish machine on the brute's own skeleton and swings, so its blows are the brute's, parried the one way
function robotBody(M) {
  const metal = SetKit.solid('#59616e'), dark = SetKit.solid('#2a2e36'), g = new THREE.Group(); M.root.add(g);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.8, 14), metal); g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10, 0, TAU, 0, Math.PI / 2), metal); g.add(head);
  const eyeM = SetKit.lit('#ffb65c').clone(); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), eyeM); g.add(eye); Lit.track(eyeM, 'color');
  const seg = (r, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat); g.add(m); return m; };
  const arms = [seg(0.07, dark), seg(0.06, dark), seg(0.07, dark), seg(0.06, dark)], legs = [seg(0.09, dark), seg(0.08, dark), seg(0.09, dark), seg(0.08, dark)];
  const blades = [0, 1].map(() => { const b = new THREE.Group(); for (let i = 0; i < 3; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.07), metal); v.rotation.y = i * TAU / 3; v.position.set(0, 0, 0); b.add(v); } g.add(b); return b; });
  const put = (m, a, b) => { placeBetween(m, a, b); m.scale.set(1, a.distanceTo(b), 1); };
  return { g, eye, update(e, dt) {
    const J = e.J; torso.position.copy(J.hip).lerp(J.neck, 0.55); torso.quaternion.setFromUnitVectors(new V3(0, 1, 0), J.torsoUp); head.position.copy(J.neck).addScaledVector(J.torsoUp, 0.12); head.quaternion.copy(torso.quaternion);
    eye.position.copy(head.position).addScaledVector(J.cF, 0.27).addScaledVector(J.torsoUp, 0.1);
    put(arms[0], J.shR, J.elR); put(arms[1], J.elR, J.haR); put(arms[2], J.shL, J.elL); put(arms[3], J.elL, J.haL);
    put(legs[0], J.hpR, J.knR); put(legs[1], J.knR, J.ftR); put(legs[2], J.hpL, J.knL); put(legs[3], J.knL, J.ftL);
    const spin = e.state === 'attack' || e.state === 'windup' ? 26 : 5; blades[0].position.copy(J.haR); blades[1].position.copy(J.haL); blades[0].rotation.y += spin * dt; blades[1].rotation.y -= spin * dt;
  } };
}

// ── poses the memories hold ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const KP = {
  sit(e, out) { const b = e.build; out.hy = -b.hipH + 0.08; out.fRz = 0.32; out.fLz = 0.3; out.fRy = 0.02; out.fLy = 0.02; out.fRx = 0.16; out.fLx = -0.16; out.lean = 0.05; out.rR = out.rL = b.sw + 0.1; out.aR = 0.9; out.aL = -0.9; out.yR = out.yL = -0.35; },
  plop(e, out, k) { KP.sit(e, out); out.lean = -0.25 * (1 - k); out.roll = 0.1 * Math.sin(e.time * 9) * (1 - k); },
  facedown(e, out, k) { const b = e.build; const u = Ease.inCubic(clamp01(k)); out.lean = 1.45 * u; out.hy = -b.hipH * 0.72 * u; out.fRz = -0.15 * u; out.fLz = -0.25 * u; out.fRy = out.fLy = 0.05 * u; out.rR = out.rL = b.sw + 0.2; out.aR = 0.5; out.aL = -0.5; out.yR = out.yL = -0.2 + 0.1 * u; },
  kneel(e, out) { const b = e.build; out.hy = -b.hipH * 0.45; out.fRz = 0.42; out.fRy = 0; out.fLz = -0.5; out.fLy = 0.02; out.lean = 0.05; out.hdP = -0.25; out.rR = 0.42; out.aR = 0.15; out.yR = -0.28; out.rL = 0.36; out.aL = -0.25; out.yL = -0.3; },
  carried(e, out) { const b = e.build; out.hy = -b.hipH * 0.12; out.fRz = -0.28; out.fLz = -0.18; out.fRy = 0.42; out.fLy = 0.3; out.lean = -0.1; out.rR = out.rL = 0.22; out.aR = 0.25; out.aL = -0.25; out.yR = out.yL = 0.12; out.hdP = -0.2; },
  pry(e, out) { const b = e.build; out.lean = 0.25; out.hy = -0.06; out.rR = b.sw + 0.32; out.aR = 0.35 + 0.08 * Math.sin(e.time * 22); out.yR = -0.15; out.rL = b.sw + 0.3; out.aL = 0.05; out.yL = -0.12; out.hdP = 0.2; },
  type(e, out) { const b = e.build; out.lean = 0.12; out.rR = 0.3; out.aR = 0.35; out.yR = -0.3 + 0.025 * Math.sin(e.time * 17); out.rL = 0.3; out.aL = -0.35; out.yL = -0.3 + 0.025 * Math.sin(e.time * 15 + 1); out.hdP = 0.35; },
  laugh(e, out) { const b = e.build, k = Math.abs(Math.sin(e.time * 9)); out.lean = 0.18 + 0.1 * k; out.hdP = -0.15 + 0.1 * k; out.hy = -0.02 - 0.02 * k; out.rR = out.rL = b.sw + 0.12; out.aR = 0.8; out.aL = -0.8; out.yR = out.yL = -0.3; },
  stars(e, out) { out.hdP = -0.75; out.lean = -0.08; },
};

// ── the memories ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const DAY = (h, m) => (h * 3600 + m * 60); // a clock on the town's signs (TownArt.tick)
const MEMORIES = [
  // ── 0 · the two windows: choosing a window is choosing who you main (Storyboard, "Title Screen") ──
  { id: 'windows', fadeIn: 200, tail: 0.6,
    enter(M, Pro) {
      const O = M.O, K = SetKit; M.f.sel = 0; M.f.picked = null; M.f.T = 0; IntroSound.start(); // (the intro's score, js/introsound.js: from the dive, or from here without it)
      if (!Descent.on()) { const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: '#0a0b10' })); ground.rotation.x = -Math.PI / 2; ground.position.copy(O); M.root.add(ground); }
      if (Descent.on()) Descent.street(M); else { // (localhost: Pod Row as pods, the mothers as shadows on curtains, js/descent.js)
      for (const [sx, h] of [[-1, 7.5], [1, 8.2]]) { // two homes across the street: dark faces, one lit window each
        K.box(M, 6, h, 4, K.solid('#171a22'), sx * 3.6, h / 2, -8); K.box(M, 6.4, 0.3, 4.4, K.solid('#0e1016'), sx * 3.6, h + 0.15, -8);
        const win = K.box(M, 1.7, 1.35, 0.05, windowMat(sx), sx * 3.6, 4.4, -5.97); M.f[sx < 0 ? 'winL' : 'winR'] = win;
        const glow = glowSprite('#ffb65c', 5, 0.35); glow.position.set(O.x + sx * 3.6, O.y + 4.4, O.z - 5.8); M.root.add(glow); M.f[sx < 0 ? 'glowL' : 'glowR'] = glow;
        K.box(M, 1.9, 0.08, 0.2, K.solid('#0e1016'), sx * 3.6, 3.68, -5.9); K.box(M, 0.9, 2.1, 0.05, K.solid('#0c0d12'), sx * 3.6 + sx * -1.6, 1.05, -5.97);
      }
      for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, h = 10 + (i * 37 % 22); K.box(M, 7, h, 7, K.solid('#0d0f15'), sx * (11 + (i % 3) * 8), h / 2, -14 - Math.floor(i / 2) * 9); if (i % 3 === 0) K.box(M, 0.8, 0.5, 0.05, K.lit(i % 2 ? '#7adae6' : '#ffb65c'), sx * (11 + (i % 3) * 8) - sx * 2, h * 0.6, -10.4 - Math.floor(i / 2) * 9); } }
      if (!window.WGPU) { // (the old map's Heart, down the street; on WebGPU the street is the real one, js/webgpu/podrow.js, the Heart behind you)
        const heart = glowSprite('#ffb65c', 46, 0.5); heart.position.set(O.x, O.y + 13, O.z - 140); M.root.add(heart);
        const core = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), K.lit('#ffe8c4')); core.position.copy(heart.position); M.root.add(core); }
      if (!window.WGPU) for (const x of [-7, 7]) { K.box(M, 0.12, 5, 0.12, K.solid('#20232c'), x, 2.5, -3); const l = glowSprite('#ffcf86', 0.5, 0.95); l.position.set(O.x + x, O.y + 5.1, O.z - 3); M.root.add(l); } // (a hard point, not a glow: the mothers' windows the only big warm shapes, C 2026-11-08; on WebGPU Pod Row has its own lamps, js/webgpu/podrow.js)
      cutTo(new V3(O.x, O.y + 42, O.z + 30), new V3(O.x, O.y + 4, O.z - 8)); ProUI.letterbox(!(window.WGPU && WGPU.Fall && WGPU.Fall.F2)); // (?fall=2: no bars over the minute, the title's frame and the fall's the same: they came on at the cut in totality and cropped the ring)
      try { Input.lock(document.getElementById('gl')); } catch (e) { /* the mouse waits for a click */ }
      if (Descent.on()) { Descent.build(M); M.f.diveT = Descent.T; } // (localhost until approved: the fall from the title's flash, js/descent.js)
    },
    tick(M, dt, Pro) {
      Descent.tickStreet(M, M.t);
      if (M.f.dv && !M.f.dv.ready) { M.t = 0; return; } // (the white held while the shaders compile)
      if (M.f.dv && M.t < Descent.T) { Descent.tick(M, M.t, dt); return; } if (M.f.dv) Descent.endDive(M);
      const mt = M.t - (M.f.diveT ? M.f.diveT - 5.5 : 0); // (after the descent, the windows' own fall is already over)
      const O = M.O, f = M.f, u = Ease.inOutSine(clamp01(mt / 5.5));
      // the fall through the dark over Tombaugh, down to one street and two lit windows
      const pick = f.picked; let pos = new V3(O.x + 0.5 * Math.sin(mt * 0.3), O.y + lerp(42, 2.2, u), O.z + lerp(30, 9, u)), look = new V3(O.x, O.y + lerp(4, 4.2, u), O.z - 8);
      if (f.stage) { // (a street that says where its windows are, js/webgpu/podrow.js: the camera stands between them and turns toward the one pointed at)
        // (?fall=2: no choice here; who you walk as is chosen at the chapel's doors, after the life flash. The camera rests between the two
        // homes about 4 s, then the scene's own push and white into the life flash, as the hero last played, or Vee, the partner's other)
        if (WGPU.Fall && WGPU.Fall.F2 && !pick && mt > 9.5 && !M.done) { this.skip(M, Pro); }
        const S = f.stage, at = (p) => new V3(O.x + p[0], O.y + p[1], O.z + p[2]), want = WGPU.Fall && WGPU.Fall.F2 && !pick ? null : mt > 4.6 || pick ? (pick ? (pick === 'clyde' ? 0 : 1) : f.sel) : null;
        f.turn = damp(f.turn ?? 0.5, want == null ? 0.5 : want, 2.2, dt); pos = at(S.pos).add(new V3(0, 0.03 * Math.sin(mt * 0.5), 0));
        look = at(S.look).lerp(at(S.win[0].at).lerp(at(S.win[1].at), f.turn), 0.45 * Math.abs(f.turn - 0.5) * 2);
        if (pick) { f.T += dt; const W = S.win[pick === 'clyde' ? 0 : 1], k = Ease.inCubic(clamp01(f.T / 1.6)); pos.lerp(at(W.push), k); look.lerp(at(W.look), Math.min(1, k * 1.5)); if (f.T > 1.1) ProUI.fade(1); if (f.T > 1.2 && !M.done) Pro.done(); }
      } else if (pick) { f.T += dt; const sx = pick === 'clyde' ? -1 : 1, k = Ease.inCubic(clamp01(f.T / 1.6)); pos = new V3(O.x + sx * 3.6 * k, O.y + lerp(2.2, 4.4, k), O.z + lerp(9, -5.2, k)); look = new V3(O.x + sx * 3.6, O.y + 4.4, O.z - 8); if (f.T > 1.1) ProUI.fade(1); if (f.T > 1.2 && !M.done) Pro.done(); }
      shot(pos, look, pick ? 6 : 3, f.stage && f.stage.fov != null ? f.stage.fov : -6); IntroSound.street(M.t, mt > 4.6 || pick ? (pick ? (pick === 'vee' ? 1 : 0) : f.sel) : null, pick, pick ? clamp01(f.T / 1.15) : 0);
      if (mt > 4.6 && !pick && !(window.WGPU && WGPU.Fall && WGPU.Fall.F2)) {
        const st = Input.stick(); if (Math.abs(st[0]) > 0.5 && !f.stickHeld) { f.sel = st[0] < 0 ? 0 : 1; f.stickHeld = true; if (!IntroSound.G) ProSound.play('boot', 2); } if (Math.abs(st[0]) < 0.3) f.stickHeld = false;
        if (Input.take('camL', 0.3)) f.sel = 0; if (Input.take('camR', 0.3)) f.sel = 1;
        const want = f.sel ? 'vee' : 'clyde', taken = Pro.partnerHero;
        if (taken === want) f.sel = 1 - f.sel;
        const ch = f.sel ? 'vee' : 'clyde';
        ProUI.q('.pu-pick').classList.add('on'); const L = ProUI.q('.pu-pick .l'), Rr = ProUI.q('.pu-pick .r'); L.textContent = '/home/clyde'; Rr.textContent = '/home/vee';
        L.className = 'l' + (ch === 'clyde' ? ' sel' : '') + (taken === 'clyde' ? ' taken' : ''); Rr.className = 'r' + (ch === 'vee' ? ' sel' : '') + (taken === 'vee' ? ' taken' : '');
        ProUI.set('.pu-prompt', Touch.on ? 'STICK · TAP · CHOOSE' : `${Input.label('left')} ${Input.label('right')} · ${Input.label('attack')} · CHOOSE`);
        const wk = f.winK || 1; f.winL.material.color.setScalar((ch === 'clyde' ? 1.25 : 0.55) * wk); f.winR.material.color.setScalar((ch === 'vee' ? 1.25 : 0.55) * wk); f.glowL.material.opacity = ch === 'clyde' ? 0.6 : 0.2; f.glowR.material.opacity = ch === 'vee' ? 0.6 : 0.2;
        if (pressed('attack', 'jump', 'use', 'parry') || (Touch.on && Input.take('attack', 0.3))) {
          if (Pro.coop && taken === ch) return; f.picked = ch; Pro.hero = ch; Player.setHero(ch, true); Net.send('ev', { t: 'pro', k: 'pick', h: ch }); ProUI.q('.pu-pick').classList.remove('on'); ProUI.set('.pu-prompt', ''); if (!IntroSound.G) ProSound.play('pick');
        }
      }
    },
    onPick(M, h) { if (M.f.picked === h && Net.guest_) { const o = h === 'clyde' ? 'vee' : 'clyde'; M.f.picked = o; Prologue.hero = o; Player.setHero(o, true); Net.send('ev', { t: 'pro', k: 'pick', h: o }); } },
    leave(M) { Descent.leave(M); IntroSound.stop(); },
    skip(M, Pro) { if (!M.f.picked) { const ch = Pro.partnerHero === 'clyde' ? 'vee' : Pro.partnerHero === 'vee' ? 'clyde' : (Settings.get('hero') || 'vee'); M.f.picked = ch; Pro.hero = ch; Player.setHero(ch, true); Net.send('ev', { t: 'pro', k: 'pick', h: ch }); } },
  },
  // ── 1 · birth: the pod on her belly opens and serves him out; everyone celebrates; then the implant's first boot, upside down and grey:
  // find her face and hold it (Storyboard, "Birth"; the user, FB-723: "none of my ideas are conveyed in it"; LORE: a cheap colony carries its
  // babies "in pods mounted on the mother's belly, connected to her"; "Smooth, painless; everyone celebrates. Extremely brief and funny") ──
  { id: 'birth', fadeIn: 700, tail: 1.6, song: 'lullaby',
    // the sheet's pool of light (js/pencil.js focusAt): the pod while it opens, then him; none in his own eyes (the flood is that frame's light)
    focus: (M) => (M.f.pov ? null : M.t < 9.8 ? M.f.pc : M.t < 12.6 && M.f.dad && M.me ? new V3().addVectors(M.f.dad.J.head, M.me).multiplyScalar(0.5).add(new V3(0, 0.1, 0)) : M.me && new V3(M.me.x, M.me.y + 0.2, M.me.z)),
    // (born the same night, 2026-10-12, the user: "make them be born on the same day why not": she is 21 minutes older)
    stamp: (h) => (h === 'clyde' ? '7735-09-14 03:12:07' : '7735-09-14 02:51:30') + ' · POD ROW · BIRTH',
    enter(M, Pro) {
      const O = M.O, K = SetKit, he = Pro.hero === 'clyde', f = M.f, warm = he ? '#ffb060' : '#f18b9a';
      // the room: inside their home's pod (Pod Row's houses are pods on their sides), the round window on the street, a strip lamp along the curve
      { const shell = new THREE.Mesh(new THREE.CapsuleGeometry(3, 6, 6, 28), new THREE.MeshBasicMaterial({ color: he ? '#0d0a0b' : '#0b0a0d', side: THREE.BackSide })); shell.rotation.z = Math.PI / 2; shell.position.set(O.x, O.y + 2, O.z); M.root.add(shell);
        Place.floor(M, 10, 4.6, 0, 0, '#151116'); Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.05, 0.05), K.lit(warm)), 0, 4.55, -1.2);
        // the window looks across Pod Row at the other home (Vee's side, her own: "in her home with her parents, until the two of them first
        // see each other"). She is born first (02:51): across the street his mother's shadow is still waiting on the curtain. He is born 21
        // minutes later (03:12): across the street her window is already up, her family's arms in the air
        const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#05070c'; g.fillRect(0, 0, 256, 256); let sd = he ? 3 : 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
        for (let i = 0; i < 16; i++) { g.fillStyle = r() < 0.8 ? '#ffc888' : '#7adae6'; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.arc(r() * 256, 200 + r() * 50, 2 + r() * 4, 0, TAU); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#1c1d22'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(128, 60, 256, 30); g.stroke();
        g.fillStyle = '#0c0d12'; g.beginPath(); g.ellipse(128, 124, 100, 72, 0, 0, TAU); g.fill(); // (the other home: a pod across the street)
        g.save(); g.beginPath(); g.arc(128, 124, 46, 0, TAU); g.clip(); const gr = g.createRadialGradient(128, 116, 4, 128, 124, 52); gr.addColorStop(0, he ? '#fff0d8' : '#ffe2b0'); gr.addColorStop(1, he ? '#ffb06a' : '#c8702e'); g.fillStyle = gr; g.fillRect(70, 70, 120, 120); g.fillStyle = '#140c0c'; g.strokeStyle = '#140c0c';
        if (!he) { g.translate(132, 96); g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-4, 7); g.quadraticCurveTo(-12, 12, -12, 30); g.lineTo(-11, 80); g.lineTo(13, 80); g.quadraticCurveTo(15, 62, 22, 52); g.quadraticCurveTo(26, 40, 15, 28); g.quadraticCurveTo(7, 22, 5, 7); g.closePath(); g.fill(); } // (his mother, waiting, a hand under the belly)
        else for (const [x, h] of [[108, 1], [128, 1.15], [150, 0.95]]) { g.beginPath(); g.arc(x, 112 - 10 * h, 6, 0, TAU); g.fill(); g.fillRect(x - 6, 108 - 4 * h, 12, 60); g.lineWidth = 4; g.beginPath(); g.moveTo(x - 5, 112); g.lineTo(x - 12, 92 - 8 * h); g.moveTo(x + 5, 112); g.lineTo(x + 12, 92 - 8 * h); g.stroke(); } // (her family, arms up)
        g.restore(); g.strokeStyle = '#2a2018'; g.lineWidth = 5; g.beginPath(); g.arc(128, 124, 46, 0, TAU); g.stroke();
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; f.across = Place.add(M, new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), Lit.track(new THREE.MeshBasicMaterial({ map: t }), 'color')), -1.05, 1.95, -2.93); Place.add(M, new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 40), K.lit('#6a4a26')), -1.05, 1.95, -2.91);
        // the couch she reclines on, the pod's unit on the wall (its screen a heartbeat), the door the family crowds into
        K.box(M, 1.9, 0.42, 0.8, K.solid('#1a1418'), -0.6, 0.21, 0); const back = K.box(M, 0.2, 0.9, 0.8, K.solid('#1a1418'), -1.5, 0.75, 0); back.rotation.z = -0.45;
        K.box(M, 0.5, 0.7, 0.22, K.solid('#1d1c22'), 0.6, 1.3, -2.6); f.screen = K.box(M, 0.34, 0.2, 0.01, K.lit('#7adae6'), 0.6, 1.4, -2.48);
        K.box(M, 1.1, 2.1, 0.08, K.lit('#3a2a1c'), 2.6, 1.05, -2.0); K.box(M, 0.04, 2.2, 1.5, K.lit('#ece9e2'), 3.4, 1.1, -1.05); }
      const fam = he ? 'clyde' : 'vee'; // (the child's own family: the same people at the wedding)
      f.mom = Pro.extra(M, fam + '.mom', { x: O.x - 0.6, y: O.y + 0.05, z: O.z - 0.05, yaw: Math.PI / 2 + 0.2, rim: he ? '#ffd9c0' : '#ffc8d0' });
      f.dad = Pro.extra(M, fam + '.dad', { x: O.x + 0.6, y: O.y, z: O.z + 0.5, yaw: -Math.PI / 2 - 0.35, rim: he ? '#cfe0ff' : '#d8f0e0' });
      f.gran = [Pro.extra(M, fam + '.granpa', { x: O.x + 2.3, y: O.y, z: O.z - 1.5, yaw: -Math.PI / 2 - 0.4, rim: '#e8dcc8' }), Pro.extra(M, fam + '.granma', { x: O.x + 2.75, y: O.y, z: O.z - 0.95, yaw: -Math.PI / 2 - 0.5, rim: '#e8d0c8' })];
      f.mom.hold(PD({ hy: -0.5, lean: -24, hdP: 8, rR: 0.32, aR: 40, yR: -0.2, rL: 0.3, aL: -30, yL: -0.25, fRx: 0.16, fRz: 0.5, fLx: -0.16, fLz: 0.45 }));
      f.dad.hold(PD({ hy: -0.02, lean: 4, hdP: 6, rR: 0.16, aR: 70, yR: 0.42, rL: 0.16, aL: -70, yL: 0.42, fRx: 0.14, fRz: 0.1, fLx: -0.14, fLz: -0.1 })); // (hands on his head: the one who is not calm)
      for (const g of f.gran) g.hold(PD({ hdP: 10, rR: 0.2, aR: 20, yR: -0.25, rL: 0.2, aL: -20, yL: -0.25 }));
      // the pod: a smooth shell on her belly, a seam of light round its hatch, a cable to the wall; the hatch swings up, a tray slides out
      const pod = new THREE.Group(); M.root.add(pod); const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), K.solid('#24212a')); shell.scale.set(0.2, 0.19, 0.15); pod.add(shell);
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.009, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffb060' })); seam.position.z = 0.128; pod.add(seam);
      const hinge = new THREE.Group(); hinge.position.set(0, 0.115, 0.135); pod.add(hinge); const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), K.solid('#2e2a34')); lid.rotation.x = Math.PI / 2; lid.position.y = -0.115; hinge.add(lid);
      const inner = glowSprite('#ffd9a0', 0.42, 0); inner.position.z = 0.15; pod.add(inner); const tray = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.015, 0.24), K.solid('#3a3540')); tray.visible = false; pod.add(tray);
      const cable = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 12 }, () => new V3())), new THREE.LineBasicMaterial({ color: '#2a2630' })); cable.frustumCulled = false; M.root.add(cable);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10), K.lit('#e8dcc0')); M.root.add(mug); // (her tea: she is the calm one)
      Object.assign(f, { pod, seam, hinge, inner, tray, cable, mug, open: 0, slide: 0, vy: 0, vp: 0, gaze: 0, cal: 0, pov: false, nLines: 0, X: new V3(), Y: new V3(), Z: new V3(), pc: new V3() });
      f.baby = M.me = Pro.kid(M, Pro.hero, 'baby', { x: O.x, y: O.y + 0.6, z: O.z, yaw: -Math.PI / 2 }); f.baby.scale = 0.36; // (a newborn, ~45 cm on its own body: still small enough to have come out of the pod)
      f.baby.act = (e, out) => { const b = e.build; out.hy = -b.hipH * 0.55; out.lean = 0.7; out.hdP = 0.4; out.fRz = 0.2; out.fLz = 0.18; out.fRy = out.fLy = 0.17; out.fRx = 0.08; out.fLx = -0.08; out.rR = out.rL = 0.1; out.aR = 0.55; out.aL = -0.55; out.yR = out.yL = 0.03; }; // (curled: the legs drawn up and out like a frog's, fists up by the face)
      f.baby.fig.setVisible(false);
      cutTo(new V3(O.x + 1.0, O.y + 1.1, O.z + 1.9), new V3(O.x - 0.3, O.y + 0.85, O.z - 0.1)); ProUI.letterbox(true);
    },
    // the pod rides her belly: its frame from her torso (up her spine, out of her front), every frame
    podFrame(M) { const f = M.f, J = f.mom.J; f.Y.copy(J.torsoUp); f.Z.copy(J.cF).addScaledVector(f.Y, -J.cF.dot(f.Y)).normalize(); f.X.crossVectors(f.Y, f.Z);
      f.pc.copy(J.hip).lerp(J.neck, 0.3).addScaledVector(f.Z, 0.12); f.pod.position.copy(f.pc); f.pod.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.X, f.Y, f.Z));
      const a = new V3(M.O.x + 0.6, M.O.y + 1.1, M.O.z - 2.5), b = f.pc.clone().addScaledVector(f.X, -0.25), P = f.cable.geometry.attributes.position; for (let i = 0; i < 12; i++) { const u = i / 11, p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * 0.5; P.setXYZ(i, p.x, p.y, p.z); } P.needsUpdate = true;
      f.mug.position.copy(f.mom.J.haR).add(new V3(0, 0.05, 0)); },
    tick(M, dt, Pro) {
      const O = M.O, f = M.f, t = M.t, gl = document.getElementById('gl'), def = MEMORIES.find((d) => d.id === 'birth');
      if (!f.pov && t > 1.2 && t < 12.1 && pressed('attack', 'jump', 'use', 'parry')) { M.t = 12.1; } // any key: on to the part you play
      def.podFrame(M); const pc = f.pc;
      FX.keyLight(O.x + 0.4, O.y + 1.9, O.z + 0.9, 1.1, Pro.hero === 'clyde' ? '#ffb060' : '#ffc0a8');
      if (t < 6.6 && Math.floor(t * 1.15) !== Math.floor((t - dt) * 1.15)) ProSound.play('heart'); // her heartbeat (and the unit's screen with it)
      f.screen.material = SetKit.lit(Math.sin(t * 7.2) > 0.7 ? '#ffe8c4' : '#7adae6');
      f.seam.material.color.set(mixHex('#7a4a20', '#ffd27a', t < 6.6 ? 0.5 + 0.5 * Math.sin(t * 3) : 1));
      // ding: it's done (a timer's ding, the kitchen kind); the hatch swings up, a breath of warm air; the tray slides out with him on it
      if (!f.ding && t > 6.6) { f.ding = true; ProSound.play('ding'); f.mom.hold(PD({ hy: -0.5, lean: -16, hdP: 34, rR: 0.32, aR: 40, yR: 0.02, rL: 0.3, aL: -30, yL: -0.25, fRx: 0.16, fRz: 0.5, fLx: -0.16, fLz: 0.45 }), 0.4); f.dad.hold(PD({ hy: -0.1, lean: 30, hdP: 26, rR: 0.2, aR: 60, yR: 0.3, rL: 0.2, aL: -60, yL: 0.3, fRx: 0.14, fRz: 0.2, fLx: -0.14, fLz: -0.1 }), 0.3); }
      f.open = f.pov ? 0 : clamp01((t - 7.1) / 0.8); f.hinge.rotation.x = -1.9 * Ease.outBack(f.open); f.inner.material.opacity = 0.5 * f.open; // (shut again by the time he sees the world)
      if (!f.hissed && t > 7.1) { f.hissed = true; if (!Pro.montage) Sound.say('podHiss'); for (let i = 0; i < 4; i++) FX.dust(pc.x + f.Z.x * 0.2, pc.y + 0.12, pc.z + f.Z.z * 0.2, 0.5, { speed: 0.5, up: 0.8, color: '#a89c90' }); }
      f.slide = Ease.outCubic(clamp01((t - 8.0) / 0.9)); f.tray.visible = t > 8.0 && t < 10.4; f.tray.position.set(0, -0.09, 0.15 + 0.3 * f.slide);
      if (!f.shown && t > 8.05) { f.shown = true; f.baby.fig.setVisible(true); ProSound.play('calib', 0.5); }
      if (t > 7.1 && !f.pov) FX.keyLight(pc.x + f.Z.x * 0.6, pc.y + 0.45, pc.z + f.Z.z * 0.6, 0.85 * f.open, '#ffd9a0');
      const trayAt = pc.clone().addScaledVector(f.Z, 0.15 + 0.3 * f.slide).addScaledVector(f.Y, -0.07);
      if (t < 6.6) { const u = clamp01((t - 1.0) / 5.6); shot(new V3(O.x + 1.0 - u * 0.25, O.y + 1.1, O.z + 1.9 - u * 0.3), new V3(O.x - 0.3, O.y + 0.85, O.z - 0.1), 1.2, -6); f.baby.x = pc.x; f.baby.y = pc.y - 0.1; f.baby.z = pc.z; }
      else if (t < 9.8) { if (!f.c1) { f.c1 = 1; cutTo(new V3(pc.x + 1.15, pc.y + 0.4, pc.z + 0.7), pc.clone().add(new V3(0, 0.2, 0))); } shot(new V3(pc.x + 1.05, pc.y + 0.38, pc.z + 0.62), pc.clone().addScaledVector(f.Z, 0.2).add(new V3(0, 0.18, 0)), 2, -6);
        f.baby.x = trayAt.x; f.baby.y = trayAt.y; f.baby.z = trayAt.z; f.baby.yaw = Math.atan2(f.Z.x, f.Z.z) + Math.PI / 2; }
      // the room, from behind her by the window (HQ 2026-11-09, the birth's sheet: "the dad's back is the subject"; from the door side his back
      // hid her, the pod and the baby): her shoulder the foreground, him in three-quarter front, the grandparents a second group in the
      // doorway with the floor between. His first gesture, before the boot passes: nervous, a hand over his mouth, the other on the couch
      else if (t < 12.6) { if (!f.c2) { f.c2 = 1; f.open = 1; f.baby.fig.setVisible(true); cutTo(new V3(O.x - 1.0, O.y + 1.4, O.z - 1.6), new V3(O.x + 1.4, O.y + 1.05, O.z + 0.1)); f.dad.hold(PD({ hy: -0.06, lean: 16, hdP: 18, rR: 0.2, aR: 10, yR: -0.16, eR: -20, rL: 0.2, aL: -10, yL: -0.16, eL: 20, fRx: 0.15, fRz: 0.12, fLx: -0.13, fLz: -0.06 }), 0.25); f.dad.yaw = -1.05; }
        shot(new V3(O.x - 0.95, O.y + 1.38, O.z - 1.5), new V3(O.x + 1.4, O.y + 1.05, O.z + 0.1), 1.5, -4);
        const lift = Ease.inOutSine(clamp01((t - 10.6) / 1.3));
        if (t > 10.6) f.dad.yaw += (-Math.PI / 2 - 0.35 - f.dad.yaw) * Math.min(1, dt * 6);
        if (!f.lifted && t > 10.6) { f.lifted = true; f.dad.hold(PD({ hy: -0.08, lean: 24, hdP: 30, rR: 0.36, aR: 0, yR: 0.05, rL: 0.36, aL: 0, yL: 0.05, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: -0.1 }), 0.6); }
        const dJ = f.dad.J, hx = (dJ.haR.x + dJ.haL.x) / 2, hy = (dJ.haR.y + dJ.haL.y) / 2, hz = (dJ.haR.z + dJ.haL.z) / 2;
        f.baby.x = lerp(trayAt.x, hx, lift); f.baby.z = lerp(trayAt.z, hz, lift); f.baby.y = lerp(trayAt.y, hy - 0.2, lift); if (lift > 0) f.baby.yaw = Math.atan2(f.dad.x - f.baby.x, f.dad.z - f.baby.z);
      } else { // ── the baby's eyes: you are the baby. Grey, upside down, shaking: find her face and hold it ──
        if (!f.pov) { f.pov = true; f.open = 1; f.dad.hold(PD({ hy: -0.06, lean: 34, hdP: 40, rR: 0.3, aR: 0, yR: -0.05, rL: 0.3, aL: 0, yL: -0.05, fRx: 0.16, fRz: 0.25, fLx: -0.16, fLz: -0.1 }), 0.4); f.mom.hold(PD({ hy: -0.15, lean: 20, hdP: 28, rR: 0.3, aR: 40, yR: 0, rL: 0.3, aL: -40, yL: 0, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: 0.1 }), 0.8); f.mom.x = O.x + 0.55; f.mom.z = O.z + 0.75; f.mom.yaw = Math.PI * 1.15; f.baby.fig.setVisible(false); f.povT = 0; }
        f.povT += dt; const dJ = f.dad.J; f.baby.x = (dJ.haR.x + dJ.haL.x) / 2; f.baby.y = (dJ.haR.y + dJ.haL.y) / 2 - 0.2; f.baby.z = (dJ.haR.z + dJ.haL.z) / 2;
        const eye = new V3(f.baby.x, f.baby.y + 0.32, f.baby.z), toDad = new V3().subVectors(f.dad.J.head, eye);
        if (f.povT < dt * 1.5) { f.vy = Math.atan2(toDad.x, toDad.z); f.vp = Math.atan2(toDad.y, Math.hypot(toDad.x, toDad.z)); }
        const cal = f.cal, lk = Input.look(dt), st = Input.stick(), free = cal <= 0;
        if (free) { f.vy += lk[0] - st[0] * 1.6 * dt; f.vp = clamp(f.vp + lk[1] + st[1] * 1.2 * dt, -1.2, 1.3); }
        const dir = new V3(Math.sin(f.vy) * Math.cos(f.vp), Math.sin(f.vp), Math.cos(f.vy) * Math.cos(f.vp)), toMom = new V3().subVectors(f.mom.J.head, eye).normalize();
        const on = dir.angleTo(toMom) < 0.2; if (free) f.gaze = clamp(f.gaze + (on ? dt : -dt * 0.4), 0, 1.3);
        if (free && (f.gaze >= 1.25 || f.povT > 28)) { f.cal = 0.0001; ProSound.play('calib'); }
        if (!free) f.cal += dt;
        const k = clamp01(f.cal / 0.9), sh = (1 - k) * (6 - 4 * clamp01(f.gaze)), calK = Ease.inOutSine(k);
        // found: the eyes settle on her face, framed as the portrait it is (the camera eased from his eye to in front of her face: the frame
        // the colour floods out from; the brief, 2026-11-06: "no frame is composed"); before it, his eye where the dad holds him
        // (his eye above the dad's hands, which hold him under the arms: below them the camera sat between the dad's fists; found, she turns
        // her face to him)
        const mJ = f.mom.J, faceP = mJ.head.clone().addScaledVector(mJ.faceF, 0.06), port = faceP.clone().addScaledVector(new V3(mJ.faceF.x, 0, mJ.faceF.z).normalize(), 0.48).add(new V3(0, -0.04, 0));
        // (the dad leans over him, round the camera: out of the shot once her face is found, as a POV hides whoever is behind the lens)
        f.dad.fig.setVisible(free || calK < 0.05 || f.hello);
        if (!f.face) { f.face = momFace(typeof Pencil !== 'undefined' && Pencil.live); f.face.renderOrder = 10; f.face.visible = false; M.root.add(f.face); }
        { const on = !free && calK > 0.02, s = f.mom.scale || 1, hr = f.mom.build.headR * s; f.face.visible = on; if (f.mom.fig.eye) f.mom.fig.eye.visible = !on;
          if (on) { _fx.copy(mJ.cRt).addScaledVector(mJ.faceF, -mJ.cRt.dot(mJ.faceF)).normalize(); _fx.negate(); _fy.crossVectors(mJ.faceF, _fx); f.face.quaternion.setFromRotationMatrix(_fm.makeBasis(_fx, _fy, mJ.faceF));
            f.face.position.copy(mJ.head).addScaledVector(mJ.faceF, hr * 1.02).addScaledVector(_fy, -hr * 0.2); f.face.scale.set(hr * 1.9, hr * 2.1, 1); } }
        if (!free && !f.foundPose) { f.foundPose = true; f.mom.hold(PD({ hy: -0.15, lean: 6, hdP: -2, rR: 0.3, aR: 20, yR: -0.3, rL: 0.3, aL: -20, yL: -0.3, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: 0.1 }), 0.5); } // (her face up to his, her hands low and open for him: raised, at the lens, they hid her face)
        if (!free) { const want = Math.atan2(eye.x - f.mom.x, eye.z - f.mom.z), d = Math.atan2(Math.sin(want - f.mom.yaw), Math.cos(want - f.mom.yaw)); f.mom.yaw += d * Math.min(1, dt * 5); }
        const pos = free ? eye : eye.clone().lerp(port, calK), look = free ? eye.clone().add(dir) : eye.clone().add(dir).lerp(faceP, calK);
        Cam.cine = { menu: true, k: 30, pos, look, fovAdd: lerp(12, -6, calK), roll: 0 };
        // HELLO: the second gesture, the storyboard's "everyone celebrates" (HQ 2026-11-09: "elbows bent, fists, leaning back, the
        // grandparents' group answering in the doorway"): out of his eyes to the room as the colour takes the sheet, him in her arms
        if (f.cal > 1.1 && !f.hello) { f.hello = true; f.helloT = 0; f.dad.x = O.x + 1.35; f.dad.z = O.z + 0.2; f.dad.yaw = -Math.PI / 2 - 0.55; f.dad.hold(PD({ hy: -0.03, lean: -18, hdP: -26, rR: 0.32, aR: 86, yR: 0.36, eR: -80, rL: 0.32, aL: -86, yL: 0.36, eL: 80, fRx: 0.17, fRz: 0.1, fLx: -0.17, fLz: -0.04 }), 0.25);
          for (const g of f.gran) g.hold(PD({ hdP: -16, lean: -10, rR: 0.3, aR: 82, yR: 0.3, eR: -70, rL: 0.3, aL: -82, yL: 0.3, eL: 70 }), 0.35); f.mom.hold(PD({ hy: -0.04, lean: 8, hdP: 22, rR: 0.3, aR: 22, yR: -0.22, rL: 0.3, aL: -22, yL: -0.22, fRx: 0.14, fRz: 0.08, fLx: -0.14, fLz: -0.04 }), 0.3); f.mom.yaw = -Math.PI / 2 - 0.9; f.baby.fig.setVisible(true); cutTo(new V3(O.x - 1.0, O.y + 1.45, O.z - 1.55), new V3(O.x + 1.5, O.y + 1.1, O.z + 0.35)); ProSound.play('pick'); }
        if (f.hello) { f.helloT += dt; const mh = f.mom.J; f.baby.x = (mh.haR.x + mh.haL.x) / 2; f.baby.y = (mh.haR.y + mh.haL.y) / 2 - 0.12; f.baby.z = (mh.haR.z + mh.haL.z) / 2; f.baby.yaw = f.mom.yaw + Math.PI;
          Cam.cine = { menu: true, k: 30, pos: new V3(O.x - 0.95, O.y + 1.43, O.z - 1.5), look: new V3(O.x + 1.5, O.y + 1.1, O.z + 0.35), fovAdd: -4, roll: 0 };
          for (const g of f.gran) g.yaw += Math.sin(t * 11) * 0.02;
          FX.keyLight(O.x - 0.2, O.y + 2.3, O.z - 0.9, 1.5, '#fff0dc'); }
        // (the light: on his eye while he searches; found, a dimmer key from up and to one side, so her face has a lit side and a shade)
        if (!f.hello) { const sx = -mJ.faceF.z, sz = mJ.faceF.x; FX.keyLight(pos.x + sx * 0.6 * calK, pos.y + 0.4 - 0.25 * calK, pos.z + sz * 0.6 * calK, lerp(2.2, 1.4, calK), '#fff4e8'); }
        // the colour floods out from her face on the sheet, under the boot log's VISION · COLOUR, and is done in a second (HQ, 2026-11-07)
        const pen = typeof Pencil !== 'undefined' && Pencil.live, fu = clamp01((f.cal - 0.3) / 1.0);
        if (pen && !free && fu > 0) { const P = faceP.clone().project(R.camera); Pencil.flood = { x: P.x * 0.5 + 0.5, y: P.y * 0.5 + 0.5, r: 1.5 * Ease.outCubic(fu) * (1 - Ease.inOutSine(clamp01((f.cal - 2.3) / 0.9))), a: 1 }; } else if (typeof Pencil !== 'undefined') Pencil.flood = null;
        if (pen) gl.style.filter = `blur(${(1 - clamp01(f.povT / 4)) * 2.5 * (1 - calK)}px)`; else gl.style.filter = `grayscale(${1 - calK}) contrast(${lerp(1.35 + 0.3 * Math.sin(t * 7), 1, calK)}) brightness(${lerp(1.2, 1, calK)}) blur(${(1 - clamp01(f.povT / 4)) * 2.5 * (1 - calK)}px)`;
        gl.style.transform = `rotate(${180 * (1 - calK)}deg) translate(${crand(-sh, sh)}px, ${crand(-sh, sh)}px)`;
        if (free && f.povT > 4 && f.gaze < 0.1) ProUI.set('.pu-prompt', `${Touch.on ? 'DRAG' : 'MOUSE · ' + Input.label('fwd') + Input.label('left') + Input.label('back') + Input.label('right')} · LOOK AROUND`); else ProUI.set('.pu-prompt', '');
        const bar = Math.round(clamp01(f.gaze / 1.3) * 8), lines = ['NEURAL IMPLANT · FIRMWARE 1.0.0', 'FIRMWARE SIGNED · PLUTO REGIONAL · VALID', 'MOTOR CONTROL ······ CALIBRATING', 'VESTIBULAR ········· ' + (free ? '▓'.repeat(bar) + '░'.repeat(8 - bar) : 'OK'), 'VISION ············· ' + (fu > 0 ? 'COLOUR' : 'GREYSCALE'), 'HEARING ············ OK', 'KNOWLEDGE BANK ····· 0.0000001 %'];
        const n = Math.min(lines.length, Math.floor(f.povT / 0.55) + 1); if (n > f.nLines) { f.nLines = n; ProSound.play('boot', n); }
        ProUI.boot(lines.slice(0, n).join('\n') + (f.cal > 1.1 ? '\n\nHELLO.' : ''));
        if (f.cal > 3.4) Pro.done();
      }
    },
    leave(M) { ProUI.boot(''); if (typeof Pencil !== 'undefined') Pencil.flood = null; },
    skip(M) { ProUI.boot(''); if (typeof Pencil !== 'undefined') Pencil.flood = null; },
  },
  // ── 2 · first steps: he toddles to her and falls head-first just short; she looks at him, confused (Storyboard, "First Steps") ──
  // As Clyde you walk (too fast or too sharp a turn and you sit down); as Vee you draw on the wall while he comes. Co-op: each your own.
  { id: 'steps', fadeIn: 600, tail: 1.4, song: 'lullaby',
    stamp: () => '7736-10-02 16:20:33 · FIRST STEPS',
    enter(M, Pro) {
      const O = M.O, K = SetKit, f = M.f;
      K.room(M, 10, 3.2, 7, '#0c0a0d', '#141016');
      const back = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), new THREE.MeshBasicMaterial({ color: '#2a1c17' })); back.position.set(O.x, O.y + 1.6, O.z - 3.49); M.root.add(back); // the wall they're seen against: warm, so the children read as shapes
      const rug = new THREE.Mesh(new THREE.CircleGeometry(1.8, 32), new THREE.MeshBasicMaterial({ color: '#24171a' })); rug.rotation.x = -Math.PI / 2; rug.position.set(O.x - 0.5, O.y + 0.005, O.z + 0.2); M.root.add(rug);
      K.box(M, 3.2, 0.06, 0.06, K.lit('#ffb060'), -2.2, 2.9, -3.45); K.box(M, 0.9, 1.6, 0.5, K.solid('#18141a'), -4.2, 0.8, -2.9); K.box(M, 0.4, 0.04, 0.3, K.lit('#ffe8c4'), -4.2, 1.62, -2.9);
      { // a toddler's room worth drawing (2026-11-04, FB-1214: on the sheet it was a floor and a wall): a crib's slats, a low table, a stack of
        // blocks, a ball, cushions against the wall, a porthole onto the street; round and simple shapes, clear of the walk from him to her
        const d = K.solid('#1a1519'), d2 = K.solid('#141116'), add = (geo, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(O.x + x, O.y + y, O.z + z); m.rotation.set(rx, ry, 0); M.root.add(m); return m; };
        for (let i = 0; i < 9; i++) add(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), d, 2.55 + i * 0.12, 0.43, -1.15); for (const y of [0.12, 0.76]) add(new THREE.BoxGeometry(1.1, 0.06, 0.08), d2, 3.03, y, -1.15); // the crib's side
        add(new THREE.BoxGeometry(1.1, 0.06, 0.62), d2, 3.03, 0.14, -1.45); for (const x of [2.5, 3.56]) add(new THREE.BoxGeometry(0.07, 0.82, 0.62), d2, x, 0.41, -1.45);
        add(new THREE.BoxGeometry(0.9, 0.05, 0.6), d, 3.3, 0.4, 1.7, 0.3); for (const [x, z] of [[-0.36, -0.22], [0.36, -0.22], [-0.36, 0.22], [0.36, 0.22]]) add(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), d2, 3.3 + x * 0.95 - z * 0.3, 0.19, 1.7 + z + x * 0.3); // a low table
        for (const [x, y, z, r, sz] of [[2.2, 0.07, 0.5, 0.2, 0.14], [2.36, 0.07, 0.55, -0.3, 0.14], [2.28, 0.21, 0.52, 0.6, 0.13], [2.5, 0.07, 0.3, 0.1, 0.12]]) add(new THREE.BoxGeometry(sz, sz, sz), d, x, y, z, r); // blocks
        add(new THREE.SphereGeometry(0.16, 20, 14), d, -1.9, 0.16, -1.5); // a ball
        for (const [x, r] of [[-2.9, 0.2], [-2.35, -0.15]]) { const c = add(new THREE.SphereGeometry(0.34, 20, 14), d2, x, 0.2, -3.15, r); c.scale.set(1, 0.6, 0.55); } // cushions
        const port = add(new THREE.CircleGeometry(0.45, 36), K.lit('#3a2c24'), -1.4, 1.95, -3.47); add(new THREE.TorusGeometry(0.45, 0.06, 8, 36), d2, -1.4, 1.95, -3.46); add(new THREE.BoxGeometry(0.9, 0.04, 0.04), d2, -1.4, 1.95, -3.45); } // a porthole
      f.wall = drawWall(M, 2.6, 1.05, 1.5, 0.7, -3.48); f.u = 0.4; f.v = 0.4; f.wob = 0; f.fallT = -1; f.turnT = -1; f.plopT = -1;
      const he = Pro.hero === 'clyde';
      f.clyde = Pro.kid(M, 'clyde', 'toddler', { x: O.x - 3.2, y: O.y, z: O.z + 1.6, yaw: 1.2, bounds: [O.x - 4.6, O.x + 4.6, O.z - 3.1, O.z + 3.1] });
      f.vee = Pro.kid(M, 'vee', 'toddler', { x: O.x + 1.5, y: O.y, z: O.z - 2.85, yaw: Math.PI });
      M.me = he ? f.clyde : f.vee; M.other = he ? f.vee : f.clyde;
      f.vee.act = (e, out) => { KP.sit(e, out); const T = f.wall.at(f.u, f.v), N = e.J.neck, s = e.scale, ya = e.yaw; let a = wrapAngle(Math.atan2(T.x - N.x, T.z - N.z) - ya); out.aR = clamp(a, -0.6, 1.2); out.rR = Math.min(Math.hypot(T.x - N.x, T.z - N.z) / s, 0.42); out.yR = clamp((T.y - N.y) / s, -0.5, 0.25); out.hdP = 0.15; if (f.turnT >= 0) { const k = Ease.outCubic(clamp01(f.turnT / 0.7)); out.hdY = -1.1 * k; out.cYaw = -0.45 * k; out.roll = 0.18 * k * Math.sin(Math.min(f.turnT, 2.2) * 1.4); out.aR = lerp(out.aR, 0.9, k); out.yR = lerp(out.yR, -0.3, k); } };
      f.clyde.lookAt = new V3(f.vee.x, f.vee.y + 0.5, f.vee.z);
      cutTo(new V3(O.x - 1, O.y + 0.8, O.z + 3.6), new V3(O.x - 0.5, O.y + 0.4, O.z - 0.5)); ProUI.letterbox(true);
    },
    tick(M, dt, Pro) {
      const O = M.O, f = M.f, C = f.clyde, V = f.vee, he = Pro.hero === 'clyde', coop = Pro.coop;
      FX.keyLight(O.x - 0.5, O.y + 2.4, O.z + 0.8, 1.1, '#ffc890'); FX.keyLight(V.x, O.y + 1.2, V.z + 0.3, 0.7, '#ffb65c'); // the room's lamp; the wall's glow on her
      // the camera: low, at their height, between them; closer when he falls
      const w = he ? 0.4 : 0.72, mx = lerp(C.x, V.x, w), mz = lerp(C.z, V.z, w), close = f.fallT >= 0 ? Ease.inOutSine(clamp01(f.fallT / 1.2)) : 0; // (the shot leans toward the player's own child)
      const sep = Math.hypot(C.x - V.x, C.z - V.z);
      // composed (D, 2026-11-07: the wide two-shot was a near-empty sheet, him a sliver at the edge, her a speck): over his shoulder at a
      // toddler's height, his back the frame's dark foreground on the left third, her at the wall beyond him; as he nears, the shot holds
      // on her (the separation eases it in); closer when he falls
      const dx = (V.x - C.x) / (sep || 1), dz = (V.z - C.z) / (sep || 1), back = 0.75 + Math.min(sep, 4) * 0.12;
      const ox = C.x - dx * back - dz * 0.6, oz = C.z - dz * back + dx * 0.6, lx = lerp(C.x, V.x, 0.62), lz = lerp(C.z, V.z, 0.62);
      shot(new V3(lerp(ox, V.x - 0.7, close), O.y + lerp(0.55, 0.5, close), lerp(oz, V.z + 1.6, close)), new V3(lerp(lx, V.x - 0.4, close), O.y + lerp(0.4, 0.38, close), lerp(lz, mz - 0.4, close)), 2.2, -4);
      // her crayon: the player's stick (Vee), or a scribble of her own (Clyde's side), or the link (co-op)
      if (!he) { const st = Input.stick(), mv = Math.hypot(st[0], st[1]) > 0.15; f.u = clamp(f.u + st[0] * 0.4 * dt, 0.05, 0.95); f.v = clamp(f.v + st[1] * 0.4 * dt, 0.08, 0.92); if (f.turnT < 0 && (mv || holding('attack'))) { f.wall.draw(f.u, f.v); ProSound.play('scribble', 1, 0.07); } else f.wall.lift(); M.myAct = `${f.u.toFixed(3)},${f.v.toFixed(3)},${mv || holding('attack') ? 1 : 0}`; if (M.t > 2 && M.t < 7) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : 'MOVE'} · DRAW`); else ProUI.set('.pu-prompt', ''); }
      else if (coop && M.otherAct) { const [u, v, d] = M.otherAct.split(',').map(Number); f.u = u; f.v = v; if (d) f.wall.draw(u, v); else f.wall.lift(); }
      else if (f.turnT < 0) { const t = M.t * 0.9; f.u = 0.3 + 0.2 * Math.sin(t * 1.3) + 0.08 * Math.sin(t * 4.1); f.v = 0.45 + 0.25 * Math.sin(t * 2.1 + 1); f.wall.draw(f.u, f.v); }
      // his walk: the player's (Clyde), his own (Vee's side), or the link
      if (f.fallT < 0) {
        let wx = 0, wz = 0;
        if (he) { [wx, wz] = stickWorld(C.walk); if (M.t > 1.5 && M.t < 6 && Math.hypot(wx, wz) < 0.05) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : 'MOVE'} · WALK TO HER`); else ProUI.set('.pu-prompt', ''); }
        else if (!coop && M.t > 2.5) { const to = new V3(V.x - 0.2 - C.x, 0, V.z + 0.5 - C.z), d = to.length(), wig = Math.sin(M.t * 1.7) * 0.5; if (d > 0.01) { to.normalize(); wx = (to.x + to.z * wig) * C.walk * 0.85; wz = (to.z - to.x * wig) * C.walk * 0.85; } if (!f.aiPlop && d < 2.4) { f.aiPlop = true; f.plopT = 0; } }
        if (!he && coop) { /* the link moves him */ }
        else if (f.plopT >= 0) { f.plopT += dt; C.step(dt, 0, 0, 10); C.act = (e, out) => KP.plop(e, out, clamp01(f.plopT / 1.3)); if (f.plopT > 1.4) { f.plopT = -1; C.act = null; f.wob = 0; } }
        else {
          const v0 = Math.hypot(C.vx, C.vz), y0 = C.yaw; C.step(dt, wx, wz, 3);
          const v = Math.hypot(C.vx, C.vz), turn = Math.abs(wrapAngle(C.yaw - y0)) / Math.max(dt, 1e-4);
          if (he) { f.wob = Math.max(0, f.wob + ((v / C.walk) ** 3 * 0.22 + Math.min(turn, 6) * 0.03 + Math.abs(v - v0) / Math.max(dt, 1e-4) * 0.01 - 0.16) * dt); if (f.wob > 1) { f.plopT = 0; ProSound.play('plop'); } }
          C.sway = Math.sin(C.time * 6.3) * 0.1 * Math.min(1, f.wob + 0.3);
          if (Math.floor(C.runPhase / Math.PI) !== Math.floor((C.runPhase - 0.3) / Math.PI) && v > 0.1) ProSound.play('pat', 0.8, 0.12);
        }
        // the fall: a step from her, he goes head-first (always: the falls are on purpose, a thread through the game)
        if ((he || !coop) && Math.hypot(V.x - C.x, V.z - C.z) < 0.9 && f.plopT < 0) { f.fallT = 0; C.vx = C.vz = 0; Pro.ev('fall'); }
      }
      if (f.fallT >= 0) {
        f.fallT += dt; const k = clamp01(f.fallT / 0.55); C.act = (e, out) => KP.facedown(e, out, k);
        if (f.fallT < 0.55) { C.x += Math.sin(C.yaw) * 0.5 * dt; C.z += Math.cos(C.yaw) * 0.5 * dt; }
        if (!f.thud && f.fallT > 0.5) { f.thud = true; ProSound.play('thud'); Cam.addTrauma && Cam.addTrauma(0.08); }
        if (f.turnT < 0 && f.fallT > 0.9) { f.turnT = 0; }
      }
      if (f.turnT >= 0) { f.turnT += dt; V.lookAt = null; if (f.turnT > 2.8) Pro.done(); }
      C.lookAt = f.fallT < 0 ? new V3(V.x, V.y + 0.5, V.z) : null;
    },
    onEv(M, n) { if (n === 'fall' && M.f.fallT < 0) { M.f.fallT = 0; } },
  },
  // ── 3 · ages 6-8: the vending machine. Each does their half; it dumps everything; a drone; the first run (Storyboard, "Ages 6-8") ──
  { id: 'vending', fadeIn: 700, tail: 1.4, song: 'lullaby', clock: DAY(19, 40),
    stamp: () => '7742-03-21 19:40:12 · THE LOWER RING',
    enter(M, Pro) {
      const f = M.f, he = Pro.hero === 'clyde', Y = M.O.y, r = Place.rnd(11);
      // the Lower Ring (the map: the ring street round the Heart, the market, the stalls): one street of stalls under the housing pods, lamps
      // strung across it, the Heart close and huge at the street's end (the ring is a kilometre from it, the nearest it stands to anything)
      Place.floor(M, 40, 110, 2, 40, '#0c0d11'); for (let z = 70; z > -8; z -= 4.5) Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 1.6), SetKit.lit('#6a4a26')), 2, 0.004, z);
      for (let z = 69; z > -6; z -= 3.6) { if (Math.abs(z - 58) > 1.5) Place.stall(M, 11, z, -Math.PI / 2, ['#ffb65c', '#ff8a5a', '#7adae6', '#ffd9a8'][(r() * 4) | 0], r); Place.stall(M, -6.5, z + 1.2, Math.PI / 2, ['#ffb65c', '#f18b9a', '#ffd9a8'][(r() * 3) | 0], r); }
      for (let z = 72; z > -8; z -= 6.5) { Place.pods(M, 15 + r() * 2, z, 2 + ((r() * 3) | 0), r, Math.PI / 2, 0.45, -1); Place.pods(M, -10.5 - r() * 2, z, 2 + ((r() * 3) | 0), r, Math.PI / 2, 0.45, 1); }
      for (let z = 66; z > -4; z -= 9) Place.string(M, -6, 11, z, 5.6, 1.0, 4, z % 2 ? '#ffcf86' : '#ffb65c');
      Place.heart(M, -90, -760, 270); Place.dome(M, 2, 30, 160); Place.stars(M, 0, 0); Place.horizon(M, 2, 30, '#4a3022'); for (let z = 66; z > -4; z -= 9) Place.pool(M, 2.5, z, 4.5, '#ffcf86', 0.22);
      f.vm = vendingMachine(M, 8.6, 58, -Math.PI / 2); // against the stalls, facing the street
      f.portAt = f.vm.at(0.38, 0.75); f.sideAt = f.vm.at(0.95, 0); f.prog = { clyde: 0, vee: 0 }; f.phase = 'work'; f.cans = []; f.dr = drone(M); f.dr.x = 15; f.dr.y = 6; f.dr.z = 48;
      const B = [-4.5, 9.4, 4, 72]; f.clyde = Pro.kid(M, 'clyde', 'child', { x: 4.2, y: Y, z: 62.5, yaw: 2.4, bounds: B }); f.vee = Pro.kid(M, 'vee', 'child', { x: 5.2, y: Y, z: 63.4, yaw: 2.2, bounds: B });
      M.me = he ? f.clyde : f.vee; M.other = he ? f.vee : f.clyde;
      // his console: a little lit slab in his hand; her screwdriver
      const con = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.08), SetKit.lit('#7adae6')); M.root.add(con); f.con = con;
      const drv = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), SetKit.lit('#ffe8c4')); M.root.add(drv); f.drv = drv;
      cutTo(new V3(1.2, Y + 1.6, 66), new V3(7.2, Y + 0.8, 59)); ProUI.letterbox(false);
    },
    tick(M, dt, Pro) {
      const f = M.f, C = f.clyde, V = f.vee, he = Pro.hero === 'clyde', me = M.me, mine = he ? 'clyde' : 'vee', theirs = he ? 'vee' : 'clyde', coop = Pro.coop, Y = M.O.y;
      FX.keyLight(8.1, Y + 1.4, 58, 1.2, '#7adae6');
      f.con.position.copy(C.J.haR).addScaledVector(C.J.cF, 0.04); f.con.quaternion.setFromAxisAngle(new V3(0, 1, 0), C.yaw); f.drv.position.copy(V.J.haR); f.drv.quaternion.setFromUnitVectors(new V3(0, 1, 0), V.J.cF);
      if (f.phase === 'work') {
        const spot = (who) => (who === 'clyde' ? f.portAt : f.sideAt), k = he ? C : V, sp = spot(mine), d = Math.hypot(k.x - sp.x, k.z - sp.z);
        // mine: walk to my place, then hold to do my half
        if (d > 0.45 || f.prog[mine] >= 1) { const [wx, wz] = stickWorld(me.walk); me.step(dt, wx, wz); me.act = null; ProUI.set('.pu-prompt', f.prog[mine] >= 1 ? '' : (he ? 'THE PORT' : 'THE SIDE PANEL') + ' · WALK OVER'); }
        else { me.step(dt, 0, 0); me.face(f.vm.g.position.x, f.vm.g.position.z, dt); const act = holding('use', 'attack'); me.act = act ? (he ? KP.type : KP.pry) : null; if (act) { f.prog[mine] = Math.min(1, f.prog[mine] + dt / 3.2); if (cchance(dt * (he ? 9 : 14))) ProSound.play(he ? 'bleep' : 'rattle'); } M.myAct = String(f.prog[mine].toFixed(2));
          ProUI.set('.pu-prompt', `${Touch.on ? 'HOLD' : 'HOLD ' + Input.label('use')} · ${he ? 'BYPASS ' : 'PRY '}${Math.round(f.prog[mine] * 100)}%`); }
        // theirs: the link, or their own (they walk over and do their half, a little slower)
        const o = M.other, osp = spot(theirs);
        if (coop) { f.prog[theirs] = Math.max(f.prog[theirs], +(M.otherAct || 0)); o.act = f.prog[theirs] > 0 && f.prog[theirs] < 1 && Math.hypot(o.x - osp.x, o.z - osp.z) < 0.6 ? (he ? KP.pry : KP.type) : null; }
        else { const od = Math.hypot(o.x - osp.x, o.z - osp.z); if (od > 0.35 && f.prog[theirs] < 1) { const tx = (osp.x - o.x) / od, tz = (osp.z - o.z) / od; o.step(dt, tx * o.walk * 0.8, tz * o.walk * 0.8); o.act = null; } else { o.step(dt, 0, 0); o.face(f.vm.g.position.x, f.vm.g.position.z, dt); if (M.t > 3 && f.prog[theirs] < 1) { o.act = he ? KP.pry : KP.type; f.prog[theirs] = Math.min(1, f.prog[theirs] + dt / 4.5); } else o.act = null; } }
        f.vm.panel.position.x = 0.535 + 0.06 * f.prog.vee; f.vm.panel.rotation.y = 0.4 * f.prog.vee * f.prog.vee; f.vm.port.material = SetKit.lit(f.prog.clyde >= 1 ? '#7adae6' : '#ffb65c');
        shot(new V3(me.x - 3.6, Y + 1.5, me.z + 3.4), new V3((me.x + 8.4) / 2, Y + 0.8, (me.z + 58) / 2), 2.4, -6);
        if (f.prog.clyde >= 1 && f.prog.vee >= 1) { // it gives: everything onto the pavement, an alarm, a drone out of the market
          f.phase = 'run'; f.runT = 0; ProUI.set('.pu-prompt', ''); ProSound.play('dump'); ProSound.play('alarm'); Cam.addTrauma && Cam.addTrauma(0.15);
          for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), SetKit.lit(['#ffb65c', '#f18b9a', '#ffe8c4', '#ff6a3a'][i % 4])); m.position.set(8.0, Y + 0.9 + Math.random() * 0.8, 58 + crand(-0.3, 0.3)); M.root.add(m); f.cans.push({ m, vx: crand(-3.5, -1), vy: crand(1, 3.5), vz: crand(-1.5, 1.5), spin: crand(-12, 12) }); }
          f.vm.front.material = SetKit.lit('#ff4a3a'); C.act = V.act = null;
        }
      } else { // the run: down the street, away from the drone, to the arch
        f.runT += dt; const [wx, wz] = stickWorld(me.run); me.step(dt, wx, wz, 5);
        const o = M.other; if (!coop) { const tx = me.x + (he ? 1.1 : -1.1), tz = me.z + 0.6, dx = tx - o.x, dz = tz - o.z, dd = Math.hypot(dx, dz); o.step(dt, dd > 0.1 ? dx / dd * Math.min(o.run, dd * 3) : 0, dd > 0.1 ? dz / dd * Math.min(o.run, dd * 3) : 0, 5); }
        const away = f.runT > 1.6 ? 1 : 0, lead = Math.min(me.z, M.other.z), gone = lead < 14;
        if (f.runT > 0.8) { const tx = (C.x + V.x) / 2, tz = (C.z + V.z) / 2 + 3.2, sp = gone ? -2 : 2.6; f.dr.x += clamp(tx - f.dr.x, -sp * dt * 2, sp * dt * 2); f.dr.z += gone ? 3 * dt : clamp(tz - f.dr.z, -sp * dt, sp * dt); f.dr.y = damp(f.dr.y, gone ? 7 : 2.6, 2, dt); }
        f.dr.g.position.set(f.dr.x, Y + f.dr.y + Math.sin(M.t * 3) * 0.08, f.dr.z); FX.keyLight(f.dr.x, Y + f.dr.y - 0.4, f.dr.z, 1.1, Math.sin(M.t * 14) > 0 ? '#ff3a3a' : '#5ab0ff'); f.dr.eye.material.color.set(Math.sin(M.t * 14) > 0 ? '#ff3a3a' : '#5ab0ff'); if (f.runT > 0.8 && !gone) ProSound.play('whir', 1, 0.9);
        if (away && f.runT < 4.5) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : Input.label('fwd')} · RUN`); else ProUI.set('.pu-prompt', '');
        // closer (D, 2026-11-07: from 6 m behind they were specks; a camera leading them swung through the machine and the kids as they split)
        shot(new V3(me.x + 1.7, Y + 1.5, me.z + 3.0), new V3(me.x - 0.2, Y + 0.8, me.z - 3.5), 3, -2);
        if (gone && !f.slow) { f.slow = true; f.slowT = 0; }
        if (f.slow) { f.slowT += dt; if (f.slowT > 1) { C.act = V.act = KP.laugh; } if (f.slowT > 3.2) Pro.done(); }
      }
      for (const c of f.cans) { if (c.m.position.y > Y + 0.05 || c.vy > 0) { c.vy -= 9.8 * dt; c.m.position.x += c.vx * dt; c.m.position.y = Math.max(Y + 0.045, c.m.position.y + c.vy * dt); c.m.position.z += c.vz * dt; c.m.rotation.z += c.spin * dt; if (c.m.position.y <= Y + 0.046 && c.vy < 0) { c.vy = -c.vy * 0.3; c.vx *= 0.6; c.vz *= 0.6; c.spin *= 0.5; if (Math.abs(c.vy) < 0.4) c.vy = 0; } } }
    },
    onEv(M, n) { },
  },

  // ── 4 · ages 14-15: their robot. The first parry in the game, on the real Player and the one parry (Storyboard, "Ages 14-15") ──
  // The arms are the brute's swings (slow, obvious). Clyde tries to shut it down from his console; Vee cuts it apart. Then they laugh.
  { id: 'robot', place: 'yard', fadeIn: 700, tail: 1.6, song: 'lullaby_teen', clock: DAY(21, 5),
    stamp: () => '7749-08-09 21:05:44 · THE SCRAPYARD',
    // (D, the brief: one drawing per memory: the pool on the teen and the arm coming in, the machine a dark mass in front)
    focus: (M) => { const e = Enemies.list.find((q) => q.type === 'brute' && q.alive); return e ? new V3(lerp(e.x, Player.x, 0.7), 1.2, lerp(e.z, Player.z, 0.7)) : new V3(Player.x, 1.1, Player.z); }, focusR: 0.26,
    enter(M, Pro) {
      const f = M.f, he = Pro.hero === 'clyde', other = Pro.otherHero();
      Game.begin(true); Game.mode = 'prologue'; Player.setHero(Pro.hero, true); Player.init(-2.5, 14); Player.y = 0; Player.onGround = true; Player.yaw = Math.PI; Player.visible = true; Cam.yaw = 0; Cam.look.set(-2.5, 1.3, 14); Cam.pos.set(-2.5, 3, 19);
      // the teenager: a younger body on the real Player for this fight (prologue.js only; the grown one comes back after)
      f.H = Pro.hero; f.oldFig = Player.fig; const T = kidFigure(Pro.hero, KID_AGES.teen.k); f.teen = T; Player.figs[f.H] = T.fig; Player.fig = T.fig; Player.build = T.build; Player.scale = KID_AGES.teen.s; f.oldFig.setVisible(false);
      if (Pro.coop && Partner.fig) { f.pOld = Partner.fig; const PT = kidFigure(other, KID_AGES.teen.k); f.pTeen = PT; if (Partner.figs) Partner.figs[other] = PT.fig; Partner.fig = PT.fig; Partner.build = PT.build; Partner.scale = KID_AGES.teen.s; f.pOld.setVisible(false); }
      else { f.pal = Pro.kid(M, other, 'teen', { x: other === 'clyde' ? -6.5 : 4.5, z: 15, yaw: 2.6, world: true }); M.other = f.pal; }
      // his console on its stand, at the edge of the clearing
      f.desk = new THREE.Group(); f.desk.position.set(-6.5, 0, 16.2); M.root.add(f.desk); const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), SetKit.solid('#3a4252')); leg.position.y = 0.47; f.desk.add(leg); const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.4), SetKit.solid('#2a2e36')); top.position.y = 0.97; f.desk.add(top); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.3), SetKit.lit('#7adae6')); scr.position.set(0, 1.2, -0.12); scr.rotation.x = -0.3; f.desk.add(scr); f.scr = scr;
      // the Scrapyard (the map: "where the strip dies: the stripped resorts, the crane, their sandbox"): the clearing ringed by heaps of
      // stripped pods, the crane over it with one work lamp on its hook, the dead resorts behind, the Heart past them. The fight is the
      // real one on the town's yard (its ground and physics), so the campaign's own set is hidden under ours, not unloaded
      if (World.G) World.G.visible = false;
      { const S = { O: new V3(0, 0, 0), root: M.root }, r = Place.rnd(23), cx = -1.5, cz = 11, steel = SetKit.solid('#121318'); Place.floor(S, 90, 90, cx, cz, '#0e0d10'); Place.pool(S, cx, cz - 1, 9, '#ffcf86', 0.42); Place.horizon(S, cx, cz, '#3c2a20');
        // the wrecks: crushed pod shells and panels stacked in columns, straight edges and dark gaps (HQ's gate: heaps read as boulders)
        const wrecks = (x0, z0, ry, n) => { const dx = Math.cos(ry), dz = -Math.sin(ry); let u = 0;
          for (let i = 0; i < n; i++) { const w = 1.8 + r() * 1.2, h0 = 2 + ((r() * 3) | 0); let y = 0;
            for (let k = 0; k < h0; k++) { const bh = 0.7 + r() * 0.5, m = Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(w - 0.1 * k, bh, 1.5), k % 2 ? SetKit.solid('#16161b') : steel), x0 + dx * (u + w / 2) + (r() - 0.5) * 0.25, y + bh / 2, z0 + dz * (u + w / 2) + (r() - 0.5) * 0.25, ry + (r() - 0.5) * 0.12); m.rotation.z = (r() - 0.5) * 0.08; if (r() < 0.7) { const e = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1 * k, 0.035, 0.035), SetKit.lit(r() < 0.5 ? '#5a3a1e' : '#3a2616')); e.position.set(0, bh / 2, 0.75); m.add(e); } y += bh + 0.04; } // (a top edge catching the lamp: the stack reads in the dark)
            if (r() < 0.45) { const c = Place.add(S, new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.2, 3, 12), SetKit.solid('#0c0d10')), x0 + dx * (u + w / 2), y + 0.5, z0 + dz * (u + w / 2), ry); c.rotation.z = Math.PI / 2 + (r() - 0.5) * 0.5; }
            u += w + 0.3 + r() * 0.9; } };
        wrecks(-15, -5, 0, 9); wrecks(-11.5, 17, Math.PI / 2 - 0.15, 7); wrecks(10, -4, -Math.PI / 2 + 0.15, 7);
        // the crane: a lattice boom from its cab out of the left, over the clearing, the work lamp on its hook above the fight
        { const base = new V3(-13, 1.6, -3), tip = new V3(-1.5, 6.8, 7.2), L = base.distanceTo(tip), mid = base.clone().lerp(tip, 0.5), dir = tip.clone().sub(base).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dir), side = new V3(0, 0, 1).cross(dir).normalize();
          Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(3, 2.4, 2.6), steel), base.x - 1, 1.2, base.z); Place.add(S, new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), SetKit.lit('#3a2a1c')), base.x + 0.51, 1.7, base.z, Math.PI / 2);
          { const rim = new THREE.Mesh(new THREE.BoxGeometry(0.03, L, 0.03), SetKit.lit('#5a3a1e')); rim.quaternion.copy(q); rim.position.copy(mid).add(new V3(0, 0.09, 0)); M.root.add(rim); } // (the boom's top edge catching its own lamp)
          for (const o of [-0.35, 0.35]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.12, L, 0.12), steel); ch.quaternion.copy(q); ch.position.copy(mid).addScaledVector(side, o).add(new V3(0, -0.15 * Math.abs(o) / 0.35, 0)); M.root.add(ch); }
          for (let i = 0; i < 14; i++) { const p0 = base.clone().lerp(tip, i / 14).addScaledVector(side, -0.35), p1 = base.clone().lerp(tip, (i + 1) / 14).addScaledVector(side, 0.35), d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), steel); placeBetween(d, i % 2 ? p0 : p1, i % 2 ? p1 : p0); d.scale.set(1, p0.distanceTo(p1), 1); M.root.add(d); }
          M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([tip, new V3(tip.x, 5.3, tip.z)]), new THREE.LineBasicMaterial({ color: '#2a2b30' })));
          Place.add(S, new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 12, 1, true), steel), tip.x, 5.1, tip.z); Place.add(S, new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), SetKit.lit('#ffd9a0')), tip.x, 4.86, tip.z).rotation.x = Math.PI / 2; Place.add(S, glowSprite('#ffcf86', 5, 0.5), tip.x, 4.7, tip.z); }
        // the dead resort's sign over the wrecks (the strip dies here), the resorts' slabs behind it, the Heart past them
        for (const x of [2.2, 10.2]) Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(0.2, 8, 0.2), steel), x, 4, -11); { const bd = Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(9.4, 2, 0.15), SetKit.solid('#0b0b0e')), 6.2, 7.2, -11.1); bd.rotation.z = -0.05; Place.sign(S, 'PARADISE', 9, 1.8, 6.2, 7.2, -10.98, 0, '#ff9a6a', 0).rotation.z = -0.05; }
        for (let i = 0; i < 6; i++) { const w = 14 + r() * 14, h = 18 + r() * 26, x = -46 + i * 19 + r() * 6, z = -42 - r() * 18; Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(w, h, 10), SetKit.solid('#0a0a0d')), x, h / 2, z);
          for (let y = 3; y < h - 1; y += 3.2) if (r() < 0.8) Place.add(S, new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.25, 1.1), SetKit.solid('#141418')), x, y, z + 5.4); }
        Place.heart(S, 90, -820, 240); Place.dome(S, cx, cz, 130); Place.stars(S, cx, cz); }
      f.robot = robotBody(M); f.wake = 0; f.shut = 0; f.parries = Combat.stats.parries; f.hint = 0; f.end = -1;
      if (!Net.guest_) { const e = Enemies.spawn('brute', 0, 8, { spawn: 'walk', hpMult: 0.5, leash: World.area }); e.cooldown = 3.2; f.eId = e.netId; }
      ProUI.letterbox(false);
    },
    tick(M, dt, Pro) {
      const f = M.f, he = Pro.hero === 'clyde';
      if (Player.hp < 25) Player.hp = 25; // a memory isn't a test: nobody dies at fourteen
      FX.keyLight(-1.5, 4.6, 7.2, 1.3, '#ffcf86'); // (the crane's work lamp: the light the wrecks' edges catch)
      const e = Enemies.list.find((q) => q.type === 'brute') || null;
      // the montage watches it (no player's camera to keep, rule 5's ground): low from the side, the fourteen-year-old and the machine in profile
      // across the lamp's pool, the boom over them (Klaus's one key per shot; Combat Gods' low angle on the smaller fighter)
      if (Pro.montage && e && e.alive) { const dx = Player.x - e.x, dz = Player.z - e.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; const mx = lerp(e.x, Player.x, 0.55), mz = lerp(e.z, Player.z, 0.55), sd = Math.max(3.4, d * 1.05); shot(new V3(mx + uz * sd, 0.55, mz - ux * sd), new V3(mx, 1.5, mz), 2.4, -4); }
      if (e && !e.robot) { e.robot = f.robot; const r0 = e.render; e.render = function () { r0.call(this); this.fig.setVisible(false); }; }
      if (e) { f.robot.g.visible = true; f.robot.update(e, dt); f.robot.eye.material.color.set(e.state === 'attack' ? '#ff4a2a' : '#ffb65c'); }
      // the first wind-ups: the parry, named once (the arms are slow and obvious; the first one that rings off is the first parry of the game)
      if (e && e.alive && e.state === 'attack' && f.hint < 2 && !f.hinting) { f.hinting = true; f.hint++; Prompt.show(`${Touch.on ? 'PARRY' : Input.label('parry')} · PARRY`, { dur: 1.4 }); }
      if (e && e.state !== 'attack') f.hinting = false;
      if (Combat.stats.parries > f.parries && !f.firstParry) { f.firstParry = true; setTimeout(() => Prompt.show('That was a parry.', { dur: 2.4 }), 500); }
      // the other teen: at his console (Vee's side), or circling it, then the cut (Clyde's side)
      const pal = f.pal;
      if (pal) {
        if (pal.hero === 'clyde') { const sp = new V3(-6.5, 0, 16.75), d = Math.hypot(pal.x - sp.x, pal.z - sp.z); if (d > 0.3) { pal.step(dt, (sp.x - pal.x) / d * 1.6, (sp.z - pal.z) / d * 1.6); pal.act = null; } else { pal.step(dt, 0, 0); pal.face(-6.5, 15.8, dt); pal.act = KP.type; } f.shut = Math.min(1, f.shut + dt / 40); }
        else if (e && e.alive) { const a = M.t * 0.5, tx = e.x + Math.sin(a) * 4.5, tz = e.z + Math.cos(a) * 4.5, dx = tx - pal.x, dz = tz - pal.z, dd = Math.hypot(dx, dz); pal.step(dt, dd > 0.2 ? dx / dd * 2.5 : 0, dd > 0.2 ? dz / dd * 2.5 : 0); pal.lookAt = new V3(e.x, 1.2, e.z);
          if (e.hp < e.maxHp * 0.4 && !f.cut) { f.cut = 0; } }
        if (f.cut !== undefined && e && e.alive) { f.cut += dt; const dx = e.x - pal.x, dz = e.z - pal.z, dd = Math.hypot(dx, dz); pal.step(dt, dd > 1.2 ? dx / dd * 9 : 0, dd > 1.2 ? dz / dd * 9 : 0, 12); if (dd < 1.4 && !f.cutDone) { f.cutDone = true; e.takeHit({ dmg: 9999, dir: [dx / dd, dz / dd], power: 2, kind: 'cut' }); } }
      }
      f.scr.material.color.set(mixHex('#7adae6', '#ff6a3a', f.shut));
      if (pal && pal.hero === 'clyde' && f.shut >= 1 && e && e.alive && !Net.guest_) e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'cut' }); // his shutdown got there first: it powers down
      // the end: it's in pieces; they look at each other, worried, then laugh
      if (f.end < 0 && f.eId !== undefined && !e && M.t > 3) f.end = 0;
      if (f.end < 0 && Net.guest_ && f.seen && !e) f.end = 0; if (e) f.seen = true;
      if (f.end >= 0) { f.end += dt; if (f.end > 1.2 && pal) { pal.act = KP.laugh; pal.lookAt = new V3(Player.x, 1.4, Player.z); } if (f.end > 4.2) Pro.done(); }
    },
    leave(M, Pro) {
      const f = M.f; for (const e of Enemies.list) if (e.robot) e.alive = false; Enemies.reset();
      Player.figs[f.H] = f.oldFig; Player.fig = f.oldFig; Player.build = (HEROES[f.H] && HEROES[f.H].build) || BUILD.player; Player.scale = 1; f.teen.fig.dispose();
      if (f.pOld) { const o = Pro.otherHero(); if (Partner.figs) Partner.figs[o] = f.pOld; Partner.fig = f.pOld; Partner.build = (HEROES[o] && HEROES[o].build) || BUILD.player; Partner.scale = 1; f.pTeen.fig.dispose(); }
      Game.state = 'cutscene'; Player.visible = false; if (World.G) World.G.visible = true;
    },
    skip(M) { },
  },
  // ── 5 · ages 18-19: the walk home. Hands that keep touching and pulling apart; he tumbles, she catches his hand; back to back, the stars ──
  { id: 'walk', fadeIn: 700, tail: 1.8, song: 'lullaby_teen', clock: DAY(22, 30),
    stamp: () => '7753-11-30 22:31:05 · POD ROW',
    focus: (M) => { const f = M.f; return f.clyde && f.vee ? new V3().addVectors(f.clyde.J.haL, f.vee.J.haR).multiplyScalar(0.5) : null; }, focusR: 0.28, // (the hands that keep touching)
    enter(M, Pro) {
      const f = M.f, he = Pro.hero === 'clyde', Y = M.O.y, r = Place.rnd(17);
      // Pod Row (the map: "the cheap housing dome where they were born across one street"): home from the yard down the street of the two
      // windows, the descent's own street nineteen years on, the pods stacked either side, the lamps strung across, the dome's ribs and the
      // stars over it all for the look up at the end; at the street's end the two homes facing each other, a window lit in each
      Place.floor(M, 22, 80, 0, 42, '#0b0c10');
      for (let z = 76; z > 10; z -= 5.2) { if (Math.abs(z - 22) < 3) continue; Place.pods(M, 8 + r() * 1.2, z, 2 + ((r() * 3) | 0), r, Math.PI / 2, 0.4, -1); Place.pods(M, -8 - r() * 1.2, z, 2 + ((r() * 3) | 0), r, Math.PI / 2, 0.4, 1); }
      for (const sx of [-1, 1]) { Place.pods(M, sx * 7.6, 22, 3, Place.rnd(sx > 0 ? 5 : 9), Math.PI / 2, 0, sx > 0 ? -1 : 1); const w = Place.add(M, new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), SetKit.lit('#ffc888')), sx * 6.06, 4.45, 22, -sx * Math.PI / 2), g = glowSprite('#ffb65c', 4.5, 0.35); g.position.copy(w.position).add(new V3(-sx * 0.3, 0, 0)); M.root.add(g); Place.add(M, new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 40), SetKit.lit('#6a4a26')), sx * 6.04, 4.45, 22, -sx * Math.PI / 2); }
      for (let z = 70; z > 14; z -= 8) Place.string(M, -8, 8, z, 6.8, 1.3, 3);
      Place.dome(M, 0, 40, 150); Place.stars(M, 0, 30); Place.heart(M, 60, -760, 260); Place.horizon(M, 0, 40, '#3a2820'); for (let z = 70; z > 14; z -= 8) Place.pool(M, 0, z, 3.6, '#ffcf86', 0.2);
      const B = [-3, 3, 12, 76]; f.clyde = Pro.kid(M, 'clyde', 'adult', { x: -0.4, y: Y, z: 64, yaw: Math.PI, bounds: B }); f.vee = Pro.kid(M, 'vee', 'adult', { x: 0.4, y: Y, z: 64, yaw: Math.PI, bounds: B });
      M.me = he ? f.clyde : f.vee; M.other = he ? f.vee : f.clyde; f.phase = 'walk'; f.brush = 0; f.nextBrush = 2.5; f.tripZ = 42; f.catch = -1;
      // their tools: his toolbox, her salvage cutter
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.16), SetKit.solid('#5a3a26')); M.root.add(box); f.box = box;
      const cut = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6), SetKit.solid('#2a2630')); h.position.y = -0.1; cut.add(h); const bl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.008), SetKit.lit('#ffcf86')); bl.position.y = -0.55; cut.add(bl); M.root.add(cut); f.cut = cut;
      // inner hands: his left, her right, reaching out and pulling back (f.brush), then held
      f.clyde.post = (e, out) => { const k = f.brush; out.aR = lerp(out.aR, 1.85, k); out.rR = lerp(out.rR, e.build.sw + 0.2, k); out.yR = lerp(out.yR, -0.45, k); out.hdY = -0.55 * f.shy; };
      f.vee.post = (e, out) => { const k = f.brush; out.aL = lerp(out.aL, -1.85, k); out.rL = lerp(out.rL, e.build.sw + 0.2, k); out.yL = lerp(out.yL, -0.45, k); out.hdY = 0.55 * f.shy; };
      f.shy = 0; cutTo(new V3(2.4, Y + 1.9, 69), new V3(0, Y + 1.2, 62)); ProUI.letterbox(true);
    },
    tick(M, dt, Pro) {
      const f = M.f, C = f.clyde, V = f.vee, he = Pro.hero === 'clyde', me = M.me, o = M.other, coop = Pro.coop, Y = M.O.y;
      f.box.position.copy(C.J.haL).addScaledVector(new V3(0, -1, 0), 0.12); f.box.quaternion.setFromAxisAngle(new V3(0, 1, 0), C.yaw);
      f.cut.position.copy(V.J.haR); f.cut.quaternion.setFromAxisAngle(new V3(0, 1, 0), V.yaw); f.cut.rotation.x = 0.25;
      if (f.phase === 'walk') {
        const [wx, wz] = stickAxis(0, -1, me.walk); me.step(dt, wx * 0.5 + ((he ? -0.35 : 0.35) - me.x) * 0.8, wz, 4); // (down the middle of the street; the stick only leans)
        if (!coop) { const side = he ? -0.56 : 0.56, rx = -Math.cos(me.yaw), rz = Math.sin(me.yaw), tx = me.x - rx * side, tz = me.z - rz * side, dx = tx - o.x, dz = tz - o.z, dd = Math.hypot(dx, dz); o.step(dt, dd > 0.05 ? dx / dd * Math.min(o.walk * 1.3, dd * 3) : 0, dd > 0.05 ? dz / dd * Math.min(o.walk * 1.3, dd * 3) : 0, 5); }
        if (M.t > 1.5 && M.t < 5 && Math.hypot(wx, wz) < 0.05) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : Input.label('fwd')} · WALK HOME`); else ProUI.set('.pu-prompt', '');
        // the hands: every few metres they drift together, touch, and snap apart
        const moving = Math.hypot(me.vx, me.vz) > 0.4, near = Math.hypot(C.x - V.x, C.z - V.z) < 1.0;
        f.nextBrush -= moving ? dt : 0; if (f.nextBrush <= 0 && near) { f.brushT = 0; f.nextBrush = 3.5 + Math.random() * 2; }
        if (f.brushT !== undefined) { f.brushT += dt; const t = f.brushT; f.brush = t < 0.9 ? Ease.inOutSine(t / 0.9) : t < 1.05 ? 1 : Math.max(0, 1 - (t - 1.05) / 0.18); f.shy = t > 1.05 ? Math.max(0, 1 - (t - 1.3) / 1.2) : 0; if (t > 1.0 && !f.touched) { f.touched = true; ProSound.play('brush'); } if (t > 2.6) { f.brushT = undefined; f.touched = false; } }
        shot(new V3((C.x + V.x) / 2 + 3.6, Y + 1.0, (C.z + V.z) / 2 - 4.6), new V3((C.x + V.x) / 2, Y + 1.2, (C.z + V.z) / 2 + 0.6), 2.2, -10); // (ahead of them, low, the right-hand pods near: their faces and hands, the lamps strung over)
        // the curb: he tumbles. Vee catches his hand: the player's press on her side (late is still a catch, a little clumsier), her own on his
        if ((he || !coop) && Math.min(C.z, V.z) < f.tripZ && f.catch < 0) { f.phase = 'trip'; f.tripT = 0; f.catch = he || coop ? -1 : 0; Pro.ev('trip'); ProSound.play('pat', 1.6); }
      } else if (f.phase === 'trip') {
        f.tripT += dt; const k = clamp01(f.tripT / 0.7), caught = f.catch >= 0;
        C.act = (e, out) => { kidPose(Object.assign(e, { act: null }), out); e.act = C.act; out.lean = (caught ? lerp(0.9, 0.35, clamp01((f.tripT - f.catch) / 0.5)) : 1.2 * k); out.fRz = 0.45 * k; out.hy = -0.12 * k; out.aR = 0.4; out.rR = 0.45; out.yR = -0.1; };
        C.step(dt, Math.sin(C.yaw) * 1.4 * (1 - k), Math.cos(C.yaw) * 1.4 * (1 - k)); { const tx = C.x - Math.cos(C.yaw) * 0.55, tz = C.z + Math.sin(C.yaw) * 0.55; if (!coop || !he) V.step(dt, (tx - V.x) * 4, (tz - V.z) * 4, 8); } // (she lunges in beside him for his hand)
        if (!he && f.catch < 0) { ProUI.set('.pu-prompt', `${Touch.on ? 'TAP' : Input.label('use')} · CATCH HIM`); if (pressed('use', 'attack', 'parry', 'jump')) { f.catch = f.tripT; Pro.ev('catch'); ProUI.set('.pu-prompt', ''); } }
        if (f.catch < 0 && f.tripT > (he || !coop ? (he && !coop ? 0.35 : 1.2) : 9)) { f.catch = f.tripT; if (!he) Pro.ev('catch'); ProUI.set('.pu-prompt', ''); } // (she always gets him: on his side her own hands; on hers, late is still a catch)
        if (f.catch >= 0) { f.brush = 1; if (!f.caughtFx) { f.caughtFx = true; ProSound.play('catch'); } }
        shot(new V3((C.x + V.x) / 2 + 2.4, Y + 1.4, (C.z + V.z) / 2 + 2.8), new V3((C.x + V.x) / 2, Y + 1.0, (C.z + V.z) / 2), 3, -10);
        if (f.catch >= 0 && f.tripT - f.catch > 1.2) { f.phase = 'freeze'; f.fT = 0; C.act = null; }
      } else { // they freeze: can't let go, can't look at each other; then back to back, still holding hands, looking at the stars
        f.fT += dt; f.brush = 1; C.step(dt, 0, 0); V.step(dt, 0, 0);
        if (f.phase === 'freeze') { f.shy = Math.min(1, f.fT / 0.6); if (f.fT > 2.2) { f.phase = 'stars'; f.sT = 0; f.yaw0 = C.yaw; } }
        if (f.phase === 'stars') { f.sT += dt; const k = Ease.inOutSine(clamp01(f.sT / 1.4)); C.yaw = f.yaw0 + Math.PI / 2 * k; V.yaw = f.yaw0 - Math.PI / 2 * k; C.post2 = true; for (const K of [C, V]) K.lookAt = new V3(K.x, K.y + 30, K.z - 6); if (f.sT > 6.5) Pro.done(); }
        const mx = (C.x + V.x) / 2, mz = (C.z + V.z) / 2, up = f.phase === 'stars' ? Ease.inOutSine(clamp01((f.sT - 1.2) / 4.5)) : 0;
        shot(new V3(mx + lerp(1.4, 0.8, up), Y + lerp(0.95, 0.6, up), mz + lerp(2.4, 3.6, up)), new V3(mx, Y + lerp(1.0, 6.5, up), mz - lerp(0, 6, up)), 1.4, lerp(-12, 4, up)); // (low, looking up past them at the sky)
      }
    },
    onEv(M, n) { const f = M.f; if (n === 'trip' && f.phase === 'walk') { f.phase = 'trip'; f.tripT = 0; f.catch = -1; } if (n === 'catch' && f.catch < 0) f.catch = f.tripT || 0; },
  },

  // ── 6 · the proposal: on the old honeymoon strip, under the dead LOVE TOWN sign. She kneels; he lifts her and spins her; cut before the kiss ──
  { id: 'proposal', fadeIn: 700, tail: 1.2, song: 'lullaby_adult', clock: DAY(23, 10),
    stamp: () => '7755-01-17 23:10:40 · THE OLD HONEYMOON STRIP',
    focus: (M) => (M.f.ring ? M.f.ring.position : null), focusR: 0.3, // (the ring)
    enter(M, Pro) {
      const f = M.f, he = Pro.hero === 'clyde', Y = M.O.y, r = Place.rnd(41);
      // the Old Honeymoon Strip (the map: "the glass promenade along the cliff's edge, every window on the white heart ... dead to the north,
      // LOVE TOWN on its last sign"): the promenade between the glass and the dead hotels, the plain three kilometres below it, pale, its
      // convection cells drawn on it, the gate's work lights on its horizon, the Heart down the strip; the sign's tubes dark over the mark
      Place.floor(M, 10, 90, 0.5, 55, '#111218'); const steel = SetKit.solid('#0d0e12');
      for (let z = 12; z < 100; z += 3) { Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.14, 9, 0.14), steel), -4.6, 4.5, z); Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3), steel), -4.6, 1.05, z + 1.5); }
      Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 90), steel), -4.6, 9, 55); Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 90), SetKit.lit('#3a2c22')), -4.5, 1.12, 55);
      for (let z = 20; z < 96; z += 9) if (r() < 0.35 || Math.abs(z - 56) < 5) Place.add(M, glowSprite('#ffcf86', 1.6, 0.7), -4.3, 3.2, z);
      for (let i = 0; i < 7; i++) { const w = 10 + r() * 8, h = 16 + r() * 22, z = 12 + i * 13 + r() * 3; Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(10, h, w), SetKit.solid('#09090c')), 11, h / 2, z);
        for (let y = 3; y < h - 1; y += 3) Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, w - 1), SetKit.solid('#131318')), 5.6, y, z); if (r() < 0.4) Place.add(M, new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), SetKit.lit('#3a2a1c')), 5.95, 3 + ((r() * (h / 3 - 2)) | 0) * 3 + 1.4, z + (r() - 0.5) * (w - 3), -Math.PI / 2); }
      { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d8dde6'; g.fillRect(0, 0, 256, 256); const pts = []; for (let i = 0; i < 40; i++) pts.push([r() * 256, r() * 256]);
        const img = g.getImageData(0, 0, 256, 256), d = img.data; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let a = 1e9, b = 1e9; for (const [px, py] of pts) { const dx = Math.min(Math.abs(x - px), 256 - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), 256 - Math.abs(y - py)), q = dx * dx + dy * dy; if (q < a) { b = a; a = q; } else if (q < b) b = q; } const e = Math.sqrt(b) - Math.sqrt(a), k = e < 2 ? 0.62 + 0.15 * e : 1 - 0.06 * Math.sqrt(a) / 25, i = (y * 256 + x) * 4; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; } g.putImageData(img, 0, 0); // (the plain's cells, ~33 km across: troughs at their edges, each a little higher at its centre)
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.34, 0.37, 0.44), fog: false })); pl.rotation.x = -Math.PI / 2; pl.position.set(M.O.x - 640, Y - 40, M.O.z + 300); M.root.add(pl); // (three kilometres down, cheated to forty metres: its band under the horizon is the picture)
        const gate = []; for (let i = 0; i <= 80; i++) { const a = Math.PI * (0.1 + 0.8 * i / 80); gate.push(new V3(M.O.x - 1100, Y - 40 + Math.sin(a) * 70, M.O.z + 160 + Math.cos(a) * 70)); } M.root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(gate), new THREE.LineBasicMaterial({ color: '#ffb65c', fog: false }))); }
      for (const x of [-4.6, 4.9]) Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(0.22, 9.4, 0.22), steel), x, 4.7, 63); Place.add(M, new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.9, 0.12), SetKit.solid('#0b0b0e')), 0.15, 8.4, 63.08); Place.sign(M, 'LOVE TOWN', 9.2, 1.7, 0.15, 8.4, 62.98, Math.PI, '#ffb0a0', 0);
      Place.heart(M, 40, 820, 300); Place.stars(M, 0, 50); Place.horizon(M, 0, 50, '#2a2c38');
      const B = [-3.6, 4.4, 14, 96]; f.mark = new V3(0, Y, 57); f.clyde = Pro.kid(M, 'clyde', 'adult', { x: -0.6, y: Y, z: he ? 44 : 60, yaw: he ? 0 : Math.PI, bounds: B }); f.vee = Pro.kid(M, 'vee', 'adult', { x: 0.3, y: Y, z: he ? 57 : 46, yaw: he ? Math.PI : 0, bounds: B });
      M.me = he ? f.clyde : f.vee; M.other = he ? f.vee : f.clyde; f.phase = 'come'; f.kneel = -1; f.lift = -1;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 16), SetKit.lit('#ffe8c4')); M.root.add(ring); f.ring = ring; const rg = glowSprite('#ffe8c4', 0.18, 0.7); M.root.add(rg); f.rg = rg;
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), new THREE.MeshBasicMaterial({ color: '#f1b29c', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(0, Y + 0.03, 57); M.root.add(glow); f.glow = glow;
      cutTo(new V3(4, Y + 2.2, 40), new V3(0, Y + 6, 64)); ProUI.letterbox(true);
    },
    tick(M, dt, Pro) {
      const f = M.f, C = f.clyde, V = f.vee, he = Pro.hero === 'clyde', me = M.me, o = M.other, coop = Pro.coop, Y = M.O.y;
      f.ring.position.copy(V.J.haR).addScaledVector(V.J.cF, 0.03); f.rg.position.copy(f.ring.position); f.rg.visible = f.ring.visible = f.kneel >= 0 && f.lift < 0;
      f.glow.material.opacity = f.phase === 'come' ? 0.15 + 0.1 * Math.sin(M.t * 3) : 0;
      if (f.phase === 'come') {
        const [wx, wz] = stickAxis(0, 1, me.walk); me.step(dt, wx * 0.6, wz, 4);
        if (!coop) { // the other waits at the mark, facing whoever comes
          const sp = he ? f.mark : new V3(0, Y, 58.2); const d = Math.hypot(o.x - sp.x, o.z - sp.z); if (d > 0.2) o.step(dt, (sp.x - o.x) / d * o.walk, (sp.z - o.z) / d * o.walk); else { o.step(dt, 0, 0); o.face(me.x, me.z, dt); }
        }
        const d = Math.hypot(C.x - V.x, C.z - V.z);
        shot(new V3((C.x + V.x) / 2 + 3.8, Y + 2.0, Math.min(C.z, V.z) - 5.5), new V3((C.x + V.x) / 2, Y + 4.5, (C.z + V.z) / 2 + 4), 1.8, -2);
        if (M.t > 1.5 && d > 2.6) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : Input.label('fwd')} · ${he ? 'TO HER' : 'TO HIM'}`); else ProUI.set('.pu-prompt', '');
        if (d < 1.5) { // close: she kneels (her press, or her own on his side)
          me.step(dt, 0, 0); C.face(V.x, V.z, dt); V.face(C.x, C.z, dt);
          if (!he) { ProUI.set('.pu-prompt', `${Touch.on ? 'TAP' : Input.label('use')} · KNEEL`); if (pressed('use', 'attack', 'jump')) { f.kneel = 0; f.phase = 'kneel'; Pro.ev('kneel'); ProUI.set('.pu-prompt', ''); } }
          else if (!coop) { f.wait = (f.wait || 0) + dt; if (f.wait > 0.8) { f.kneel = 0; f.phase = 'kneel'; } }
        }
      } else if (f.phase === 'kneel') {
        f.kneel += dt; C.step(dt, 0, 0); V.step(dt, 0, 0); C.face(V.x, V.z, dt, 4); V.face(C.x, C.z, dt, 4); V.act = KP.kneel; C.lookAt = new V3(V.x, V.y + 0.9, V.z); V.lookAt = new V3(C.x, C.y + 1.6, C.z);
        if (f.kneel > 0.6 && !f.chimed) { f.chimed = true; ProSound.play('ring'); }
        { const dx = V.x - C.x, dz = V.z - C.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, sx = uz > 0 ? -1 : 1; shot(new V3(V.x + ux * 1.6 + uz * 1.7 * sx, Y + 0.9, V.z + uz * 1.6 - ux * 1.7 * sx), new V3(lerp(V.x, C.x, 0.6), Y + 1.3, lerp(V.z, C.z, 0.6)), 2.4, -12); } // (past her shoulder as she kneels, up at him: her back near, his face and the ring in the pool; from the glass's side either way, the dead hotels behind them)
        if (he) { if (f.kneel > 1.4) { ProUI.set('.pu-prompt', `${Touch.on ? 'TAP' : Input.label('use')} · LIFT HER`); if (pressed('use', 'attack', 'jump')) { f.lift = 0; f.phase = 'lift'; Pro.ev('lift'); ProUI.set('.pu-prompt', ''); ProSound.play('spin'); } } }
        else if (!coop && f.kneel > 2.4) { f.lift = 0; f.phase = 'lift'; ProSound.play('spin'); }
      } else { // lifted and spun, then set down, foreheads together, noses crossed, about to kiss for the first time: cut
        f.lift += dt; const L = f.lift, spin = L < 3.2 ? Ease.inOutSine(clamp01(L / 3.2)) * TAU * 1.5 : TAU * 1.5, up = L < 0.4 ? L / 0.4 : L < 3 ? 1 : Math.max(0, 1 - (L - 3) / 0.4);
        if (f.yaw0 === undefined) { f.yaw0 = C.yaw; }
        C.step(dt, 0, 0); C.yaw = f.yaw0 + spin; V.act = up > 0.05 ? KP.carried : null; C.act = up > 0.05 ? (e, out) => { const b = e.build; out.rR = out.rL = 0.24; out.aR = 0.35; out.aL = -0.35; out.yR = out.yL = -0.12; out.lean = -0.1; out.hdP = -0.3; } : null;
        const fx = Math.sin(C.yaw), fz = Math.cos(C.yaw); V.x = C.x + fx * lerp(0.42, 0.3, up); V.z = C.z + fz * lerp(0.42, 0.3, up); V.y = C.y + 0.42 * up; V.yaw = C.yaw + Math.PI; V.vx = V.vz = 0;
        if (L > 3.4) { C.lookAt = new V3(V.x, V.y + 1.62, V.z); V.lookAt = new V3(C.x, C.y + 1.66, C.z); C.act = (e, out) => { out.lean = 0.18; out.hdP = 0.35; out.rR = out.rL = 0.22; out.aR = 0.3; out.aL = -0.3; out.yR = out.yL = -0.3; }; V.act = (e, out) => { out.lean = 0.12; out.hdP = 0.2; out.rR = out.rL = 0.25; out.aR = 0.4; out.aL = -0.4; out.yR = out.yL = 0.05; }; }
        shot(new V3(C.x + 2.6, Y + 1.7, C.z - 1.6), new V3(C.x, Y + 1.55, C.z), L > 3.4 ? 1.2 : 2.5, L > 3.4 ? -14 : -6);
        if (L > 5.2) { ProUI.fade(1); Pro.done(); }
      }
    },
    onEv(M, n) { const f = M.f; if (n === 'kneel' && f.phase === 'come') { f.kneel = 0; f.phase = 'kneel'; } if (n === 'lift' && f.phase !== 'lift') { f.lift = 0; f.phase = 'lift'; } },
  },

  // ── 7 · the wedding: the aisle, the vows, the priest saying every word as if he means it; out of the doors, and the game begins ──
  { id: 'wedding', place: 'chapel', fadeIn: 700, tail: 0.01, song: 'lullaby_adult', clock: DAY(23, 41),
    stamp: () => '7755-04-26 23:41:02 · THE CHAPEL',
    enter(M, Pro) {
      const f = M.f, he = Pro.hero === 'clyde', X = TownArt.CHAPEL.aisle, D = TownArt.CHAPEL.dz, P1 = TownArt.CHAPEL.w > 16 ? 5 : 4.4, P2 = TownArt.CHAPEL.w > 16 ? 6.2 : 5.5; // (the chapel's frame: js/town.js TownArt.CHAPEL)
      // (they start 9.2 m down the aisle, at 29.3, not 38.5: the walk out to the doors' spot takes the 6.2 s, so its last steps are the song's last
      // notes; HQ's D, 2026-11-08, the seamless lane: "its last notes are the chapel doors", Storyboard.md)
      f.clyde = Pro.kid(M, 'clyde', 'adult', { x: X - 0.45, z: 29.3 + D, yaw: Math.PI, world: true }); f.vee = Pro.kid(M, 'vee', 'adult', { x: X + 0.45, z: 29.3 + D, yaw: Math.PI, world: true });
      M.me = he ? f.clyde : f.vee; M.other = he ? f.vee : f.clyde; f.phase = 'aisle'; f.line = -1;
      f.priest = Pro.extra(M, 'priest', { x: X, z: 13.7 + D, yaw: 0, rim: '#f2e6d0' }); f.priest.hold(PD({ hdP: 8, rR: 0.3, aR: 30, yR: -0.25, rL: 0.3, aL: -30, yL: -0.25 }));
      for (const [x, z, b, rim] of [[X - P1, 22 + D, 'clyde.mom', '#ffd9c0'], [X - P2, 22 + D, 'clyde.dad', '#cfe0ff'], [X + P1, 22 + D, 'vee.mom', '#ffc8d0'], [X + P2, 22 + D, 'vee.dad', '#d8f0e0']]) { const p = Pro.extra(M, b, { x, z, yaw: Math.PI + (x < X ? -0.45 : 0.45), rim, wear: 'best' }); p.hold(PD({ hdP: 6, rR: 0.3, aR: 30, yR: -0.25, rL: 0.3, aL: -30, yL: -0.25 })); } // their parents in the front pews, standing with everyone, hands folded
      // (on the chapel's floor, as the parents stand: the ground's height there is the roof's; drawn every frame, as the cast's people are, and
      // never handed to the far tier, which took them for good at the cut, decided from the last memory's camera)
      if (typeof Cast !== 'undefined' && Cast.group) wedGuests(X, (g) => { for (const p of g) { p.y = 0; p.farAt = 1e3; p.draw(); M.extras.push({ update() { if (!Kid.ff) p.draw(); }, dispose() { p.fig.dispose(); } }); } });
      // the chapel's end wall for the ceremony (the town's chapel stands open at the altar end): warm stone, a round window, candles
      { const wall = new THREE.Mesh(new THREE.PlaneGeometry(TownArt.CHAPEL.w - 0.8, 10.6), new THREE.MeshBasicMaterial({ color: '#2b1d16' })); wall.position.set(X, 5.3, 9.9 + D); M.root.add(wall);
        const rose = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), SetKit.lit('#ffb65c')); rose.position.set(X, 6.6, 9.92 + D); M.root.add(rose); const rg = glowSprite('#ffb65c', 7, 0.35); rg.position.set(X, 6.6, 10.1 + D); M.root.add(rg);
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8, bar = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 3), new THREE.MeshBasicMaterial({ color: '#2b1d16' })); bar.position.set(X, 6.6, 9.94 + D); bar.rotation.z = a; M.root.add(bar); }
        { // the town's sign over the doors, seen from inside: its back reads mirrored, so the same sign faces the aisle (the user's eye, HQ 2026-10-25)
          const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#111922'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#ffc779'; g.fillRect(0, 148, 1024, 4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 88px sans-serif'; g.fillText('THE CHAPEL', 512, 77, 980);
          const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(17, 1.4), Lit.track(new THREE.MeshBasicMaterial({ map: t }), 'color')); sg.position.set(X, 8.3, 40.9 + D); sg.rotation.y = Math.PI; M.root.add(sg); }
        for (const dx of [-1.6, -1.2, 1.2, 1.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8), SetKit.solid('#e8dcc0')); c.position.set(X + dx, 2.15, 12.2 + D); M.root.add(c); const fl = glowSprite('#ffcf86', 0.35, 0.9); fl.position.set(X + dx, 2.36, 12.2 + D); M.root.add(fl); } }
      f.lines = [['THE PRIEST', 'We are gathered in this house, before God, for Clyde and Vee.'], ['THE PRIEST', 'Do you take each other, in the dark and in the light, for as long as you both shall live?'], ['', ''], ['THE PRIEST', 'Then what God has joined together, let no one put asunder.']];
      cutTo(new V3(X + 2.2, 2.0, 45 + D), new V3(X, 1.4, 30 + D)); ProUI.letterbox(true);
    },
    tick(M, dt, Pro) {
      const f = M.f, C = f.clyde, V = f.vee, he = Pro.hero === 'clyde', me = M.me, o = M.other, coop = Pro.coop, X = TownArt.CHAPEL.aisle, D = TownArt.CHAPEL.dz;
      FX.keyLight(X, 3.2, 15.5 + D, 1.4, '#ffc890');
      const side = (k, sd) => { if (coop && k === o) return; const tx = X + sd * 0.45, dz = me.z - k.z; k.step(dt, (tx - k.x) * 2, k === me ? 0 : clamp(dz * 3, -1.6, 1.6), 5); };
      if (f.phase === 'aisle') { // down the aisle, side by side
        const [, wz] = stickWorld(me.walk); me.step(dt, (X + (he ? -0.45 : 0.45) - me.x) * 2, Math.min(0, wz) * (me.z > 16.4 + D ? 1 : 0), 4); if (me.z < 16.4 + D) { me.z = Math.max(me.z, 16.3 + D); }
        if (!coop) side(o, he ? 0.45 : -0.45);
        if (M.t > 1.5 && me.z > 30 + D && Math.abs(wz) < 0.05) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : Input.label('fwd')} · THE AISLE`); else ProUI.set('.pu-prompt', '');
        shot(new V3(X + 1.6, 1.9, me.z + 5.5), new V3(X, 1.5, me.z - 4), 2, -4);
        if (me.z <= 16.5 + D && (coop ? o.z <= 17 + D : true)) { f.phase = 'vows'; f.vT = 0; f.line = 0; for (const k of [C, V]) { k.vx = k.vz = 0; } }
      } else if (f.phase === 'vows') {
        f.vT += dt; C.step(dt, 0, 0); V.step(dt, 0, 0); C.face(X, 13.7 + D, dt, 3); V.face(X, 13.7 + D, dt, 3); C.lookAt = V.lookAt = f.priest.J.head;
        const L = f.lines[f.line] || null;
        if (f.line === 2) { // "I do": the player's own words, then the other's
          ProUI.set('.pu-line', f.said ? (f.said2 ? 'CLYDE · VEE: I do.' : (he ? 'CLYDE' : 'VEE') + ': I do.') : '', !!f.said);
          if (!f.said) { ProUI.set('.pu-prompt', `${Touch.on ? 'TAP' : Input.label('use')} · I DO`); if (pressed('use', 'attack', 'jump')) { f.said = true; f.saidT = 0; if (f.otherSaid) f.said2 = true; Pro.ev('ido'); ProSound.play('ido'); ProUI.set('.pu-prompt', ''); } }
          else { f.saidT += dt; if (!coop && f.saidT > 1.1) f.said2 = true; if (f.said2 && f.saidT > 2.6) { f.line = 3; f.vT = 0; } }
        } else if (L) { ProUI.set('.pu-line', `${L[0]}: ${L[1]}`); if (f.vT > 3.6 + L[1].length * 0.025) { f.line++; f.vT = 0; if (f.line > 3) { f.phase = 'out'; f.oT = 0; ProUI.set('.pu-line', ''); } } }
        f.priest.hold(PD({ hdP: 4 + 4 * Math.sin(M.t * 2), rR: 0.32, aR: 30 + 8 * Math.sin(M.t * 1.3), yR: -0.18, rL: 0.32, aL: -30, yL: -0.2 }), 0.3);
        shot(new V3(X + 2.6, 1.7, 19.4 + D), new V3(X - 0.2, 1.5, 14.6 + D), 1.6, -10);
      } else { // they turn to each other, then back up the aisle; out of the doors, and the game begins
        f.oT += dt; ProUI.letterbox(false);
        if (f.oT < 1.6) { C.step(dt, 0, 0); V.step(dt, 0, 0); C.face(V.x, V.z, dt, 4); V.face(C.x, C.z, dt, 4); C.lookAt = new V3(V.x, V.y + 1.6, V.z); V.lookAt = new V3(C.x, C.y + 1.65, C.z); }
        // (up the aisle, then out of the doors to the spot the game starts you on, WED_OUT, the other to the stand-in's beside it, and the turn
        // there to the square: the hand-over is in place, Prologue.finish; the seamless lane, 2026-11-08)
        else { C.lookAt = V.lookAt = null; const [wx, wz] = stickWorld(me.walk), sp = me.z < 39.2 + D ? Math.max(0, wz) : Math.hypot(wx, wz), go = (k, side, spot, v) => { const tx = k.z < 39.2 + D ? X + side : spot[0], tz = k.z < 39.2 + D ? 40 + D : spot[1], dx = tx - k.x, dz = tz - k.z, d = Math.hypot(dx, dz);
            if (k.z >= 39.2 + D && (d < 0.1 || k.atDoors)) { k.atDoors = true; k.step(dt, 0, 0, 4); k.face(k.x + Math.sin(WED_OUT.yaw), k.z + Math.cos(WED_OUT.yaw), dt, 8); return true; }
            if (k.z < 39.2 + D) k.step(dt, (tx - k.x) * 2, v, 4); else { const w = Math.min(v, d * 3); k.step(dt, dx / d * w, dz / d * w, 4); } return false; };
          f.there = go(me, he ? -0.45 : 0.45, WED_OUT.mine(), sp); if (!coop) go(o, he ? 0.45 : -0.45, WED_OUT.other, sp);
          if (f.oT > 2.6 && Math.hypot(me.vx, me.vz) < 0.1 && !f.there) ProUI.set('.pu-prompt', `${Touch.on ? 'STICK' : 'MOVE'} · THE DOORS`); else ProUI.set('.pu-prompt', ''); }
        // (behind them up the aisle; past the doors the camera settles where the game's own camera starts, so the hand-over moves nothing)
        if (me.z < 41.5 + D) shot(new V3(X - 1.4, 1.8, me.z - 4.5), new V3(X, 1.5, me.z + 4), 2, -4);
        else { const F = WED_OUT.F(), Y = WED_OUT.mine(); shot(new V3(Y[0] - F.x * 4, 2.6, Y[1] - F.z * 4), new V3(Y[0], 1.3, Y[1]), 1.6, 0); }
        if (f.there) { ProUI.set('.pu-prompt', ''); Pro.done(); }
      }
    },
    onEv(M, n) { const f = M.f; if (n === 'ido' && f.said) { f.said2 = true; } else if (n === 'ido') { f.otherSaid = true; } },
  },
];

// a partner who connects mid-prologue lands in it, on the host's frame (net.js's sendMode knows the campaign and the arcade, not the prologue)
{ const s0 = Net.sendMode; Net.sendMode = function (fresh) { if (this.host_ && Prologue.live && Game.mode === 'prologue') return Prologue.joined(); return s0.call(this, fresh); }; }
// New Game runs the prologue while its setting is on (menu.js presses Campaign.start(); a save, a checkpoint or exploring goes straight in)
{ const start0 = Campaign.start; Campaign.start = function (saved = null, exploreId = null, fromPrologue = false) { if (!saved && !exploreId && !fromPrologue && Prologue.on() && !Prologue.live) return Prologue.begin(); return start0.call(this, saved, exploreId); }; }
// Settings → Story prologue (on by default since 2026-10-31, the user: New "just teleported me into the chappel square"; off skips it): its row, put in beside "Skip the intro" (index.html stays as it is)
{ const near = document.getElementById('s-skipintro'), row = near && near.closest('.set');
  if (row && !document.getElementById('s-prologue')) { const r = document.createElement('div'); r.className = 'set'; r.innerHTML = '<label for="s-prologue">Story prologue</label><div class="ctl"><input type="checkbox" id="s-prologue"></div><p class="d">New Game opens on the two windows and plays the montage, birth to the wedding, before Chapel Square. Off: New Game starts in Chapel Square. Esc skips a memory.</p>'; row.after(r); const cb = r.querySelector('input'); cb.checked = Prologue.on(); cb.addEventListener('change', () => Settings.set('storyPrologue', cb.checked)); } }
