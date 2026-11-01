// The townsfolk's MotionBricks clips on the dressed bodies, in the game's look (HQ, 2026-11-01: "The gate is bodies, not sticks"): at a
// Chapel Square shopfront under its stall lamp, each clip at three frames from front, 3/4, side and back, at 2 m and at 0.7 m, each beside
// what the hand-made walker (kidPose) does at the same moment (a line's end: it brakes through zero and turns; a shopfront: it stands).
// Then one play-distance shot of the square with its people running, as a clip plays.
//   node dev/tools/run.mjs dev/scenarios/mb-bodies.js --size 720x720   → dev/shots/mb_<clip>_<2m|07m>.png, mb_square.png
await import('/dev/drive.js');
const P = Player, out = {}, VIEWS = [['front', 0], ['3/4', Math.PI / 4], ['side', Math.PI / 2], ['back', Math.PI]], CW = 200, CH = 240;
Settings.set('perfHud', false); Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('hero', 'vee'); P.setHero('vee', true);
const d = TOMBAUGH.find((t) => t.id === 'chapel'); Campaign.start({ v: 1, explore: true, serial: 0, place: 'chapel', stage: 0, clock: d.clock || 86400 }); Game.mode = 'campaign'; __run(1);
// the stage: the first shopfront person's spot, a step out toward the street, everyone else out of the picture
const host = TownFolk.list.find((w) => !w.spot.walk), X = host.x + Math.sin(host.spot.yaw) * 1.2, Z = host.z + Math.cos(host.spot.yaw) * 1.2, kind = ARGS.kind || 'gunner';
P.x = X + 30; P.z = Z; P.y = World.groundAt(P.x, P.z, 2);
const mb = Day2.townBody(kind, X, Z, 0, 7), hm = Day2.townBody(kind, X, Z, 0, 7); mb.world = hm.world = false;
const others = () => { for (const w of TownFolk.list) w.fig.group.visible = false; if (P.fig && P.fig.group) P.fig.group.visible = false; };
const CLIPS = { turn: { frames: [0.6, 1.2, 2.0], line: true }, pause: { frames: [1.0, 3.0, 4.8], line: true }, look: { frames: [1.2, 3.3, 5.0] }, shift: { frames: [1.5, 3.8, 6.0] } };
// the hand-made at time t: a line's end walked as town.js walks it (1.1 m/s, reversed at t = 0, its acceleration 4), or standing
function handAt(t, line) {
  Object.assign(hm, { x: 0, z: 0, yaw: 0, vx: 0, vz: line ? 1.1 : 0, runPhase: 0, time: 0 });
  for (let s = 0; s < (t + (line ? 3 : 0)) * 120; s++) { const tt = s / 120 - (line ? 3 : 0); Walker.prototype.step.call(hm, 1 / 120, 0, line ? (tt < 0 ? 1.1 : -1.1) : 0, 4); }
  const yaw = hm.yaw; hm.x = X; hm.z = Z; hm.y = World.groundAt(X, Z, 2); return yaw;
}
function mbAt(name, t) {
  const c = MBClips.clip(name); mb.mb = { c, name, t, x0: X, z0: Z, yaw0: 0, k: (mb.build.th + mb.build.sh) / MB_CLIPS.leg, proc: kidPose };
  mb.x = X; mb.z = Z; mb.y = World.groundAt(X, Z, 2); mb.yaw = MBClips.at(c, t, 2); mb.anim.setProc(MBClips.pose, 0.001); return mb.yaw;
}
function shoot(body, yaw, dist) {
  for (let i = 0; i < 24; i++) body.update(1 / 60); // (the cloth settles on the held frame)
  mb.fig.group.visible = body === mb; hm.fig.group.visible = body === hm; others();
  const cam = R.camera, cells = [], gl = document.getElementById('gl'), h = dist > 1 ? 1.0 : 1.55; // (0.7 m: the head and shoulders, where a look and the arms read)
  for (const [, a] of VIEWS) {
    cam.position.set(body.x + Math.sin(yaw + a) * dist, body.y + h, body.z + Math.cos(yaw + a) * dist); cam.lookAt(body.x, body.y + (dist > 1 ? 0.95 : 1.5), body.z); cam.updateMatrixWorld();
    Game.draw(0); const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), s = Math.min(gl.width, gl.height);
    g.drawImage(gl, (gl.width - s * CW / CH) / 2, (gl.height - s) / 2, s * CW / CH, s, 0, 0, CW, CH); cells.push(c);
  }
  return cells;
}
for (const [name, C] of Object.entries(CLIPS)) {
  for (const dist of [2, 0.7]) {
    const rows = [];
    for (const t of C.frames) { rows.push([`MotionBricks ${t.toFixed(1)} s`, shoot(mb, mbAt(name, t), dist)]); rows.push([`hand-made ${t.toFixed(1)} s`, shoot(hm, handAt(t, C.line), dist)]); }
    const s = document.createElement('canvas'), LW = 150; s.width = LW + 4 * CW; s.height = rows.length * CH + 22; const g = s.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height);
    g.fillStyle = '#ddd'; g.font = '13px monospace'; g.fillText(`${name} · ${kind} · ${dist} m · front, 3/4, side, back`, 6, 15);
    rows.forEach(([label, cells], i) => { cells.forEach((c, j) => g.drawImage(c, LW + j * CW, 22 + i * CH)); g.fillStyle = label.startsWith('Motion') ? '#ffbe78' : '#9fd0ff'; g.fillText(label, 6, 22 + i * CH + 20); });
    await fetch(`/shot?name=mb_${name}_${dist > 1 ? '2m' : '07m'}`, { method: 'POST', body: s.toDataURL('image/png') }); out[`${name}_${dist}`] = `${s.width}x${s.height}`;
  }
}
// the square at play distance: its people back, the stage's two gone, the play camera ~9 m from a walker as its clip plays
mb.fig.group.visible = hm.fig.group.visible = false; for (const w of TownFolk.list) w.fig.group.visible = true; if (P.fig && P.fig.group) P.fig.group.visible = true;
let caught = null; const p0 = MBClips.play; MBClips.play = function (w, n) { if (!caught && w.spot.walk) caught = { w, n }; return p0.apply(this, arguments); };
const lineWalker = TownFolk.list.find((w) => w.spot.walk); if (lineWalker) { const s = lineWalker.spot, ax = s.axis === 'x'; if (ax) lineWalker.x = s.walk[0] - Math.sign(s.walk[0] - s.x) * 1.6; else lineWalker.z = s.walk[1] - Math.sign(s.walk[1] - s.z) * 1.6; lineWalker.vx = ax ? Math.sign(s.walk[0] - s.x) * 1.1 : 0; lineWalker.vz = ax ? 0 : Math.sign(s.walk[1] - s.z) * 1.1; }
__run(4, () => !!caught); out.caught = caught && caught.n;
if (caught) { const w = caught.w, s = w.spot, ax = s.axis === 'x', sg = ax ? Math.sign(s.walk[0] - s.x) : Math.sign(s.walk[1] - s.z); __run(1.4); // (the camera on the walker's own line, 9 m back toward where it came from, at the play camera's height: the street is open there)
  __cam([w.x - (ax ? sg * 9 : 0) + (ax ? 0 : 1.5), 2.4, w.z - (ax ? 0 : sg * 9) + (ax ? 1.5 : 0)], [w.x, 1.0, w.z]); __run(0.05); await __shot('mb_square'); __run(1.0); await __shot('mb_square_b'); __cam(null); }
MBClips.play = p0; await Promise.all(window.__shots || []);
return { out, errs: __errs.slice(0, 5) };
