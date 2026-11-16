// Keyboard + mouse with per-frame edges and short input buffering.
const BINDS = {
  fwd: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  jump: ['Space'], sprint: ['ShiftLeft', 'ShiftRight'], slide: ['KeyC'],
  attack: ['Mouse0', 'KeyJ'], parry: ['Mouse2', 'KeyK'],
  use: ['KeyE'], swap: ['KeyQ', 'Tab'], counter: ['KeyF'], mend: ['KeyR'],
  one: ['Digit1'], two: ['Digit2'],
};

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.edge = new Set();
    this.stamp = {};         // action -> time of last press, for buffering
    this.mx = 0; this.my = 0;
    this.locked = false;
    this.enabled = true;
    this.sens = 0.0023;
    this.now = 0;
    this.onLockChange = null;

    addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      this._down(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    canvas.addEventListener('mousedown', (e) => {
      if (!this.locked) this.lock();
      this._down('Mouse' + e.button);
    });
    addEventListener('mouseup', (e) => this.keys.delete('Mouse' + e.button));
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (this.locked) { this.mx += e.movementX; this.my += e.movementY; }
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === canvas;
      if (!this.locked) this.keys.clear();
      this.onLockChange && this.onLockChange(this.locked);
    });
    addEventListener('blur', () => this.keys.clear());
  }
  lock() {
    try {
      const p = this.canvas.requestPointerLock({ unadjustedMovement: true });
      if (p && p.catch) p.catch(() => { try { this.canvas.requestPointerLock(); } catch (_) {} });
    } catch (_) { try { this.canvas.requestPointerLock(); } catch (__) {} }
  }
  _down(code) {
    this.keys.add(code);
    this.edge.add(code);
    for (const a in BINDS) if (BINDS[a].includes(code)) this.stamp[a] = this.now;
  }
  // is the action held
  held(a) { if (!this.enabled) return false; for (const c of BINDS[a]) if (this.keys.has(c)) return true; return false; }
  // was it pressed this frame
  hit(a) { if (!this.enabled) return false; for (const c of BINDS[a]) if (this.edge.has(c)) return true; return false; }
  // pressed within the last `win` seconds and not yet consumed
  buffered(a, win = 0.16) {
    if (!this.enabled) return false;
    const t = this.stamp[a];
    return t !== undefined && this.now - t <= win;
  }
  consume(a) { this.stamp[a] = undefined; }
  any() { return this.edge.size > 0; }
  // synthetic press, used by tests and the debug console
  press(a) { this._down(BINDS[a][0]); }
  release(a) { this.keys.delete(BINDS[a][0]); }
  endFrame(dt) {
    this.edge.clear();
    this.mx = 0; this.my = 0;
    this.now += dt;
  }
}
