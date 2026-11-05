// The story's own scores (js/storymusic.js, CS-020): a chapter played by its own scenario with the music's decisions logged (no sound: the
// harness is muted and webdriver keeps the music off, so StoryMusic and FightMusic run dry, on the game's clock). Says when each part
// came in against the chapter's phases, and that the fight score stayed out.
//   node dev/tools/run.mjs dev/scenarios/story-scores.js [--arg ch=6|7] [--arg miss=1]
return (async () => {
const ch = ARGS.ch || 6, run = { 6: 'ch6-run.js', 7: 'ch7-run.js' }[ch];
StoryMusic.test(true); FightMusic.test(true);
const fight = []; let was = false; { const r0 = Sound.tickAmbience; Sound.tickAmbience = function (...a) { const r = r0.apply(this, a); if (FightMusic.playing !== was) { was = FightMusic.playing; fight.push([+Time.real.toFixed(2), was]); } return r; }; }
const src = await (await fetch('/dev/scenarios/' + run)).text();
const res = await new (Object.getPrototypeOf(async function () {}).constructor)('ARGS', src)({ ...ARGS, shots: 0 });
const t0 = StoryMusic.log.length ? StoryMusic.log[0].now : 0;
return { phases: res.info && res.info.ph, music: StoryMusic.log.map((e) => { const { k, at, now, ...o } = e; return [+(now - t0).toFixed(2), k, +(at - t0).toFixed(2), Object.values(o).join(' ')]; }), fightScore: fight, errs: res.errs };
})();
