// Pod Row's frame by part (docs/PLAYTHROUGH_2026-10-29.md, "Pod Row's frame"): the CPU per frame with nothing drawn, and each system's share
// (Story.tick, the stand-in Kid, the player, the walkers), on a place's entry; --arg place=podrow|home.
//   node dev/tools/run.mjs dev/scenarios/podrow-cost.js --size 852x393 [--arg place=home]
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize();
const render = R.render; R.render = () => {};
const prof = {}, wrap = (obj, name, label) => { const f0 = obj[name]; obj[name] = function (...a) { const q = performance.now(); try { return f0.apply(this, a); } finally { prof[label] = (prof[label] || 0) + performance.now() - q; } }; return () => { obj[name] = f0; }; };
const place = ARGS.place || 'podrow';
Campaign.start({ v: 1, place, stage: place === 'home' ? 5 : 0, clock: 88200, explore: false, serial: 0 }); __run(0.5);
const S = Story.scene, un = [];
un.push(wrap(Story, 'tick', 'Story.tick'), wrap(Story, 'follow', 'follow'), wrap(Story, place === 'podrow' ? 'street' : 'home', 'street/home'));
const kidsInfo = S ? S.kids.map((k, i) => { un.push(wrap(k, 'update', 'kid ' + i + ' ' + (k.hero || k.kind || k.name || ''))); return [k.hero, k.age || k.kind, k.fig && k.fig.group && (() => { let n = 0; k.fig.group.traverse((o) => { if (o.isMesh) n++; }); return n; })()]; }) : [];
const exInfo = S ? (S.extras || []).map((k, i) => { un.push(wrap(k, 'update', 'extra ' + i + ' ' + (k.hero || k.kind || k.name || k.constructor.name))); return [k.constructor.name, k.hero || k.kind, k.fig && k.fig.group && (() => { let n = 0; k.fig.group.traverse((o) => { if (o.isMesh) n++; }); return n; })()]; }) : [];
if (S && S.mate) un.push(wrap(S.mate, 'update', 'mate.update'), wrap(S.mate, 'step', 'mate.step'));
un.push(wrap(Player, 'update', 'Player.update'), wrap(Enemies, 'update', 'Enemies.update'), wrap(HUD, 'update', 'HUD.update'), wrap(Dialogue, 'tick', 'Dialogue.tick'), wrap(TownArt, 'tick', 'TownArt.tick'));
const N = 240; const t0 = performance.now(); __run(N / 60); const total = performance.now() - t0; un.forEach((u) => u()); R.render = render;
const per = {}; for (const k in prof) per[k] = +(prof[k] / N).toFixed(3);
return { place, frameCpu: +(total / N).toFixed(3), per, kids: kidsInfo, extras: exInfo, mate: !!(S && S.mate) };
