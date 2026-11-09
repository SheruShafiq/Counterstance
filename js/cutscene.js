// ─── Counterstance 3D · cutscenes (a test, 2026-10-01) ──────────────────────
// The user: "I also want to test making cutscenes, for example the prologue of the game, I am very curious how that'd come out."
// A cutscene is a list of shots on one clock: each shot sets the camera (a glide, or a hard cut), and an update function
// moves the actors (the game's own figures, posed with the same channels as the hero) and drives light, sound and text.
// It runs in its own game state ('cutscene'): no input but skip (Esc, or a tap), no HUD. In engine, in real time.
// AGENTS rule 6 keeps gameplay player-driven; story scenes like this one are the exception being tested here.
'use strict';

// One posed figure. pose(p, blend) holds a pose (degrees, PD); clip(c) plays an authored clip.
class CsActor {
  constructor(build, { x = 0, y = 0, z = 0, yaw = 0, scale = 1, rim = '#efe8d8', weapon = 'none', acc = [] } = {}) {
    this.build = BUILD[build]; this.scale = scale; this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.time = 0;
    this.anim = new Animator(); this.J = newJoints();
    this.fig = new Figure(this.build, { rim, weapon, accessories: acc });
    this.pose(A.STANCE, 0.001);
  }
  pose(p, blend = 0.4) { this.anim.setProc((e, out) => copyPose(p, out), blend); this._held = p; }
  clip(c, speed = 1) { this.anim.play(c, speed); }
  update(dt) { this.time += dt; this.anim.update(dt, this); solveRig(this, this.J); this.fig.update(this.J, this); }
  dispose() { this.fig.dispose(); }
}

const Cutscene = {
  cur: null,
  // overlay: letterbox bars, a line of text, and a CSS layer for the baby's first sight (grey, upside down, shaking)
  ui() {
    if (this.el) return this.el;
    const el = document.createElement('div'); el.id = 'cs-ui';
    el.innerHTML = '<div class="cs-bar t"></div><div class="cs-bar b"></div><pre class="cs-boot"></pre><div class="cs-skip">ESC · SKIP</div>';
    const st = document.createElement('style');
    st.textContent = `#cs-ui{position:fixed;inset:0;pointer-events:none;z-index:5;display:none}#cs-ui.on{display:block}
      .cs-bar{position:absolute;left:0;right:0;height:11vh;background:#000;transition:height .6s}.cs-bar.t{top:0}.cs-bar.b{bottom:0}
      .cs-boot{position:absolute;left:6vw;top:16vh;margin:0;color:#f4efe4;font:13px/1.7 "Chivo Mono",Consolas,monospace;letter-spacing:.06em;white-space:pre;text-shadow:0 0 6px rgba(255,255,255,.35)}
      .cs-skip{position:absolute;right:3vw;bottom:3vh;color:rgba(244,239,228,.35);font:11px "Chivo Mono",monospace;letter-spacing:.12em}`;
    document.head.appendChild(st); document.body.appendChild(el); this.el = el; return el;
  },
  play(def) {
    if (this.cur) this.end(true);
    const ui = this.ui(); ui.classList.add('on'); ui.querySelector('.cs-boot').textContent = '';
    const s = { def, t: 0, prev: { state: Game.state, mode: Game.mode }, objs: [], actors: [], shotI: -1, gl: document.getElementById('gl') };
    this.cur = s;
    Game.state = 'cutscene'; Player.visible = false; if (World.rain) World.rain.visible = false;
    Sound.unmuffle(0.2);
    def.build(s, this);
    this.input = (e) => { if (e.code === 'Escape' || e.type === 'touchstart') { e.preventDefault(); this.end(); } };
    addEventListener('keydown', this.input, true); addEventListener('touchstart', this.input, true);
  },
  add(s, obj) { R.scene.add(obj); s.objs.push(obj); return obj; },
  actor(s, build, o) { const a = new CsActor(build, o); s.actors.push(a); return a; },
  tick(dt) {
    const s = this.cur; if (!s) return;
    s.t += dt; Time.real += dt; // (real time passes in a scene too: the heroes' hair, cloth and eyes run on it; frozen, they stood still, 2026-10-18)
    const shots = s.def.shots; let i = 0; while (i + 1 < shots.length && s.t >= shots[i + 1].at) i++;
    const sh = shots[i];
    if (i !== s.shotI) { s.shotI = i; s.shotT0 = s.t; if (sh.enter) sh.enter(s); }
    const u = sh.dur ? clamp01((s.t - sh.at) / sh.dur) : 1;
    const cam = sh.cam(s, u, s.t - sh.at);
    Cam.cine = { menu: true, k: cam.k ?? 3, pos: cam.pos, look: cam.look, fovAdd: cam.fov ?? 0, roll: cam.roll || 0, cut: cam.cut ? 'cs' + i : undefined };
    Cam.update(dt, null);
    s.def.update(s, s.t, dt);
    for (const a of s.actors) a.update(dt);
    FX.update(dt, dt); FX.realTick(dt);
    if (s.t >= s.def.length) this.end();
  },
  end(quiet) {
    const s = this.cur; if (!s) return; this.cur = null;
    removeEventListener('keydown', this.input, true); removeEventListener('touchstart', this.input, true);
    for (const a of s.actors) a.dispose(); for (const o of s.objs) R.scene.remove(o);
    if (s.def.cleanup) s.def.cleanup(s);
    s.gl.style.filter = ''; s.gl.style.transform = '';
    this.el.classList.remove('on');
    Cam.cine = null; Player.visible = true; if (World.rain) World.rain.visible = !(World.layout && World.layout.kind === 'campaign');
    if (!quiet) { if (s.prev.mode === 'playground') { Game.state = 'play'; } else { Game.state = s.prev.state === 'cutscene' ? 'title' : s.prev.state; } }
  },
};

// ── The prologue: a birth (Storyboard.md, "Opening Montage · Birth") ─────────
// The room is built far above the city (y 400), closed, so nothing outside shows.
const CS_BIRTH = {
  length: 27,
  build(s, C) {
    const O = (s.O = new V3(0, 400, 0));
    const box = (w, h, d, color, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })); m.position.set(O.x + x, O.y + y, O.z + z); return C.add(s, m); };
    const room = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 9), new THREE.MeshBasicMaterial({ color: '#07060a', side: THREE.BackSide })); room.position.set(O.x, O.y + 2, O.z); C.add(s, room);
    box(9, 0.02, 9, '#0d0b10', 0, 0.001, 0); // the floor
    box(2.2, 0.08, 0.06, '#ffb060', -1.2, 3.2, -4.45); box(0.06, 1.4, 0.06, '#ff8a3a', 3.6, 2.2, -4.45); // a strip of light, a neon tube through a gap
    box(2.0, 0.5, 0.8, '#121016', -0.6, 0.25, 0); // the bench she sits on
    // the hatch: a pod beside her, a cable into her, amber seams that pulse
    const pod = new THREE.Group(); pod.position.set(O.x + 1.0, O.y + 0.55, O.z + 0.15); C.add(s, pod);
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.55, 6, 14), new THREE.MeshBasicMaterial({ color: '#1a1820' })); shell.rotation.z = Math.PI / 2; pod.add(shell);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffb060' })); seam.rotation.y = Math.PI / 2; seam.position.x = 0.12; pod.add(seam);
    const lid = new THREE.Group(); lid.position.set(0, 0.32, 0); pod.add(lid);
    const lidM = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.9, 16, 1, true, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#24212c', side: THREE.DoubleSide })); lidM.rotation.z = Math.PI / 2; lidM.position.y = -0.32; lid.add(lidM);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); pod.add(glow);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), new THREE.MeshBasicMaterial({ color: '#2a2630' })); cable.rotation.z = Math.PI / 2 - 0.25; cable.position.set(O.x + 0.4, O.y + 0.75, O.z + 0.15); C.add(s, cable);
    Object.assign(s, { pod, seam, lid, glow });
    // the mother, sitting back on the bench; the father behind her, a hand on her shoulder; the baby, waiting in the pod
    s.mom = C.actor(s, 'player', { x: O.x - 0.6, y: O.y + 0.05, z: O.z - 0.05, yaw: Math.PI / 2 + 0.2, rim: '#ffd9c0' });
    s.dad = C.actor(s, 'ronin', { x: O.x - 0.9, y: O.y, z: O.z - 0.9, yaw: Math.PI / 2 + 0.5, rim: '#cfe0ff' });
    s.baby = C.actor(s, 'player', { x: O.x + 1.0, y: O.y + 0.35, z: O.z + 0.15, yaw: -Math.PI / 2, scale: 0.3, rim: '#ffe8d0' });
    s.mom.pose(PD({ hy: -0.5, lean: -24, hdP: 8, rR: 0.32, aR: 40, yR: -0.2, rL: 0.3, aL: -30, yL: -0.25, fRx: 0.16, fRz: 0.5, fLx: -0.16, fLz: 0.45 }), 0.001);
    s.dad.pose(PD({ hy: -0.02, lean: 10, hdP: 22, rR: 0.42, aR: 10, yR: 0.05, rL: 0.22, aL: -20, yL: -0.3, fRx: 0.14, fRz: 0.1, fLx: -0.14, fLz: -0.1 }), 0.001);
    s.baby.pose(PD({ hy: -0.55, lean: 50, hdP: 30, rR: 0.15, aR: 30, yR: 0.1, rL: 0.15, aL: -30, yL: 0.1, fRx: 0.1, fRz: 0.3, fLx: -0.1, fLz: 0.3 }), 0.001);
    s.baby.fig.setVisible(false);
    Sound.setAmbience && Sound.setAmbience(0.2);
  },
  shots: [
    { at: 0, dur: 1.6, cam: (s) => ({ pos: new V3(s.O.x - 2.0, s.O.y + 1.25, s.O.z + 2.6), look: new V3(s.O.x + 0.1, s.O.y + 0.8, s.O.z), cut: true, k: 1 }) },
    { at: 1.6, dur: 5, cam: (s, u) => ({ pos: new V3(s.O.x - 2.0 + u * 0.5, s.O.y + 1.25, s.O.z + 2.6 - u * 0.5), look: new V3(s.O.x + 0.1, s.O.y + 0.8, s.O.z), k: 1.2, fov: -6 }) }, // wide: the three of them and the pod; a slow push
    { at: 6.6, dur: 3.2, cam: (s, u) => ({ pos: new V3(s.O.x + 1.6 - 0.2 * u, s.O.y + 1.45, s.O.z + 2.3 - 0.3 * u), look: new V3(s.O.x + 1.0, s.O.y + 0.6, s.O.z + 0.15), cut: true, k: 2, fov: -10 }) }, // close on the hatch
    { at: 9.8, dur: 4.2, cam: (s, u) => ({ pos: new V3(s.O.x + 1.3 - u * 0.3, s.O.y + 1.45, s.O.z + 1.5), look: new V3(s.O.x - 0.5, s.O.y + 1.3, s.O.z - 0.5), cut: true, k: 1.5, fov: -4 }) }, // the parents, the baby lifted
    { at: 14, dur: 9, cam: (s) => { const D = s.dad.J, M = s.mom.J; return { pos: new V3(D.neck.x + D.cF.x * 0.6, D.neck.y - 0.45, D.neck.z + D.cF.z * 0.6), look: new V3((D.head.x + M.head.x) / 2, (D.head.y + M.head.y) / 2 + 0.05, (D.head.z + M.head.z) / 2), cut: true, k: 6, fov: 14 }; } }, // the baby's eyes: in his arms, looking up at both of them
    { at: 23, dur: 4, cam: (s) => ({ pos: new V3(s.O.x, s.O.y + 1.5, s.O.z + 3), look: new V3(s.O.x, s.O.y + 1, s.O.z), k: 1 }) },
  ],
  update(s, t, dt) {
    const O = s.O, beat = (k) => Math.floor(t * 1.15) !== Math.floor((t - dt) * 1.15);
    FX.keyLight(O.x - 0.4, O.y + 2.6, O.z + 1.2, 0.9, '#ffb060'); // the room's one warm light, over them
    if (t < 6.6 && beat()) Sound.heartbeat ? Sound.heartbeat(0.5) : Sound.kneeLand(0.05); // a heartbeat: hers
    s.seam.material.color.set(mixHex('#7a4a20', '#ffd27a', 0.5 + 0.5 * Math.sin(t * (t < 8 ? 3 : 9)))); // the seams pulse, faster near the end
    if (t > 6.6 && t < 9.8) { // the hatch: a countdown, a hiss, the lid swings
      if (!s.hissed && t > 8.0) { s.hissed = true; Sound.say('podHiss'); for (let i = 0; i < 12; i++) FX.dust(s.pod.position.x + crand(-0.3, 0.3), s.pod.position.y + 0.3, s.pod.position.z + crand(-0.2, 0.2), 1, { speed: 1.5, up: 1.2, color: '#d8d0c8' }); }
      if (t > 8.0) { const k = Ease.outCubic(clamp01((t - 8.0) / 1.2)); s.lid.rotation.x = 1.9 * k; /* it swings away from us */ s.glow.material.opacity = 0.9 * k; FX.keyLight(s.pod.position.x, s.pod.position.y + 0.6, s.pod.position.z, 1.6 * k, '#ffd9a0'); }
      if (!s.shown && t > 8.9) { s.shown = true; s.baby.fig.setVisible(true); Sound.mercyRelease(); }
    }
    if (t >= 9.8 && t < 14) { // the father lifts the baby; the mother leans in; then up, to the light
      const lift = Ease.inOutSine(clamp01((t - 10.2) / 1.6)), up = Ease.outBack(clamp01((t - 12.2) / 0.8));
      if (!s.lifted && t > 10.2) { s.lifted = true; s.dad.pose(PD({ hy: -0.08, lean: 24, hdP: 30, rR: 0.36, aR: 0, yR: 0.05, rL: 0.36, aL: 0, yL: 0.05, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: -0.1 }), 0.6); s.mom.pose(PD({ hy: -0.45, lean: 18, hdP: 20, rR: 0.4, aR: 20, yR: 0.1, rL: 0.4, aL: -20, yL: 0.1, fRx: 0.16, fRz: 0.5, fLx: -0.16, fLz: 0.45 }), 0.8); }
      if (!s.raised && t > 12.2) { s.raised = true; s.dad.pose(PD({ hy: 0.02, lean: -6, hdP: -24, rR: 0.12, aR: 0, yR: 0.55, rL: 0.12, aL: 0, yL: 0.55, fRx: 0.16, fRz: 0.1, fLx: -0.16, fLz: -0.1 }), 0.5); Sound.abilityRevive && Sound.abilityRevive(); }
      const dJ = s.dad.J, hx = (dJ.haR.x + dJ.haL.x) / 2, hy = (dJ.haR.y + dJ.haL.y) / 2, hz = (dJ.haR.z + dJ.haL.z) / 2;
      s.baby.x = lerp(s.pod.position.x, hx, lift); s.baby.z = lerp(s.pod.position.z, hz, lift); s.baby.y = lerp(s.pod.position.y - 0.2, hy - 0.25, lift);
      s.baby.yaw = Math.atan2(s.dad.x - s.baby.x, s.dad.z - s.baby.z);
      if (up > 0 && cchance(dt * 20)) FX.ember(hx + crand(-0.4, 0.4), hy + crand(-0.2, 0.4), hz + crand(-0.4, 0.4), { vy: crand(0.3, 1), life: crand(0.6, 1.4), color: '#ffe2b0' });
    }
    if (t >= 14 && t < 23) { // the baby's first sight: the implant starting up. Grey, upside down, shaking; the controls (later) reversed
      const gl = s.gl, k = clamp01((t - 14) / 0.4), sh = (1 - clamp01((t - 20) / 3)) * 6;
      gl.style.filter = `grayscale(1) contrast(${1.35 + 0.4 * Math.sin(t * 7)}) brightness(${0.9 + 0.9 * k}) blur(${(1 - clamp01((t - 14) / 5)) * 3}px)`;
      { const bh = s.baby.J.head; FX.keyLight(bh.x, bh.y + 0.3, bh.z, 2.4, '#fff4e8'); } // the light from the open hatch on their faces
      s.baby.fig.setVisible(false); // we are the baby: the camera sits in its head
      gl.style.transform = `rotate(180deg) translate(${crand(-sh, sh)}px, ${crand(-sh, sh)}px)`;
      const dJ = s.dad.J; s.baby.x = (dJ.haR.x + dJ.haL.x) / 2; s.baby.y = (dJ.haR.y + dJ.haL.y) / 2 - 0.25; s.baby.z = (dJ.haR.z + dJ.haL.z) / 2;
      if (!s.down && t > 14) { s.down = true; s.dad.pose(PD({ hy: -0.06, lean: 34, hdP: 40, rR: 0.3, aR: 0, yR: -0.05, rL: 0.3, aL: 0, yL: -0.05, fRx: 0.16, fRz: 0.25, fLx: -0.16, fLz: -0.1 }), 0.4); s.mom.pose(PD({ hy: -0.2, lean: 30, hdP: 34, rR: 0.3, aR: 40, yR: 0, rL: 0.3, aL: -40, yL: 0, fRx: 0.16, fRz: 0.3, fLx: -0.16, fLz: 0.1 }), 0.8); s.mom.x = s.O.x + 0.1; s.mom.z = s.O.z + 0.4; }
      const lines = ['NEURAL IMPLANT · FIRMWARE 1.0.0', 'SIGNATURE · TOMBAUGH REGIONAL · VALID', 'MOTOR CONTROL ········ CALIBRATING', 'VISION ··············· ▓▓▓▓░░░░', 'HEARING ·············· OK', 'KNOWLEDGE BANK ······· 0.0000001 %', '', 'HELLO.'];
      const n = Math.min(lines.length, Math.floor((t - 14.6) / 0.85) + 1);
      if (n > (s.nLines || 0)) { s.nLines = n; Sound.abilityTick && Sound.abilityTick(n); }
      this._boot(lines.slice(0, Math.max(0, n)).join('\n'));
    }
    if (t >= 23 && !s.ended) { s.ended = true; s.gl.style.filter = 'brightness(0)'; s.gl.style.transform = ''; this._boot('\n\n\n          (the first playable moment would start here)'); }
  },
  _boot(txt) { const el = Cutscene.el && Cutscene.el.querySelector('.cs-boot'); if (el && el.textContent !== txt) el.textContent = txt; },
  cleanup() { Cutscene.el.querySelector('.cs-boot').textContent = ''; },
};

// ── The talk test (CS-190, 2026-10-18): Vee and Clyde in a short exchange, what they feel carried by the eyes and the body over the
// text. The user: "for a prototype, have a cutscene like conversation between CLyd and Vee and have their expressions conveyed through
// their eyes and body animation on top of the text conversations". The lines are a test script, not the story (the story is co-written,
// docs/STORY.md): an everyday exchange after sparring, built to walk through every expression (calm, focus, hurt, dark, shock, the glint
// and the glare). The Playground's pause: Talk test (localhost).
class CsHero { // one of the heroes as the game draws them (dress.js), held in conversational poses, the eyes driven by the scene
  constructor(h, { x = 0, y = 0, z = 0, yaw = 0 } = {}) {
    const H = HEROES[h]; this.def = H; this.build = H.build; this.scale = 1; this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.time = 0;
    this.anim = new Animator(); this.J = newJoints(); this.standTall = 1; this.tp = copyPose(TALK_POSE.rest); this.cp = copyPose(this.tp); this.ks = 7; this.speakK = 0; this.laugh = 0; this.trem = 0;
    this.fig = new HeroFigure(H.build, H.look, { rim: H.rim, weapon: 'katana', accessories: ['headband'] });
    this.anim.setProc((e, out) => talkPose(e, out), 0.001);
  }
  pose(p, ks = 7) { this.tp = p; this.ks = ks; }
  update(dt) { this.dt = dt; this.time += dt; this.anim.update(dt, this); solveRig(this, this.J); this.fig.update(this.J, this); for (const w of this.fig.weaponParts) w.g.visible = false; } // (no blades in a talk)
  dispose() { this.fig.setVisible(false); this.fig.dispose(); }
}
// their poses (hands from the neck: r out, a round from ahead toward the right, y up; the left hand's angles mirrored)
const TALK_POSE = {
  rest: PD({ hy: 0, lean: 2, hdP: 2, rR: 0.23, aR: 82, yR: -0.53, rL: 0.23, aL: -82, yL: -0.54, grip: 0, fRx: 0.13, fRz: 0.03, fLx: -0.13, fLz: -0.05 }),
  read: PD({ hy: 0, lean: 6, hdP: 22, rR: 0.23, aR: 80, yR: -0.53, rL: 0.26, aL: -6, yL: -0.27, eL: -30, grip: 0, fRx: 0.13, fRz: 0.03, fLx: -0.13, fLz: -0.05 }), // his console up to read
  chin: PD({ hy: 0.01, lean: -2, hdP: -8, hx: 0.02, roll: -3, rR: 0.28, aR: 112, yR: -0.42, eR: 40, rL: 0.23, aL: -80, yL: -0.53, grip: 0, fRx: 0.15, fRz: 0.06, fLx: -0.12, fLz: -0.08 }), // chin up, a hand on the hip
  shrug: PD({ hy: 0.015, lean: -2, hdP: -4, hdY: 6, sR: 0.03, sL: 0.03, rR: 0.33, aR: 52, yR: -0.34, rL: 0.33, aL: -52, yL: -0.34, grip: 0, fRx: 0.13, fRz: 0.03, fLx: -0.13, fLz: -0.05 }),
  point: PD({ hy: 0, lean: 8, hdP: -2, cYaw: -10, rR: 0.56, aR: 6, yR: -0.1, rL: 0.24, aL: -84, yL: -0.52, grip: 0, fRx: 0.13, fRz: 0.12, fLx: -0.13, fLz: -0.08 }),
  chest: PD({ hy: -0.01, lean: -8, hdP: -6, roll: 2, rR: 0.15, aR: -28, yR: -0.13, rL: 0.24, aL: -84, yL: -0.52, grip: 0, fRx: 0.13, fRz: -0.04, fLx: -0.13, fLz: -0.12 }), // a hand to the heart: "ouch"
  cross: PD({ hy: 0, lean: -3, hdP: -3, hx: -0.02, roll: 2, rR: 0.2, aR: -32, yR: -0.27, rL: 0.2, aL: 32, yL: -0.3, grip: 0, fRx: 0.12, fRz: 0.02, fLx: -0.15, fLz: 0.04 }), // arms crossed
  down: PD({ hy: -0.02, lean: 10, hdP: 28, rR: 0.22, aR: 84, yR: -0.55, rL: 0.22, aL: -84, yL: -0.55, grip: 0, fRx: 0.15, fRz: 0.04, fLx: -0.15, fLz: -0.06 }), // head down: the eyes going dark
  back: PD({ hy: 0.01, hz: -0.07, lean: -12, hdP: -10, rR: 0.3, aR: 38, yR: -0.3, rL: 0.3, aL: -38, yL: -0.3, grip: 0, fRx: 0.13, fRz: -0.12, fLx: -0.13, fLz: 0.06 }), // a step back, the hands up
  ready: PD({ hy: -0.12, lean: 16, hdP: -10, yaw: -14, cYaw: 6, rR: 0.34, aR: 24, yR: -0.22, rL: 0.3, aL: -14, yL: -0.3, eL: 20, grip: 0, fRx: 0.17, fRz: 0.24, fLx: -0.18, fLz: -0.22 }), // squared up
};
function talkPose(e, out) { // eases to the held pose, and lives on top of it: the breath, the head with the voice, a laugh, a tremble
  const dt = Math.min(0.05, e.dt || 0.016), k = 1 - Math.exp(-dt * e.ks), t = e.time;
  for (const c of CHANNELS) e.cp[c] += (e.tp[c] - e.cp[c]) * k;
  copyPose(e.cp, out);
  const br = Math.sin(t * 1.7); out.hy += br * 0.006; out.lean -= br * 0.01; out.hdP -= br * 0.008;
  if (e.speakK > 0.01) { out.hdP += Math.sin(t * 8.5) * 0.035 * e.speakK; out.hdY += Math.sin(t * 3.1) * 0.04 * e.speakK; }
  if (e.laugh > 0.01) { const b = Math.abs(Math.sin(t * 13)) * e.laugh; out.hy += b * 0.012; out.hdP -= 0.06 * e.laugh + b * 0.03; out.sR = (out.sR || 0) + b * 0.012; out.sL = (out.sL || 0) + b * 0.012; }
  if (e.trem > 0.01) { out.hz += Math.sin(t * 57) * 0.006 * e.trem; out.hdY += Math.sin(t * 41) * 0.03 * e.trem; }
  return out;
}
// the exchange: who speaks, the line, then for each of them [the eyes, the pose, (a laugh), (a tremble)], the shot, how long it holds
const TALK_LINES = [
  { who: null, text: '', v: ['calm', 'rest'], c: ['calm', 'read'], shot: 'two', len: 2.4 },
  { who: 'v', text: 'Again.', v: ['focus', 'chin'], c: ['calm', 'read'], shot: 'otsV', len: 1.8 },
  { who: 'c', text: "That's what you said four rounds ago.", v: ['focus', 'chin'], c: ['calm', 'shrug'], shot: 'medC', glance: 'c' },
  { who: 'v', text: 'And you lost all four.', v: ['focus', 'point'], c: ['calm', 'rest'], shot: 'medV' },
  { who: 'c', text: 'Ouch.', v: ['calm', 'chin', 0.7], c: ['hurt', 'chest'], shot: 'medC', len: 1.8 },
  { who: 'c', text: 'Fine. One more. If I win, you cook tonight.', v: ['calm', 'chin'], c: ['focus', 'point'], shot: 'otsC' },
  { who: 'v', text: "You've never won.", v: ['calm', 'cross', 0.5], c: ['focus', 'rest'], shot: 'otsV' },
  { who: 'c', text: "Tonight's different.", v: ['calm', 'cross'], c: ['dark', 'down'], shot: 'closeC', len: 2.6, ks: 3 },
  { who: 'v', text: 'Since when can you—', v: ['shock', 'back', 0, 1], c: ['dark', 'down'], shot: 'closeV', len: 1.7, ks: 14 },
  { who: null, text: '', v: ['shock', 'back', 0, 1], c: ['rage', 'ready'], shot: 'eyesC', len: 0.8, glint: 'c', ks: 16 },
  { who: 'c', text: 'Since now.', v: ['focus', 'ready'], c: ['rage', 'ready'], shot: 'two', len: 1.9 },
  { who: 'v', text: "...I'm still not cooking.", v: ['calm', 'cross', 0.6], c: ['calm', 'rest', 0.8], shot: 'otsV', len: 2.6 },
  { who: null, text: '', v: ['calm', 'cross', 0.3], c: ['calm', 'rest', 0.3], shot: 'two', len: 1.6 },
];
const CS_TALK = (() => {
  let at = 0; const beats = TALK_LINES.map((L) => { const len = L.len || Math.max(1.8, L.text.length * 0.055 + 1.1), b = { ...L, at, len }; at += len; return b; });
  // the shots, from where they stand: a two-shot from the side, over a shoulder onto the speaker, a close-up, and the eyes
  const head = (a) => a.fig.headM.getWorldPosition(new V3()), shot = (s, kind, u) => {
    const V = head(s.v), C = head(s.c), F = s.F, mid = V.clone().add(C).multiplyScalar(0.5);
    const ots = (A, B) => ({ pos: B.clone().addScaledVector(A.clone().sub(B).normalize(), -1.1).addScaledVector(F, 0.6).add(new V3(0, 0.1, 0)), look: A.clone().add(new V3(0, -0.04, 0)), fov: -14 + u * -1.5 });
    const close = (A, B, k = 0.9) => { const d = B.clone().sub(A).normalize(); return { pos: A.clone().addScaledVector(d, k).addScaledVector(F, 0.32 - u * 0.04).add(new V3(0, 0.02, 0)), look: A.clone().add(new V3(0, -0.02, 0)), fov: -22 }; };
    if (kind === 'two') return { pos: mid.clone().addScaledVector(F, 3.3 - u * 0.25).add(new V3(0, -0.15, 0)), look: mid.clone().add(new V3(0, -0.35, 0)), fov: -8 };
    // (waist up, from the side and a little ahead: where a gesture reads)
    if (kind === 'medV' || kind === 'medC') { const A = kind === 'medV' ? V : C, B = kind === 'medV' ? C : V, d = B.clone().sub(A).normalize(); return { pos: A.clone().addScaledVector(d, 0.7).addScaledVector(F, 1.7 - u * 0.08).add(new V3(0, -0.25, 0)), look: A.clone().addScaledVector(d, 0.12).add(new V3(0, -0.4, 0)), fov: -12 }; }
    if (kind === 'otsV') return ots(V, C); if (kind === 'otsC') return ots(C, V);
    if (kind === 'closeV') return close(V, C); if (kind === 'closeC') return close(C, V);
    return close(C, V, 0.55); // the eyes: an insert, closer
  };
  return {
    length: at + 0.2, beats,
    build(s, C) {
      const P = Player, F = (s.F = new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw))), Rt = new V3(Math.cos(P.yaw), 0, -Math.sin(P.yaw)), yV = Math.atan2(Rt.x, Rt.z);
      s.v = new CsHero('vee', { x: P.x - Rt.x * 0.8, y: P.y, z: P.z - Rt.z * 0.8, yaw: yV }); s.c = new CsHero('clyde', { x: P.x + Rt.x * 0.8, y: P.y, z: P.z + Rt.z * 0.8, yaw: yV + Math.PI });
      s.actors.push(s.v, s.c); s.beat = -1;
      const el = C.el.querySelector('.cs-talk') || (() => { const d = document.createElement('div'); d.className = 'cs-talk'; d.innerHTML = '<div class="who"></div><div class="line"></div>'; C.el.appendChild(d); const st = document.createElement('style');
        st.textContent = `.cs-talk{position:absolute;left:0;right:0;bottom:1.6vh;text-align:center;font-family:${RJ};color:#f4efe4;opacity:0;transition:opacity .2s}.cs-talk.on{opacity:1}
          .cs-talk .who{font-weight:600;font-size:max(11px,1.35vh);letter-spacing:.32em;margin-bottom:.5vh;opacity:.75}.cs-talk .line{font-weight:500;font-size:max(16px,2.9vh);letter-spacing:.03em;min-height:1.2em}`; document.head.appendChild(st); return d; })();
      s.talk = el;
    },
    shots: beats.map((b) => ({ at: b.at, dur: b.len, cam: (s, u) => ({ ...shot(s, b.shot, u), cut: true, k: 4 }) })),
    update(s, t) {
      let i = 0; while (i + 1 < beats.length && t >= beats[i + 1].at) i++; const b = beats[i], u = t - b.at;
      if (i !== s.beat) { s.beat = i;
        for (const [k, a] of [['v', s.v], ['c', s.c]]) { const [say, pose, laugh = 0, trem = 0] = b[k]; a.eyeSay = say; a.pose(TALK_POSE[pose], b.ks || 7); a.laugh = laugh; a.trem = trem; }
        if (b.glint) s[b.glint].eyeGlint = true;
        s.talk.querySelector('.who').textContent = b.who ? (b.who === 'v' ? 'VEE' : 'CLYDE') : ''; s.talk.querySelector('.who').style.color = b.who ? SUIT_WHITE[b.who === 'v' ? 'vee' : 'clyde'] : '';
        s.talk.classList.toggle('on', !!b.who);
      }
      if (b.who) { const n = Math.min(b.text.length, Math.floor(u * 42)), L = s.talk.querySelector('.line'), txt = b.text.slice(0, n); if (L.textContent !== txt) L.textContent = txt; }
      for (const [k, a, o] of [['v', s.v, s.c], ['c', s.c, s.v]]) {
        a.speakK = damp(a.speakK, b.who === k && u < b.text.length / 42 + 0.25 ? 1 : 0, 10, 1 / 60);
        const h = head(o); a.eyeAt = b.glance === k && u < 0.9 ? { x: h.x + s.F.x * 1.5, y: h.y + 0.1, z: h.z + s.F.z * 1.5 } : h; // (looking at each other; a glance away on "four rounds ago")
      }
    },
    cleanup(s) { s.talk.classList.remove('on'); s.talk.querySelector('.line').textContent = ''; },
  };
})();
