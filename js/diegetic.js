// ─── Counterstance · the story's HUD, read off the bodies (CS-026, 2026-10-26) ───────────────────────────────────────────────────────────
// The user, Q48 (archive QUESTIONS_to_2026-10-13): yes to "health after damage, Weight on the scarf, streak on the blade, posture as cracks".
// HQ, 2026-10-26, one rule: in the campaign (not exploring), no combat HUD: outside a fight only the implant's own lines (the chapter, the
// objective, the dialogue box, the hold prompts); in a fight the state reads off the bodies, no bars. The arcade and the Playground keep the
// implant HUD as it is (approved, FB-561: never dulled). Settings → HUD → Story HUD: On the body (default) or Full.
//   health: the suit's rim dims and flickers as you're hurt, and cracks spread over the torso, glowing, more as it falls (yours, your
//     partner's from the link's hp);
//   Weight: the suit's data lines and its core (dress.js) step up at each Counter's cost (Tune's costRelease, costKagura, costThunder,
//     costStar), smooth between: the lines brighter and running faster, the core's disc filling; never dimmer than dress.js's own, and lit
//     at their own level through a parry's dark, like the rims (HQ, 2026-10-30: the scarf, its carrier, went with FB-1162; the blade is
//     the streak's, the user's call of 2026-10-04: "her sword's glow should represent her parry streak not her scarf");
//   the streak: the blade's trail already takes its colour (FB-975): nothing added;
//   posture: an enemy's torso cracks amber as its posture fills, white hot just before it breaks.
// Nothing here edits a body's files (dress.js is Codex's): the rim is scaled just before the frame is drawn and put back
// after it (so the game's own rim signals, the gather's gold, a tier, stand), and the cracks are line meshes of their own on the rig's joints.
'use strict';
const _dgC = new THREE.Color(), _dgR = new THREE.Color();
// the rim's Weight steps: bone (COL.bone) under the first Counter's cost, warmer at each; the last an amber well short of the gather's gold
const RIM_STEPS = ['#efe8d8', '#f3dfc0', '#f5d3a2', '#f4c385', '#eeae6a'].map((c) => new THREE.Color(c)), RIM_PARTNER = new THREE.Color('#ffc2d2'); // (the partner's own rim, net.js)

const Diegetic = {
  // (exploring Tombaugh too, 2026-11-21: walking the town is the story's world, not the arcade's; its implant panels, COMBAT MODE and the
  // streak's box over an empty street, were the loudest thing on screen. Settings → HUD → Story HUD: Full brings them back)
  on() { return Game.mode === 'campaign' && typeof Campaign !== 'undefined' && Settings.get('storyHud') !== 'full'; },
  fighting() { return Enemies.list.some((e) => e.alive); },
  cracks: new Map(), // a body → its crack lines
  // a body's cracks: fixed jagged lines on the torso's surface (front and back), in its own frame (u across, v up the spine, the side),
  // drawn as camera-facing strips a few pixels wide at play distance (lines a pixel wide were lost at 2 m: HQ's gate, 2026-10-26), each
  // its own heat: the impact system's language (impact.js): born hot amber, cooling to a dark-red seam that stays
  make(key, seed) {
    let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, K = 18, P = [];
    for (let k = 0; k < K; k++) { const side = k % 2 ? 1 : -1; let u = (r() - 0.5) * 1.2, v = 0.12 + r() * 0.8; const seg = []; for (let i = 0; i < 4; i++) { const u2 = clamp(u + (r() - 0.5) * 0.5, -0.75, 0.75), v2 = v + (r() - 0.35) * 0.28; seg.push([u, v, side, u2, v2]); u = u2; v = clamp(v2, 0.05, 0.98); } P.push(seg); } // (the cracks kept inside the torso's outline)
    const n = K * 4, pos = new Float32Array(n * 12), col = new Float32Array(n * 12), idx = []; for (let q = 0; q < n; q++) idx.push(q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 1, q * 4 + 3, q * 4 + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, Lit.track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 'color')); // (dimmed with the world when a parry cuts the light)
    m.frustumCulled = false; m.renderOrder = 4; R.scene.add(m); const c = { m, pos, col, P, K, born: new Float32Array(K).fill(-99), n: 0, hp: 1 }; this.cracks.set(key, c); return c;
  },
  // the heat's colour (impact.js's: hot (1.45, 0.52, 0.1) to cool (0.4, 0.035, 0) as heat²); white-hot past 1. No seam left after: a cooled crack
  // is gone (the user, 2026-10-30, FB-1171: "a whole weird red line going through the characters Idk what its about": the dim red seam stayed
  // across Vee's back while she was down any health, in and out of a fight); the hit's flare and the low-health burn keep the job
  // (past 1: white-hot, kept under the bloom's blowout, so the network still reads as lines at 0.7 m)
  heatCol(h, out) { if (h > 1) { const w = Math.min(1, h - 1); out[0] = 1.05 + 0.25 * w; out[1] = 0.42 + 0.45 * w; out[2] = 0.08 + 0.4 * w; return out; } const k = h * h; out[0] = 0.4 + 1.05 * h; out[1] = 0.035 + 0.485 * h; out[2] = 0.1 * h; for (let i = 0; i < 3; i++) out[i] = out[i] * k; return out; },
  // lay a body's cracks this frame: n of them (0..K), each by its own heat (heat(k) → 0..1, past 1 white-hot); `out`: how much wider the
  // body's surface is than its build's numbers (a dressed hero's suit is)
  lay(c, J, b, scale, n, heat, out = 1, wide = 0.014) {
    const w = ((b.r && b.r.torsoW) || 0.2) * scale * out, d = ((b.r && b.r.torsoD) || 0.12) * scale * 1.05 * out, L = b.torso * scale, up = J.torsoUp, rt = J.cRt, fw = J.cF, k = Math.round(clamp(n, 0, c.K));
    const A = this._a || (this._a = new V3()), B = this._b || (this._b = new V3()), S = this._s || (this._s = new V3()), V = this._v || (this._v = new V3()), C = this._c || (this._c = [0, 0, 0]), cam = R.camera.position;
    const at = (o, uu, vv, side) => o.copy(J.hip).addScaledVector(up, vv * L).addScaledVector(rt, uu * w * Math.sqrt(Math.max(0, 1 - uu * uu * 0.3))).addScaledVector(fw, side * d * (1 - 0.35 * uu * uu));
    let i = 0;
    for (let q = 0; q < k; q++) { const h = heat(q), hw = wide * (h > 1 ? 0.9 : 0.75 + 0.5 * Math.min(1, h)); this.heatCol(h, C);
      for (const [u, v, side, u2, v2] of c.P[q]) { at(A, u, v, side); at(B, u2, v2, side); V.subVectors(cam, A); S.subVectors(B, A).cross(V).normalize().multiplyScalar(hw);
        for (const [p, sg] of [[A, -1], [A, 1], [B, -1], [B, 1]]) { c.pos[i] = p.x + S.x * sg; c.pos[i + 1] = p.y + S.y * sg; c.pos[i + 2] = p.z + S.z * sg; c.col[i] = C[0]; c.col[i + 1] = C[1]; c.col[i + 2] = C[2]; i += 3; } } }
    const G = c.m.geometry; G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true; G.setDrawRange(0, k * 4 * 6); c.m.visible = k > 0 && C[0] + C[1] > 0.004; // (nothing hot: nothing drawn)
  },
  hide() { for (const c of this.cracks.values()) c.m.visible = false; },
  // the body's state, just before the frame; `undo` puts the scaled uniforms back after it
  undo: [],
  // the Weight as steps: 0 at none, a quarter more at each Counter's cost, a little between (so 3 and 6 read apart, and 6 and 9 barely)
  weightK(W) {
    const C = ['costRelease', 'costKagura', 'costThunder', 'costStar'].map((k) => Tune.get(k)); let i = 0; while (i < 4 && W >= C[i]) i++;
    const a = i ? C[i - 1] : 0, b = i < 4 ? C[i] : a + 6; return Math.min(1, (i + 0.3 * clamp01((W - a) / (b - a))) / 4);
  },
  weightOn(fig, W, dt, base = RIM_STEPS[0]) {
    if (!fig || !fig.mSuit || !fig.core) return; const v = this.weightK(W), c = fig.core, U = fig.mSuit.uniforms, L = Math.max(FX.lit, 0.2), now = (o) => ({ set value(x) { o.copy(x); } });
    this.undo.push([U.uLineI, U.uLineI.value], [U.uLineT, U.uLineT.value]);
    U.uLineI.value = Math.max(U.uLineI.value, (0.55 + 6 * v) / L); fig.wPh = ((fig.wPh || 0) + dt * 1.4 * v) % 1000; U.uLineT.value += fig.wPh; // (the lines' own level through the dark: uLit is divided back out)
    // the core fills with the Weight; in a parry's dark only its point stays, at its resting size and level, the disc and the ring going
    // dark with the world: a halo there would eat the blackout, the game's signature (HQ, 2026-10-30; rule 3)
    const lit = clamp01(FX.lit);
    for (const [m, k] of [[c.disc, (0.16 + 1.8 * v) * lit], [c.ring, (1.3 + 3 * v) * lit], [c.dot, 1.8 + 4 * v]]) { const col = m.material.color; this.undo.push([now(col), col.clone()]); _dgC.copy(c.col).multiplyScalar(k); if (_dgC.r + _dgC.g + _dgC.b > col.r + col.g + col.b) col.copy(_dgC); }
    // the rim's colour: bone white below the first Counter's cost, then one step warmer at each cost, eased over a quarter second, so a
    // change always means a Counter gained or spent (HQ, 2026-10-30); its brightness stays the health's; only a resting rim takes it (the
    // gather's gold, a parry's pulse, the Catch's amber keep theirs), and the warmest step stays clear of the gather's gold
    const step = ['costRelease', 'costKagura', 'costThunder', 'costStar'].reduce((n, k) => n + (W >= Tune.get(k) ? 1 : 0), 0);
    fig.wStep = fig.wStep === undefined ? step : fig.wStep + (step - fig.wStep) * Math.min(1, dt * 12); if (fig.wStep < 0.02) return;
    const i = Math.min(3, Math.floor(fig.wStep)), u = fig.wStep - i; if (base === RIM_STEPS[0]) _dgC.copy(RIM_STEPS[i]).lerp(RIM_STEPS[Math.min(4, i + 1)], u); else _dgC.copy(base).lerp(RIM_STEPS[4], fig.wStep / 4); // (the partner's: from its own rim toward the same amber)
    for (const m of fig.mats || [fig.mat, fig.backMat]) { const R0 = m && m.uniforms && m.uniforms.uRim; if (!R0 || !_dgR.copy(R0.value).equals(base)) continue; this.undo.push([now(R0.value), R0.value.clone()]); R0.value.copy(_dgC); const T = m.uniforms.uTint; if (T) { this.undo.push([T, T.value]); T.value = Math.min(T.value, 1 - 0.85 * Math.min(1, fig.wStep)); } } // (the suit's rim is its own cool white until uTint lets uRim in: dress.js's suit shader)
  },
  before() {
    this.undo.length = 0; if (!this.on()) { if (this.shown) { this.hide(); this.shown = false; } return; } this.shown = true;
    const seen = new Set(), t = Time.real;
    const hero = (key, ent, fig, hp, J, b, sc, seed) => {
      if (!fig || !J) return; const h = clamp01(hp), dmg = 1 - h, low = h < 0.35 ? 0.65 + 0.35 * Math.abs(Math.sin(t * 13 + seed)) * (Math.sin(t * 3.7) > -0.2 ? 1 : 0.4) : 1;
      const k = (0.22 + 0.78 * h) * low; for (const m of fig.mats || [fig.mat, fig.backMat]) if (m && m.uniforms && m.uniforms.uRimI) { this.undo.push([m.uniforms.uRimI, m.uniforms.uRimI.value]); m.uniforms.uRimI.value *= k; } // (the rim breaking: dimmer, and flickering when low)
      // the network's extent is the health lost; each new crack born hot (a hit), cooling over ~2.5 s to the seam; a hit too small for a new
      // crack heats the newest again; near death (under 15%) the whole network burns white at its edges, like an enemy's at the break
      const c = this.cracks.get(key) || this.make(key, seed), want = Math.round(clamp(dmg * 1.15, 0, 1) * c.K);
      if (want > c.n) for (let q = c.n; q < want; q++) c.born[q] = t; else if (h < c.hp - 0.01 && want > 0) c.born[want - 1] = t; c.n = want; c.hp = h;
      const crit = h < 0.15 ? 1.05 + 0.4 * Math.abs(Math.sin(t * 6 + seed)) : 0;
      this.lay(c, J, b, sc, want, (q) => Math.max(crit, Math.max(0, 1 - (t - c.born[q]) / 2.5)), fig.mats ? 1.4 : 1.1, fig.mats ? 0.016 : 0.014); seen.add(key);
    };
    const P = Player; hero('player', P, P.fig, P.hp / (P.maxHp || 100), P.J, P.build, P.scale || 1, 7);
    const dt = Math.min(0.1, t - (this.wT ?? t)); this.wT = t; this.weightOn(P.fig, Combat.debt || 0, dt);
    if (typeof Partner !== 'undefined' && Net.connected && Partner.here && Partner.net) this.weightOn(Partner.fig, Partner.net.w || 0, dt, RIM_PARTNER);
    if (typeof Partner !== 'undefined' && Net.connected && Partner.here && Partner.fig && Partner.net) hero('partner', Partner, Partner.fig, (Partner.net.hp ?? 100) / (Partner.net.mhp || 100), Partner.J, Partner.build, Partner.scale || 1, 11);
    // the enemies' posture: amber cracks filling the torso, white hot at the last point before it breaks (the host's count; a guest sees a break)
    for (const e of Enemies.list) {
      if (!e.alive || !e.J || !e.build) continue; const pm = e.postureMax || 3, p = e.state === 'broken' || e.netBroken ? pm : e.posture || 0; if (p <= 0.05) continue;
      const key = e, c = this.cracks.get(key) || this.make(key, 3 + (this.cracks.size % 9) * 17), u = clamp01(p / pm), hh = u > 0.8 ? 1.3 + 0.3 * Math.abs(Math.sin(t * 9)) : 0.55 + 0.45 * u; this.lay(c, e.J, e.build, e.scale || 1, u * c.K, () => hh, 1.1, 0.012); seen.add(key);
    }
    for (const [key, c] of this.cracks) if (!seen.has(key)) { c.m.visible = false; if (typeof key === 'object' && !key.alive) { R.scene.remove(c.m); c.m.geometry.dispose(); c.m.material.dispose(); this.cracks.delete(key); } }
  },
  after() { for (let i = this.undo.length - 1; i >= 0; i--) this.undo[i][0].value = this.undo[i][1]; this.undo.length = 0; },
};
{ const r0 = R.render; R.render = function () { try { Diegetic.before(); } catch (e) { console.warn('diegetic', e); } try { return r0.apply(this, arguments); } finally { Diegetic.after(); } }; }
// Settings → HUD → Story HUD (choice): its row, after the HUD's size
{ const near = document.getElementById('s-hud'), row = near && near.closest('.set');
  if (row && !document.getElementById('s-storyhud')) { const r = document.createElement('div'); r.className = 'set';
    r.innerHTML = '<label for="s-storyhud">Story HUD</label><div class="ctl"><select id="s-storyhud"><option value="body">On the body</option><option value="full">Full</option></select></div><p class="d">In the story, the HUD off: outside a fight only the implant\'s lines, in a fight your health, Weight and an enemy\'s posture read off the bodies. Full: the HUD you have in the arcade.</p>';
    row.after(r); const el = r.querySelector('select'); el.value = Settings.get('storyHud') === 'full' ? 'full' : 'body'; el.addEventListener('change', () => Settings.set('storyHud', el.value)); } }
