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
//   Alien X's official art, its white trim counted as body: --arg ref=dev/refs/alienx/official-x-standing.png --arg crown=0.952 --arg turn=18 --arg fill=1
//   Vee against image 20 (dark on pink): --arg hero=vee --arg ref=dev/refs/alienx/20.webp --arg dark=70 --arg box=40,130,700,1000 --arg close=3 --arg pose=out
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
// (--arg dark=N: a dark figure on a coloured ground, image 20's pink: the figure is where every channel is under N (its dark
// magenta sky has red in it); --arg box=x0,y0,x1,y1 keeps
// only that part of the picture; --arg close=K bridges the drawing's thin inner lines, K pixels; then only the piece joined to the
// trunk is kept, so dark ground elsewhere doesn't count)
// (--arg outline=N instead: the figure is everything the flood from the trunk reaches without crossing the drawing's white outline,
// a pixel whose every channel is over N: image 20's lower legs are tinted the same dark magenta as the sky beside them)
const DARK = ARGS.dark ? +ARGS.dark : 0, LINE = ARGS.outline ? +ARGS.outline : 0, BOX = ARGS.box ? String(ARGS.box).split(',').map(Number) : null;
let rmask = toMask(rg.getImageData(0, 0, rc.width, rc.height).data, rc.width, rc.height, LINE ? (R, G, B) => Math.min(R, G, B) <= LINE : DARK ? (R, G, B) => Math.max(R, G, B) < DARK : (R, G, B) => 0.3 * R + 0.59 * G + 0.11 * B < 232); // the figure (its black and its grey edge) on the white card
if (BOX) for (let y = 0; y < rc.height; y++) for (let x = 0; x < rc.width; x++) if (x < BOX[0] || y < BOX[1] || x > BOX[2] || y > BOX[3]) rmask[y * rc.width + x] = 0;
// (--arg fill=1: a drawing on a white card whose lit side is white trim inside its black outline (Alien X's official art, 2026-10-06): the
// figure is everything the card's white can't reach from the picture's edges, so the trim counts as body, as it is)
if (ARGS.fill) { const w = rc.width, h = rc.height, d = rg.getImageData(0, 0, w, h).data, bg = new Uint8Array(w * h), st = [], light = (i) => 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2] > (+ARGS.fill > 1 ? +ARGS.fill : 200);
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) if (light(y * w + x)) { bg[y * w + x] = 1; st.push(y * w + x); }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) if (light(y * w + x) && !bg[y * w + x]) { bg[y * w + x] = 1; st.push(y * w + x); }
  while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!bg[j] && light(j)) { bg[j] = 1; st.push(j); } } }
  for (let i = 0; i < w * h; i++) rmask[i] = bg[i] ? 0 : 1;
  if (BOX) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < BOX[0] || y < BOX[1] || x > BOX[2] || y > BOX[3]) rmask[y * w + x] = 0; }
const morph = (m, w, h, k, grow) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = grow ? 0 : 1; for (let dy = -k; dy <= k && v !== (grow ? 1 : 0); dy++) for (let dx = -k; dx <= k; dx++) { if (dx * dx + dy * dy > k * k) continue; const yy = y + dy, xx = x + dx, q = yy >= 0 && xx >= 0 && yy < h && xx < w ? m[yy * w + xx] : 0; if (grow ? q : !q) { v = grow ? 1 : 0; break; } } o[y * w + x] = v; } return o; };
const closeR = () => { if (ARGS.close) { const k = +ARGS.close; rmask = morph(morph(rmask, rc.width, rc.height, k, true), rc.width, rc.height, k, false); } };
if (!LINE) closeR();
if (DARK || LINE) { // the piece joined to the trunk: flood from the darkest-filled row near the middle
  const w = rc.width, h = rc.height, keep = new Uint8Array(w * h), st = []; let sy = BOX ? Math.round(BOX[1] + (BOX[3] - BOX[1]) * 0.35) : h >> 1, sx = -1;
  for (let x = 0, best = 0, run = 0; x < w; x++) { if (rmask[sy * w + x]) { run++; if (run > best) { best = run; sx = x - (run >> 1); } } else run = 0; }
  if (sx >= 0) { st.push(sy * w + sx); keep[sy * w + sx] = 1; while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (!keep[j] && rmask[j]) { keep[j] = 1; st.push(j); } } } rmask = keep; }
}
if (LINE) closeR();
let ref = measure(rmask, rc.width, rc.height, CROWN);
// (--arg spec=<file>.json: the reference's widths read by eye ([y, width] in its pixels, crown, sole, crotch), where no trace can follow
// the figure; it stands in for the traced rows, and below the crotch both sides compare one leg: half the legs' width, half ours)
const SPEC = ARGS.spec ? await (await fetch('/' + ARGS.spec)).json() : null;
if (SPEC) { const Hs = SPEC.sole - SPEC.crown, rows = []; for (let f = 0.02; f <= 1.0001; f += STEP) { const y = SPEC.sole - f * Hs, R0 = SPEC.rows; let w = 0; for (let i = 1; i < R0.length; i++) if (y <= R0[i][0] && y >= R0[i - 1][0]) { const t = (y - R0[i - 1][0]) / Math.max(1e-6, R0[i][0] - R0[i - 1][0]); w = R0[i - 1][1] + (R0[i][1] - R0[i - 1][1]) * t; break; } rows.push({ f: +f.toFixed(2), torso: w / Hs, whole: w / Hs, runs: 1 }); } ref = { rows, H: Hs, crotch: (SPEC.sole - SPEC.crotch) / Hs, spec: true }; }
if (ARGS.scanTop) { let top = rc.height, bot = -1; for (let y = 0; y < rc.height; y++) for (let x = 0; x < rc.width; x++) if (rmask[y * rc.width + x]) { top = Math.min(top, y); bot = Math.max(bot, y); } const rows = []; for (let y = top; y < top + (bot - top) * 0.2; y += 6) { const r = runsOf(rmask, rc.width, rc.height, y); rows.push(`${((bot - y) / (bot - top)).toFixed(3)} runs ${r.length} widths ${r.map(([a, b]) => b - a + 1).join(',')}`); } return { top, bot, rows }; } // --arg scanTop=1: where the horns end and the skull begins
// ── ours: the model sheet's card, a neutral stance ──
const P = Player; Settings.set('bodyBlur', 0); Settings.set('objectBlur', 0); Settings.set('inkLook', false);
// (--arg skin=A|B: the suit's tubes or its one skin)
const look = ARGS.look || 'B'; Variant.set('veeLook', look); Variant.set('clydeLook', look); if (ARGS.skin && Variant.defs.suitSkin) Variant.set('suitSkin', String(ARGS.skin));
// (--arg v=veeFeet:B,veeBody:B: any Try options, set before the hero is made)
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k, val] = kv.split(':'); Variant.set(k, val); }
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0; Combat.debt = 0;
P.setHero(HERO, true); place(-95, 7, 0); __run(0.6);
// arms hanging a little off the body, the hands by the thighs, the feet a little apart (the reference's stance); held through the solve
// (--arg pose=out: image 20's: the arms out and down, the legs together)
const OUTP = ARGS.pose === 'out', armY = OUTP ? -(P.build.ua + P.build.fa) * 0.62 : -(P.build.ua + P.build.fa) * 1.02 - 0.05, armR = OUTP ? P.build.sw + (P.build.ua + P.build.fa) * 0.76 : ARGS.reach || P.build.sw + 0.06, ft = OUTP ? 0.0 : 0.12;
const NEUTRAL = PD({ hy: 0, lean: 2, yaw: 0, cYaw: 0, hdP: 0, hdY: 0, rR: armR, aR: 86, yR: armY, bY: 0, bP: -80, rL: armR, aL: -86, yL: armY, grip: 0, fRx: ft, fRz: 0, fLx: -ft, fLz: 0, sq: 1 });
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
// (against a spec, below the crotch: one leg each, the reference's half its legs' width, ours half the dark in the row (the legs only:
// the hands are above it))
if (SPEC) { const crotchF = ours.rows.filter((r) => r.f < 0.65 && r.runs >= 2).map((r) => r.f).pop() || ref.crotch; ours.crotch = crotchF;
  for (const r of ours.rows) if (r.f < crotchF) { const y = Math.round(ours.bot - r.f * ours.H); let n = 0; for (let x = 0; x < oc.width; x++) n += omask[y * oc.width + x]; r.torso = n / 2 / ours.H; }
  for (const r of ref.rows) if (r.f < ref.crotch) r.torso = r.whole / 2; }
// ── the comparison: torso width over the body (the head and feet ends weigh the same as the rest) ──
let err = 0, cnt = 0; const table = [];
ref.rows.forEach((r, i) => { const o = ours.rows[i]; if (!o) return; const d = o.torso - r.torso; err += Math.abs(d); cnt++; if (i % 2 === 0) table.push(`${(r.f * 100).toFixed(0).padStart(3)}%  ref ${(r.torso * 100).toFixed(1).padStart(5)} ours ${(o.torso * 100).toFixed(1).padStart(5)}  (${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)})   whole ${(r.whole * 100).toFixed(0)}/${(o.whole * 100).toFixed(0)}  runs ${r.runs}/${o.runs}`); });
out.score = +(100 * err / cnt).toFixed(2); out.table = table.reverse();
const key = (rows, a, b, pick = Math.max) => +(100 * pick(...rows.filter((r) => r.f >= a && r.f <= b).map((r) => r.torso))).toFixed(1);
out.proportions = { // % of height: [reference, ours]
  shoulders: [key(ref.rows, 0.76, 0.84), key(ours.rows, 0.76, 0.84)], chest: [key(ref.rows, 0.66, 0.76), key(ours.rows, 0.66, 0.76)],
  waist: [key(ref.rows, 0.52, 0.62, Math.min), key(ours.rows, 0.52, 0.62, Math.min)], hips: [key(ref.rows, 0.44, 0.52), key(ours.rows, 0.44, 0.52)],
  neck: [key(ref.rows, 0.84, 0.9, Math.min), key(ours.rows, 0.84, 0.9, Math.min)], head: [key(ref.rows, 0.9, 0.98), key(ours.rows, 0.9, 0.98)],
  crotch: [+(100 * (ref.spec ? ref.crotch : ref.rows.filter((r) => r.f < 0.6 && r.runs >= 2).map((r) => r.f).pop() || 0)).toFixed(0), +(100 * (ours.rows.filter((r) => r.f < 0.6 && r.runs >= 2).map((r) => r.f).pop() || 0)).toFixed(0)],
};
// (a spec's own landmarks, % of height: where each is and how wide; the legs one leg each)
if (SPEC) { const lm = (rows, a, b, pick) => { const c = rows.filter((r) => r.f >= a && r.f <= b); const v = pick(...c.map((r) => r.torso)); const r = c.find((q) => q.torso === v); return `${(100 * v).toFixed(1)} at ${Math.round(100 * r.f)}%`; };
  out.landmarks = {}; for (const [k, a, b, pick] of [['ankle', 0.06, 0.2, Math.min], ['calf', 0.2, 0.34, Math.max], ['knee', 0.3, 0.46, Math.min], ['thigh', 0.44, 0.56, Math.max], ['waist', 0.6, 0.74, Math.min], ['bust', 0.7, 0.78, Math.max], ['neck', 0.8, 0.9, Math.min], ['head', 0.88, 0.99, Math.max]]) out.landmarks[k] = `ref ${lm(ref.rows, a, b, pick)} · ours ${lm(ours.rows, a, b, pick)}`; }
// ── the picture: both at OUTH tall, the trunks' centres aligned ──
const pane = (mask, w, h, m, col) => { const c = document.createElement('canvas'), sc = OUTH / m.H, cw = Math.round(OUTH * 0.62); c.width = cw; c.height = OUTH + 20; const g = c.getContext('2d'), id = g.createImageData(cw, OUTH + 20);
  for (let y = 0; y < OUTH + 20; y++) for (let x = 0; x < cw; x++) { const sx = Math.round(m.cx + (x - cw / 2) / sc), sy = Math.round(m.crownY + (y - 10) / sc); if (sx < 0 || sy < 0 || sx >= w || sy >= h || !mask[sy * w + sx]) continue; const k = (y * cw + x) * 4; id.data[k] = col[0]; id.data[k + 1] = col[1]; id.data[k + 2] = col[2]; id.data[k + 3] = 255; }
  g.putImageData(id, 0, 0); return c; };
const specPane = () => { const c = document.createElement('canvas'), cw = Math.round(OUTH * 0.62); c.width = cw; c.height = OUTH + 20; const g = c.getContext('2d'); g.fillStyle = 'rgb(230,40,40)'; g.beginPath();
  const pts = ref.rows.map((r) => [r.whole * OUTH / 2, 10 + OUTH * (1 - r.f)]); g.moveTo(cw / 2, 10 + OUTH); for (const [hw, y] of pts) g.lineTo(cw / 2 + hw, y); g.lineTo(cw / 2, 10); for (const [hw, y] of pts.slice().reverse()) g.lineTo(cw / 2 - hw, y); g.closePath(); g.fill(); return c; };
const a = SPEC ? specPane() : pane(rmask, rc.width, rc.height, ref, [230, 40, 40]), b = pane(omask, oc.width, oc.height, ours, [0, 200, 230]);
const S = document.createElement('canvas'); S.width = a.width * 3; S.height = a.height; const g = S.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S.width, S.height);
g.drawImage(a, 0, 0); g.drawImage(b, a.width, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(a, a.width * 2, 0); g.drawImage(b, a.width * 2, 0); g.globalCompositeOperation = 'source-over';
g.strokeStyle = '#999'; for (let f = 0; f <= 1.0001; f += 0.1) { const y = 10 + OUTH * (1 - f); g.beginPath(); g.moveTo(0, y); g.lineTo(S.width, y); g.stroke(); g.fillStyle = '#666'; g.font = '11px monospace'; g.fillText(`${Math.round(f * 100)}%`, 2, y - 2); }
g.fillStyle = '#000'; g.font = '13px monospace'; g.fillText('reference', 30, 14); g.fillText(`ours (${HERO}, ${look})`, a.width + 30, 14); g.fillText(`both · score ${out.score}`, a.width * 2 + 30, 14);
await fetch(`/shot?name=match_${HERO}.png`, { method: 'POST', body: S.toDataURL('image/png') });
out.image = `dev/shots/match_${HERO}.png`; out.errs = __errs.slice(0, 3);
return out;
