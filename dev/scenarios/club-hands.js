// The reunion's hands (CS-035 beat 5, js/club.js; HQ's gate 2026-10-28: "a pose passes on a clean look"): mid-revive, the downed one kneeling
// and reaching, the reviver bent down to the hand, from 0.7 m round the meeting point (front of the downed, 3/4, side, back), each in clay
// (a matcap, the world hidden) and lit (the game's look), the floor's enemies hidden for the shot only; then the play camera. With the
// numbers: each body's neck (back/forward off the spine, turn), its spine's bend off vertical, the hands' gap and the forearms' angle.
//   node dev/tools/run.mjs dev/scenarios/club-hands.js --size 1280x720 [--arg hero=clyde]   (the player revives; the other is down)
// → dev/shots/hands_<hero>_<look>_<view>.png, hands_<hero>_play.png
await import('/dev/drive.js');
const hero = ARGS.hero || 'vee', tag = `hands_${hero}`, out = [], info = {};
Settings.set('hero', hero); Player.setHero(hero, true);
const until = (fn, max = 20) => { let g = 0; while (!fn() && g++ < max * 60) __run(1 / 60); return fn(); };
{ const st0 = Combat.strike; Combat.strike = function (q) { Player.hp = Math.max(Player.hp, 60); return st0.call(this, q); }; } // (the script doesn't fight: never killed, no i-frames)
Campaign.start({ v: 1, place: 'club', stage: 2, clock: 87500, explore: false, serial: 0 }); __run(1);
const A = Club.scene.sp, m = A.mate;
Player.x = m.x + 1.5; Player.z = m.z + 1.5; Player.y = 0; __run(0.3); until(() => A.ph === 'met', 4); A.healed = true; until(() => A.ph === 'down', 8);
Player.x = m.x + 4; Player.z = m.z + 3; __run(1.2); // (away first: the revive's clock runs only beside her)
const hold = (s) => { for (let i = 0; i < s * 60; i++) { Player.x = m.x + 1.0; Player.z = m.z + 0.45; Player.vx = Player.vz = 0; __run(1 / 60); } };
hold(0.75); info.phase = A.ph; info.rev = +(A.rev || 0).toFixed(2);
// the numbers
const D = (v) => Math.round(v * 57.2958), body = (e) => { const J = e.J, v = J.head.clone().sub(J.neck), U = J.torsoUp, F = J.cF, Rt = J.cRt;
  const o = e === Player ? m : Player, toO = o.J.head.clone().sub(J.head).normalize(); return { neck: D(e.anim.pose.hdP), neckTurn: D(e.anim.pose.hdY), spine: D(Math.acos(Math.min(1, U.y))), faceUp: D(Math.asin(J.faceF.y)), faceOff: D(J.faceF.angleTo(toO)) }; }; // (neck: the head's tilt off the spine, + forward, − back; faceUp: the face above the horizon; faceOff: the face's miss of the other's head)
const hand = (e, M) => { const J = e.J, l = J.haL.distanceTo(M) < J.haR.distanceTo(M); return { ha: l ? J.haL : J.haR, el: l ? J.elL : J.elR, sh: l ? J.shL : J.shR, arm: (e.build.ua + e.build.fa) * (e.scale || 1) }; };
const M = Player.handAt.clone(), a = hand(Player, M), b = hand(m, M), fa = a.ha.clone().sub(a.el).normalize(), fb = b.ha.clone().sub(b.el).normalize();
info.reviver = { ...body(Player), elbow: D(a.sh.clone().sub(a.el).angleTo(a.ha.clone().sub(a.el))), reach: [+a.sh.distanceTo(a.ha).toFixed(3), +a.arm.toFixed(3)] };
info.downed = { ...body(m), elbow: D(b.sh.clone().sub(b.el).angleTo(b.ha.clone().sub(b.el))), reach: [+b.sh.distanceTo(b.ha).toFixed(3), +b.arm.toFixed(3)] };
info.hands = { gap: +a.ha.distanceTo(b.ha).toFixed(3), toMeet: [+a.ha.distanceTo(M).toFixed(3), +b.ha.distanceTo(M).toFixed(3)], forearms: D(fa.angleTo(fb)), meetY: +M.y.toFixed(2) }; // (forearms: 180 = the two in one line, palm to palm)
// the shots: the floor's enemies hidden for them only; clay = the world hidden, a matcap on the bodies
const mc = document.createElement('canvas'); mc.width = mc.height = 256; { const g = mc.getContext('2d'), gr = g.createRadialGradient(96, 84, 10, 128, 128, 128); gr.addColorStop(0, '#f4ece2'); gr.addColorStop(0.45, '#b9aea4'); gr.addColorStop(0.85, '#5d5650'); gr.addColorStop(1, '#2b2724'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
const CLAY = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const hid = Enemies.list.filter((e) => e.alive && e.fig); for (const e of hid) e.fig.setVisible(false);
// clay: only the two bodies, by a camera layer of their own (the draw resets visibility; layers it leaves alone), the fog off, a plain card
for (const f of [Player.fig, m.fig]) f.group.traverse((o) => o.layers.enable(7));
const bg0 = R.scene.background, fog0 = R.scene.fog;
const look = (k) => { const c = R.camera; if (k === 'clay') { c.layers.set(7); R.bloom.enabled = false; R.scene.background = new THREE.Color('#3a3c42'); R.scene.fog = new THREE.FogExp2('#3a3c42', 0); R.scene.overrideMaterial = CLAY; }
  else { c.layers.set(0); R.bloom.enabled = true; R.scene.background = bg0; R.scene.fog = fog0; R.scene.overrideMaterial = null; } };
const shot = async (n, pos, at) => { const prev = Game.state; Game.state = 'cutscene'; Cam.cine = { menu: true, k: 60, pos, look: at, fovAdd: 0, roll: 0 }; for (let i = 0; i < 30; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_${n}`); out.push(n); Game.state = prev; Cam.cine = null; };
const face = Math.atan2(Player.x - m.x, Player.z - m.z), views = [['front', 0], ['3q', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]], C = M.clone().setY(M.y + 0.05);
for (const k of ['clay', 'lit']) { look(k); for (const [n, ya] of views) { const y = face + Math.PI / 2 + ya; await shot(`${k}_${n}`, new V3(C.x + Math.sin(y) * 0.7, C.y + 0.18, C.z + Math.cos(y) * 0.7), C); } }
look('lit'); { const prev = Game.state; Cam.cine = null; for (let i = 0; i < 20; i++) Cam.update(1 / 60, null); Game.draw(1 / 60); await __shot(`${tag}_play`); out.push('play'); Game.state = prev; }
for (const e of hid) e.fig.setVisible(true);
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
