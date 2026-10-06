// A hero's body against a reference drawing (CS-208, 2026-10-06; the user: "itterating endlessly until you can recreate that alien X
// look one for one, ... it's the body shape and design"). The reference's silhouette is traced from its pixels (dark on a light card),
// ours is rendered the model sheet's way (a neutral card, a long lens, flat black, no weapons) in a neutral stance, arms hanging a
// little off the body as the reference's do. Both are measured the same way, every 2% of the height from the soles to the crown:
// the torso's width (the run of dark pixels through the body's centre), the whole width (arms included), and how many runs the row
// has (two legs, arms apart from the body). Heights are normalised to the crown (the reference's horns are cut off at `crown`);
// widths to that height. Out: the numbers side by side, a score (the mean torso-width error, % of height, lower is better) and one
// picture: the reference | ours | both over each other (the reference red, ours cyan, where they agree white).
//   node dev/tools/run.mjs dev/scenarios/body-match.js --arg hero=clyde                      → dev/shots/match_clyde.png
//   --arg ref=dev/refs/alienx/2.png --arg crown=0.86   (crown: where the skull's top is in the reference, 0-1 from its feet)
//   (ours is measured with the hair hidden, to the skull, as the reference is to its skull, not its horns)
//   --arg look=B (the outfit option; default B)   --arg turn=0 (our hero's turn, degrees: the reference stands a little turned)
const HERO = ARGS.hero || 'clyde', REF = ARGS.ref || (HERO === 'clyde' ? 'dev/refs/alienx/2.png' : 'dev/refs/alienx/5.png');
const CROWN = ARGS.crown || (HERO === 'clyde' ? 0.95 : 0.9), STEP = 0.02, OUTH = 640;
const out = { hero: HERO, ref: REF };
// ── measuring a mask: rows of [left, right] runs, from the soles up ──
function runsOf(mask, w, h, y) { const r = []; let s = -1; for (let x = 0; x < w; x++) { const on = mask[y * w + x]; if (on && s < 0) s = x; if (!on && s >= 0) { r.push([s, x - 1]); s = -1; } } if (s >= 0) r.push([s, w - 1]); return r.filter(([a, b]) => b - a >= 1); }
function measure(mask, w, h, crownFrac) {
  let top = h, bot = -1, cx = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { top = Math.min(top, y); bot = Math.max(bot, y); }
  const full = bot - top, crownY = bot - full * crownFrac, H = bot - crownY; // the body's height: the soles to the crown
  for (let y = Math.round(crownY + H * 0.3); y < bot - H * 0.55; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { cx += x; n++; } cx = n ? cx / n : w / 2; // the trunk's centre
  const rows = [];
  for (let f = 0.02; f <= 1.0001; f += STEP) {
    const y = Math.round(bot - f * H), r = y >= 0 && y < h ? runsOf(mask, w, h, y) : [];
    const mid = r.find(([a, b]) => a <= cx && b >= cx) || r.reduce((best, q) => !best || Math.abs((q[0] + q[1]) / 2 - cx) < Math.abs((best[0] + best[1]) / 2 - cx) ? q : best, null);
    rows.push({ f: +f.toFixed(2), torso: mid ? (mid[1] - mid[0] + 1) / H : 0, whole: r.length ? (r[r.length - 1][1] - r[0][0] + 1) / H : 0, runs: r.length });
  }
  return { rows, H, bot, crownY, cx };
}
const toMask = (data, w, h, dark) => { const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const R = data[i * 4], G = data[i * 4 + 1], B = data[i * 4 + 2], A = data[i * 4 + 3]; m[i] = dark(R, G, B, A) ? 1 : 0; } return m; };
// ── the reference ──
const img = new Image(); img.src = '/' + REF; await img.decode();
const rc = document.createElement('canvas'); rc.width = img.naturalWidth; rc.height = img.naturalHeight; const rg = rc.getContext('2d'); rg.fillStyle = '#fff'; rg.fillRect(0, 0, rc.width, rc.height); rg.drawImage(img, 0, 0);
const rmask = toMask(rg.getImageData(0, 0, rc.width, rc.height).data, rc.width, rc.height, (R, G, B) => 0.3 * R + 0.59 * G + 0.11 * B < 232); // the figure (its black and its grey edge) on the white card
const ref = measure(rmask, rc.width, rc.height, CROWN);
if (ARGS.scanTop) { let top = rc.height, bot = -1; for (let y = 0; y < rc.height; y++) for (let x = 0; x < rc.width; x++) if (rmask[y * rc.width + x]) { top = Math.min(top, y); bot = Math.max(bot, y); } const rows = []; for (let y = top; y < top + (bot - top) * 0.2; y += 6) { const r = runsOf(rmask, rc.width, rc.height, y); rows.push(`${((bot - y) / (bot - top)).toFixed(3)} runs ${r.length} widths ${r.map(([a, b]) => b - a + 1).join(',')}`); } return { top, bot, rows }; } // --arg scanTop=1: where the horns end and the skull begins
// ── ours: the model sheet's card, a neutral stance ──
const P = Player; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
// (--arg skin=A|B: the suit's tubes or its one skin)
const look = ARGS.look || 'B'; Variant.set('veeLook', look); Variant.set('clydeLook', look); if (ARGS.skin && Variant.defs.suitSkin) Variant.set('suitSkin', String(ARGS.skin));
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(0.6);
// arms hanging a little off the body, the hands by the thighs, the feet a little apart (the reference's stance); held through the solve
const NEUTRAL = PD({ hy: 0, lean: 2, yaw: 0, cYaw: 0, hdP: 0, hdY: 0, rR: ARGS.reach || P.build.sw + 0.06, aR: 86, yR: -(P.build.ua + P.build.fa) * 1.02 - 0.05, bY: 0, bP: -80, rL: ARGS.reach || P.build.sw + 0.06, aL: -86, yL: -(P.build.ua + P.build.fa) * 1.02 - 0.05, grip: 0, fRx: 0.12, fRz: 0, fLx: -0.12, fLz: 0, sq: 1 });
const solve0 = solveRig; solveRig = (ent, J) => { if (ent === P) { copyPose(NEUTRAL, ent.anim.pose); ent.anim.pose.flip = 0; } return solve0(ent, J); };
__run(0.5);
const FOV = 9, DIST = 14, cam = R.camera, W = R.world, FXG = R.fxGroup, bg0 = R.bg.clone(), fd0 = World.fogDensity, fov0 = cam.fov;
R.world = new THREE.Group(); R.fxGroup = new THREE.Group(); W.visible = false; FXG.visible = false; R.bg.set('#5a5a5a'); World.fogDensity = 0; P.fig.shadow.visible = false; cam.fov = FOV; cam.updateProjectionMatrix();
const yaw = P.yaw + (ARGS.turn || 0) * Math.PI / 180; cam.position.set(P.x + Math.sin(yaw) * DIST, P.y + 0.95, P.z + Math.cos(yaw) * DIST); cam.lookAt(P.x, P.y + 0.95, P.z); cam.updateMatrixWorld();
const flat = new THREE.MeshBasicMaterial({ color: '#000' }); R.scene.overrideMaterial = flat;
// (the hair hidden: the reference is measured to its skull, not its horns, so ours is measured to the skull, not the hair. The round-1
// judges caught it, 2026-10-06: scaled to the hair's top, the hair stood in for a missing neck)
const orig = P.render; P.render = function () { orig.call(this); const f = this.fig; for (const m of [f.hairM, f.clumpM, f.tieM]) if (m) m.visible = false; for (const r of f.ropes || []) if (r.hair) r.ra.mesh.visible = false; for (const ch of R.actors.children) if (ch !== this.fig.group) ch.visible = false; for (const k of ['gun', 'sword', 'scab', 'blade']) if (this.fig[k]) this.fig[k].visible = false; for (const k in this.fig.guns || {}) this.fig.guns[k].visible = false; if (this.fig.katana) this.fig.katana.visible = false; };
Game.draw(0); P.render = orig;
const gl = document.getElementById('gl'), oc = document.createElement('canvas'); oc.width = gl.width; oc.height = gl.height; oc.getContext('2d').drawImage(gl, 0, 0);
R.scene.overrideMaterial = null; R.world = W; R.fxGroup = FXG; R.bg.copy(bg0); World.fogDensity = fd0; cam.fov = fov0; cam.updateProjectionMatrix(); P.fig.shadow.visible = true; solveRig = solve0;
if (ARGS.raw) await fetch('/shot?name=match_raw.png', { method: 'POST', body: oc.toDataURL('image/png') });
const omask = toMask(oc.getContext('2d').getImageData(0, 0, oc.width, oc.height).data, oc.width, oc.height, (R, G, B) => R + G + B < 60); // (the model sheet's card and threshold: a white card drowned in the glow)
out.debug = { refSize: [rc.width, rc.height], refDark: rmask.reduce((a, b) => a + b, 0), oursSize: [oc.width, oc.height], oursDark: omask.reduce((a, b) => a + b, 0), corner: Array.from(oc.getContext('2d').getImageData(oc.width >> 1, oc.height >> 1, 1, 1).data) };
const ours = measure(omask, oc.width, oc.height, 1); // (ours has no horns: the crown is the top)
// ── the comparison: torso width over the body (the head and feet ends weigh the same as the rest) ──
let err = 0, cnt = 0; const table = [];
ref.rows.forEach((r, i) => { const o = ours.rows[i]; if (!o) return; const d = o.torso - r.torso; err += Math.abs(d); cnt++; if (i % 2 === 0) table.push(`${(r.f * 100).toFixed(0).padStart(3)}%  ref ${(r.torso * 100).toFixed(1).padStart(5)} ours ${(o.torso * 100).toFixed(1).padStart(5)}  (${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)})   whole ${(r.whole * 100).toFixed(0)}/${(o.whole * 100).toFixed(0)}  runs ${r.runs}/${o.runs}`); });
out.score = +(100 * err / cnt).toFixed(2); out.table = table.reverse();
const key = (rows, a, b, pick = Math.max) => +(100 * pick(...rows.filter((r) => r.f >= a && r.f <= b).map((r) => r.torso))).toFixed(1);
out.proportions = { // % of height: [reference, ours]
  shoulders: [key(ref.rows, 0.76, 0.84), key(ours.rows, 0.76, 0.84)], chest: [key(ref.rows, 0.66, 0.76), key(ours.rows, 0.66, 0.76)],
  waist: [key(ref.rows, 0.52, 0.62, Math.min), key(ours.rows, 0.52, 0.62, Math.min)], hips: [key(ref.rows, 0.44, 0.52), key(ours.rows, 0.44, 0.52)],
  neck: [key(ref.rows, 0.84, 0.9, Math.min), key(ours.rows, 0.84, 0.9, Math.min)], head: [key(ref.rows, 0.9, 0.98), key(ours.rows, 0.9, 0.98)],
  crotch: [+(100 * (ref.rows.filter((r) => r.f < 0.6 && r.runs >= 2).map((r) => r.f).pop() || 0)).toFixed(0), +(100 * (ours.rows.filter((r) => r.f < 0.6 && r.runs >= 2).map((r) => r.f).pop() || 0)).toFixed(0)],
};
// ── the picture: both at OUTH tall, the trunks' centres aligned ──
const pane = (mask, w, h, m, col) => { const c = document.createElement('canvas'), sc = OUTH / m.H, cw = Math.round(OUTH * 0.62); c.width = cw; c.height = OUTH + 20; const g = c.getContext('2d'), id = g.createImageData(cw, OUTH + 20);
  for (let y = 0; y < OUTH + 20; y++) for (let x = 0; x < cw; x++) { const sx = Math.round(m.cx + (x - cw / 2) / sc), sy = Math.round(m.crownY + (y - 10) / sc); if (sx < 0 || sy < 0 || sx >= w || sy >= h || !mask[sy * w + sx]) continue; const k = (y * cw + x) * 4; id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255; }
  g.putImageData(id, 0, 0); return c; };
const a = pane(rmask, rc.width, rc.height, ref, [230, 40, 40]), b = pane(omask, oc.width, oc.height, ours, [0, 200, 230]);
const S = document.createElement('canvas'); S.width = a.width * 3; S.height = a.height; const g = S.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S.width, S.height);
g.drawImage(a, 0, 0); g.drawImage(b, a.width, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(a, a.width * 2, 0); g.drawImage(b, a.width * 2, 0); g.globalCompositeOperation = 'source-over';
g.strokeStyle = '#999'; for (let f = 0; f <= 1.0001; f += 0.1) { const y = 10 + OUTH * (1 - f); g.beginPath(); g.moveTo(0, y); g.lineTo(S.width, y); g.stroke(); g.fillStyle = '#666'; g.font = '11px monospace'; g.fillText(`${Math.round(f * 100)}%`, 2, y - 2); }
g.fillStyle = '#000'; g.font = '13px monospace'; g.fillText('reference', 30, 14); g.fillText(`ours (${HERO}, ${look})`, a.width + 30, 14); g.fillText(`both · score ${out.score}`, a.width * 2 + 30, 14);
await fetch(`/shot?name=match_${HERO}.png`, { method: 'POST', body: S.toDataURL('image/png') });
out.image = `dev/shots/match_${HERO}.png`; out.errs = __errs.slice(0, 3);
return out;
