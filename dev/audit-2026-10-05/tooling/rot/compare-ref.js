const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Side by side: a reference clip's frames next to our figure posed from them (dev/tools/pose-to-clip.mjs → keys.json).
//   node dev/tools/run.mjs dev/scenarios/compare-ref.js --arg ref=victor_heat_smash [--arg every=1] [--arg build=player]
//   (--arg clip=A.name poses from an existing clip instead of keys.json, sampled at the same times: "what we have" vs the ref)
// The tracker's 3D joints are measured in the reference camera's own frame (x right, y up, the camera at +z looking -z), and
// the clip's yaw0 is the reference body's facing in that frame. So a camera here at +z looking -z sees our figure from the
// same side as the reference camera saw theirs: the two halves of each cell are directly comparable. Writes
// dev/shots/compare_<ref>.png: per key, the reference (cropped to the person) on the left, ours on the right, with the time.
const ref = ARGS.ref, every = ARGS.every || 1, buildKey = ARGS.build || 'player';
const keys = await (await fetch(`/dev/refs/${ref}/keys.json`)).json();
const pose = await (await fetch(`/dev/refs/${ref}/pose.json`)).json();
Game.startPlayground(9); __run(0.4);
for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
Player.visible = false; if (World.rain) World.rain.visible = false;
const O = new THREE.Vector3(0, 300, 0); // in the sky: nothing behind the figure but a dark backdrop
const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: '#1a1820' })); back.position.set(O.x, O.y + 1, O.z - 6); R.scene.add(back);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: '#0e0d12' })); floor.rotation.x = -Math.PI / 2; floor.position.set(O.x, O.y, O.z); R.scene.add(floor);
const actor = new CsActor(buildKey, { x: O.x, y: O.y, z: O.z, yaw: keys.yaw0, rim: '#ffe7c8', weapon: 'katana' });
let fromClip = null; if (ARGS.clip) fromClip = eval(ARGS.clip);
const W = 300, Hc = 360, cells = [];
const imgOf = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
const sel = keys.keys.filter((_, i) => i % every === 0);
for (const k of sel) {
  const p = basePose(); if (fromClip) Animator.evalClip(fromClip, Math.min(k.t, fromClip.dur), fromClip.keys[0].p, p); else for (const c in k.pose) p[c] = k.pose[c];
  copyPose(p, actor.anim.pose); actor.anim.proc = null; actor.anim.clip = null;
  solveRig(actor, actor.J); actor.fig.update(actor.J, actor);
  __cam([O.x, O.y + 1.05, O.z + 3.6], [O.x, O.y + 0.95, O.z], -14); __run(1 / 60); solveRig(actor, actor.J); actor.fig.update(actor.J, actor); __run(1 / 60);
  // copy our frame NOW: a WebGL canvas is cleared once the frame is shown, so anything awaited first would leave it blank
  const gl = document.getElementById('gl'), ours = document.createElement('canvas'); ours.width = gl.width; ours.height = gl.height; ours.getContext('2d').drawImage(gl, 0, 0);
  const c = document.createElement('canvas'); c.width = W * 2; c.height = Hc; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W * 2, Hc);
  // the reference frame, cropped around the followed person (the frame index matches pose.json)
  const fi = pose.frames.findIndex((f) => Math.abs(f.t - (keys.t0 + k.t)) < 0.5 / pose.fps);
  const im = fi >= 0 ? await imgOf(`/dev/refs/${ref}/frames/${String(fi).padStart(4, '0')}.jpg`) : null;
  if (im) {
    const ppl = (pose.frames[fi].people || []).filter(Boolean); let box = null;
    if (ppl.length) { const pp = ppl.reduce((a, q) => (Math.abs((q.img[23][0] + q.img[24][0]) / 2 - (keys.pickX ?? 0.5)) < Math.abs((a.img[23][0] + a.img[24][0]) / 2 - (keys.pickX ?? 0.5)) ? q : a)); const xs = pp.img.map((q) => q[0]), ys = pp.img.map((q) => q[1]); box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
    if (!box) box = [0.25, 0.1, 0.75, 0.95];
    const cx = (box[0] + box[2]) / 2 * im.width, cy = (box[1] + box[3]) / 2 * im.height, h = Math.max((box[3] - box[1]) * im.height * 1.35, 60), w = h * W / Hc;
    g.drawImage(im, cx - w / 2, cy - h / 2, w, h, 0, 0, W, Hc);
  }
  const gh = gl.height * 0.8, gw = gh * W / Hc; g.drawImage(ours, gl.width / 2 - gw / 2, gl.height * 0.08, gw, gh, W, 0, W, Hc);
  g.fillStyle = '#fff'; g.font = '14px monospace'; g.fillText(`${(keys.t0 + k.t).toFixed(2)}s ${k.tracked ? '' : '(filled)'}`, 6, 18); g.fillText(fromClip ? ARGS.clip : 'ours', W + 6, 18);
  cells.push(c);
}
__cam(null); R.scene.remove(back); R.scene.remove(floor); actor.dispose(); Player.visible = true;
const cols = Math.min(4, cells.length), rows = Math.ceil(cells.length / cols), S = document.createElement('canvas'); S.width = cols * W * 2; S.height = rows * Hc;
const sg = S.getContext('2d'); sg.fillStyle = '#000'; sg.fillRect(0, 0, S.width, S.height); cells.forEach((c, i) => sg.drawImage(c, (i % cols) * W * 2, Math.floor(i / cols) * Hc));
await fetch(`/shot?name=compare_${ref}${ARGS.clip ? '_' + ARGS.clip.replace(/\W/g, '') : ''}`, { method: 'POST', body: S.toDataURL('image/jpeg', 0.85) });
return { cells: cells.length };
