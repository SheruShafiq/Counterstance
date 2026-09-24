// ─── Counterstance 3D · input (keyboard, mouse-look, gamepad) ───────────────
'use strict';

const Input = {
  keys: new Set(),
  pressed: new Map(),
  released: new Map(),
  mouse: { l: false, r: false, m: false, dx: 0, dy: 0 },
  locked: false,
  pad: null, padPrev: {},
  lastDevice: 'kb',

  MAP: {
    fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA'], right: ['KeyD'],
    camL: ['ArrowLeft'], camR: ['ArrowRight'],
    jump: ['Space'], dash: ['ShiftLeft', 'ShiftRight'], slide: ['KeyC', 'ControlLeft'],
    attack: ['KeyJ'], parry: ['KeyK'], release: ['KeyE', 'KeyL', 'KeyQ'],
    pause: ['Escape', 'KeyP'], retry: ['KeyR'], mute: ['KeyM'], confirm: ['Enter'],
  },

  init(target) {
    const actionsFor = (code) => Object.keys(this.MAP).filter((a) => this.MAP[a].includes(code));
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      this.lastDevice = 'kb';
      if (e.repeat) return;
      this.keys.add(e.code);
      for (const a of actionsFor(e.code)) this.press(a);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      for (const a of actionsFor(e.code)) if (!this.held(a)) this.release(a);
    });
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.l = this.mouse.r = this.mouse.m = false; });
    target.addEventListener('mousedown', (e) => {
      this.lastDevice = 'kb';
      if (!this.locked && Game.state === 'play') this.lock(target);
      if (e.button === 0) { this.mouse.l = true; this.press('attack'); }
      if (e.button === 2) { this.mouse.r = true; this.press('parry'); }
      if (e.button === 1) { this.mouse.m = true; this.press('release'); e.preventDefault(); }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.mouse.l = false; if (!this.held('attack')) this.release('attack'); }
      if (e.button === 2) { this.mouse.r = false; if (!this.held('parry')) this.release('parry'); }
      if (e.button === 1) { this.mouse.m = false; if (!this.held('release')) this.release('release'); }
    });
    window.addEventListener('mousemove', (e) => {
      if (this.locked) { this.mouse.dx += e.movementX || 0; this.mouse.dy += e.movementY || 0; }
    });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === target; });
  },
  lock(target) {
    try { const p = target.requestPointerLock && target.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no pointer lock here: arrow keys still turn the camera */ }
  },
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* fine */ } },
  press(a) { this.pressed.set(a, Time.real); },
  release(a) { this.released.set(a, Time.real); },
  held(a) {
    if (this.MAP[a] && this.MAP[a].some((k) => this.keys.has(k))) return true;
    if (a === 'attack' && this.mouse.l) return true;
    if (a === 'parry' && this.mouse.r) return true;
    if (a === 'release' && this.mouse.m) return true;
    return this.padHeld(a);
  },
  take(a, buffer = 0.12) {
    const t = this.pressed.get(a);
    if (t !== undefined && Time.real - t <= buffer) { this.pressed.delete(a); return true; }
    return false;
  },
  peek(a, buffer = 0.12) { const t = this.pressed.get(a); return t !== undefined && Time.real - t <= buffer; },
  clear() { this.pressed.clear(); this.released.clear(); },
  // movement stick in camera space: x = right, y = forward
  stick() {
    let x = 0, y = 0;
    if (this.MAP.right.some((k) => this.keys.has(k))) x += 1;
    if (this.MAP.left.some((k) => this.keys.has(k))) x -= 1;
    if (this.MAP.fwd.some((k) => this.keys.has(k))) y += 1;
    if (this.MAP.back.some((k) => this.keys.has(k))) y -= 1;
    if (this.pad) {
      const ax = this.pad.axes[0] || 0, ay = this.pad.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.2) { x = ax; y = -ay; }
    }
    const L = Math.hypot(x, y);
    return L > 1 ? [x / L, y / L] : [x, y];
  },
  // camera look delta (radians) consumed per frame
  look(dt) {
    let yaw = -this.mouse.dx * 0.0024, pitch = -this.mouse.dy * 0.002;
    this.mouse.dx = 0; this.mouse.dy = 0;
    if (this.MAP.camL.some((k) => this.keys.has(k))) yaw += 2.6 * dt;
    if (this.MAP.camR.some((k) => this.keys.has(k))) yaw -= 2.6 * dt;
    if (this.pad) {
      const rx = this.pad.axes[2] || 0, ry = this.pad.axes[3] || 0;
      if (Math.abs(rx) > 0.15) yaw -= rx * 3 * dt;
      if (Math.abs(ry) > 0.15) pitch -= ry * 2 * dt;
    }
    return [yaw, pitch];
  },
  // gamepad: A jump · X attack · RB/B parry · Y release · LB/RT dash · LS click slide
  PADMAP: { jump: [0], attack: [2], parry: [5, 1], release: [3], dash: [4, 7], slide: [10, 6], pause: [9], retry: [8] },
  padHeld(a) { if (!this.pad || !this.PADMAP[a]) return false; return this.PADMAP[a].some((i) => this.pad.buttons[i]?.pressed); },
  pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    this.pad = null;
    for (const p of pads) if (p && p.connected) { this.pad = p; break; }
    if (!this.pad) return;
    for (const a in this.PADMAP) {
      const h = this.padHeld(a);
      if (h && !this.padPrev[a]) { this.press(a); this.lastDevice = 'pad'; }
      if (!h && this.padPrev[a] && !this.held(a)) this.release(a);
      this.padPrev[a] = h;
    }
  },
};
