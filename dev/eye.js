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
//   the keys     the frames worth looking at, found by the motion: the start, the body's stillest moments (extremes and holds), the
//                blade's fastest frame, every hit, the end
// Everything returns plain data; pictures go to dev/shots/eye_*.png through the harness server's POST /shot.
'use strict';
(() => {
  const V3 = THREE.Vector3, JN = ['hip', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL', 'tip', 'pom', 'hpR', 'hpL', 'knR', 'knL', 'ftR', 'ftL'];
  const STOP = { stop: true }, nameOf = (c) => { if (!c) return null; for (const k in A) if (A[k] === c) return k; return '?'; };
  const E = window.Eye = {
    takes: {}, cur: null, frame: 0, stopAt: -1, onFrame: null,
    // ── a take ──
    // opts: { hero: 'vee' | 'clyde', v: { variantId: key }, seed, place: [x, z] }; script: (E, P) => { ... } using E.run/hold/tap/mouse/foe
    reset(o) {
      for (const k in (o.v || {})) Variant.set(k, o.v[k]);
      if (window.__reseed) __reseed(o.seed ?? 3);
      Game.startPlayground(9); __run(0.3); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
      const P = Player; P.setHero(o.hero || 'vee', true); const at = o.place || [-95, 7];
      place(at[0], at[1], 0); P.hp = P.maxHp; Combat.debt = 0;
      Object.assign(P, { time: 0, lastParryAt: -9, prevParryAt: -9, caught: false, backstep: false, runPhase: 0, idleT: 0, lastDashAt: -9, wheelUsed: false, airCuts: 0, pendingCuts: [], walkToggle: false });
      for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'KeyC', 'KeyE', 'KeyQ', 'KeyR', 'KeyF', 'Mouse0', 'Mouse1', 'Mouse2']) { hold(k, false); if (/^Mouse/.test(k)) Input.mouse.b[+k.slice(5)] = false; }
      Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0 }); Time.real = 0; Time.hitstop = 0;
      if (window.__reseed) __reseed(o.seed2 ?? 7);
      __run(0.2);
      this.frame = 0;
    },
    // the inputs a script uses (each run advances the take one 1/60 s frame at a time, recording it)
    run(sec) { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { __run(1 / 60); this.frame++; this.record(); if (this.onFrame) this.onFrame(this.frame); if (this.frame >= this.stopAt && this.stopAt >= 0) throw STOP; } },
    hold(code, on = true) { hold(code, on); }, tap(code) { hold(code, true); this.run(1 / 60); hold(code, false); },
    mouse(i, on = true) { hold('Mouse' + i, on); Input.mouse.b[i] = on; }, click(i = 0) { this.mouse(i, true); this.run(1 / 60); this.mouse(i, false); },
    foe(type, dx, dz, o = {}) { const P = Player, e = Enemies.spawn(type, P.x + dx, P.z + dz, { spawn: 'none' }); e.hp = e.maxHp = o.hp || 400; if (!o.attack) e.cooldown = 99; if (o.guard === false) e.guards = () => false; return e; },
    record() {
      const t = this.cur; if (!t || t.done) return;
      const P = Player, J = P.J, p = P.anim.pose, j = {};
      for (const k of JN) j[k] = [J[k].x, J[k].y, J[k].z];
      const hit = Time.hitstop > 0 && !(t.frames.length && t.frames[t.frames.length - 1].stop > 0);
      t.frames.push({ f: this.frame, x: P.x, y: P.y, z: P.z, yaw: P.yaw, vx: P.vx, vz: P.vz, vy: P.vy, state: P.state, clip: nameOf(P.anim.clip), clipT: P.anim.clipT || 0, stop: Time.hitstop, hit, j, pose: Object.fromEntries(CHANNELS.map((c) => [c, p[c]])), foes: Enemies.list.filter((e) => e.alive).map((e) => [e.x, e.y, e.z]) });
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
      if (s.world) { R.world = s.world; R.world.visible = true; R.bg.copy(s.bg); World.fogDensity = s.fog; R.scene.overrideMaterial = null; if (s.bloom) { R.bloom = s.bloom; R.bloom.enabled = true; } this._sv = {}; }
      if (!b || b === 'night') return;
      const t = this._sv; t.world = R.world; t.world.visible = false; R.world = new THREE.Object3D(); t.bg = R.bg.clone(); t.fog = World.fogDensity; World.fogDensity = 0;
      if (b === 'grey') R.bg.set('#3c3d44');
      else { R.bg.set('#ffffff'); R.scene.overrideMaterial = this.black || (this.black = new THREE.MeshBasicMaterial({ color: 0x000000 })); t.bloom = R.bloom; t.bloom.enabled = false; R.bloom = { enabled: true }; }
    },
    // the frame drawn now, from the camera set: a copy of the GL canvas (it's cleared once shown, so it's copied before anything awaits)
    grab() { Game.draw(0); const gl = document.getElementById('gl'), c = document.createElement('canvas'); c.width = gl.width; c.height = gl.height; c.getContext('2d').drawImage(gl, 0, 0); return c; },
    px(v) { const gl = document.getElementById('gl'), p = v.clone().project(R.camera); return [(p.x + 1) / 2 * gl.width, (1 - p.y) / 2 * gl.height, p.z]; },
    save(c, name) { return fetch('/shot?name=' + encodeURIComponent('eye_' + name), { method: 'POST', body: c.toDataURL('image/png') }).then(() => `dev/shots/eye_${name}.png`); }, // (the server keeps only a file's base name)
    crop(c, box, size) { const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, k = size / Math.max(w, h), o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k); o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height); return o; },
    // the joints' box on screen for these frames, padded
    box(name, frames, pad = 0.12) { const t = this.takes[name], gl = document.getElementById('gl'); let a = [1e9, 1e9, -1e9, -1e9]; for (const f of frames) { const fr = t.frames[f]; for (const k of JN) { const [x, y] = this.px(new V3(...fr.j[k])); a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; } } const w = a[2] - a[0], h = a[3] - a[1], p = Math.max(w, h) * pad + 30; return [Math.max(0, a[0] - p), Math.max(0, a[1] - p * 1.6), Math.min(gl.width, a[2] + p), Math.min(gl.height, a[3] + p)]; },
    label(g, lines, x = 10, y = 22, dark = false) { g.font = '600 15px monospace'; for (const [i, l] of lines.entries()) { g.fillStyle = dark ? 'rgba(255,255,255,0.75)' : 'rgba(0,0,0,0.55)'; const w = g.measureText(l).width; g.fillRect(x - 4, y - 15 + i * 19, w + 8, 19); g.fillStyle = dark ? '#111' : '#fff'; g.fillText(l, x, y + i * 19); } },
    // ── one frame, several cameras: { frames: [f...], cams: [...], back, size } → one picture per frame (the cameras side by side)
    async shots(name, { frames, cams = ['play', 'side', 'front'], back = 'night', size = 520, label = true, out = name + '_shots' } = {}) {
      const t = this.takes[name], rows = [], keys = new Map(this.keys(name).map((k) => [k.f, k.why]));
      const cms = cams.map((c) => typeof c === 'string' && c === 'play' ? { play: true } : this.camFor(name, [frames[0]], c, true));
      this.visit(name, frames, (f) => {
        const fr = t.frames[f], row = [], k0 = this.keep();
        cms.forEach((cm, i) => {
          this.restore(k0); if (cm.play) this.back('night'); else this.back(back);
          if (!cm.play) { const c2 = this.camFor(name, [f], cams[i]); this.aim(c2, fr); }
          const img = this.grab(); const bx = cm.play ? (() => { const [x, y] = this.px(new V3(...fr.j.hip)), s = 520; return [x - s / 2, y - s * 0.62, x + s / 2, y + s * 0.38]; })() : this.box(name, [f]);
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
    async chrono(name, { from = 0, to = Infinity, every = 3, cam = 'plane', back = 'silhouette', follow = false, trace = ['tip', 'haR', 'haL', 'ftR', 'ftL', 'hip'], size = 1100, out } = {}) {
      const t = this.takes[name], last = Math.min(to, t.frames.length - 1), frames = []; for (let f = from; f <= last; f += every) frames.push(f); if (frames[frames.length - 1] !== last) frames.push(last);
      const all = []; for (let f = from; f <= last; f++) all.push(f);
      const cm = this.camFor(name, follow ? [frames[0]] : all, cam, follow);
      // the frame's box: every joint of every frame through this camera
      this.aim(cm, t.frames[frames[0]]); const box = follow ? this.box(name, [frames[0]], 0.5) : this.box(name, all);
      const gl = document.getElementById('gl'), acc = document.createElement('canvas'); acc.width = gl.width; acc.height = gl.height; const ag = acc.getContext('2d');
      const sil = back === 'silhouette'; ag.fillStyle = sil ? '#fff' : '#000'; ag.fillRect(0, 0, acc.width, acc.height);
      const A0 = sil ? ag.getImageData(0, 0, acc.width, acc.height) : null, n = frames.length;
      const tint = (u) => { const a = [140, 190, 255], b = [10, 10, 30]; return a.map((v, i) => Math.round(v + (b[i] - v) * u)); }; // early pale blue, late near-black
      let finalImg = null;
      this.back(back);
      this.visit(name, frames, (f) => {
        const fr = t.frames[f], k0 = this.keep(); this.aim(cm, fr); const img = this.grab(), u = n > 1 ? frames.indexOf(f) / (n - 1) : 1; this.restore(k0);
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
      const COL = { tip: '#ffb000', haR: '#ff3b3b', haL: '#2f8bff', ftR: '#ff8a8a', ftL: '#8ac2ff', hip: sil ? '#2a2' : '#5f5', head: '#c0f' };
      this.aim(cm, t.frames[last]);
      for (const k of trace) { ag.strokeStyle = COL[k] || '#f0f'; ag.fillStyle = COL[k] || '#f0f'; ag.lineWidth = 1.6; ag.beginPath();
        all.forEach((f, i) => { const fr = t.frames[f]; if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(...fr.j[k])); i ? ag.lineTo(x, y) : ag.moveTo(x, y); }); ag.stroke();
        for (const f of all) { const fr = t.frames[f]; if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(...fr.j[k])); ag.beginPath(); ag.arc(x, y, frames.includes(f) ? 3.4 : 2, 0, Math.PI * 2); ag.fill(); if (fr.hit) { ag.lineWidth = 2.5; ag.beginPath(); ag.arc(x, y, 11, 0, Math.PI * 2); ag.stroke(); ag.lineWidth = 1.6; } } }
      ag.font = '600 12px monospace'; ag.fillStyle = sil ? '#333' : '#ddd';
      for (const f of frames) { const fr = t.frames[f]; if (cm.follow) this.aim(cm, fr); const [x, y] = this.px(new V3(fr.j.head[0], fr.j.head[1] + 0.22, fr.j.head[2])); ag.fillText(String(f), x - 6, y); }
      const pic = this.crop(acc, box, size), g = pic.getContext('2d');
      this.label(g, [`${name} · f${from}-${last} (${((last - from) / 60).toFixed(2)} s) · every ${every} drawn · ${typeof cam === 'object' ? `orbit ${cam.yaw}°/${cam.pitch || 0}°` : cam}${follow ? ', following' : ''}`, `paths at 1/60 s: tip amber · R hand red · L hand blue · R foot pink · L foot pale blue · hips green · hits ringed`], 10, 22, sil);
      return { picture: await this.save(pic, out || `${name}_chrono_${typeof cam === 'object' ? 'orbit' + cam.yaw : cam}${follow ? '_follow' : ''}_${back}`), frames };
    },
    // a take's frames as numbers, for the words (dev/tools/eye.mjs): the joints every frame
    data(name, from = 0, to = Infinity) { const t = this.takes[name]; return t.frames.filter((f) => f.f >= from && f.f <= to).map(({ foes, ...r }) => r); },
  };
})();
