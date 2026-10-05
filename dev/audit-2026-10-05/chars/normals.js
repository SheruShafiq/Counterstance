// Audit (chars): the ink shaders transform normals with mat3(modelMatrix) (render.js InkShader, dress.js ShadowShader reuses it).
// That is only right for uniform scale; the ink figure's torso is a unit lathe scaled (0.22, 0.56, 0.14) for a ronin and the pelvis a
// unit sphere scaled too. Same frame, same camera: the shader as it is, then with the correct normal (normalMatrix, back to world).
const P = Player, out = {};
Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
place(-95, 7, 0); __run(0.5);
const a = Enemies.spawn('ronin', P.x - 0.9, P.z - 3, { spawn: 'none' }), b = Enemies.spawn('brute', P.x + 1.1, P.z - 3.3, { spawn: 'none' });
for (const e of [a, b]) { e.hp = e.maxHp = 1e5; e.cooldown = 99; e.guards = () => false; }
__run(0.6); P.visible = false;
const cells = [];
const cell = (label, cx, cy, cz, size) => { const gl = document.getElementById('gl'), p = R.toScreen(cx, cy, cz), k = gl.width / R.w, c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d'); g.drawImage(gl, p[0] * k - size / 2, p[1] * k - size / 2, size, size, 0, 0, 400, 400); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText(label, 8, 20); cells.push(c); };
const OLD = 'vN = normalize(mat3(modelMatrix) * normal);', NEW = 'vN = normalize((vec4(normalMatrix * normal, 0.0) * viewMatrix).xyz);';
const setFix = (on) => { for (const m of inkMats) { const v = on ? m.vertexShader.replace(OLD, NEW) : m.vertexShader.replace(NEW, OLD); if (v !== m.vertexShader) { m.vertexShader = v; m.needsUpdate = true; } } };
out.inkMatsUsingOld = inkMats.filter((m) => m.vertexShader.includes(OLD)).length; out.inkMats = inkMats.length;
const mid = new THREE.Vector3((a.x + b.x) / 2, a.y + 1.0, (a.z + b.z) / 2);
const views = [['front', 0], ['¾', 0.75], ['side', Math.PI / 2]];
for (const [name, ang] of views) {
  const cam = R.camera, yaw = Math.atan2(P.x - mid.x, P.z - mid.z) + ang; cam.position.set(mid.x + Math.sin(yaw) * 4.2, mid.y + 0.4, mid.z + Math.cos(yaw) * 4.2); cam.lookAt(mid); cam.updateMatrixWorld();
  for (const fix of [0, 1]) { setFix(fix); Game.draw(0); cell(`${name} ${fix ? 'normals fixed' : 'as shipped'}`, mid.x, mid.y, mid.z, 620); }
}
setFix(0); P.visible = true;
// numbers: a 45° normal on the ronin's torso, as shipped vs correct (local (0.707, 0, 0.707) through scale (0.22, 0.56, 0.14))
const s = a.fig.torso.scale, n = new THREE.Vector3(0.707, 0, 0.707);
const shipped = n.clone().multiply(s).normalize(), right = n.clone().divide(s).normalize();
out.ronTorsoScale = s.toArray().map((v) => +v.toFixed(3)); out.shipped45 = shipped.toArray().map((v) => +v.toFixed(2)); out.correct45 = right.toArray().map((v) => +v.toFixed(2)); out.angleErrDeg = +(Math.acos(shipped.dot(right)) * 180 / Math.PI).toFixed(1);
const rows = 3, cols = 2, sh = document.createElement('canvas'); sh.width = cols * 400; sh.height = rows * 400; const g = sh.getContext('2d'); cells.forEach((c, i) => g.drawImage(c, (i % cols) * 400, Math.floor(i / cols) * 400));
await fetch('/shot?name=chars_normals_ab', { method: 'POST', body: sh.toDataURL('image/png') });
out.errs = __errs.slice(0, 3);
return out;
