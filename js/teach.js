// ─── Counterstance · taught by doing, and the moves list (CS-202) ────────────────────────────────────────────────────────────────────────
// The user, 2026-10-31 (GO, through HQ): "A teaching by doing system and a command list like always available menu is very important"; their
// cousin found it "a nightmare tryna remember all The systems we have in combat". One table, two readers:
//   THE PROMPTS  a move's chip shows only when it can be done now and you haven't done it yet (an enemy winding up on you: PARRY; an opened
//                one in reach: FINISH; Weight enough: COUNTER, HEAL...), one at a time, beside what it's about, in the input you use
//                (Input.label), and never again once done a few times (TIMES). Kept per machine, so in co-op each player is taught their
//                own. A move the story gives at a beat (CS-032, unlocks.js) is taught the first time it's possible: unlocked, never used.
//                Settings → Control hints turns them off. They replace the arcade's five lines of keys (hud.js); a move done TIMES times
//                and not since STALE ago shows once more (HQ, 2026-10-31). The implant's words, amber-white, no box.
//                The way in: "? · MOVES" at the bottom left for the first minute of each session, on the down screen, and Paused → Moves.
//   THE LIST     every move with its input and what it does, the hero you play first: Paused → Moves, or ? in play (free in every mode;
//                in co-op it shows over play, the shared world never paused). In the story, only what it has given you, then "More comes as
//                the story goes" (the unlocks stay its moments). Desktop now; touch waits for the mobile pass (FB-1167); a pad goes by pause.
// A row: id, hero ('vee', 'clyde' or both), group, keys (the input, words), does, un (its unlock row), and for a taught one when(P) (where to
// show it: a point, or null when it can't be done now) and did(P) (true while it is being done: its rising edge counts a use).
'use strict';

const Teach_T = {
  TIMES: 3, // done this often, never prompted again ("gone once used a few times")
  STALE: 7 * 864e5, // ...until its last use is this old: one more showing (HQ, 2026-10-31: forgetting is the cousin's real problem)
  HOLD: 0.7, // a shown chip stays at least this long, so two moves near each other don't flicker
  REST: 1.5, // after a use, that move's chip waits this long before it can show again
  FIGHT_R: 18, // an enemy this near: a fight (the moves out of a fight wait)
  // a move prompted by calm alone (the grapple: no moment calls for it) sat beside the hero in every connector and town frame, never used
  // (the review, 2026-11-04): such a showing lasts LIVE, then waits AGAIN; shown SHOWN times unused, it retires like a used one (STALE)
  SHOWN: 3, LIVE: 6, AGAIN: 90,
};
const tL = (a) => Input.label(a);
const tFoe = (P, r, pick = null) => { let best = null, bd = r; for (const e of Enemies.list) { if (!e.alive || e.state === 'dead') continue; const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd && (!pick || pick(e, d))) { bd = d; best = e; } } return best; };
const tFoes = (P, r) => { let n = 0; for (const e of Enemies.list) if (e.alive && e.state !== 'dead' && Math.hypot(e.x - P.x, e.z - P.z) < r) n++; return n; };
const tAt = (o, h = 2.3) => [o.x, o.y + h, o.z], tMe = (P) => [P.x, P.y + 1.1, P.z, 1]; // (an enemy's above its head; yours beside you, clear of the crosshair)
const tVee = (P) => P.hero !== 'clyde', tGun = (P) => P.hero === 'clyde' && !!P.gun;
const tCan = (P) => ['free', 'attack', 'dash'].includes(P.state);
const tAb = (id) => typeof ABILITIES !== 'undefined' && ABILITIES.find((a) => a.id === id);

// in the order a prompt is chosen (the first that can be done now wins); rows without when() are the list's only
const TEACH_ROWS = [
  // ── the fight
  { id: 'parry', group: 'Fight', un: 'parry', keys: () => tL('parry'), word: 'PARRY', does: 'Parry the blow as it lands (watch the glint). Every parry is Weight. Mash it and you\'re open for a moment.',
    when: (P) => { const e = tFoe(P, 7, (e) => e.state === 'attack' && (!e.atk || !e.atk.played) && (!e.P || e.P === P)); return e ? tAt(e, -0.3) : null; }, did: () => Teach.parries }, // (under its feet: over its head the hint sat on the blade's glint, the audit 2026-11-04)
  { id: 'finish', hero: 'vee', group: 'Fight', un: 'string', keys: () => tL('attack'), word: 'FINISH', does: 'Beside an opened enemy (one you parried open): the finisher.',
    when: (P) => { if (!tCan(P) || !P.onGround || !P.finishTarget) return null; const e = P.finishTarget(); return e ? tAt(e) : null; }, did: (P) => P.state === 'finisher' },
  { id: 'string', word: 'ATTACK', clyde: 'FIRE', group: 'Fight', un: 'string', keys: () => tL('attack'), does: 'The string, a cut a press. Out of a dash or a sprint, a lunge; into a group at speed, the spin.', cd: 'Fire. A tap, one shell.',
    when: (P) => { if (!tCan(P)) return null; const e = tFoe(P, P.hero === 'clyde' ? 12 : 4); return e ? tAt(e) : null; }, did: (P) => P.state === 'attack' || !!(P.gun && P.gun.next > 0.02) }, // (the first fight's first press: the story shows no keys, HQ 2026-10-31)
  { id: 'reload', hero: 'clyde', group: 'Fight', un: 'string', keys: () => tL('reload'), word: 'RELOAD', does: 'Reload. Press again in the gold to finish it at once, with a breaker chambered. Empty, it starts by itself, slowly.',
    when: (P) => { const G = P.gun; return G && G.ammo === 1 && G.rel <= 0 && !G.form ? tMe(P) : null; }, did: (P) => !!(P.gun && P.gun.rel > 0 && P.gun.ammo > 0) }, // (one left: empty, it starts by itself, and that isn't a use)
  { id: 'heal', group: 'Weight', un: 'heal', keys: () => tL('ability'), word: 'HEAL', does: 'An ability: Weight into health, yours or anyone\'s within 25 m.',
    when: (P) => { const a = tAb('heal'); return a && Unlocks.has('heal') && P.hp < P.maxHp * 0.6 && P.state !== 'dead' && Combat.debt >= a.cost ? tMe(P) : null; } },
  { id: 'counter', group: 'Weight', un: 'counter1', keys: () => `HOLD ${tL('release')}`, word: 'COUNTER', does: 'Gather a Counter, let go to unleash it. The more Weight, the bigger it is: the Release, then each form the story gives.',
    when: (P) => Combat.debt >= Tune.get('costRelease') && tCan(P) && tFoe(P, Teach_T.FIGHT_R) ? tMe(P) : null, did: (P) => P.state === 'gather' },
  { id: 'abilities', group: 'Weight', un: 'heal', keys: () => `HOLD ${tL('ability')}`, word: 'CHOOSE AN ABILITY', does: 'Hold to choose an ability, tap to use the ready one.',
    when: (P) => typeof Abilities !== 'undefined' && Abilities.list.filter((a) => Combat.debt >= a.cost).length >= 2 && tCan(P) ? tMe(P) : null, did: () => !!(typeof Abilities !== 'undefined' && Abilities.open) },
  { id: 'charge', group: 'Fight', un: 'charge1', keys: () => `HOLD ${tL('attack')}`, word: 'DRAW-CUT', clyde: 'LOAD SHELLS', does: 'The draw-cut: held longer, a bigger one (each level as the story gives it).', cd: 'A shell loaded every beat, let go to fire them all; past the magazine, Weight loads them. Three or more go through a guard.',
    when: (P) => P.onGround && P.state === 'free' && tFoe(P, 9, (e, d) => d > 3) && !tFoe(P, 3) ? tMe(P) : null, did: (P) => P.state === 'iaiCharge' || !!(P.gun && P.gun.chargeT > 0.2) },
  { id: 'lock', hero: 'vee', group: 'Fight', un: null, keys: () => tL('lock'), word: 'LOCK ON', does: 'Hold one enemy in the middle of everything; flick the mouse to move it.',
    when: (P) => P.def.lock !== false && !P.hardLock && tFoes(P, 15) >= 2 && tCan(P) ? tMe(P) : null, did: (P) => !!P.hardLock },
  // ── moving (out of a fight)
  { id: 'sprint', group: 'Move', un: 'sprint', keys: () => `HOLD ${tL('dash')}`, word: 'SPRINT', clyde: 'BLAST ON', does: 'Sprint; sprinting, hold to charge the rush.', cd: 'A blast behind you throws you on; standing, point blank in front, and the kick throws you back. In a slide, the slide takes off.',
    when: (P) => !Teach.fight && P.onGround && P.state === 'free' && Teach.runT > 1.5 ? tMe(P) : null, did: (P) => !!(P.sprint || P.rush) || (P.hero === 'clyde' && P.state === 'dash') },
  { id: 'slide', group: 'Move', un: 'slide', keys: () => tL('slide'), word: 'SLIDE', does: 'Slide, under things and into them; again to stand. In the air: tap and you land in a slide.',
    when: (P) => !Teach.fight && P.onGround && (P.sprint || P.rush) && Math.hypot(P.vx, P.vz) > 6 ? tMe(P) : null, did: (P) => P.state === 'slide' },
  { id: 'dive', group: 'Move', un: 'dive', keys: () => `HOLD ${tL('slide')}`, word: 'DIVE', clyde: 'METEOR', does: 'High in the air: dive into the ground. With Weight, hold it on landing for the wave.', cd: 'High in the air: the meteor, into the ground. With Weight, hold it on landing for the wave.',
    when: (P) => !P.onGround && P.state === 'free' && P.y - World.groundAt(P.x, P.z, P.y) > 5 ? tMe(P) : null, did: (P) => P.state === 'dive' || P.state === 'meteor' },
  { id: 'grapple', group: 'Move', un: 'grapple', keys: () => tL('grapple'), word: 'GRAPPLE', clyde: 'MEATHOOK', calm: true, does: 'The grapple (hold to aim). Hook high on a wall and you\'re pulled over the top.', cd: 'The meathook, to whoever\'s nearest the crosshair: you fly to them. Jump to let go with the speed.',
    when: (P) => !Teach.fight && P.state === 'free' && Teach.calmT > 4 ? tMe(P) : null, did: (P) => P.state === 'grapple' || P.state === 'meathook' || !!(P.heavy && P.heavy.hook) },
  // the list's only (no prompt: always possible, or taught by their own scenes)
  { id: 'move', word: 'MOVE', group: 'Move', keys: () => Input.lastDevice === 'pad' ? 'LEFT STICK' : `${tL('fwd')} ${tL('left')} ${tL('back')} ${tL('right')}`, does: 'Move; the mouse (the right stick) looks.' },
  { id: 'walk', word: 'WALK', group: 'Move', keys: () => tL('walk'), does: 'Walk or jog.' },
  { id: 'dash', word: 'DASH', hero: 'vee', group: 'Move', un: 'dash', keys: () => tL('dash'), does: 'Dash. Through a blow at the last moment and the world slows a beat: attack to cut back through them.' },
  { id: 'jump', word: 'JUMP', group: 'Move', un: 'jump', keys: () => tL('jump'), does: 'Jump, and again in the air. Into a wall, hold to climb; run along walls.', cd: 'Jump; in the air, a blast under you (beside an enemy, down into them). Into a wall, hold to climb.' },
  { id: 'chargedJump', word: 'CHARGED JUMP', clyde: 'THE LAUNCH', group: 'Move', un: 'chargedJump', keys: () => `HOLD ${tL('jump')}`, does: 'The charged jump. Long flights stretch time a little.', cd: 'The launch: a blast under you, held. Long flights stretch time a little.' },
  { id: 'guard', word: 'GUARD', group: 'Fight', un: 'parry', keys: () => `HOLD ${tL('parry')}`, does: 'Guard. Enemies guard too: parry them open, or come at their side.' },
  { id: 'wall', word: 'THE WALL', group: 'Fight', un: 'wall', keys: () => tL('parry'), does: 'The Wall: parry the front of a barrage and your blade answers the rest, from any side.' },
  { id: 'followup', word: 'FOLLOW-UP', hero: 'vee', group: 'Fight', un: 'followup', keys: () => tL('attack'), does: 'After a launch: after them, up into the air.' },
  { id: 'wheel', word: 'THE WHEEL', hero: 'vee', group: 'Fight', un: 'wheel', keys: () => tL('attack'), does: 'The wheel: up at a flyer, or in the air (held: down into the ground).' },
  { id: 'blink', word: 'BLINK', hero: 'vee', group: 'Fight', un: 'blink', keys: () => tL('attack'), does: 'The beam found someone: behind them before they turn.' },
  { id: 'melee', word: 'THE BOOT', hero: 'clyde', group: 'Fight', un: 'string', keys: () => tL('melee'), does: 'The boot. At a prop: tap to kick it along, hold to lift it, then fire or the boot throws it.' },
  { id: 'use', word: 'POUR IN', group: 'Weight', un: 'heal', keys: () => `HOLD ${tL('use')}`, does: 'While an ability is chosen: pour more Weight into it.' },
  { id: 'swap', word: 'SWAP HERO', group: 'Other', keys: () => tL('swap'), does: 'Swap between Vee and Clyde where you stand, mid-fight (solo: one health between them; in co-op each of you is one hero).' },
  { id: 'moves', word: 'THIS LIST', group: 'Other', keys: () => '?', does: 'This list, any time in play.' },
];

const Teach = {
  rows: TEACH_ROWS, cur: null, parries: 0, playT: 0, fight: false, runT: 0, calmT: 0, last: {}, rest: {}, k: 0, word: '', at: null,
  row: Object.fromEntries(TEACH_ROWS.map((r) => [r.id, r])),
  get n() { if (!this._n) { this._n = store.get('taught_v1', {}) || {}; } return this._n; },
  get lt() { if (!this._lt) { this._lt = store.get('taught_t1', {}) || {}; } return this._lt; }, // (each move's last use, or its re-armed showing)
  get sh() { if (!this._sh) { this._sh = store.get('taught_s1', {}) || {}; } return this._sh; }, // (a calm move's showings since its last use)
  shown(id) { this.sh[id] = (this.sh[id] || 0) + 1; store.set('taught_s1', this.sh); this.stamp(id); },
  stamp(id) { this.lt[id] = Date.now(); store.set('taught_t1', this.lt); },
  used(id) { this.n[id] = (this.n[id] || 0) + 1; store.set('taught_v1', this.n); if (this.sh[id]) { this.sh[id] = 0; store.set('taught_s1', this.sh); } this.stamp(id); this.rest[id] = Time.real + Teach_T.REST; if (this.cur && this.cur.id === id) this.cur = null; },
  done(r) { return ((this.n[r.id] || 0) >= Teach_T.TIMES || (r.calm && (this.sh[r.id] || 0) >= Teach_T.SHOWN)) && Date.now() - (this.lt[r.id] || 0) < Teach_T.STALE; },
  forHero(r, P) { return !r.hero || r.hero === (P.hero === 'clyde' ? 'clyde' : 'vee'); },
  // every frame of play (HUD.draw): the uses counted, then the one chip
  tick(P, dt) {
    this.playT += dt;
    const st = Combat.stats.parries; this.parries = st > (this.lastParries ?? st); this.lastParries = st;
    this.fight = !!tFoe(P, Teach_T.FIGHT_R); this.calmT = this.fight ? 0 : this.calmT + dt;
    const sp = Math.hypot(P.vx || 0, P.vz || 0); this.runT = sp > 3 && P.onGround ? this.runT + dt : 0;
    for (const r of this.rows) { if (!r.did || !this.forHero(r, P)) continue; const d = !!r.did(P); if (d && !this.last[r.id]) this.used(r.id); this.last[r.id] = d; }
    const want = this.quiet() ? null : this.pick(P); if (!want && this.quiet()) this.cur = null;
    if (!this.cur) { if (want) { this.cur = { r: want.r, id: want.r.id, at: want.at, t0: Time.real }; if (want.r.calm) this.shown(want.r.id); else if ((this.n[want.r.id] || 0) >= Teach_T.TIMES) this.stamp(want.r.id); } }
    // a higher one (a wind-up above all) takes over at once; a lower one waits out HOLD
    else { const at = (!want || want.r === this.cur.r || (Time.real - this.cur.t0 < Teach_T.HOLD && this.rows.indexOf(want.r) > this.rows.indexOf(this.cur.r))) && this.cur.r.when(P); if (at) this.cur.at = at;
      else this.cur = want ? { r: want.r, id: want.r.id, at: want.at, t0: Time.real } : null; }
    if (this.cur && this.cur.r.calm && Time.real - this.cur.t0 > Teach_T.LIVE) { this.rest[this.cur.id] = Time.real + Teach_T.AGAIN; this.cur = null; }
    this.k = this.cur ? Math.min(1, this.k + dt * 8) : Math.max(0, this.k - dt * 4);
    if (this.cur) { this.at = this.cur.at; this.word = `${this.cur.r.keys()} · ${P.hero === 'clyde' && this.cur.r.clyde || this.cur.r.word}`; }
  },
  pick(P) {
    for (const r of this.rows) {
      if (!r.when || this.done(r) || !this.forHero(r, P) || (r.un && !Unlocks.has(r.un)) || (this.rest[r.id] || 0) > Time.real) continue;
      const at = r.when(P); if (at) return { r, at };
    }
    return null;
  },
  // nothing taught over a watched moment, the montage, a menu, a Counter's shot, the wheel open, or with hints off
  quiet() {
    return !Settings.get('hints') || Game.state !== 'play' || Menu.cur || (typeof Touch !== 'undefined' && Touch.on) || Player.state === 'dead' || Player.state === 'release'
      || (typeof Cutscene !== 'undefined' && Cutscene.cur) || (typeof Prologue !== 'undefined' && Prologue.live && Prologue.montage) || Game.release || (HUD.lb || 0) > 0.05
      || (typeof Abilities !== 'undefined' && Abilities.open) || (typeof ParryTeach !== 'undefined' && (ParryTeach.held || ParryTeach.ghost)); // (the parry's own teach is speaking)
  },
  draw(ctx, s, proj, W, H) {
    if (this.playT < 60) { ctx.save(); ctx.globalAlpha = Math.min(1, (60 - this.playT) / 3) * 0.45; ctx.textBaseline = 'bottom'; HUD.iText(ctx, '? · MOVES', 34 * s, H - 6 * s, `600 ${10 * s}px ${RJ}`, '#f4efe4', 'left', W); ctx.restore(); } // the way in to the list, the first minute of each session (HQ)
    if (this.k <= 0 || !this.at) return;
    const p = proj(this.at[0], this.at[1], this.at[2]), x = p ? Math.max(80 * s, Math.min(W - 80 * s, p[0])) : W / 2, y = p ? Math.max(40 * s, Math.min(H - 40 * s, p[1] - 14 * s)) : H * 0.72;
    ctx.save(); ctx.globalAlpha = this.k; ctx.textBaseline = 'middle'; HUD.iText(ctx, this.word, x + (this.at[3] ? 60 * s : 0), y, `700 ${12.5 * s}px ${RJ}`, '#ffe9c4', this.at[3] ? 'left' : 'center', W); ctx.restore();
  },
  // ── the list (Paused → Moves, or ?): every move, the hero you play first; in the story, only what it has given
  html(esc) {
    const P = Player, me = P.hero === 'clyde' ? 'clyde' : 'vee', heroes = [me, me === 'vee' ? 'clyde' : 'vee'], name = { vee: 'VEE, THE BLADE', clyde: 'CLYDE, THE GUN' };
    let more = false; const got = (id) => { const y = !id || Unlocks.has(id); if (!y) more = true; return y; }; // (the story: only what it has given, HQ 2026-10-31: the unlocks stay its moments)
    const one = (r, h) => `<div class="r tm"><i>${esc(h === 'clyde' && r.clyde || r.word)}</i><b>${esc(r.keys())}</b><span>${esc(h === 'clyde' && r.cd || r.does)}</span></div>`;
    const abil = () => typeof ABILITIES === 'undefined' ? '' : ABILITIES.filter((a) => got(a.id)).map((a) => `<div class="r tm"><i>${esc(a.name)}</i><b>${esc(`${tL('ability')} · ${a.cost} WEIGHT`)}</b><span>${esc(a.desc)}</span></div>`).join('');
    return heroes.map((h, i) => `<h4${i ? ' class="other"' : ''}>${name[h]}${i ? ' (the other)' : ''}</h4>` + ['Fight', 'Weight', 'Move', 'Other'].map((g) => {
      const rows = this.rows.filter((r) => r.group === g && (!r.hero || r.hero === h) && got(r.un));
      return `<h5>${g.toUpperCase()}</h5>` + rows.map((r) => one(r, h)).join('') + (g === 'Weight' ? abil() : '');
    }).join('')).join('') + (more ? '<div class="r tm-more">More comes as the story goes.</div>' : '');
  },
  toggle() { if (Menu.cur === 'moves') Menu.goBack(); else if (Menu.cur === 'pause' || Menu.cur === 'dead') Menu.moves(Menu.cur); else if (Game.state === 'play' && !Menu.cur) { if (!Net.connected) Game.pause(); Menu.moves(null); } }, // (co-op: over play, the shared world runs on, HQ 2026-10-31)
};
// a cast of an ability is a use of it (abilities.js: every one ends in do_<id>)
if (typeof Abilities !== 'undefined') for (const a of ABILITIES) { const f = Abilities['do_' + a.id]; if (typeof f === 'function') Abilities['do_' + a.id] = function () { if (Teach.row[a.id]) Teach.used(a.id); return f.apply(this, arguments); }; }
// ? (the / key, shifted or not): the moves list, in every mode, and from pause or the down screen
window.addEventListener('keydown', (e) => { if (e.code !== 'Slash' || e.repeat || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName) || Input.capture) return; if (Menu.cur && !['moves', 'pause', 'dead'].includes(Menu.cur)) return; e.preventDefault(); Teach.toggle(); });
