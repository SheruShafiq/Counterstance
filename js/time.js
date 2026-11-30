// ─── Counterstance 3D · time: hit-stop, slow motion, ambient scale ──────────
'use strict';

const Time = {
  real: 0, game: 0,
  hitstop: 0,          // seconds of real time where the sim is frozen
  slow: 1,             // transient slow-mo multiplier
  slowHold: 0, slowRecover: 0.2, slowFrom: 1, slowT: 0,
  ambient: 1, ambientTarget: 1, // gather only — Flow runs at full speed
  // Co-op (GDD pillar 8, 4.8): time effects are solo-only. The world is shared, so it never slows or
  // stops; a hit-stop becomes LOCAL: your hero and the enemies in the exchange hold (game.js, net.js),
  // with the camera and sound doing the rest. Slow motion and the gather's slowing are simply off.
  // A partner on another machine only: the stand-in (bot.js, a frame in this page) is no second clock, so a solo player beside it keeps
  // every solo effect (HQ, 2026-10-29: "A solo human with a bot beside them is solo")
  get coop() { return typeof Net !== 'undefined' && Net.connected && !Net.local; },
  // host: in the stand-in's own game, the player's Time and Game (bot.js): it runs on their clock, held through their hit-stop, Counter and
  // pause, slowed with their slow motion
  host: null,
  held: false, // the parry's teach (parryteach.js): solo, the world stopped before the press, until the press
  // bullet time's other half: seconds left (real) of the hero running on the real clock while the world is slowed (game.js tick). A lease:
  // a move renews it while it wants it (Clyde's PULL), so one cut short (he's hit, the hero changed) can't leave him on his own clock
  heroOwn: 0,
  // the Playground Lab's slow motion (playground.js PG.cycleSlow, ?slice=club): a steady 1, 0.5 or 0.25 under everything else. Time.reset()
  // leaves it be, so a new station keeps the chosen speed; it goes back to 1 once you leave the Playground (update, below)
  labScale: 1,
  get ownClock() { return this.heroOwn > 0 && !this.coop && !this.host; },
  get scale() { if (this.held) return 0; const h = this.host; if (h) return h.G.state === 'paused' || (h.G.release && !h.T.coop) ? 0 : h.T.scale; if (this.coop) return 1; return this.hitstop > 1e-6 ? 0 : this.slow * this.ambient * (this.labScale || 1); },
  // cap: the most this stop may be after Settings → Hit-stop scales it (rule 2: a parry's never passes 55 ms, whatever the slider says; at
  // 1.5 a heavy parry had stood 82 ms, found 2026-10-13). Only a parry is capped: a kill or a landing holds longer (Q139, settled 2026-10-19, FB-1014)
  freeze(sec, cap = Infinity) {
    sec = Math.min(sec * Settings.get('hitstop'), cap); if (sec <= 0) return;
    this.hitstop = Math.max(this.hitstop, sec);
    if (this.coop && sec > 0) for (const e of Enemies.list) if (e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 4) e.freezeFor(sec); // the enemy in the exchange holds with you
  },
  slowmo(scale, hold, recover) {
    if (this.coop) return;
    if (scale > this.slow && this.slowT < this.slowRecover) return; // don't override deeper slow
    this.slow = scale; this.slowFrom = scale; this.slowHold = hold; this.slowRecover = recover; this.slowT = 0;
  },
  update(dtReal) {
    this.real += dtReal;
    if (this.labScale !== 1 && typeof Game !== 'undefined' && (Game.mode !== 'playground' || Game.state === 'title')) this.labScale = 1; // (out of the Playground: full speed again)
    if (this.held) return; // (the teach's stop holds every timer too: a hit-stop or a slow-mo resumes where it was)
    if (this.hitstop > 1e-6) { this.hitstop -= dtReal; return; } // (a freeze's last float dust is no frame: 1e-17 left held the sim one frame more in one run than the next, 2026-10-17, the determinism check)
    this.hitstop = 0; // (and the dust cleared: left at 3e-14 it stayed until the next freeze, and every 'hitstop <= 0' (a pending blow's grace, the Wall's end, the dodge's timers) waited on it; a blow after a death in the Playground never landed, 2026-10-21)
    if (this.slowHold > 0) this.slowHold -= dtReal;
    else if (this.slow < 1) {
      this.slowT += dtReal;
      this.slow = lerp(this.slowFrom, 1, Ease.inOutSine(clamp01(this.slowT / this.slowRecover)));
    }
    this.ambient = damp(this.ambient, this.ambientTarget, 8, dtReal);
    if (this.heroOwn > 0) this.heroOwn = Math.max(0, this.heroOwn - dtReal);
  },
  reset() { this.heroOwn = 0; this.held = false; this.hitstop = 0; this.slow = 1; this.slowHold = 0; this.ambient = 1; this.ambientTarget = 1; },
};
