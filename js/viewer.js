// ─── Counterstance · the model viewer (2026-10-06, CS-208) ───────────────────────────────────────────────────────────────────────────
// The user: "I wish there was some kinda model viewer where I could play around and view models from all angles". The real hero, posed
// by the game's own code (the gait, the breath, the hair and the cloth), on the spot where they stand; the camera theirs: drag to go round,
// scroll or pinch to come close, right-drag or two fingers to move up and down, double-click to start over. From the title, the pause menu
// (solo) or the address with #viewer. Nothing in it touches play: closing puts the hero, the camera and the world back as they were. Not
// in co-op (the other machine would see the hero running on the spot).
// The backdrops: the night as it is; a grey sheet with a long lens and lines a head apart, to hold against a turnaround sheet; the
// silhouette, black on white. A picture from this device can sit beside the model or over it; it never leaves the browser.
// Running on the spot: the stride is the body's own (anims.js), and the figure is told how fast it would be going (Player.drift, dress.js),
// so the hair and the cloth stream as they do in play. Slowed, the cloth and the hair slow with the body (the clock they read, Time.real,
// is the viewer's here).
'use strict';

// standing straight, arms down a little away from the body, feet under the hips: a turnaround sheet's pose, the weapon put away
const VIEW_POSE = PD({ hy: -0.005, lean: 2, hdP: 2, rR: 0.25, aR: 96, yR: -0.6, bY: 90, bP: -80, rL: 0.25, aL: -96, yL: -0.6, grip: 0, fRx: 0.1, fRz: 0.01, fLx: -0.1, fLz: -0.01 });

const Viewer = {
  on: false, from: null, saved: null, el: null,
  motion: 'turn', rate: 1, back: 'night', spin: false, t: 0,
  // the camera, round the hero: yaw from their front, pitch above the waist line, how far (at the normal lens), the height it looks at
  yaw: 0.6, pitch: 0.05, dist: 3.6, aim: 0.95, want: { dist: 3.6, aim: 0.95 }, frame: 'body',
  MOTIONS: [['turn', 'Turnaround', 'standing straight, the weapon put away'], ['idle', 'Idle', 'the stance, breathing'], ['walk', 'Walk', '1.8 m/s on the spot'], ['run', 'Run', '7.2 m/s'], ['sprint', 'Sprint', '10.5 m/s'], ['rush', 'Rush', 'the charged sprint, 17 m/s'], ['jump', 'Jump', 'up and down on the spot']],
  SPEED: { walk: 1.8, run: 7.2, sprint: 10.5, rush: 17 },
  RATES: [[1, '1×'], [0.5, '½×'], [0.25, '¼×'], [0, 'Hold']],
  VIEWS: [['Front', 0, 0.05], ['¾', 0.7, 0.05], ['Side', Math.PI / 2, 0.03], ['Back ¾', Math.PI * 0.8, 0.05], ['Back', Math.PI, 0.05], ['Above', 0.6, 1.05], ['Below', 0.6, -0.5]],
  FRAMES: [['body', 'Whole'], ['head', 'Head'], ['chest', 'Chest'], ['hips', 'Hips'], ['feet', 'Feet']],
  BACKS: [['night', 'Night', 'the rooftop as it is in play'], ['sheet', 'Grey sheet', 'a long lens and lines a head apart, as a turnaround sheet'], ['sil', 'Silhouette', 'the outline alone, black on white']],
  _drift: { x: 0, z: 0 }, _bb: null, _sv: {},

  can() { return !(typeof Net !== 'undefined' && Net.connected); },
  open(from = 'title') {
    if (this.on) return;
    if (!this.can()) { const s = document.getElementById(from === 'pause' ? 'p-viewer-s' : 'm-viewer-s'); if (s) s.textContent = 'Not in co-op: leave the room first'; return; }
    this.init();
    const P = Player, a = P.anim;
    this.from = from; this.prev = Game.state;
    this.saved = { hero: P.hero, x: P.x, y: P.y, z: P.z, yaw: P.yaw, vx: P.vx, vy: P.vy, vz: P.vz, onGround: P.onGround, state: P.state, stateT: P.stateT, rush: P.rush, sprint: P.sprint, runPhase: P.runPhase, time: P.time, guarding: P.guarding, visible: P.visible, real: Time.real,
      anim: { clip: a.clip, clipT: a.clipT, proc: a.proc, done: a.done, speed: a.speed, pose: copyPose(a.pose) }, fov: R.camera.fov, cine: Cam.cine };
    this.y0 = P.y; this.heroYaw = P.yaw; this.t = 0; P.visible = true;
    Menu.close(); Input.unlock(); Input.clear && Input.clear(); Game.state = 'viewer'; this.on = true; this.el.hidden = false;
    this.setBack(this.back); this.frameTo(this.frame, true); this.sync();
  },
  close() {
    if (!this.on) return;
    const P = Player, s = this.saved, a = P.anim;
    this.setBack('night', true); this.showWeapon(true); P.drift = null;
    if (P.hero !== s.hero) P.setHero(s.hero, true);
    for (const k of ['x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'onGround', 'state', 'stateT', 'rush', 'sprint', 'runPhase', 'time', 'guarding', 'visible']) P[k] = s[k];
    Object.assign(a, { clip: s.anim.clip, clipT: s.anim.clipT, proc: s.anim.proc, done: s.anim.done, speed: s.anim.speed }); copyPose(s.anim.pose, a.pose); solveRig(P, P.J);
    Time.real = s.real; R.camera.fov = s.fov; R.camera.updateProjectionMatrix(); Cam.cine = s.cine;
    this.on = false; this.el.hidden = true; this.lines.getContext('2d').clearRect(0, 0, this.lines.width, this.lines.height);
    Game.state = this.prev; Game.lastT = performance.now();
    Menu.open(this.from === 'pause' ? 'pause' : 'title');
    if (/viewer/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  },

  // ── each frame (game.js, instead of the title's idle or the paused game's) ──
  tick(dtReal) {
    const P = Player, s = this.saved, dt = dtReal * this.rate, m = this.motion, sp = this.SPEED[m] || 0;
    Time.real += dt; this.t += dt; // (the cloth and the hair run on this clock, so they slow with the body)
    P.time += dt; P.yaw = this.heroYaw; P.x = s.x; P.z = s.z;
    if (m === 'turn') { P.state = 'free'; P.vx = P.vz = P.vy = 0; P.onGround = true; P.y = this.y0; P.drift = null; copyPose(VIEW_POSE, P.anim.pose); P.anim.clip = null; P.anim.done = true; P.anim.proc = null; solveRig(P, P.J); }
    else {
      P.state = 'free'; P.guarding = false; P.rush = m === 'rush'; P.sprint = sp >= MV.SPRINT;
      if (m === 'jump') { // a standing jump, over and over: the game's launch speed and gravity, half a second on the ground between
        const g = MV.GRAV, air = 2 * MV.JUMP / g, u = this.t % (air + 0.55);
        if (u < air) { P.onGround = false; P.vy = MV.JUMP - g * u; P.y = this.y0 + MV.JUMP * u - 0.5 * g * u * u; } else { P.onGround = true; P.vy = 0; P.y = this.y0; }
      } else { P.onGround = true; P.vy = 0; P.y = this.y0; }
      P.vx = Math.sin(P.yaw) * sp; P.vz = Math.cos(P.yaw) * sp;
      if (sp) { P.runPhase += (P.def.gaitRate ? P.def.gaitRate(P, sp) : gaitRate(sp)) * dt; this._drift.x = P.vx; this._drift.z = P.vz; P.drift = this._drift; } else P.drift = null;
      if (dt > 0) P.animate(dt);
    }
    // the camera: glides to a framing, turns on its own only if asked (the turntable)
    if (this.spin) this.yaw += dtReal * 0.45;
    const k = 1 - Math.exp(-dtReal * 9); this.dist += (this.want.dist - this.dist) * k; this.aim += (this.want.aim - this.aim) * k;
    const sheet = this.back !== 'night', fov = sheet ? 14 : 32, d = this.dist * Math.tan(d2r(16)) / Math.tan(d2r(fov / 2)), c = R.camera, a = this.heroYaw + this.yaw, cp = Math.cos(this.pitch);
    this.lift = damp(this.lift || 0, (P.y - this.y0) * 0.75, 10, dtReal); const ty = this.y0 + this.aim + this.lift; // (a jump: the camera rises most of the way with them)
    // (framed in the space the controls leave: the hero centred between the top line and the bar, the distance grown to fit it)
    const Hs = R.h || window.innerHeight, bar = this.bar.hidden ? 0 : this.bar.offsetHeight + 10, top = this.top.offsetHeight + 10, free = Math.max(Hs * 0.35, Hs - bar - top), de = d * Hs / free;
    c.position.set(s.x + Math.sin(a) * cp * de, ty + Math.sin(this.pitch) * de, s.z + Math.cos(a) * cp * de); c.lookAt(s.x, ty, s.z); c.updateMatrixWorld();
    const sh = (bar - top) / 2 / Hs * 2 * de * Math.tan(d2r(fov / 2)), up = this._up || (this._up = new V3()); up.setFromMatrixColumn(c.matrixWorld, 1); c.position.addScaledVector(up, -sh);
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    World.update(this.back === 'night' ? dt : 0, World.storm); FX.update(dt, dt);
  },
  // after the hero's own render (game.js drawScene): the weapon away in the turnaround
  afterHero() { this.showWeapon(this.motion !== 'turn'); },
  showWeapon(on) {
    const f = Player.fig; if (!f) return;
    if (!on) { for (const w of f.weaponParts) for (const o of [w.g, w.saya, w.kojiri]) if (o) o.visible = false; if (f.guns) for (const k in f.guns) f.guns[k].visible = false; if (Player.smear) Player.smear.mesh.visible = false; }
  },
  // after the frame is drawn: the head lines on the grey sheet
  afterDraw() {
    const cv = this.lines, W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const P = Player, f = P.fig; if (this.back !== 'sheet' || !f || !f.headM) { this.cap.textContent = ''; return; }
    const bb = this._bb || (this._bb = new THREE.Box3()); f.headM.updateMatrixWorld(true); bb.setFromObject(f.headM);
    const top = bb.max.y, u = top - bb.min.y, n = (top - this.y0) / u, x = this.saved.x, z = this.saved.z, sp = [0, 0, 0];
    g.lineWidth = 1; g.font = '12px "Chivo Mono", monospace'; g.textBaseline = 'middle'; g.textAlign = 'right';
    R.toScreen(x, this.y0 + top * 0 + u, z, sp); const lx = Math.max(40, sp[0] - 150); // (the numbers beside the hero, not under the controls)
    const line = (y, label, gold) => { R.toScreen(x, y, z, sp); if (sp[2] >= 1) return; g.strokeStyle = gold ? 'rgba(255,207,90,0.75)' : 'rgba(244,239,228,0.3)'; g.beginPath(); g.moveTo(0, sp[1] + 0.5); g.lineTo(W, sp[1] + 0.5); g.stroke(); g.fillStyle = gold ? '#ffcf5a' : 'rgba(244,239,228,0.8)'; g.fillText(label, lx, sp[1] - 8); };
    for (let i = 0; i < n - 0.3; i++) line(this.y0 + i * u, String(i), i === 0);
    line(top, `${n.toFixed(1)} heads`, true);
    this.cap.textContent = `${n.toFixed(1)} heads tall, crown to sole · the head ${(u * 100).toFixed(1)} cm, crown to chin · ${(top - this.y0).toFixed(2)} m to the crown (hair aside)`;
  },

  // ── what the buttons do ──
  setMotion(m) { this.motion = m; this.t = 0; if (m !== 'turn') this.showWeapon(true); this.sync(); },
  setBack(b, leaving = false) {
    const sv = this._sv, sheetOn = !!sv.world;
    if (sheetOn) { R.world = sv.world; R.world.visible = true; R.bg.copy(sv.bg); World.fogDensity = sv.fog; R.scene.overrideMaterial = null; if (sv.bloom) { R.bloom = sv.bloom; R.bloom.enabled = true; } this._sv = {}; }
    if (!leaving) this.back = b;
    if (leaving || b === 'night') { this.sync(); return; }
    const s = this._sv; s.world = R.world; s.world.visible = false; R.world = new THREE.Object3D(); s.bg = R.bg.clone(); s.fog = World.fogDensity; World.fogDensity = 0;
    if (b === 'sheet') R.bg.set('#3c3d44');
    else { R.bg.set('#f2f2f2'); R.scene.overrideMaterial = this.black || (this.black = new THREE.MeshBasicMaterial({ color: 0x000000 })); s.bloom = R.bloom; s.bloom.enabled = false; R.bloom = { enabled: true }; }
    this.sync();
  },
  view(i) { const v = this.VIEWS[i]; this.yaw = v[1]; this.pitch = v[2]; this.spin = false; this.sync(); },
  // a framing: the height to look at and how far, from the hero's own joints (the whole body, the head, the chest, the hips, the feet)
  frameTo(f, now = false) {
    const P = Player, J = P.J, y = this.y0, head = J.head.y - y, top = head + 0.12;
    const at = { body: [top * 0.5, top * 0.62 / Math.tan(d2r(16))], head: [head - 0.04, 0.72], chest: [(J.neck.y + J.hip.y) / 2 - y + 0.08, 1.35], hips: [J.hip.y - y, 1.35], feet: [0.1, 0.85] }[f] || [top * 0.5, 3.6];
    this.frame = f; this.want.aim = at[0]; this.want.dist = at[1]; if (now) { this.aim = at[0]; this.dist = at[1]; } this.sync();
  },
  hero(h) { if (Player.hero === h) return; Player.setHero(h, true); this.y0 = this.saved.y; this.sync(); this.buildOpts(); },
  reset() { this.yaw = 0.6; this.pitch = 0.05; this.spin = false; this.frameTo('body'); },

  // ── the page: made once ──
  init() {
    if (this.el) return;
    const el = this.el = document.getElementById('viewer'), $ = (id) => document.getElementById(id);
    this.lines = $('vw-lines'); this.cap = $('vw-cap'); this.bar = $('vw-bar'); this.top = el.querySelector('.vw-top');
    const bar = $('vw-bar'), group = (label, items, fn, key) => {
      const g = document.createElement('div'); g.className = 'vw-g'; g.innerHTML = `<span>${label}</span>`;
      for (const [k, txt, what] of items) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vw-b'; b.textContent = txt; b.dataset.g = key; b.dataset.k = k; if (what) b.title = what; b.addEventListener('click', () => { fn(k); Sound.ui && Sound.ui(); }); g.appendChild(b); }
      bar.appendChild(g); return g;
    };
    group('Hero', Object.keys(HEROES).map((h) => [h, HEROES[h].name || h]), (h) => this.hero(h), 'hero');
    group('Pose', this.MOTIONS, (m) => this.setMotion(m), 'motion');
    group('Speed', this.RATES.map(([r, t]) => [String(r), t]), (r) => { this.rate = +r; this.sync(); }, 'rate');
    group('View', [...this.VIEWS.map((v, i) => [String(i), v[0]]), ['spin', 'Turn ⟳', 'the camera goes round on its own']], (k) => { if (k === 'spin') { this.spin = !this.spin; this.sync(); } else this.view(+k); }, 'view');
    group('Frame', this.FRAMES, (f) => this.frameTo(f), 'frame');
    group('Backdrop', this.BACKS, (b) => this.setBack(b), 'back');
    group('Picture', [['pick', 'From this device…', 'a reference beside the model (it stays in this browser)'], ['over', 'Over the model'], ['off', 'Hide']], (k) => this.picture(k), 'pic');
    this.opts = document.createElement('div'); this.opts.className = 'vw-g vw-opts'; bar.appendChild(this.opts); this.buildOpts();
    $('vw-close').addEventListener('click', () => this.close());
    $('vw-hide').addEventListener('click', () => { const h = bar.hidden = !bar.hidden; $('vw-hide').textContent = h ? 'Show controls' : 'Hide controls'; });
    $('vw-file').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; if (this.url) URL.revokeObjectURL(this.url); this.url = URL.createObjectURL(f); $('vw-img').src = this.url; this.picture('show'); });
    $('vw-op').addEventListener('input', (e) => { $('vw-ref').style.setProperty('--op', e.target.value / 100); });
    this.camInput(document.getElementById('gl'));
    window.addEventListener('keydown', (e) => {
      if (!this.on) return; const k = e.code; let used = true;
      if (k === 'Escape') this.close();
      else if (k === 'Space') { this.rate = this.rate ? 0 : 1; this.sync(); }
      else if (k === 'KeyT') { this.spin = !this.spin; this.sync(); }
      else if (k === 'KeyV') { const ids = Object.keys(HEROES); this.hero(ids[(ids.indexOf(Player.hero) + 1) % ids.length]); }
      else if (/^Digit[1-7]$/.test(k)) this.view(+k.slice(5) - 1);
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { this.yaw += (k === 'ArrowLeft' ? -1 : 1) * 0.12; this.spin = false; }
      else if (k === 'ArrowUp' || k === 'ArrowDown') this.pitch = clamp(this.pitch + (k === 'ArrowUp' ? 0.08 : -0.08), -1.35, 1.35);
      else if (k === 'Equal' || k === 'Minus') this.want.dist = clamp(this.want.dist * (k === 'Equal' ? 0.85 : 1.18), 0.35, 9);
      else used = false;
      if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  },
  // the body's options to try (variant.js), the current hero's, as on the Try page: a change rebuilds the figure at once
  buildOpts() {
    const box = this.opts; if (!box) return; box.innerHTML = '';
    for (const [id, def] of Object.entries(Variant.defs)) {
      if (def.hide || def.pass || def.group !== Player.hero) continue;
      const g = document.createElement('span'); g.className = 'vw-sub'; g.textContent = def.name; box.appendChild(g);
      for (const [k, label, what] of def.opts) { const b = document.createElement('button'); b.type = 'button'; b.className = 'vw-b'; b.textContent = label; b.title = what; b.dataset.g = 'opt:' + id; b.dataset.k = k; b.addEventListener('click', () => { Variant.set(id, k); Sound.ui && Sound.ui(); this.sync(); }); box.appendChild(b); }
    }
    box.hidden = !box.children.length; this.sync();
  },
  picture(k) {
    const box = document.getElementById('vw-ref');
    if (k === 'pick') { document.getElementById('vw-file').click(); return; }
    if (k === 'off') { box.hidden = true; return; }
    if (!this.url) { document.getElementById('vw-file').click(); return; }
    box.hidden = false; if (k === 'over') box.classList.toggle('over'); this.sync();
  },
  sync() {
    if (!this.el) return;
    const cur = { hero: Player.hero, motion: this.motion, rate: String(this.rate), frame: this.frame, back: this.back };
    for (const b of this.el.querySelectorAll('.vw-b')) {
      const g = b.dataset.g; let on = false;
      if (g in cur) on = cur[g] === b.dataset.k;
      else if (g === 'view') on = b.dataset.k === 'spin' && this.spin;
      else if (g && g.startsWith('opt:')) on = Variant.get(g.slice(4)) === b.dataset.k;
      else if (g === 'pic') on = b.dataset.k === 'over' && document.getElementById('vw-ref').classList.contains('over') && !document.getElementById('vw-ref').hidden;
      b.setAttribute('aria-pressed', on);
    }
  },
  // drag to go round (the left button, one finger), right-drag or two fingers to move up and down, the wheel or a pinch to come closer
  camInput(cv) {
    const pts = new Map(); let pinch = 0;
    cv.addEventListener('pointerdown', (e) => { if (!this.on) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); pinch = 0; this.spin = false; this.sync(); });
    cv.addEventListener('pointermove', (e) => {
      if (!this.on || !pts.has(e.pointerId)) return; const p = pts.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 1) {
        if (p.b === 2 || e.shiftKey) this.want.aim = this.aim = clamp(this.aim + dy * 0.004 * this.dist / 3, -0.3, 2.4);
        else { this.yaw -= dx * 0.009; this.pitch = clamp(this.pitch + dy * 0.007, -1.35, 1.35); }
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.want.dist = this.dist = clamp(this.dist * pinch / d, 0.35, 9); pinch = d;
        this.want.aim = this.aim = clamp(this.aim + dy * 0.002 * this.dist / 3, -0.3, 2.4);
      }
    });
    const up = (e) => { pts.delete(e.pointerId); pinch = 0; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { if (!this.on) return; e.preventDefault(); this.want.dist = clamp(this.want.dist * Math.exp(e.deltaY * 0.0012), 0.35, 9); }, { passive: false });
    cv.addEventListener('dblclick', () => { if (this.on) this.reset(); });
    cv.addEventListener('contextmenu', (e) => { if (this.on) e.preventDefault(); });
  },
};
