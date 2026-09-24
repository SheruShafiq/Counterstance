// ─── Counterstance 3D · time: hit-stop, slow motion, ambient scale ──────────
'use strict';

const Time = {
  real: 0, game: 0,
  hitstop: 0,          // seconds of real time where the sim is frozen
  slow: 1,             // transient slow-mo multiplier
  slowHold: 0, slowRecover: 0.2, slowFrom: 1, slowT: 0,
  ambient: 1, ambientTarget: 1, // gather only — Flow runs at full speed
  get scale() { return this.hitstop > 0 ? 0 : this.slow * this.ambient; },
  freeze(sec) { this.hitstop = Math.max(this.hitstop, sec); },
  slowmo(scale, hold, recover) {
    if (scale > this.slow && this.slowT < this.slowRecover) return; // don't override deeper slow
    this.slow = scale; this.slowFrom = scale; this.slowHold = hold; this.slowRecover = recover; this.slowT = 0;
  },
  update(dtReal) {
    this.real += dtReal;
    if (this.hitstop > 0) { this.hitstop -= dtReal; return; }
    if (this.slowHold > 0) this.slowHold -= dtReal;
    else if (this.slow < 1) {
      this.slowT += dtReal;
      this.slow = lerp(this.slowFrom, 1, Ease.inOutSine(clamp01(this.slowT / this.slowRecover)));
    }
    this.ambient = damp(this.ambient, this.ambientTarget, 8, dtReal);
  },
  reset() { this.hitstop = 0; this.slow = 1; this.slowHold = 0; this.ambient = 1; this.ambientTarget = 1; },
};
