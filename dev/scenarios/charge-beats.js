// The charge beats from the play camera (CS-239, FB-1002, 2026-10-19): the moments the films' three beats answer, played with the game's
// rules on (a ronin in front, its AI running), a picture every film frame (1/24 s) from the play camera and a close one, and per frame the
// mean brightness (0-255) and the share of the screen near white (luminance over 200). Run it before and after, so the two sheets compare.
//   fist:  Vee holds attack into the charged draw until level 3 (the Fist Close's moment), then lets go
//   flare: Vee holds the Counter (E) with the Weight for the Release (the Flare-up's moment)
//   catch: a heavy parry on a streak of 6 (the Catch's moment)
//   node dev/tools/run.mjs dev/scenarios/charge-beats.js --arg beat=fist --arg hero=vee --arg tag=before
//   --arg cam=close: the gate's 0.7 m (HQ, 2026-10-21): front three-quarter on the grip hand (the Fist Close) or the chest, the camera
//   following it, the game's own shading; the frames are the same moment as the play camera's run
//   → dev/shots/beats_<beat>_<hero>_<tag>.png (play camera), ..._close.png, ..._peak.png (one full frame, for frame-metrics)
const P = Player, out = {}, beat = ARGS.beat || 'fist', hero = ARGS.hero || 'vee', tag = ARGS.tag || 'now', gl = document.getElementById('gl');
const meas = () => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, 320, 180); const d = g.getImageData(0, 0, 320, 180).data; let s = 0, w = 0; for (let i = 0; i < d.length; i += 4) { const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; s += L; if (L > 200) w++; } return [Math.round(s / (d.length / 4)), +(100 * w / (d.length / 4)).toFixed(2)]; };
for (const o of (ARGS.off || '').split(',').filter(Boolean)) { if (o === 'rim') BeatFX.rim = () => 0; else if (o === 'glow') FX.beatGlow = () => {}; else if (o === 'light') BeatFX.mine = () => {}; else if (o === 'hand') FX.beatHand = () => {}; } // (--arg off=rim,glow,light,hand: one part at a time, to find what a frame owes to which)
const K = ARGS.k !== undefined ? +ARGS.k : (tag === 'before' ? 0 : 1); Settings.v.beatFist = Settings.v.beatFlare = Settings.v.beatCatch = K; // the beats' scale (0: today's look)
__reseed(7); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero(hero, true); place(-95, 7, 0); __run(0.6); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.18; __run(0.4);
const e = Enemies.spawn('ronin', P.x + Math.sin(P.yaw) * 4, P.z + Math.cos(P.yaw) * 4, { spawn: 'none' }); e.cooldown = 99; __run(0.3);
FX.reset(); Combat.debt = ARGS.debt !== undefined ? +ARGS.debt : beat === 'flare' ? 8 : 30; // (the Weight picks the Counter: 6 the Release, 12 the Flame Dance, 16 the Thunderclap, 22 the Star)
// the moment, as the player plays it: [when to start the pictures (s), how long, what the hands do each frame]
const plan = {
  fist: { from: hero === 'clyde' ? 0.8 : 1.1, dur: 1.2, act: (t) => { const on = t < 2.0; hold('Mouse0', on); Input.mouse.b[0] = on; } },
  flare: { from: 0, dur: 2.4, act: (t) => { hold('KeyE', t < 2.2); } },
  catch: { from: 0, dur: 1.1, act: (t, i) => { if (i === 0) { Combat.streak = 6; const c = e.center; Deflect.fx({ kind: 'melee', weight: 'heavy', x: (P.x + c[0]) / 2, y: P.y + 1.3, z: (P.z + c[2]) / 2, fx: c[0], fy: c[1] + 0.2, fz: c[2] }, 'heavy'); } } },
}[beat];
let t = 0, i = 0; const rows = [], closes = [], beats = []; let peak = null; const bl = Beat.listen((k, Q, o) => { if (Q === P) beats.push(`${k}${o.src ? ':' + o.src : ''}@${t.toFixed(2)}`); });
const focus = () => { const J = P.J; return beat === 'fist' ? J.haR : { x: (J.shL.x + J.shR.x) / 2, y: (J.shL.y + J.shR.y) / 2 - 0.05, z: (J.shL.z + J.shR.z) / 2 }; };
if (ARGS.cam === 'close') window.__camFn = () => { const f = focus(), J = P.J; let a = P.yaw + 0.7; if (beat === 'fist') a = P.yaw + (hero === 'vee' ? Math.PI / 4 : 0.7); return { menu: true, k: 60, pos: new THREE.Vector3(f.x + Math.sin(a) * 0.7, f.y + 0.12, f.z + Math.cos(a) * 0.7), look: new THREE.Vector3(f.x, f.y, f.z), fovAdd: 0 }; }; // (0.7 m: front three-quarter on the chest; the fist from where her draw shows it: fist_views, 2026-10-21)
while (t < plan.from) { plan.act(t, -1); __run(1 / 60); t += 1 / 60; }
for (let f = 0; t < plan.from + plan.dur; f++) {
  plan.act(t, i); __run(1 / 24); t += 1 / 24; i++;
  Game.draw(0); const m = meas(); rows.push(`${m[0]}/${m[1]}${P.state === 'free' ? '' : ':' + P.state + (P.iaiLevel || P.gatherLevel || '')}`);
  if (!peak || m[1] > peak[1]) { peak = m; __shot(`beats_${beat}_${hero}_${tag}_peak.png`); }
  const J = P.J, hand = J && J.haR;
  const cf = ARGS.cam === 'close' ? focus() : { x: P.x, y: P.y + 1.0, z: P.z }; __cell(`${tag} ${beat} f${f} · ${m[0]} · ${m[1]}%`, cf.x, cf.y, cf.z, gl.height * 0.9); // (close: on what the camera looks at)
  closes.push([f, beat === 'fist' && hand ? R.toScreen(hand.x, hand.y, hand.z) : R.toScreen(P.x, P.y + 1.0, P.z), m]); // (where it is on this frame's screen)
  window.__closeQ = window.__closeQ || []; const cc = document.createElement('canvas'); cc.width = gl.width; cc.height = gl.height; cc.getContext('2d').drawImage(gl, 0, 0); window.__closeQ.push(cc);
}
for (const k of ['Mouse0', 'KeyE']) hold(k, false); Input.mouse.b[0] = false; Beat.fns.splice(Beat.fns.indexOf(bl), 1); window.__camFn = null; Cam.cine = null;
await __sheet(`beats_${beat}_${hero}_${tag}`, 8);
// the close sheet: the same frames cropped round the hand (the Fist Close) or the body
const keep = window.__closeQ; window.__closeQ = [];
for (let k = 0; k < closes.length; k++) { const [f, s, m] = closes[k], c = keep[k], sc = gl.width / R.w, size = gl.height * (beat === 'fist' ? 0.3 : 0.5);
  const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; const g = cv.getContext('2d'); g.drawImage(c, s[0] * sc - size / 2, s[1] * sc - size / 2, size, size, 0, 0, 300, 300); g.fillStyle = '#fff'; g.font = '15px monospace'; g.fillText(`${tag} close f${f}`, 8, 20); window.__cells.push(cv); }
await __sheet(`beats_${beat}_${hero}_${tag}_close`, 8);
await Promise.all(window.__shots);
return { beat, hero, tag, beats: beats.join(' '), shells: P.heavy ? 'n/a' : '', frames: 'per film frame: mean luminance / % near white', row: rows.join(' '), peak: `${peak[0]} mean, ${peak[1]}% near white`, sheets: [`dev/shots/beats_${beat}_${hero}_${tag}.png`, `dev/shots/beats_${beat}_${hero}_${tag}_close.png`, `dev/shots/beats_${beat}_${hero}_${tag}_peak.png`], state: P.state, errs: __errs.slice(0, 3) };
