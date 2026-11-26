// ─── Counterstance · the descent: from the title's Pluto down into Pod Row (CS-030), localhost only until approved ───────────────────
// The user, 2026-10-13: the previs was "too honest ... most games and movies imply alot of tricks to convey the scale"; "Just do it, I'll
// test it in localhost"; "Only approved issues are visible to production". 2026-10-14: smooth on a MacBook Air, prettier, Vee's dive's
// feel. The title punches its long lens at Tombaugh into a flash (js/title.js); out of it the dive (prepare, build, tick below), onto
// Pod Row's street, the two mothers' windows (street), and then the montage on the song's clock. How and why: docs/guide/cinematics.md.
// The places are the map's (dev/maps/tombaugh-places.js, approved 2026-10-12): metres, x east, y north; z = -north, the street at 0.
'use strict';

const Descent = {
  on() { return DEV_HOST && (!navigator.webdriver || !!window.__descent) && typeof Prologue !== 'undefined' && Prologue.on(); }, // (not under the harness, its scripts time the windows as they were, unless a scenario asks: window.__descent)
  T: 7.4, LAND: 5.6, // (the whole move; the fall's part, the rest the tilt up to the windows)
  PLACES: { heart: [-100, 0, 330], chapel: [-620, -180, 230], club: [-1240, 560, 210], home: [-1900, 1850, 300], yard: [-900, 3200, 380], hub: [-60, -950, 200], depot: [-2900, -420, 160], port: [-5000, -500, 420] },
  SHORE: [[60, -4200], [10, -2600], [-60, -1500], [40, -700], [180, -200], [200, 250], [40, 700], [-40, 1600], [-20, 2600], [-80, 3600], [-30, 4600]],
  // (the dive itself, from the title's flash down through the dome's glass into Pod Row, is js/webgpu/fall.js's; the street js/webgpu/podrow.js)
  // (the dive is js/webgpu/fall.js's, rehearsed at the page's load.) What is made here, while the menu sits: the score's hall and its noises
  // (js/introsound.js), a slice an idle moment. Made at the press, the windows' memory starting its score, they were one 84 ms task, the one
  // frame over budget from the press to the window, 2026-11-26
  prepare() {
    if (typeof IntroSound === 'undefined' || typeof Sound === 'undefined' || !Sound.ctx || this.prepping) return; const c = Sound.ctx; this.prepping = true;
    let it = null; const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 30));
    const step = () => { try { if (!it) { IntroSound.noise(c, 'white'); IntroSound.noise(c, 'brown'); it = IntroSound.hallSteps(c); } if (it.next().done) return; } catch (e) { return; } idle(step, { timeout: 500 }); };
    idle(step, { timeout: 500 });
  },
  get T() { return window.WGPU && WGPU.Fall ? WGPU.Fall.T : 15.6; }, // (the dive's whole length; the windows' own move takes over after. On WebGPU the fall's: js/webgpu/fall.js)
  build(M) { WGPU.Fall.build(M).fall = true; }, // (the fall redrawn for one dome: js/webgpu/fall.js)
  tick(M, t, dt) { return WGPU.Fall.tick(M, t, dt); },
  endDive(M) { return WGPU.Fall.end(M); },
  leave(M) { return WGPU.Fall.leave(M); }, // (the dive's set is kept for the next New Game: prologue.js disposes only what stays in M.root)
  pre: null, warming: null, warmed: false,
  warm() {},
  street(M) { return WGPU.Fall.street(M); }, // (Pod Row lit for real: js/webgpu/podrow.js)
  tickStreet(M, t) { return WGPU.Fall.tickStreet(M, t); },
  // ── the opening's song (the user's pick, 2026-10-12: "Juvenile affection plays during the opening cutscene"; 2026-10-13: "give player like
  // 1 second to settle in and realise they are looking at a child birth and the track slowly builds in"): a second into the birth, six
  // seconds of build, then on under the montage in place of its lullaby. music/ is never served (.vercelignore): localhost only for now
  // (its end fades over 6 s, the town's bed already in under it a second after the doors: a 2 s cut read as a cliff, HQ 2026-11-07)
  track: null,
  song(on, at = null, now = false) { const c = Sound.ctx, dest = Sound.musicIn && Sound.musicIn(); // (at: start the song at that second, a partner joining mid-montage; now: stop without the fade)
    if (!on) { const T = this.track; this.track = null; if (T && T.g && c) { T.g.gain.cancelScheduledValues(c.currentTime); T.g.gain.setValueAtTime(T.g.gain.value, c.currentTime); T.g.gain.linearRampToValueAtTime(0, c.currentTime + (now ? 0.05 : 6)); setTimeout(() => { try { T.s.stop(); } catch (e) { /* done */ } }, now ? 100 : 6200); } return; }
    if (this.track || !c || !dest || window.__nosong) return; const T = this.track = { s: null, g: null, t0: at == null ? c.currentTime + 1.0 : c.currentTime - at, asked: c.currentTime };
    fetch('music/' + encodeURIComponent('juvenile affection.mp3')).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => c.decodeAudioData(b)).then((buf) => {
      if (this.track !== T) return; const s = c.createBufferSource(), g = c.createGain(), off = at == null ? 0 : at + (c.currentTime - T.asked) + 0.05, t0 = at == null ? c.currentTime + 1.0 : c.currentTime + 0.05 - off; T.t0 = t0; s.buffer = buf; g.gain.setValueAtTime(0, c.currentTime); g.gain.setValueAtTime(0.0001, Math.max(t0, c.currentTime)); g.gain.linearRampToValueAtTime(0.9, at == null ? t0 + 6 : c.currentTime + 0.5);
      s.connect(g); g.connect(dest); if (at == null) s.start(t0); else s.start(c.currentTime + 0.05, Math.max(0, off)); s.onended = () => { if (this.track === T) this.track = null; }; T.s = s; T.g = g; }).catch(() => { this.track = null; }); },
  playing() { return !!this.track; },
  songT() { const T = this.track, c = Sound.ctx; return T && c ? c.currentTime - T.t0 : null; },
  // ── the montage, birth to marriage, the length of the song (2026-10-13, the user: "The whole cutscene from birth to marriage needs to
  // be the length of the song juvenile affection, screw it being playable ... The tutorial will begin inside the club fight"; earlier:
  // "When juvenile affection reaches it's peak, it's supposed to be their wedding"). The song lifts at 0:47.1 (measured: the short-term
  // loudness climbs from -20 to -15 LUFS there and holds to 1:26), so the wedding begins on it; before it, each memory gets a few seconds,
  // joined at its key moment like a film montage: fast-forwarded under black to there, then played by an autopilot holding the keys a
  // player would, and cut on the song's clock (song time; the song starts a second into the birth) ──
  SLOTS: { birth: [-1, 10], steps: [10, 17], vending: [17, 24], robot: [24, 31], walk: [31, 39], proposal: [39, 47.1], wedding: [47.1, 93.1] },
  // the child's age at each memory (the stamps' dates; the present, at the chapel doors, is 20): the pencil's hand matures on it (js/pencil.js)
  AGES: { birth: 0, steps: 1.05, vending: 6.5, robot: 13.9, walk: 18.2, proposal: 19.3, wedding: 19.6 },
  // the montage's clock: the song's seconds (the birth begins at -1); without the song, the memory's own clock from its slot's start
  montageT(M) { const S = this.SLOTS[M.def.id]; if (!S) return null; const st = this.songT(); return st != null && this.track ? st : S[0] + (M.t - (M.f.joinT || 0)); },
  // the child's age on that clock: the memory's own at its key moment, maturing into the next memory's over the slot's back half, so the
  // cut itself changes nothing (one drawing growing up, not a look per shot)
  ageAt(M) { const S = this.SLOTS[M.def.id], t = this.montageT(M); if (!S || t == null) return null; const ids = Object.keys(this.SLOTS), i = ids.indexOf(M.def.id), a0 = this.AGES[M.def.id], a1 = i + 1 < ids.length ? this.AGES[ids[i + 1]] : 20;
    const u = clamp01((t - S[0]) / (S[1] - S[0])), k = clamp01((u - 0.55) / 0.45); return a0 + (a1 - a0) * k * k * (3 - 2 * k); },
  AUTO: {
    birth: { from: (M) => M.t >= 6.4, drive: (M) => { const f = M.f; if (f.pov && f.cal <= 0 && f.povT > 1.6) f.gaze = 1.3; } },
    steps: { from: (M) => M.t >= 6.5, drive: (M, k) => { const he = Prologue.hero === 'clyde', f = M.f; if (he) { k.hold('KeyW', f.fallT < 0); k.hold('KeyD', f.fallT < 0); } else k.hold('KeyD', M.t < 3); } },
    vending: { from: (M) => M.f.phase === 'run' || M.t > 30, drive: (M, k) => { const f = M.f, me = M.me; if (!me) return;
      if (f.phase !== 'run' && !f.slow) { const sp = Prologue.hero === 'clyde' ? f.portAt : f.sideAt, d = Math.hypot(me.x - sp.x, me.z - sp.z);
        if (d > 0.4) { const fw = new V3().subVectors(Cam.look, Cam.pos); fw.y = 0; fw.normalize(); const r = new V3(-fw.z, 0, fw.x), dx = sp.x - me.x, dz = sp.z - me.z; Input.touchStick = [(dx * r.x + dz * r.z) / d, (dx * fw.x + dz * fw.z) / d]; k.hold('KeyF', false); }
        else { Input.touchStick = [0, 0]; k.hold('KeyF', true); } k.hold('KeyW', false); }
      else { Input.touchStick = [0, 0]; k.hold('KeyF', false); k.hold('KeyW', !f.slow); } } },
    robot: { from: (M) => M.t >= 1.2, drive: (M) => { for (const e of Enemies.list) if (e.alive && e.state === 'attack' && !M.f.apParried) { M.f.apParried = true; Input.press('parry'); }
      if (M.t > 4.5 && !M.f.apKill && !Net.guest_) { const e = Enemies.list.find((q) => q.type === 'brute'); if (e) { M.f.apKill = true; e.takeHit({ dmg: 9999, dir: [0, 1], power: 1, kind: 'cut' }); } } } },
    walk: { from: (M) => M.t >= 14, drive: (M, k) => { const f = M.f; k.hold('KeyW', f.phase === 'walk'); if (Prologue.hero === 'vee' && f.phase !== 'walk' && !f.apF) { f.apF = true; Input.press('use'); } } },
    proposal: { from: (M) => !M.f.clyde || Math.hypot(M.f.clyde.x - M.f.vee.x, M.f.clyde.z - M.f.vee.z) < 3.2, drive: (M, k) => { const f = M.f; if (!f.clyde) return; const d = Math.hypot(f.clyde.x - f.vee.x, f.clyde.z - f.vee.z);
      k.hold('KeyW', d >= 1.5 && !f.apNear); if (d < 1.5 && !f.apNear) { f.apNear = true; f.apT = M.t; } const he = Prologue.hero === 'clyde';
      if (f.apNear && !he && M.t - f.apT > 1 && !f.apF1) { f.apF1 = true; Input.press('use'); } if (f.apNear && he && M.t - f.apT > 3 && !f.apF2) { f.apF2 = true; Input.press('use'); } } },
    wedding: { from: (M) => M.t >= 2.5, drive: (M, k) => { const f = M.f; k.hold('KeyW', f.phase === 'aisle' || f.phase === 'out'); if (f.line === 2 && !f.apF) { f.apF = true; Input.press('use'); } } },
  },
  join(M, Pro) { const A = this.AUTO[M.def.id]; if (!A) return; M.f.auto = new Set(); let n = 0; while (n++ < 60 * 40 && !A.from(M)) { this.drive(M); Pro.sim(M, 1 / 60); } M.f.joinT = M.t; },
  drive(M) { const A = this.AUTO[M.def.id]; if (!A || !M.f.auto) return; const keys = M.f.auto;
    A.drive(M, { hold: (code, on) => { if (on && !keys.has(code)) { keys.add(code); Input.keys.add(code); for (const a of Input.actionsFor(code)) Input.press(a); } else if (!on && keys.has(code)) { keys.delete(code); Input.keys.delete(code); } } }); },
  release(M) { if (!M || !M.f.auto) return; for (const c of M.f.auto) Input.keys.delete(c); M.f.auto.clear(); Input.touchStick = [0, 0]; },
  // the cut: when the song's clock passes the memory's slot (or, if the song failed, its own clock past the slot's length)
  due(M) { const S = this.SLOTS[M.def.id]; if (!S) return false; const st = this.songT(); return st != null && this.track ? st >= S[1] : M.t - (M.f.joinT || 0) >= S[1] - S[0]; },
};
// nothing of the game drawn while the dive is held for its programs: the title's picture (its own canvas) or the dive's black is over it, and a
// held frame drawn linked whatever wasn't ready at once (the post's 10 on a press before the launch's burn ended, 925 ms, 2026-11-07)
{ const r0 = R.render; R.render = function () { const M = typeof Prologue !== 'undefined' && Prologue.M; if (M && M.f.dv && (!M.f.dv.ready || M.f.dv.covered)) return; return r0.apply(this, arguments); }; }
