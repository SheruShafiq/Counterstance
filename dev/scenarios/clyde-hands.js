// Clyde's free hand, close (2026-10-08, the user: "his hands are just wide open at all times ... make sure his fingers positioning and bends
// make sense"): his left hand held at each shape (flat, relaxed, his rest, a fist) from two sides, lit, his arm out so it's clear; then
// the shapes his own code asks for in play (at rest, running, a chop, a forearm block).
//   node dev/tools/run.mjs dev/scenarios/clyde-hands.js
const P = Player; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Variant.set('clydeKit', 'heavy'); P.setHero('clyde', true); place(-95, 7, 0); __run(0.8); window.__cells = [];
const handsFn = Gun.hands; Gun.hands = () => {}; const shot = (label, side) => { const h = P.J.haL, a = P.yaw + side, c = R.camera; c.position.set(h.x + Math.sin(a) * 0.55, h.y + 0.12, h.z + Math.cos(a) * 0.55); c.lookAt(h.x, h.y, h.z); c.updateMatrixWorld(); Game.draw(0); __cell(label, h.x, h.y, h.z, 520); };
for (const [name, v] of [['flat -1', -1], ['relaxed 0', 0], ['rest 0.45', 0.45], ['fist 1', 1]]) {
  P.handPose = [0.5, v]; __run(0.3); for (const sd of [-1.3, -0.4]) shot(`${name} ${sd < -1 ? 'side' : 'front'}`, sd);
}
Gun.hands = handsFn; const out = {};
__run(0.4); out.rest = +P.handPose[1].toFixed(2); hold('KeyW', true); __run(0.8); out.run = +P.handPose[1].toFixed(2); hold('KeyW', false); __run(0.5);
P.limb = 'chop'; P.limbT = 0.15; P.limbT0 = 0.18; __run(1 / 60); out.chop = +P.handPose[1].toFixed(2); P.limb = 'bar'; P.limbT = 0.2; __run(1 / 60); out.bar = +P.handPose[1].toFixed(2);
await __sheet('clyde_hands', 4);
return out;
