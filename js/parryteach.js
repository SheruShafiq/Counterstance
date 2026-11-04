// ─── Counterstance · the parry, taught: time stops before the press, a ghost after a miss (FB-1223) ──────────────────────────────────────
// The user, 2026-11-04: "The parry tutorial is also so half assed... we could use a slow mo teach, litteraly stop time to help player
// understand how parrying works... instead they just take damage twice without being able ot put 2 and 2 together". HQ's card: one system
// for every first parry the game teaches (the campaign's first fight, the Playground, Arcade's first wave): it lives on the enemy's melee
// runner (enemies.js runAttack), so whichever blow comes first, anywhere, is the one taught.
//   SOLO    the first taught blow STOPS the world just inside the press window (STOPS[0] s before contact): the blade frozen at its
//           distance, the parry key, a ring on the blade. The press lets time go and the parry plays at full speed, its own 55 ms freeze
//           (rule 2 holds: nothing slows the parry; the stop is before the press). The second and third stop later, then never again.
//   A MISS  a taught blow that lands: for GHOST s a strip shows the blow coming, the window, and where your press was (or that there was none).
//   CO-OP   (rule 4: the world is shared, nothing stops) the enemy aimed at a player still learning winds up at TELL of its speed (both see
//           it) and that player's window is wider (EARLY before, LATE after); the partner learning too is taught by their own blows.
// Learnt for good after LEARNT parries (kept per machine, like the prompts); Settings → Control hints off turns it all off.
'use strict';

const PT = {
  STOPS: [0.13, 0.08, 0.04], // seconds before contact each stop holds at (inside PARRY_WINDOW 0.15: the press there always answers)
  LEARNT: 6,                 // parries before it's done teaching (the stops are the first three; the ghost keeps showing until here)
  GHOST: 2,                  // a miss's strip, real seconds
  TELL: 0.6, EARLY: 0.32, LATE: 0.16, // co-op: the wind-up's speed, and the wider window (a press this early or this late still answers)
};
const ParryTeach = {
  off: false, held: null, ghost: null, ring: 0,
  get n() { if (!this._n) this._n = store.get('parryteach_v1', null) || { stops: 0, parries: 0 }; return this._n; },
  save() { store.set('parryteach_v1', this.n); },
  // teaching at all: not in a frame of its own (the stand-in's game, a replay), hints on, not learnt
  get able() { return !this.off && window.top === window && !Time.host; },
  get on() { return this.able && Settings.get('hints') !== false && this.n.parries < PT.LEARNT; },
  // a blow worth teaching: one or two cuts (a flurry is the Wall's lesson), by an enemy this page runs, at the local player still learning,
  // or in co-op at the partner still learning (their state says so: net.js st.pt; their strike carries the flag to their machine, sk.s.teach)
  teachable(e, def) { return (e.P === Player ? this.on : this.able && Time.coop && typeof Partner !== 'undefined' && e.P === Partner && !!Partner.net && Partner.net.pt === 1) && !e.remote && def.hits.length <= 2 && !def.flurry && Game.state === 'play' && !(typeof Cutscene !== 'undefined' && Cutscene.cur); },
  // startMelee: mark the attack (co-op: the slow wind-up)
  mark(e, at) { if (!this.teachable(e, at.def)) return; at.teach = { k: Time.coop ? PT.TELL : 1, stop: !Time.coop && this.n.stops < PT.STOPS.length ? PT.STOPS[this.n.stops] : 0 }; },
  // runAttack, every step before the cut lands: the stop, the instant the blade is STOPS[i] from contact and the cut will reach
  blow(e, at) {
    const T = at.teach; if (!T || !T.stop || T.stopped || this.held) return;
    const h = at.def.hits[0], P = Player;
    if (at.t < h.t - T.stop || at.next > 0) return;
    T.stopped = true;
    if (!this.on || Time.coop || ['dead', 'release', 'gather'].includes(P.state) || !e.inArc(P, h.range, h.half)) return;
    // a press already up that will still be up at contact answers on its own: no stop (it reset that parry and waited for a second press,
    // HQ's check 2026-11-05: a press 50 ms before the 0.04 and 0.08 stops was eaten). One up too early to reach contact is the stop's to forgive.
    if (P.parryActive() && P.parryWin >= T.stop) return;
    P.rust = 0; P.parryWin = 0; P.caught = false; // (a guess pressed earlier is forgiven: this press must answer)
    this.held = { e, t0: Time.real, i: this.n.stops }; Time.held = true; Sound.timeCatch(true);
  },
  // Game.tick, every frame on real time: the press lets the world go (Player.update takes the buffered press on the next step)
  tick(dtReal) {
    this.ring += dtReal;
    if (this.ghost && Time.real - this.ghost.t0 > PT.GHOST) this.ghost = null;
    if (this.held && !Time.held) this.held = null; // (a restart's Time.reset let it go)
    const H = this.held; if (!H) return;
    if (!H.e.alive || Game.state !== 'play' && Game.state !== 'paused' || Player.state === 'dead') return this.let();
    if (Game.state === 'play' && Input.peek('parry', 0.1)) { H.pressed = true; this.let(); }
  },
  let() { const H = this.held; this.held = null; Time.held = false; Sound.timeCatch(false); if (H && H.pressed) { this.n.stops = Math.max(this.n.stops, H.i + 1); this.save(); } },
  // Combat: a parry counts toward learnt; a taught blow that lands shows the ghost
  parried(s) { if (!this.on && !this.held) return; this.n.parries++; this.save(); },
  missed(s) {
    if (!s.teach || !this.on) return;
    const hitAt = Time.real - parryGrace(), press = (Player.parryPressAt ?? -99) - hitAt;
    this.ghost = { t0: Time.real, press: Math.abs(press) < 0.9 ? press : null };
  },
  // co-op: the wider window (Combat.strike asks; solo keeps the real timing, the stops teach it)
  wide(s) { return Time.coop && this.on && s.teach; },
  draw(ctx, s, proj, W, H) {
    const S = this.held, G = this.ghost; if (!S && !G) return;
    ctx.save(); ctx.textBaseline = 'middle';
    if (S) { // the stop: a ring round the tell (its glint point, its colour: the accessibility lane's code, white light, gold heavy, magenta parry-only), the key, the word
      const e = S.e, t = e.glintPoint ? e.glintPoint() : [e.J.tip.x, e.J.tip.y, e.J.tip.z], p = proj(t[0], t[1], t[2]), at = e.atk, col = at && at.pierce ? '#ff4dff' : at && at.def.hits[0].weight === 'heavy' ? COL.gold : '#ffffff', x = p ? p[0] : W / 2, y = p ? p[1] : H / 2, k = Math.min(1, (Time.real - S.t0) * 6);
      const pulse = 0.5 + 0.5 * Math.sin(this.ring * 7);
      ctx.globalAlpha = k; ctx.strokeStyle = col; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.arc(x, y, 58 * s, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = k * (0.35 + 0.5 * pulse); ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.arc(x, y, (58 + 26 * (1 - pulse)) * s, 0, Math.PI * 2); ctx.stroke();
      const ty = Math.min(H - 90 * s, y + 110 * s); ctx.globalAlpha = k;
      HUD.iText(ctx, Input.label('parry'), x, ty, `700 ${34 * s}px ${RJ}`, '#ffe9c4', 'center', W);
      HUD.iText(ctx, S.i === 0 ? 'PARRY · AS THE BLADE ARRIVES' : 'PARRY', x, ty + 34 * s, `600 ${15 * s}px ${RJ}`, '#f4efe4', 'center', W);
    }
    if (G) { // the ghost: the blow coming, the window, your press
      const u = (Time.real - G.t0) / PT.GHOST, a = Math.min(1, u * 8, (1 - u) * 5), w = 420 * s, x0 = W / 2 - w / 2, y = H * 0.74, T0 = -0.6, T1 = 0.3;
      const X = (t) => x0 + (t - T0) / (T1 - T0) * w, win = PARRY_WINDOW * Tune.get('parryWindow'), gr = parryGrace();
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,233,196,0.22)'; ctx.fillRect(X(-win), y - 7 * s, X(gr) - X(-win), 14 * s);
      ctx.strokeStyle = '#f4efe4'; ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X(0) - 1 * s, y - 11 * s, 2 * s, 22 * s);
      const bt = T0 + ((Time.real - G.t0) % 1) * (T1 - T0), inWin = bt >= -win && bt <= gr; // the blade, sweeping in once a second
      ctx.fillStyle = inWin ? '#ffe9c4' : '#9a948a'; ctx.beginPath(); ctx.arc(X(Math.min(0, bt)), y, 4 * s, 0, Math.PI * 2); ctx.fill();
      if (G.press !== null) { ctx.fillStyle = '#ff3b4a'; ctx.fillRect(X(clamp(G.press, T0, T1)) - 1 * s, y - 9 * s, 2 * s, 18 * s); }
      const word = G.press === null ? 'NO PARRY' : G.press < -win ? 'TOO EARLY' : 'TOO LATE';
      HUD.iText(ctx, word, W / 2, y - 26 * s, `700 ${18 * s}px ${RJ}`, '#ffe9c4', 'center', W);
      HUD.iText(ctx, inWin ? `${Input.label('parry')} · NOW` : 'PRESS AS THE BLADE ARRIVES', W / 2, y + 26 * s, `600 ${14 * s}px ${RJ}`, inWin ? '#ffe9c4' : '#f4efe4', 'center', W);
    }
    ctx.restore();
  },
};
// every parry through the one door counts (rule 1: pressed or carried); a taught blow that lands is a miss
{ const p = Combat.parry, h = Combat.hit;
  Combat.parry = function (s) { ParryTeach.parried(s); return p.apply(this, arguments); };
  Combat.hit = function (s) { ParryTeach.missed(s); return h.apply(this, arguments); }; }
