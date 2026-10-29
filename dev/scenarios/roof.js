// Chapter 3's roof (CS-029, HQ 2026-10-29; the story lane's scene, CS-030): the place in the night look, and the drones against it at play
// distance. Frames: the play camera on the home roof facing Noor's (her pair and a swarm up, mid-tell), from her side back across the gap,
// from the street, the torn corner over the warm room, Roof.giveWay() and its edge. --arg phone=1, --arg time=1 (the frame's cost, drones up)
//   node dev/tools/run.mjs dev/scenarios/roof.js --size 1280x720 → dev/shots/roof[_phone]_<shot>.png
// (the story lane's scene on this place is dev/scenarios/roof-scene.js)
await import('/dev/drive.js');
const tag = `roof${ARGS.phone ? '_phone' : ''}`, out = [], info = {}, P = Player;
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', 1); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
__cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: 'roof', stage: 0, clock: 172800 + 17 * 60 }); __run(0.5); Game.banner = null;
info.place = Campaign.place; info.nodes = TownStructure.nodes.length; info.lights = TownArt.lights.length; info.start = [P.x, +P.y.toFixed(2), P.z];
const stand = ([x, y, z], yaw = 0) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, y + 1); P.vx = P.vz = P.vy = 0; P.onGround = true; P.yaw = yaw; Cam.yaw = yaw + Math.PI; __run(0.6); };
const shotAt = async (n, pos, at) => { __cam(pos, at); __run(0.3); await __shot(`${tag}_${n}`); out.push(n); __cam(null); };
const clear = () => { for (const e of Enemies.list) { e.alive = false; e.dispose && e.dispose(); } Enemies.list.length = 0; __run(0.3); };
// the heroes' spawns stand on the roof (the story drops them there)
stand(Roof.at.clyde, Math.PI); info.clyde = [+P.y.toFixed(2), P.onGround]; stand(Roof.at.vee, Math.PI); info.vee = [+P.y.toFixed(2), P.onGround];
await __shot(`${tag}_play_empty`); out.push('play_empty');
// Noor's pair and a swarm over her roof, the frame mid-tell (a drone's rotors white-hot)
stand(Roof.at.clyde, Math.PI); const noor = Enemies.spawn('ronin', Roof.at.noor[0], Roof.at.noor[2], { spawn: 'none', bossId: 'noor' }); noor.cooldown = 3; PG.invulnerable = true; P.hp = P.maxHp;
Drones.swarm(6, Roof.at.swarm[0], Roof.at.swarm[2]); __run(2);
{ let g = 0; while (g++ < 900 && !Drones.list().some((e) => e.state === 'attack' && e.glow > 0.7)) { P.hp = P.maxHp; __run(1 / 60); } info.tell = g; await __shot(`${tag}_play_tell`); out.push('play_tell'); }
__run(1.5); P.hp = P.maxHp; await __shot(`${tag}_play_fight`); out.push('play_fight');
info.drones = Drones.list().map((e) => [+e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1), e.state]);
if (ARGS.time) { const gl = R.renderer.getContext(), ms = []; for (let i = 0; i < 40; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); } ms.sort((a, b) => a - b); info.ms = +ms[20].toFixed(2); info.draws = R.renderer.info.render.calls; }
clear();
// do they stay up? Noor on her pad and the taken at Roof.at.takenRoof, ten seconds of their own AI with the hero on the home roof (the story
// lane, 2026-10-29: before the parapets Noor walked off the gap's edge in 6 s and the taken fought from the street; Noor jumps her parapet
// still, so the story lane holds her to Roof.depot)
{ stand(Roof.at.clyde, Math.PI); PG.invulnerable = true; const kind = Object.keys(ETYPES).find((k) => k !== 'drone') || 'ronin';
  const n2 = Enemies.spawn('ronin', Roof.at.noor[0], Roof.at.noor[2], { spawn: 'none', bossId: 'noor' }); n2.y = Roof.at.noor[1];
  const tk = Roof.at.takenRoof.map(([x, y, z]) => { const e = Enemies.spawn(kind, x, z, { spawn: 'none' }); e.y = y; return e; });
  let lowest = 99; for (let i = 0; i < 600; i++) { P.hp = P.maxHp; __run(1 / 60); for (const e of [n2, ...tk]) if (e.alive) lowest = Math.min(lowest, e.y); }
  info.stay = { kind, noorY: +n2.y.toFixed(2), takenUp: tk.filter((e) => e.alive && e.y > 7).length, takenAlive: tk.filter((e) => e.alive).length, lowest: +lowest.toFixed(2) };
  clear(); }
// the weak panel holds the fight's blows (the story lane: a brute's knockback broke it before the scene's giveWay): a heavy hit on it
TownStructure.hit(4, 8, -1, .5, 40); info.panelAfterHits = Roof.panel.alive; info.tilesGone = TownStructure.nodes.filter((n) => !n.alive && !n.latent && Math.abs(n.y - 7.85) < .1 && Math.abs(n.x) < 9 && n.z > -2 && n.z < 14).length;
await shotAt('across', [0, 11.5, -19], [0, 8, 6]); // (from Noor's pad back across the gap to their roof)
await shotAt('corner', [-4, 13.5, 9], [-7, 0, 1.5]); // (the torn corner over the warm room)
await shotAt('street', [0, 1.8, 40], [0, 9, -10]); // (from the street below)
await shotAt('wide', [30, 26, 30], [0, 6, -8]); // (the whole of it, the Heart dark beyond)
stand([7, 8, 11]); TownArt.lightFrame(); info.edge = Roof.giveWay(); __run(0.8); info.panelGone = !Roof.panel.alive; info.rim = Roof.rim.filter((n) => n.alive).length;
await shotAt('giveway', [4, 12.5, 3.2], [4, 3, -1.2]);
{ const t = TownStructure.nodes.find((n) => n.alive && Math.abs(n.x - 4) < .1 && Math.abs(n.z - 1) < .1 && Math.abs(n.y - 7.85) < .1), a = t && t.mesh.geometry.getAttribute('townHide'); info.edgeBits = a ? a.getX(t.slot) : null; } // (the tile behind the hole: its -z side (bit 4) no longer a seam)
await shotAt('hang', [4, 7.2, 3.6], [4, 7.9, 0]); // (where the hang is seen from: the edge's line over the warm hole)
Roof.seal(); __run(0.2); info.sealed = Roof.rim.filter((n) => n.alive).length;
// knocked toward the hole from behind it, the rim holds them; and the torn corner's stair brings a body back up from the room
stand([4, 8, 1.4]); P.vz = -9; __run(0.8); info.afterKnock = [+P.y.toFixed(2), +P.z.toFixed(2)];
stand([-7, 0, 12]); info.inRoom = +P.y.toFixed(2); { const y0 = P.y; Input.keys.add('KeyW'); Cam.yaw = 0; for (let i = 0; i < 300 && P.y < 7.5; i++) __run(1 / 60); Input.keys.delete('KeyW'); info.stairUp = +P.y.toFixed(2); }
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
