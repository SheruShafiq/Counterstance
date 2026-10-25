// The bowstring (CS-020, 2026-10-24; js/fightmusic.js): a Playground fight with the band in, then a real Counter driven by E on the game's clock,
// through js/fightmusic.js deciding on that clock (FightMusic.test): the string drawn by the gather, landing on the Counter's own frame with the
// band's downbeat and the grid restarted there, or falling when the gather is broken. Checks: the voice exists only between the gather and its end;
// the landing, the grid and the drop share the Counter's frame (never a bar line); the blow (Sound.release) restarts nothing a second time; a broken
// gather falls and never lands. --arg render=1: the same rendered with the real stems and the voice into an OfflineAudioContext, and measured there:
// the downbeat's onset in the audio against the input's frame (ms), the levels (dB RMS) of the band before, the hold, the landing and the band after,
// the voice's own share of the hold (above 500 Hz, where the filtered bed has nothing), and the pitch's climb (the strongest partial around E4, every
// half second: a Shepard glide rises 4.8 semitones a second and never arrives). --arg save=1 also returns the render as base64 16-bit PCM (`wav`),
// for dev/tools/take.mjs → dev/refs/music/takes/bowstring-<name>.mp3.
//   node dev/tools/run.mjs dev/scenarios/bowstring.js --arg hold=2 [--arg form=release|star] [--arg broken=1] [--arg off=1] [--arg render=1 [--arg save=1]]
//   hold: seconds E is held (0.5, 2, 6) · form: the Counter (the Weight set for it) · broken: a hit out of the gather instead of a release · off: the setting off (today's gather)
//   solo=1 (with render): the string alone, the stems muted, to measure the build against the layers
R.render = () => {}; // (nothing drawn: the music needs no frames, and software GL draws four a second)
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; place(-95, 4, 0); const HOLD = +ARGS.hold || 2, SR = 48000, LEN = Math.ceil(HOLD + 16), octx = ARGS.render ? new OfflineAudioContext(2, SR * LEN, SR) : null;
Settings.get('bowstring'); const set0 = Settings.v.bowstring; Settings.v.bowstring = !ARGS.off;
if (octx) { FightMusic.test({ ctx: octx }); FightMusic.solo = !!ARGS.solo; __run(1 / 60); await FightMusic.loaded(); for (let i = 0; i < 8; i++) await null; /* (the harness's clock holds timers: microtasks only) */ __run(1 - 1 / 60); } else { FightMusic.test(true); __run(1); }
const FM = FightMusic, L = FM.log, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; };
const foes = []; for (let i = 0; i < 3; i++) { const e = Enemies.spawn('ronin', P.x + (i - 1) * 2, P.z - 7, { spawn: 'none' }); e.hp = e.maxHp = 9999; foes.push(e); }
const pin = () => { for (const e of foes) { e.cooldown = 99; if (Math.hypot(e.x - P.x, e.z - P.z) > 9) { e.x = P.x + 3; e.z = P.z - 6; } } P.hp = P.maxHp; };
let dueAt = null; { const f = Sound.release; Sound.release = function (...a) { dueAt = FM.now; return f.apply(this, a); }; } // the blow's frame (Vee's Release: the due)
// 1 · the band in: they are near; heat from three parries, then it settles
__run(4, pin); for (const w of ['light', 'medium', 'heavy']) { Sound.parry({ weight: w }); __run(0.7, pin); } __run(5, pin);
const bows = () => L.filter((e) => e.k === 'bow'), grids = (why) => L.filter((e) => e.k === 'grid' && e.why === why);
note(FM.phase === 'fight' && FM.level >= 3, `the band in before the gather: ${FM.phase}, level ${FM.level}`); note(bows().length === 0, 'a voice before any gather');
const tBand = FM.now, lvBefore = FM.level;
// 2 · the gather: E held, the Weight set for the Counter asked
Combat.debt = ARGS.form === 'star' ? 30 : 8; hold('KeyE', true); __run(1 / 60); const tDraw = FM.now;
note(P.state === 'gather', `the gather began: ${P.state}`); const draw = bows().find((e) => e.bow === 'draw');
note(ARGS.off ? !draw : !!draw && Math.abs(draw.at - tDraw) < 1e-9, ARGS.off ? 'a voice with the setting off' : `the string drawn on the gather's frame (${draw && draw.at.toFixed(3)} vs ${tDraw.toFixed(3)})`);
__run(HOLD, pin);
// 3 · the hand: let go (the Counter starts on the frame the game reads the key up), or a hit out of it
let tIn = null, tFall = null;
if (ARGS.broken) { P.hyperarmor = 0; P.iframes = 0; P.takeHit({ dmg: 5, fx: P.x, fz: P.z - 2, weight: 'heavy' }); hold('KeyE', false); tFall = FM.now; __run(1 / 60, pin); } // (a blow taken: the game's own break, player.js takeHit → breakGather, and the hurt)
else { hold('KeyE', false); __run(1 / 60, pin); tIn = FM.now; note(P.state === 'release' || !!Game.release, `the Counter began: ${P.state}`); }
__run(8, pin);
const land = bows().find((e) => e.bow === 'land'), fall = bows().find((e) => e.bow === 'fall'), gc = grids('counter'), hits = L.filter((e) => e.k === 'shot' && e.shot === 'hit');
if (ARGS.broken) { note(!!fall && Math.abs(fall.at - tFall) < 1e-9, 'a broken gather falls on the hit\'s frame'); note(!land, 'a broken gather landed'); note(gc.length === 0 && hits.length === 0, 'a broken gather dropped the band'); }
else if (ARGS.off) { note(!land && !fall, 'the string sounded with the setting off'); note(dueAt !== null && gc.length === 1 && Math.abs(gc[0].at - dueAt) < 1e-9, `off: the blow drops the band and the grid as approved (${gc.map((e) => e.at.toFixed(3))} vs due ${dueAt && dueAt.toFixed(3)})`); }
else {
  note(!!land && Math.abs(land.at - tIn) < 1e-9, `the string lands on the Counter's frame (${land && land.at.toFixed(3)} vs ${tIn.toFixed(3)})`);
  note(gc.length === 1 && land && Math.abs(gc[0].at - land.at) < 1e-9, `the grid restarts once, on the hand's frame: ${gc.map((e) => e.at.toFixed(3)).join(', ')}`);
  note(hits.length === 1 && land && Math.abs(hits[0].at - land.at) < 1e-9, `the drop once, on the hand's frame: ${hits.map((e) => e.at.toFixed(3)).join(', ')}`);
  if (dueAt !== null) note(dueAt > land.at + 0.2, `the blow came ${(dueAt - land.at).toFixed(3)} s after the hand`);
}
note(FM.voices.length === 0, `a voice left drawn: ${FM.voices.join(', ')}`);
const fmt = (e) => `${e.now.toFixed(3)} ${e.k}${e.shot ? ':' + e.shot : ''}${e.why ? ':' + e.why : ''}${e.bow ? ':' + e.bow + ':' + e.who : ''}${e.to !== undefined ? '→' + e.to : ''} at ${e.at.toFixed(3)} (bar ${e.bar.toFixed(3)})`;
let render = null;
if (octx) {
  const buf = await octx.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)], n = buf.length;
  const mono = new Float32Array(n); for (let i = 0; i < n; i++) mono[i] = (ch[0][i] + ch[1][i]) / 2;
  const db = (x) => +(10 * Math.log10(x + 1e-12)).toFixed(1);
  const pow = (a, b, hp = 0) => { const i0 = Math.max(0, Math.round(a * SR)), i1 = Math.min(n, Math.round(b * SR)); let s2 = 0, y = 0, x1 = 0; const k = hp ? Math.exp(-2 * Math.PI * hp / SR) : 0; for (let i = i0; i < i1; i++) { const x = mono[i]; const v = hp ? (y = k * (y + x - x1)) : x; x1 = x; s2 += v * v; } return s2 / Math.max(1, i1 - i0); }; // mean power, through a one-pole highpass at hp Hz if asked
  const rms = (a, b, hp) => db(pow(a, b, hp));
  // the downbeat's onset: 1 ms windows from 50 ms before the hand's frame; the first 9 dB over the hold's own level before it
  let onset = null, dueOnset = null;
  const edge = (t0) => { const base = pow(t0 - 0.2, t0 - 0.005); for (let t = t0 - 0.05; t < t0 + 0.1; t += 0.001) if (pow(t, t + 0.001) > base * 8) return +t.toFixed(4); return null; };
  if (land) onset = edge(land.at); if (dueAt !== null) dueOnset = edge(dueAt);
  // the pitch's climb: the strongest partial between 200 and 900 Hz (round E4 the window is full), every half second of the hold, by a plain DFT over 85 ms
  const peakHz = (t) => { const i0 = Math.round(t * SR), N = 4096; if (i0 + N > n) return null; let best = 0, bf = 0; for (let f = 200; f <= 900; f += 2) { let re = 0, im = 0; const w = 2 * Math.PI * f / SR; for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), x = mono[i0 + i] * h; re += x * Math.cos(w * i); im -= x * Math.sin(w * i); } const m = re * re + im * im; if (m > best) { best = m; bf = f; } } return bf; };
  const climb = []; if (draw) for (let t = draw.at + 0.5; t < draw.at + HOLD - 0.05; t += 0.5) climb.push({ t: +(t - draw.at).toFixed(2), hz: peakHz(t) });
  let peak = 0; for (const c of ch) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
  const end = land ? land.at : fall ? fall.at : tDraw + HOLD;
  render = { peakDb: +(20 * Math.log10(peak)).toFixed(1), latencyMs: onset !== null && land ? +((onset - land.at) * 1000).toFixed(1) : null, dueLatencyMs: dueOnset !== null && dueAt !== null ? +((dueOnset - dueAt) * 1000).toFixed(1) : null,
    levels: { bandBefore: rms(tBand - 2, tBand), hold: rms(tDraw + 0.3, end), holdVoiceAbove500: rms(tDraw + 0.3, end, 500), holdBedBelow500: db(pow(tDraw + 0.3, end) - pow(tDraw + 0.3, end, 500)), landing: land ? rms(land.at, land.at + 0.3) : null, bandAfter: land ? rms(land.at + 0.5, land.at + 2.5) : null, afterFall: fall ? rms(fall.at + 0.5, fall.at + 1.5) : null },
    climb, lvBefore };
  if (ARGS.save) { const g = peak > 0.89 ? 0.89 / peak : 1, pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[2 * i] = Math.round(ch[0][i] * g * 32767); pcm[2 * i + 1] = Math.round(ch[1][i] * g * 32767); }
    const u8 = new Uint8Array(pcm.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); render.wav = btoa(bin); render.sr = SR; render.gainDb = +(20 * Math.log10(g)).toFixed(1); }
}
FM.solo = false; FM.test(false); Settings.v.bowstring = set0; hold('KeyE', false);
return { ok: fails.length === 0, fails, hold: HOLD, form: ARGS.form || 'release', broken: !!ARGS.broken, off: !!ARGS.off, tDraw: +tDraw.toFixed(3), tIn: tIn !== null ? +tIn.toFixed(3) : null, tFall, due: dueAt !== null ? +dueAt.toFixed(3) : null, render, events: L.filter((e) => e.k !== 'level' || e.why !== 'bar').map(fmt) };
