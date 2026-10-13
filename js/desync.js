// ─── Counterstance 3D · the co-op desync alarm: when the two machines stop agreeing, say so and keep the moment (CS-232) ───
'use strict';
// The user, 2026-10-12: "All of these sound great go for it!" (FB-610; the pitch: "both machines compare ... if they disagree, both sides
// save a replay automatically. When something 'felt off' in co-op, I'd have both sides of it"). Each machine checks, twice a second, what
// it can see of the other: its partner's word still arriving; the same mode; on the guest, the host's enemies still arriving, no enemies
// that only it has, and none of its copies stuck far from where the host says they are. Anything that stays wrong for 2 s is an alarm:
// kept in the log (a saved moment carries it), and with the making tools on (DEV_TOOLS), a HUD line and the moment saved, once a minute
// at most. Nothing new crosses the link: each side reads what's already sent (net.js 's' and 'e').
const Desync = {
  t: 0, bad: {}, log: [], saved: -99, lastS: 0, lastE: 0, HOLD: 4, // four checks in a row, 2 s
  init() {
    const D = this, onState = Partner.onState, onEnemies = Net.onEnemies, tick = Net.tick;
    Partner.onState = function (...a) { D.lastS = performance.now(); return onState.apply(this, a); };
    Net.onEnemies = function (...a) { D.lastE = performance.now(); return onEnemies.apply(this, a); };
    Net.tick = function (dt) { const r = tick.call(this, dt); try { D.tick(dt); } catch (e) { /* an alarm never breaks the link */ } return r; };
  },
  tick(dt) {
    if (!Net.connected) { this.bad = {}; this.t = 0; this.lastS = this.lastE = 0; return; }
    if ((this.t += dt) < 0.5) return; this.t = 0;
    const now = performance.now(), issues = [], fighting = Game.state === 'play' && ['arcade', 'campaign', 'playground', 'story'].includes(Game.mode);
    if (this.lastS && now - this.lastS > 2000) issues.push(['silent', 'no word from your partner for 2 s']);
    const pm = Partner.net && Partner.net.m; if (pm && Game.state === 'play' && Partner.net.gs === 'play' && pm !== Game.mode) issues.push(['mode', `you're in ${Game.mode}, your partner in ${pm}`]);
    if (Net.role === 'guest' && fighting) {
      if (this.lastE && now - this.lastE > 2000) issues.push(['enemies', "the host's enemies stopped arriving"]);
      const ghosts = Enemies.list.filter((e) => e.alive && !e.remote).length; if (ghosts) issues.push(['ghost', `${ghosts} ${ghosts > 1 ? 'enemies' : 'enemy'} only you have`]);
      const stuck = Enemies.list.filter((e) => e.alive && e.remote && e.net && Math.hypot(e.x - e.net.x, e.z - e.net.z) > 3).length; if (stuck) issues.push(['stuck', `${stuck} ${stuck > 1 ? 'enemies' : 'enemy'} more than 3 m from where the host has ${stuck > 1 ? 'them' : 'it'}`]);
    }
    const now2 = new Set(issues.map((x) => x[0])); for (const k in this.bad) if (!now2.has(k)) this.bad[k] = 0;
    for (const [k, text] of issues) if ((this.bad[k] = (this.bad[k] || 0) + 1) === this.HOLD) this.alarm(k, text);
  },
  alarm(k, text) {
    this.log.push({ at: +Time.real.toFixed(2), k, text, role: Net.role, mode: Game.mode }); if (this.log.length > 50) this.log.shift();
    if (typeof DEV_TOOLS === 'undefined' || !DEV_TOOLS) return;
    HUD.notes.push({ text: 'CO-OP OUT OF STEP: ' + text.toUpperCase(), t: 0, color: '#ff8a5a' });
    if (Replay.rec && Time.real - this.saved > 60) { this.saved = Time.real; Replay.save({ mark: Replay.rec.f.length, rec: Replay.rec, prev: Replay.prev, hero: Player.hero, mode: Game.mode, state: Game.state, note: `auto: co-op out of step (${Net.role}): ${text}` }); }
  },
};
