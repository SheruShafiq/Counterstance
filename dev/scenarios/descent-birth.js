// The Birth memory as 24 fps frames, for the descent's previs (dev/tools/descent.mjs, CS-030, 2026-10-13: "give player like 1 second to
// settle in and realise they are looking at a child birth and the track slowly builds in"): from its start, ARGS.sec seconds.
//   node dev/tools/run.mjs dev/scenarios/descent-birth.js --size 1600x900 --arg sec=9
const sec = ARGS.sec || 9, hero = ARGS.hero || 'clyde', out = [];
Settings.set('storyPrologue', true); Player.setHero(hero, true); Prologue.start(); Prologue.hero = hero; Prologue.go(MEMORIES.findIndex((m) => m.id === 'birth'));
for (let i = 0; i < Math.round(sec * 24); i++) { __run(1 / 24); { const hud = document.getElementById('hud'); hud.getContext('2d').clearRect(0, 0, hud.width, hud.height); } await __shot('descent_birth_' + String(i).padStart(4, '0')); if (i % 24 === 0) await Promise.all(window.__shots.splice(0)); }
await Promise.all(window.__shots); return { frames: Math.round(sec * 24), errs: __errs.slice(0, 3) };
