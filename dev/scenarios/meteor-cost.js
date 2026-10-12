// What a big landing costs, from the dive's start to four seconds after (2026-10-12, the user: "it lagged so hard on landing on a
// big dive as Clyde"; "a freeze frame, on dive, then white, then the crater on landing. It stuttered for a few seconds afterwards").
// A real meteor (or Vee's dive) from height; every frame timed (a pixel read makes the GPU finish it), and each system's share of
// the slow ones: the update calls the game's tick makes, the render, the sounds made that frame.
//   node dev/tools/run.mjs dev/scenarios/meteor-cost.js --arg hero=clyde --arg h=40 --arg opt=phrase
const hero = ARGS.hero || 'clyde', H = +(ARGS.h || 40), T = {};
const wrap = (o, n, label) => { const f = o && o[n]; if (typeof f !== 'function') return; o[n] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { T[label] = (T[label] || 0) + performance.now() - t; } }; };
for (const n of ['update', 'realTick']) wrap(FX, n, 'FX.' + n);
for (const [o, l] of [[Breakables, 'Breakables'], [Enemies, 'Enemies'], [World, 'World'], [Player, 'Player'], [Threats, 'Threats'], [Cam, 'Cam'], [HUD, 'HUD'], [Music, 'Music'], [Combat, 'Combat'], [Level, 'Level']]) wrap(o, 'update', l + '.update');
wrap(Destruct, 'update', 'Destruct.update'); wrap(Decals, 'update', 'Decals.update'); wrap(R, 'render', 'R.render'); wrap(Heavy, 'crater', 'Heavy.crater'); wrap(Player, 'diveImpact', 'diveImpact');
for (const k of Object.keys(Sound)) if (typeof Sound[k] === 'function' && !/^(tick|update|strainHold|rushHum|diveDrone|bed)/.test(k)) wrap(Sound, k, 'Sound.' + k);
const gl = R.renderer.getContext(), px = new Uint8Array(4);
__reseed(7); Game.start(1); __run(0.4); if (hero !== 'vee') Player.setHero(hero, true); __run(0.5);
Variant.v.inkPhrase = ARGS.opt || 'off';
const runs = +(ARGS.runs || 2), res = [];
for (let run = 0; run < runs; run++) {
Player.x = 0; Player.z = 6 + run * 12; Player.y = H; Player.vy = 0; Player.onGround = false; Player.state = 'free'; __run(0.05);
const frames = []; let landed = -1;
const step = (tag) => { for (const k in T) T[k] = 0; const t0 = performance.now(); __run(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t0; frames.push({ tag, d, parts: Object.entries(T).filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} ${v.toFixed(1)}`) }); };
{ for (const k in T) T[k] = 0; const t0 = performance.now(); if (hero === 'clyde') Heavy.meteor(Player); else Player.startDive(); frames.push({ tag: 'start', d: performance.now() - t0, parts: Object.entries(T).filter(([, v]) => v > 1).map(([k, v]) => `${k} ${v.toFixed(1)}`) }); }
for (let i = 0; i < 420; i++) { step(landed < 0 ? 'air' : 'after'); if (landed < 0 && Player.onGround) { landed = frames.length - 1; frames[landed].tag = 'LAND'; } }
const slow = frames.map((f, i) => ({ ...f, at: landed >= 0 ? i - landed : i })).filter((f) => f.d > 22 || f.tag === 'LAND' || f.tag === 'start');
const win = (a, b) => { const s = frames.slice(landed + a, landed + b); return s.length ? `${(s.reduce((x, f) => x + f.d, 0) / s.length).toFixed(1)} ms avg, worst ${Math.max(...s.map((f) => f.d)).toFixed(1)}` : '-'; };
res.push({ run: run + 1, opt: Variant.v.inkPhrase, air: win(-30, 0), land0to1s: win(0, 60), land1to2s: win(60, 120), land2to4s: win(120, 240), land4to6s: win(240, 360),
  slow: slow.slice(0, 30).map((f) => `${f.tag} @${f.at}: ${f.d.toFixed(1)} ms | ${f.parts.join(', ')}`), fx: FX.list.length });
}
return { hero, res };
