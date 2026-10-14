// ─── Counterstance 3D · the co-op stand-in: a second player for testing co-op alone (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "a bot second player that joins a co-op session, so
// co-op can be tested without your wife or a second MacBook ... it doesn't need to be smart, just present"). Pause → Co-op stand-in:
// a second copy of the game in a hidden frame of this page joins yours as the guest, over the real co-op link (WebRTC on this machine,
// no internet: the co-op scripts' way, dev/campaign-coop.mjs), so every co-op path runs: the world shared, the enemies replicated, slow
// motion off (rule 4), the partner's HUD and sounds. It draws nothing, plays nothing aloud and writes nothing to this browser's storage;
// a small brain plays it: it follows you, fights the nearest enemy, parries most blows (not all), jumps and dashes now and then.
const Bot = {
  frame: null, busy: false,
  get on() { return !!this.frame; },
  async start() {
    if (this.frame || this.busy) return; if (Net.connected) { HUD.notes.push({ text: 'ALREADY IN CO-OP', t: 0, color: '#e8e0d8' }); return; }
    this.busy = true; const say = (t) => HUD.notes.push({ text: t, t: 0, color: '#9ad8ff' }); say('THE STAND-IN IS COMING…');
    const f = this.frame = document.createElement('iframe'); f.src = location.pathname + '?bot=1'; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:0.01;border:0;pointer-events:none;z-index:-1'; // (on screen and same-origin, so its frames keep running)
    document.body.appendChild(f);
    try {
      // (its game's names are the frame's own globals, not its window's properties: reached through its eval)
      const g = (name) => f.contentWindow.eval(name), W = await this.until(() => g("typeof Net !== 'undefined' && typeof BotBrain !== 'undefined' && BotBrain.ready") && g('Net'), 30000);
      const ice = Net.ICE; Net.ICE = []; W.ICE = []; // (one machine: its own addresses are enough, no STUN to wait on)
      try { const offer = await Net.host(), answer = await W.join(offer); await Net.accept(answer); await this.until(() => Net.connected && W.connected, 20000); }
      finally { Net.ICE = ice; }
      say('THE STAND-IN JOINED'); this.busy = false;
    } catch (e) { say("THE STAND-IN COULDN'T JOIN: " + e.message); this.stop(); }
  },
  stop() { const f = this.frame; this.frame = null; this.busy = false; if (Net.connected) Net.leave(true); if (f) f.remove(); },
  toggle() { this.on ? this.stop() : this.start(); },
  until(fn, ms) { return new Promise((res, rej) => { const t0 = performance.now(), k = () => { let v = null; try { v = fn(); } catch (e) { /* not yet */ } if (v) return res(v); if (performance.now() - t0 > ms) return rej(new Error('timed out')); setTimeout(k, 100); }; k(); }); },
};

// ── inside the frame: the stand-in's own game ──
const BotBrain = {
  t: 0, next: 0, PARRY: 0.7,
  ready: false,
  init() {
    this.ready = true;
    try { Storage.prototype.setItem = function () {}; Storage.prototype.removeItem = function () {}; } catch (e) { /* fine */ } // never the player's settings
    R.render = () => {}; Sound.setMuted(true); if (typeof Replay !== 'undefined') { Replay.on = false; Replay.rec = null; }
    const strike = Combat.strike.bind(Combat); // most blows parried, not all: a partner who gets hit too
    Combat.strike = (s) => { if (Player.rust <= 0 && Player.state !== 'gather' && Math.random() < this.PARRY) { Player.caught = false; Player.parryWin = PARRY_WINDOW; } return strike(s); };
    const frame = Game.frame;
    Game.frame = function (now) { try { BotBrain.think(now); } catch (e) { /* the brain never stops a frame */ } return frame.call(this, now); };
    Player.setHero(Partner.hero === 'vee' ? 'clyde' : Partner.hero === 'clyde' ? 'vee' : 'clyde', true); // whoever you aren't
  },
  key(code, on) { if (on) { if (!Input.keys.has(code)) { Input.keys.add(code); for (const a of Input.actionsFor(code)) Input.press(a); } } else if (Input.keys.has(code)) { Input.keys.delete(code); for (const a of Input.actionsFor(code)) Input.release(a); } },
  think(now) {
    const t = now / 1000, dt = Math.min(0.05, t - (this.t || t)); this.t = t;
    if (!Net.connected || Game.state !== 'play') { this.key(Input.binds.kb.fwd, false); return; }
    if (Partner.hero && Partner.hero === Player.hero) Player.setHero(Player.hero === 'vee' ? 'clyde' : 'vee', true);
    const P = Player; let tx = Partner.x ?? P.x, tz = Partner.z ?? P.z, near = 1e9, foe = null;
    for (const e of Enemies.list) if (e.alive) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < near) { near = d; foe = e; } }
    if (foe && near < 22) { tx = foe.x; tz = foe.z; }
    const dx = tx - P.x, dz = tz - P.z, d = Math.hypot(dx, dz), want = foe && near < 22 ? 2.2 : 3.5;
    if (d > 0.01) Cam.yaw = Math.atan2(dx, dz) + Math.PI; // the stand-in's own camera, which no one sees, behind it along its way
    this.key(Input.binds.kb.fwd, d > want);
    if (t > this.next) {
      this.next = t + 0.28 + Math.random() * 0.25;
      if (foe && near < 3.2) Input.press('attack');
      else if (d > 9 && Math.random() < 0.25) Input.press('dash');
      if (Math.random() < 0.06) Input.press('jump');
    }
  },
};
if (/[?&]bot=1/.test(location.search)) { const go = () => (typeof Game !== 'undefined' && typeof Menu !== 'undefined' && Menu.ready ? BotBrain.init() : setTimeout(go, 100)); go(); }
