// The accessibility audit (2026-11-04, the user: "I like how the world looks, but in terms of accessibility it's terrible"): the words on
// the HUD's canvas (every size drawn in a frame, in CSS px), the dialogue box's contrast over the world (text against what is behind it),
// and the enemies' tells against the ground (the light blow's star, the heavy's, the parry-only slit), at the night lift's 0 and 1.
//   node dev/tools/run.mjs dev/scenarios/a11y-audit.js --size 1920x1080 [--arg place=chapel] [--arg tag=now] → dev/shots/a11y_<tag>_*.png
await import('/dev/drive.js');
const P = Player, id = ARGS.place || 'chapel', tag = ARGS.tag || 'now', out = { fonts: {}, boxes: [], tells: [] };
Settings.set('hero', 'vee'); P.setHero('vee', true); Settings.set('perfHud', false);
// the options under test: --arg back=0.85 (HUD backing) --arg ghosts=0 (lens ghosts off) --arg cap=1.3 (caption size) --arg capbg=0.8
if (ARGS.back) Settings.set('hudBack', +ARGS.back); if (ARGS.ghosts) Settings.set('lensGhosts', ARGS.ghosts !== '0'); if (ARGS.cap) Settings.set('capSize', +ARGS.cap); if (ARGS.capbg) Settings.set('capBack', +ARGS.capbg); if (ARGS.hud) Settings.set('hudScale', +ARGS.hud); if (ARGS.tell) Settings.set('tellSize', +ARGS.tell); if (ARGS.shape) Settings.set('tellShape', ARGS.shape !== '0'); // --arg tell=1.5 --arg shape=1
const d = TOMBAUGH.find((t) => t.id === id); Campaign.start({ v: 1, explore: true, serial: 0, place: id, stage: 0, clock: d.clock || 86400 }); Game.mode = 'campaign'; __run(0.8);
const L = Campaign.def || d, [sx, sz] = L.start, [ex, ez] = L.exit, mz = (sz + ez) / 2;
P.x = sx; P.z = mz; P.y = World.groundAt(sx, mz, 2); P.yaw = Math.PI; Cam.yaw = 0; Cam.pitch = 0.05; __run(1.5); Game.banner = null;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const comp = () => { const gl = document.getElementById('gl'), hud = document.getElementById('hud'), c = document.createElement('canvas'); c.width = hud.width; c.height = hud.height; const g = c.getContext('2d'); g.drawImage(gl, 0, 0, c.width, c.height); g.drawImage(hud, 0, 0); return c; };
const lums = (c, x, y, w, h) => { const D = c.getContext('2d').getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data, a = []; for (let i = 0; i < D.length; i += 4) a.push(0.2126 * lin(D[i]) + 0.7152 * lin(D[i + 1]) + 0.0722 * lin(D[i + 2])); a.sort((p, q) => p - q); return a; };
const pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];
const ratio = (a, b) => +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2);
const save = async (c, name) => { await fetch('/shot?name=' + name, { method: 'POST', body: c.toDataURL('image/png') }); };
// every word the HUD's canvas draws in one frame, by its size in CSS px
const fx0 = CanvasRenderingContext2D.prototype.fillText; let rec = null;
CanvasRenderingContext2D.prototype.fillText = function (s, x, y, m) { if (rec && this === hctx) { const px = +((parseFloat((this.font.match(/([\d.]+)px/) || [0, 0])[1]) / DPR).toFixed(1)); const k = px + 'px'; (rec[k] = rec[k] || []).length < 4 && !rec[k].includes(String(s).slice(0, 24)) && rec[k].push(String(s).slice(0, 24)); } return fx0.call(this, s, x, y, m); };
const words = (label) => { rec = {}; __run(0.05); out.fonts[label] = rec; rec = null; };
// the dialogue: an aside, a talk's line, an offer's prompt; text against the box's own pixels
const box = async (label) => { const c = comp(), b = Dialogue.box; if (!b) { out.boxes.push({ label, none: true }); return; } const a = lums(c, b.x, b.y, b.w, b.h), behind = lums(c, b.x, b.y - b.h * 1.2, b.w, b.h); out.boxes.push({ label, cssPx: Math.round(b.h / DPR), text: +pct(a, 0.995).toFixed(3), back: +pct(a, 0.5).toFixed(3), backBright: +pct(a, 0.9).toFixed(3), ratio: ratio(pct(a, 0.995), pct(a, 0.5)), ratioWorst: ratio(pct(a, 0.995), pct(a, 0.9)), worldAbove: +pct(behind, 0.5).toFixed(3) }); await save(c, `a11y_${tag}_${label}.png`); };
Dialogue.aside([{ who: 'Rafe', text: 'Port. Early ship. If you miss it, the next one is after the shift change.' }]); __run(0.9); words('aside'); await box('aside');
Dialogue.asides.length = 0; Dialogue.talk([{ who: 'Clyde', text: "We'll have that. Seventeen past, every hour, the same minute." }, { who: 'Vee', text: 'Then we go at sixteen.' }]); __run(1.4); words('talk'); await box('talk');
Dialogue.end(false); Dialogue.offer({ id: 'a11y', near: () => true, label: 'TALK' }); __run(0.5); await box('offer'); Dialogue.drop('a11y'); __run(0.1);
// the HUD in a fight: the implant's words, in CSS px
Game.state = 'play'; const e = Enemies.spawn('ronin', P.x, P.z - 4, {}); e.cooldown = 99; e.guards = () => false; __run(1.2); words('fight');
// the tells: a light blow, a heavy, the parry-only, each at its glint's peak, against the ground round it; the night lift at 0 and 1
const tell = async (kind, lift) => {
  Settings.set('townFloor', lift); e.x = P.x + 1.2; e.z = P.z - 3.2; e.yaw = Math.atan2(P.x - e.x, P.z - e.z); e.state = 'idle'; e.atk = null; __run(0.3);
  Cam.yaw = Math.atan2(P.x - e.x, P.z - e.z) + 0.25; const def = kind === 'heavy' ? (MELEE.slam || MELEE.slash) : (MELEE.slash || Object.values(MELEE)[0]);
  e.startMelee(def); if (kind === 'pierce') e.atk.pierce = true; let best = null;
  for (let i = 0; i < 90 && e.atk; i++) { __run(1 / 60); if (e.glintT > 0 && (!best || e.glintT > best)) best = e.glintT; if (best && e.glintT < best * 0.75) break; }
  const p = e.glintPoint(); R.toScreen(p[0], p[1], p[2], _sp); const x = _sp[0] * DPR, y = _sp[1] * DPR, r = 60 * DPR, c = comp();
  const core = lums(c, x - 6 * DPR, y - 6 * DPR, 12 * DPR, 12 * DPR), ring = lums(c, x - r, y - r, 2 * r, 2 * r);
  const cr = document.createElement('canvas'); cr.width = cr.height = 240; cr.getContext('2d').drawImage(c, x - r * 2, y - r * 2, r * 4, r * 4, 0, 0, 240, 240);
  out.tells.push({ kind, lift, glint: +pct(core, 0.95).toFixed(3), around: +pct(ring, 0.5).toFixed(3), ratio: ratio(pct(core, 0.95), pct(ring, 0.5)), glintCol: kind === 'pierce' ? '#ff1030' : kind === 'heavy' ? 'white star, gold glow' : 'white star, red glow' });
  tiles.push([cr, `${kind} lift ${lift}`]); e.atk = null; e.state = 'idle'; e.cooldown = 99; __run(0.4);
};
const _sp = new THREE.Vector3(), tiles = [];
for (const lift of [0, 1]) for (const k of ['light', 'heavy', 'pierce']) await tell(k, lift);
const sh = document.createElement('canvas'); sh.width = 240 * 3; sh.height = 260 * 2; const g = sh.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, sh.width, sh.height);
tiles.forEach(([cv, lab], i) => { const x = (i % 3) * 240, y = Math.floor(i / 3) * 260; g.drawImage(cv, x, y); g.fillStyle = '#ff0'; g.font = '13px monospace'; g.fillText(lab, x + 6, y + 254); });
await save(sh, `a11y_${tag}_tells.png`);
Settings.set('townFloor', 1); CanvasRenderingContext2D.prototype.fillText = fx0;
out.dpr = DPR; out.U = +U.toFixed(3); out.hudScale = Settings.get('hudScale'); out.canvas = [hudCanvas.width, hudCanvas.height];
return { ...out, errs: __errs.slice(0, 5) };
