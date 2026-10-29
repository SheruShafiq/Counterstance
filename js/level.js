// ─── Counterstance 3D · the night: one long run across the burning city ─────
// A level is a line of rooftops running toward −z. Rooms are roofs where a
// small group drops in when you arrive; a red ward holds the way on shut until
// the room is clear. Between rooms the city itself attacks while you move, and
// the gaps ask for the movement: vault, wall-run, slide, the long drop. It ends
// in a duel. Death retries from the last cleared room.
'use strict';

// Roof tops are at `y`. Geometry: {x, z, w, d}. Everything runs toward −z.
const NIGHT_ONE = {
  id: 'night1', title: 'NIGHT ONE', name: 'The Burning Ward',
  start: { x: 0, z: 11 },
  path: [[0, 16], [0, -80], [0, -160], [0, -240], [0, -350]],
  roofs: [
    { x: 0, z: 6, w: 12, d: 16, y: 0 },            // S0 the first roof
    { x: 0, z: -18, w: 18, d: 24, y: 0.5 },        // room 0
    { x: 0, z: -40, w: 8, d: 10, y: 2.5 },         // up a storey: vault it
    { x: 0, z: -67, w: 10, d: 14, y: 2 },          // past the wall-run
    { x: 0, z: -92, w: 22, d: 28, y: 2 },          // room 1
    { x: 0, z: -123, w: 6, d: 6, y: 2 },           // the end of the bridge
    { x: 0, z: -142, w: 20, d: 28, y: -7 },        // room 2, nine metres down
    { x: 0, z: -170, w: 8, d: 24, y: -7 },         // the sign run
    { x: 0, z: -200, w: 22, d: 28, y: -6 },        // room 3
    { x: 0, z: -219, w: 8, d: 6, y: -4 },          // the climb
    { x: 0, z: -226, w: 8, d: 6, y: -1.8 },
    { x: 0, z: -233, w: 8, d: 6, y: 0.4 },
    { x: 0, z: -272, w: 24, d: 32, y: 0 },         // room 4, across the second wall
    { x: 0, z: -306, w: 8, d: 8, y: 1.5 },         // the landing before the duel
    { x: 0, z: -330, w: 30, d: 36, y: 3, eave: true }, // the pagoda roof
  ],
  walls: [
    { x: -4.6, z: -53.5, w: 1.2, d: 15, y0: -60, y1: 8, trim: true },   // run along it, left side
    { x: 4.6, z: -246, w: 1.2, d: 18, y0: -60, y1: 6, trim: true },     // and this one on the right
    { x: 0, z: 3, w: 4, d: 1.5, y0: 0, y1: 1.0, plain: true },          // a crate: walk into it and you're over
    { x: -5, z: -88, w: 3, d: 3, y0: 2, y1: 4.4 },                       // cover in the gunners' room
    { x: 6, z: -96, w: 4, d: 2, y0: 2, y1: 4 },
    { x: -7, z: -196, w: 2.5, d: 2.5, y0: -6, y1: -3.6 },
    { x: 8, z: -268, w: 3, d: 3, y0: 0, y1: 2.4 },
  ],
  planks: [
    { x: 0, z: -113, w: 1.6, d: 14, y: 2 },
    { x: 0, z: -295, w: 2, d: 14, y: 0 },
  ],
  props: [
    { k: 'lantern', x: -5, y: 0, z: 12 }, { k: 'lantern', x: 5, y: 0, z: 12 },
    { k: 'tank', x: 6, y: 0.5, z: -12 },
    { k: 'lantern', x: -8, y: 0.5, z: -8 }, { k: 'lantern', x: 8, y: 0.5, z: -28 },
    { k: 'fire', x: -8, y: 2, z: -104, s: 1.6 }, { k: 'lantern', x: 10, y: 2, z: -80 },
    { k: 'sign', x: 0, z: -165, w: 8, d: 0.6, y0: -5.9, y1: -3.8, color: '#ff3a55' },
    { k: 'sign', x: 0, z: -174, w: 8, d: 0.6, y0: -5.9, y1: -3.8, color: '#ffb040' },
    { k: 'fire', x: 9, y: -7, z: -130, s: 1.4 }, { k: 'tank', x: -8, y: -6, z: -210 },
    { k: 'lantern', x: -10, y: -6, z: -188 }, { k: 'lantern', x: 10, y: -6, z: -212 },
    { k: 'fire', x: -10, y: 0, z: -286, s: 2 }, { k: 'lantern', x: 11, y: 0, z: -258 },
    { k: 'lantern', x: -13, y: 3, z: -314 }, { k: 'lantern', x: 13, y: 3, z: -314 },
    { k: 'lantern', x: -13, y: 3, z: -346 }, { k: 'lantern', x: 13, y: 3, z: -346 },
    { k: 'fire', x: -14, y: 3, z: -330, s: 2.4 }, { k: 'fire', x: 14, y: 3, z: -330, s: 2.4 },
  ],
  // `until`: shut until the room is clear. `fight`: shut only while the fight is on.
  wards: [
    { room: 0, x: 0, z: -30.2, w: 18, d: 0.3, y0: 0.5, y1: 6 },
    { room: 1, x: 0, z: -106.2, w: 22, d: 0.3, y0: 2, y1: 8 },
    { room: 2, x: 0, z: -156.2, w: 20, d: 0.3, y0: -7, y1: -1 },
    { room: 3, x: 0, z: -214.2, w: 22, d: 0.3, y0: -6, y1: 0 },
    { room: 4, x: 0, z: -288.2, w: 24, d: 0.3, y0: 0, y1: 6 },
    { room: 5, x: 0, z: -311.8, w: 30, d: 0.3, y0: 3, y1: 10, fight: true },
  ],
  // the city attacks between rooms
  zones: [
    { z0: -106, z1: -126, hz: { lightning: 3.2 }, prompt: 'The storm answers to the same blade.' },
    { z0: -156, z1: -182, hz: { rain: 6, collapse: 9 } },
    { z0: -288, z1: -310, hz: { gust: 7, lightning: 5 } },
  ],
  rooms: [
    { name: 'THE FIRST QUESTION', roof: 1, trigger: -9, tier: 1, exit: [0, -26],
      spawns: [['ronin', 0, { simple: true }, -2, -22], ['ronin', 2.5, {}, 4, -24]],
      prompt: ['A red glint means it lands on the next beat.', 'PARRY'] },
    { name: 'LEAD', roof: 4, trigger: -81, tier: 3, exit: [0, -103],
      spawns: [['gunner', 0, { barrageFirst: true }, 6, -101], ['ronin', 1, {}, -4, -96], ['ronin', 6, {}, 3, -99]],
      prompt: ['A gunner. Watch the barrel.'] },
    { name: 'WEIGHT', roof: 6, trigger: -131, tier: 4, exit: [0, -153], hz: { rain: 11 },
      spawns: [['brute', 0, {}, 0, -148], ['ronin', 2.5, {}, -5, -145], ['ronin', 7, {}, 5, -150]],
      prompt: ['Something heavy.'] },
    { name: 'A HUNDRED CUTS', roof: 8, trigger: -189, tier: 6, exit: [0, -211], hz: { lightning: 9, gust: 13 },
      spawns: [['dancer', 0, {}, 0, -204], ['ronin', 1.5, {}, -5, -198], ['gunner', 5, {}, 7, -208]],
      prompt: ['A hundred cuts. One answer.'] },
    { name: 'FIRE AND LIGHT', roof: 12, trigger: -259, tier: 7, exit: [0, -285], hz: { artillery: 9, rain: 12 },
      spawns: [['caster', 0, {}, 0, -280], ['brute', 1, {}, -6, -276], ['gunner', 4, {}, 7, -284], ['ronin', 8, {}, 3, -270]],
      prompt: ['Even fire. Even light.'] },
    { name: 'THE DUELIST', sub: 'THE SWORD THAT WAITS', roof: 14, trigger: -316, tier: 8, boss: true, fog: [0.24, 0.05, 0.07],
      spawns: [['duelist', 0, { spawn: 'walk' }, 0, -338]],
      prompt: ['He reads you as well as you read him.'] },
  ],
};

const Level = {
  def: null, room: -1, fight: null, cleared: 0, checkpoint: 0, lastSafe: null, safeT: 0, zone: null, hzT: {}, done: false, boss: null,

  load(def) { this.def = def; World.load(def); },
  // Begin at checkpoint k: rooms before k are already cleared.
  start(k) {
    const L = this.def;
    this.checkpoint = k; this.cleared = k; this.fight = null; this.done = false; this.boss = null; this.zone = null; this.hzT = {};
    L.rooms.forEach((r, i) => World.setWard(i, !L.wards.find((w) => w.room === i && w.fight) && i >= k));
    const p = k === 0 ? [L.start.x, L.start.z] : L.rooms[k - 1].exit;
    const y = World.groundAt(p[0], p[1]);
    Player.init(p[0], p[1]); Player.y = y; Player.yaw = Math.PI;
    Player.scarf.reset(Player.x, y + 1.5, Player.z); Player.hair.reset(Player.x, y + 1.7, Player.z);
    Player.tails[0].reset(Player.x, y + 0.9, Player.z); Player.tails[1].reset(Player.x, y + 0.9, Player.z);
    this.lastSafe = { x: p[0], y, z: p[1] };
    World.fogBaseTarget.setRGB(0.16, 0.08, 0.13); World.fogBase.copy(World.fogBaseTarget);
    World.storm = clamp01(k / 5);
    Game.wave = k === 0 ? 1 : L.rooms[k - 1].tier;
    store.set('night1_cp', k);
    Game.banner = { text: k === 0 ? L.name.toUpperCase() : 'CONTINUE', over: k === 0 ? L.title : 'CHECKPOINT', t: 0 };
    if (k === 0) setTimeout(() => { if (Game.mode === 'story' && Game.state === 'play' && !this.fight) Prompt.show('Get across the city.', { sub: `${Input.label('jump')} JUMP · ${Input.label('dash')} DASH · ${Input.label('slide')} SLIDE`, dur: 5 }); }, 1600);
  },
  roofRect(i) { const r = this.def.roofs[i]; return { x0: r.x - r.w / 2, x1: r.x + r.w / 2, z0: r.z - r.d / 2, z1: r.z + r.d / 2 }; },

  update(dt) {
    const L = this.def, P = Player;
    if (this.done) return;
    // where the fight is kept, or the roof under your feet
    if (this.fight) World.area = this.fight.rect;
    else { const b = World.boxUnder(P.x, P.z, P.y + 0.2); if (b && b.roof) World.area = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }; }
    this.trackSafe(dt);
    // fell into the city: back to the last firm footing, and it costs you
    if (P.y < this.lastSafe.y - 14 && P.state !== 'dead') this.fallBack();
    // the next room
    const next = this.cleared;
    if (!this.fight && next < L.rooms.length) {
      const r = L.rooms[next], rect = this.roofRect(r.roof);
      if (P.z < r.trigger && P.x > rect.x0 && P.x < rect.x1 && P.y > World.groundAt(P.x, P.z) - 0.5 && P.onGround) this.beginRoom(next);
    }
    if (this.fight) this.updateFight(dt);
    else this.updateZone(dt);
  },
  trackSafe(dt) {
    const P = Player;
    this.safeT -= dt;
    if (!P.onGround || this.safeT > 0 || P.state === 'dead') return;
    const b = World.boxUnder(P.x, P.z, P.y + 0.2);
    if (!b || b.ward !== undefined || Math.min(P.x - b.x0, b.x1 - P.x, P.z - b.z0, b.z1 - P.z) < 0.9) return;
    this.lastSafe = { x: P.x, y: P.y, z: P.z }; this.safeT = 0.2;
  },
  fallBack() {
    const P = Player, s = this.lastSafe;
    P.x = s.x; P.y = s.y + 0.05; P.z = s.z; P.vx = P.vy = P.vz = 0; P.state = 'free'; P.onGround = true;
    P.scarf.reset(P.x, P.y + 1.5, P.z); P.hair.reset(P.x, P.y + 1.7, P.z); P.tails[0].reset(P.x, P.y + 0.9, P.z); P.tails[1].reset(P.x, P.y + 0.9, P.z); P.smear.hist.length = 0;
    FX.screenFlash(0.3, '#ff2040'); Sound.hurt({ pan: 0, big: false });
    P.hp -= 15; P.iframes = 1;
    if (P.hp <= 0) P.die(); // (a fall off the city costs health only, like any hit: 2026-10-05)
    else Prompt.show('The city is a long way down.', { dur: 2.4, key: 'fell' });
  },

  beginRoom(i) {
    const r = this.def.rooms[i], rect = this.roofRect(r.roof);
    this.room = i;
    this.fight = { i, rect, queue: r.spawns.map((s) => ({ type: s[0], t: s[1] + 0.9, opts: s[2] || {}, x: s[3], z: s[4] })), t: 0, hz: r.hz || {}, clearT: 0 };
    this.hzT = {}; for (const k in this.fight.hz) this.hzT[k] = this.fight.hz[k] * rand(0.5, 0.9) + 2;
    const w = this.def.wards.find((q) => q.room === i && q.fight); if (w) World.setWard(i, true);
    Game.wave = r.tier;
    Combat.tokens.meleeBonus = r.tier >= 7 ? 1 : 0; // on top of the tuned attackers (2 by default): 3 from tier 7. (Assigning tokens.melee, a getter since the tuning panel, threw on the first room.)
    Sound.waveStart();
    Game.banner = { text: r.name, over: r.boss ? r.sub : `ROOM ${i + 1}`, t: 0, boss: !!r.boss };
    if (r.fog) World.fogBaseTarget.setRGB(...r.fog);
    if (r.prompt) setTimeout(() => { if (this.fight && this.fight.i === i && Game.state === 'play') Prompt.show(r.prompt[0], { sub: r.prompt[1] === 'PARRY' ? `${Input.label('parry')} — PARRY` : null, dur: 5 }); }, 2300);
  },
  updateFight(dt) {
    const f = this.fight;
    f.t += dt;
    for (let k = f.queue.length - 1; k >= 0; k--) {
      const q = f.queue[k];
      if (f.t < q.t) continue;
      f.queue.splice(k, 1);
      const e = Enemies.spawn(q.type, q.x, q.z, { ...q.opts, leash: f.rect, spawn: q.opts.spawn || (q.type === 'caster' ? 'fade' : 'drop') });
      FX.ring(q.x, World.groundAt(q.x, q.z) + 0.04, q.z, 1.6, 0.2, { color: e.cfg.rim, life: 0.6, thick: 0.06, ground: true, ease: 'inCubic' });
      if (q.type === 'duelist') { this.boss = e; e.yaw = 0; }
    }
    if (f.t > 3) this.runHazards(f.hz, dt);
    if (f.queue.length === 0 && Enemies.list.length === 0 && !Game.release && Time.real - (Game.lastPayAt || -9) > 1.2) {
      f.clearT += dt;
      if (f.clearT > 0.4) this.clearRoom();
    }
  },
  clearRoom() {
    const i = this.fight.i, r = this.def.rooms[i];
    this.fight = null; this.cleared = i + 1; this.checkpoint = i + 1;
    World.setWard(i, false);
    store.set('night1_cp', Math.min(this.cleared, this.def.rooms.length - 1));
    if (Combat.flow.active) Combat.endFlow();
    Player.heal(35);
    Sound.taiko(Sound.now(), 1.2);
    if (r.boss) { this.victory(); return; }
    Game.banner = { text: 'CLEARED', over: r.name, t: 0 };
    FX.ring(Player.x, Player.y + 0.05, Player.z, 0.4, 8, { color: COL.gold, life: 0.8, thick: 0.05, ground: true });
    World.storm = clamp01(this.cleared / 5);
  },
  victory() {
    this.done = true; this.boss = null;
    store.set('night1_cp', 0); store.set('night1_done', true);
    Game.banner = { text: 'ANSWERED', over: 'NIGHT ONE', t: 0, hold: true };
    setTimeout(() => Game.onVictory(), 3200);
  },
  updateZone(dt) {
    const P = Player;
    const z = this.def.zones.find((q) => P.z < q.z0 && P.z > q.z1) || null;
    if (z !== this.zone) { this.zone = z; this.hzT = {}; if (z) { for (const k in z.hz) this.hzT[k] = z.hz[k] * rand(0.3, 0.6) + 0.6; if (z.prompt) Prompt.show(z.prompt, { dur: 3, key: 'zone' + z.z0 }); } }
    if (z) this.runHazards(z.hz, dt);
  },
  runHazards(hz, dt) {
    for (const k in hz) {
      this.hzT[k] = (this.hzT[k] ?? hz[k]) - dt;
      if (this.hzT[k] > 0) continue;
      this.hzT[k] = hz[k] * rand(0.8, 1.25);
      Game.fireHazard(k);
    }
  },
  // retry from the last checkpoint: wipe the fight, put the room back
  retry() { this.start(this.checkpoint); },
};
