// ─── Counterstance 3D · loop, modes (the night · arcade waves), the release ─
'use strict';

const STEP = 1 / 120;

// (The Arcade's waves live in arcade.js: Arcade.startWave and Arcade.spawnEnemy, which replace Game.startWave and Game.spawnEnemy
// through the Object.assign at its end. The first version that stood here, WAVES and proceduralWave, was removed 2026-10-05: it
// never ran, and read as if it did.)

const Game = {
  state: 'title', mode: 'story', moveDebug: false, pgStation: 0, wave: 1, queue: [], waveT: 0, interT: 0, hz: {}, hzT: {}, deathT: 0, release: null, banner: null, runT: 0,
  bestStreak: store.get('bestStreak', 0), bestWave: store.get('bestWave', 0), firstDebtShown: false, gatherK: 0,

  init() {
    R.init(document.getElementById('gl'));
    HUD.init();
    FX.init();
    Threats.init();
    World.build();
    World.load(TOMBAUGH[0]); // the title now belongs to the campaign's town
    Input.init(document.getElementById('gl'));
    window.addEventListener('resize', () => { R.resize(); HUD.resize(); });
    window.addEventListener('blur', () => { if (this.state === 'play') this.pause(); });
    // losing the mouse (Esc in the browser) mid-fight is a pause, not a dead camera
    document.addEventListener('pointerlockchange', () => { if (!Input.locked && this.state === 'play' && this.hadLock) this.pause(); this.hadLock = Input.locked; });
    Player.init(0, 39);
    Cam.yaw = Math.PI * 0.85; Cam.look.set(0, 1.3, 39);
    requestAnimationFrame((t) => this.frame(t));
  },
  // Close by default (Elden Ring); speed, falls and crowds pull it back (GDD 2).
  camDist() {
    const P = Player;
    if (P.aiming) return 2.5; // the grapple's aiming camera: in over the shoulder
    let spread = 0;
    for (const e of Enemies.list) if (e.alive) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < 16) spread = Math.max(spread, d); }
    const fight = spread > 0 ? clamp(4.6 + spread * 0.3, 4.6, 9) : 4.2;
    const hs = Math.hypot(P.vx, P.vz), fall = Math.max(0, -P.vy);
    let d = Math.max(fight, 4.2 + clamp((hs - 7.5) * 0.22, 0, 4) + clamp((fall - 12) * 0.05, 0, 5));
    if (P.waveCamT > 0) d = Math.max(d, 7.5 + (P.waveCamK || 1) * 1.3); // pulled back to watch the dive's wave roll out
    const ovCh = P.hero === 'vee' && VeeMove.overCharging(P);
    // Wide-lens close heroic chase: keeps Vee bold (~30-35% of screen height) while 80-86° FOV tears the runway & skyline past!
    if (P.rush && (P.coilT < 0 || ovCh)) d = P.hero === 'vee' ? clamp(d - 2.25, 3.15, 3.50) + softLv(P.rushBonus, 6) * 0.03 : Math.max(d + 1.6, 8.4) + softLv(P.rushBonus, 6) * 0.12;
    else if (P.hero === 'vee' && P.onGround && hs > 12) d = lerp(d, clamp(d - 1.85, 3.25, 3.70), sstep(12, 18, hs));
    d -= (P.rushCharge || 0) * (ovCh ? 0.48 : 0.7); // pulls taut during Iansan charge so release explodes outward
    if (P.state === 'grapple') d += 1.6; // pulled back: you see the swing
    if (P.state === 'elim' && P.elm && P.elm.chase) d = Math.max(d, 8); // level 3's chase crosses the roof and goes up: pulled back to hold it all (distance only, never the yaw)
    if (P.hardLock && P.hardLock.alive) d = Math.max(d, clamp(4.6 + Math.hypot(P.hardLock.x - P.x, P.hardLock.z - P.z) * 0.35, 4.6, 11)); // locked: far enough to hold you both
    return d;
  },

  // shared by both modes: a clean slate for the fight
  begin(fullReset) {
    Sim.seed(this.seed ?? Math.random() * 4294967296); // the simulation's own dice (util.js, CS-170): a fixed Game.seed replays a fight exactly
    Sound.init();
    this.state = 'play';
    Combat.reset(fullReset);
    Enemies.reset(); Threats.reset(); FX.reset(); Time.reset(); Input.clear(); Breakables.reset(); // a fight begins whole (CS-121)
    Sound.restoreMix(); // a death's muffle, a hush cut short: the mix starts clean (the user, 2026-10-02: "audio loss")
    Sound.prebake([...Sound.FIGHT_SOUNDS, ...(Player.def.sounds || [])]); // the sounds a fight makes many times a second, rendered ahead (CS-183): the world's and the hero's
    HUD.texts.length = 0; HUD.kanjis.length = 0;
    this.release = null; this.coil = null; this.interT = 0; this.acc = 0; this.queue = []; this.hz = {}; World.moonCut = 0; // (acc: the first step on the beat, not on the last fight's leftover time)
    Cam.cine = null; Cam.pitch = 0.2; Cam.distTarget = 4.2; Cam.dist = 4.2; this.moveDebug = false;
    Object.assign(Cam, { roll: 0, rollV: 0, rollBias: 0, idleT: 0, fovSpeed: 0, surgeLag: 0, focus: null }); // the camera's own leftovers, too (CS-179)
    // and the abilities' and the hero's: a Surge used before a restart kept doubling Weight into the next fight (found 2026-10-05,
    // the sweep: two identical runs split on it)
    Object.assign(Abilities, { surgeT: 0, cd: 0, cast: null, wheelCD: 0 }); Object.assign(Player, { chainHits: 0, idleT: 0, comboQueued: false, attackHeld: false }); // (a queued press carried over too: 2026-10-05)
    Menu.close();
    Input.lock(document.getElementById('gl'));
  },
  // Arcade: the endless waves on one rooftop.
  start(fromWave = 1) {
    this.mode = 'arcade';
    Arcade.score = 0; Arcade.shown = 0; // every start is a new run (a guest joining mid-run gets the host's score after)
    World.load('arena');
    this.begin(fromWave === 1);
    Player.init(0, 6); Player.fig.setVisible(true);
    Cam.yaw = Math.PI; Cam.look.set(0, 1.3, 6);
    this.startWave(fromWave);
  },
  // The movement playground: stations for every move, no enemies (playground.js).
  startPlayground(k = 0) {
    const debug = this.moveDebug;
    this.mode = 'playground';
    World.load(PLAYGROUND);
    const keepWeight = this.state === 'play' ? Combat.debt : 30, keepHero = this.state === 'play' && Player.def.carry ? Player.def.carry(Player) : null; // (what the hero holds rides along too: Clyde's gun)
    this.begin(true);
    this.moveDebug = debug;
    const st = PLAYGROUND.stations[k]; this.pgStation = k;
    Player.init(st.x, st.z); Player.y = st.y; Player.yaw = st.yaw; Player.apexY = st.y; Player.fig.setVisible(true); if (keepHero && Player.def.restore) Player.def.restore(Player, keepHero);
    Player.scarf.reset(st.x, st.y + 1.5, st.z); Player.hair.reset(st.x, st.y + 1.7, st.z); Player.tails[0].reset(st.x, st.y + 0.9, st.z); Player.tails[1].reset(st.x, st.y + 0.9, st.z);
    Cam.yaw = st.yaw + Math.PI; Cam.look.set(st.x, st.y + 1.3, st.z);
    Combat.debt = Math.max(keepWeight, 30);
    this.banner = { text: st.name, over: `STATION ${k + 1} OF 10`, t: 0 };
    Prompt.cur = null;
    if (st.note) Prompt.show(stationNote(st), { dur: 4, delay: 2.2 });
  },
  // Co-op: the playground's stations are each of yours alone. A number key takes only you there (no
  // reload, and the other's world doesn't move), so one of you can drill wall runs while the other spars.
  toStation(k) {
    if (this.release || Player.state === 'gather') return; // not mid-Counter
    const st = PLAYGROUND.stations[k]; this.pgStation = k;
    const side = Net.guest_ ? 1.6 : 0, ox = -Math.cos(st.yaw) * side, oz = Math.sin(st.yaw) * side; // the guest arrives a step to the side
    const P = Player, x = st.x + ox, z = st.z + oz, keepHero = P.def.carry ? P.def.carry(P) : null;
    P.init(x, z); P.y = st.y; P.yaw = st.yaw; P.apexY = st.y; P.fig.setVisible(true); if (keepHero && P.def.restore) P.def.restore(P, keepHero);
    P.scarf.reset(x, st.y + 1.5, z); P.hair.reset(x, st.y + 1.7, z); P.tails[0].reset(x, st.y + 0.9, z); P.tails[1].reset(x, st.y + 0.9, z);
    Cam.yaw = st.yaw + Math.PI; Cam.look.set(x, st.y + 1.3, z); Cam.cine = null;
    Combat.debt = Math.max(Combat.debt, 30);
    this.banner = { text: st.name, over: `STATION ${k + 1} OF 10`, t: 0 };
    FX.ring(x, st.y + 0.05, z, 0.3, 3, { color: '#e8e0d8', life: 0.5, thick: 0.06, ground: true });
    Prompt.cur = null; if (st.note) Prompt.show(stationNote(st), { dur: 4, delay: 1.2 });
  },
  retry() { if (this.mode === 'campaign') { Campaign.start(Campaign.checkpoint); return; } if (this.mode === 'playground') this.startPlayground(this.pgStation); else this.start(Settings.get('arcadeStart')); }, // the arcade: a new run, never the same wave again
  toTitle() {
    this.state = 'title'; this.mode = 'story';
    Enemies.reset(); Threats.reset(); FX.reset(); Time.reset(); Combat.reset(true);
    this.release = null; Cam.cine = null; Sound.gatherStop(true); Sound.unmuffle(0.2);
    World.load(TOMBAUGH[0]);
    Player.init(0, 39); Player.fig.setVisible(true);
    Cam.yaw = Math.PI * 0.85; Cam.look.set(0, 1.3, 39);
    Input.unlock(); Menu.open('title');
  },
  pause() { this.state = 'paused'; Menu.open('pause'); Sound.muffle(400, 0.1); Sound.holdStop(); Input.unlock(); },
  resume() { this.state = 'play'; Menu.close(); Sound.unmuffle(0.2); this.lastT = performance.now(); Input.clear(); Input.lock(document.getElementById('gl')); },
  remaining() { return (Net.guest_ ? Net.rem : this.queue.length) + Enemies.list.filter((e) => e.alive).length; }, // co-op guest: the host's queue, as it says

  // ── events ─────────────────────────────────────────────────────────────────
  onParry(s, manual) {
    this.lastParryAt = Time.real;
    if (!s.friendly) Net.onParry(); // co-op: answering together (IN STEP)
    Touch.buzz(14);
    if (this.mode === 'playground' || this.mode === 'campaign' || this.mode === 'prologue') return;
    if (!s.friendly) Arcade.onParry();
    if ((this.mode !== 'arcade' || this.wave === 1) && manual) Prompt.show('Answered.', { dur: 1.6, key: 'answered' });
    if (Combat.debt >= Tune.get('costRelease') && !this.firstDebtShown) {
      this.firstDebtShown = true;
      setTimeout(() => Prompt.show('Every parry is Weight.', { sub: `HOLD ${Input.label('release')} TO GATHER A COUNTER · LET GO TO UNLEASH IT`, dur: 6, key: 'debt' }), 900);
    }
    if (s.weight === 'heavy') Prompt.show('Heavy — held. That cost you ground, not blood.', { dur: 3, key: 'heavyDone' });
  },
  onFlowStart() {},
  onFlowEnd(n) {
    if (n >= 3) FX.text(Player.x, Player.y + 2.5, Player.z, `THE WALL  ×${n}`, { size: n >= 10 ? 30 : 24, color: '#fff', life: 1.6, pop: 1.8, cheer: true });
    Prompt.show('That was one decision.', { dur: 3.2, key: 'wall' });
  },
  onBarrageTell(e) {
    if (e.type === 'gunner') Prompt.show('BARRAGE — parry only the FIRST shot.', { sub: 'YOUR BLADE ANSWERS THE REST', dur: 3.2, key: 'barrage' });
    if (e.type === 'dancer') Prompt.show('Read the front of it.', { dur: 2.4, key: 'hundred' });
    if (e.type === 'caster') Prompt.show('A beam is a barrage too. Meet the front of it.', { dur: 3, key: 'beam' });
  },
  onTierUp(t) {
    Sound.tierUp(t);
    if (t > HUD.seenTiers) { HUD.seenTiers = t; store.set('seenTiers', t); }
    FX.text(Player.x, Player.y + 2.8, Player.z, tierName(t), { size: 24, color: tierColor(t, 78), life: 1.4, pop: 2, cheer: true });
    FX.ring(Player.x, Player.y + 0.05, Player.z, 0.4, 6, { color: tierColor(t, 70), life: 0.6, thick: 0.05, ground: true });
    // the streak isn't a currency (the user, 2026-09-29: "it feels like there's something I can use resonance on"): say what it does, once a session
    if (!this.toldStreak) { this.toldStreak = true; HUD.notes.push({ text: `A STREAK ISN'T SPENT · EACH TIER: COUNTERS +12% · A HIT ENDS IT`, t: 0, color: tierColor(t, 78) }); }
  },
  onGatherStart() {},
  onEnemyKilled(e) {
    if (e) Arcade.onKill(e);
    // chiburi: the last one near you down, the blade is flicked clean (a beat later, if you're standing and free)
    if (e && !Enemies.list.some((q) => q.alive && q !== e && Math.hypot(q.x - Player.x, q.z - Player.z) < 11)) Player.chiburiAt = Player.time + 0.45;
    this.lastKillAt = Time.real;
    // the last body of a wave: a full stop (not after a parried shot's kill, so no parry ever looks different)
    const last = this.mode === 'arcade' && this.queue.length === 0 && !Enemies.list.some((q) => q.alive && q !== e);
    if (last && Time.real - (this.lastParryAt || -9) > 0.15) {
      Net.muted++;
      try {
        Time.freeze(0.08); FX.blackout(0.5); Cam.punchZoom(0.05); Sound.hush(0.3); Sound.lastKill();
        if (e) FX.impactFrame(e.x, e.y + 1.1 * e.scale, e.z, { dur: 0.12, mode: 'due', color: '#ffffff', chain: true, cut: 'kill' });
        Time.slowmo(0.35, 0.2, 0.5); // solo only (a no-op in co-op)
      } finally { Net.muted--; }
    }
  },
  // A boss falls: one still. Crimson into ink, the lights out, the world split once along the cut,
  // the sheath's chin, then the halves part (enemies.js corpse holds 0.55 s). Letterbox bars while it holds.
  bossKill(e, h, dir) {
    Net.muted++;
    try {
      const c = e.center;
      Time.freeze(0.16); FX.blackout(1.4); Sound.hush(0.35); Sound.finisherKill(0.16);
      FX.impactFrame(c[0], c[1], c[2], { dur: 0.09, mode: 'color', color: '#b0001e' }); FX.impactFrame(c[0], c[1], c[2], { dur: 0.18, mode: 'due', color: '#b0001e', chain: true, cut: 'finisher' }); // (on Cut-in the second call is the whole cut-in, in the crimson)
      FX.split = { t: 0, dur: 1.1, ang: Math.atan2(dir[1], dir[0]) * 0.3, x: c[0], y: c[1], z: c[2], count: 1 };
      setTimeout(() => Sound.say('sheath', { v: 'boss' }), 350);
      Time.slowmo(0.35, 0.3, 0.4); // solo only
      this.tableauT = 2.4; Touch.haptic('boss');
    } finally { Net.muted--; }
  },
  onPerfectDodge() {
    Prompt.show('Read. Cut back while the world is slow.', { sub: `${Input.label('attack')} — COUNTER`, dur: 3.2, key: 'dodge' });
  },
  onPlayerDeath() {
    Sound.gatherStop(true);
    if (Net.connected) { Net.onDown(); return; } // co-op: down, not out (net.js revives you)
    this.state = 'dead'; this.deathT = 0; this.deathAt = Time.real; this.saveBests();
    Net.muted++; try { FX.impactFrame(Player.x, Player.y + 1.1, Player.z, { dur: 0.1, mode: 'color', color: '#ff2040' }); Sound.muffle(260, 0.8); } finally { Net.muted--; }
  },
  saveBests() {
    if (Combat.best > this.bestStreak) { this.bestStreak = Combat.best; store.set('bestStreak', this.bestStreak); }
    if (this.mode === 'arcade' && this.wave > this.bestWave) { this.bestWave = this.wave; store.set('bestWave', this.bestWave); }
  },
  fireHazard(k) {
    if (Net.guest_) return; // co-op: the host's world, the host's hazards
    const heroes = [Player]; if (Net.host_ && Partner.here && Partner.state !== 'dead') heroes.push(Partner); // co-op: the sky picks either of you
    this.hazardAt(k, Player.state === 'dead' && heroes.length > 1 ? Partner : pick(heroes));
  },
  hazardAt(k, P) { // one hazard, aimed at one hero (the arcade's timers, and the playground's menu)
    if (k === 'lightning') { const [x, z] = World.clampInside(P.x + P.vx * 0.5 + rand(-0.6, 0.6), P.z + P.vz * 0.5 + rand(-0.6, 0.6), 1); Threats.lightning(x, z); }
    if (k === 'rain') Threats.debrisRain(randi(5, 7 + Math.floor(this.wave / 4)), 0.1 + this.wave * 0.01, P);
    if (k === 'artillery') Threats.artillery(P);
    if (k === 'sniper') Threats.sniper(P);
    if (k === 'embers') Threats.emberFall(P, randi(6, 8 + Math.floor(this.wave / 5)));
    if (k === 'gust') Threats.gust(P);
    if (k === 'collapse') { Threats.collapse(P); if (P === Player) Prompt.show('Look up.', { dur: 1.6, key: 'collapse' }); }
  },

  // ═════════════════════════════════════════════════════════════════════════
  //  THE DEBT COMES DUE
  // ═════════════════════════════════════════════════════════════════════════
  startRelease(level) {
    Player.sheathed = false; // drawn
    const P = Player, debt = this.counterCost('release'), L = Math.max(1, level), lvMult = 1 + 0.35 * (L - 1);
    Combat.debt -= debt; Combat.stats.releases++; // its price only (2026-10-05)
    Sound.gatherStop(true);
    P.state = 'release'; P.hyperarmor = 99; P.vx = P.vy = P.vz = 0;
    const Rr = (9 + 0.6 * debt) * (0.85 + 0.15 * L);
    const x0 = P.x, y0 = P.y, z0 = P.z;
    const targets = Enemies.list.filter((e) => e.alive && e.state !== 'spawn' && Math.hypot(e.x - x0, e.z - z0) < Rr);
    targets.sort((a, b) => Math.hypot(a.x - x0, a.z - z0) - Math.hypot(b.x - x0, b.z - z0));
    const dmg = (40 + 12 * debt) * lvMult * (1 + 0.12 * Combat.tier);
    const nSlash = Math.min(48, Math.max(targets.length * 2, 3 + Math.floor(debt * 0.9)));
    // where you reappear: past the farthest target
    let ex = x0 + Math.sin(P.yaw) * 4, ez = z0 + Math.cos(P.yaw) * 4;
    if (targets.length) { const l = targets[targets.length - 1], dx = l.x - x0, dz = l.z - z0, d = Math.hypot(dx, dz) || 1; ex = l.x + dx / d * 1.8; ez = l.z + dz / d * 1.8; }
    [ex, ez] = World.clampInside(ex, ez, 1);
    if (World.groundAt(ex, ez, y0 + 1) < y0 - 1) { ex = x0; ez = z0; } // never reappear over a drop
    let cx = x0, cz = z0; for (const t of targets) { cx += t.x; cz += t.z; } cx /= targets.length + 1; cz /= targets.length + 1;
    this.release = { t: 0, phase: 'draw', debt, L, power: debt * lvMult, R: Rr, x0, y0, z0, ex, ez, cx, cz, targets, dmg, nSlash, slashes: 0, lines: [], orbit: Math.atan2(Cam.pos.x - cx, Cam.pos.z - cz) };
    Time.ambientTarget = 1; Time.ambient = 1;
    FX.impactFrame(x0, y0 + 1.1, z0, { dur: 0.12, mode: 'release', color: COL.gold, cut: 'counter' });
    Sound.releaseSlash(0);
    Cam.punchZoom(0.08);
  },
  updateRelease(dtReal) {
    if (this.release.form === 'kagura') return this.updateKagura(dtReal); // the other Counters (counters.js)
    if (this.release.form === 'star') return this.updateStar(dtReal);
    if (this.release.form === 'thunder') return this.updateThunder(dtReal);
    const r = this.release, P = Player, SL = 0.048;
    r.t += dtReal;
    if (r.phase === 'draw' && r.t >= 0.12) { r.phase = 'slash'; r.t = 0; P.visible = false; FX.ghost(P, COL.gold, 0.9, 0.6); }
    if (r.phase === 'slash') {
      // the camera circles the fight while the web is drawn
      r.orbit += dtReal * 0.9;
      const rad = 8 + r.R * 0.25;
      Cam.cine = { pos: new V3(r.cx + Math.sin(r.orbit) * rad, P.y + 3.4, r.cz + Math.cos(r.orbit) * rad), look: new V3(r.cx, P.y + 1.1, r.cz), k: 5, fovAdd: 6, roll: 0.08 + Math.sin(Time.real * 3.1) * 0.04 };
      while (r.slashes < r.nSlash && r.t >= r.slashes * SL) {
        const i = r.slashes, tg = r.targets.length ? r.targets[i % r.targets.length] : null;
        let c;
        if (tg && i < r.targets.length * 2) { c = tg.center; tg.hitFlash = 1; }
        else { const a = rand(0, TAU), d = rand(1, r.R * 0.7); c = [r.x0 + Math.cos(a) * d, r.y0 + rand(0.5, 3.5), r.z0 + Math.sin(a) * d]; }
        const d = norm3(rand(-1, 1), rand(-0.7, 0.7), rand(-1, 1)), len = rand(3, 5.5) + r.debt * 0.08;
        const ln = [c[0] - d[0] * len / 2, c[1] - d[1] * len / 2, c[2] - d[2] * len / 2, c[0] + d[0] * len / 2, c[1] + d[1] * len / 2, c[2] + d[2] * len / 2];
        r.lines.push(ln);
        FX.slashLine(...ln, { color: '#fff', width: 0.07, life: 1.6 });
        FX.slashLine(...ln, { color: COL.gold, width: 0.18, life: 0.25 });
        FX.burst(c[0], c[1], c[2], 8, { speed: [3, 9], colors: ['#fff', COL.gold], life: [0.1, 0.3], grav: 0 });
        Sound.releaseSlash(i);
        Cam.addTrauma(0.1);
        r.slashes++;
      }
      if (r.slashes >= r.nSlash && r.t >= r.nSlash * SL + 0.08) {
        r.phase = 'appear'; r.t = 0;
        P.x = r.ex; P.z = r.ez; P.y = World.groundAt(r.ex, r.ez, r.y0 + 1); P.visible = true;
        P.yaw = Math.atan2(r.ex - r.x0, r.ez - r.z0);
        P.anim.play(A.releaseOut, 1); P.anim.clipStart = copyPose(A.ZANSHIN);
        P.scarf.reset(P.x, P.y + 1.5, P.z); P.hair.reset(P.x, P.y + 1.7, P.z); P.tails[0].reset(P.x, P.y + 0.9, P.z); P.tails[1].reset(P.x, P.y + 0.9, P.z); P.smear.hist.length = 0;
        FX.ring(P.x, P.y + 1, P.z, 1.6, 0.1, { color: COL.gold, life: 0.3 });
        // the hero shot: low, in front of them, the web hanging behind
        const f = [Math.sin(P.yaw), Math.cos(P.yaw)], rt = [-Math.cos(P.yaw), Math.sin(P.yaw)];
        Cam.cine = { pos: new V3(P.x + f[0] * 3.6 + rt[0] * 1.4, P.y + 0.7, P.z + f[1] * 3.6 + rt[1] * 1.4), look: new V3(P.x - f[0] * 1.5, P.y + 1.4, P.z - f[1] * 1.5), k: 9, fovAdd: -6, roll: 0.2, cut: 'hero' + (r.uid || (r.uid = Math.random())) };
        Sound.muffle(300, 0.1);
      }
    }
    if (r.phase === 'appear') {
      P.time += dtReal; P.animate(dtReal * 0.9);
      if (r.t >= 0.6 && !r.clicked) { r.clicked = true; Sound.flowEnd(0); FX.star(P.J.pom.x, P.J.pom.y, P.J.pom.z, 1, { color: '#fff', life: 0.2 }); }
      if (r.t >= 0.62) { r.phase = 'due'; r.t = 0; Sound.release({ power: r.power / 8 }); FX.impactFrame(P.x, P.y + 1.1, P.z, { dur: 0.16, mode: 'due', color: COL.red }); }
    }
    if (r.phase === 'due' && r.t >= 0.16 && !r.paid) { r.paid = true; this.payDebt(r); }
    if (r.phase === 'due' && r.t >= 0.55) { P.state = 'free'; P.hyperarmor = 0.8; P.anim.done = true; Cam.cine = null; Cam.distTarget = this.camDist(); this.release = null; }
  },
  payDebt(r) {
    const P = Player, big = r.debt >= 12, huge = r.debt >= 22;
    for (const ln of r.lines) { FX.slashLine(...ln, { color: '#fff', width: 0.11, life: 0.6 }); FX.slashLine(...ln, { color: COL.gold, width: 0.22, life: 0.3 }); }
    for (const e of r.targets) {
      if (!e.alive) continue;
      const c = e.center;
      e.takeHit({ dmg: r.dmg, dir: [e.x - r.x0, e.z - r.z0], power: 3, kind: 'release', launch: 9 });
      FX.glow(c[0], c[1], c[2], 1.6, COL.gold, 0.3);
      FX.burst(c[0], c[1], c[2], 34, { speed: [5, 18], colors: ['#fff', COL.gold, COL.red], life: [0.2, 0.7] });
    }
    for (const p of Threats.projs) if (!p.reflected && Math.hypot(p.x - P.x, p.z - P.z) < r.R + 4) { Threats.kill(p); FX.burst(p.x, p.y, p.z, 6, { colors: [COL.gold, '#fff'], speed: [1, 5], life: [0.2, 0.5] }); }
    for (const b of Threats.beams) b.dead = true;
    // the world bends
    FX.split = { t: 0, dur: 0.75 + Math.min(1, r.debt / 30) * 0.5, ang: rand(-0.35, 0.35), x: P.x, y: P.y + 1.2, z: P.z, count: huge ? 3 : big ? 2 : 1 };
    FX.shockwave(P.x, P.y + 1, P.z, 2.2, 1.1);
    FX.screenFlash(0.5, '#fff8e8'); FX.chroma = 1.4;
    FX.keyLight(P.x, P.y + 1.5, P.z, 4, COL.gold);
    Cam.addTrauma(1.1); Cam.punchZoom(-0.14);
    Time.slowmo(0.12, 0.25, 1.1);
    for (let i = 0; i < Math.min(5, 2 + Math.floor(r.debt / 8)); i++) FX.ring(P.x, P.y + 0.06, P.z, 0.5 + i * 0.6, r.R * (0.6 + i * 0.3), { color: i % 2 ? COL.gold : '#fff', life: 0.6 + i * 0.15, thick: 0.05, ground: true });
    FX.dust(P.x, P.y, P.z, 30, { speed: 9, size: [0.4, 1.1] });
    for (let i = 0; i < 50 + r.debt * 3; i++) FX.ember(P.x + rand(-r.R, r.R), P.y + rand(0, 6), P.z + rand(-r.R, r.R), { vx: rand(-3, 3), vy: rand(1, 6), vz: rand(-3, 3), life: rand(1, 2.5), size: rand(0.04, 0.09), color: pick([COL.gold, COL.ember, '#fff']) });
    if (big) World.moonCut = Math.min(1.5, (r.debt - 8) / 16);
    if (huge) FX.skyTear = 1;
    FX.text(P.x, P.y + 2.2, P.z, huge ? 'PAID IN FULL' : big ? 'COLLECTED' : 'PAID', { size: huge ? 34 : big ? 28 : 24, color: COL.gold, life: 1.8, pop: 2.2, cheer: true });
    this.lastPayAt = Time.real;
    Prompt.show(r.debt >= 20 ? 'How much more was there?' : 'One more parry would have made that bigger.', { dur: 3, key: r.debt >= 20 ? 'more' : 'onemore' });
  },

  // ═════════════════════════════════════════════════════════════════════════
  frame(now) {
    requestAnimationFrame((t) => this.frame(t)); // first: one bad frame must never stop the game (it froze once in co-op)
    try {
      if (Gfx.skip(now)) return; // the frame-rate cap (Settings → Graphics): this display frame comes too soon
      const raw = (now - (this.lastT || now)) / 1000, dtReal = clamp(raw, 0, 0.05); this.dtRaw = raw; // the clamp protects the simulation; the F3 overlay reads raw (2026-10-12: clamped, it hid every stall past 50 ms)
      this.lastT = now; Gfx.dynTick(raw); // (dynamic resolution, if it's on)
      FX.frame++; // (the drawn-frame clock: an effect's hold and step count on it, js/fx.js FX.tl; once here, never in FX.update or the draw)
      if (R.sizeKey !== window.innerWidth + 'x' + window.innerHeight) { R.resize(); HUD.resize(); }
      Input.pollPad();
      if (Input.take('mute', 1)) Sound.setMuted(!Sound.muted);
      if (this.state === 'play' && Input.take('pause', 1)) this.pause();
      if (this.state === 'play' || this.state === 'dead' || (this.state === 'paused' && Time.coop)) this.tick(dtReal); // co-op: the world doesn't stop for a menu (a partner on another machine; the stand-in's stops with you)
      else if (this.state === 'cutscene') Cutscene.tick(dtReal); // a story scene: its own clock, no input but skip
      else if (this.state === 'viewer') Viewer.tick(dtReal); // the model viewer (viewer.js): the hero posed, the camera the user's
      else this.idle(dtReal);
      if (typeof Campaign !== 'undefined') Campaign.tick(dtReal);
      if (typeof Prologue !== 'undefined') Prologue.tick(dtReal); // the montage (prologue.js): its memories run in 'cutscene' (no HUD) or, the fight at 14, in 'play'
      Net.tick(dtReal); // co-op: the link runs whatever the screen (title, menus, death)
      Touch.tick(dtReal); // phone controls: shown only while playing
      if (typeof Preview !== 'undefined' && Preview.on) Preview.tick(dtReal); // (the settings' live window: preview.js)
      if (!this.noDraw) this.draw(dtReal); // (a replay running ahead draws nothing: replay.js)
    } catch (e) { if (!this.errAt || now - this.errAt > 3000) { this.errAt = now; console.error('frame', e); } }
  },
  idle(dtReal) { // title / pause: the world keeps breathing
    if (this.state === 'title') { // the title shot: low, close, the hero standing to the right, the city behind, a slow drift
      const P = Player, t = performance.now() / 1000, a = (this.titleYaw ?? (this.titleYaw = Math.PI * 0.85)) + Math.sin(t * 0.06) * 0.2;
      P.time += dtReal; P.yaw = a - 0.55; P.animate(dtReal);
      const rx = Math.cos(a), rz = -Math.sin(a);
      Cam.cine = { menu: true, k: 1.4, fovAdd: -10, pos: new V3(P.x + Math.sin(a) * 4.4, P.y + 0.95 + Math.sin(t * 0.13) * 0.08, P.z + Math.cos(a) * 4.4), look: new V3(P.x - rx * 1.6, P.y + 1.45, P.z - rz * 1.6) };
      Cam.update(dtReal, null);
    }
    World.update(this.state === 'title' ? dtReal : 0, 0.3);
    FX.update(this.state === 'title' ? dtReal : 0, dtReal);
  },
  tick(dtReal) {
    Time.update(dtReal); ParryTeach.tick(dtReal);
    Player.realUpdate(dtReal);
    Combat.update(dtReal);
    if (this.release) this.updateRelease(dtReal);
    if (this.coil) this.tickCoil(dtReal); // the Flame Dance's coil hangs on after the Counter (counters.js)
    const frozen = !!this.release && !Time.coop; // solo: a Counter holds the world. Co-op: never (the partner's world is the same world); the caster is armoured, not frozen in time
    this.acc = (this.acc || 0) + (frozen ? 0 : dtReal * Time.scale);
    // (a nanosecond of float dust is no step and no leftover: a frame's 1/60 s came 1e-14 s short of two steps, so the dust the
    // accumulator carried decided whether a frame ran one step or two, and two identical fights parted on it, 2026-10-17, CS-234)
    let steps = 0;
    while (this.acc >= STEP - 1e-9 && steps < 8 && !Time.held) { this.acc -= STEP; steps++; this.simulate(STEP); }
    if (this.acc < 1e-9) this.acc = 0;
    // bullet time: the world slowed, the hero on real time (Time.heroOwn, a lease a move renews while it wants it: Clyde's PULL, pull.js).
    // His steps are the same steps, only counted on the real clock, so he moves and aims at his own pace while everything else hangs
    if (Time.ownClock && !this.release && this.state !== 'paused' && Time.hitstop <= 1e-6 && !Time.held) { this.hacc = (this.hacc || 0) + dtReal; let n = 0; while (this.hacc >= STEP - 1e-9 && n++ < 8) { this.hacc -= STEP; Player.update(STEP); } if (this.hacc < 1e-9) this.hacc = 0; } else this.hacc = 0;
    Perf.steps = steps;
    TownStructure.frame(steps * STEP); // (what is only seen of a place, its people and crowd: once a drawn frame, over the game time its steps covered)
    if (frozen) { FX.update(dtReal * (this.release.fxRate ?? 0.25)); World.update(dtReal * 0.2, World.storm); Enemies.updateCorpses(dtReal); }
    FX.realTick(dtReal); // flashes, shockwaves and the blackout run on real time, every frame
    HUD.update(dtReal); Prompt.update(dtReal);
    if (this.banner) { this.banner.t += dtReal; if (this.banner.t > 2.4 && !this.banner.hold) this.banner = null; }
    this.gatherK = damp(this.gatherK, Player.state === 'gather' ? 1 : 0, 6, dtReal);
    if (Player.state !== 'gather' && !this.release) Cam.distTarget = this.camDist() * (Boss.held ? 1.8 : 1); // (held up in a phase boss's grip: pulled back to see the two of you, never turned: boss.js)
    Cam.update(dtReal, Input.look(dtReal));
    Sound.setPulse(Player.state === 'dead' ? 0 : Combat.tier, Player.state === 'gather' || this.release ? 'gather' : 'normal');
    Sound.tickAmbience(dtReal, World.storm); Music.update(); Arcade.tick(dtReal);
    Sound.guard(dtReal, this.state === 'play', !!this.release || Combat.flow.active || Player.state === 'gather');
    if (this.state === 'dead') {
      this.deathT += dtReal;
      if (this.mode === 'playground' && this.deathT > 1.2) this.startPlayground(this.pgStation); // the playground just puts you back
      else if (this.deathT > 1.9 && this.mode !== 'playground') { this.state = 'deadmenu'; Menu.showDead(); Input.unlock(); } // the fall is given its time before the menu
    }
  },
  simulate(dt) {
    Time.game += dt;
    this.waveT += dt;
    World.update(dt, World.storm);
    if (!this.release && this.state !== 'paused' && !(Time.coop && Time.hitstop > 1e-6) && !Time.ownClock) Player.update(dt); // paused in co-op: the hero waits, the world goes on; a co-op hit-stop holds only you
    Enemies.update(dt); Cycle.frame(dt); // (the cycle: the partner's bike followed, a rider kept on the seat, a leg's end; cycle.js)
    Threats.update(dt); Breakables.update(dt);
    FX.update(dt);
    if (this.mode === 'story') return; // (the title's own mode: Night One, the rooftop night it ran, went 2026-10-29, CS-055)
    if (this.mode === 'playground' || this.mode === 'campaign' || this.mode === 'prologue') return;
    for (let i = this.queue.length - 1; i >= 0; i--) { const q = this.queue[i]; if (this.waveT >= q.t && Enemies.list.length < Seats.cap() && !Seats.holding) { this.queue.splice(i, 1); this.spawnEnemy(q); } }
    const live = this.state === 'play' || (this.state === 'paused' && Time.coop);
    const hzK = [0, 0.55, 1, 1.6][Settings.get('hazards')] ?? 1; // Settings → Hazards: off, calm, normal, wild
    this.hzGap = Math.max(0, (this.hzGap || 0) - dt);
    if (live && hzK > 0 && this.waveT > 3 && this.remaining() > 0) {
      for (const k in this.hz) {
        this.hzT[k] -= dt * hzK;
        if (this.hzT[k] > 0 || this.hzGap > 0) continue;
        this.hzT[k] = this.hz[k] * rand(0.8, 1.25);
        this.hzGap = 2.6 / hzK; // one at a time: a breath between them
        this.fireHazard(k);
      }
    }
    if (live && !Net.guest_ && this.queue.length === 0 && Enemies.list.length === 0 && this.waveT > 2 && !this.interT && !this.release && Time.real - (this.lastPayAt || -9) > 1.4 && Time.real - (this.lastKillAt || -9) > 0.8) { // the last kill holds a beat before the tally
      Arcade.onCleared(); // the tally, the rewards (arcade.js)
    }
    if (this.interT) {
      this.interT += dt;
      // Arcade is for fun first (the user, 2026-09-28): the break after a wave stays (the tally, a breath, a revive),
      // but once the tally has shown, anyone who's ready attacks and the next wave comes at once
      if (this.interT > 0.9 && !this.skipHinted) { this.skipHinted = true; HUD.notes.push({ text: `${Input.label('attack')} · NEXT WAVE NOW`, t: 0, color: '#e8e0d8' }); }
      if (this.interT > 0.9 && this.interT <= 2.6 && Time.real - (Player.attackPressAt ?? -9) < 0.15) { Player.attackPressAt = -9; if (Net.guest_) Net.send('ev', { t: 'skip' }); else this.skipBreak(); }
      if (this.interT > 2.6) this.skipBreak();
    }
  },
  skipBreak() { if (!this.interT) return; this.interT = 0; this.skipHinted = false; this.saveBests(); this.startWave(this.wave + 1); },
  draw(dtReal) {
    // the new title (CS-202) replaces the old one's 3D backdrop entirely: while it exists, nothing of the old scene is drawn on the title, even
    // before it covers the screen or behind settings opened from it (2026-10-07: "for half second I still see the old Ashina backdrop")
    if (this.state === 'title' && Title.on && !(typeof Preview !== 'undefined' && Preview.on)) { if (!this.titleCleared) { this.titleCleared = true; const r = R.renderer, c0 = r.getClearColor(new THREE.Color()), a0 = r.getClearAlpha(); r.setRenderTarget(null); r.setClearColor(0x000000, 1); r.clear(); r.setClearColor(c0, a0); } return; }
    this.titleCleared = false;
    if (this.still()) return;
    Net.muted++; // what's drawn every frame here is drawn on both machines already: don't send it
    try { this.drawScene(dtReal); } finally { Net.muted--; }
  },
  // Paused, or on the death menu, alone (2026-12-09: the whole scene was drawn every frame behind the menu, 53 a second measured): nothing
  // moves, so the last frame drawn stays on the canvas. Drawn again only when the picture could change: the canvas resized (the window,
  // Resolution, dynamic resolution), any Setting changed (Anti-aliasing, the look), the settings' live window closing; a few frames each
  // time, so a change that settles over a frame or two is shown settled. The live window (preview.js) draws every frame as before, and a
  // co-op pause, whose world goes on, too
  still() {
    const on = !Time.coop && (this.state === 'paused' || this.state === 'deadmenu') && !(typeof Preview !== 'undefined' && Preview.on);
    if (!on) { this.stillKey = null; return false; }
    const cv = R.renderer && R.renderer.domElement, key = (cv ? cv.width + 'x' + cv.height : '') + '|' + R.sizeKey + '|' + JSON.stringify(Settings.v);
    if (key !== this.stillKey) { this.stillKey = key; this.stillN = 3; }
    if (this.stillN > 0) { this.stillN--; return false; }
    return true;
  },
  drawScene(dtReal) {
    Perf.begin();
    if (typeof Oath !== 'undefined') Oath.pre(dtReal); // a downed body's pose, solved lying, before it's drawn (oath.js)
    Player.render();
    if (this.state === 'viewer') Viewer.afterHero();
    Partner.render();
    if (typeof Oath !== 'undefined') Oath.render(); // ...and laid down about its hips (oath.js)
    Enemies.render(); Cycle.render();
    Threats.render();
    FX.sync();
    HeroFigure.finishAll(); // (the heroes' bodies a worker was finishing, dress.js bodyStart: done before the draw, and where the checks skip R.render)
    R.render();
    Perf.end(this.dtRaw ?? dtReal);
    HUD.draw();
    if (this.state === 'viewer') Viewer.afterDraw();
  },
};
