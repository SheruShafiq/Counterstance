// ─── Counterstance · the oath: a body out cold still parries for the other (CS-030's canon, in play) ─────────────────────────────────
// The storyboard, Chapter 3: "a drone clips Vee and she goes down, out cold. Three of the taken rush Clyde from behind, and her arm comes
// up. Her body, eyes closed, parries every blow aimed at him until he can turn. The oath, working, once, for real." Chapter 7: "His
// lifeless body, keeping their oath ... Clyde's body parries everything." What it is, plainly (PROJECT0 §8: "The oath needs its plain
// explanation to stay plain"): the watchdog they built in the bench scene (story.js's log: PEER LINK · TRIGGER: THE OTHER UNDER THREAT ·
// RUNS WHEN: AWAKE · OUT COLD · ABSENT · DEAD · MOTOR CONTROL: ITS OWN), still running; it doesn't care about a heartbeat.
// One rule (HQ, 2026-10-26): when one hero is down (out cold, waiting for a revive, or dead) and the other stands within the body's reach
// (1.6 m), a blow aimed at the one standing that passes through that reach is parried by the body: the one parry (rule 1: Deflect.fx, its
// sound, look, freeze and lights, the downed hero's own parry dark), the arm raised from where the body lies toward the blow's path (solved
// from the lying body), the eyes shut (a downed body's eyes are out: dress.js), the body taking nothing for it. Nothing while both stand.
// Never scripted (rule 6): it holds whenever the condition does; the one standing chose to fight beside the body. No Weight or streak for it.
// Co-op: the machine judging the blow (the host for its own hero, the guest for theirs) parries with the partner's body and tells that
// partner ('oath'), whose screen raises their own lying body's arm. Solo: only the story's partner (Story.scene.mate, when the story lays it
// down: mate.out); the arcade and the Playground, co-op only. A downed hero lies (on its back, or its side: ent.oathSide) while the oath is
// on; off, the kneel as before. In the campaign, only once the story has armed it (Oath.arm, below). Settings → Combat → The oath;
// live in production since 2026-10-29 (HQ, FB-1156: the roof's central beat ships with the night look, and the oath passed its gates with it).
'use strict';

// (down fast, lying by 0.75 s and parrying from 0.6 of the way: standing beside a downed partner is also reviving them, 1.6 s, net.js, so the
// oath is what covers the one who stays to bring the other back)
const OATH = { REACH: 1.6, SNAP: 0.03, HOLD: 0.26, BACK: 0.3, LIE_AT: 0.35, LIE_T: 0.4, READY: 0.6 };
const _oq = new THREE.Quaternion(), _oq2 = new THREE.Quaternion(), _oqI = new THREE.Quaternion(), _ov = new THREE.Vector3(), _ov2 = new THREE.Vector3(), _ov3 = new THREE.Vector3(), _oH = new THREE.Vector3(), _oB = new THREE.Vector3(), _oU = new THREE.Vector3(0, 1, 0);
const OATH_JOINTS = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'knR', 'knL', 'ftR', 'ftL'];

const Oath = {
  // mode: a scene's own oath (HQ, 2026-11-03, Chapter 7: "a scene-local mode of the oath ... so the roof's approved lying oath stays exactly
  // as it is and the system gains one option"): { body() → the body keeping it, pick(s, B, L) → true when it moved the body for this blow }
  // (js/chapter7.js: his body thrown between her and each attacker). Null everywhere else: nothing here changes
  mode: null,
  bodies: new Map(), count: 0, pose: null, test: null, // (test: a body the gate's scenarios lay down without a link: dev/scenarios/oath-gate.js) // bodies: a lying body → { t, u, side, q, p, drop, W (its joints where they lie), arm }
  get on() { return !!Settings.get('oath'); },
  // in the campaign it waits for the story (HQ, 2026-10-26): the story arms it at Chapter 3's drone scene ("The oath, working, once, for real"),
  // so that beat is its first; armed, it is saved with the campaign (the host's for both). The arcade and the Playground: the setting alone
  get armed() { return Game.mode !== 'campaign' || Campaign.explore || Campaign.oath; },
  arm() { if (Net.guest_ || Game.mode !== 'campaign') return; Campaign.oath = true; Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); },
  // the body that keeps the oath for the hero this machine judges blows for (Player)
  body() {
    if (this.mode && this.mode.body) { const b = this.mode.body(); if (b) return b; }
    if (this.test) return this.test.out ? this.test : null;
    if (Net.connected) return Partner.here && Partner.state === 'dead' && Partner.fig ? Partner : null;
    const S = typeof Story !== 'undefined' ? Story.scene : null; return S && S.mate && S.mate.out ? S.mate : null;
  },
  down(B) {
    if (B === Player) return Net.connected && Player.state === 'dead';
    if (B === Partner) return Net.connected && Partner.here && Partner.state === 'dead';
    return !!B.out;
  },
  // Combat.strike asks first: true when the body took the blow
  take(s) {
    if (!this.on || !this.armed || s.friendly || s.ground || s.hazard || Player.state === 'dead' || !Number.isFinite(s.fx)) return false;
    const B = this.body(), L = B && this.bodies.get(B); if (!L || L.u < OATH.READY) return false;
    if (this.mode && this.mode.pick && this.mode.pick(s, B, L)) this.solve(B, L); // (moved for this blow: its joints where it now lies)
    if (Math.hypot(B.x - Player.x, B.z - Player.z) > OATH.REACH + 0.6) return false; // (the other within reach of the body: about where it lies, its arm's length)
    // the blow's path, from where it came to where it lands; the point on it nearest the lying shoulder must be within the arm and blade
    const a = [s.fx, s.fy ?? s.y, s.fz], b = [s.x, s.y, s.z], sh = L.W.shR, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    const t = clamp01(((sh.x - a[0]) * d[0] + (sh.y - a[1]) * d[1] + (sh.z - a[2]) * d[2]) / dd), Q = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    if (Math.hypot(Q[0] - sh.x, Q[1] - sh.y, Q[2] - sh.z) > OATH.REACH) return false;
    this.parry(B, L, s, Q, d); return true;
  },
  parry(B, L, s, Q, d) {
    const heavy = s.weight === 'heavy', cls = Deflect.classify(s), dl = Math.hypot(...d) || 1;
    L.arm = { t: 0, at: Q, dir: [d[0] / dl, d[1] / dl, d[2] / dl] }; this.raise(B, L); // (the arm is up on this very frame: the flare sits on its blade)
    if (s.proj) s.proj.held = false;
    if (s.onParry) s.onParry({ manual: false, auto: true, heavy, oath: true });
    Deflect.fx(s, cls, this.by(B, L, Q));
    if (B === Partner && Net.connected) Net.send('ev', { t: 'oath', at: Q.map(r3), dir: L.arm.dir.map(r3) });
    this.count++;
  },
  onNet(m) { // the partner's machine parried with my body: my lying body raises its arm
    const L = this.bodies.get(Player); if (!L || !Array.isArray(m.at) || m.at.length !== 3 || !m.at.every(Number.isFinite)) return;
    L.arm = { t: 0, at: m.at, dir: Array.isArray(m.dir) && m.dir.every(Number.isFinite) ? m.dir : [0, 0, 1] };
  },
  // who parried, for Deflect.fx: the body's hero, its joints where they lie, the contact on its blade
  by(B, L, Q) {
    return { def: B.def || HEROES[B.hero] || HEROES.vee, J: L.W, x: B.x, y: B.y, z: B.z, at: { x: Q[0], y: Q[1], z: Q[2] }, beamHold: 0, veinT: 0,
      squash() {}, groundCracks: (...a) => Player.groundCracks(...a), bolt: (...a) => Player.bolt(...a) };
  },
  // ── the lying body (game.js drawScene): before the figures are drawn, each downed body's pose is solved lying, its arm raised when it
  // parries (its own render then draws those joints, once); after, it is turned and lowered about its hips ──
  pre(dt) {
    const mate = typeof Story !== 'undefined' && Story.scene ? Story.scene.mate : null;
    for (const B of [Player, Partner, mate, this.test, this.mode && this.mode.body && this.mode.body()]) {
      if (!B || !B.fig || !B.J) continue;
      const down = this.on && this.armed && this.down(B); let L = this.bodies.get(B); // (unarmed, the body is the game's own kneel: no joints owned, HQ 2026-10-28)
      if (!down) { if (L) { this.bodies.delete(B); B.fig.group.quaternion.identity(); if (B.fig.shadow) B.fig.shadow.visible = true; } continue; }
      if (!L) this.bodies.set(B, L = { t: 0, u: 0, side: B.oathSide || 'back', q: new THREE.Quaternion(), p: new THREE.Vector3(), drop: 0, W: {}, arm: null });
      L.t += dt; L.u = B === Player ? Ease.inOutSine(clamp01((Player.stateT - OATH.LIE_AT) / OATH.LIE_T)) : Ease.inOutSine(clamp01((L.t - OATH.LIE_AT) / OATH.LIE_T)); // (the fall's kneel first, then down)
      if (L.arm) { L.arm.t += dt; if (L.arm.t > OATH.SNAP + OATH.HOLD + OATH.BACK) L.arm = null; }
      this.solve(B, L);
    }
  },
  render() { for (const [B, L] of this.bodies) { if (B !== Player && B !== Partner) B.fig.update(B.J, B); this.lay(B, L); } }, // (Player and Partner drew themselves; a story's or a test's body is drawn here)
  // a parry on this frame: the arm up now, the figure drawn with it at once (the flare sits on its blade)
  raise(B, L) { this.solve(B, L); B.fig.update(B.J, B); this.lay(B, L); },
  // the body's pose (lying, its arm toward the blow when it parries), solved; L.W its joints where they lie
  solve(B, L) {
    // (a body kept standing, B.stand: Chapter 7's, his dead body upright as it parries for her, HQ-2026-11-03-002 (storypose.js); lie 0)
    const J = B.J, s = B.scale || 1, b = B.build, p0 = B.anim.pose, P = this.pose || (this.pose = basePose()), lie = B.stand ? 0 : L.u;
    lerpPose(p0, A.E_DOWN, lie, P); solveRig(B, J, P);
    // the lie: up turned to the ground's way (on its back, the way it faced reversed; on its side, toward its right), about the hips
    _ov.copy(L.side === 'side' ? J.Rt : J.F).multiplyScalar(-1); _oq.setFromUnitVectors(_oU, _ov); L.q.copy(_oqI).slerp(_oq, lie);
    L.p.copy(J.hip); L.drop = (J.hip.y - (B.y + (L.side === 'side' ? 0.2 : 0.15) * s)) * lie;
    // no blow coming: its free hand takes up a reach the story set (ent.reachAt: the club's reunion, the reviver's hand; club.js), solved in
    // the body's own upright frame as the parry's arm is (HQ, 2026-10-28: "so the reach survives Chapter 3 on")
    L.rk = damp(L.rk || 0, B.reachAt && !L.arm && L.u >= OATH.READY ? 1 : 0, 6, 1 / 60);
    if (L.rk > 0.01 && B.reachAt && typeof Club !== 'undefined') { _oq2.copy(L.q).invert(); const T = _ov2.set(B.reachAt.x - L.p.x, B.reachAt.y - L.p.y + L.drop, B.reachAt.z - L.p.z).applyQuaternion(_oq2).add(L.p); Club.handTo(B, P, T, L.rk); solveRig(B, J, P); }
    const k = !L.arm ? 0 : L.arm.t < OATH.SNAP ? 1 : L.arm.t < OATH.SNAP + OATH.HOLD ? 1 : 1 - Ease.inOutSine(clamp01((L.arm.t - OATH.SNAP - OATH.HOLD) / OATH.BACK));
    if (k > 0 && L.u >= OATH.READY) {
      // the blow's path into the body's own (upright) frame: local = q⁻¹ (world − hips − drop) + hips
      _oq2.copy(L.q).invert(); const loc = (w, out) => out.set(w[0] - L.p.x, w[1] - L.p.y + L.drop, w[2] - L.p.z).applyQuaternion(_oq2).add(L.p);
      const Ql = loc(L.arm.at, _ov2), dir = _ov3.set(...L.arm.dir).applyQuaternion(_oq2);
      const arm = (b.ua + b.fa) * s * 0.97, bl = b.blade * s, toQ = _ov.subVectors(Ql, J.shR), dist = toQ.length(); toQ.normalize();
      const H = _oH.copy(J.shR).addScaledVector(toQ, dist > arm + 0.1 ? arm : Math.max(0.2 * s, dist * 0.55)); // (the hand out toward it; close in, the elbow bent)
      if (B.stand) { H.copy(J.shR).addScaledVector(toQ, Math.min(dist, arm) * 0.45); H.y = clamp(Ql.y + 0.08 * s, J.shR.y - 0.3 * s, J.shR.y + 0.3 * s); } // (standing: the forearm up at the blow's height, the elbow under it, not a straight arm thrown out: HQ's gate, 2026-11-04)
      const bd = _oB.subVectors(Ql, H); if (bd.lengthSq() < 1e-4) bd.copy(toQ); bd.normalize(); bd.addScaledVector(dir, -0.7 * bd.dot(dir)).normalize(); // (the blade across the blow, not along it)
      const v = H.sub(J.neck), up = v.dot(_oU), hz = _ov.copy(v).addScaledVector(_oU, -up);
      const ch = { rR: hz.length() / s, aR: Math.atan2(hz.dot(J.cRt), hz.dot(J.cF)), yR: up / s, bY: Math.atan2(bd.dot(J.cRt), bd.dot(J.cF)), bP: Math.asin(clamp(bd.dot(_oU), -1, 1)), grip: 0 };
      for (const c in ch) P[c] += (ch[c] - P[c]) * k;
      solveRig(B, J, P); L.reach = Math.hypot(J.tip.x - Ql.x, J.tip.y - Ql.y, J.tip.z - Ql.z); // (how far the tip ended from the path: the sheet's number)
    }
    for (const n of OATH_JOINTS) { const w = L.W[n] || (L.W[n] = new THREE.Vector3()); w.copy(J[n]).sub(L.p).applyQuaternion(L.q).add(L.p); w.y -= L.drop; }
  },
  // the figure, drawn from those joints, turned and lowered as one about the hips
  lay(B, L) {
    const g = B.fig.group; g.quaternion.copy(L.q); g.scale.set(1, 1, 1); if (B.fig.shadow) B.fig.shadow.visible = B.stand || L.u < 0.05; // (its ground shadow would turn up with it, a plate at its feet: bodies.js does the same)
    _ov.copy(L.p).applyQuaternion(L.q); g.position.set(L.p.x - _ov.x, L.p.y - _ov.y - L.drop, L.p.z - _ov.z);
    if (B.ribbons) for (const r in B.ribbons) B.ribbons[r].mesh.visible = false; if (B.smear) B.smear.mesh.visible = false; // (a scarf or a trail strung from the upright body would hang in the air)
  },
  clear() { for (const B of this.bodies.keys()) if (B.fig) B.fig.group.quaternion.identity(); this.bodies.clear(); },
};
