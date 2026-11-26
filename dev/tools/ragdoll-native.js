// Dev-only: the same kills as dev/tools/ragdoll-compare.mjs, in the native core (cs-core.exe runs the game; no browser). Loaded with --pre;
// dev/tools/ragdoll-native.mjs runs it, invisibly, and makes the clips. __ragKill(kind) spawns a ronin 3 m ahead of the hero, kills it with the
// same blow and holds the camera side-on to it, following the body; __ragReport() prints what the dead cost a frame.
globalThis.__ragKill = function (kill) {
  const x0 = Player.x, z0 = Player.z;
  for (const e of Enemies.list) e.dispose(); Enemies.list.length = 0;
  const ex = x0, ez = z0 + 3, e = Enemies.spawn('ronin', ex, ez, { spawn: 'none' }); e.yaw = Math.PI; e.cooldown = 99;
  Player.x = x0 - 40; Player.z = z0;
  const cy = e.y, cam = () => { const j = e.J.hip, fz = Math.max(ez + 2.2, j.z), fy = Math.max(cy, Math.min(j.y - 0.6, cy + 4)); Cam.cine = { menu: true, k: 60, pos: new THREE.Vector3(ex + 5, fy + 1.6, fz), look: new THREE.Vector3(ex, fy + 0.4, fz), fovAdd: 0 }; Cam.pos.copy(Cam.cine.pos); Cam.look.copy(Cam.cine.look); };
  const dir = [0, 1], hit = { heavy: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 7, 16] }, light: { dmg: 9999, dir, power: 1, kind: 'impact' }, air: { dmg: 9999, dir, power: 2, kind: 'impact', throw: [0, 2, 5] }, wall: { dmg: 9999, dir, power: 3, kind: 'impact', throw: [0, 4, 24] } }[kill];
  const follow = () => { cam(); requestAnimationFrame(follow); }; follow();
  const go = () => { console.log(`[rag] ${kill}: ${Phys.ragOn ? 'core' : 'verlet'} ragdoll, physics ${Phys.ready ? 'ready' : 'not ready'} (${Phys.native ? 'native' : 'wasm'})`); e.takeHit(hit); };
  let ms = 0, frames = 0, stepMs = 0; const u0 = Enemies.updateCorpses.bind(Enemies);
  Enemies.updateCorpses = function (dt) { const a = performance.now(); u0(dt); ms += performance.now() - a; frames++; stepMs += Phys.steps ? Phys.stepMs : 0; };
  globalThis.__ragReport = () => { const r = e.rag; console.log(`[rag] ${kill}: the dead ${(ms / Math.max(1, frames)).toFixed(3)} ms a frame (the step ${(stepMs / Math.max(1, frames)).toFixed(3)}), ${r && r.core ? 'core' : 'verlet'}, asleep ${!!(r && r.asleep)}, hips at ${[e.J.hip.x, e.J.hip.y, e.J.hip.z].map((v) => v.toFixed(2)).join(' ')}`); };
  if (kill === 'air') { e.takeHit({ dmg: 1, dir, power: 2, kind: 'impact', throw: [0, 14, 2] }); setTimeout(go, 350); } else setTimeout(go, 300);
};
