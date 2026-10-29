// The playthrough's seam #1 (docs/PLAYTHROUGH_2026-10-29.md): Day 2 at the Lower Ring, its exit taken: where it lands and what the
// save holds before and after.
//   node dev/tools/run.mjs dev/scenarios/playthrough-ring.js --size 1280x720
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('hero', 'vee'); Player.setHero('vee', true);
Campaign.start({ v: 1, place: 'ring', stage: 5, clock: 151200 + 13200, explore: false, serial: 0 }); __run(1.5);
const a = { place: Campaign.place, clock: Campaign.clockText(), objective: Campaign.objective(), banner: Game.banner && Game.banner.over + ' · ' + Game.banner.text, next: Campaign.def.next, beat: typeof Day2 !== 'undefined' && Day2.beat && Day2.beat() };
const ex = Campaign.def.exit; place(ex[0], ex[1] + 1, 0); __run(0.4); a.action = Campaign.action(); a.saveBefore = store.get(Campaign.SAVE);
Campaign.use(); __run(1.5); a.after = { place: Campaign.place, stage: Campaign.stage, clock: Campaign.clockText(), banner: Game.banner && Game.banner.over + ' · ' + Game.banner.text, objective: Campaign.objective() }; a.saveAfter = store.get(Campaign.SAVE);
await __shot('pt_ring_exit'); return a;
