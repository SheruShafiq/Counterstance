// The fight's music, its doors (CS-020, FB-933: "It ends a bit awkwardly, the transitions in and out are not great"). Plays a Playground
// fight with js/fightmusic.js deciding on the game's clock (FightMusic.test: no sound, every decision logged with its time and bar):
// the enemies come near (the way in), step out of range for less than the hold and come back (no exit), leave for good (the way out),
// come back (in again), and die, the last on a known frame (the end). Checks: the way in and out land on bar lines, decided at least a
// beat (in) or a bar (out) ahead; the band peels on beats; the hold holds; the final chord on the kill's exact frame; the bed back on
// the new grid's bar 2; and the approved moments (a parry's stab, a Counter's restart) still land on their own frames.
// --arg render=1: the same fight rendered with the real stems into an OfflineAudioContext (the levels around each door; --arg save=1 also
// returns the render as base64 16-bit PCM, `wav`, for dev/refs/music/takes/fight-doors.mp3)
//   node dev/tools/run.mjs dev/scenarios/fight-music.js [--arg render=1 [--arg save=1]]
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; place(-95, 4, 0); const SR = 48000, LEN = 64, octx = ARGS.render ? new OfflineAudioContext(2, SR * LEN, SR) : null;
if (octx) { FightMusic.test({ ctx: octx }); __run(1 / 60); await FightMusic.loaded(); for (let i = 0; i < 8; i++) await null; /* (the harness's clock holds timers: microtasks only) */ __run(1 - 1 / 60); } else { FightMusic.test(true); __run(1); }
const FM = FightMusic, B = FM.BEAT, L = FM.log, fails = [], note = (ok, what) => { if (!ok) fails.push(what); return ok; };
const onBeat = (e, per = 4) => Math.abs(e.bar * per - Math.round(e.bar * per)) < 1e-6;   // per 4: a beat; per 1: a bar
const foes = []; for (let i = 0; i < 3; i++) { const e = Enemies.spawn('ronin', P.x + (i - 1) * 2, P.z - 7, { spawn: 'none' }); e.hp = e.maxHp = 9999; foes.push(e); }
const pin = (far) => () => { for (const e of foes) { e.cooldown = 99; if (far) { e.x = P.x + 60; e.z = P.z; } else if (Math.hypot(e.x - P.x, e.z - P.z) > 9) { e.x = P.x + 3; e.z = P.z - 6; } } P.hp = P.maxHp; };
const stage = (name, sec, each) => { const a = L.length, t = FM.now; __run(sec, each); return { name, from: +t.toFixed(3), ev: L.slice(a) }; };
// 1 · the way in: they come near; heat from three parries
const s1 = stage('in', 4, pin(false)); for (const w of ['light', 'medium', 'heavy']) { Sound.parry({ weight: w }); __run(0.7, pin(false)); }
const s1b = stage('heat', 6, pin(false));
// 2 · the hold: out of range for 1.2 s (under the hold), back
const s2 = stage('hold', 1.2, pin(true)); const s2b = stage('back', 3, pin(false));
// 2b · gone past the hold, the exit already on its way, back before its line: called off
const s2c = stage('away', FightMusic.HOLD + 0.1, pin(true)); const s2d = stage('back early', 4, pin(false));
// 3 · the way out, from the full band: six heavy parries, then out of range for good
for (let i = 0; i < 6; i++) { Sound.parry({ weight: 'heavy' }); __run(0.3, pin(false)); } const s3a = stage('full', 2.5, pin(false));
const s3 = stage('out', 11, pin(true));
// 4 · in again, then a Counter's strike (approved: restarts the grid on its frame)
const s4 = stage('in again', 4, pin(false)); Sound.release({ power: 1 }); const tCounter = FM.now; const s4b = stage('counter', 5, pin(false));
// 5 · the end: two die, then the last on a known frame
foes[0].die({ dir: [1, 0], power: 0.8, kind: 'recoil' }); foes[1].die({ dir: [1, 0], power: 0.8, kind: 'recoil' }); __run(0.37, pin(false));
const a5 = L.length, tKill = FM.now; foes[2].die({ dir: [1, 0], power: 0.8, kind: 'recoil' }); const s5 = stage('end', 6); s5.ev = L.slice(a5);
const all = [s1, s1b, s2, s2b, s2c, s2d, s3a, s3, s4, s4b, s5], shots = (s, k) => s.ev.filter((e) => e.k === 'shot' && e.shot === k);
// the way in: one 'in' pickup on a bar line, decided at least a beat ahead, the grid restarted there, the band's level on it
const ins = [...shots(s1, 'in'), ...shots(s4, 'in')];
note(ins.length === 2, `two ways in, got ${ins.length}`);
for (const e of ins) { note(onBeat(e, 1), `the way in off the bar line: bar ${e.bar.toFixed(4)}`); note(e.at - e.now >= B - 1e-6 && e.at - e.now <= 4 * B + B + 1e-6, `the way in decided ${(e.at - e.now).toFixed(3)} s ahead`); }
for (const s of [s1, s4]) { const g = s.ev.find((e) => e.k === 'grid' && e.why === 'in'), lv = s.ev.find((e) => e.k === 'level' && e.why === 'in'), i = shots(s, 'in')[0];
  note(g && lv && i && g.at === i.at && lv.at === i.at, `${s.name}: grid, level and pickup on one instant`); }
// the heat: every level change inside the fight on a bar line
for (const e of all.flatMap((s) => s.ev)) if (e.k === 'level' && (e.why === 'bar' || e.why === 'stay')) note(onBeat(e, 1), `a level change off the bar line: ${JSON.stringify(e)}`);
// the hold: no exit while they were away under the hold
note(![...s2.ev, ...s2b.ev].some((e) => e.k === 'leave'), 'the exit fired inside the hold');
const early = [...s2c.ev, ...s2d.ev], ex = early.find((e) => e.k === 'leave'), st = early.find((e) => e.k === 'stay'), back = early.find((e) => e.k === 'level' && e.why === 'stay');
note(ex && st && st.now < ex.at && back && onBeat(back, 1), `back before the exit's line: ${ex ? 'exit at ' + ex.at.toFixed(3) : 'no exit'}, ${st ? 'called off at ' + st.now.toFixed(3) : 'not called off'}, ${back ? 'the band back at bar ' + back.bar.toFixed(3) : 'no level back'}`);
// the way out: one exit on an even bar line at least a bar after the decision, at least the hold after they left; the band peeled on beats; the tail on the line
const lv3 = s3.ev.filter((e) => e.k === 'leave'), out3 = shots(s3, 'out'), peel = s3.ev.filter((e) => e.k === 'peel');
note(lv3.length === 1 && out3.length === 1, `one way out, got ${lv3.length} exits, ${out3.length} tails`);
const X = lv3[0];
if (X) { note(onBeat(X, 1) && Math.round(X.bar) % 2 === 0, `the way out not on an even bar line: bar ${X.bar.toFixed(4)}`); note(X.at - X.now >= 2 * B - 1e-6, `the way out decided only ${(X.at - X.now).toFixed(3)} s ahead`);
  note(X.now - s3.from >= FM.HOLD - 0.02, `the exit decided ${(X.now - s3.from).toFixed(2)} s after they left (the hold: ${FM.HOLD})`);
  note(out3[0] && out3[0].at === X.at, 'the tail not on the exit line'); note(X.from >= 5 && peel.length === X.from - 1, `the way out from the full band: from level ${X.from}, ${peel.length} layers peeled`); note(peel.every((e) => onBeat(e, 4) && e.at <= X.at + 1e-9), 'a layer peeled off the beat'); }
note(s3.ev.some((e) => e.k === 'grid') === false, 'the way out restarted the grid');
// the Counter (approved): its grid restart and full band on its own frame, not a bar line
const gc = s4b.ev.find((e) => e.k === 'grid' && e.why === 'counter') || L.find((e) => e.k === 'grid' && e.why === 'counter');
note(gc && Math.abs(gc.at - tCounter) < 1e-9, 'the Counter restarts the grid on its frame');
// the parry (approved): a stab after the cut, on the parry's frame plus the cut
const stabs = L.filter((e) => e.k === 'shot' && e.shot === 'stab'); note(stabs.length >= 2 && stabs.every((e) => e.at > e.now), `parry stabs scheduled from their frame: ${stabs.length}`);
// the end: the final chord on the kill's frame, the band to nothing there, the grid's one there, the bed back on bar 2
const fin = shots(s5, 'end'), cut = s5.ev.find((e) => e.k === 'level' && e.why === 'kill'), gk = s5.ev.find((e) => e.k === 'grid' && e.why === 'kill'), bed = s5.ev.find((e) => e.k === 'level' && e.why === 'bed');
note(fin.length === 1 && Math.abs(fin[0].at - tKill) < 1e-9, `the final chord at ${fin[0] && fin[0].at}, the kill at ${tKill}`);
note(cut && cut.at === tKill && gk && gk.at === tKill, 'the band stops and the grid starts on the kill');
note(bed && Math.abs(bed.at - tKill - 2 * FM.BAR) < 1e-9, 'the bed back two bars after the kill');
note(FM.phase === 'calm', `after the end: ${FM.phase}`);
note(!L.some((e) => e.k === 'shot' && e.shot === 'end' && e !== fin[0]), 'a second final chord');
const fmt = (e) => `${e.now.toFixed(3)} ${e.k}${e.shot ? ':' + e.shot : ''}${e.why ? ':' + e.why : ''}${e.to !== undefined ? '→' + e.to : ''}${e.layer ? ':' + e.layer : ''} at ${e.at.toFixed(3)} (bar ${e.bar.toFixed(3)})`;
let render = null;
if (octx) {   // the levels around each door (dB RMS over 150 ms, before and after), and the render itself on --arg save=1
  const buf = await octx.startRendering(), ch = [buf.getChannelData(0), buf.getChannelData(1)];
  const rms = (a, b) => { const i0 = Math.max(0, Math.round(a * SR)), i1 = Math.min(buf.length, Math.round(b * SR)); let s2 = 0; for (let i = i0; i < i1; i++) s2 += (ch[0][i] ** 2 + ch[1][i] ** 2) / 2; return +(10 * Math.log10(s2 / Math.max(1, i1 - i0) + 1e-12)).toFixed(1); };
  let peak = 0; for (const c of ch) for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
  const at = (e) => ({ ev: fmt(e), before: rms(e.at - 0.15, e.at), after: rms(e.at, e.at + 0.15), bar2after: rms(e.at + 2 * FM.BAR - 0.3, e.at + 2 * FM.BAR) });
  render = { peakDb: +(20 * Math.log10(peak)).toFixed(1), doors: L.filter((e) => (e.k === 'shot' && /in|out|end|hit/.test(e.shot)) || e.k === 'leave' || e.k === 'stay').map(at) };
  if (ARGS.save) { const g = peak > 0.89 ? 0.89 / peak : 1, n = buf.length, pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[2 * i] = Math.round(ch[0][i] * g * 32767); pcm[2 * i + 1] = Math.round(ch[1][i] * g * 32767); }
    const u8 = new Uint8Array(pcm.buffer); let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); render.wav = btoa(bin); render.sr = SR; }
}
FM.test(false);
return { ok: fails.length === 0, fails, render, kill: +tKill.toFixed(3), counter: +tCounter.toFixed(3), stages: all.map((s) => ({ stage: s.name, from: s.from, events: s.ev.map(fmt) })) };
