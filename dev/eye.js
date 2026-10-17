// Dev-only: the live eye (CS-238, 2026-10-15; the user: "I feel like a breakthrough in your eyes is all we need. You need to be able to understand
// motion and posing from every angle at every frame. With actual real models and fx. Those sheets of screenshots isn't enough"). Loaded into a
// game page that stays open (dev/tools/eye.mjs), on top of the harness (dev/drive.js). An agent sees still pictures and reads numbers, never
// motion, so this turns motion into pictures that carry it, drawn by the game itself (the real bodies, the cloth and hair, the effects):
//   a take       a scripted moment (inputs, from a reset that repeats exactly), recorded frame by frame: every joint, the pose, the state,
//                the hits. Any frame of it can be visited again: the take is replayed to it (the same frames, effects and cloth included)
//   a shot       one frame, from any camera: the player's, a side, the front, above, the plane the move swings in, or any orbit; on the
//                night as it is, a grey sheet, or the silhouette (black on white: what reads)
//   a chrono     many frames in one picture, Marey's chronophotography: silhouettes tinted by time (early pale, late dark) or the night's
//                light added up like a long exposure, with the paths of the tip, the hands, the feet and the hips at every 1/60 s (their
//                spacing is the speed) and the hits ringed: the arcs, the timing and the contacts in one look
//   the timeline every frame of a take as one chart, for the impact: the blade's speed in the world and across the player's screen,
//                the body's, the hits and the freezes, every sound and effect as it fires, the camera's shake and kick, the victim's state
//   the victim   the nearest enemy's body recorded too: the chrono traces it, the timeline reads its reaction
//   the weight   the centre of mass every frame (Dempster's fractions): its path on the chrono, its place over the feet in the words
//   the keys     the frames worth looking at, found by the motion: the start, the body's stillest moments (extremes and holds), the
//                blade's fastest frame, every hit, the end
// Everything returns plain data; pictures go to dev/shots/eye_*.png through the harness server's POST /shot.
'use strict';
(() => {
  const V3 = THREE.Vector3, JN = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
  const STOP = { stop: true }, nameOf = (c) => { if (!c) return null; for (const k in A) if (A[k] === c) return k; return '?'; };
  const SKIP = new Set(['init', 'reset', 'update', 'sync', 'realTick', 'weldStep', 'drawArcs', 'p', 'quad', 'beamQuad', 'add', 'clear', '_measure', 'get', 'set', 'say']);
  const log = (kind, name) => { const t = window.Eye && Eye.cur; if (t && !t.done) (Eye.ev || (Eye.ev = [])).push(kind + ':' + name); };
  const wrap = (obj, kind, keys) => { if (!obj || obj.__eyeWrapped) return; obj.__eyeWrapped = true; for (const k of keys || Object.keys(obj)) { const f = obj[k]; if (typeof f !== 'function' || SKIP.has(k)) continue; obj[k] = function (...a) { log(kind, k); return f.apply(this, a); }; } };
  wrap(FX, 'fx'); wrap(Sound, 'sound'); wrap(Cam, 'cam', ['addTrauma', 'kickDir', 'snapKick', 'tilt', 'punchIn']); wrap(Time, 'time', ['freeze', 'slowmo']);
  if (Sound.say && !Sound.say.__eye) { const sy = Sound.say; Sound.say = function (n, ...a) { log('sound', n); return sy.call(this, n, ...a); }; Sound.say.__eye = true; } // (the named sounds: the name is the event)
  const DEMP = [[0.5, 'hip', 'neck'], [0.08, 'head'], [0.028, 'shR', 'elR'], [0.028, 'shL', 'elL'], [0.022, 'elR', 'haR'], [0.022, 'elL', 'haL'], [0.1, 'hpR', 'knR'], [0.1, 'hpL', 'knL'], [0.06, 'knR', 'ftR'], [0.06, 'knL', 'ftL']];
  const comOf = (J) => { const c = [0, 0, 0]; for (const [w, a, b] of DEMP) for (let i = 0; i < 3; i++) c[i] += w * (b ? (J[a][i] + J[b][i]) / 2 : J[a][i]); return c; };
  const E = window.Eye = {
    takes: {}, cur: null, frame: 0, stopAt: -1, onFrame: null,
    // ── a take ──
    // opts: { hero: 'vee' | 'clyde', v: { variantId: key }, seed, place: [x, z] }; script: (E, P) => { ... } using E.run/hold/tap/mouse/foe
    reset(o) {
      for (const k in (o.v || {})) Variant.set(k, o.v[k]);
      if (window.__reseed) __reseed(o.seed ?? 3);
      Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
      const P = Player; P.setHero(o.hero || 'vee', true); const at = o.place || [-95, 7];
      this.puppet(o);
      place(at[0], at[1], 0); P.hp = P.maxHp; Combat.debt = 0;
      Object.assign(P, { time: 0, lastParryAt: -9, prevParryAt: -9, caught: false, backstep: false, runPhase: 0, idleT: 0, lastDashAt: -9, wheelUsed: false, airCuts: 0, pendingCuts: [], walkToggle: false });
      for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC', 'KeyE', 'KeyQ', 'KeyR', 'KeyF', 'Mouse0', 'Mouse1', 'Mouse2']) { hold(k, false); if (/^Mouse/.test(k)) Input.mouse.b[+k.slice(5)] = false; }
      Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0 }); Time.real = 0; Time.hitstop = 0;
      if (window.__reseed) __reseed(o.seed2 ?? 7);
      __run(0.2);
      this.frame = 0;
    },
    // a puppet (2026-10-16): a pose a frame from a file played on the real body over whatever the game posed (dev/tools/retarget-2b.mjs:
    // 2B's run and sprint solved through our rig, study only), so a reference moves with the hero's own cloth, hair, speed and camera.
    // opts.pup = the file, opts.pupRate = its speed (1: as recorded, 60 Hz). The hero's blade aim is kept (the reference has no sword), unless
    // opts.pupAll: a pose of our own (dev/cards/vee-loco-poses.json), its blade, grip and toes played too
    puppet(o) {
      this.pup = null; this.pupT = 0; this.pupRate = o.pupRate || 1; this.pupAll = !!o.pupAll;
      if (o.pup) { const x = new XMLHttpRequest(); x.open('GET', '/' + o.pup + '?h=' + Date.now(), false); x.send(); this.pup = JSON.parse(x.responseText); }
      const H = Player.def; if (!H || H.__eyePup) return; H.__eyePup = true;
      const f = H.pose, CH = ['hx', 'hy', 'hz', 'yaw', 'lean', 'roll', 'cYaw', 'cLean', 'hdP', 'hdY', 'rR', 'aR', 'yR', 'rL', 'aL', 'yL', 'lY', 'lP', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'eR', 'eL', 'kR', 'kL', 'pR', 'sR', 'sL'];
      H.pose = function (P, pose, dt) {
        if (f) f.call(this, P, pose, dt);
        const W = window.Eye, u = W && W.pup; if (!u || P !== Player) return; // (window.Eye, not this load's: a reload must not leave a stale puppet playing)
        W.pupT += dt * W.pupRate; const fr = u.frames[Math.floor(W.pupT * u.hz) % u.frames.length];
        for (const c of CH) pose[c] = fr[c];
        if (W.pupAll) for (const c of ['bY', 'bP', 'bR', 'grip', 'tR', 'tL', 'fRa', 'fLa', 'bK']) if (fr[c] !== undefined) pose[c] = fr[c]; // (a pose of our own, 2026-10-17: its blade and grip too)
      };
    },
    // the inputs a script uses (each run advances the take one 1/60 s frame at a time, recording it)
    run(sec) { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { __run(1 / 60); this.frame++; this.record(); if (this.onFrame) this.onFrame(this.frame); if (this.frame >= this.stopAt && this.stopAt >= 0) throw STOP; } },
    hold(code, on = true) { hold(code, on); }, tap(code) { hold(code, true); this.run(1 / 60); hold(code, false); },
    mouse(i, on = true) { hold('Mouse' + i, on); Input.mouse.b[i] = on; }, click(i = 0) { this.mouse(i, true); this.run(1 / 60); this.mouse(i, false); },
    foe(type, dx, dz, o = {}) { const P = Player, e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = o.hp || 400; if (!o.attack) e.cooldown = 99; if (o.guard === false) e.guards = () => false; return e; },
    record() {
      const t = this.cur; if (!t || t.done) return;
      // (what's drawn: embodied combat poses a separate body over the gameplay one, js/embodied.js; the eye records the drawn one)
      const P = Player, emb = typeof Embodied !== 'undefined', J = emb ? Embodied.joints(P) : P.J, p = emb ? Embodied.pose(P) : P.anim.pose, j = {}; // (a top-level const is no property of window)
      for (const k of JN) j[k] = [J[k].x, J[k].y, J[k].z];
      const hit = Time.hitstop > 0 && !(t.frames.length && t.frames[t.frames.length - 1].stop > 0);
      // what the player sees: the blade and the body through the game's own camera this frame (screen heights: 1 = the screen's height)
      const gl = document.getElementById('gl'), sc = (v) => { const q = v.clone().project(R.camera); return [(q.x + 1) / 2 * gl.width / gl.height, (1 - q.y) / 2, q.z]; };
      const screen = { tip: sc(J.tip), hip: sc(J.hip), head: sc(J.head), ft: sc(J.ftR.y < J.ftL.y ? J.ftR : J.ftL) };
      // the victim: the nearest enemy alive, its body if it has one
      let foe = null, bd = 64; for (const e of Enemies.list) { if (!e.alive) continue; const d = (e.x - P.x) ** 2 + (e.z - P.z) ** 2; if (d < bd) { bd = d; foe = e; } }
      const fj = foe && foe.J ? Object.fromEntries(['hip', 'neck', 'head', 'haR', 'haL', 'ftR', 'ftL'].map((k) => [k, [foe.J[k].x, foe.J[k].y, foe.J[k].z]])) : null;
      t.frames.push({ f: this.frame, x: P.x, y: P.y, z: P.z, yaw: P.yaw, vx: P.vx, vz: P.vz, vy: P.vy, state: P.state, clip: nameOf(P.anim.clip), clipT: P.anim.clipT || 0, stop: Time.hitstop, slow: Time.scale, hit, j, com: comOf(j), screen,
        cam: { trauma: Cam.trauma, punch: Cam.punch || 0, kick: Cam.kick ? Cam.kick.length() : 0, roll: Cam.roll || 0, fov: R.camera.fov },
        foe: foe ? { type: foe.type || foe.cfg?.name || '?', state: foe.state, hp: foe.hp, x: foe.x, y: foe.y, z: foe.z, j: fj } : null,
        ev: [...new Set(this.ev || [])], pose: Object.fromEntries(CHANNELS.map((c) => [c, p[c]])), foes: Enemies.list.filter((e) => e.alive).map((e) => [e.x, e.y, e.z]) });
      this.ev = [];
    },
    // record a take (script: a function or its source); returns its summary
    take(name, opts, script) {
      const fn = typeof script === 'function' ? script : new Function('E', 'P', script);
      const t = this.takes[name] = { name, opts, fn, frames: [], done: false };
      this.cur = t; this.stopAt = -1; this.onFrame = null; this.reset(opts); this.record();
      try { fn(this, Player); } catch (e) { if (e !== STOP) throw e; }
      t.done = true; t.n = t.frames.length;
      return this.summary(name);
    },
    // replay a take, calling cb(frame) at each frame in `at` (sorted), stopping after the last: the frames come back exactly as recorded
    visit(name, at, cb) {
      const t = this.takes[name], want = new Set(at), last = Math.max(...at);
      this.cur = t; this.reset(t.opts); this.stopAt = last;
      if (want.has(0)) cb(0);
      this.onFrame = (f) => { if (want.has(f)) cb(f); };
      try { t.fn(this, Player); } catch (e) { if (e !== STOP) throw e; }
      this.onFrame = null; this.stopAt = -1;
    },
    summary(name) {
      const t = this.takes[name], F = t.frames, states = [], clips = [];
      for (const fr of F) { if (!states.length || states[states.length - 1][1] !== fr.state) states.push([fr.f, fr.state]); if (fr.clip && (!clips.length || clips[clips.length - 1][1] !== fr.clip)) clips.push([fr.f, fr.clip]); }
      return { name, frames: F.length, seconds: +(F.length / 60).toFixed(2), states, clips, hits: F.filter((f) => f.hit).map((f) => f.f), keys: this.keys(name) };
    },
    // ── the frames worth looking at ──
    keys(name, from = 0, to = Infinity) {
      const F = this.takes[name].frames.filter((f) => f.f >= from && f.f <= to), out = new Map(), add = (f, why) => { if (f == null) return; out.set(f, (out.get(f) ? out.get(f) + ', ' : '') + why); };
      if (!F.length) return [];
      add(F[0].f, 'start'); add(F[F.length - 1].f, 'end');
      // the body's speed relative to its hips (the pose changing, not the travel): its slowest moments are the extremes and holds
      const sp = F.map((fr, i) => { if (!i) return 0; const a = F[i - 1]; let s = 0; for (const k of JN) { if (k === 'hip') continue; const d = [0, 1, 2].map((c) => (fr.j[k][c] - fr.j.hip[c]) - (a.j[k][c] - a.j.hip[c])); s += Math.hypot(...d); } return s * 60 / (JN.length - 1); });
      const tip = F.map((fr, i) => i ? Math.hypot(...[0, 1, 2].map((c) => fr.j.tip[c] - F[i - 1].j.tip[c])) * 60 : 0);
      for (let i = 2; i < F.length - 2; i++) if (sp[i] < sp[i - 1] && sp[i] <= sp[i + 1] && sp[i] < Math.max(...sp) * 0.5 && (sp[i - 2] - sp[i] > 0.15 || sp[i + 2] - sp[i] > 0.15)) add(F[i].f, 'extreme');
      let bi = 0; for (let i = 1; i < F.length; i++) if (tip[i] > tip[bi]) bi = i; if (tip[bi] > 3) add(F[bi].f, `fastest blade ${tip[bi].toFixed(0)} m/s`);
      for (const fr of F) if (fr.hit) add(fr.f, 'hit');
      for (let i = 1; i < F.length; i++) if (F[i].state !== F[i - 1].state) add(F[i].f, F[i].state);
      return [...out.entries()].sort((a, b) => a[0] - b[0]).map(([f, why]) => ({ f, why }));
    },
    // ── cameras ──
    // a camera for a span of a take: fixed (it frames every joint of every frame in the span) or follow (it rides with the hips)
    // cam: 'play' | 'side' | 'left' | 'front' | 'back' | 'top' | '3q' | 'plane' (faces the plane the move swings in) | { yaw, pitch } (degrees
    // round the hero: 0 behind as the player's camera, 90 her right, 180 the front)
    camFor(name, frames, cam, follow = false) {
      const t = this.takes[name], F = frames.map((f) => t.frames[Math.min(f, t.frames.length - 1)]), y0 = t.frames[0].yaw;
      const pts = []; for (const fr of F) for (const k of JN) pts.push(new V3(...fr.j[k]));
      const c = pts.reduce((a, b) => a.add(b), new V3()).divideScalar(pts.length);
      let dir; // where the camera sits, from the centre
      const fw = new V3(Math.sin(y0), 0, Math.cos(y0)), rt = new V3(-Math.cos(y0), 0, Math.sin(y0)); // (rig.js frame(): forward, her right)
      const orbit = (yaw, pitch) => { const a = yaw * Math.PI / 180, b = pitch * Math.PI / 180; return fw.clone().multiplyScalar(-Math.cos(a)).addScaledVector(rt, Math.sin(a)).multiplyScalar(Math.cos(b)).add(new V3(0, Math.sin(b), 0)).normalize(); };
      if (typeof cam === 'object') dir = orbit(cam.yaw || 0, cam.pitch || 0);
      else if (cam === 'side') dir = orbit(90, 4); else if (cam === 'left') dir = orbit(270, 4); else if (cam === 'front') dir = orbit(180, 4);
      else if (cam === 'back') dir = orbit(0, 8); else if (cam === 'top') dir = orbit(0, 82); else if (cam === '3q') dir = orbit(135, 12);
      else if (cam === 'plane') { // the normal of the plane the limbs and the blade sweep: the least spread of their positions about the hips
        const q = []; for (const fr of F) for (const k of ['tip', 'haR', 'haL', 'ftR', 'ftL', 'head']) q.push(new V3(...fr.j[k]).sub(new V3(...fr.j.hip)));
        const m = q.reduce((a, b) => a.add(b), new V3()).divideScalar(q.length), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (const v of q) { const d = [v.x - m.x, v.y - m.y, v.z - m.z]; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) C[i][k] += d[i] * d[k]; }
        let n = new V3(1, 0, 0); // the smallest eigenvector: power iteration on (trace·I − C)
        const tr = C[0][0] + C[1][1] + C[2][2]; for (let it = 0; it < 60; it++) { const x = [n.x, n.y, n.z], y = [0, 1, 2].map((i) => tr * x[i] - (C[i][0] * x[0] + C[i][1] * x[1] + C[i][2] * x[2])); n.set(...y).normalize(); }
        if (n.dot(rt) < 0 && Math.abs(n.y) < 0.9) n.negate(); // (from her right where it could be either)
        if (Math.abs(n.y) > 0.85) n = orbit(90, 30); // (a move flat on the ground: from above at a slant rather than straight down)
        dir = n;
      } else dir = null; // 'play'
      if (!dir) return { play: true };
      const fov = 30, r = Math.max(0.9, ...pts.map((p) => p.distanceTo(c))), dist = r / Math.sin(fov * Math.PI / 360) * 1.05;
      return { pos: c.clone().addScaledVector(dir, dist), look: c, fov, dir, follow, c0: c, hip0: new V3(...F[0].j.hip), dist };
    },
    // the camera as the game left it this frame, put back before the player's view is drawn and after the others (fov included)
    keep() { const c = R.camera; return { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; },
    restore(k) { const c = R.camera; c.position.copy(k.p); c.quaternion.copy(k.q); if (c.fov !== k.fov) { c.fov = k.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); },
    aim(cm, fr) {
      const cam = R.camera;
      if (cm.play) return;
      const off = cm.follow ? new V3(...fr.j.hip).sub(cm.hip0) : new V3();
      cam.position.copy(cm.pos).add(off); cam.lookAt(cm.look.clone().add(off)); if (cam.fov !== cm.fov) { cam.fov = cm.fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    },
    // ── backdrops ──
    back(b) {
      // (as the model viewer does, js/viewer.js: R.render shows R.world and sets the bloom every frame, so both are swapped for stand-ins)
      const s = this._sv || (this._sv = {});
      if (s.world) { R.world = s.world; R.world.visible = true; R.bg.copy(s.bg); World.fogDensity = s.fog; R.scene.overrideMaterial = null; if (s.bloom) { R.bloom = s.bloom; R.bloom.enabled = true; } for (const m of s.shadows || []) m.visible = true; this._sv = {}; }
      if (!b || b === 'night') return;
      const t = this._sv; t.world = R.world; t.world.visible = false;
      // the bodies' ground discs (rig.js Figure.shadow): drawn black over everything they're a puddle under the feet that reads as body; off
      // in game since 2026-10-16 unless the setting is on, and never in a sheet
      const figs = [...Object.values(Player.figs || {}), ...Enemies.list.map((e) => e.fig)].filter((f) => f && f.shadow && f.shadow.visible);
      t.shadows = figs.map((f) => f.shadow); for (const m of t.shadows) m.visible = false; R.world = new THREE.Object3D(); t.bg = R.bg.clone(); t.fog = World.fogDensity; World.fogDensity = 0;
      if (b === 'grey') R.bg.set('#3c3d44');
      else { R.bg.set('#ffffff'); R.scene.overrideMaterial = this.black || (this.black = new THREE.MeshBasicMaterial({ color: 0x000000 })); t.bloom = R.bloom; t.bloom.enabled = false; R.bloom = { enabled: true }; }
    },
    // the frame drawn now, from the camera set: a copy of the GL canvas (it's cleared once shown, so it's copied before anything awaits)
    // fx false: the effects and the blade's smear left out (R.render shows the effects' group every frame, so it's scaled to nothing instead)
    // (and the screen's own effects: the speed lines, the blur, the flash, the impact frame, the darkness, read by the post shader each draw)
    POST: ['blur', 'chroma', 'flash', 'flood', 'gForce', 'line', 'shaft', 'shaftA', 'shock', 'speedLines', 'split', 'whipA', 'redFlash'],
    grab(fx = true) {
      const off = fx ? [] : [R.fxGroup, Player.smear && Player.smear.mesh].filter(Boolean), kept = {};
      if (!fx) { for (const k of this.POST) if (typeof FX[k] === 'number') { kept[k] = FX[k]; FX[k] = 0; } kept.impact = FX.impact; FX.impact = null; kept.lit = FX.lit; FX.lit = 1; }
      for (const o of off) o.scale.setScalar(1e-6); Game.draw(0); for (const o of off) o.scale.setScalar(1);
      for (const k in kept) FX[k] = kept[k]; const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; },
    px(v) { const gl = document.getElementById('gl'), p = v.clone().project(R.camera); return [(p.x + 1) / 2 * gl.width, (1 - p.y) / 2 * gl.height, p.z]; },
    save(c, name) { return fetch('/shot?name=' + encodeURIComponent('eye_' + name), { method: 'POST', body: c.toDataURL('image/png') }).then(() => `dev/shots/eye_${name}.png`); }, // (the server keeps only a file's base name)
    crop(c, box, size) { const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, k = size / Math.max(w, h), o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k); o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height); return o; },
    // the joints' box on screen for these frames, padded
    box(name, frames, pad = 0.12) { const t = this.takes[name], gl = document.getElementById('gl'); let a = [1e9, 1e9, -1e9, -1e9]; const take = (v) => { const [x, y, z] = this.px(new V3(...v)); if (z > 1) return; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }; for (const f of frames) { const fr = t.frames[f]; for (const k of JN) take(fr.j[k]); if (fr.foe && fr.foe.j && this.withFoe) for (const k in fr.foe.j) take(fr.foe.j[k]); } const w = a[2] - a[0], h = a[3] - a[1], p = Math.max(w, h) * pad + 30; return [Math.max(0, a[0] - p), Math.max(0, a[1] - p * 1.6), Math.min(gl.width, a[2] + p), Math.min(gl.height, a[3] + p)]; },
    label(g, lines, x = 10, y = 22, dark = false) { g.font = '600 15px monospace'; for (const [i, l] of lines.entries()) { g.fillStyle = dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)'; const w = g.measureText(l).width; g.fillRect(x - 4, y - 15 + i * 19, w + 8, 19); g.fillStyle = dark ? '#111' : '#fff'; g.fillText(l, x, y + i * 19); } },
    // ── one frame, several cameras: { frames: [f...], cams: [...], back, size } → one picture per frame (the cameras side by side)
    async shots(name, { frames, cams = ['play', 'side', 'front'], back = 'night', size = 520, label = true, fx = back !== 'silhouette', out = name + '_shots' } = {}) {
      const t = this.takes[name], rows = [], keys = new Map(this.keys(name).map((k) => [k.f, k.why]));
      const cms = cams.map((c) => typeof c === 'string' && c === 'play' ? { play: true } : this.camFor(name, [frames[0]], c, true));
      this.visit(name, frames, (f) => {
        const fr = t.frames[f], row = [], k0 = this.keep();
        cms.forEach((cm, i) => {
          this.restore(k0); if (cm.play) this.back('night'); else this.back(back);
          if (!cm.play) { const c2 = this.camFor(name, [f], cams[i]); this.aim(c2, fr); }
          const img = this.grab(cm.play ? true : fx); const bx = cm.play ? (() => { const [x, y] = this.px(new V3(...fr.j.hip)), s = 520; return [x - s / 2, y - s * 0.62, x + s / 2, y + s * 0.38]; })() : this.box(name, [f]);
          row.push(this.crop(img, bx, size));
        });
        this.back('night'); this.restore(k0); rows.push({ f, row });
      });
      const W = Math.max(...rows.map((r) => r.row.reduce((s, c) => s + c.width + 6, 0))), Hh = rows.reduce((s, r) => s + Math.max(...r.row.map((c) => c.height)) + 6, 0);
      const S = document.createElement('canvas'); S.width = W; S.height = Hh; const g = S.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, Hh);
      let y = 0; const paths = [];
      for (const r of rows) { let x = 0; r.row.forEach((c, i) => { g.drawImage(c, x, y); if (label) this.label(g, [`f${r.f} · ${(r.f / 60).toFixed(3)} s · ${typeof cams[i] === 'object' ? `orbit ${cams[i].yaw}°/${cams[i].pitch || 0}°` : cams[i]}`, ...(keys.has(r.f) && i === 0 ? [keys.get(r.f)] : []), ...(i === 0 ? [`${t.frames[r.f].state}${t.frames[r.f].clip ? ' · ' + t.frames[r.f].clip + ' ' + t.frames[r.f].clipT.toFixed(3) : ''}`] : [])], x + 10, y + 22, back === 'silhouette' && i > 0); x += c.width + 6; }); y += Math.max(...r.row.map((c) => c.height)) + 6; }
      paths.push(await this.save(S, out));
      return { picture: paths[0], frames, cams };
    },
    // ── many frames in one picture ──
    // { from, to, every, cam, back: 'silhouette' | 'night', follow, trace: [...joints], size }
    async chrono(name, { from = 0, to = Infinity, every = 3, cam = 'plane', back = 'silhouette', follow = false, trace = ['tip', 'haR', 'haL', 'ftR', 'ftL', 'com', 'foe'], size = 1100, fx = back !== 'silhouette', foe = true, out } = {}) {
      const t = this.takes[name], last = Math.min(to, t.frames.length - 1), frames = []; for (let f = from; f <= last; f += every) frames.push(f); if (frames[frames.length - 1] !== last) frames.push(last);
      const all = []; for (let f = from; f <= last; f++) all.push(f);
      const cm = this.camFor(name, follow ? [frames[0]] : all, cam, follow);
      // the frame's box: every joint of every frame through this camera
      this.aim(cm, t.frames[frames[0]]); this.withFoe = foe && !follow; const box = follow ? this.box(name, [frames[0]], 0.5) : this.box(name, all); this.withFoe = false;
      const gl = document.getElementById('gl'), acc = document.createElement('canvas'); acc.width = gl.width; acc.height = gl.height; const ag = acc.getContext('2d');
      const sil = back === 'silhouette'; ag.fillStyle = sil ? '#fff' : '#000'; ag.fillRect(0, 0, acc.width, acc.height);
      const A0 = sil ? ag.getImageData(0, 0, acc.width, acc.height) : null, n = frames.length;
      const tint = (u) => { const a = [140, 190, 255], b = [10, 10, 30]; return a.map((v, i) => Math.round(v + (b[i] - v) * u)); }; // early pale blue, late near-black
      let finalImg = null;
      this.back(back);
      this.visit(name, frames, (f) => {
        const fr = t.frames[f], k0 = this.keep(); this.aim(cm, fr); const img = this.grab(fx), u = n > 1 ? frames.indexOf(f) / (n - 1) : 1; this.restore(k0);
        if (f === last) finalImg = img;
        if (sil) { const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, o = A0.data, [r, g2, b] = tint(u), al = 0.38 + 0.4 * u;
          for (let i = 0; i < d.length; i += 4) { const lum = (d[i] + d[i + 1] + d[i + 2]) / 3; if (lum < 128) { o[i] = o[i] * (1 - al) + r * al; o[i + 1] = o[i + 1] * (1 - al) + g2 * al; o[i + 2] = o[i + 2] * (1 - al) + b * al; } } }
        else { ag.globalCompositeOperation = 'lighten'; ag.drawImage(img, 0, 0); ag.globalCompositeOperation = 'source-over'; }
      });
      this.back('night');
      if (sil) { ag.putImageData(A0, 0, 0); // the last frame solid, so the end pose reads
        const d = finalImg.getContext('2d').getImageData(0, 0, finalImg.width, finalImg.height).data, o = ag.getImageData(0, 0, acc.width, acc.height); for (let i = 0; i < d.length; i += 4) if ((d[i] + d[i + 1] + d[i + 2]) / 3 < 128) { o.data[i] = o.data[i + 1] = o.data[i + 2] = 0; } ag.putImageData(o, 0, 0); }
      else { ag.globalAlpha = 0.85; ag.drawImage(finalImg, 0, 0); ag.globalAlpha = 1; }
      // the paths: every frame of the span, a dot per 1/60 s (the spacing is the speed), the hits ringed, the drawn frames numbered at the head
      const COL = { tip: '#ffb000', haR: '#ff3b3b', haL: '#2f8bff', ftR: '#ff8a8a', ftL: '#8ac2ff', hip: sil ? '#2a2' : '#5f5', head: '#c0f', com: '#a020f0', foe: '#8b0000' };
      const at = (fr, k) => k === 'com' ? fr.com : k === 'foe' ? (fr.foe && fr.foe.j ? fr.foe.j.hip : null) : fr.j[k];
      this.aim(cm, t.frames[last]);
      for (const k of trace) { ag.strokeStyle = COL[k] || '#f0f'; ag.fillStyle = COL[k] || '#f0f'; ag.lineWidth = 1.6; ag.beginPath();
        let on = false; all.forEach((f) => { const fr = t.frames[f], v = at(fr, k); if (!v) { on = false; return; } if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(...v)); on ? ag.lineTo(x, y) : ag.moveTo(x, y); on = true; }); ag.stroke();
        for (const f of all) { const fr = t.frames[f], v = at(fr, k); if (!v) continue; if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(...v)); ag.beginPath(); ag.arc(x, y, frames.includes(f) ? 3.4 : 2, 0, Math.PI * 2); ag.fill(); if (fr.hit) { ag.lineWidth = 2.5; ag.beginPath(); ag.arc(x, y, 11, 0, Math.PI * 2); ag.stroke(); ag.lineWidth = 1.6; } } }
      ag.font = '600 12px monospace'; ag.fillStyle = sil ? '#333' : '#ddd';
      for (const f of frames) { const fr = t.frames[f]; if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(fr.j.head[0], fr.j.head[1] + 0.22, fr.j.head[2])); ag.fillText(String(f), x - 6, y); }
      const pic = this.crop(acc, box, size), g = pic.getContext('2d');
      this.label(g, [`${name} · f${from}-${last} (${((last - from) / 60).toFixed(2)} s) · every ${every} drawn · ${typeof cam === 'object' ? `orbit ${cam.yaw}°/${cam.pitch || 0}°` : cam}${follow ? ', following' : ''}`, `paths at 1/60 s: tip amber · R hand red · L hand blue · R foot pink · L foot pale blue · hips green · centre of mass purple · the victim's hips dark red · hits ringed`], 10, 22, sil);
      return { picture: await this.save(pic, out || `${name}_chrono_${typeof cam === 'object' ? 'orbit' + cam.yaw : cam}${follow ? '_follow' : ''}_${back}`), frames };
    },
    // ── the impact timeline: every frame of a span as one chart (x: frames; the rows below, top to bottom) ──
    async timeline(name, { from = 0, to = Infinity, out } = {}) {
      const t = this.takes[name], F = t.frames.filter((f) => f.f >= from && f.f <= to), n = F.length, px = Math.max(8, Math.min(22, Math.floor(1500 / n))), L = 150, W = L + n * px + 20;
      const rows = [['blade m/s (world)', 70], ['blade on screen (screen heights a frame)', 60], ['body: pose speed · centre of mass height', 60], ['state · clip', 34], ['hits · freeze · slow', 30], ['sounds', 0], ['effects', 0], ['camera: shake · kick · punch', 50], ['victim', 34]];
      const lane = (evs) => { const lanes = []; for (const [i, names] of evs) for (const nm of names) { let k = lanes.findIndex((end) => end < i); if (k < 0) { k = lanes.length; lanes.push(-1); } lanes[k] = i + Math.ceil(nm.length * 6.5 / px); evs.lanes = evs.lanes || []; evs.lanes.push([i, nm, k]); } return lanes.length; };
      // an event that fires on most frames is a loop being driven (a hum, the wind), not a moment: listed once, kept out of the lanes
      const cnt = {}; for (const fr of F) for (const e of fr.ev) cnt[e] = (cnt[e] || 0) + 1; const loops = new Set(Object.keys(cnt).filter((e) => cnt[e] > n * 0.3));
      const pick = (fr, pre) => fr.ev.filter((e) => pre.some((q) => e.startsWith(q)) && !loops.has(e)).map((e) => e.split(':')[1]);
      const snd = F.map((fr, i) => [i, pick(fr, ['sound:'])]).filter((x) => x[1].length), fx = F.map((fr, i) => [i, pick(fr, ['fx:', 'cam:', 'time:'])]).filter((x) => x[1].length);
      rows[5][1] = 16 * Math.max(1, lane(snd)) + 8; rows[6][1] = 16 * Math.max(1, lane(fx)) + 8;
      const Hh = rows.reduce((a, r) => a + r[1] + 8, 40), c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); g.font = '600 12px monospace'; g.fillStyle = '#111'; g.fillText(`${name} · f${F[0].f}-${F[n - 1].f} · one column a frame (1/60 s)${loops.size ? ' · driven every frame (not shown): ' + [...loops].map((e) => e.split(':')[1]).join(', ') : ''}`, 8, 16);
      const X = (i) => L + i * px + px / 2; let y = 30;
      for (let i = 0; i < n; i++) if (F[i].f % 10 === 0) { g.fillStyle = '#eee'; g.fillRect(L + i * px, 22, 1, Hh); g.fillStyle = '#888'; g.font = '10px monospace'; g.fillText(String(F[i].f), L + i * px + 2, 28); }
      const plot = (vals, h, col, max) => { const m = max || Math.max(1e-6, ...vals); g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); vals.forEach((v, i) => { const yy = y + h - (v / m) * (h - 4); i ? g.lineTo(X(i), yy) : g.moveTo(X(i), yy); }); g.stroke(); return m; };
      const tipW = F.map((fr, i) => i ? Math.hypot(...[0, 1, 2].map((k) => fr.j.tip[k] - F[i - 1].j.tip[k])) * 60 : 0), tipS = F.map((fr, i) => i ? Math.hypot(fr.screen.tip[0] - F[i - 1].screen.tip[0], fr.screen.tip[1] - F[i - 1].screen.tip[1]) : 0);
      const pose = F.map((fr, i) => { if (!i) return 0; let s2 = 0; for (const k of JN) { if (k === 'hip') continue; s2 += Math.hypot(...[0, 1, 2].map((q) => (fr.j[k][q] - fr.j.hip[q]) - (F[i - 1].j[k][q] - F[i - 1].j.hip[q]))); } return s2 * 60 / 16; });
      for (const [ri, [label, h]] of rows.entries()) {
        g.fillStyle = '#f7f7f9'; g.fillRect(L, y, n * px, h); g.fillStyle = '#222'; g.font = '600 11px monospace'; label.split(' · ').forEach((l, k) => g.fillText(l, 6, y + 13 + k * 13));
        if (ri === 0) { const m = plot(tipW, h, '#e09000'); g.fillStyle = '#e09000'; g.fillText(`peak ${m.toFixed(0)}`, 6, y + h - 4); }
        if (ri === 1) { const m = plot(tipS, h, '#d03030'); g.fillStyle = '#d03030'; g.fillText(`peak ${m.toFixed(2)}`, 6, y + h - 4); }
        if (ri === 2) { plot(pose, h, '#2060c0'); plot(F.map((fr) => fr.com[1] - fr.y), h, '#a020f0'); }
        if (ri === 3) { let lastS = '', lastC = ''; F.forEach((fr, i) => { g.font = '10px monospace'; if (fr.state !== lastS) { g.fillStyle = '#333'; g.fillRect(X(i) - px / 2, y, 1, h); g.fillText(fr.state, X(i) - px / 2 + 2, y + 12); lastS = fr.state; } if ((fr.clip || '') !== lastC) { g.fillStyle = '#2060c0'; g.fillText(fr.clip || '-', X(i) - px / 2 + 2, y + 26); lastC = fr.clip || ''; } }); }
        if (ri === 4) F.forEach((fr, i) => { if (fr.stop > 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(i) - px / 2, y, px, h); } if (fr.slow < 0.99 && fr.slow > 0) { g.fillStyle = 'rgba(0,120,255,0.25)'; g.fillRect(X(i) - px / 2, y, px, h); } if (fr.hit) { g.fillStyle = '#e00'; g.fillRect(X(i) - 2, y, 4, h); } });
        if (ri === 5 || ri === 6) { const evs = ri === 5 ? snd : fx; g.font = '11px monospace'; for (const [i, nm, k] of evs.lanes || []) { g.fillStyle = ri === 5 ? '#1060d0' : '#c07000'; g.fillRect(X(i) - 1, y + k * 16 + 4, 3, 12); g.fillText(nm, X(i) + 4, y + k * 16 + 14); } }
        if (ri === 7) { plot(F.map((fr) => fr.cam.trauma), h, '#a00', 1); plot(F.map((fr) => fr.cam.kick), h, '#0a0'); plot(F.map((fr) => Math.abs(fr.cam.punch)), h, '#00a'); }
        if (ri === 8) { let lastS = ''; F.forEach((fr, i) => { if (!fr.foe) return; const st = fr.foe.state + ' ' + Math.round(fr.foe.hp); if (fr.foe.state !== lastS) { g.fillStyle = '#8b0000'; g.font = '10px monospace'; g.fillRect(X(i) - px / 2, y, 1, h); g.fillText(st, X(i) - px / 2 + 2, y + 12 + (i % 2) * 12); lastS = fr.foe.state; } }); }
        y += h + 8;
      }
      const events = F.filter((fr) => pick(fr, ['sound:', 'fx:', 'cam:', 'time:']).length || fr.hit).map((fr) => `${fr.f}${fr.hit ? ' HIT' : ''}: ${pick(fr, ['sound:', 'fx:', 'cam:', 'time:']).join(' ')}`);
      return { picture: await this.save(c, out || `${name}_timeline`), frames: [F[0].f, F[n - 1].f], events, loops: [...loops] };
    },
    // a take's frames as numbers, for the words (dev/tools/eye.mjs): the joints every frame
    // the line (CS-238, 2026-10-16; the user's drawing, docs/refs/vee/sprint-sword-back.jpg: ONE line from the back foot through the hips to
    // the head): at the push-off (the back foot on the roof, furthest behind the hips) how far each piece leans from upright (degrees,
    // forward +), the bend between the leg and the torso (0: one straight line), and the whole line's lean, foot to head
    line(name, from = 0, to = Infinity) {
      const F = this.takes[name].frames.filter((r) => r.f >= from && r.f <= to); let best = null;
      for (const r of F) {
        const j = r.j, fw = [Math.sin(r.yaw), Math.cos(r.yaw)], fwd = (v) => v[0] * fw[0] + v[2] * fw[1], ang = (x, y) => Math.atan2(x, y) * 57.3;
        const rear = fwd(j.ftR) < fwd(j.ftL) ? j.ftR : j.ftL; if (rear[1] - r.y > 0.12) continue;
        const behind = fwd(j.hip) - fwd(rear), leg = ang(behind, j.hip[1] - rear[1]), torso = ang(fwd(j.head) - fwd(j.hip), j.head[1] - j.hip[1]);
        if (!best || behind > best.behind) best = { f: r.f, behind: +behind.toFixed(2), leg: Math.round(leg), torso: Math.round(torso), bend: Math.round(torso - leg), whole: Math.round(ang(fwd(j.head) - fwd(rear), j.head[1] - rear[1])) };
      }
      return best;
    },
    data(name, from = 0, to = Infinity) { const t = this.takes[name]; return t.frames.filter((f) => f.f >= from && f.f <= to).map(({ foes, ...r }) => r); },
  };
})();
