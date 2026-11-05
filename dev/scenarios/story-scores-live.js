// The story's own scores played for real (js/storymusic.js, CS-020): the webdriver gate lifted for this page, so the files are fetched and
// decoded and every source started on the real audio clock (the harness's door still mutes the speakers). Chapter 6 then Chapter 7, each
// phase set by hand with a real wait, the score's sources and gains read at each. No dry run: what the browser pane would play.
//   node dev/tools/run.mjs dev/scenarios/story-scores-live.js
return (async () => {
  Object.defineProperty(navigator, 'webdriver', { get: () => false, configurable: true });
  Settings.set('hero', 'vee'); Player.setHero('vee', true);
  const fr = document.body.appendChild(document.createElement('iframe')), realT = fr.contentWindow.setTimeout.bind(fr.contentWindow); // (the harness runs setTimeout on its own clock: a real wait needs a window of its own)
  const wait = (ms) => new Promise((r) => realT(r, ms)), out = [], read = (what) => out.push([what, StoryMusic.score, StoryMusic.part, JSON.stringify(StoryMusic.debug), +Sound.ctx.currentTime.toFixed(2)]);
  const run = async (s) => { for (let i = 0; i < Math.round(s * 30); i++) { __run(1 / 30); await wait(33); } };
  Campaign.start({ v: 1, place: 'line', stage: 5, clock: CH6.T0, explore: false, serial: 0 }); await run(1);
  for (let i = 0; i < 40 && !StoryMusic.playing; i++) await run(0.25); read('ch6 begin');
  const S6 = Chapter6.scene, r6 = Chapter6.run; Chapter6.run = () => {}; // (the phases by hand)
  for (const ph of ['beg', 'chorus', 'glance', 'last']) { S6.f.ph = ph; await run(2.2); read(ph); }
  Sound.parry({ pan: 0, weight: 'heavy', tier: 0 }); await wait(120); read('parry +0.12');
  await run(0.8); read('parry +0.9');
  S6.f.ph = 'after'; S6.f.afterT = S6.T; await run(1.5); read('after');
  Chapter6.run = r6; S6.f.afterT = S6.T - 20; await run(1); for (let i = 0; i < 40 && StoryMusic.score !== 'oath'; i++) await run(0.25); read('walk on the line');
  Campaign.start({ v: 1, place: 'chapel', stage: 5, clock: CH7.ARRIVE, explore: false, serial: 0 }); await run(1.5); read('ch7 walk');
  const S7 = Chapter7.scene, r7 = Chapter7.run; Chapter7.run = () => {};
  for (const ph of ['inside', 'stance', 'turn', 'oath', 'back', 'silence']) { S7.f.ph = ph; if (ph === 'stance') S7.f.holdT = 6; await run(ph === 'oath' ? 2.5 : 1.5); read(ph); }
  Chapter7.run = r7;
  return { out, fight: FightMusic.playing, errs: __errs.slice(0, 5) };
})();
