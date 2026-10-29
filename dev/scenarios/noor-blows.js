// Noor's hands (boss.js 'noor'; HQ 2026-10-29: "a quick jab and a light flurry, hand strikes, fast in and out, readable at play distance
// beside her two drones"): her jab and her flurry (the cross, the hook, the palm heel) played on her, the hero 1.9 m in front. A sheet
// (dev/shots/noor_blows.png): her guard, the wind, every blow's contact frame and its way back, from her side and from above; then the play
// camera at each contact with her pair beside her (dev/shots/noor_play_*.png). The kit is boss.js's own unless --arg kit=0 (then the swordsman's, the before).
//   node dev/tools/run.mjs dev/scenarios/noor-blows.js --size 1280x720 [--arg hero=clyde]
await import('/dev/drive.js');
const P = Player, V3 = THREE.Vector3, out = {};
Variant.set('cast', 'B'); __reseed(5); Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) { q.alive = false; q.dispose && q.dispose(); } Enemies.list.length = 0;
P.setHero(ARGS.hero || 'vee', true); place(-95, 7, 0); P.yaw = 0; Cam.yaw = Math.PI; __run(0.3); PG.invulnerable = true;
const noor = Enemies.spawn('ronin', P.x, P.z + 1.9, { spawn: 'none', bossId: 'noor' }); noor.cooldown = 99; noor.yaw = Math.PI; __run(0.6);
let kit = noor.boss.def.kit;
// until boss.js names her clips: the kit proposed to the impact lane (her own hands, the hits tighter than the swordsman's combo)
if (ARGS.kit !== 0 && kit.jab.hits[0].clip !== 'NJAB') { const H = (clip, t, dmg, o) => ({ t, clip, st: 0.05, dmg, weight: 'light', range: 2.1, half: 60, lunge: 6, yOff: 0.35, ...o });
  kit = { jab: { wind: A.N_WIND, hits: [H('NJAB', 0.5, 8, { lunge: 8 })], end: 0.85 }, flurry: { wind: A.N_WIND, hits: [H('NF1', 0.45, 6), H('NF2', 0.63, 6, { half: 80, yOff: 0.2 }), H('NF3', 0.83, 7, { lunge: 7 })], end: 1.35 } };
  noor.stancePose = A.N_GUARD; copyPose(A.N_GUARD, noor.anim.pose); __run(0.3); }
window.__cells = [];
// her side and above: the camera 3.2 m out on her right, then straight down; play: the game's own camera behind the hero
const fx = () => Math.sin(noor.yaw), fz = () => Math.cos(noor.yaw);
const side = (label) => { const T = new V3(noor.x, noor.y + 1.1, noor.z), c = R.camera; c.position.set(T.x + fz() * 3.2, T.y + 0.1, T.z - fx() * 3.2); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label + ' · side', T.x, T.y, T.z, 520); };
const above = (label) => { const T = new V3(noor.x + fx() * 0.5, noor.y + 1, noor.z + fz() * 0.5), c = R.camera; c.position.set(T.x, T.y + 4, T.z + 0.01); c.lookAt(T); c.updateMatrixWorld(); Game.draw(0); __cell(label + ' · above', T.x, T.y, T.z, 560); };
const play = async (label) => { Game.draw(0); await __shot('noor_play_' + label.replace(/ /g, '_')); };
const hands = () => { const J = noor.J; return { L: [J.haL.x, J.haL.y, J.haL.z], R: [J.haR.x, J.haR.y, J.haR.z] }; };
const reachOf = (h) => +(((h[0] - noor.x) * fx() + (h[2] - noor.z) * fz())).toFixed(2);
side('guard'); above('guard');
for (const m of ['jab', 'flurry']) {
  const def = kit[m]; noor.face(P.x, P.z, 99, 1); noor.startMelee(def); const shots = []; let t = 0;
  for (const h of def.hits) shots.push({ at: h.t, label: `${m} ${h.clip} contact` }, { at: h.t + 0.1, label: `${m} ${h.clip} +0.1 s` });
  shots.unshift({ at: def.hits[0].t - def.hits[0].st - 0.02, label: `${m} wind` });
  const rec = [];
  for (let i = 0; i < Math.round((def.end + 0.3) * 60) && noor.alive; i++) {
    __run(1 / 60); t += 1 / 60; noor.x = noor.x; const h = hands(); rec.push([+t.toFixed(3), reachOf(h.L), reachOf(h.R)]);
    for (const s of shots) if (!s.done && t >= s.at - 1e-6) { s.done = true; side(s.label); if (/contact|wind/.test(s.label)) above(s.label); }
  }
  out[m] = { hits: def.hits.map((h) => h.clip + '@' + h.t), end: def.end, reach: rec.filter((r, i) => i % 3 === 0) };
  noor.toIdle && noor.toIdle(); __run(0.5);
}
await __sheet('noor_blows', 4);
// the play camera at each contact, her pair beside her (as the fight has it)
noor.x = P.x + 1.3; noor.z = P.z + 1.5; P.yaw = Math.atan2(noor.x - P.x, noor.z - P.z) - 0.5; Cam.yaw = P.yaw + Math.PI; for (let i = 0; i < 40; i++) __run(1 / 60); // (off the hero's shoulder, as a fight has her: the hero between her and the camera hides her)
for (const m of ['jab', 'flurry']) { const def = kit[m]; noor.face(P.x, P.z, 99, 1); noor.startMelee(def); let t = 0; const at = def.hits.map((h) => h.t);
  for (let i = 0; i < Math.round(def.end * 60); i++) { __run(1 / 60); t += 1 / 60; if (at.length && t >= at[0] - 1e-6) { at.shift(); await play(`${m} ${def.hits[def.hits.length - at.length - 1].clip}`); } }
  noor.toIdle && noor.toIdle(); __run(0.5); }
return out;
