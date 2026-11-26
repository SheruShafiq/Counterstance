// ─── Counterstance 3D · the co-op stand-in: a second player for testing co-op alone (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "a bot second player that joins a co-op session, so
// co-op can be tested without your wife or a second MacBook ... it doesn't need to be smart, just present"). Pause → Co-op stand-in:
// a second copy of the game in a hidden frame of this page joins yours as the guest, over the real co-op link (WebRTC on this machine,
// no internet: the co-op scripts' way, dev/campaign-coop.mjs), so every co-op path runs: the world shared, the enemies replicated, slow
// motion off (rule 4), the partner's HUD and sounds. It draws nothing, plays nothing aloud and writes nothing to this browser's storage;
// a small brain plays it: it follows you, fights the nearest enemy, parries most blows (not all), jumps and dashes now and then.
// Production since 2026-10-26 (HQ: on by default at a desk, off on a phone until the user has tried it there: Settings → Partner's default
// is the device's, input.js). Since 2026-10-26 it is also the solo campaign's partner (HQ: "a second player over a loopback link, so the co-op path is the only path",
// rule 11): Settings → Partner (on, localhost) brings it into a solo campaign's play by itself, linked inside the page (Net.linkLocal, a
// MessageChannel: no WebRTC, so it links in iOS Safari too); it is the other hero exactly as a remote player is (its figure, health,
// parries, hits, downed and revived, the oath). The story's scenes keep Story.mate: none starts it, and the story thread hands over with
// Partner.local.on() / off().
const Bot = {
  frame: null, busy: false, local: false,
  get on() { return !!this.frame; },
  get realLinkPending() { return !Net.local && (Net.peer || (Net.pc && !['closed', 'failed', 'disconnected'].includes(Net.pc.connectionState))); },
  async start(o = {}) {
    if (this.frame || this.busy || this.realLinkPending) return; if (Net.connected) { if (!o.quiet) HUD.notes.push({ text: 'ALREADY IN CO-OP', t: 0, color: '#e8e0d8' }); return; }
    this.busy = true; this.local = !!o.local; const say = (t) => { if (!o.quiet) HUD.notes.push({ text: t, t: 0, color: '#9ad8ff' }); }; say('THE STAND-IN IS COMING…');
    const f = this.frame = document.createElement('iframe'); f.src = location.pathname + (TOMBAUGH_WORKERS ? '?bot=1&tombaughWorkers=1' : '?bot=1'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:0.01;border:0;pointer-events:none;z-index:-1'; // (on screen and same-origin, so its frames keep running)
    document.body.appendChild(f);
    try {
      // (its game's names are the frame's own globals, not its window's properties: reached through its eval)
      const g = (name) => f.contentWindow.eval(name), W = await this.until(() => g("typeof Net !== 'undefined' && typeof BotBrain !== 'undefined' && BotBrain.ready") && g('Net'), this.local ? 120000 : 30000); // (the solo partner boots beside a fight already running: on a phone, slowly)
      if (this.frame !== f) return;
      if (Net.connected || this.realLinkPending) { this.stop(); return; } // a real partner arrived while the frame was booting
      if (this.local) { const mc = new MessageChannel(); Net.linkLocal(mc.port1, 'host'); W.linkLocal(mc.port2, 'guest'); await this.until(() => Net.connected && W.connected, 20000); } // (inside the page)
      else { const ice = Net.ICE; Net.ICE = []; W.ICE = []; // (one machine: its own addresses are enough, no STUN to wait on)
        try { const offer = await Net.host(), answer = await W.join(offer); await Net.accept(answer); await this.until(() => Net.connected && W.connected, 20000); }
        finally { Net.ICE = ice; } }
      say('THE STAND-IN JOINED'); this.busy = false;
    } catch (e) { if (this.frame === f) { say("THE STAND-IN COULDN'T JOIN: " + e.message); this.stop(); } }
  },
  // only its own link goes with it: a real partner who just connected (Net.local gone) stays (2026-10-30: a guest joining a solo campaign
  // lost the link the frame after it opened, watch() stopping the stand-in, and each machine went on with a stand-in of its own)
  stop() { const f = this.frame; this.frame = null; this.busy = false; this.local = false; this.auto = false; if (Net.connected && Net.local) Net.leave(true); if (f) f.remove(); },
  // the solo partner's own rule, once a second: in a solo campaign's play with the setting on and no story scene running, it comes; it goes
  // when the campaign does, or when a real partner's link replaces it (?partner=1 brings it to any mode: the phone's measurement)
  watch() {
    if (/[?&]bot=1/.test(location.search)) return;
    const any = /[?&]partner=1\b/.test(location.search), scene = typeof Story !== 'undefined' && Story.scene;
    const want = Game.state === 'play' && !scene && ((any && DEV_HOST) || (Game.mode === 'campaign' && Settings.get('partner') && !this.declined));
    if (this.frame && this.auto && !this.busy && (!Net.local || (!any && Game.mode !== 'campaign' && Game.state !== 'paused'))) { this.stop(); return; } // (only one it brought itself)
    if (want && !this.frame && !this.busy && !Net.connected) { this.start({ local: true, quiet: true }); this.auto = true; }
  },
  toggle() { this.on ? this.stop() : this.start(); },
  // ── V swaps (CS-033; GDD 3.7b §5, the user, 2026-10-02: "both players need to be on field at at all times, and then on V you just swap the
  // character like FF7 remake series"): solo with the partner in the page, V puts you in the other hero where it stands, and the partner in
  // the one you were, at once; each hero keeps its own health, streak and gun (Clyde's follows him), the Weight is one pool. The camera is
  // never turned (rule 5): it keeps its yaw and its follow carries it to the new place. Real co-op: V does nothing. Localhost first (DEV_HOST).
  SWAP_FROM: new Set(['free', 'attack', 'dash', 'slide']),
  snap(P) { const g = P.gun; return { h: P.hero, x: r3(P.x), y: r3(P.y), z: r3(P.z), yaw: r3(P.yaw), vx: r3(P.vx), vy: r3(P.vy), vz: r3(P.vz), og: P.onGround ? 1 : 0, hp: Math.round(P.hp), sk: Combat.streak, ti: Combat.tier, g: g ? { a: g.ammo, l: g.level } : null }; },
  take(P, s, quiet) {
    if (P.state === 'slide') P.endSlide(true); P.state = 'free'; P.attack = null; P.stateT = 0;
    P.x = s.x; P.y = s.y; P.z = s.z; P.yaw = s.yaw; P.vx = s.vx; P.vy = s.vy; P.vz = s.vz; P.onGround = !!s.og;
    P.setHero(s.h, quiet); if (Number.isFinite(s.hp)) P.hp = Math.max(1, Math.min(P.maxHp, s.hp));
  },
  keep(s) { if (Number.isFinite(s.sk)) Combat.streak = s.sk; if (Number.isFinite(s.ti)) Combat.tier = s.ti; const g = Player.gun; if (g && s.g) { if (Number.isFinite(s.g.a)) g.ammo = s.g.a; if (Number.isFinite(s.g.l)) g.level = s.g.l; } },
  swapping: false,
  swap() { // the host's V
    if (!DEV_HOST || !this.local || !Net.local || Net.role !== 'host' || this.swapping || Game.state !== 'play' || !Partner.here || !Partner.net || !Partner.hero || Partner.hero === Player.hero) return false;
    if (!this.SWAP_FROM.has(Player.state) || !this.SWAP_FROM.has(Partner.state) || Player.state === 'dead') return false;
    const n = Partner.net, mine = this.snap(Player), theirs = { h: Partner.hero, x: Partner.x, y: Partner.y, z: Partner.z, yaw: Partner.yaw, vx: n.vx || 0, vy: n.vy || 0, vz: n.vz || 0, og: n.og, hp: n.hp };
    this.swapping = true; Net.send('ev', { t: 'swap', to: mine }); // (first: the partner takes what I was before my hero changes over the link)
    this.take(Player, theirs, false); this.swaps = (this.swaps || 0) + 1; return true; // (setHero's own sound and name: the hero changing)
  },
  onSwap(m) { // the partner's frame: become what the host was; tell it what I was (my streak, my gun)
    if (Net.role !== 'guest' || !m.to) return; const was = this.snap(Player); Partner.hero = was.h; if (Partner.fig) Partner.useFig(was.h); // (the host is my old hero now: before a frame of the brain sees us both the same and turns me back)
    this.take(Player, m.to, true); this.keep(m.to); this.landed = { x: Player.x, z: Player.z }; Net.send('ev', { t: 'swapped', was });
  },
  onSwapped(m) { this.swapping = false; if (m.was) this.keep(m.was); },
  // ── one Weight pool (GDD 3.7b §5: "Weight is one pool for the pair (both their parries feed it)"; "their gauges fill more slowly than the
  // one you're playing, so swapping pays"): the host's Combat.debt is the pool; the partner's frame sends what changed in its own, its gains at
  // half, and takes the pool back once the host has seen its last change (a sequence number, so a stale pool never undoes a fresh spend)
  POOL: { PARTNER: 0.5 }, wSent: 0, wSeq: 0, wAck: 0, wLast: -1, wAcc: 0,
  pool() {
    if (Net.role === 'guest') { const d = Combat.debt - this.wSent; if (Math.abs(d) > 1e-6) { this.wSent = Combat.debt; Net.send('ev', { t: 'wt', d, q: ++this.wSeq }); } return; }
    if (Combat.debt !== this.wLast || this.wDirty) { this.wLast = Combat.debt; this.wDirty = false; Net.send('ev', { t: 'wp', w: Combat.debt, q: this.wAck }); }
  },
  onWt(m) { // the host: the partner's change, into the pool
    if (Net.role !== 'host' || !Number.isFinite(m.d)) return; let d = m.d;
    if (d > 0) { this.wAcc += d * this.POOL.PARTNER; d = Math.floor(this.wAcc); this.wAcc -= d; }
    Combat.debt = Math.max(0, Combat.debt + d); this.wAck = m.q; this.wDirty = true;
  },
  onWp(m) { if (Net.role === 'guest' && Number.isFinite(m.w) && m.q === this.wSeq) { Combat.debt = m.w; this.wSent = m.w; } },
  until(fn, ms) { return new Promise((res, rej) => { const t0 = performance.now(), k = () => { let v = null; try { v = fn(); } catch (e) { /* not yet */ } if (v) return res(v); if (performance.now() - t0 > ms) return rej(new Error('timed out')); setTimeout(k, 100); }; k(); }); },
};

// ── inside the frame: the stand-in's own game ──
const BotBrain = {
  t: 0, next: 0, PARRY: 0.7, ms: 0,
  ready: false,
  init() {
    this.ready = true;
    try { Storage.prototype.setItem = function () {}; Storage.prototype.removeItem = function () {}; } catch (e) { /* fine */ } // never the player's settings
    // (no one sees its picture: it draws nothing at all; what its partner sees comes over the link. The oath's bodies, which the draw keeps, it keeps itself: below)
    R.render = () => {}; Game.noDraw = true; Sound.setMuted(true); if (typeof Replay !== 'undefined') { Replay.on = false; Replay.rec = null; }
    const strike = Combat.strike.bind(Combat); // most blows parried, not all: a partner who gets hit too
    Combat.strike = (s) => { if (Player.rust <= 0 && Player.state !== 'gather' && Math.random() < this.PARRY) { Player.caught = false; Player.parryWin = PARRY_WINDOW; } return strike(s); };
    const frame = Game.frame;
    Game.frame = function (now) { try { BotBrain.think(now); } catch (e) { /* the brain never stops a frame */ } const t0 = performance.now(), r = frame.call(this, now); if (typeof Oath !== 'undefined') Oath.pre(1 / 60); BotBrain.ms += (performance.now() - t0 - BotBrain.ms) * 0.02; return r; }; // (ms: what its whole game costs a frame, on this page's thread: the perf report's partner line)
    Player.setHero(Partner.hero === 'vee' ? 'clyde' : Partner.hero === 'clyde' ? 'vee' : 'clyde', true); // whoever you aren't
  },
  key(code, on) { if (on) { if (!Input.keys.has(code)) { Input.keys.add(code); for (const a of Input.actionsFor(code)) Input.press(a); } } else if (Input.keys.has(code)) { Input.keys.delete(code); for (const a of Input.actionsFor(code)) Input.release(a); } },
  think(now) {
    const t = now / 1000, dt = Math.min(0.05, t - (this.t || t)); this.t = t;
    // its host holds, it holds (2026-10-29, CS-119: the plug-in at 20:40 wants both of you, and solo with the stand-in it never filled): every
    // "both of you" hold (the plug, the club's tear, the story's shared holds) reads the partner's F or box, so the stand-in's F follows its
    // host's, but only while a story hold is up and no fight is near: in a fight F is "hold: pour more" (HQ, 2026-10-30), its own to choose
    let hh = false; try { const D = parent.eval('Dialogue'); hh = Net.connected && !!(D.act || D.cur || D.offerOn) && D.held() && !Enemies.list.some((e) => e.alive && Math.hypot(e.x - Player.x, e.z - Player.z) < 25); } catch (e) { /* not in a player's page */ }
    if (hh !== !!this.hh) { this.hh = hh; this.key(Input.binds.kb.use, hh); }
    if (!Net.connected || Game.state !== 'play') { this.key(Input.binds.kb.fwd, false); return; }
    if (Partner.hero && Partner.hero === Player.hero) Player.setHero(Player.hero === 'vee' ? 'clyde' : 'vee', true);
    if (typeof Cycle !== 'undefined') Cycle.botDrive = Player.state === 'ride' && Cycle.mine === 'driver'; if (Player.state === 'ride') { this.key(Input.binds.kb.fwd, false); return; } // on the cycle: at the bars her driving is the cycle's (cycle.js botInput); behind, it rides
    const P = Player; let tx = Partner.x ?? P.x, tz = Partner.z ?? P.z, near = 1e9, foe = null;
    for (const e of Enemies.list) if (e.alive) { const d = Math.hypot(e.x - P.x, e.z - P.z) * (e.synT > Time.game ? 0.3 : 1); if (d < near) { near = d; foe = e; } } // (one its partner handed it streaks: it goes for that one first, co-op synergy, synergy.js)
    const down = Partner.here && Partner.state === 'dead'; // (its partner down: it goes to them and stays beside them, which revives them, cutting only what comes close)
    if (foe && near < 22 && !down) { tx = foe.x; tz = foe.z; }
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), want = down ? 0.9 : foe && near < 22 ? 2.2 : 3.5;
    if (d > 0.01) Cam.yaw = Math.atan2(dx, dz) + Math.PI; // the stand-in's own camera, which no one sees, behind it along its way
    this.key(Input.binds.kb.fwd, d > want);
    if (t > this.next) {
      this.next = t + 0.28 + Math.random() * 0.25;
      if (foe && near < (down ? 1.8 : 3.2)) Input.press('attack'); // (beside its downed partner it stays put: a lunge would carry it off them)
      else if (!down && d > 9 && Math.random() < 0.25) Input.press('dash');
      if (!down && Math.random() < 0.06) Input.press('jump');
    }
  },
};
Partner.local = { get active() { return Bot.on && Bot.local; }, on() { Bot.declined = false; return Bot.start({ local: true, quiet: true }); }, off() { Bot.declined = true; Bot.stop(); } }; // (the story thread's hand-over: one call each way)
setInterval(() => { try { Bot.watch(); } catch (e) { /* never in the way */ } }, 1000);
if (/[?&]bot=1/.test(location.search)) { HTMLElement.prototype.focus = function () {}; // (its menus and notices focus their first button: the frame took the focus, the player's window blurred and the game paused as the stand-in came, 2026-10-29)
  // no music in the stand-in's game (HQ, 2026-10-29, FB-1158: its Sound was only muted, so it decoded the whole score a second time, the tab
  // 911 MB with it on the roof against 800 without): every file under music/ answers 404, and each music system's loader takes nothing
  { const f0 = window.fetch.bind(window); window.fetch = (u, ...a) => (/(^|\/)music\//.test(String((u && u.url) || u)) ? Promise.resolve(new Response(null, { status: 404 })) : f0(u, ...a)); }
  try { Time.host = { T: parent.eval('Time'), G: parent.eval('Game') }; } catch (e) { /* not in a player's page: its own clock */ } const go = () => (typeof Game !== 'undefined' && typeof Menu !== 'undefined' && Menu.ready ? BotBrain.init() : setTimeout(go, 100)); go(); }
