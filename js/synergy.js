// ─── Counterstance 3D · co-op synergy without time (CS-034) ───
'use strict';
// The user's list (docs/STORY.md, "Ideas: co-op synergy without time", the FF7 replacement): In Step, handoffs, merged Counters, covering
// fire. HQ's pick, 2026-10-29 (docs/PITCH_coop_synergy_2026-10-29.md, A, FB-1104): one system, handoffs first; "one player's chosen move
// starts it and the other's chosen move finishes it, with no gauge, timer or meter (FF7's pips are the shape to avoid). The pink sign and one
// sound each, no slow motion, and every catch's hit-stop under 55 ms ... each synergy gets its own sound in the mix's ranks ... and the impact
// system's mark when it lands (Impact.hit with the combined energy)". On by default (HQ, 2026-10-30: everything live, FB-1159; it is the co-op
// the user and their wife play), Settings → Co-op synergy ('coopSynergy', the host's: it owns the enemies and decides; a guest draws what
// it's told). The two moments made of both players' blows, the catch and one target, land as Cut-in moments on both screens (FX.cutIn).
// Step 1, handoffs: a blow that sends (a send-off, a launcher, Clyde's kick, his breaker round, anything that throws a body: power 2.2 and
// up, a launch or a throw; a Counter is its own thing) on an enemy within HAND_R of a partner, or flying their way, hands it over: it streaks
// pink for HAND_T. The partner's next hit on it while it streaks is a catch: a heavy (power 2.2 at least, half again the damage), its posture
// broken on the ground (in the air the juggle goes on: it hangs a breath longer), +1 Weight to the catcher, a 50 ms hold on the body, the
// impact system's mark with both blows' energy, and the catch's ring a fifth over the pass. The same player's own next hit is not a catch.
// Step 2, covering fire: a hit on an enemy whose attack is aimed at your partner (within COVER_R of them, or a ranged one aiming) cuts that
// attack short (a stagger), breaks its guard if it guards, once an attack (a stream of rounds can't hold it): Clyde's rounds open Vee's way
// in, Vee's cuts knock an aim off Clyde. COVER over it, a thread from the one who covered, coverBreak's ping, the mark.
// Step 3, the In Step chain: In Steps in a row (each within 6 s of the last) count up, ×2, ×3, no ceiling; either of you hit and it's gone.
// It sizes the next merged Counter (×1.5 + 0.25 a step) and stepChain's bell climbs with it. Step 4, one target: both Counters' blows on the
// same enemy within 1.5 s of each other make one Counter (×2, and the chain on top): the two lights meet in it, ONE, oneCounter's chord, a
// wide mark under it. Each machine counts its own chain (both see both parries); the host's sizes the damage.
// Step 5, the solo partner and V: its brain goes for a streaking enemy first (bot.js), its Clyde already shoots what's on you; V mid-handoff
// hands the sender's side over with the body, so the hero you become makes the catch.
const Synergy = {
  HAND_R: 5, AIM_R: 9, AIM_COS: 0.64, HAND_T: 1.2, HOLD: 0.05, COVER_R: 4, COVER_STAG: 0.35, force: false,
  get on() { return Net.connected && Net.role === 'host' && (this.force || !!Settings.get('coopSynergy')); },
  get live() { return this.on || (Net.connected && Net.role === 'guest' && performance.now() < this.toldUntil); }, // (a guest: the host said so lately)
  toldUntil: 0, chain: 0, stepAt: -9, mergeChain: 0, hpSeen: null, beatT: 0, CHAIN_T: 6, ONE_T: 1.5,
  me() { return Net.role === 'host' ? 0 : (typeof Seats !== 'undefined' && Seats.me) || 1; },
  body(who) { if (Net.role !== 'host') return null; return who === 0 ? Player : who === 1 ? Partner : (typeof Seats !== 'undefined' && Seats.figs.get(who)) || null; },
  up(b) { return !!b && (b === Player ? b.state !== 'dead' : b.here && b.state !== 'dead' && b.visible !== false); },
  sends(h) { return h.kind !== 'release' && h.kind !== 'grounded' && ((h.power || 0) >= 2.2 || h.launch > 0 || !!h.throw); },
  // ── the host: every hit on its enemies passes here (enemies.js takeHit), before the damage ──
  hit(e, h) {
    const who = h.seat ?? (h.partner ? 1 : 0), now = Time.game, H = e.handed;
    if (h.kind === 'release' && Net.merged()) { // (steps 3 and 4: a merged Counter sized by the chain it was made from, ×2 on one target)
      const R = e.rel; if (!e.one && R && R.by !== who && now - R.at < this.ONE_T) { e.one = true; const m = { t: 'syn', k: 'one', id: e.netId, a: R.by, b: who }; Net.send('ev', m); this.onNet(m); Impact.hit(1.6 * 9 * 2, 'disc', [e.x, e.y, e.z], h.dir || [0, 1]); }
      e.rel = { by: who, at: now }; // (the last Counter blow on it, and whose)
      const K = (e.one ? 2 : 1.5) + 0.25 * this.mergeChain; h = { ...h, dmg: h.dmg * K / 1.5 }; // (takeHit adds the ×1.5 itself)
      return h;
    }
    if (H && now < H.until && H.by !== who) { // the catch
      e.handed = null; const p = Math.max(h.power || 1, 2.2), E = 1.6 * (H.p * H.p + p * p);
      h = { ...h, power: p, dmg: h.dmg * 1.5 };
      if (e.onGround && e.state !== 'broken' && !e.boss) e.breakPosture(); else e.stunDur = Math.max(e.stunDur || 0, 0.6); // (in the air: it hangs, the juggle goes on)
      Impact.hit(E, 'point', [e.x, e.y + 1, e.z], h.dir || [0, 1]);
      const m = { t: 'syn', k: 'catch', id: e.netId, by: H.by, who, E: Math.round(E * 10) / 10 }; Net.send('ev', m); this.onNet(m);
      return h;
    }
    const t = e.tgt, tk = this.idOf(t); // covering fire (step 2)
    if (tk !== null && tk !== who && e.state === 'attack' && e.atk && !e.atk.covered && this.up(t) && (Math.hypot(t.x - e.x, t.z - e.z) < this.COVER_R || (e.cfg && e.cfg.ranged))) {
      e.atk.covered = true; h = { ...h, breakGuard: true }; e.stagger(this.COVER_STAG, 1.5);
      Impact.hit(1.6 * Math.max(1, (h.power || 1) * (h.power || 1)), 'point', [e.x, e.y + 1, e.z], h.dir || [0, 1]);
      const m = { t: 'syn', k: 'cover', id: e.netId, by: who, to: tk }; Net.send('ev', m); this.onNet(m);
      return h; // (the cover is the blow's whole answer: no handoff from the same hit)
    }
    if (this.sends(h)) {
      const to = this.target(e, who, h.dir);
      if (to !== null) { e.handed = { by: who, to, until: now + this.HAND_T, p: Math.max(2.2, h.power || 0) }; const m = { t: 'syn', k: 'hand', id: e.netId, by: who, to }; Net.send('ev', m); this.onNet(m); }
    }
    return h;
  },
  idOf(b) { if (!b || Net.role !== 'host') return null; if (b === Player) return 0; if (b === Partner) return 1; return b.seat > 1 ? b.seat : null; },
  target(e, who, dir) { // the partner it's sent to: within HAND_R of it, or within AIM_R and the blow aimed their way
    let best = null, bd = 1e9; const dl = dir ? Math.hypot(dir[0], dir[dir.length - 1]) || 1 : 0;
    for (const k of [0, 1, ...(typeof Seats !== 'undefined' ? Seats.figs.keys() : [])]) {
      if (k === who) continue; const b = this.body(k); if (!this.up(b)) continue;
      const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz);
      const ok = d < this.HAND_R || (d < this.AIM_R && dl && (dir[0] * dx + dir[dir.length - 1] * dz) / (dl * d) > this.AIM_COS);
      if (ok && d < bd) { bd = d; best = k; }
    }
    return best;
  },
  // ── every machine: what the host said ──
  enemy(id) { return Net.role === 'host' ? Enemies.list.find((q) => q.netId === id && q.alive) : Net.remote.get(id); },
  onNet(m) {
    if (m.k === 'on') { this.toldUntil = performance.now() + 3000; return; }
    const e = this.enemy(m.id); if (!e) return;
    Net.muted++; // (each machine draws its own: none of this is sent on)
    try {
      if (m.k === 'hand') { e.synT = Time.game + this.HAND_T; e.synBy = m.by; Sound.handoff(); return; }
      if (m.k === 'one') { // two Counters into one body: the two lights meet in it
        const c = e.center || [e.x, e.y + 1.1, e.z];
        for (const w of [m.a, m.b]) { const b = this.bodyHere(w); if (b) { FX.slashLine(b.x, b.y + 1.3, b.z, c[0], c[1], c[2], { color: '#fff', width: 0.09, life: 0.6 }); FX.slashLine(b.x, b.y + 1.3, b.z, c[0], c[1], c[2], { color: PINK, width: 0.22, life: 0.4 }); } }
        FX.ring(c[0], c[1], c[2], 0.4, 6, { color: '#ffd0e0', life: 0.7, thick: 0.12 }); FX.star(c[0], c[1], c[2], 3, { color: '#ffffff', life: 0.35 }); FX.text(c[0], c[1] + 2, c[2], 'ONE', { size: 34, color: '#ffd0e0', life: 1.4, pop: 2, cheer: true });
        { const fit = [c]; for (const w of [m.a, m.b]) { const b = this.bodyHere(w); if (b) fit.push([b.x, b.y + 0.1, b.z], [b.x, b.y + 1.8, b.z]); } // (the card frames the two of you and what you broke: HQ)
          FX.impactFrame(c[0], c[1], c[2], { color: PINK, cut: 'finisher', fit }); } // (both of yours: the Cut-in's paper on both screens, the flash budget its own)
        Sound.oneCounter(); Cam.addTrauma(0.35); return;
      }
      if (m.k === 'cover') {
        const c = e.center || [e.x, e.y + 1.1, e.z], from = this.bodyHere(m.by);
        FX.ring(c[0], c[1], c[2], 0.15, 1.6, { color: PINK, life: 0.25, thick: 0.05 }); FX.text(c[0], c[1] + 1.4, c[2], 'COVER', { size: 18, color: PINK, life: 0.7, pop: 1.4 });
        if (from) FX.slashLine(from.x, from.y + 1.3, from.z, c[0], c[1], c[2], { color: PINK, width: 0.03, life: 0.22 });
        Sound.coverBreak(); return;
      }
      if (m.k === 'catch') {
        e.synT = 0; const c = e.center || [e.x, e.y + 1.1, e.z], k = (m.E || 16) / 16;
        FX.ring(c[0], c[1], c[2], 0.2, 2.4, { color: PINK, life: 0.3, thick: 0.07 }); FX.star(c[0], c[1], c[2], 1.6, { color: '#ffd0e0', life: 0.22 });
        FX.burst(c[0], c[1], c[2], 18, { spread: 1.4, speed: [3, 9], colors: ['#ffffff', PINK], life: [0.15, 0.4], grav: 4 });
        FX.text(c[0], c[1] + 1.5, c[2], 'CAUGHT', { size: 22, color: PINK, life: 0.9, pop: 1.6 }); FX.impactFrame(c[0], c[1], c[2], { color: PINK, cut: 'kill' });
        const from = this.bodyHere(m.by); if (from) FX.slashLine(from.x, from.y + 1.2, from.z, c[0], c[1], c[2], { color: PINK, width: 0.04, life: 0.3 }); // (the thread back to who sent it)
        Sound.handCatch(k); e.frozenT = Math.max(e.frozenT || 0, this.HOLD); if (!e.remote && e.freezeFor) e.freezeFor(this.HOLD); // (the body holds 50 ms, here and there: no world clock touched, rule 4)
        if (m.who === this.me()) { Combat.debt += 1; Cam.addTrauma(0.18); }
      }
    } finally { Net.muted--; }
  },
  bodyHere(who) { const me = this.me(); if (who === me) return Player; if (Net.role === 'host') return this.body(who); return who === 0 ? Partner : (typeof Seats !== 'undefined' && Seats.figs.get(who)) || null; },
  // the streak: a handed enemy trails pink while it can be caught
  tick() {
    if (this.on && performance.now() > this.beatT) { this.beatT = performance.now() + 1000; Net.send('ev', { t: 'syn', k: 'on' }); } // (the guests: the synergies are live)
    if (!this.live) { this.chain = 0; this.hpSeen = null; return; }
    const hp = [Player.hp, Partner.net ? Partner.net.hp : 0], was = this.hpSeen; this.hpSeen = hp;
    if (was && (hp[0] < was[0] - 0.5 || hp[1] < was[1] - 0.5)) this.chain = 0; // (either of you hit: the chain is gone)
  },
  // step 3: In Steps in a row (each within CHAIN_T of the last) make a chain, ×2, ×3 ... no ceiling, kept only by parrying together
  stepped() {
    if (!this.live) return; const now = Time.game; this.chain = now - this.stepAt < this.CHAIN_T ? this.chain + 1 : 1; this.stepAt = now;
    if (this.chain >= 2) { const P = Player; Net.muted++; try { FX.text(P.x, P.y + 3.1, P.z, `×${this.chain}`, { size: 18 + Math.min(16, this.chain * 2), color: PINK, life: 1, pop: 1.6, cheer: true }); Sound.stepChain(this.chain); } finally { Net.muted--; } }
  },
  draw() {
    const now = Time.game; const list = Net.role === 'guest' ? Net.remote.values() : Enemies.list;
    for (const e of list) if (e.alive && e.synT > now) { const c = e.center || [e.x, e.y + 1.1, e.z]; FX.burst(c[0], c[1], c[2], 2, { spread: 0.3, speed: [0, 0.6], colors: [PINK, '#ffd0e0'], life: [0.18, 0.32], grav: 0 }); }
  },
};
{
  const r0 = Net.recv; Net.recv = function (m) { if (m.t === 'syn') return Synergy.onNet(m); return r0.call(this, m); };
  const d0 = Enemies.render; Enemies.render = function (...a) { const r = d0.apply(this, a); if (Net.connected) { Net.muted++; try { Synergy.tick(); Synergy.draw(); } finally { Net.muted--; } } return r; };
  const st0 = Net.inStep; Net.inStep = function () { const before = this.stepAt; st0.call(this); if (this.stepAt !== before) Synergy.stepped(); }; // (an In Step that counted: net.js's own 0.6 s guard)
  const sw0 = Bot.swap; Bot.swap = function () { const r = sw0.call(this); if (r && Bot.local && Synergy.live && Net.role === 'host') for (const e of Enemies.list) if (e.handed && e.handed.by <= 1) e.handed.by = 1 - e.handed.by; return r; }; // (V mid-handoff: the sender is the body, not the hand, so the hero you become catches it)
  const mg0 = Net.merge; Net.merge = function () { const was = this.mergedUntil; mg0.call(this); if (this.mergedUntil !== was && Synergy.live) Synergy.mergeChain = Synergy.chain; }; // (step 3: the chain sizes the merged Counter; net.js's TOGETHER says by how much)
}
