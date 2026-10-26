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
  async start(o = {}) {
    if (this.frame || this.busy) return; if (Net.connected) { if (!o.quiet) HUD.notes.push({ text: 'ALREADY IN CO-OP', t: 0, color: '#e8e0d8' }); return; }
    this.busy = true; this.local = !!o.local; const say = (t) => { if (!o.quiet) HUD.notes.push({ text: t, t: 0, color: '#9ad8ff' }); }; say('THE STAND-IN IS COMING…');
    const f = this.frame = document.createElement('iframe'); f.src = location.pathname + '?bot=1'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:0.01;border:0;pointer-events:none;z-index:-1'; // (on screen and same-origin, so its frames keep running)
    document.body.appendChild(f);
    try {
      // (its game's names are the frame's own globals, not its window's properties: reached through its eval)
      const g = (name) => f.contentWindow.eval(name), W = await this.until(() => g("typeof Net !== 'undefined' && typeof BotBrain !== 'undefined' && BotBrain.ready") && g('Net'), this.local ? 120000 : 30000); // (the solo partner boots beside a fight already running: on a phone, slowly)
      if (this.local) { const mc = new MessageChannel(); Net.linkLocal(mc.port1, 'host'); W.linkLocal(mc.port2, 'guest'); await this.until(() => Net.connected && W.connected, 20000); } // (inside the page)
      else { const ice = Net.ICE; Net.ICE = []; W.ICE = []; // (one machine: its own addresses are enough, no STUN to wait on)
        try { const offer = await Net.host(), answer = await W.join(offer); await Net.accept(answer); await this.until(() => Net.connected && W.connected, 20000); }
        finally { Net.ICE = ice; } }
      say('THE STAND-IN JOINED'); this.busy = false;
    } catch (e) { say("THE STAND-IN COULDN'T JOIN: " + e.message); this.stop(); }
  },
  stop() { const f = this.frame; this.frame = null; this.busy = false; this.local = false; this.auto = false; if (Net.connected) Net.leave(true); if (f) f.remove(); },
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
    if (!Net.connected || Game.state !== 'play') { this.key(Input.binds.kb.fwd, false); return; }
    if (Partner.hero && Partner.hero === Player.hero) Player.setHero(Player.hero === 'vee' ? 'clyde' : 'vee', true);
    const P = Player; let tx = Partner.x ?? P.x, tz = Partner.z ?? P.z, near = 1e9, foe = null;
    for (const e of Enemies.list) if (e.alive) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < near) { near = d; foe = e; } }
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
if (/[?&]bot=1/.test(location.search)) { const go = () => (typeof Game !== 'undefined' && typeof Menu !== 'undefined' && Menu.ready ? BotBrain.init() : setTimeout(go, 100)); go(); }
