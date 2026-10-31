// The place cards (HQ, 2026-10-31): one card at a time, the chapter on its over-line, never a sign through it, the same card for every
// place. Home at 20:40 (the wall's OFF THIS ROCK behind the card), and a jump of the clock inside the garage to 11:10 (once a small stamp).
//   node dev/tools/run.mjs dev/scenarios/cards.js --size 1280x720 → dev/shots/cards_<n>.png
await import('/dev/drive.js');
const P = Player, out = {}; Settings.set('hero', 'vee'); P.setHero('vee', true);
__cam(null); Campaign.start({ v: 1, explore: false, serial: 0, place: 'home', stage: 0, clock: DAY2.CLOCK, got: Campaign.got }); __run(0.8);
out.home = Game.banner && { text: Game.banner.text, over: Game.banner.over }; await __shot('cards_home_2040');
Campaign.start({ v: 1, explore: false, serial: 0, place: 'home', stage: 0, clock: DAY2.GARAGE, got: Campaign.got }); __run(3.5);
Campaign.clock = DAY2.PRIEST; __run(0.8); out.garage = Game.banner && { text: Game.banner.text, over: Game.banner.over }; await __shot('cards_garage_1110');
await Promise.all(window.__shots || []); return { out, errs: __errs.slice(0, 4) };
