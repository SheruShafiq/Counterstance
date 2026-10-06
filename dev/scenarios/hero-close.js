// A hero standing, big, from several sides, with the game's own settings (blur and all, unless --arg noblur=1), the camera at play
// height (2026-10-06: "Vee has two swords it feels?"). Optional: --arg t=seconds of idle first, --arg turns=0,90,180 (degrees).
//   node dev/tools/run.mjs dev/scenarios/hero-close.js --arg hero=vee
const P = Player, HERO = ARGS.hero || 'vee', TURNS = String(ARGS.turns || '0,45,90,135,180,270').split(',').map(Number);
if (ARGS.noblur) { Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); }
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(+(ARGS.t || 1.2)); window.__cells = [];
const parts = P.fig.weaponParts.map((w) => ({ key: w.key, visible: w.g.visible, bm: w.bm && w.bm.visible, saya: w.saya && w.saya.visible }));
// (the whole figure in frame, its middle at half the head's height; --arg dist)
const mid = (P.J.head.y - P.y + 0.15) / 2, D = +(ARGS.dist || 3.2);
for (const d of TURNS) { const a = P.yaw + d * Math.PI / 180, c = R.camera; c.position.set(P.x + Math.sin(a) * D, P.y + mid + 0.15, P.z + Math.cos(a) * D); c.lookAt(P.x, P.y + mid, P.z); c.updateMatrixWorld(); Game.draw(0); __cell(`${HERO} ${d}°`, P.x, P.y + mid, P.z, 460); }
await __sheet(`close_${HERO}`, 3);
return { parts, errs: __errs.slice(0, 3) };
