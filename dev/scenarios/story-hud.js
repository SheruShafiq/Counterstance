// The story's HUD read off the bodies (CS-026, js/diegetic.js): a club fight (its first wave), you hurt and carrying Weight, an enemy near
// breaking; from the play camera, and at 0.7 m on your cracks and rim, Vee's ribbon, the blade, the enemy's cracks; then the Playground's
// full HUD beside it for comparison.  node dev/tools/run.mjs dev/scenarios/story-hud.js --size 1280x720 [--arg hero=clyde] [--arg phone=1]
// → dev/shots/shud_<hero>[_phone]_<beat>.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `shud_${hero}${ARGS.phone ? '_phone' : ''}`, out = [], info = {};
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('hero', hero); Player.setHero(hero, true); Settings.set('storyHud', 'body');
const shot = async (n) => { await __shot(`${tag}_${n}`); out.push(n); };
const close = async (n, c, yaw, dist = 0.7, dy = 0.1) => { const prev = Game.state; Game.state = 'cutscene'; // (the HUD off for the frame; the camera set, the scene drawn)
  Cam.cine = { menu: true, k: 60, pos: new V3(c.x + Math.sin(yaw) * dist, c.y + dy, c.z + Math.cos(yaw) * dist), look: c.clone(), fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await shot(n); Game.state = prev; Cam.cine = null; };
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87300, explore: false, serial: 0 }); __run(0.6); await shot('club_calm');
Campaign.use && (Player.x = 0, Player.z = -21); __run(0.1); Campaign.use(); for (let g = 0; g < 40 && !Enemies.list.some((e) => e.alive); g++) __run(0.25);
Player.iframes = 99; for (const f of [0.85, 0.7, 0.55, 0.42, 0.3]) { Player.hp = Player.maxHp * f; __run(0.9); } Combat.debt = 22; __run(0.3); // (hits a second apart: the older cracks cooled, the newest hot)
const e = Enemies.list.find((q) => q.alive); if (e) { e.x = Player.x + Math.sin(Player.yaw) * 2.2; e.z = Player.z + Math.cos(Player.yaw) * 2.2; e.posture = (e.postureMax || 3) - 0.6; e.cooldown = 9; }
__run(0.3); info.fight = { alive: Enemies.list.filter((q) => q.alive).length, hp: Player.hp, debt: Combat.debt, on: Diegetic.on(), fighting: Diegetic.fighting() };
await shot('fight_play');
const J = Player.J, torso = J.hip.clone().lerp(J.neck, 0.5);
await close('hp30_2m', torso, Player.yaw + 0.5, 2.0, 0.35); await close('hp30_2m_back', torso, Player.yaw + Math.PI - 0.4, 2.0, 0.35);
await close('me_front', torso, Player.yaw); await close('me_back', torso, Player.yaw + Math.PI); await close('me_3q', torso, Player.yaw + 0.8);
if (Player.def.name !== 'Clyde') await close('blade', J.haR.clone(), Player.yaw + 1.4, 0.8, 0.05);
if (e) { const ec = e.J.hip.clone().lerp(e.J.neck, 0.5); await close('enemy_cracks', ec, e.yaw, 0.9); }
Player.hp = Player.maxHp * 0.1; __run(0.4); { const t2 = Player.J.hip.clone().lerp(Player.J.neck, 0.5); await close('hp10_2m', t2, Player.yaw + 0.5, 2.0, 0.35); await close('hp10_front', t2, Player.yaw, 0.7); }
Settings.set('storyHud', 'full'); __run(0.2); await shot('fight_full'); Settings.set('storyHud', 'body');
await Promise.all(window.__shots);
return { out, info, errs: __errs.slice(0, 5) };
