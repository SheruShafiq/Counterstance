// ─── Counterstance · the serious beats (CS-239, 2026-10-19) ─────────────────
// One signal for the moments the Combat Gods films answer (the user, FB-1001: "Combat gods should be used more as a reference for combat
// and I like serious combat moments. Not casual little fight here and there"): a full charge, the Counter's charge and its strike, a heavy
// parry on a streak of 5+, a boss's or a heavy's kill. Never an ordinary mob fight. Beat.fire names the moment once; whatever answers it
// (the films' charge beats, their sounds, the eyes' accent: FB-997) listens through Beat.listen, with no hooks of its own in the files
// that own the moves, so the serious moments are decided in one place (HQ, 2026-10-19).
//   kinds: charge (a held charge reaching its full: level 3, the gold; o.src says which) · gather (the Counter's charge begins; o.form)
//          · counter (the Counter strikes) · catch (a heavy parry on a streak of 5+, pressed or carried by the Wall: rule 1, one path)
//          · kill (a boss's, an elite's or a brute's kill; o.e the body)
'use strict';

const Beat = {
  fns: [],
  listen(fn) { this.fns.push(fn); return fn; },
  fire(kind, P = Player, o = {}) {
    if (typeof Net !== 'undefined' && (Net.silent || Net.replaying)) return null; // (a partner's moment arrives as their effects, never as ours)
    const b = P.beat = { kind, at: Time.real, src: o.src || null, n: ((P.beat && P.beat.n) || 0) + 1 };
    for (const fn of this.fns) try { fn(kind, P, o, b); } catch (e) { if (!this.told) { this.told = true; console.warn('Beat', kind, e); } }
    return b;
  },
  // A hero's held charges, as rows read from the hero's own state (so vee.js, veemove.js, movement.js and heavy.js stay as they are; the
  // check 'beats' keeps these names honest): in the charge, and full. The charged jump is the eyes' only (HQ, 2026-10-19: traversal, its
  // effects approved), so its row says fx: false.
  CHARGES: [
    { src: 'iai', on: (P) => P.state === 'iaiCharge', full: (P) => P.iaiLevel >= 3 }, // the charged draw (vee.js)
    { src: 'wheel', on: (P) => P.state === 'wheelCharge', full: (P) => !!P.wc && P.wc.L >= 3 }, // the wheel, held in the air (vee.js)
    { src: 'impale', on: (P) => P.state === 'vImpaleCharge', full: (P) => !!P.vic && P.vic.L >= 3 }, // the impale, held at speed (veemove.js)
    { src: 'wave', on: (P) => P.state === 'heroLand' && P.landPhase === 'charge', full: (P) => P.waveLevel >= 3 }, // the dive's second wave (movement.js)
    { src: 'shells', on: (P) => !!(P.heavy && P.heavy.ld && P.heavy.ld.key === 'attack' && !P.heavy.ld.auto), full: (P) => P.heavy.ld.n >= 3 }, // Clyde's shot, three shells loaded (heavy.js)
    { src: 'jump', fx: false, on: (P) => P.jumpCharge > 0, full: (P) => P.jumpCharge >= 1 }, // the charged jump (movement.js)
  ],
  // once a frame, from the hero's render (Player.render): the edges of the charges and of the Counter. An edge, never a level: a charge
  // held full fires once, and again only after it has been let go
  watch(P) {
    const w = P.beatW || (P.beatW = { full: {}, st: '', ctr: false });
    for (const C of this.CHARGES) { const f = !!(C.on(P) && C.full(P)); if (f && !w.full[C.src]) this.fire('charge', P, { src: C.src, fx: C.fx !== false }); w.full[C.src] = f; }
    if (P.state !== w.st) { w.st = P.state; if (P.state === 'gather') this.fire('gather', P, { form: Game.counterForm(0) }); }
    const ctr = P.state === 'release' || !!(P.gun && P.gun.form); // (Vee's Counters strike in 'release'; Clyde's turn the gun into it: clyde.js)
    if (ctr && !w.ctr) this.fire('counter', P); w.ctr = ctr;
  },
};
