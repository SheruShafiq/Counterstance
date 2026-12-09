const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Clyde's gun forms, side-on, each in its pose (CS-005)
Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
const P = Player; Player.setHero('clyde', true); place(-95, 7, Math.PI); __run(0.3);
const held0 = Gun.held; // (each model shown by hand: what's in his hands is normally the ladder's rung or a Counter's)
for (const [form, pose] of [[null, 'C_AIM'], ['shotgun', 'G_SHOTGUN'], ['sniper', 'G_SNIPER'], ['akimbo', 'G_AKIMBO'], ['cannon', 'G_CANNON']]) {
  Gun.held = () => form || 'pistol'; P.anim.play(clip(5, [K(0.01, A[pose], 'snap'), K(5, A[pose])]), 1); P.anim.overlay = null;
  const r = Cam.right(new THREE.Vector3()); __cam(new THREE.Vector3(P.x + r.x * 2.4, P.y + 1.4, P.z + r.z * 2.4), new THREE.Vector3(P.x, P.y + 1.2, P.z)); __run(0.2);
  __cell((form || 'pistol') + ' side', P.x, P.y + 1.2, P.z, 380);
  const f = Cam.forward(new THREE.Vector3()); __cam(new THREE.Vector3(P.x - f.x * 2.6 + r.x * 0.8, P.y + 1.6, P.z - f.z * 2.6 + r.z * 0.8), new THREE.Vector3(P.x, P.y + 1.2, P.z)); __run(0.1);
  __cell((form || 'pistol') + ' back', P.x, P.y + 1.2, P.z, 380);
}
Gun.held = held0; __cam(null); await __sheet('gun_models', 5); Player.setHero('vee', true); return 'ok';
