// Chapter 4's 03:00 place, the old strip as a second Playground of ruins (CS-029, HQ FB-1165; the story lane's scene, CS-030): from the play
// camera at the tunnel mouth, the glance up at LOVE TOWN from Strip.at.sign, down the promenade, from a hotel deck and the monorail's track;
// the real grapple fired at its anchors (the boards that land a body: dev/scenarios/strip-bite.js); Strip.at's spots on solid ground; walked by keys from the mouth to the exit.
//   node dev/tools/run.mjs dev/scenarios/strip.js --size 1280x720 [--arg phone=1] [--arg time=1] → dev/shots/strip[_phone]_<shot>.png
await import('/dev/drive.js');
const tag = `strip${ARGS.phone ? '_phone' : ''}`, out = [], info = {}, P = Player;
if (ARGS.phone) { Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); }
Settings.set('townNight', 1); Settings.set('townLight', +(ARGS.vis || SHARED_DEFAULTS.settings.townLight || 1.2)); Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
__cam(null); Campaign.start({ v: 1, explore: true, serial: 0, place: 'strip', stage: 0, clock: 183600 }); __run(0.5); Game.banner = null;
info.place = Campaign.place; info.nodes = TownStructure.nodes.length; info.lights = TownArt.lights.length; info.start = [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)];
const stand = ([x, y, z], yaw = 0) => { P.x = x; P.z = z; P.y = World.groundAt(x, z, y + 1); P.vx = P.vz = P.vy = 0; P.onGround = true; P.state = 'free'; P.yaw = yaw; Cam.yaw = yaw + Math.PI; __run(0.6); };
const shotAt = async (n, pos, at) => { __cam(pos, at); __run(0.3); await __shot(`${tag}_${n}`); out.push(n); __cam(null); };
// every spot the story lane uses stands on something (the y it says, a body set there stays there)
info.spots = {}; for (const [k, v] of Object.entries(Strip.at)) for (const [i, p] of (k === 'spar' ? v : [v]).entries()) { const g = World.groundAt(p[0], p[2], p[1] + 1); info.spots[k + (k === 'spar' ? i : '')] = +(g - p[1]).toFixed(2); }
stand(Strip.at.start, Math.PI); if (ARGS.time) { const gl = R.renderer.getContext(), ms = []; for (let i = 0; i < 40; i++) { gl.finish(); const t0 = performance.now(); R.render(); gl.finish(); ms.push(performance.now() - t0); } ms.sort((a, b) => a - b); info.ms = +ms[20].toFixed(2); info.draws = R.renderer.info.render.calls; }
await __shot(`${tag}_mouth`); out.push('mouth');
stand(Strip.at.sign, Math.PI); await __shot(`${tag}_play_sign`); out.push('play_sign');
await shotAt('glance', [0, 1.7, 80], [0, 15, 66]); // (Vee looking up at the sign)
stand([-3, 0, 20], Math.PI); await __shot(`${tag}_play_promenade`); out.push('play_promenade');
stand([16, 8.4, 37], Math.PI * 0.75); await __shot(`${tag}_play_deck`); out.push('play_deck');
await shotAt('mouth_back', [2, 2.4, 70], [0, 3.5, 90]); await shotAt('ruin', [8, 10, 30], [28, 9, 51]); await shotAt('wide', [40, 30, 95], [0, 6, 10]); await shotAt('south', [0, 20, -88], [0, 6, 10]);
// the grapple, fired for real (hold-aim: the camera's centre line; let go: fireHook), along a chain: promenade → track → hotel face → deck → track
// (each aim at a side face near a top above you, the hook's lip: pulled up and over, movement.js updateAim; the last onto a hotel's face, to climb.
// Down is a drop: from the track onto the decks and the low roofs, the hook only pulls up)
const chain = [[[0, 0, 62], [0, 12.2, 47.2], 12.7], [[16, 8.4, 30], [2.05, 12.4, 22], 12.7], [[0, 12.7, -50], [19.4, 16.6, -60], 16.8], [[0, 12.7, 20], [24.4, 16.6, 21], 16.8], [[-24, 8.4, 47], [-2.05, 12.4, 40], 12.7], [[0, 12.7, -20], [-19.6, 12, -12], null]];
info.chain = []; Unlocks.has && Settings.set('unlockAll', true);
for (const [from, to, top] of chain) {
  stand(from); P.grappleCharge = MV.GRAPPLE_CHARGES; const eye = [P.x, P.y + 1.7, P.z], d = norm3(to[0] - eye[0], to[1] - eye[1], to[2] - eye[2]);
  __cam([eye[0] - d[0] * 3, eye[1] - d[1] * 3 + .3, eye[2] - d[2] * 3], to); __run(1 / 60); P.updateAim(); const a = P.aim;
  const row = { from, to, top, hit: a ? [+a.x.toFixed(1), +a.y.toFixed(1), +a.z.toFixed(1)] : null, dist: a ? +a.dist.toFixed(1) : null, ok: !!(a && a.ok) };
  if (a && a.ok) { P.fireHook(); let t = 0; while (t < 3 && (P.hook || P.state === 'grapple' || !P.onGround)) { __run(1 / 60); t += 1 / 60; } row.landed = [+P.x.toFixed(1), +P.y.toFixed(2), +P.z.toFixed(1)]; row.t = +t.toFixed(2); row.state = P.state; }
  __cam(null); info.chain.push(row);
}
// walked by keys, the mouth to the exit (beside the pylons, over the frozen pools): how far it gets, and the lowest and highest it stood
{ stand([-3, 0, 85], Math.PI); Cam.yaw = 0; Input.keys.add('KeyW'); let lo = 99, hi = -99, stuck = 0, lastZ = P.z;
  for (let i = 0; i < 60 * 40 && P.z > -78; i++) { __run(1 / 60); P.yaw = Math.PI; if (P.onGround) { lo = Math.min(lo, P.y); hi = Math.max(hi, P.y); } if (i % 60 === 59) { if (lastZ - P.z < 1) stuck++; lastZ = P.z; } }
  Input.keys.delete('KeyW'); info.walk = { z: +P.z.toFixed(1), x: +P.x.toFixed(1), lo: +lo.toFixed(2), hi: +hi.toFixed(2), stuck }; }
// along the track under its boards (2.5 m over it, a head clears them): from the north end to the broken span
{ stand([0, 12.7, 46], Math.PI); Cam.yaw = 0; Input.keys.add('KeyW'); let lo = 99; for (let i = 0; i < 60 * 8 && P.z > 16; i++) { __run(1 / 60); P.yaw = Math.PI; P.x = 0; if (P.onGround) lo = Math.min(lo, P.y); }
  Input.keys.delete('KeyW'); info.trackWalk = { z: +P.z.toFixed(1), lo: +lo.toFixed(2) }; }
stand([16, 8.4, 28], -Math.PI / 2); Cam.yaw = Math.PI / 2; Cam.pitch = -0.35; __run(0.5); await __shot(`${tag}_play_board`); out.push('play_board');
await Promise.all(window.__shots || []); return { out, info, errs: __errs.slice(0, 5) };
