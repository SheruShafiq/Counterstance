// The parry-only's diamond under the club's rig (the thinking room, 2026-11-05: the rig's pink beams are ΔE 16 from the magenta for
// tritanopes, the dancers' lavender rims ΔE 8 for deuteranopes; the club's fight is the story's first). A ronin's parry-only blow at its
// glint's peak on the dance floor, the heat full, at three moments of the rig's sweep; each crop as seen, then as a deuteranope and a
// tritanope would (Machado 2009, severity 1), and how many of the diamond's pixels stand out from what is round it.
//   node dev/tools/run.mjs dev/scenarios/a11y-club.js --size 1920x1080 → dev/shots/a11y_club_tells.png
await import('/dev/drive.js');
const P = Player; Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
Campaign.start({ v: 1, place: 'club', stage: 0, clock: 87360, explore: false, serial: 0 }); __run(1.0);
P.x = 0; P.z = 8; P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; Game.state = 'play'; __run(0.6); Game.banner = null;
if (typeof ClubDance !== 'undefined') ClubDance.heat = 1;
const M = { deut: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], trit: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039] };
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, gam = (v) => { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
const sim = (c, m) => { const g = c.getContext('2d'), D = g.getImageData(0, 0, c.width, c.height); const d = D.data; for (let i = 0; i < d.length; i += 4) { const r = lin(d[i]), gg = lin(d[i + 1]), b = lin(d[i + 2]); d[i] = gam(m[0] * r + m[1] * gg + m[2] * b); d[i + 1] = gam(m[3] * r + m[4] * gg + m[5] * b); d[i + 2] = gam(m[6] * r + m[7] * gg + m[8] * b); } const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; o.getContext('2d').putImageData(D, 0, 0); return o; };
// the diamond's pixels (inside 0.42 of its size from the glint) against the ring round it: the 95th luminance inside, the median of the ring
const lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
const stat = (c) => { const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w = c.width, cx = w / 2, inner = [], ring = []; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const r = Math.hypot(x - cx, y - cx), i = (y * w + x) * 4; if (r < w * 0.12) inner.push(lum(D, i)); else if (r < w * 0.3) ring.push(lum(D, i)); } inner.sort((a, b) => a - b); ring.sort((a, b) => a - b); const a = inner[Math.floor(inner.length * 0.95)], b = ring[ring.length >> 1], b9 = ring[Math.floor(ring.length * 0.9)]; return { ratio: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2), worst: +((Math.max(a, b9) + 0.05) / (Math.min(a, b9) + 0.05)).toFixed(2) }; };
const comp = () => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = hud.width; c.height = hud.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0); return c; };
const e = Enemies.spawn('ronin', P.x + 1.2, P.z - 3.2, { spawn: 'none' }); e.cooldown = 99; e.guards = () => false; __run(0.5);
const _sp = new THREE.Vector3(), tiles = [], out = [];
for (const wait of [0, 1.3, 2.7]) {
  __run(wait); e.x = P.x + 1.2; e.z = P.z - 3.2; e.yaw = Math.atan2(P.x - e.x, P.z - e.z); e.state = 'idle'; e.atk = null; __run(0.2);
  e.startMelee(MELEE.slash || Object.values(MELEE)[0]); e.atk.pierce = true; let best = null;
  for (let i = 0; i < 90 && e.atk; i++) { __run(1 / 60); if (e.glintT > 0 && (!best || e.glintT > best)) best = e.glintT; if (best && e.glintT < best * 0.75) break; }
  const p = e.glintPoint(); R.toScreen(p[0], p[1], p[2], _sp); const x = _sp[0] * DPR, y = _sp[1] * DPR, r = 60 * DPR, c = comp();
  const cr = document.createElement('canvas'); cr.width = cr.height = 240; cr.getContext('2d').drawImage(c, x - r * 2, y - r * 2, r * 4, r * 4, 0, 0, 240, 240);
  const row = { wait, seen: stat(cr) }; const dv = sim(cr, M.deut), tv = sim(cr, M.trit); row.deut = stat(dv); row.trit = stat(tv); out.push(row);
  tiles.push([cr, `seen +${wait}s`], [dv, 'deuteranope'], [tv, 'tritanope']); e.atk = null; e.state = 'idle'; e.cooldown = 99; __run(0.3);
}
const sh = document.createElement('canvas'); sh.width = 240 * 3; sh.height = 260 * 3; const g = sh.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sh.width, sh.height);
tiles.forEach(([cv, lab], i) => { const x = (i % 3) * 240, y = Math.floor(i / 3) * 260; g.drawImage(cv, x, y); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(lab, x + 6, y + 254); });
await fetch('/shot?name=a11y_club_tells.png', { method: 'POST', body: sh.toDataURL('image/png') });
return { rows: out, heat: typeof ClubDance !== 'undefined' ? ClubDance.heat : null, lights: Settings.get('clubLights'), errs: __errs.slice(0, 5) };
