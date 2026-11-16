// The prologue's opening as the player meets it (CS-030, the prologue lane, 2026-11-04: FB-1213 "The intro scene still isn't very visually
// nearly as cool as our opening shot"): New Game's descent, the two windows, the pick and the birth on the pencil, a frame at each second
// listed (--arg at=1,3,6 ...: seconds from New Game), and the montage's sound graph as it stands (what is playing, from the code's own state).
//   node dev/tools/run.mjs dev/scenarios/prologue-look.js --size 1280x720 --arg at=1,4,8,11,13,15,18 --arg pick=vee
return (async () => {
window.__descent = true; Settings.set('storyPrologue', true); Settings.set('pencil', ARGS.pencil ?? 100);
const at = String(ARGS.at || '1,4,8,11,13,15,18,22,26').split(',').map(Number), hero = ARGS.pick || 'vee', out = { frames: [], sound: [] };
Descent.prepare(); Prologue.start();
// (--arg real=1: paced in real time, the audio context's own clock, and the intro's two buses metered: the sfx and the music, RMS dBFS per second)
const lv = { sfx: [], mus: [] }; let an = null, buf = null, acc = { sfx: 0, mus: 0, n: 0, sec: 0 };
const meter = () => { const G = IntroSound.G, c = Sound.ctx; if (!an && G && c) { an = { sfx: c.createAnalyser(), mus: c.createAnalyser() }; an.sfx.fftSize = an.mus.fftSize = 2048; G.sfx.connect(an.sfx); G.mus.connect(an.mus); buf = new Float32Array(2048); out.ctxState = c.state; }
  if (!an) return; for (const k of ['sfx', 'mus']) { an[k].getFloatTimeDomainData(buf); let ss = 0; for (const x of buf) ss += x * x; acc[k] += ss / buf.length; } acc.n++;
  if (Math.floor(t) > acc.sec) { for (const k of ['sfx', 'mus']) lv[k].push(+(10 * Math.log10(acc[k] / acc.n + 1e-12)).toFixed(1)); acc = { sfx: 0, mus: 0, n: 0, sec: Math.floor(t) }; } };
out.levels = lv; let t = 0, picked = false; const pickAfter = ARGS.pickAfter ?? 6; // (seconds the choice stays up before the pick)
const snd = () => ({ t: +t.toFixed(1), mem: Prologue.M && Prologue.M.def.id, music: Music.playing || null, song: Descent.playing(), proOut: !!ProSound.out(), intro: typeof IntroSound !== 'undefined' ? IntroSound.state() : null });
for (const a of at) {
  while (t < a) { __run(1 / 30); t += 1 / 30; if (Prologue.M && Prologue.M.f.dv && !Prologue.M.f.dv.ready) await new Promise((r) => __realTimeout(r, 50));
    if (ARGS.real) { await new Promise((r) => __realTimeout(r, 33)); meter(); }
    if (Prologue.M && Prologue.M.def.id === 'windows' && ProUI.q('.pu-pick').classList.contains('on') && out.choiceAt == null) out.choiceAt = +t.toFixed(1);
    if (!picked && out.choiceAt != null && t >= out.choiceAt + pickAfter && Prologue.M && Prologue.M.def.id === 'windows') { picked = true; const f = Prologue.M.f; f.sel = hero === 'vee' ? 1 : 0; f.picked = hero; Prologue.hero = hero; Player.setHero(hero, true); ProSound.play('pick'); } }
  { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); }
  out.sound.push(snd()); await __shot(`pro_look_${String(a).padStart(2, '0')}`);
}
await Promise.all(window.__shots || []); return { ...out, errs: __errs.slice(0, 5) };
})();
// The prologue's opening as the player meets it (CS-030, the prologue lane, 2026-11-04: FB-1213 "The intro scene still isn't very visually
// nearly as cool as our opening shot"): New Game's descent, the two windows, the pick and the birth on the pencil, a frame at each second
// listed (--arg at=1,3,6 ...: seconds from New Game), and the montage's sound graph as it stands (what is playing, from the code's own state).
//   node dev/tools/run.mjs dev/scenarios/prologue-look.js --size 1280x720 --arg at=1,4,8,11,13,15,18 --arg pick=vee
return (async () => {
window.__descent = true; Settings.set('storyPrologue', true); Settings.set('pencil', ARGS.pencil ?? 100);
const at = String(ARGS.at || '1,4,8,11,13,15,18,22,26').split(',').map(Number), hero = ARGS.pick || 'vee', out = { frames: [], sound: [] };
Descent.prepare(); Prologue.start();
// (--arg real=1: paced in real time, the audio context's own clock, and the intro's two buses metered: the sfx and the music, RMS dBFS per second)
const lv = { sfx: [], mus: [] }; let an = null, buf = null, acc = { sfx: 0, mus: 0, n: 0, sec: 0 };
const meter = () => { const G = IntroSound.G, c = Sound.ctx; if (!an && G && c) { an = { sfx: c.createAnalyser(), mus: c.createAnalyser() }; an.sfx.fftSize = an.mus.fftSize = 2048; G.sfx.connect(an.sfx); G.mus.connect(an.mus); buf = new Float32Array(2048); out.ctxState = c.state; }
  if (!an) return; for (const k of ['sfx', 'mus']) { an[k].getFloatTimeDomainData(buf); let ss = 0; for (const x of buf) ss += x * x; acc[k] += ss / buf.length; } acc.n++;
  if (Math.floor(t) > acc.sec) { for (const k of ['sfx', 'mus']) lv[k].push(+(10 * Math.log10(acc[k] / acc.n + 1e-12)).toFixed(1)); acc = { sfx: 0, mus: 0, n: 0, sec: Math.floor(t) }; } };
out.levels = lv; let t = 0, picked = false; const pickAfter = ARGS.pickAfter ?? 6; // (seconds the choice stays up before the pick)
const snd = () => ({ t: +t.toFixed(1), mem: Prologue.M && Prologue.M.def.id, music: Music.playing || null, song: Descent.playing(), proOut: !!ProSound.out(), intro: typeof IntroSound !== 'undefined' ? IntroSound.state() : null });
for (const a of at) {
  while (t < a) { __run(1 / 30); t += 1 / 30; if (Prologue.M && Prologue.M.f.dv && !Prologue.M.f.dv.ready) await new Promise((r) => __realTimeout(r, 50));
    if (ARGS.real) { await new Promise((r) => __realTimeout(r, 33)); meter(); }
    if (Prologue.M && Prologue.M.def.id === 'windows' && ProUI.q('.pu-pick').classList.contains('on') && out.choiceAt == null) out.choiceAt = +t.toFixed(1);
    if (!picked && out.choiceAt != null && t >= out.choiceAt + pickAfter && Prologue.M && Prologue.M.def.id === 'windows') { picked = true; const f = Prologue.M.f; f.sel = hero === 'vee' ? 1 : 0; f.picked = hero; Prologue.hero = hero; Player.setHero(hero, true); ProSound.play('pick'); } }
  { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); }
  out.sound.push(snd()); await __shot(`pro_look_${String(a).padStart(2, '0')}`);
}
await Promise.all(window.__shots || []); return { ...out, errs: __errs.slice(0, 5) };
})();
