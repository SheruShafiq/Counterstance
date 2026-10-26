// Ambience per place (audio.js Ambience; HQ, 2026-10-26): the campaign's places in turn (the chapel square, the Long Streets, the club through
// its three phases, Pod Row, home), the arcade and the Playground; at each, after the crossfade, which bed is live and how loud the ambience
// is (an analyser on the world bus, RMS dBFS over a second: the live game's own sound with the ambience in it, not the Lab's render); then the
// club's 00:17 played through, the bed's phase and level at each step.
//   node dev/tools/run.mjs dev/scenarios/ambience-walk.js
Settings.v.partner = false; // (the solo partner's hidden frame can't boot in the stepped harness: dev/partner-solo.mjs is its own test)
// (no timers either: the harness's clock has none, so waits spin on the audio clock, which runs on its own thread)
const out = { places: [], errs: [] }, sleep = (ms) => { const c = Sound.ctx; if (!c) return; const t = c.currentTime + ms / 1000, w = performance.now() + ms * 3; while (c.currentTime < t && performance.now() < w) { /* the audio thread runs on; the harness's clock has no timers */ } };
Sound.init(); if (Sound.ctx && Sound.ctx.state !== 'running') { try { await Sound.ctx.resume(); } catch (e) { /* a page without a gesture */ } }
const A = Sound.Ambience, ctx = Sound.ctx;
let an = null; if (ctx && Sound._kit && A) { an = ctx.createAnalyser(); an.fftSize = 2048; Sound._kit.world.connect(an); } // (the world bus: the ambience's way out)
const level = async () => { if (!an) return null; const buf = new Float32Array(an.fftSize); let sum = 0, n = 0; for (let i = 0; i < 20; i++) { an.getFloatTimeDomainData(buf); for (const v of buf) { sum += v * v; n++; } sleep(50); __run(1 / 60); } return +(10 * Math.log10(sum / n + 1e-12)).toFixed(1); };
const settle = async (sec = 2.2) => { for (let i = 0; i < sec * 20; i++) { __run(1 / 60); sleep(50); } };
const at = async (label) => { await settle(); out.places.push({ label, mode: Game.mode, place: Game.mode === 'campaign' ? Campaign.place : '-', bed: A ? A.cur : '?', db: await level(), ctx: ctx ? ctx.state : 'none' }); };
try {
  Game.startPlayground(1); await at('the Playground');
  Game.start(1); await at('the arcade');
  for (const p of ['chapel', 'approach']) { Campaign.start(null, p); await at(p); }
  Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 2 }); await at('the club, dancing');
  if (Club.scene) { Club.turn(Club.scene); await at('the club, the turn'); Club.midnight(Club.scene); await settle(5); await at('the club, after 00:17'); }
  Campaign.start(null, 'podrow'); await at('Pod Row'); Campaign.start(null, 'home'); await at('home');
} catch (e) { out.errs.push(String(e && e.stack || e).slice(0, 300)); }
// the club's 00:17 played as club-beats.js plays it (onto the floor, the dance, the turn, the bar, the body, the dark): the bed's phase and level at each
try {
  await import('/dev/drive.js'); const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
  const mark = async (label) => { out.club.push({ label, phase: Club.scene && Club.scene.phase, clock: Campaign.clockText(), bed: A.cur, dark: !!(A.bed && A.bed.dark), db: await level() }); }; out.club = [];
  Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); await settle(); await mark('the door');
  hold('KeyW', true); until(() => Club.onFloor() && Player.z < 6, 8); hold('KeyW', false); hold('KeyF', true); __run(0.5); hold('KeyF', false); await settle(); await mark('dancing');
  Club.scene.danceT = 19; until(() => Club.scene.phase === 'wrong', 5); Club.scene.cupT = 99; Club.scene.swung = true; await settle(); await mark('the turn');
  hold('KeyW', true); until(() => Club.atBar(), 8); hold('KeyW', false); __run(0.4); hold('KeyF', true); __run(0.5); hold('KeyF', false); __run(1); await mark('at the bar');
  until(() => Club.scene.mid, 14); __run(1.3); await mark('00:17, the body'); __run(0.6); await mark('the dark'); await settle(4); await mark('the dark, 4 s on');
  until(() => Campaign.stage === 2, 5); __run(1.2); await mark('after');
} catch (e) { out.errs.push('club: ' + String(e && e.stack || e).slice(0, 300)); }
out.harness = __errs.slice(0, 3);
return out;
