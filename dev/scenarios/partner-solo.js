// The solo partner (bot.js, Net.linkLocal; HQ, 2026-10-26): a solo campaign, the club's placeholder wave (stage 2), the partner brought in
// by its own rule (Settings → Partner), the fight played with the hero held up; what the partner does is counted from the host's side of
// the link: its parries ('par'), its hits on the host's enemies ('hit'), its going down and being revived, the oath (its body parrying
// for the downed host, counted on its own machine); then play-camera frames. The partner's game runs in real time beside this page's
// stepped one, so each step waits a frame's length for it.
//   node dev/tools/run.mjs dev/scenarios/partner-solo.js [--arg secs=30] → dev/shots/partner_solo_<n>.png
const P = Player, out = { errs: [] }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), SECS = ARGS.secs || 30;
const step = async (n = 1) => { for (let i = 0; i < n; i++) { __run(1 / 60); await sleep(16); } };
const count = { par: 0, hit: 0, down: 0, up: 0 }, recv = Net.recv.bind(Net);
Net.recv = function (m) { if (m && m.t === 'par') count.par++; if (m && m.t === 'hit') count.hit++; return recv(m); };
Settings.set('partner', true); Settings.set('oath', true);
P.setHero('vee', true); Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87420, explore: false, serial: 1 }); await step(20);
let t0 = performance.now(); while (!(Net.connected && Partner.here) && performance.now() - t0 < 90000) await step(10);
out.linked = Net.connected && !!Net.local; out.partnerHero = Partner.hero; out.linkSecs = +((performance.now() - t0) / 1000).toFixed(1);
if (!out.linked) { out.errs.push('the partner never linked'); return out; }
const W = Bot.frame.contentWindow, w = (x) => { try { return W.eval(x); } catch (e) { return null; } };
let was = Partner.state, shots = 0, downedHost = false;
for (let f = 0; f < SECS * 60; f++) {
  P.hp = Math.max(P.hp, 40); __auto = f % 3 !== 0; // (the hero mostly parries, as a player does; not every blow)
  if (f === Math.round(SECS * 60 * 0.55) && !downedHost) { downedHost = true; P.hp = 0; P.die(); } // the host goes down: the partner comes, its machine judges the blows at it, the host's body is the oath's
  if (P.state === 'dead' && Net.downT > 6) Net.revive(0.5, 'BACK UP');
  const s = Partner.state; if (s === 'dead' && was !== 'dead') count.down++; if (s !== 'dead' && was === 'dead') count.up++; was = s;
  if (f % 60 === 0 && Partner.state !== 'dead' && Partner.net && (w('Player.hp') || 100) > 30 && f > SECS * 60 * 0.2 && f < SECS * 60 * 0.5 && !count.down) W.eval('Player.hp = 1'); // (once, it's let down: to see it revived)
  if (f % Math.round(SECS * 60 / 4) === 30) { Game.draw(0); __shot(`partner_solo_${++shots}`); }
  await step(1);
}
out.counts = { ...count, oathOnPartner: w('Oath.count') || 0, partnerFrameMs: +(w('BotBrain.ms') || 0).toFixed(2), alive: Enemies.list.filter((e) => e.alive).length, stage: Campaign.stage };
__auto = false; Partner.local.off(); await step(10); out.unlinked = !Net.connected && !Bot.frame;
await Promise.all(window.__shots);
out.harness = __errs.slice(0, 3);
return out;
