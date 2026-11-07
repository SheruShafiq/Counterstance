// The chapel doors open on Chapel Square at 23:57 (prologue.js doors, FIRSTHOUR staging 6): the held composed shot, then home
//   node dev/tools/run.mjs dev/scenarios/chapel-doors.js --size 1280x720   → dev/shots/doors_held.png, doors_home.png
return (async () => {
Settings.set('storyPrologue', true); Player.setHero('vee', true); Prologue.start(); Prologue.hero = 'vee'; Prologue.finish();
for (let i = 0; i < 60; i++) __run(1 / 60); const held = !!Cam.cine; await __shot('doors_held');
await new Promise((r) => __realTimeout(r, 2600)); for (let i = 0; i < 150; i++) __run(1 / 60); await __shot('doors_home');
await Promise.all(window.__shots || []); return { held, home: !Cam.cine, mode: Game.mode, place: Campaign.place, errs: __errs.slice(0, 3) };
})();
