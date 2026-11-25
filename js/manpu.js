// ─── Counterstance · the eyes' comic shapes (CS-190, FB-1021) ───────────────
// The user, 2026-10-21: "aim for extreme expressiveness, you know how anime does cute random little crazy eyes? Completely unrealistic but
// it's adorable". Anime's manpu (漫符) as light on the sheet heads' two eyes: the same patch, the same light, only the shape changes, for
// one beat, then the almond back (RESEARCH "The eyes' comic shapes"). Never in a serious beat (FB-1001: "I like serious combat moments"):
// nothing while Beat is live, near a boss or a duelist, in the Counter, or on a streak of 5+; those keep the expressions dress.js speaks.
// It owns no hooks in the files that own the moves: it wraps their calls from here (HQ, 2026-10-21: "touching dress.js not at all"), draws
// by swapping each eye's material while a shape lives, and copies the live eye's size, side and colour after the figure's own update.
// Settings → Impact → Comic eyes (localhost, DEV_HOST, until the user approves); the eyes themselves are built in (The films' picked, 2026-10-24).
//   Manpu.show(ent, 'heart') shows one now (a scene, a test); Manpu.log the cut-ins since load (dev/scenarios/eye-manpu.js asserts on it)
'use strict';

const Manpu = {
  // (each shape a distance field in the eye's own frame: x across, +1 the outer corner, so a chevron mirrors itself; y up; the almond about ±1 by ±0.45)
  NAMES: ['joy', 'squeeze', 'swirl', 'dot', 'blank', 'star', 'heart', 'tears', 'jito', 'ko', 'plead', 'sleep'],
  FAR: ['joy', 'swirl', 'tears', 'jito', 'plead'], // (drawn again for distance, 2026-10-21, HQ: "bolder and simpler, with fewer strokes, so each still reads at about 30 px")
  // how long each holds (s), alive inside the hold; sleep holds until the hero moves (then a dot, waking)
  HOLD: { joy: 0.9, squeeze: 0.55, swirl: 1.1, dot: 0.6, blank: 0.6, star: 0.8, heart: 1.0, tears: 1.4, jito: 0.9, ko: 1.2, plead: 1.2, sleep: Infinity },
  GAP: 4, // (at most one cut-in per 4 s per hero, HQ: one shape at a time, so it stays a beat and never clutter)
  log: [], mats: new WeakMap(),
  VS: 'uniform float uSize; varying vec2 vP; void main() { vP = (uv * 2.0 - 1.0) * 1.70 / uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  FS: `uniform float uSide, uShape, uT, uPop, uJit, uTh, uFar; uniform vec3 uCol; varying vec2 vP;
    float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
    float arc(vec2 p, float ap, float ra) { p.x = abs(p.x); vec2 sc = vec2(sin(ap), cos(ap)); return (sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra); }
    float dot2(vec2 v) { return dot(v, v); }
    float heart(vec2 p) { p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0; return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y); }
    float star(vec2 p, float r, float rf) { const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
    float ell(vec2 p, vec2 r) { float k = length(p / r); return (k - 1.0) * min(r.x, r.y); }
    void main() {
      vec2 p = vec2(vP.x * uSide, vP.y); p.x += sin(uT * 71.0) * uJit; p /= max(uPop, 0.01);
      float th = uTh, d = 1e3, hole = 1e3, s = uShape, t = uT;
      if (s < 0.5) d = uFar > 0.5 ? min(seg(p, vec2(-0.85, -0.3), vec2(0.0, 0.5)), seg(p, vec2(0.0, 0.5), vec2(0.85, -0.3))) - th * 1.8 : arc(p - vec2(0.0, -0.5), 1.05, 0.88) - th;
      else if (s < 1.5) d = min(seg(p, vec2(0.7, 0.42), vec2(-0.5, 0.0)), seg(p, vec2(-0.5, 0.0), vec2(0.7, -0.42))) - th;
      else if (s < 2.5) { float r = length(p), a = atan(p.y, p.x * uSide) + t * 9.0, sp = uFar > 0.5 ? 0.4 : 0.2, w = uFar > 0.5 ? th * 1.1 : th * 0.62, n = r / sp - a / 6.2831853; d = max(abs(fract(n) - 0.5) * sp - w, r - 0.8); d = min(d, abs(r - 0.8) - w); if (uFar > 0.5) d = min(d, r - 0.16); }
      else if (s < 3.5) d = ell(p - vec2(0.0, 0.02), vec2(0.21, 0.25));
      else if (s < 4.5) d = abs(ell(p, vec2(0.66, 0.72))) - th * 0.9;
      else if (s < 5.5) { float tw = 1.0 + 0.1 * sin(t * 26.0); vec2 q = p / tw; float a = 0.18 * sin(t * 6.0), c = cos(a), sn = sin(a); q = mat2(c, -sn, sn, c) * q; d = star(q, 0.8, 0.45) * tw; hole = length(p - vec2(-0.95, 0.62)) - 0.13 * (0.6 + 0.4 * sin(t * 19.0)); d = min(d, hole); hole = 1e3; }
      else if (s < 6.5) { float b = 1.0 + 0.12 * max(0.0, sin(t * 15.0)); vec2 q = (p / b + vec2(0.0, 0.66)) / 1.32; d = heart(q) * 1.32 * b; }
      else if (s < 7.5 && uFar > 0.5) { d = seg(p, vec2(-0.8, 0.1), vec2(0.8, 0.1)) - th * 1.6; float flow = 0.7 + 0.3 * step(0.5, fract(p.y * 1.6 + t * 5.0)); d = min(d, max(abs(p.x - 0.15) - 0.2 - 0.06 * (-p.y), max(p.y + 0.3, -1.65 - p.y)) / flow); }
      else if (s < 7.5) { d = min(seg(p, vec2(-0.75, 0.12), vec2(0.75, 0.12)), seg(p, vec2(-0.75, 0.12), vec2(-0.55, 0.3))) - th; float x0 = 0.05 + 0.05 * sin(p.y * 7.0 + t * 20.0), w = 0.2 + 0.08 * (-p.y), flow = 0.55 + 0.45 * step(0.5, fract(p.y * 2.6 + t * 6.0)); float st = max(abs(p.x - x0) - w, max(p.y + 0.12, -1.65 - p.y)); d = min(d, st / flow); }
      else if (s < 8.5 && uFar > 0.5) d = max(abs(p.x) - 0.9, abs(p.y + 0.02 + 0.06 * p.x) - 0.15);
      else if (s < 8.5) { d = max(ell(p - vec2(0.0, 0.06), vec2(0.92, 0.42)), p.y - 0.0); d = min(d, seg(p, vec2(-0.95, 0.0), vec2(0.95, 0.04)) - th * 0.8); }
      else if (s < 9.5) d = min(seg(p, vec2(-0.5, -0.5), vec2(0.5, 0.5)), seg(p, vec2(-0.5, 0.5), vec2(0.5, -0.5))) - th;
      else if (s < 10.5 && uFar > 0.5) d = max(ell(p, vec2(0.62, 0.8)), -(length(p - vec2(0.2, 0.3)) - 0.24));
      else if (s < 10.5) { d = ell(p, vec2(0.6, 0.78)); hole = min(length(p - vec2(0.2, 0.32)) - 0.17, length(p - vec2(-0.18, -0.3)) - 0.08); d = max(d, -hole); }
      else d = arc(vec2(p.x, -p.y) - vec2(0.0, -0.45), 0.95, 0.85) - th * 0.8;
      d *= max(uPop, 0.01);
      float aa = fwidth(d) * 1.2 + 0.004, core = 1.0 - smoothstep(-aa, aa, d), hot = core * smoothstep(0.0, -0.18, d) * (abs(s - 3.0) < 0.5 || abs(s - 5.0) < 0.5 || abs(s - 6.0) < 0.5 || abs(s - 10.0) < 0.5 ? 0.15 : 1.0);
      gl_FragColor = vec4(uCol * (core * 0.84 + hot * 0.3), 1.0); }`,
  // (a filled shape (dot, star, heart, plead) keeps only a trace of the white-hot core, so its glow stays inside it, under the bloom threshold: HQ, 2026-10-18)
  on() { return DEV_HOST && Settings.get('comicEyes') !== false; },

  // the shape on a figure's eyes, or off with null: each eye's own material back
  set(fig, name) {
    const E = fig.eyes; if (!E) return;
    for (const m of E.mm) {
      let L = this.mats.get(m);
      if (!L) { const U = { uSize: { value: 1 }, uSide: { value: 1 }, uShape: { value: 0 }, uT: { value: 0 }, uPop: { value: 1 }, uJit: { value: 0 }, uTh: { value: 0.1 }, uFar: { value: 0 }, uCol: { value: new THREE.Color() } }, P = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 };
        L = { orig: m.material, far: false, px: 0, mat: window.WGPU ? WGPU.Looks.eyes(U, P) : new THREE.ShaderMaterial({ vertexShader: this.VS, fragmentShader: this.FS, uniforms: U, ...P }) }; L.mat.extensions = { derivatives: true }; this.mats.set(m, L); } // (on WebGPU written natively: js/webgpu/looks.js)
      m.material = name ? L.mat : L.orig; if (name) L.mat.uniforms.uShape.value = this.NAMES.indexOf(name);
    }
  },
  // the almond's width on screen, in pixels: one unit of the shape's frame is the patch's half-width / 1.7 × uSize in the world
  eyePx(m, size) {
    const L = this.mats.get(m), c = R.camera, w = this._w || (this._w = new V3()), s = this._s || (this._s = new V3());
    if (!L.half) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; L.half = (b.max.x - b.min.x) / 2; }
    m.getWorldPosition(w); m.getWorldScale(s); const H = (R.renderer && R.renderer.domElement.height) || innerHeight, d = Math.max(0.05, w.distanceTo(c.position));
    return 2 * L.half * s.x / 1.7 * size * H / (2 * d * Math.tan(c.fov * Math.PI / 360));
  },
  // after the figure's own update: the live eye's size, side and colour; t the shape's clock; pop its scale (1 held); far: forced, or null to
  // pick by the almond's width on screen (the far drawing below 36 px, the close one back above 44; measured: 53 px at 0.7 m and 13 at the
  // play camera at 1280x720, twice that at 2560x1440)
  step(fig, t, pop = 1, jit = 0, far = null) {
    const E = fig.eyes; if (!E) return;
    for (const m of E.mm) { const L = this.mats.get(m); if (!L || m.material !== L.mat) continue; const U = L.mat.uniforms, O = L.orig.uniforms;
      L.px = this.eyePx(m, O.uSize.value); L.far = far !== null ? far : L.far ? L.px < 44 : L.px < 36; U.uFar.value = L.far ? 1 : 0;
      U.uSize.value = O.uSize.value; U.uSide.value = O.uSide.value; U.uCol.value.copy(E.white).multiplyScalar(Math.max(FX.lit, 0.35)); U.uT.value = t; U.uPop.value = pop; U.uJit.value = jit;
      U.uTh.value = 0.09 * Math.max(1, O.uSize.value * 0.8); } // (lines thicken with the camera's distance, so a stroke stays about two pixels at the play camera)
  },
  px(fig) { return fig.eyes ? fig.eyes.mm.map((m) => this.mats.get(m) ? +(this.mats.get(m).px || 0).toFixed(1) : 0) : []; },

  // a serious beat: the films' moments keep the eyes Codex built (FB-997 to 999)
  serious(e) {
    if (e === Player) {
      if (e.beat && Time.real - e.beat.at < 1.5) return true;
      if (e.state === 'gather' || e.state === 'release' || !!Game.release || !!(e.gun && e.gun.form)) return true;
      if (Combat.streak >= 5) return true;
    } else if (e.state === 'release' || (e.net && e.net.sk >= 5)) return true;
    for (const q of Enemies.list) if (q.alive && isBoss(q)) return true; // (a boss or a duelist in the fight)
    return false;
  },
  // a trigger: shown if the setting is on, nothing serious is live, no shape is up and the last cut-in is 4 s gone; told to the partner (one byte)
  fire(e, name, why) {
    if (!this.on() || !e || !e.fig || !e.fig.eyes || !e.fig.eyes.g.visible || this.serious(e)) return false;
    const M = this.st(e); if (M.name || Time.real - M.at < this.GAP) return false;
    this.show(e, name, why);
    if (Net.connected && !Net.replaying && !Net.silent && e === Player) Net.send('ev', { t: 'fx', q: [['f', 'manpu', [Net.enc(e), this.NAMES.indexOf(name) + 1]]] });
    return true;
  },
  st(e) { return e.manpu || (e.manpu = { name: null, at: -99, t: 0, hold: 0 }); },
  show(e, name, why = '') { const M = this.st(e); M.name = name; M.at = Time.real; M.t = 0; M.f = 0; M.last = Time.real; M.hold = this.HOLD[name] || 0.8; this.set(e.fig, name); this.log.push({ who: e === Player ? 'player' : 'partner', name, why, at: +Time.real.toFixed(3), serious: this.serious(e) }); },
  end(e) { const M = this.st(e); M.name = null; this.set(e.fig, null); },

  // once a frame per hero, after its figure: the cut-in with no in-between, one overshoot frame (118%), the hold alive, one squash frame (80%), the almond
  after(fig, e) {
    if (e !== Player && e !== Partner) return; const M = this.st(e); this.watch(e);
    // (its shader compiled when the eyes first appear, not on the first cut-in: a first use hitches; one program serves every figure)
    if (!this.warm && fig.eyes && this.on() && R.renderer && R.camera) { this.warm = true; this.set(fig, 'heart'); try { R.renderer.compile(fig.eyes.g, R.camera, R.scene); } catch (err) { console.warn('Manpu warm', err); } this.set(fig, M.name); }
    if (!M.name) return; if (!this.on() || (this.serious(e) && M.name !== 'tears')) { this.end(e); return; } // (a serious beat arriving cuts the gag at once)
    const dt = Math.min(0.05, Time.real - M.last); M.last = Time.real; M.t += dt; M.f++;
    if (M.name === 'sleep' && M.woke) { this.end(e); M.at = -99; this.show(e, 'dot', 'woke'); return; }
    const out = M.t >= M.hold; if (out && M.sq) { this.end(e); return; } if (out) M.sq = true; else M.sq = false;
    this.step(fig, M.t, M.f === 1 ? 1.18 : out ? 0.8 : 1, M.name === 'squeeze' ? 0.015 : 0);
  },

  // what the body tells us, read once a frame (no hooks in the movement files): the big landing, the heavy's whiff, idling, low health, the partner up again
  watch(e) {
    if (e !== Player) { const W = e.manpuW || (e.manpuW = { st: e.state }); if (W.st === 'dead' && e.state !== 'dead' && Partner.here) this.fire(Player, 'heart', 'revived the partner'); W.st = e.state; return; }
    const W = e.manpuW || (e.manpuW = { air: false, top: e.y, atk: null, idle: 0, x: e.x, z: e.z, yaw: e.yaw, low: false });
    if (!e.onGround) { if (!W.air) W.top = e.y; W.air = true; W.top = Math.max(W.top, e.y); }
    else if (W.air) { W.air = false; if (W.top - e.y > 5 && e.state !== 'dead') this.fire(e, 'squeeze', 'a big landing'); }
    if (W.atk && e.attack !== W.atk) { const a = W.atk; if (a.def && (a.def.heavy || a.def.power >= 2) && a.hits && a.hits.size === 0 && Time.real - this.killAt > 1.5 && Enemies.list.some((q) => q.alive && Math.hypot(q.x - e.x, q.z - e.z) < 6)) this.fire(e, 'squeeze', 'a heavy whiffed'); } // (a heavy: the string's big last cut, the launcher, the air string's send; swung at someone, not the air after a kill)
    W.atk = e.attack;
    const moved = Math.abs(e.x - W.x) + Math.abs(e.z - W.z) > 0.01 || Math.abs((e.yaw || 0) - (W.yaw || 0)) > 0.01 || e.state !== 'free'; W.x = e.x; W.z = e.z; W.yaw = e.yaw;
    W.idle = moved ? 0 : W.idle + (Time.real - (W.tr || Time.real)); W.tr = Time.real;
    const M = this.st(e); if (M.name === 'sleep' && moved) M.woke = true; else if (W.idle > 30 && !M.name) { M.woke = false; this.fire(e, 'sleep', 'idle 30 s'); }
    const low = e.hp > 0 && e.hp < e.maxHp * 0.3; if (low && !W.low && Partner.here && Math.hypot(Partner.x - e.x, Partner.z - e.z) < 10 && this.fire(e, 'plead', 'low, the partner near')) W.low = true; if (e.hp > e.maxHp * 0.5) W.low = false; // (once a spell of low health, again only after half is back)
  },

  // the calls it answers, wrapped once (each still does all it did; the answer after it)
  install() {
    if (this.installed || typeof Player === 'undefined' || typeof Net === 'undefined' || typeof Arcade === 'undefined') return; this.installed = true;
    FX.manpu = (e, k) => { if ((e === Player || e === Partner) && k > 0 && this.on()) this.show(e, this.NAMES[k - 1], 'the partner\'s'); };
    if (Net.repOK) Net.repOK.f.add('manpu');
    const P = Player, hit = P.takeHit, die = P.die;
    P.takeHit = function (s) {
      const yw = this.yaw || 0, ax = (s.fx ?? this.x) - this.x, az = (s.fz ?? this.z) - this.z, L = Math.hypot(ax, az) || 1, behind = (Math.sin(yw) * ax + Math.cos(yw) * az) / L < -0.35, hp0 = this.hp;
      const r = hit.call(this, s); if (this.hp >= hp0 && this.state !== 'hurt') return r; Manpu.whiffs = 0;
      if (this.state === 'dead') return r;
      if (s.ground) return r; // (a hard landing comes as a friendly blow too: the landing answered it)
      if (s.friendly) Manpu.fire(this, 'jito', 'the partner\'s stray cut');
      else if (s.weight === 'heavy' || s.throw) Manpu.fire(this, 'swirl', 'a heavy blow');
      else if (behind) Manpu.fire(this, 'dot', 'hit from behind');
      return r;
    };
    // (downed in co-op: tears; killed in the Playground, against its dummies: X; a real solo death is serious: nothing)
    P.die = function () { const r = die.apply(this, arguments), M = Manpu.st(this); if (M.name) Manpu.end(this); M.at = -99; if (Net.connected) Manpu.fire(this, 'tears', 'downed'); else if (Game.mode === 'playground') Manpu.fire(this, 'ko', 'killed in the Playground'); return r; };
    const rv = Net.revive; Net.revive = function () { const r = rv.apply(this, arguments); const M = Manpu.st(Player); if (M.name) Manpu.end(Player); M.at = -99; Manpu.fire(Player, 'tears', 'revived'); return r; };
    const rc = Net.recv; Net.recv = function (m) { const r = rc.apply(this, arguments); if (m && m.t === 'heal') Manpu.fire(Player, 'heart', 'healed from afar'); return r; };
    const cl = Arcade.cleared; Arcade.cleared = function () { const r = cl.apply(this, arguments); Manpu.fire(Player, 'joy', 'a wave cleared'); return r; };
    const sk = Combat.strike; Combat.strike = function (s) { const r = sk.apply(this, arguments); if (r === 'dodge' && ++Manpu.whiffs >= 3) { Manpu.whiffs = 0; Manpu.fire(Player, 'jito', 'whiffed three times running'); } return r; };
    for (const id in HEROES) { const H = HEROES[id], k = H.onKill; if (!k) continue; H.onKill = function (Pl, e) { const r = k.apply(this, arguments); Manpu.killAt = Time.real; if (e && !Beat.big(e)) Manpu.fire(Pl, 'star', 'a flourish after a kill'); return r; }; } // (the blood flick, the reverse grip, the gun spun: CS-207)
  },
  whiffs: 0, killAt: -99,
};
// (the figure's update, then the shape over it: Player's and Partner's eyes alike)
{ const up = HeroFigure.prototype.update; HeroFigure.prototype.update = function (J, ent) { const r = up.apply(this, arguments); if (DEV_HOST && ent) { Manpu.install(); Manpu.after(this, ent); } return r; }; }
