// Rafe at the port up close, for HQ's gate (2026-11-02): seated (his legs at the bench's edge at 0.7 m, and whole), on the floor at 0.7 m,
// 3 m and from the play camera, and in the fight at his tell and mid-blow, from the side at fight distance. Solo as Vee.
//   node dev/tools/run.mjs dev/scenarios/port-close.js --size 1280x720 → dev/shots/pclose_<n>.png
await import('/dev/drive.js');
const P = Player, out = [], info = {};
Settings.set('hero', 'vee'); P.setHero('vee', true); PG.invulnerable = true;
const shot = async (n) => { await __shot(`pclose_${n}`); out.push(n); };
const F = () => Port.scene && Port.scene.f;
const frame = (pos, look, fov = 0) => { Cam.cine = { menu: true, k: 60, pos, look, fovAdd: fov, roll: 0 }; __run(0.4); };
const start = (clock) => { Campaign.start({ v: 1, place: 'port', stage: 5, clock, explore: false, serial: 0 }); __run(1); Game.banner = null; __run(0.3); };
// seated (the arrival, nobody near him)
start(PORT.ARRIVE);
{ const r = F().rafe, h = r.J.head; P.x = 0; P.z = 40; P.vx = P.vz = 0;
  frame(new V3(r.x + 0.55, 0.6, r.z + 0.95), new V3(r.x + 0.1, 0.35, r.z + 0.35), -4); await shot('seat_legs');
  frame(new V3(r.x + 1.0, 1.0, r.z + 1.8), new V3(r.x, 0.75, r.z + 0.2)); await shot('seat_whole');
  info.seat = { hip: +r.J.hip.y.toFixed(2), knR: [+r.J.knR.y.toFixed(2), +r.J.knR.z.toFixed(2)], ftR: [+r.J.ftR.y.toFixed(2), +r.J.ftR.z.toFixed(2)], seatFront: 13.6 }; }
Cam.cine = null; { const r = F().rafe; P.x = r.x + 1.8; P.z = r.z + 5.6; P.vx = P.vz = 0; P.yaw = Math.atan2(r.x - P.x, r.z - P.z); Cam.yaw = P.yaw + Math.PI; __run(1.5); info.lamp = (() => { const m = r.fig.castMat; const meshes = []; r.fig.group.traverse((o) => { if (o.isMesh) meshes.push(o.material === m); }); return { has: !!m, i: m && m.uniforms.uFlashI.value, lamp: !!(m && m.uniforms.uFlashI.lamp), usesCast: meshes.filter(Boolean).length, meshes: meshes.length }; })(); await shot('seat_play'); P.x = r.x + 3.5; P.z = r.z + 9.6; P.vx = P.vz = 0; P.yaw = Math.atan2(r.x - P.x, r.z - P.z); Cam.yaw = P.yaw + Math.PI; __run(1.5); await shot('seat_play10'); } // (the play camera, 5 m off: him under the lounge's ceiling spot)
// on the floor (the save after the fight)
start(PORT.DOWN);
{ const b = F().body, h = b.J.head; info.body = { hip: +b.J.hip.y.toFixed(2), head: +h.y.toFixed(2), ftR: +b.J.ftR.y.toFixed(2) };
  frame(new V3(h.x - 0.5, h.y + 0.42, h.z + 0.3), h.clone(), -4); await shot('floor_07'); frame(new V3(h.x + 0.5, h.y + 0.42, h.z + 0.3), h.clone(), -4); await shot('floor_07b');
  frame(new V3(b.x + 2.4, 1.5, b.z + 1.6), new V3(b.x, 0.15, b.z - 0.1)); await shot('floor_3m');
  Cam.cine = null; P.x = b.x + 0.6; P.z = b.z + 4.2; P.vx = P.vz = 0; P.yaw = Math.atan2(b.x - P.x, b.z - P.z); Cam.yaw = P.yaw + Math.PI; Cam.pitch = 0.35; __run(1.2); await shot('floor_play'); }
// the fight: his tell and his blow, from his side at fight distance
start(PORT.FIND);
{ const S = Port.scene, r = F().rafe; P.x = r.x + 0.4; P.z = r.z + 3.4; P.vx = P.vz = 0; Dialogue.asides.length = 0; F().ph = 'turned'; Port.fight(S); __run(0.5);
  const e = F().rafeE; info.fight = !!e; let tell = false, blow = false;
  for (let i = 0; i < 60 * 25 && !(tell && blow) && e && e.alive; i++) { P.vx = P.vz = 0; if (Math.hypot(P.x - e.x, P.z - e.z) > 3) { P.x = e.x + 0.3; P.z = e.z + 2.6; } __run(1 / 60);
    const cam = () => { const mx = (e.x + P.x) / 2, mz = (e.z + P.z) / 2, L = Math.hypot(e.x - P.x, e.z - P.z) || 1, px = -(e.z - P.z) / L, pz = (e.x - P.x) / L, sd = px >= 0 ? 1 : -1; frame(new V3(mx + px * 3.4 * sd, 1.7, mz + pz * 3.4 * sd), new V3(mx, 1.0, mz)); }; // (square to the line between them, at fight distance)
    if (e.state === 'attack' && e.atk) { const t = e.atk.t || 0; if (!tell && t > 0.05 && t < 0.2) { tell = true; cam(); info.at = { P: [+P.x.toFixed(1), +P.z.toFixed(1)], e: [+e.x.toFixed(1), +e.z.toFixed(1)], cam: [+Cam.pos.x.toFixed(1), +Cam.pos.y.toFixed(1), +Cam.pos.z.toFixed(1)], cine: !!Cam.cine, rc: [+R.camera.position.x.toFixed(1), +R.camera.position.z.toFixed(1)] }; await shot('tell'); Cam.cine = null; } else if (!blow && t > 0.35) { blow = true; cam(); await shot('blow'); Cam.cine = null; } } }
  info.tell = tell; info.blow = blow; }
await Promise.all(window.__shots); return { out, info, errs: __errs.slice(0, 5) };
