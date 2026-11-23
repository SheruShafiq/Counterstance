// ─── Counterstance · the club, Chapter 1 (CS-035, 2026-10-26) ──────────────────────────────────────────────────────────────────────────
// Storyboard.md, "The Dance Floor": "The party is already wild. People dancing, the music unbelievably loud. Clyde and Vee switch off their
// motor functions and join in ... Every so often a flying cup or can comes Clyde's way, and he parries it with his fist. The parry, first
// learned on the robot at fourteen, comes back in the middle of the dance, for fun." Then, beat by beat (HQ's order, 2026-10-26): something
// is wrong, 00:17, the separation, the reunion, the police wave and the breakout. Built on campaign.js's club (its bar, its waves, its
// breakable rear wall), wrapped, not edited.
// The music is the user's song, not in the repo yet: the picture runs on a placeholder clock, Club.songAt(t) the hook its beat and phases
// will come from (120 bpm until then); nothing composed.
// Player driven (rule 6): the motor goes off by your hold, you dance under your own stick, a cup is the one parry (rule 1), never forced.
'use strict';

const Club = {
  BPM: 120, scene: null, motorOff: false,
  // 00:17's bar of silence (HQ, 2026-11-05, the thinking room's review of step 6: "the frozen rig makes it an image"): the body lands at 0.55 s
  // and the room holds, music dead, rig and dancers frozen, for one bar of devil 1 (124 BPM), then the lights go and the horror starts from
  // its top. Was 1.45 s (0.9 s of dead air). The flickers, the faint hits and the separation move with it. Its length: TO TEST
  LIGHTS: 0.55 + 4 * 60 / 124,
  // the song's hook: its beat (0..1 in the beat), its bar, the phase; the music's own clock when js/clubmusic.js plays devil 1's club version
  // (CS-035, 2026-10-28: 124 BPM, localhost, Settings → Sound → The club's music), this placeholder otherwise
  songAt(t) { const m = typeof ClubMusic !== 'undefined' && ClubMusic.songAt(t); if (m) return m; const b = t * this.BPM / 60; return { beat: b % 1, n: Math.floor(b), bar: Math.floor(b / 4), phase: this.scene ? this.scene.phase : 'dance' }; },
  active() { return Game.mode === 'campaign' && Campaign.place === 'club' && !Campaign.explore; },
  phone() { return typeof Touch !== 'undefined' && Touch.on; },
  enter() {
    this.leave(); const S = this.scene = { t: 0, serial: Campaign.entry, phase: 'dance', near: [], far: null, cupT: 4, cups: 0, parried: 0, mesh: [] }; this.motorOff = false;
    let sd = 29; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, phone = this.phone();
    // the near crowd: ink bodies dancing on the floor round you (12; 8 on a phone), each on its own phase of the beat
    const builds = ['dancer', 'player', 'ronin', 'gunner', 'caster'], rims = ['#ff7fae', '#7adae6', '#ffcf86', '#c8a0ff', '#ff9a6a'], N = phone ? 8 : 12;
    // on the cast (CS-191, 2026-11-04): each dancer one of the club's own people (cast as a room, apart in silhouette: js/casting.js), on its own rig;
    // the same places, dance and events (rim0 a neutral, so the club's calm gives the eye back its own colour, not a taken blue)
    const castOn = typeof Cast.actor === 'function' && !!Cast.actor('rafe');
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = 3 + r() * 6, C = castOn ? Casting.room('club', 12)[i] : null, sd = C ? C.seed : 0, T = C ? castTownsfolk(sd, C) : null, w = new Walker(T ? T.build : builds[i % 5], { x: Math.cos(a) * d * 0.9, y: 0, z: -3 + Math.sin(a) * d, yaw: r() * TAU, rim: rims[(i * 3) % 5], scale: T ? T.scale : 1, fig: T ? this.poolTake(sd) || new CastFigure(BUILD[T.build], { cast: 'townsfolk', castOpts: C, rim: '#e8e0d8', eyes: '#e8e0d8', weapon: 'none' }) : null }); w.ph = r(); w.style = i % 3; w.rim0 = T ? '#e8e0d8' : rims[(i * 3) % 5]; // (a cast dancer wears its own body: Extra's o.fig)
      w.rimI0 = T ? 1 : w.fig.mat.uniforms.uRimI.value; w.act = (e, out) => this.dance(e, out); S.near.push(w); }
    this.unpool();
    // the far crowd: the place's own people where its plan has them (js/crowd.js: the floor full, the galleries, the bar; hundreds, on the
    // song's beat, making room round you and the dancers here); else silhouettes round the floor's edge and on the mezzanines, one
    // instanced draw, bobbing on the beat (48; 30 on a phone)
    if (typeof Crowd !== 'undefined' && Crowd.n) { S.far = { crowd: true, F: Crowd.n }; Crowd.avoid = S.near; Crowd.clearR = 1.4; Crowd.set(Campaign.stage >= 1 ? 'gone' : 'dance'); }
    else { const F = phone ? 30 : 48, body = new THREE.CapsuleGeometry(0.2, 0.9, 3, 8); body.translate(0, 0.65, 0); const head = new THREE.SphereGeometry(0.13, 8, 6); head.translate(0, 1.42, 0);
      const mat = Lit.track(new THREE.MeshBasicMaterial({ color: '#07060a' }), 'color'), inst = new THREE.InstancedMesh(body, mat, F), heads = new THREE.InstancedMesh(head, mat, F); for (const m of [inst, heads]) { m.frustumCulled = false; R.scene.add(m); S.mesh.push(m); } // (two draws: the bodies, the heads)
      S.far = { inst, heads, F, at: Array.from({ length: F }, (_, i) => { const up = i < F * 0.3, side = i % 2 ? 1 : -1, x = up ? side * (14 + r() * 8) : (r() - 0.5) * 22, z = up ? -20 + r() * 38 : (r() < 0.5 ? -16 - r() * 4 : 12 + r() * 6); return [x, up ? 4.8 : 0, z, r(), 0.9 + r() * 0.25]; }), m: new THREE.Matrix4() }; }
  },
  // the dancers' looks, as enter makes them (the cast's): the Streamer has them made ahead once the club is built (the seamless lane,
  // 2026-11-08: the 12 built on the club's first frame were 167 of its 201 ms)
  looks() { if (!(typeof Cast.actor === 'function' && Cast.actor('rafe'))) return []; const out = [];
    for (let i = 0; i < (this.phone() ? 8 : 12); i++) out.push(['townsfolk', Casting.room('club', 12)[i], A.CAST_REST]); return out; }, // (a Walker stands on CAST_REST)
  // their figures made ahead too, one a call, kept out of the scene till enter takes them (the seamless lane, 2026-11-08: the 12 made in
  // enter were 9 of the swap frame's 34 ms); enter disposes what it didn't take
  pool: null,
  poolStep() { const P = this.pool || (this.pool = new Map()); for (const [, o] of this.looks()) if (!P.has(o.seed)) { const T = castTownsfolk(o.seed, o), f = new CastFigure(BUILD[T.build], { cast: 'townsfolk', castOpts: o, rim: '#e8e0d8', eyes: '#e8e0d8', weapon: 'none' }); R.actors.remove(f.group); P.set(o.seed, f); return true; } return false; },
  poolTake(sd) { const f = this.pool && this.pool.get(sd); if (!f) return null; this.pool.delete(sd); R.actors.add(f.group); return f; },
  unpool() { if (this.pool) for (const f of this.pool.values()) { R.actors.add(f.group); f.dispose(); } this.pool = null; },
  leave() { this.night(false); Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT'); const S = this.scene; if (!S) return; if (S.far && S.far.crowd && typeof Crowd !== 'undefined') { Crowd.avoid = null; Crowd.clearR = 0.75; } if (this.motorOff && Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 0 }); this.partnerOff = false; this.scene = null; for (const w of S.near) w.dispose(); Lit.forget(...S.mesh); for (const m of S.mesh) { R.scene.remove(m); if (m.geometry) m.geometry.dispose(); } this.motorOff = false; Dialogue.drop('motor'); },
  // a dancer's body, motor off: the bounce on the beat, the hips' sway on the bar, arms up or out by their style
  dance(e, out) {
    if (e.blue && e.stillT !== undefined && !(this.scene && this.scene.sw && this.scene.sw.w === e)) { const s0 = this.songAt(e.stillT), q = Math.sin(s0.beat * TAU) * 0.6; out.hy = -0.03; out.roll = 0.05 * q; out.lean = 0.03; out.hdP = -0.06; out.hdY = 0; out.fRz = 0.04 * q; out.fLz = -0.04 * q; out.fRx = 0.13; out.fLx = -0.13; out.rR = out.rL = e.build.sw + 0.06; out.aR = 1.35 + 0.2 * q; out.aL = -1.35 + 0.2 * q; out.yR = out.yL = -0.42 + 0.25 * Math.abs(q); return; } // (taken: stopped dead mid-move, then standing, arms down, staring at you: one still body in a moving crowd)
    if (e.jerkT > 0) { e.jerkT -= 1 / 60; const j = Math.sin(e.jerkT * 47) * e.jerkT; out.lean = 0.3 * j; out.roll = 0.4 * j; out.hdP = 0.6 * j; out.hy = -0.1; out.rR = out.rL = 0.25; out.aR = 1.2; out.aL = -1.2; out.yR = out.yL = 0.2 + 0.4 * j; return; } // (a scream: the body jerks, somewhere between pain and fun)
    const t = (this.scene ? this.scene.t : 0) + e.ph * 0.5, s = this.songAt(t), q = Math.sin(s.beat * TAU), bar = Math.sin(Math.PI * (s.n + s.beat) / 2), b = e.build;
    // (2026-11-23, the user: "improve their models and dancing animations": the whole body now, the feet too, and a move of their own that
    // changes every two bars: their style, or a side step, a groove, a hop or a head-bang; the rig's legs follow the feet, js/rig.js)
    const bt = s.n + s.beat, up = Math.abs(q), phrase = Math.floor(bt / 8 + e.ph * 3), hh = ((Math.sin(phrase * 12.9898 + e.ph * 78.233) * 43758.5453) % 1 + 1) % 1;
    const mv = hh < 0.45 ? e.style : 3 + Math.floor(((hh * 7.13 + e.ph) % 1) * 4), heat = typeof Crowd !== 'undefined' ? Math.min(1, Crowd.heat || 0.5) : 0.5;
    out.hy = -0.04 - 0.05 * up; out.roll = 0.14 * bar; out.lean = 0.05 + 0.04 * up; out.hdP = 0.12 * up - 0.05; out.hdY = 0.2 * bar;
    out.fRz = 0.08 * bar; out.fLz = -0.08 * bar; out.fRx = 0.13; out.fLx = -0.13; out.fRy = out.fLy = 0; out.hx = 0; out.hz = 0; out.pR = 0; out.cYaw = 0.12 * bar; out.sR = out.sL = 0;
    if (mv === 0) { out.rR = out.rL = 0.16; out.aR = 0.3; out.aL = -0.3; out.yR = 0.48 + 0.08 * q; out.yL = 0.48 - 0.08 * q; } // (arms up)
    else if (mv === 1) { out.rR = out.rL = b.sw + 0.24; out.aR = 1.2; out.aL = -1.2; out.yR = 0.05 + 0.15 * q; out.yL = 0.05 - 0.15 * q; } // (arms out, rolling)
    else if (mv === 2) { out.rR = out.rL = 0.3; out.aR = 0.5 + 0.3 * bar; out.aL = -0.5 + 0.3 * bar; out.yR = -0.05 + 0.2 * up; out.yL = -0.05 + 0.2 * up; } // (fists pumping)
    else if (mv === 3) { // a side step: the hips over one foot, the other lifted and set down on the beat, the arms swinging against it
      const u = Math.sin(Math.PI * (bt / 2 + e.ph)), lift = Math.max(0, Math.sin(Math.PI * bt));
      out.hx = 0.11 * u; out.pR = -0.12 * u; out.roll = -0.08 * u; out.cYaw = 0.25 * u;
      if (u > 0) out.fLy = 0.1 * lift; else out.fRy = 0.1 * lift; out.fRx = 0.16 + 0.06 * Math.max(0, u); out.fLx = -0.16 + 0.06 * Math.min(0, u);
      out.rR = out.rL = 0.28; out.aR = 0.6 - 0.5 * u; out.aL = -0.6 - 0.5 * u; out.yR = 0.1 + 0.08 * up; out.yL = 0.1 + 0.08 * up;
    } else if (mv === 4) { // a groove: the hips round over two beats, the shoulders up in turn, the hands in front of the chest
      const c2 = (bt / 2 + e.ph) * TAU; out.hx = 0.06 * Math.sin(c2); out.hz = 0.05 * Math.cos(c2); out.roll = 0.1 * Math.sin(c2); out.cYaw = 0.2 * Math.cos(c2);
      out.sR = 0.05 * Math.max(0, q); out.sL = 0.05 * Math.max(0, -q); out.rR = out.rL = 0.24; out.aR = 0.35; out.aL = -0.35; out.yR = out.yL = 0.12 + 0.05 * Math.sin(c2);
    } else if (mv === 5) { // a hop on the beat, both feet off the floor, higher as the room heats, the arms up
      const j = Math.max(0, Math.sin((s.beat + 0.1) * TAU)), h = 0.1 * j * (0.5 + heat); out.hy = -0.1 * (1 - j) + h; out.fRy = out.fLy = h;
      out.rR = out.rL = 0.18; out.aR = 0.45; out.aL = -0.45; out.yR = 0.52 + 0.05 * q; out.yL = 0.52 - 0.05 * q; out.lean = 0.02;
    } else { // the head down on the beat, the body bending after it, the arms low and loose
      out.lean = 0.12 + 0.22 * up; out.hdP = 0.4 * up - 0.08; out.hy = -0.07 - 0.06 * up;
      out.rR = out.rL = 0.3; out.aR = 0.25; out.aL = -0.25; out.yR = out.yL = -0.12 + 0.12 * up;
    }
  },
  // you, motor off: the same dance laid over your own body while you stand or step (your legs still yours; a parry or a cut takes the body back)
  heroDance(e, p, dt) {
    if (!this.scene || !this.motorOff || e !== Player) { e.danceK = Math.max(0, (e.danceK || 0) - dt * 4); if (!(e.danceK > 0)) return; }
    else e.danceK = Math.min(1, (e.danceK || 0) + dt * 2.5);
    const free = e.state === 'free' && e.onGround && !e.attack, k = (e.danceK || 0) * (free ? 1 : 0); if (k <= 0) return;
    const moving = Math.min(1, Math.hypot(e.vx, e.vz) / 3), t = this.scene ? this.scene.t : 0, s = this.songAt(t), q = Math.sin(s.beat * TAU), bar = Math.sin(Math.PI * (s.n + s.beat) / 2);
    p.hy += -0.045 * Math.abs(q) * k * (1 - moving * 0.6); p.roll += 0.12 * bar * k; p.hdP += (0.1 * Math.abs(q) - 0.04) * k; p.hdY += 0.18 * bar * k;
    const up = k * (1 - moving * 0.5); p.yR = lerp(p.yR, 0.42 + 0.1 * q, up); p.yL = lerp(p.yL, 0.42 - 0.1 * q, up); p.rR = lerp(p.rR, 0.18, up); p.rL = lerp(p.rL, 0.18, up); p.aR = lerp(p.aR, 0.35, up); p.aL = lerp(p.aL, -0.35, up);
  },
  // holding on (beat 4): the arm on the other's side reaches out to them, whatever your legs are doing
  // (the separation's hold, and the dance's hand too: clubdance.js)
  heroReach(e, p, dt) {
    const A = this.scene && this.scene.sp, on = ((!!A && A.holding) || (typeof ClubDance !== 'undefined' && ClubDance.hand)) && e === Player, o = on && this.other(this.scene); e.reachK = clamp01((e.reachK || 0) + (o ? dt * 5 : -dt * 4)); const k = e.reachK; if (k <= 0) return;
    const L = o ? Math.sin(Math.atan2(o.x - e.x, o.z - e.z) - e.yaw) > 0 : e.reachL; e.reachL = L; // (which side the other is on, kept while the arm comes down)
    if (L) { p.rL = lerp(p.rL, 0.38, k); p.aL = lerp(p.aL, -0.75, k); p.yL = lerp(p.yL, 0.12, k); } else { p.rR = lerp(p.rR, 0.38, k); p.aR = lerp(p.aR, 0.75, k); p.yR = lerp(p.yR, 0.12, k); }
    p.lean += 0.08 * k; p.roll += (L ? 0.06 : -0.06) * k;
  },
  // ── the hands at the reunion (HQ's gate, 2026-10-28: "The hands are the canon's heart"): the downed reaching up from the floor (HOLD F ·
  // REACH; solo, the figure by itself), the reviver's hand coming down to it while they stand by, then the two hands held a moment as the
  // downed comes back up. By the numbers each frame: the meeting point is the middle of the two reaching shoulders, and the hand's channels
  // are solved from the rig's own arm (hand = neck + (cF·cos a + cRt·sin a)·r + up·y, rig.js) on the body's last solved frame; ik3 keeps the
  // arm inside its length. The free hand where it can: the side the other is on
  kneel() { return A.KNEEL; }, // (anims.js's: the heroes' own down; a method, where A is still the clips)
  shoulder(e, o) { const J = e.J; if (!J || !J.cRt) return null; const dx = o.x - e.x, dz = o.z - e.z; return dx * J.cRt.x + dz * J.cRt.z < 0 ? J.shL : J.shR; },
  meet(e, o, drop, out) { const a = this.shoulder(e, o), b = o.J && this.shoulder(o, e); if (!a || !b) return null; return out.copy(a).add(b).multiplyScalar(0.5).setY((a.y + b.y) / 2 - drop); },
  handTo(e, p, T, k) {
    const J = e.J, s = e.scale || 1, n = J.neck, F = J.cF, Rt = J.cRt, dx = (T.x - n.x) / s, dy = (T.y - n.y) / s, dz = (T.z - n.z) / s;
    const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), c1 = [F.x, F.y, F.z], c2 = [Rt.x, Rt.y, Rt.z], c3 = [0, 1, 0], d = [dx, dy, dz], D = det(c1, c2, c3); if (Math.abs(D) < 1e-6) return; // (d = cF·x + cRt·z + up·y: Cramer)
    const x = det(d, c2, c3) / D, z = det(c1, d, c3) / D, y = det(c1, c2, d) / D, r = Math.hypot(x, z), a = Math.atan2(z, x), left = dx * Rt.x + dz * Rt.z < 0;
    if (left) { p.rL = lerp(p.rL, r, k); p.aL = lerp(p.aL, a, k); p.yL = lerp(p.yL, y, k); p.grip = lerp(p.grip || 0, 0, k); } else { p.rR = lerp(p.rR, r, k); p.aR = lerp(p.aR, a, k); p.yR = lerp(p.yR, y, k); }
  },
  // the face toward a point, inside the neck's limits (HQ's gate: 40° back, 50° forward, 60° turn; the rig's, vee-gate): the face is the chest's front turned by hdY and pitched
  // by −0.6·hdP (rig.js), so looking up at someone is the head tilted back (hdP below 0), down at them forward; from the last solved frame
  lookAt(e, p, T, k) {
    const J = e.J, F = J.cF, Rt = J.cRt, dx = T.x - J.head.x, dy = T.y - J.head.y, dz = T.z - J.head.z, f = dx * F.x + dz * F.z, r = dx * Rt.x + dz * Rt.z;
    const elev = Math.atan2(dy, Math.hypot(f, r)) - Math.asin(clamp(F.y, -1, 1)), want = -elev / 0.6, pitch = clamp(want, -0.7, 0.87), turn = clamp(Math.atan2(r, Math.max(0.05, f)), -1.05, 1.05); p.hdP = lerp(p.hdP, pitch, k); p.hdY = lerp(p.hdY, turn, k); return Math.max(0, want - 0.87); // (what the neck couldn't take: the spine and the knees take it, heroHand)
  },
  // this body's part in the hands, this frame: 'reach' (down, F held, or the solo figure by itself), 'down' (the reviver beside them), 'hold'
  // (just up, both); the other body and how far the hand comes
  handPart(e, A) {
    if (A && A.ph === 'arm' && (A.holding || A.otherHold)) { const o = e === A.mate ? Player : A.mate || (Net.connected && Partner.here ? Partner : null); return o && o.J && Math.hypot(o.x - e.x, o.z - e.z) < 1.8 ? { o, drop: 0.35 } : null; } // (the arm beat: hand in hand while you hold on, row 5)
    if (!A || !(A.ph === 'down' || (A.ph === 'up' && A.rt < 1.3))) return null; const o = e === A.mate ? Player : A.mate || (Net.connected && Partner.here ? Partner : null); if (!o || !o.J) return null;
    const d = Math.hypot(o.x - e.x, o.z - e.z); if (A.ph === 'up') return d < 1.05 ? { o, drop: 0.35 } : null; // (standing, the hands held only where two arms reach)
    const downE = e === A.mate || (e === Player && Player.state === 'dead');
    if (downE) return e === A.mate ? (d < 3 ? { o, drop: 0 } : null) : Dialogue.held() ? { o, drop: 0 } : null;
    const oDown = o === A.mate || o.state === 'dead'; return oDown && d < 2.6 ? { o, drop: 0 } : null;
  },
  heroHand(e, p, dt) {
    if (!this.scene || !this.scene.sp) { e.reachAt = null; if (!(e.handK > 0)) return; }
    const A = this.scene && this.scene.sp, h = (e === Player || e === (A && A.mate)) && this.handPart(e, A); e.handK = clamp01((e.handK || 0) + (h ? dt * 3.5 : -dt * 3)); const k = e.handK; if (k <= 0) return;
    if (h) e.handAt = this.meet(e, h.o, h.drop, e.handAt || new V3()) || e.handAt; if (!e.handAt) return;
    e.reachAt = e.state === 'dead' && h ? e.handAt : null; this.handTo(e, p, e.handAt, Ease.inOutCubic ? Ease.inOutCubic(k) : k); // (for a body another system lays down (oath.js's lying body, the oath's setting on): where its hand reaches, to take up)
    const over = h && h.o.J && h.o.J.head ? this.lookAt(e, p, h.o.J.head, k) : 0; // (each looks at the other: the downed up to the reviver, the reviver down to them)
    if (e === Player && Player.state !== 'dead') { e.overK = damp(e.overK || 0, over, 5, dt); p.lean += e.overK * 0.9 * k; p.hy -= Math.min(0.12, e.overK * 0.25) * k; } // (the reviver leans from the hips and sinks a little where the neck stops, HQ's gate: never the chin on the chest)
    if (h && e === Player && Player.state !== 'dead' && !h.drop) { const a = this.shoulder(e, h.o), b = this.shoulder(h.o, e), arms = (e.build.ua + e.build.fa) * (e.scale || 1) + (h.o.build ? (h.o.build.ua + h.o.build.fa) * (h.o.scale || 1) : 0.55), D = a && b ? a.distanceTo(b) : 0; const rel = Math.atan2(Math.sin(Math.atan2(h.o.x - e.x, h.o.z - e.z) - e.yaw), Math.cos(Math.atan2(h.o.x - e.x, h.o.z - e.z) - e.yaw)); p.yaw += rel * k; // (the body turns to them: the body, never the camera, rule 5)
      e.bendL = damp(e.bendL || 0.25, clamp(0.25 + (D - 0.9 * arms) * 2.2, 0.25, 0.75), 6, dt); p.lean += e.bendL * k; } // (the reviver bends down to the hand, further while the two shoulders are further apart than the arms reach)
  },
  // the club after 00:17 stays dark (HQ's gate, 2026-10-26: "The house wash never comes back; the floor goes black, the strips and the bar's
  // lamps are the only light"): the room's lights (the hemisphere, the moon, the fire) down to almost nothing, the fog to black, and the town's
  // own surface light and floor pools (below, at the frame); the strips and lamps are their own glow, untouched. Through Lit's own bases, so a parry's blackout still multiplies on top, and back on leaving
  // a sound each machine plays from its own clock: not sent, or the partner's replay doubles it (the wave's rings, the co-op run 2026-11-02)
  hear(n, o) { if (typeof Sound === 'undefined') return; Net.muted++; try { Sound.say(n, o); } finally { Net.muted--; } },
  night(on) {
    if (!!on === !!this.dark) return; this.dark = !!on; const k = Lit.k;
    for (const it of Lit.items) if (it.o && it.o.isLight && typeof it.base === 'number') { if (on) { it.base0 = it.base; it.base *= 0.05; } else if (it.base0 !== undefined) { it.base = it.base0; it.base0 = undefined; } }
    Lit.k = -1; Lit.apply(k); const f = R.scene.fog; if (on) { this.fog0 = f.color.getHex(); f.color.set('#030205'); } else if (this.fog0 !== undefined) f.color.setHex(this.fog0);
  },
  tick(dt) {
    if (!this.active()) { if (this.scene) this.leave(); return; }
    if (!this.scene || this.scene.serial !== Campaign.entry) this.enter(); // (each arrival, story.js: a restore in the club rebuilds it)
    const S = this.scene; S.t += dt; this.promptDone(); this.night((S.mid && S.mt > this.LIGHTS) || Campaign.stage >= 1);
    for (const w of S.near) { w.step(dt, 0, 0, 4); w.update(dt); if (w.blue && !(S.sw && S.sw.w === w)) w.face(Player.x, Player.z, dt, 1.2); if (w.glow) { w.glow.position.copy(w.fig.eye.position); w.glow.material.opacity = Math.min(1, 0.7 + 0.2 * Math.sin(S.t * 9 + w.ph * 6) + (S.flick || 0) * 1.5); } } // (the blue glow on the eye, flickering, flaring on each scream)
    // (hk: the far crowd's bob bigger as your dance lifts the room, FB-1224)
    if (S.far.crowd) { const F = S.far; Crowd.heat = typeof ClubDance !== 'undefined' && !S.mid ? ClubDance.heat : 0; // (the room's people: js/crowd.js moves them; their eyes once taken)
      if (F.eyes) { const pa = F.eyes.geometry.attributes.position, v = this._eye || (this._eye = new THREE.Vector3()); for (let i = 0; i < F.nEyes; i++) { Crowd.eye(i * 7, v); pa.setXYZ(i, v.x, v.y, v.z); } pa.needsUpdate = true; F.eyes.geometry.setDrawRange(0, F.nEyes); } }
    else { const F = S.far, s = this.songAt(S.t), hk = typeof ClubDance !== 'undefined' && !S.mid ? 1 + 2.4 * ClubDance.heat : 1; for (let i = 0; i < F.F; i++) { const [x, y, z, ph, sc] = F.at[i], b = Math.abs(Math.sin((s.beat + ph) * TAU)) * 0.07 * hk; F.m.makeScale(sc, sc, sc).setPosition(x, y + b, z); F.inst.setMatrixAt(i, F.m); F.heads.setMatrixAt(i, F.m); } F.inst.instanceMatrix.needsUpdate = F.heads.instanceMatrix.needsUpdate = true;
      if (F.eyes) { const pa = F.eyes.geometry.attributes.position; for (let i = 0; i < F.nEyes; i++) { const [x, y, z, ph, sc] = F.at[(i * 7) % F.F], b = Math.abs(Math.sin((s.beat + ph) * TAU)) * 0.07; pa.setXYZ(i, x, y + 1.44 * sc + b, z + 0.12); } pa.needsUpdate = true; F.eyes.geometry.setDrawRange(0, F.nEyes); } }
    if (Game.state === 'play') { if (Campaign.stage === 0) { this.floor(S, dt); this.wrong(S, dt); } else if (Campaign.stage === 1 || (Campaign.stage === 2 && (S.sp || this.ours2() || Net.guest_))) { this.duo(S); this.apart(S, dt); } else if (Campaign.stage === 3 || Campaign.stage === 4) this.beat6(S, dt); }
  },
  // ── beat 2, something is wrong (Storyboard: "a tiny scream, then another, then more ... somewhere between pain and fun ... glowing blue
  // eyes in the crowd, a few, then more ... Clyde takes a hit he can parry ... Vee doesn't like how strange it's getting. She feels sick.
  // They head to the bar and put their suits back on and their motor functions back under their own control"). It comes ~18 s into your
  // dance, or ~45 s after you came in if you never dance (never forced, never waiting on you; since 2026-11-05 with the heat: see wrong());
  // the bar is where the motor comes back on
  wrong(S, dt) {
    if (S.mid) { this.midnightTick(S, dt); return; }
    // the turn with the heat (HQ, 2026-11-05, the thinking room: 18 s was before the heat, too short for the set piece FB-1224 asked for,
    // and the scream you can't tell from delight needs a hot room): never before 30 s of dancing; then once the room has been at its top long
    // enough for the drop to land (the rise starts a bar early, the drop on the next bar line), or at 75 s whatever you do; never dancing,
    // 45 s from the floor's edge (S.edgeT, not the club's start: the lead-in comes before it); never waiting on you
    if (S.phase === 'dance') { S.danceT = this.motorOff ? (S.danceT || 0) + dt : S.danceT || 0; if (S.edgeT !== undefined || (this.onFloor() && (typeof ClubDoor === 'undefined' || ClubDoor.suitOff()))) S.edgeT = (S.edgeT || 0) + dt;
      const h = typeof ClubDance !== 'undefined' ? ClubDance.heat : 0; S.topT = h >= 0.8 ? (S.topT || 0) + dt : 0;
      if (!Net.guest_ && ((S.danceT > 30 && S.topT > 4.2) || S.danceT > 75 || (!S.danceT && S.edgeT > 45) || S.edgeT > 110)) this.turn(S); return; }
    if (S.phase !== 'wrong') return; S.wt = (S.wt || 0) + dt;
    // the screams, closer together as it goes; one more blue pair of eyes every couple of seconds, near and far
    S.scrT = (S.scrT ?? 0.6) - dt; if (S.scrT <= 0) { S.scrT = Math.max(0.5, 3.2 - S.wt * 0.12) * (0.6 + crand(0, 0.8)); S.flick = 0.3; const free = S.near.filter((q) => !q.blue), w = free.length ? free[(S.scr = (S.scr || 0) + 1) % free.length] : null; this.hear('club_scream', { pan: w ? panOf(w.x, w.z) : 0, k: Math.min(1, 0.3 + S.wt / 25) }); if (w) { w.jerkT = 0.6; S.scrW = w; } } // (a scream jerks a dancer not yet taken: the taken stay still)
    S.flick = Math.max(0, (S.flick || 0) - dt);
    S.eyeT = (S.eyeT ?? 1) - dt; if (S.eyeT <= 0) { S.eyeT = 1.1; this.taken(S); } // (one more every 1.1 s: by the swing at 7 s the nearest six stand still and stare)
    // one of them comes at you, once: the glint, the swing, the one parry (missed, it lands)
    if (!S.swung && S.wt > 7) this.swing(S); // (in co-op each at their own hero, on their own machine)
    if (S.sw) this.swingTick(S, dt);
    if (S.wt > 10 && !S.sickSaid) { S.sickSaid = true; const vee = Player.hero === 'vee'; Dialogue.aside([{ who: 'VEE', text: 'I don\'t like this. I feel sick.' }, { who: 'CLYDE', text: 'Bar. Suits back on.' }]); } // (written)
    if (!this.motorOff) this.barReady(S); else if (!Dialogue.offers.some((o) => o.id === 'motorOn')) Dialogue.offer({ id: 'motorOn', local: true, label: 'MOTOR ON', near: () => this.atBar() && this.motorOff, enter: () => { this.motorOff = false; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 0 }); Dialogue.aside([{ who: 'IMPLANT', text: 'MOTOR CONTROL · RESTORED' }]); if (typeof Sound !== 'undefined') Sound.say('club_motor', { on: 1 }); } });
  },
  turn(S) { S.phase = 'wrong'; S.wt = 0; if (Net.connected && Net.host_) Net.send('ev', { t: 'pro', k: 'club', ph: 'wrong' });
    Dialogue.aside([{ who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'Was that a scream?' }, { who: Player.hero === 'clyde' ? 'CLYDE' : 'VEE', text: 'Everyone\'s wild tonight.' }]); }, // (written)
  // (the taken turn, slowly, to face you as they dance: their eyes on you, toward the camera, small bright points on a black face)
  // a dancer taken: its eyes go blue (the enemies' blue, campaign.js), a glow on them, and its rim blue, so the shape reads as taken across a
  // pale floor where a blue glow alone was lost; the far crowd's eyes too, as points
  taken(S) {
    const free = S.near.filter((w) => !w.blue).sort((a, b) => Math.hypot(a.x - Player.x, a.z - Player.z) - Math.hypot(b.x - Player.x, b.z - Player.z)); if (free.length) { const w = free[0]; w.blue = true; w.stillT = this.scene ? this.scene.t : 0; w.jerkT = 0; w.fig.eye.material.color.set('#58bfff'); w.fig.eye.scale.set(2.2, 3.2, 1); w.fig.setRim('#3f9bff', 1.25); const g = glowSprite('#4fb4ff', 0.5, 1); w.fig.group.add(g); w.glow = g; } // (the nearest first: the floor goes still round you, one body at a time)
    const F = S.far; if (!F.eyes) { const pos = new Float32Array(F.F * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setDrawRange(0, 0); F.eyes = new THREE.Points(g, new THREE.PointsMaterial({ color: '#58bfff', size: 5.5, sizeAttenuation: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); F.eyes.frustumCulled = false; R.scene.add(F.eyes); S.mesh.push(F.eyes); F.nEyes = 0; }
    F.nEyes = Math.min(F.F, F.nEyes + 2 + (S.wt > 12 ? 2 : 0));
  },
  // the swing: the nearest taken dancer winds up (the glint, the enemies' own language) and swings at you; a fast short throw the parry
  // answers (rule 1, the one parry), 9 damage if it lands
  swing(S) { const P = Player; let w = null, d = 1e9; for (const q of S.near) { const dd = Math.hypot(q.x - P.x, q.z - P.z); if (dd < d) { d = dd; w = q; } } if (!w) return; S.swung = true;
    if (!w.blue) { w.blue = true; w.stillT = S.t; w.fig.eye.material.color.set('#58bfff'); w.fig.eye.scale.set(2.2, 3.2, 1); w.fig.setRim('#3f9bff', 1.25); }
    S.sw = { w, t: 0, fired: false, x0: w.x, z0: w.z }; },
  swingTick(S, dt) {
    const s = S.sw, w = s.w, P = Player; s.t += dt; if (s.t < 0.5) { const dx = P.x - s.x0, dz = P.z - s.z0, d = Math.hypot(dx, dz) || 1, k = Ease.outCubic(s.t / 0.5), reach = Math.max(0, d - 1.3); w.x = s.x0 + dx / d * reach * k; w.z = s.z0 + dz / d * reach * k; } w.face(P.x, P.z, dt, 10); // (it steps in through the crowd as it winds up) w.lookAt = new V3(P.x, P.y + 1.5, P.z);
    w.act = (e, out) => { const k = clamp01(s.t / 0.55), hit = clamp01((s.t - 0.55) / 0.12); out.lean = 0.2 * k - 0.1 * hit; out.rR = 0.3 + 0.25 * hit; out.aR = 1.6 - 1.4 * hit; out.yR = 0.5 * k - 0.3 * hit; out.rL = 0.25; out.aL = -0.6; out.yL = -0.2; out.roll = -0.2 * k; };
    if (s.t > 0.2 && !s.glinted) { s.glinted = true; const h = w.J.haR; FX.star(h.x, h.y, h.z, 0.9, { color: '#bfe6ff', life: 0.35 }); Sound.say('glintEnemy', { pan: panOf(w.x, w.z) }); }
    if (s.t > 0.55 && !s.fired) { s.fired = true; const h = w.J.haR, dx = P.x - h.x, dz = P.z - h.z, L = Math.hypot(dx, dz) || 1, sp = 14; Threats.proj({ x: h.x, y: P.y + 1.3, z: h.z, vx: dx / L * sp, vy: 0, vz: dz / L * sp, r: 0.3, kind: 'fist', dmg: 9, weight: 'medium', life: 0.35, color: '#bfe6ff' }); }
    if (s.t > 1.4) { w.act = (e, out) => this.dance(e, out); w.lookAt = null; S.sw = null; }
  },
  atBar() { return Math.abs(Player.x) < 9.5 && Player.z < -17 && Player.z > -27; },
  barReady(S) { if (!S.ready) { S.ready = true; if (!Net.guest_) Campaign.clock = Math.max(Campaign.clock, 87410); } if (!S.mid && !Net.guest_ && Campaign.clock >= 87420) this.midnight(S); }, // (the motor back on: ten seconds to 00:17, nothing to press)
  // ── beat 3, 00:17 (Storyboard, "The Attack": "The clock behind the bar turns to 00:17. A body lands on the table in front of them, split in
  // half ... The music turns into a horror track, keeping the same chorus. Screams fill the room, and all the lights go out. In the dark,
  // faint hits from nowhere. The lights flicker"). The body is a real one, cut by a blade above the counter, so it falls in the game's own
  // halves (enemies.js); the loudest beats, the landing and the lights going, are where the picture cuts (club_bodyland, club_horror)
  midnight(S) { if (S.mid) return; S.mid = true; S.mt = 0; S.phase = 'horror'; if (Net.host_) Net.send('ev', { t: 'pro', k: 'club', mid: 1 });
    if (!Net.guest_) { const P = Player, x = clamp(P.x + 1.4, -8, 8), z = -28, e = Enemies.spawn('dancer', x, z, { spawn: 'walk', leash: World.area }); if (e) { e.y = 3.2; e.vy = 0; e.onGround = false; S.bodyE = e; S.body = { x, z }; } } // (on the counter, a step to your side: the camera sees it past your back, HQ's gate)
    Dialogue.asides.length = 0; }, // (beat 2's last words cleared: the room is past talking)
  // the blood the storyboard wants ("Blood everywhere"): one call, the impact system's stain kind when it lands (HQ: dark red marks that
  // never cool, after the solo partner); until then nothing
  blood(at, dir, E) { if (typeof Impact !== 'undefined' && Impact.blood) Impact.blood(at, dir, E); },
  // the half that slides off the counter: past its front edge it leaves the cut's own fall (which keeps both halves at the counter's
  // height) and drops to the floor here, the same transform and clipping as enemies.js gives it; it goes back to the cut once it lies still
  slip(S, dt) {
    const c = S.cut; if (!c) return; const EDGE = -27.2;
    if (!S.slip && c.halves[1] && c.t > c.hold && c.halves[1].pivot.z + c.halves[1].off.z > EDGE) { S.slip = { h: c.halves.splice(1, 1)[0], t: 0 }; }
    const sl = S.slip; if (!sl || sl.done) return; const h = sl.h; sl.t += dt;
    h.v.y -= 22 * dt; h.off.addScaledVector(h.v, dt); if (h.pivot.y + h.off.y < 0.3) { h.off.y = 0.3 - h.pivot.y; h.v.y *= -0.25; h.v.x *= 0.6; h.v.z *= 0.6; h.w.multiplyScalar(0.5); }
    h.rot.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(h.w.x * dt, h.w.y * dt, h.w.z * dt)));
    const m = new THREE.Matrix4().makeTranslation(h.pivot.x + h.off.x, h.pivot.y + h.off.y, h.pivot.z + h.off.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(h.rot)).multiply(new THREE.Matrix4().makeTranslation(-h.pivot.x, -h.pivot.y, -h.pivot.z));
    h.grp.matrixAutoUpdate = false; h.grp.matrix.copy(m); h.grp.matrixWorldNeedsUpdate = true; for (let k = 0; k < h.locals.length; k++) { const wp = h.locals[k].clone().applyMatrix4(m); for (const mt of h.mats) mt.clippingPlanes[k].copy(wp); }
    if (sl.t > 2.5 && c.t > c.hold + 3.1) { sl.done = true; c.halves.push(h); } // (back only once the cut has settled: before, its fall would lift the half back to the counter)
  },
  midnightTick(S, dt) {
    S.mt += dt; const t = S.mt, P = Player, L = this.LIGHTS, D = L - 1.45;
    if (S.bodyE && t > 0.12) { const e = S.bodyE; S.bodyE = null; if (e.alive) { e.y = Math.max(e.y, 2.6); e.takeHit({ dmg: 9999, dir: [0, 1], power: 2, kind: 'slash' }); if (e.numT) { const i = HUD.texts.indexOf(e.numT); if (i >= 0) HUD.texts.splice(i, 1); } const c = Enemies.corpses[Enemies.corpses.length - 1]; // (no damage number over a body nobody hit)
      if (c && c.halves && c.halves.length > 1) { S.cut = c; c.halves[0].v.set(crand(-0.3, 0.3), 0, -0.4); c.halves[1].v.set(crand(-0.4, 0.4), 0.6, 2.3); } } } // (one half thrown toward you: it slides off the counter's front)
    this.slip(S, dt); // (cut once its body is a body: a few frames solved above the counter, so the halves fall from there)
    if (!S.landed && t > 0.55) { S.landed = true; this.hear('club_bodyland', { pan: 0 }); this.cutFrame(S); if (S.body) { TownStructure.hit(S.body.x, 2.2, S.body.z, 1.0, 1.0); this.blood([S.body.x, 1.72, S.body.z], [0, -1, 0], 3); this.blood([S.body.x, 0.02, S.body.z + 1.1], [0, -1, 0], 2); } // (the bottles and lamps swept off; the blood: impact.js's stain kind, to come)
      Cam.addTrauma && Cam.addTrauma(0.35); if (S.body) for (let i = 0; i < 18; i++) FX.dust(S.body.x + crand(-0.6, 0.6), 0.9, S.body.z + crand(-0.4, 0.4), 1, { speed: 2.5, up: 1.5, color: '#7a1010' }); } // (the landing: the picture's first cut)
    if (!S.dark && t > L) { S.dark = true; this.hear('club_horror'); FX.blackout(4.6); for (let i = 0; i < 4; i++) this.hear('club_scream', { pan: crand(-1, 1), k: 1 }); } // (the lights go: the second cut, the song's horror phase)
    if (S.dark && t < 5.9 + D) { FX.dark = Math.max(FX.dark, 6.0 + D - t); // (held dark; the flickers lift it for a blink)
      for (const f0 of [2.6, 3.7, 4.6]) { const f = f0 + D; if (t > f && t - dt <= f) { FX.dark = 0; S.flickT = 0.16; for (let i = 0; i < 3; i++) this.blood([P.x + crand(-4, 4), 0.02, P.z + crand(-4, 4)], [0, -1, 0], 1.5); } } // (each flicker reveals more of it)
      if (S.flickT > 0) { S.flickT -= dt; FX.dark = 0; }
      S.hitT = (S.hitT ?? 1.6) - dt; if (S.hitT <= 0 && P.state !== 'dead') { S.hitT = 0.6 + crand(0, 0.5); const a = crand(0, TAU); this.hear('club_darkhit', { pan: Math.sin(a) }); Cam.addTrauma && Cam.addTrauma(0.12); P.hp = Math.max(P.hp - 2, 20); FX.dust(P.x + Math.sin(a) * 0.4, 1.2, P.z + Math.cos(a) * 0.4, 1, { speed: 1, color: '#c8c0c0' }); } } // (faint hits from nowhere)
    // the panic, seen only in the three flickers (step 6, the Storyboard: "Screams fill the room, and all the lights go out ... The lights
    // flicker"): frozen through the silence (their dance on the song's stopped clock), then from the lights each runs from the counter, round
    // the floor's middle and on: turning at the first flicker, running at the second, the floor bare at the third. Seeded from the dancer's
    // own number, so both machines see the same
    for (const w of S.near) { if (t > L) { const B = S.body || P, dx = w.x - B.x || 0.1, dz = w.z - B.z, d = Math.hypot(dx, dz) || 1, sw = ((w.ph || 0) > 0.5 ? 1 : -1) * Math.min(1, 3 / d), u = Math.min(1, Math.max(0, (t - L - 0.6) / 1.0)); w.act = null; w.step(dt, (dx / d - dz / d * sw) * 4 * u, (dz / d + dx / d * sw) * 4 * u, 6); if (t > L + 2.9) w.fig.setVisible(false); } }
    if (t > L) { for (const m of S.mesh) m.visible = false; if (S.far && S.far.crowd) Crowd.set('gone'); }
    if (t > 6.1 + D && !S.waved && !Net.guest_) { S.waved = true; Campaign.clock = Math.max(Campaign.clock, 87420); Campaign.stage = 1; Campaign.sync(true); } // (the lights back: beat 4, the separation)
  },
  // ── beat 4, the separation (Storyboard: "The player holds Vee's arm and tries to find a way out, and they're separated. Each is thrown into
  // their own fight to learn the basics: Vee with the blade, Clyde with the gun"; HQ, 2026-10-26: HOLD F · HOLD HER ARM, the crowd tearing
  // you apart, each hero in a half of the club with a tutorial wave, the prompts through the box; co-op each their own half, solo the other
  // gone until the reunion). The halves are the mezzanines: Vee's the left, Clyde's the right; the fleeing crowd a river down the floor
  // between them. Campaign stage 1 is the club's own (campaign.js fights only in 2 and 3). The hold never waits on you: the crowd wins at 7 s
  side(h = Player.hero) { return h === 'clyde' ? 1 : -1; },
  otherHero() { return Player.hero === 'clyde' ? 'vee' : 'clyde'; },
  // a partner joining mid-chapter (the review, 2026-10-30: a guest at the reunion had no reunion and no taken, the host kept its stand-in beside
  // the real partner): the stage rebuilt for two, once. The solo stand-in goes on both machines; the host adds what two would have had: the
  // other half's tutorial in the separation, the reunion's two more taken. The guest's own reunion is apartInit's (its side, its spot)
  duo(S) {
    const A = S.sp; if (!A || A.duo || !Net.connected || !Partner.here) return; A.duo = true;
    if (A.mate) { A.mate.dispose(); A.mate = null; }
    if (Net.guest_) return;
    if (A.sides && A.sides.length === 1) A.sides = [-1, 1];
    if (A.ph === 'find' && !A.two) { A.two = true; ['dancer', 'ronin'].forEach((type, i) => { const e = Enemies.spawn(type, (i ? 1 : -1) * 4, -12, { spawn: 'walk', leash: World.area, hpMult: 1.2 }); if (e && e.fig) e.fig.eye.material.color.set('#58bfff'); }); }
  },
  other(S) { return Net.connected && Partner.here ? Partner : S.sp && S.sp.mate; },
  // the tutorials: each step's enemies (simple: no combos, no guard), then its words in the box; a step's enemies all down, the next
  TUT: {
    vee: [{ e: ['ronin'], say: ['CUT · {attack}'] }, { e: ['ronin'], say: ['PARRY · {parry}'] }, { e: ['ronin', 'ronin'], say: ['DASH · {dash}'] }],
    clyde: [{ e: ['gunner'], far: true, say: ['SHOOT · {attack}'] }, { e: ['ronin'], say: ['PARRY · {parry}'] }, { e: ['ronin', 'ronin'], say: ['GUN-FU · {attack}', 'RELOAD · {reload}'] }],
  },
  key(a) { if (!Touch.on) return Input.label(a); const c = Player.hero === 'clyde'; return ({ attack: c ? 'FIRE' : 'ATTACK', dash: c ? 'BLAST' : 'DASH', release: 'COUNTER', ability: 'ABILITY', parry: 'PARRY', reload: 'RELOAD' })[a] || a.toUpperCase(); }, // (a phone's: the button's own name, touch.js)
  apart(S, dt) {
    const A = S.sp || this.apartInit(S); A.t += dt; const P = Player, o = this.other(S);
    if (A.ph === 'find' || A.ph === 'met' || A.ph === 'down' || A.ph === 'up') { this.reunion(S, dt, A); return; }
    this.river(S, dt, A);
    if (A.ph === 'arm') {
      // co-op (HQ, 2026-11-02, the playthrough lane's co-op run: the dark left Vee on a balcony and Clyde on the floor 30 m off, the line said
      // across the room, the arm never offered, torn by the clock): the beat begins when the two of you are within reach, its line then, its
      // crowd's seven seconds from then; till then nothing but the crush and finding each other. Solo is as approved (FB-1065)
      if (A.reach) { const q = this.other(S); if (!q || Math.hypot(q.x - P.x, q.z - P.z) > 4 || Math.abs((q.y || 0) - P.y) > 2) return; A.reach = false; A.metT = A.t; Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'Your hand. Don\'t let go.' }], {}, true); }
      // no prompt and no hold (the brief's row 5; the user, FB-1170: "Not enjoying the whole hold F"; NightWalk.hand: "No prompt and no line:
      // you find it"): close to the other in the dark, the hands find each other as on the floor, and the crowd tears them apart whatever you do
      { const q = this.other(S); if (!A.holding && q && Math.hypot(q.x - P.x, q.z - P.z) < 1.6 && A.t - (A.metT || 0) > 0.4) { A.holding = true; A.ht = 0; Dialogue.asides.length = 0; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', arm: 1 }); } }
      if (A.holding) { A.ht += dt; const pull = clamp01(A.ht / 2.6), bar = Math.round(pull * 14); Dialogue.act = { rows: [`${this.otherHero().toUpperCase()} ········ HAND IN HAND`, 'THE CROWD ······ ' + '▓'.repeat(bar) + '░'.repeat(14 - bar)], prog: pull, col: typeof IMP !== 'undefined' ? IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main : '#f2f1ec' }; } // (holding on: the crowd's pull fills; it wins)
      if (A.mate) { const m = A.mate; if (A.holding) { const tx = P.x + Math.cos(P.yaw) * 0.7 + Math.sin(P.yaw) * 0.5, tz = P.z - Math.sin(P.yaw) * 0.7 + Math.cos(P.yaw) * 0.5, dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz), v = Math.min(5, d * 3); m.step(dt, d > 0.12 ? dx / d * v : 0, d > 0.12 ? dz / d * v : 0, 8); } else m.step(dt, 0, 0, 6); m.face(P.x, P.z, dt, 4); m.update(dt); } // (solo: led by the hand, a step behind you)
      if (!Net.guest_ && (A.holding || A.otherHold ? (A.hostHt = (A.hostHt || 0) + dt) > 2.6 : A.t - (A.metT || 0) > 7)) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', tear: 1 }); this.tear(S); }
      return;
    }
    if (A.mate) { const m = A.mate; m.dragT += dt; m.step(dt, 0, 6, 10); m.update(dt); if (m.dragT > 0.5) { m.dispose(); A.mate = null; } } // (solo: the crowd carries her off into the dark)
    if (A.blink > 0) { A.blink -= dt; FX.dark = Math.max(FX.dark, 1.2); if (!A.moved && A.blink < 0.3) this.land(A); return; }
    // your half: the river's press keeps you on your side of the floor (the stairs and the ground under your balcony stay yours)
    { const sd = this.side(); if (P.x * sd < 11.2 && P.state !== 'dead') { P.x = sd * 11.2; if (P.vx * sd < 0) P.vx = 0; } }
    if (!Net.guest_) this.tutHost(S, dt, A);
  },
  apartInit(S) {
    const A = S.sp = { t: 0, ph: S.mid ? 'arm' : 'torn', holding: false, ht: 0, blink: 0, moved: false, mate: null, tut: {}, sides: null, said: {} };
    Dialogue.drop('motorOn'); Dialogue.asides.length = 0;
    if (!Net.connected) { const P = Player, o = this.otherHero(); A.mate = new Kid(o, 'adult', { x: P.x + Math.cos(P.yaw) * 0.8, y: P.y, z: P.z - Math.sin(P.yaw) * 0.8, yaw: P.yaw, world: true }); A.mate.dragT = 0; } // (solo: the other at your side when the lights come back; Story.mate's figure)
    if (A.ph === 'arm' && Net.connected) A.reach = true; // (co-op: the dark leaves you anywhere; the beat waits till you've found each other: apart)
    else if (A.ph === 'arm') Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'Your hand. Don\'t let go.' }], {}, true); // (written)
    else if (Campaign.stage === 2) { const P = Player, sd = this.side(); P.x = sd * 4; P.y = 0; P.z = 3; P.vx = P.vz = 0; } // (the reunion's checkpoint: on the floor, your side)
    else { A.blink = 0; this.land(A); }
    for (const w of S.near) { this.calm(w); w.act = null; w.world = false; } // (the crowd, back from the dark, panicked people, not the taken (the taken are the fights): running past you, from behind, between you and the other; over the bar's step and through the tables, a crush, not bodies stuck on a ledge)
    if (Campaign.stage === 2) { A.ph = 'torn'; A.done = true; this.find(S, true); }
    return A;
  },
  // the crowd's river: down the floor's middle toward the back (the service exit), round again from the door once out of sight
  // (holding on: from behind the camera, through the pair and on past, half the bodies through the middle, half round you, a crush that moves
  // with you; after: down the floor's middle from the door to the dance floor's end, round again)
  river(S, dt, A) {
    const P = Player, o = A.ph === 'arm' && this.other(S), arm = !!o; let ox = 0, oz = 30, fx = 0, fz = -1, L = 43, wide = 7;
    if (arm) { const gx = Cam.look.x - Cam.pos.x, gz = Cam.look.z - Cam.pos.z, gl = Math.hypot(gx, gz) || 1; fx = gx / gl; fz = gz / gl; ox = Cam.pos.x; oz = Cam.pos.z; L = Math.hypot((P.x + o.x) / 2 - ox, (P.z + o.z) / 2 - oz) + 10; wide = 4.5; }
    const at = (q) => { if (q.mode !== A.ph || q.u > L) { const first = q.mode !== A.ph; q.mode = A.ph; q.u = first ? crand(-3, L) : -3 - crand(0, 2); q.sd = arm ? (q.mid ? crand(-0.45, 0.45) : (cchance(0.5) ? 1 : -1) * crand(0.9, 2.4)) : crand(-wide, wide); q.v = crand(4.5, 6.5); } q.u += q.v * dt; q.x = ox + fx * q.u - fz * q.sd; q.z = oz + fz * q.u + fx * q.sd; return q; };
    for (let k = 0; k < S.near.length; k++) { const w = S.near[k], q = at(w.rq || (w.rq = { mid: k % 2 === 0 })); w.x = q.x; w.z = q.z; w.y = World.groundAt(w.x, w.z, 1.2); w.vx = fx * q.v; w.vz = fz * q.v; w.yaw = Math.atan2(fx, fz); w.fig.setVisible(true); }
    for (const m of S.mesh) m.visible = false; if (S.far && S.far.crowd) Crowd.set('gone'); // (the capsules are the dance's far crowd only: gone after 00:17, HQ's gate)
  },
  // a taken dancer back to a dancer's face (the river's people are the ones still themselves)
  calm(w) { if (!w.blue) return; w.blue = false; w.stillT = undefined; w.fig.eye.material.color.set(w.rim0); w.fig.eye.scale.set(1, 1, 1); w.fig.setRim(w.rim0, w.rimI0); if (w.glow) { w.fig.group.remove(w.glow); w.glow.material.dispose(); w.glow = null; } },
  tear(S) {
    const A = S.sp || this.apartInit(S); if (A.ph !== 'arm') return; A.ph = 'torn'; A.blink = 0.55; A.holding = false; Dialogue.drop('arm'); Dialogue.act = null;
    if (typeof Sound !== 'undefined') Sound.say('club_tear'); Cam.addTrauma && Cam.addTrauma(0.5); if (A.mate) A.mate.dragT = 0;
    if (!Net.guest_) { Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); }
  },
  // you land in your half, in the blink: on your balcony's middle deck (its decks stand a metre apart: the fight kept on one), facing down it (the camera carried with you, never turned: rule 5)
  land(A) {
    A.moved = true; const P = Player, sd = this.side(), x = sd * 18, z = 6.5, y = World.groundAt(x, z), dx = x - P.x, dy = y - P.y, dz = z - P.z;
    P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.onGround = true; Cam.pos.x += dx; Cam.pos.y += dy; Cam.pos.z += dz; Cam.look.x += dx; Cam.look.y += dy; Cam.look.z += dz;
    const me = Player.hero === 'clyde' ? 'CLYDE' : 'VEE', o = this.otherHero().toUpperCase();
    Dialogue.aside(Net.connected ? [{ who: me, text: (o === 'VEE' ? 'Vee' : 'Clyde') + '!' }] : [{ who: me, text: (o === 'VEE' ? 'Vee' : 'Clyde') + '!' }, { who: o, text: o === 'VEE' ? 'Other side! I\'m okay! Move!' : 'Other side! Keep moving!' }], {}, true); // (written; in co-op your partner says their own)
  },
  // the host runs both halves' steps (co-op: both; solo: yours), each machine shows its own hero's words
  tutHost(S, dt, A) {
    if (!A.sides) A.sides = Net.connected ? [-1, 1] : [this.side()];
    let all = true;
    for (const sd of A.sides) {
      const h = sd > 0 ? 'clyde' : 'vee', T = this.TUT[h], st = A.tut[sd] || (A.tut[sd] = { i: -1, list: [], wait: 1.4 });
      if (st.i >= T.length) continue; all = false;
      // co-op: the other half clear and this step's last ones out of everyone's reach for 25 s (the playthrough's #16: CLEAR said, the floor not
      // clear, 90 s of waiting on a swordsman neither player could reach): they go down, the reunion isn't held hostage
      if (A.sides.length > 1 && A.sides.some((q) => q !== sd && A.tut[q] && A.tut[q].i >= this.TUT[q > 0 ? 'clyde' : 'vee'].length)) { st.lone = (st.lone || 0) + dt; if (st.lone > 25) for (const e of st.list) if (e.alive && [Player, Partner].every((b) => !b || Math.hypot(b.x - e.x, b.z - e.z) > 6)) e.putDown([0, 0]); } else st.lone = 0;
      if (st.list.some((e) => e.alive)) continue; st.wait -= dt; if (st.wait > 0) continue;
      st.i++; st.wait = 1.6; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', tut: sd, i: st.i }); this.tutSay(sd, st.i); if (st.i >= T.length) continue;
      const step = T[st.i]; st.list = step.e.map((type, j) => { const e = Enemies.spawn(type, sd * (18 + (j ? 2.5 : 0) * (j % 2 ? 1 : -1)), step.far ? -1.5 : 0.5 - j * 0.8, { spawn: 'walk', leash: World.area, simple: true }); if (e && e.fig) e.fig.eye.material.color.set('#58bfff'); return e; }).filter(Boolean);
    }
    if (all && !A.done) { A.done = true; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', rp: 'find' }); this.find(S); this.hold2(); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } // (both halves clear: beat 5, the reunion, its own checkpoint)
  },
  // ── beat 5, the reunion (Storyboard: "When they find each other again mid-fight, the reunion ("are you okay?") is where healing and reviving
  // each other are taught"; HQ, 2026-10-26: heal taught, then revive on a downed partner). The crowd gone, the halves open: a fight on the
  // floor between you; you find each other in it (co-op and the stand-in: the two of you; solo alone: the other found on the floor); the
  // words; HEAL; then Vee goes down under the taken (she's been sick since the dance) and the other brings her back: REVIVE. "Don't let go
  // again." Phases on the host, sent ('rp'); each machine's words its own. The police wave (beat 6) after
  // stage 2 is the reunion's (unused since beat 4): campaign.js's fight never ends it (a queue that never spawns), so the checkpoint is ours
  ours2() { const q = Campaign.queue && Campaign.queue[0]; return !!q && q.at >= 1e9; }, // (stage 2 is ours only with our queue: the old shortcut's wave(2) stays campaign.js's)
  hold2() { Campaign.stage = 2; Campaign.fightT = 0; Campaign.queue = [{ type: 'ronin', at: 1e9, x: 0, z: 0 }]; },
  find(S, restored = false) {
    Campaign.moreWaves = false; // (the floor is the chain's last wave: its last kill gets the chord)
    const A = S.sp || this.apartInit(S); if (A.ph === 'find') return; A.ph = 'find'; A.rt = 0; for (const w of S.near) w.fig.setVisible(false); Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT');
    if (!Net.connected) { if (A.mate) A.mate.dispose(); A.mate = new Kid(this.otherHero(), 'adult', { x: -this.side() * 2.5, y: 0, z: -6, yaw: 0, world: true }); A.mate.act = (e, out) => { out.lean = 0.12; out.hy = -0.08; out.rR = out.rL = 0.3; out.aR = 0.5; out.aL = -0.5; out.yR = out.yL = 0.25; }; } // (solo alone: the other on the floor, guard up)
    if (!Net.guest_) { const types = ['dancer', 'ronin', 'dancer', 'dancer', 'ronin', 'dancer'].concat(Net.connected ? ['dancer', 'ronin'] : []); A.two = Net.connected;
      types.forEach((type, i) => { const e = Enemies.spawn(type, (i % 2 ? 1 : -1) * (2 + (i % 3) * 2), -12 + Math.floor(i / 2) * 5, { spawn: 'walk', leash: World.area, hpMult: Net.connected ? 1.2 : 1 }); if (e && e.fig) e.fig.eye.material.color.set('#58bfff'); if (e && restored) e.cooldown = Math.max(e.cooldown || 0, 4 + i * 0.6); }); }
    if (restored) { Player.hp = Player.maxHp; Player.iframes = Math.max(Player.iframes || 0, 1.5); } // (Continue at 00:18: the playthrough lane, 2026-11-01, dead within 15 s standing still; full health and their first blows a few seconds off, as the room's live arrival gives)
  },
  reunion(S, dt, A) {
    A.rt += dt; const P = Player, m = A.mate, other = Net.connected && Partner.here ? Partner : m, host = !Net.guest_;
    if (m) { if (A.ph !== 'down' && A.ph !== 'up') m.step(dt, 0, 0, 6); m.face(P.x, P.z, dt, A.ph === 'down' ? 1.5 : 3); m.update(dt); } // (down, she turns to you on her knees)
    if (A.ph === 'find') { if (host && other && Math.hypot(other.x - P.x, other.z - P.z) < (m ? 3 : 4.5) && Math.abs((other.y || 0) - P.y) < 2) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', rp: 'met' }); this.met(S); } return; }
    if (A.ph === 'met') {
      if (!A.healSaid && A.rt > 4.2) { A.healSaid = true; Combat.debt = Math.max(Combat.debt || 0, 4); this.prompt(`TAP ${this.key('ability')} · HEAL`, 'ability'); } // (a little Weight for it if the halves left you none)
      if (host && A.rt > 4.2 && (A.healed ? (A.ht2 = (A.ht2 || 0) + dt) > 2.5 : A.rt > 20)) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', rp: 'down' }); this.down(S); }
      return;
    }
    if (A.ph === 'down') {
      if (m) { const d = Math.hypot(m.x - P.x, m.z - P.z); A.rev = d < 2.6 && P.state !== 'dead' ? (A.rev || 0) + dt : Math.max(0, (A.rev || 0) - dt * 0.5); if (A.rev > 0) Dialogue.act = { rows: [`${this.otherHero().toUpperCase()} ········ DOWN`, 'VITALS ········ ' + '▓'.repeat(Math.round(A.rev / 1.6 * 14)) + '░'.repeat(14 - Math.round(A.rev / 1.6 * 14))], prog: A.rev / 1.6, label: 'STAY BY THEM', done: 'REVIVED', col: IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main }; if (A.rev >= 1.6) { Dialogue.act = null; this.up(S); } return; } // (solo alone: stand by her, the revive's own rule, 1.6 s)
      if (Player.state === 'dead') { const k = Player.handK || 0; Dialogue.act = { rows: ['VITALS ········ LOW', `${this.otherHero().toUpperCase()} ········ ${Math.max(0, Math.hypot((Partner.x || 0) - Player.x, (Partner.z || 0) - Player.z)).toFixed(1)} M`], prog: k, label: 'REACH', done: 'REACHING', col: IMP[Player.hero === 'clyde' ? 'clyde' : 'vee'].main }; } else if (A.ph === 'down' && Dialogue.act && Dialogue.act.label === 'REACH') Dialogue.act = null; // (down: the one thing to do, reach)
      if (!host) return; const v = this.victim(); if (v && v.state === 'dead') A.seenDown = true;
      if ((A.seenDown && v && v.state !== 'dead') || A.rt > 30) { if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', rp: 'up' }); this.up(S); }
      return;
    }
    if (A.ph === 'up' && host && A.rt > 4 && !A.police) { A.police = true; Campaign.stage = 2; Campaign.wave(3); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } // (until beat 6: the police wave)
  },
  // beat 6's unlock (HQ, 2026-10-26: the police wave stages the Flame Dance, tier 2, STORY.md: "The second blackout; the music drops its
  // bowstring as you let go; a slow crowd to carve through"): called there when beat 6 is built; the API is CS-032's (Unlocks.grant)
  flameDance() { Unlocks.grant('flameDance', () => { if (Player.hero !== 'clyde') this.flameFirst(); }); }, // (the moment is Vee's: Clyde's tier 2 is his Spree, HQ 2026-10-28; her first use on either machine is caught in beat6)
  // ── beat 6, the police wave and the breakout (Storyboard: "After a horde of enemies, something like a police force arrives, and as soon as
  // they arrive their eyes flash blue too: a much tougher wave, and the Counters are taught. They finally break out together, charging one
  // big move and smashing through the wall"). campaign.js's wave(3) spawns them and its stage 4 opens the exit; the staging rides on both,
  // on every machine: the eyes turning as they come in, the Counters in the box as your Weight allows, the Flame Dance given (the host's)
  // and its first use staged, then the wall. Solo alone: the other at the bar's end, shaking ("I can't... Go!"), up for the breakout
  beat6(S, dt) {
    const B = S.po || this.police(S); B.t += dt; const P = Player;
    for (const e of Enemies.list) { if (!e.alive || !e.fig) continue; if (!e.cop) { e.cop = { t: 0 }; e.fig.eye.material.color.set('#f2f1ec'); if (!Net.guest_ && Campaign.stage === 3) { e.x = crand(-4, 4); e.z = 29 + crand(0, 3); } } if (e.cop.t < 1.4 && (e.cop.t += dt) >= 1.4) { e.fig.eye.material.color.set('#58bfff'); e.fig.eye.scale.set(2.2, 3.2, 1); const h = e.J && e.J.head; if (h) FX.star(h.x, h.y, h.z, 0.7, { color: '#8fd4ff', life: 0.3 }); if (typeof Sound !== 'undefined') Sound.say('club_turn', { pan: panOf(e.x, e.z) }); } } // (they come in through the front door with their own eyes; a beat later, blue)
    // the Counters, in the box as your Weight allows (each machine its own hero's)
    const d = Combat.debt || 0, rel = COUNTER_FORMS.release.debt, fl = COUNTER_FORMS.kagura.debt, vee = Player.hero !== 'clyde';
    if (Campaign.stage === 3 && !B.c1 && d >= rel) { B.c1 = true; this.prompt(`HOLD ${this.key('release')} · COUNTER`, 'release'); }
    if (Campaign.stage === 3 && !B.c2 && d >= fl && (typeof Unlocks === 'undefined' || Unlocks.has('flameDance'))) { B.c2 = true; if (vee) { this.prompt(`HOLD ${this.key('release')} · ${this.key('attack')} · FLAME DANCE`, 'release'); if (Net.guest_) Net.send('ev', { t: 'pro', k: 'club', fl: 1 }); else this.slowCrowd(Player); } } // (Clyde's tier 2 is his Spree again, clyde.js GUN_COUNTERS: nothing new to teach him yet, HQ's to place)
    if (!S.fd && Campaign.stage === 3 && Game.release && Game.release.form === 'kagura') this.flameFirst(); // (the first Flame Dance, whoever's machine it is on: Unlocks' onFirst is the host's alone)
    if (S.fd) { S.fd.t += dt; if (S.fd.t < 3.6) FX.dark = Math.max(FX.dark, S.fd.t < 0.25 ? 6 : 1.1 - 0.25 * Math.max(0, S.fd.t - 2.6)); } // (the second blackout: the room out, the dance's own fire the light)
    if (S.slow && !S.fd) for (const e of S.slow) if (e.alive) e.cooldown = Math.max(e.cooldown, 2.5); // (slow to strike until the dance)
    if (!Net.connected && !(S.sp && S.sp.mate)) { S.sp = S.sp || { t: 0, ph: 'up', mate: null }; const st = Campaign.stage === 4; S.sp.mate = new Kid(this.otherHero(), 'adult', { x: st ? Player.x + 1.2 : 8.6, y: 0, z: st ? Player.z + 1.5 : -25.6, yaw: 0, world: true }); } // (a restore at the police or the wall: the other back where the reunion left them, the playthrough's #4)
    const m = S.sp && S.sp.mate; if (m) this.mateB6(m, B, dt);
    // the way out not held by a straggler (the playthrough lane, 2026-11-01: 42 s at the glass while one of the taken hung back): with the wave all
    // in and two or fewer left, the glass broken by your own blow opens it at once, and 12 s at the glass opens it anyway (the cue's break 3 s on)
    if (Campaign.stage === 3 && !Net.guest_ && !Campaign.queue.length) { const left = Enemies.list.filter((e) => e.alive).length, at = [P, Net.connected && Partner.here ? Partner : null].some((h) => h && h.state !== 'dead' && h.z < -27); B.glassT = at && left <= 2 ? (B.glassT || 0) + dt : 0;
      if (left <= 2 && (this.wallOpen() || B.glassT > 12)) { B.early = this.wallOpen() ? 'broke' : 'waited'; Campaign.stage = 4; Campaign.say('The service exit is clear. Get home.'); Campaign.checkpoint = { ...Campaign.data() }; Campaign.save(); Campaign.sync(true); } }
    if (Campaign.stage === 4 && !B.out) this.breakout(S, B);
    if (B.out && !this.wallOpen()) this.glassCue(S, B, dt);
    if (S.exit) { const X = S.exit, open = this.wallOpen(); X.k = Math.min(1, X.k + (open ? dt * 2.5 : 0)); const br = 0.5 + 0.5 * Math.sin(Time.real * 2.2); X.m.opacity = 0.3 + 0.12 * br + 0.2 * X.k; if (X.f) X.f.opacity = (0.32 + 0.16 * br) * (1 + 0.5 * X.k); X.m.color.set(open ? '#7fc6e6' : '#2d5f78'); X.q.visible = true; if (open && !X.burst) { X.burst = true; for (let i = 0; i < 26; i++) FX.dust(crand(-4, 4), crand(0.5, 3.5), -34, 1, { speed: 3, up: 1, color: '#9fd4ee' }); } } // (the light pouring through the gap, the glass's dust in it)
    if (B.out && !B.through && this.wallOpen()) { B.through = true; Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'Now! Run!' }], {}, true); } // (written)
  },
  police(S) {
    const B = S.po = { t: 0 }; for (const e of Enemies.list) if (e.alive) e.cop = { t: 2 };
    // (a continue at the breakout starts by the bar, your side, facing the glass: it started at the door, the whole club to cross again)
    if (Campaign.stage === 4 && !Net.guest_) { const P = Player; P.x = this.side() * 4; P.y = World.groundAt(P.x, -24, 2); P.z = -24; P.vx = P.vz = 0; P.yaw = Math.PI; if (typeof Cam !== 'undefined') Cam.yaw = 0; } Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT'); // (no SECURITY · ARRIVING · ARMED, EYES · BLUE: the police walk in, their eyes turn; the user cut it, 2026-11-23)
    if (!Net.guest_) this.flameDance();
    const m = S.sp && S.sp.mate; if (m) { m.act = null; Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'I can\'t... Go!' }], {}, true); } // (written: the other, solo alone, shaking at the bar's end)
    return B;
  },
  box(lines) { Dialogue.aside(lines.map((t) => ({ who: 'IMPLANT', text: t })), {}, true); },
  // a control's prompt: the key and its verb, the implant's small line (hud.js Prompt), once, and gone the moment you do it (the
  // user, 2026-11-23: the club's boxes of instructions were "tacky text ... very on the nose")
  prompt(text, action) { Prompt.show(text, { dur: 7 }); this.prompting = { action, cur: Prompt.cur }; }, // (no key: the story's prompts have none, js/story.js; each is said once by its own flag)
  promptDone() { const q = this.prompting; if (!q || Prompt.cur !== q.cur) { this.prompting = null; return; }
    const did = Input.held(q.action); // (its key pressed: you're doing it)
    if (did) { Prompt.cur = null; this.prompting = null; } },
  // the Flame Dance's first use (Unlocks.grant's onFirst, the host's, on the hand's frame): the second blackout, and a slow crowd to carve
  // through, the dance's targets (nearest first: they stand nearer than the police); the bowstring is fightmusic.js's own, on that frame
  flameFirst() {
    const S = this.scene; if (!S || S.fd) return; S.fd = { t: 0 }; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', fd: 1 }); // (staged on both machines: the second blackout on each; the bowstring is each machine's own)
    if (!Net.guest_) this.slowCrowd(Player);
  },
  // the slow crowd (STORY.md: "a slow crowd to carve through"): taken dancers in an arc ahead of whoever is ready for the Flame Dance, there
  // before the hand lets go so the dance's nearest-first targets are theirs on either machine; standing, slow to strike until it's danced
  slowCrowd(who) {
    const S = this.scene; if (!S || S.slow || Net.guest_) return; S.slow = []; const fx = Math.sin(who.yaw || 0), fz = Math.cos(who.yaw || 0);
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.32, r = 3 + (i % 3) * 1.6, x = who.x + (fx * Math.cos(a) + fz * Math.sin(a)) * r, z = who.z + (fz * Math.cos(a) - fx * Math.sin(a)) * r; const e = Enemies.spawn('dancer', x, z, { spawn: 'walk', leash: World.area, simple: true }); if (!e || !e.fig) continue; e.state = 'idle'; e.stateT = 0; e.onGround = true; e.cooldown = 8; e.cop = { t: 2 }; e.fig.eye.material.color.set('#58bfff'); S.slow.push(e); }
  },
  // solo alone, the other: at the bar's end, holding on and shaking through the police wave, up and after you for the wall
  mateB6(m, B, dt) {
    const P = Player, out = Campaign.stage === 4, tx = out ? P.x + 1.2 : 8.6, tz = out ? P.z + 1.5 : -25.6, dx = tx - m.x, dz = tz - m.z, dd = Math.hypot(dx, dz), v = Math.min(out ? 6 : 4, dd * 2);
    m.step(dt, dd > 0.3 ? dx / dd * v : 0, dd > 0.3 ? dz / dd * v : 0, 8); m.update(dt);
    if (!out && dd < 0.6) { m.face(m.x - 1, m.z - 0.2, dt, 3); if (!m.act) m.act = (e, o) => { const q = Math.sin(B.t * 31) * 0.03; o.hy -= 0.18; o.lean += 0.35; o.roll += q; o.hdP += 0.35 + q; o.rR = 0.42; o.aR = 0.2; o.yR = -0.25; o.rL = 0.3; o.aL = -0.6; o.yL = -0.35 + q; }; } // (crouched against the bar's end, a hand on it, shaking)
    else if (out && m.act) m.act = null;
    if (out && dd < 0.6) m.face(m.x, m.z - 5, dt, 4); // (beside you, facing the wall)
  },
  breakout(S, B) {
    B.out = true; this.exitLight(S); Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT');
    this.prompt(`HOLD ${this.key('attack')} · CHARGE`, 'attack'); /* (the glass shows where: its light and the cracks, glassCue) */
    Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'Together. Through the wall.' }], {}, true); // (written)
  },
  // the glass to break, shown (HQ, 2026-10-30: dead air if the player doesn't know to strike it): the pane nearest you cracks, a white line
  // across it every 1.6 s and the cold light flaring through the crack; the other's "Here. The glass." at 2.5 s; at 8 s, the other's blow
  // (the stand-in's, or the host's call in co-op) breaks it, so the climax never waits on the player knowing
  glassCue(S, B, dt) {
    B.gt = (B.gt || 0) + dt; const P = Player, px = Math.abs(P.x + 3) < Math.abs(P.x - 3) ? -3 : 3;
    if (!B.pane) B.pane = px; const x = B.pane;
    if ((B.ct = (B.ct || 0) - dt) <= 0) { B.ct = 1.6; for (let i = 0; i < 3; i++) { const a = crand(-1.2, 1.2), b = crand(0.6, 4.2); FX.slashLine(x + a, b, -33.82, x + a + crand(-0.9, 0.9), b + crand(-0.9, 0.9), -33.82, { color: '#d8f2ff', width: 0.02, life: 0.5 }); } if (S.exit) S.exit.k = Math.max(S.exit.k, 0.35); Sound.say('club_crack', { pan: panOf(x, -33.8) }); }
    if (S.exit) FX.keyLight(x, 2.4, -33.2, 0.5 + 0.3 * Math.max(0, Math.sin(B.gt * 4)), '#7fc6e6');
    if (B.gt > 2.5 && !B.here) { B.here = true; Dialogue.aside([{ who: this.otherHero().toUpperCase(), text: 'Here. The glass.' }], {}, true); } // (written)
    if (B.gt > (B.early === 'waited' ? 3 : 8) && !B.broke && !Net.guest_) { B.broke = true; const n = TownStructure.nodes.find((q) => q && q.alive && Math.abs(q.x - x) < 0.3 && Math.abs(q.z + 34) < 0.4 && q.y > 1 && q.y < 4); if (n) { TownStructure.apply([n.id], 99, x, 2.5, -34); Cam.addTrauma && Cam.addTrauma(0.3); } }
  },
  // the service exit's light (HQ's gate, 2026-10-28: the breakout is the chapter's climax, and in the dark club the glass wall was black): the
  // town's cold night beyond it, a faint wash through the glass that the heroes stand against, pouring in once a panel breaks (beat6 below)
  exitLight(S) {
    if (S.exit) return; const g = new THREE.PlaneGeometry(15, 5.6), m = new THREE.MeshBasicMaterial({ color: '#2d5f78', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    const q = new THREE.Mesh(g, m); q.position.set(0, 2.6, -33.7); q.renderOrder = 2; R.scene.add(q); S.mesh.push(q); S.exit = { q, m, k: 0 };
    // and its cold light run out across the dance floor toward you, under your feet whichever way you face when the last fight ends (HQ,
    // 2026-10-30, FB-1172: the user "can't tell where to go in the club to get out of it"; from the floor the door was a small far rectangle)
    { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0.04)'); x.fillStyle = gr; x.fillRect(0, 0, 8, 128);
      const t = new THREE.CanvasTexture(c), fm = new THREE.MeshBasicMaterial({ color: '#6cc4ee', map: t, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }), f = new THREE.Mesh(new THREE.PlaneGeometry(7, 36), fm);
      f.rotation.x = -Math.PI / 2; f.position.set(0, World.groundAt(0, -15.5, 3) + 0.04, -15.5); f.renderOrder = 2; R.scene.add(f); S.mesh.push(f); S.exit.f = fm; }
  },
  wallOpen() { for (const x of [-6, -3, 3, 6]) if (!World.solidAt(x, 1.5, -34)) return true; return false; }, // (not x 0: the middle pane is the service door's way out, open at every stage since the door pass, town.js club())
  victim() { return Player.hero === 'vee' ? Player : Net.connected && Partner.here && Partner.hero === 'vee' ? Partner : Net.connected && Partner.here ? Partner : null; },
  met(S) {
    const A = S.sp; if (!A || A.ph !== 'find') return; A.ph = 'met'; A.rt = 0; A.healed = false; if (!Net.guest_) Unlocks.grant('heal'); // (the Q wheel grows through the story, HQ 2026-10-28: heal is given where it's taught)
    if (!Net.guest_) { const c = Player.hero === 'clyde', me = c ? 'CLYDE' : 'VEE', o = c ? 'VEE' : 'CLYDE'; Dialogue.aside(Net.connected ? [{ who: 'CLYDE', text: 'Vee. Are you okay?' }, { who: 'VEE', text: 'I\'m okay. You\'re bleeding.' }] : [{ who: me, text: c ? 'Vee. Are you okay?' : 'Clyde. Are you okay?' }, { who: o, text: 'I\'m okay. You\'re bleeding.' }]); } // (written; shared in co-op)
  },
  healed() { const A = this.scene && this.scene.sp; if (!A || A.ph !== 'met' || A.healed) return; A.healed = true; if (Net.connected && Net.guest_) Net.send('ev', { t: 'pro', k: 'club', healed: 1 }); },
  down(S) {
    const A = S.sp; if (!A || A.ph !== 'met') return; A.ph = 'down'; A.rt = 0; if (!Net.guest_) Unlocks.grant('revive'); Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT'); if (typeof Sound !== 'undefined') Sound.say('club_down'); Cam.addTrauma && Cam.addTrauma(0.3); // (and revive, here)
    if (A.mate) { const m = A.mate; m.act = (e, out) => { copyPose(Club.kneel(), out); Club.heroHand(e, out, 1 / 60); }; FX.dust(m.x, 0.3, m.z, 1, { speed: 2, up: 0.6, color: '#7a1010' }); } // (solo alone: she goes down under them, the heroes' own down (anims.js's kneel), reaching for you by herself)
    const v = A.mate ? null : this.victim(), mine = v === Player, who = A.mate ? this.otherHero() : v === Player ? Player.hero : Partner.hero, W = who === 'vee' ? 'VEE' : 'CLYDE', her = who === 'vee' ? 'HER' : 'HIM';
    if (mine) { P_down(); Dialogue.aside([{ who: 'IMPLANT', text: `DOWN · ${W === 'VEE' ? 'CLYDE' : 'VEE'} CAN BRING YOU BACK` }], {}, true); }
    else Dialogue.aside([{ who: 'IMPLANT', text: `${W} · DOWN` }, { who: 'IMPLANT', text: `REVIVE · STAND BY ${her}` }].concat(A.mate ? [] : [{ who: 'IMPLANT', text: `OR FROM AFAR · ${this.key('ability')} · ✦ REVIVE` }]), {}, true); // (from afar is the ability's, a partner's only)
    A.who = W;
    function P_down() { const P = Player; if (P.state === 'dead' || !Net.connected) return; P.hp = 0; P.die(); } // (only ever a co-op down: Net's, no death counted, no game over; never alone)
  },
  up(S) {
    const A = S.sp; if (!A || A.ph !== 'down') return; A.ph = 'up'; A.rt = 0; if (Dialogue.act && Dialogue.act.label === 'REACH') Dialogue.act = null; Dialogue.asides = Dialogue.asides.filter((a) => a.who !== 'IMPLANT');
    if (A.mate) { const m = A.mate; m.upT = 0; m.act = (e, out) => { m.upT += 1 / 60; if (m.upT > 1.3) { m.act = null; return false; } Club.heroHand(e, out, 1 / 60); }; } // (up, her hand in yours a moment, on the figure's own standing base, kidPose's)
    if (!Net.guest_) { const v = A.who || 'VEE', r = v === 'VEE' ? 'CLYDE' : 'VEE'; Dialogue.aside([{ who: r, text: 'I\'ve got you.' }, { who: v, text: v === 'VEE' ? 'I won\'t let go again.' : 'Don\'t let go again.' }]); } // (by hero, HQ's gate: canon is that she let go, home's "I let go of your hand.") // (written: the hand from the separation, answered)
  },
  // a step's words, in the box, on the machine whose hero it is (the bindings that machine's own; a phone's the action's name)
  tutSay(sd, i) {
    Campaign.moreWaves = true; // (the music's chain, js/fightmusic.js, on both machines: the tutorial's steps and the floor after them are one fight; find() ends it)
    if (sd !== this.side()) return; Dialogue.asides = Dialogue.asides.filter((a, k) => k === 0 || a.who !== 'IMPLANT'); const T = this.TUT[Player.hero === 'clyde' ? 'clyde' : 'vee'], step = T[i];
    if (!step) return; // (no CLEAR: the last one down says it)
    this.prompt(step.say.map((t) => t.replace(/\{(\w+)\}/g, (_, a) => this.key(a))).join('    '), (/\{(\w+)\}/.exec(step.say[0]) || [])[1] || 'attack');
  },
  onFloor() { return Math.abs(Player.x) < 9.5 && Player.z > -19 && Player.z < 13 && Player.y < 1; },
  // the dance floor: HOLD F · MOTOR OFF (the implant lets go of your body), then the cups now and then, for the one parry
  floor(S, dt) {
    if (!this.motorOff && !Dialogue.offers.some((o) => o.id === 'motor')) Dialogue.offer({ id: 'motor', local: true, label: 'MOTOR OFF', near: () => this.onFloor() && !this.motorOff && Campaign.stage === 0 && (typeof ClubDoor === 'undefined' || ClubDoor.suitOff()) && this.scene && this.scene.phase === 'dance', enter: () => this.release() });
    if (!this.motorOff) return;
    S.cupT -= dt; if (S.cupT <= 0 && this.onFloor()) { S.cupT = 5 + crand(0, 4); this.cup(S); }
  },
  release() { this.motorOff = true; if (Net.connected) Net.send('ev', { t: 'pro', k: 'club', off: 1 }); Dialogue.aside([{ who: 'IMPLANT', text: 'MOTOR CONTROL · RELEASED' }, { who: Player.hero === 'clyde' ? 'VEE' : 'CLYDE', text: 'There you are.' }]); if (typeof Sound !== 'undefined' && Sound.say) Sound.say('club_motor'); }, // (written)
  // a cup or a can from the crowd, lobbed at you: a light thrown prop, the one parry's (rule 1); the first one named (the robot at fourteen's)
  cup(S) {
    const w = S.near[(S.cups * 5) % S.near.length], P = Player; if (!w) return; const T = 0.9, sx = w.x, sy = 1.5, sz = w.z, tx = P.x, ty = P.y + 1.35, tz = P.z, g = 9.8;
    const p = Threats.proj({ x: sx, y: sy, z: sz, vx: (tx - sx) / T, vy: (ty - sy) / T + 0.5 * g * T, vz: (tz - sz) / T, grav: g, r: 0.12, kind: 'cup', dmg: 2, weight: 'light', life: 3, color: '#ffcf86', size: S.cups % 2 ? [0.07, 0.12, 0.07] : [0.08, 0.1, 0.08] });
    S.cups++; if (S.cups === 1) Prompt.show(`${Touch.on ? 'PARRY' : Input.label('parry')} · A CUP`, { dur: 1.4 });
  },
};
// the weapons away while the motor is off and nothing real is fighting (HQ's gate, 2026-10-26: "Nobody dances with a drawn blade"): Vee's blade
// home in its scabbard (her motion pass's grip, the sheathe it already has), Clyde's guns out of his hands (as when he lifts something, heavy.js);
// a cut draws again as it always does; the cup is parried by the hand. Your partner's the same, from the link's word of their motor
Club.away = function (e) { return !!this.scene && (e === Player ? this.motorOff : e === Partner && this.partnerOff) && !Enemies.list.some((q) => q.alive) && e.state !== 'attack'; };
{ const u0 = VeeMove.update; VeeMove.update = function (P, dt) { const r = u0.call(this, P, dt); if (Club.away(P) && P.vGrip) { const m = this.st(P); if (P.vGrip === VG.SHEATH) { if (m.tr && m.tr.to !== VG.SHEATH) m.tr = null; } else if (!m.tr || m.tr.to !== VG.SHEATH) this.grip(P, VG.SHEATH, 'sheathe'); } return r; }; }
{ const r0 = R.render; R.render = function () { if (Club.dark && Club.scene && typeof TownArt !== 'undefined' && TownArt.light) { TownArt.light.value = Settings.get('townLight') * 0.06; if (TownArt.palette && TownArt.palette.pool) TownArt.palette.pool.opacity = 0; } // (the dark club: the room's surfaces and the floor's coloured pools gone, the strips and lamps their own glow; town.js sets both again every frame)
  for (const e of [Player, Partner]) if (e && e.fig && e.fig.guns && Club.away(e)) for (const k in e.fig.guns) e.fig.guns[k].visible = false; return r0.apply(this, arguments); }; }
{ const n0 = Prologue.net; Prologue.net = function (m) { if (m && m.k === 'club') { if (m.mid) { if (Club.scene) Club.midnight(Club.scene); return; } if (m.tear) { if (Club.scene) Club.tear(Club.scene); return; } if (m.arm) { if (Club.scene && Club.scene.sp) Club.scene.sp.otherHold = true; return; } if (m.tut !== undefined) { Club.tutSay(m.tut, m.i); return; } if (m.fd) { if (Club.scene && !Club.scene.fd) Club.scene.fd = { t: 0 }; return; } if (m.fl) { if (Club.scene && Partner.here) Club.slowCrowd(Partner); return; } if (m.rp) { const S = Club.scene; if (S) { if (m.rp === 'find') Club.find(S); else if (m.rp === 'met') Club.met(S); else if (m.rp === 'down') Club.down(S); else if (m.rp === 'up') Club.up(S); } return; } if (m.healed) { Club.healed(); return; } if (m.ph) { if (Club.scene && Club.scene.phase === 'dance') Club.turn(Club.scene); } else Club.partnerOff = !!m.off; return; } return n0.call(this, m); }; }

// the reunion's checkpoint: campaign.js restores stage 2 by calling wave(2), the old placeholder; the club's own instead (no banner, no wave)
{ const w0 = Campaign.wave; Campaign.wave = function (stage) { if (stage === 3 && this.place === 'club' && !this.explore) { const r = w0.call(this, stage); Game.banner = null; return r; } // (no "THEY TURNED TOO": the implant's lines already say it, HQ's gate)
   if (stage === 2 && Club.restoring && this.place === 'club' && !this.explore) { Club.hold2(); return; } // (only a restore at stage 2, from start(): the bar's old shortcut, use() at stage 0, keeps its wave)
   return w0.call(this, stage); }; }
{ const s0 = Campaign.start; Campaign.start = function () { if (this.place === 'club' && Club.scene) Dialogue.asides.length = 0; Club.restoring = true; try { return s0.apply(this, arguments); } finally { Club.restoring = false; } }; }
// the objective and the bar's action follow the beats: the bar's wait only once the motor is back on
{ const o0 = Campaign.objective; Campaign.objective = function () { const S = Club.scene; if (S && Club.active() && (this.stage === 1 || (this.stage === 2 && S.sp))) { const A = S.sp; const O = Club.otherHero() === 'vee' ? 'Vee' : 'Clyde'; if (A && A.ph === 'find') return `Find ${O}.`; if (A && (A.ph === 'met' || A.ph === 'down' || A.ph === 'up')) return A.ph === 'down' ? (Player.state === 'dead' ? 'Hold on.' : `Bring ${O} back.`) : 'Together. Fight.'; return A && A.ph === 'arm' && A.reach ? `Find ${O}.` : !A || A.ph === 'arm' ? 'Get out. Together.' : `${O} is across the floor. Fight.`; } if (S && Club.active() && this.stage === 0) { if (S.mid) return ''; if (S.phase === 'wrong') return Club.motorOff ? 'The bar.' : 'Stay by the bar.'; /* ("Get your body back" said the story's theme out loud, 2026-11-21) */ return 'The dance floor.'; } return o0.call(this); }; }
{ const a0 = Campaign.action; Campaign.action = function () { const S = Club.scene; if (S && Club.active() && this.stage === 0) return ''; return a0.call(this); }; } // (the bar's wait is the clock now: nothing to press)

// the dance rides each hero's own pose hook (player.js calls it just before the rig is solved), so the real body, its parry, stay yours
for (const id of Object.keys(HEROES)) { const H = HEROES[id], p0 = H.pose; H.pose = function (e, pose, dt) { if (p0) p0.call(this, e, pose, dt); Club.heroDance(e, pose, dt); Club.heroReach(e, pose, dt); Club.heroHand(e, pose, dt); }; }
{ const t0 = Prologue.tick; Prologue.tick = function (dt) { try { Club.tick(dt); } catch (e) { console.warn('club', e); } return t0.call(this, dt); }; }
// the reunion's heal lesson: any heal you pour while it's taught moves it on (abilities.js, wrapped)
{ const h0 = Abilities.do_heal; Abilities.do_heal = function (T, w) { const r = h0.call(this, T, w); try { Club.healed(); } catch (e) { /* never in the way */ } return r; }; }

// the taken fight on their beat (the brief's row 6, CS-035, FB-1224; HQ 2026-11-06: "The enemies' beat runs on the music's clock, not the
// game's"): after 00:17 every taken blade lands on the 0.81 s beat they clapped on in the ring, so the fight is a rhythm you already heard
// on the floor (Hi-Fi Rush: enemies "always attack on the beat", so a missed parry reads). A blow waits at the coil for its beat, and its
// wind-up runs on the clock that never stops, the song's (Time.real when no song plays): a parry's freeze or a kill's hold stops the blade
// with the world, the next frames catch it up, and it still lands on the beat; one whose beat passed inside a freeze before its strike
// began coils on to the next. Never the player's action on a beat (rule 6): only theirs. The host's, like every enemy's (a guest's are
// puppets); not the herald's, whose blow is the one without warning
Club.TAKEN = 0.81;
Club.beatNow = function () { return typeof ClubMusic !== 'undefined' && ClubMusic.playing() && Sound.ctx ? Sound.ctx.currentTime : Time.real; };
Club.onBeat = function (e) { return Campaign.place === 'club' && Game.mode === 'campaign' && Campaign.stage >= 1 && Campaign.stage <= 3 && !e.remote && !e.boss && e.type !== 'herald'; };
{ const m0 = Enemy.prototype.startMelee; Enemy.prototype.startMelee = function (def) {
    if (!Club.onBeat(this) || !def || !def.hits || !def.hits.length) return m0.call(this, def);
    const T = Club.TAKEN, now = Club.beatNow(), first = def.hits[0].t, B = Math.ceil((now + first) / T) * T;
    // (until the beat is a wind-up away it stands braced: think() asks again next frame, the token kept)
    if (B - now - first > 0.12) return;
    const r = m0.call(this, def); if (this.atk && this.atk.def === def && !this.atk.teach) this.atk.beatAt = B; return r; };
  const r0 = Enemy.prototype.runAttack; Enemy.prototype.runAttack = function (dt) {
    const at = this.atk;
    if (dt > 0 && at && at.beatAt !== undefined && at.next === 0 && !at.custom) {
      const T = Club.TAKEN, first = at.def.hits[0].t; let left = at.beatAt - Club.beatNow();
      if (left < -dt && !at.played) { at.beatAt += Math.ceil(-left / T) * T; left = at.beatAt - Club.beatNow(); }
      // where the wind-up should stand on the song's clock: behind it runs up to three times speed, ahead it holds the coil; within half a
      // frame of the beat the blow lands this frame (r0 adds dt back)
      const want = first - left, next = at.t + dt;
      at.t = left <= dt * 0.5 ? Math.max(at.t, first - dt) : next + Math.max(-dt, Math.min(dt * 2, want - next)) - dt;
    }
    return r0.call(this, dt); }; }

// the police wave as the serious fight (the brief's row 6; Combat Gods standards 7 and 10: one dark frame per kill in a horde, the
// exchanges seen wide): at the club's police stage every kill gets the films' dark frame (FX.killBlink, under Flashes and its 3 a
// second), and while one of them is within reach the shot pulls back to hold the exchange whole (distance only, never the yaw: rule 5)
Club.police6 = function () { return Club.active() && Campaign.stage === 3; };
{ const d0 = Enemy.prototype.die; Enemy.prototype.die = function (h) { const big = Beat.big(this), r = d0.apply(this, arguments); try { if (!big && this.cop && Club.police6()) FX.killBlink(); } catch (e) { /* never the kill's */ } return r; }; }
{ const c0 = Game.camDist; Game.camDist = function () { const d = c0.call(this); if (!Club.police6() || Player.aiming) return d; const P = Player; let near = false; for (const e of Enemies.list) if (e.alive && e.cop && Math.hypot(e.x - P.x, e.z - P.z) < 6) { near = true; break; }
  return near ? Math.max(d * 1.25, 7.2) : d; }; }

// 00:17's decisive frame (the brief's row 4; Combat Gods 13: one inverted frame for the decisive cut, 15: the biggest blow a boom with the
// highs carved, after near silence): the frame the body lands, the whole picture inverts once (FX.impactFrame's 'negative' card, render.js: the
// scene kept, its photographic negative; the films' own, not the ink card) for one frame, then the bar of silence. One card, no slow motion (rule 2); none with Flashes
// under half (HQ 2026-11-06: "Off means no inversion"; aa415f7b's Comfort) or Ink frames off, and under the flash budget. The boom is
// club_bodyland's as it was: measured, 97% of its energy sub and low, its highs 1% (the bottle), already carved
Club.cutFrame = function (S) { if (Settings.get('flashes') < 0.5) return; const B = S.body || Player; FX.impactFrame(B.x, (B.y || 0) + 1.2, B.z, { mode: 'negative', dur: 0.9 / 60 }); };
