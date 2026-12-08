// Dev-only: the motion check for any camera move, from a per-frame log (dev/newgame-film.mjs --log): climbs, turn rates and their jolts,
// bursts of speed, the look off the path, subjects whipping across the frame, the lens near a solid, each with its second; chart and plan.
// @system
// (minute one, round four, 2026-11-26) Three rounds of the opening's fall were judged on
// stills and a strip a second, and every fault the user then named was between frames: a jolt to the left, hops over mountains, a pan down,
// a jolt over the street, a fence through the lens. This reads a per-frame camera log and lists, with the second each happens:
//   · any climb (the camera rising);
//   · the turn rates (yaw, pitch, roll, and the whole view's), fast turns, and sudden changes in a turn rate;
//   · sudden changes of speed (and stalls: a frame drawn late);
//   · the angle between where the camera looks and where it is going;
//   · how fast a named subject crosses the frame (the gate, the dome, the Sun, the two homes);
//   · the nearest the lens comes to anything solid (the ground, the shore's peaks; with --solid, every mesh of the town and the street).
// It writes <out>/check.json (every series and every flag) and draws <out>/chart.png and <out>/plan.png (camcheck_plot.py: the plan is the
// map from above, the town, the dome, the shore, the gate, the Sun's bearing, the path with its seconds).
//   node dev/tools/camcheck.mjs <cam.json> [--out=dir] [--from=s] [--to=s] [--solid] [--q=fall=2] [--hits=0.05,10,20,25,34,47,50.3,56] [--free=0-10]
// The log: dev/newgame-film.mjs --log=cam.json (Title.camLog and Fall.camLog every frame: js/webgpu/globe.js's planet frame, metres; the
// title's opening flight, --opening, in the solar system's own units, where heights, the ground and the subjects mean nothing).
// Exit code 1 when anything is flagged. The thresholds are calibrated (dev/tools/camcheck.md): the title's own opening flight passes;
// round three's fall fails at each moment the user named.
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const imp = (f) => import('file:///' + path.join(ROOT, f).replace(/\\/g, '/'));
const G = await imp('js/webgpu/globe.js'), TJ = await imp('js/webgpu/terrainjs.js');
const args = process.argv.slice(2), opt = (k, d) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const IN = args.find((a) => !a.startsWith('--')); if (!IN) { console.log('node dev/tools/camcheck.mjs <cam.json> [--out=dir] [--from=s] [--to=s] [--solid]'); process.exit(2); }
const OUT = path.resolve(opt('out', path.join(path.dirname(IN), 'check'))); fs.mkdirSync(OUT, { recursive: true });
const HITS = opt('hits', '0.05,10,20,25,34,47,50.3,56').split(',').map(Number);
const { dot, len, nrm, cross, sub, mul } = G.V, deg = 180 / Math.PI;

// thresholds (see the header; each flag names the rule it broke)
export const RULES = {
  climb: { rate: 0.004, min: 0.4, dur: 0.12 },     // rising faster than 0.4% of the height a second (and 0.4 m/s), for 0.12 s
  turn: { max: 32 },                                // the whole view turning faster than this (deg/s)
  turnJerk: { max: 80, dur: 0.1 },                  // a turn rate (yaw, pitch, roll) changing faster than this (deg/s^2), for 0.1 s
  paceJerk: { max: 1.0, dur: 0.1, minSpeed: 0.5 },  // the pace (speed over the height) changing faster than this a second (a burst of speed, a brake)
  logJerk: { max: 0, dur: 0.1 },                     // the opening's log: ln(speed)'s acceleration (set from the title's own flight, below)
  offPath: { max: 40, minPace: 0.25 },              // looking more than this (deg) off the line of travel while moving (speed/height above minPace)
  cross: { max: 0.7 },                              // a subject crossing the frame faster than this (frame heights a second), while in it
  clear: { min: 1.2 },                              // the lens nearer than this to anything solid (m)
  stall: { gap: 0.05 },                             // a frame drawn more than 50 ms after the last
};

// ── the log: the camera drawn each frame (the title's while it covers the game, else the fall's) ──
const L = JSON.parse(fs.readFileSync(IN, 'utf8')), rows = Array.isArray(L) ? null : L.rows; if (!rows) { console.log('an old log (round three and before): film it again with dev/newgame-film.mjs --log'); process.exit(2); }
const from = +opt('from', -1e9), to = +opt('to', 1e9), raw = [];
const planetLog = rows.some(([, ti, fa]) => fa || (ti && ti.k === 'dive'));
for (const [t, ti, fa] of rows) { const c = ti && ti.op > 0.5 ? ti : fa || ti; if (!c || t < from || t > to) continue; if (planetLog && c.k !== 'dive' && c.k !== 'fall') continue; /* (the menu's own frames before the dive: the system's units) */ if (raw.length && t <= raw[raw.length - 1].t) continue; raw.push({ t, k: c.k, p: c.p, f: nrm(c.f), u: nrm(c.u), fov: c.fov }); }
if (raw.length < 10) { console.log('too few frames in the log'); process.exit(2); }
const planet = raw.some((r) => r.k === 'dive' || r.k === 'fall');

// resampled at 60 Hz (a frame's own time, as the player sees it), the gaps noted
const HZ = 60, t0 = raw[0].t, t1 = raw[raw.length - 1].t, N = Math.floor((t1 - t0) * HZ) + 1, S = [], stalls = [];
for (let i = 1; i < raw.length; i++) if (raw[i].t - raw[i - 1].t > RULES.stall.gap) stalls.push({ t: raw[i - 1].t, gap: raw[i].t - raw[i - 1].t });
for (let i = 0, j = 0; i < N; i++) { const t = t0 + i / HZ; while (j < raw.length - 2 && raw[j + 1].t < t) j++; const a = raw[j], b = raw[j + 1], u = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1)));
  const L3 = (x, y) => [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u, x[2] + (y[2] - x[2]) * u]; S.push({ t, k: u < 0.5 ? a.k : b.k, p: L3(a.p, b.p), f: nrm(L3(a.f, b.f)), u: nrm(L3(a.u, b.u)), fov: a.fov + (b.fov - a.fov) * u }); }
const gauss = (arr, sig) => { const r = Math.ceil(sig * 3), w = []; for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * sig * sig))); return arr.map((_, i) => { let s = 0, ws = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j < 0 || j >= arr.length || arr[j] == null || !isFinite(arr[j])) continue; s += arr[j] * w[k + r]; ws += w[k + r]; } return ws ? s / ws : null; }); };
const diff = (arr) => arr.map((_, i) => { const a = arr[Math.max(0, i - 1)], b = arr[Math.min(arr.length - 1, i + 1)]; return a == null || b == null ? null : (b - a) / ((Math.min(arr.length - 1, i + 1) - Math.max(0, i - 1)) / HZ); });
const unwrap = (arr) => { const o = [arr[0]]; for (let i = 1; i < arr.length; i++) { let d = arr[i] - arr[i - 1]; while (d > 180) d -= 360; while (d < -180) d += 360; o.push(o[i - 1] + d); } return o; };

// (the pass through the shore's peaks lies on the route's own line: its z, from where the camera flies between the gate and the glass)
if (planet) { const zs = raw.filter((r) => r.t > 25 && r.t < 33 && r.k === 'fall').map((r) => G.fromPlanet(r.p).z).sort((a, b) => a - b); if (zs.length) TJ.PASS.z0 = zs[zs.length >> 1]; }
// ── per frame: the local frame (up: away from Pluto's centre; in the opening the system's own up), the view's angles ──
const UP0 = [0, 1, 0];
for (const s of S) {
  s.up = planet && (s.k === 'dive' || s.k === 'fall') ? nrm(s.p) : UP0;
  s.alt = planet ? len(s.p) - G.R : null;
  if (planet) { const m = G.fromPlanet(s.p); s.map = [m.x, m.z]; s.ground = Math.hypot(m.x, m.z) < 60000 ? TJ.heightAt(m.x, m.z) : (Math.hypot(m.x, m.z) < 400000 ? TJ.PLAIN : 0); s.agl = s.alt - s.ground; }
  const fh = nrm(sub(s.f, mul(s.up, dot(s.f, s.up)))), north = nrm(sub([0, 0, -1], mul(s.up, -s.up[2]))), east = nrm(cross(north, s.up));
  s.yaw = Math.atan2(dot(fh, east), dot(fh, north)) * deg; s.pitch = Math.asin(Math.max(-1, Math.min(1, dot(s.f, s.up)))) * deg;
  const right = nrm(cross(s.f, s.u)); s.roll = -Math.asin(Math.max(-1, Math.min(1, dot(right, s.up)))) * deg;
}
// rates: positions smoothed over ~25 ms (a frame's jitter), rates of rates over ~50 ms
const P = [0, 1, 2].map((c) => gauss(S.map((s) => s.p[c]), 1.5)), V = [0, 1, 2].map((c) => diff(P[c]));
const speed = S.map((_, i) => Math.hypot(V[0][i], V[1][i], V[2][i])), vdir = S.map((_, i) => nrm([V[0][i], V[1][i], V[2][i]]));
// the view's own turn rates, about the frame's axes (what the picture does, defined looking straight down as well): yaw about the frame's
// up (+ right), pitch about its right (+ up), roll about its axis (+ clockwise, the right side down)
const Fs = [0, 1, 2].map((c) => gauss(S.map((s) => s.f[c]), 1.5)), Us = [0, 1, 2].map((c) => gauss(S.map((s) => s.u[c]), 1.5)), fAt = (i) => nrm([Fs[0][i], Fs[1][i], Fs[2][i]]), uAt = (i) => nrm([Us[0][i], Us[1][i], Us[2][i]]);
const yawR = [], pitR = [], rolR = []; for (let i = 0; i < S.length; i++) { const a = Math.max(0, i - 1), b = Math.min(S.length - 1, i + 1), dt = (b - a) / HZ, f = fAt(i), u = uAt(i), r = nrm(cross(f, u)), uu = cross(r, f), df = sub(fAt(b), fAt(a)), du = sub(uAt(b), uAt(a));
  yawR.push((dot(df, r) / dt) * deg); pitR.push((dot(df, uu) / dt) * deg); rolR.push((dot(du, r) / dt) * deg); }
const pit = S.map((s) => s.pitch), rol = S.map((s) => s.roll), yawJ = diff(gauss(yawR, 3)), pitJ = diff(gauss(pitR, 3)), rolJ = diff(gauss(rolR, 3));
const turn = S.map((s, i) => { const a = S[Math.max(0, i - 1)].f, b = S[Math.min(S.length - 1, i + 1)].f; return Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) * deg / ((Math.min(S.length - 1, i + 1) - Math.max(0, i - 1)) / HZ); });
const spS = gauss(speed, 3), acc = diff(spS), accRel = acc.map((a, i) => (spS[i] > 1e-9 ? a / spS[i] : 0));
const altS = planet ? gauss(S.map((s) => s.alt), 2) : null, climb = planet ? diff(altS) : null;
const pace = S.map((s, i) => (planet ? spS[i] / Math.max(1, s.agl ?? s.alt) : null));
const off = S.map((s, i) => (spS[i] > 1e-6 ? Math.acos(Math.max(-1, Math.min(1, dot(s.f, vdir[i])))) * deg : 0));

// ── the subjects (planet frame), each frame where it is in the frame and how fast it crosses (frame heights a second) ──
const toP = (x, y, z) => G.toPlanet(x, y, z), SUN = (() => { const b = 225 / deg, e = 8 / deg; return [Math.sin(b) * Math.cos(e), Math.sin(e), -Math.cos(b) * Math.cos(e)]; })();
// (each while it is a subject: the gate until the camera is through it, the dome from outside its glass)
const domeY = (r) => { const u = Math.min(1, r / 1400); return 600 * Math.sqrt(Math.max(0, 1 - u * u * u)); };
const SUBJ = planet ? { gate: { at: toP(22000, 5760, 0), on: (s) => s.map && s.map[0] > 22300 }, dome: { at: toP(0, 600, 0), on: (s) => s.map && (Math.hypot(...s.map) > 1400 || s.alt > domeY(Math.hypot(...s.map)) + 20) }, homes: { at: toP(-748, 6, -748) }, sun: { dir: SUN } } : {};
const scr = {}; for (const [k, o] of Object.entries(SUBJ)) {
  const xy = S.map((s) => { if (o.on && !o.on(s)) return null; const d = o.dir ? o.dir : nrm(sub(o.at, s.p)), z = dot(d, s.f); if (z < 0.05) return null; const right = nrm(cross(s.f, s.u)), up = cross(right, s.f), th = Math.tan((s.fov / deg) / 2);
    const x = dot(d, right) / z / th, y = dot(d, up) / z / th; return Math.abs(y) < 1 && Math.abs(x) < 1.9 ? [x, y] : null; }); // (in the frame: 16:9, y in half heights)
  const vx = diff(gauss(xy.map((q) => (q ? q[0] : null)), 1.5)), vy = diff(gauss(xy.map((q) => (q ? q[1] : null)), 1.5));
  scr[k] = xy.map((q, i) => (q && vx[i] != null && vy[i] != null ? Math.hypot(vx[i], vy[i]) / 2 : null)); scr[k].xy = xy; }

// ── the nearest solid: the ground under and round the lens (the CPU's twin of the shore), the dome's glass excepted; --solid: every mesh ──
const clear = S.map((s) => { if (!planet || !s.map || Math.hypot(...s.map) > 60000) return null; let m = s.agl;
  if (s.agl < 3000) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) for (const r of [60, 200, 600]) { const g = TJ.heightAt(s.map[0] + dx * r, s.map[1] + dz * r); m = Math.min(m, Math.hypot(r, Math.max(0, s.alt - g))); }
  return m; });
if (args.includes('--solid') && planet) {
  const { solidPass } = await imp('dev/tools/camcheck-solid.mjs'); const want = []; S.forEach((s, i) => { if (s.map && Math.hypot(...s.map) < 2600 && s.alt < +opt("solidbelow", 900) && i % 2 === 0) want.push([i, s.map[0], s.alt, s.map[1]]); });
  const got = await solidPass(want, opt('q', 'fall=2')); for (const [i, d, name] of got) { for (const j of [i, i + 1]) if (j < S.length && d != null && (clear[j] == null || d < clear[j])) { clear[j] = d; S[j].solid = name; } }
}

// ── the flags: runs of frames breaking a rule, each with its second ──
const flags = [], run = (name, test, dur, val, unit) => { let a = null, peak = 0; for (let i = 0; i <= S.length; i++) { const on = i < S.length && test(i); if (on) { if (a == null) { a = i; peak = 0; } peak = Math.max(peak, Math.abs(val(i))); } else if (a != null) { if ((i - a) / HZ >= dur) flags.push({ rule: name, t: +S[a].t.toFixed(2), until: +S[i - 1].t.toFixed(2), peak: +peak.toFixed(2), unit }); a = null; } } };
if (planet) run('climb', (i) => climb[i] != null && climb[i] > Math.max(RULES.climb.min, RULES.climb.rate * Math.max(1, S[i].agl ?? S[i].alt)), RULES.climb.dur, (i) => climb[i], 'm/s');
run('fast turn', (i) => turn[i] > RULES.turn.max, 0.05, (i) => turn[i], 'deg/s');
for (const [nm, J] of [['yaw', yawJ], ['pitch', pitJ], ['roll', rolJ]]) run('sudden ' + nm + ' change', (i) => J[i] != null && Math.abs(J[i]) > RULES.turnJerk.max, RULES.turnJerk.dur, (i) => J[i], 'deg/s2');
const paceR = planet ? diff(gauss(pace, 3)) : null, lnJ = planet ? null : diff(gauss(accRel, 3));
if (planet) run('sudden change of pace', (i) => paceR[i] != null && spS[i] > RULES.paceJerk.minSpeed && Math.abs(paceR[i]) > RULES.paceJerk.max, RULES.paceJerk.dur, (i) => paceR[i], '/s per s');
else { const top = Math.max(...spS.filter((v) => v != null)); RULES.logJerk.max = RULES.logJerk.max || 200; run('sudden speed change', (i) => lnJ[i] != null && spS[i] > top * 1e-3 && Math.abs(lnJ[i]) > RULES.logJerk.max, RULES.logJerk.dur, (i) => lnJ[i], '/s2'); }
// (--free=a-b: a stretch where the look is meant to be off the path, a shot that looks at its subject rather than its way; for the
// opening's fall, the eclipse: the disc looked at from above until the Sun breaks the limb)
const FREE = opt('free', planet ? '0-10' : '').split(',').filter(Boolean).map((w) => w.split('-').map(Number));
if (planet) run('looking off the path', (i) => pace[i] > RULES.offPath.minPace && off[i] > RULES.offPath.max && !FREE.some(([a, b]) => S[i].t >= a && S[i].t <= b), 0.25, (i) => off[i], 'deg');
for (const k of Object.keys(scr)) run(k + ' crosses the frame fast', (i) => scr[k][i] != null && scr[k][i] > RULES.cross.max, 0.08, (i) => scr[k][i], 'frame heights/s');
if (planet) run('lens near a solid', (i) => clear[i] != null && clear[i] < RULES.clear.min, 0.0, (i) => clear[i], 'm');
const late = stalls.map((s) => ({ rule: 'frame drawn late (not the move: the machine)', t: +s.t.toFixed(2), until: +(s.t + s.gap).toFixed(2), peak: Math.round(s.gap * 1000), unit: 'ms' }));
flags.sort((a, b) => a.t - b.t);

// ── written out ──
const R1 = (a, k = 3) => a.map((v) => (v == null || !isFinite(v) ? null : +v.toFixed(k)));
const out = { log: path.resolve(IN), planet, hits: HITS, rules: RULES, flags, late, series: { t: R1(S.map((s) => s.t)), alt: planet ? R1(S.map((s) => s.alt), 1) : null, agl: planet ? R1(S.map((s) => s.agl), 1) : null, speed: R1(spS, 3), accRel: R1(accRel), paceR: planet ? R1(paceR) : null, lnJ: planet ? null : R1(lnJ, 1), pace: R1(pace), climb: planet ? R1(climb, 2) : null,
  yaw: R1(S.map((s) => s.yaw), 2), pitch: R1(pit, 2), roll: R1(rol, 2), yawR: R1(yawR, 2), pitR: R1(pitR, 2), rolR: R1(rolR, 2), yawJ: R1(yawJ, 1), pitJ: R1(pitJ, 1), rolJ: R1(rolJ, 1), turn: R1(turn, 2), off: R1(off, 1), fov: R1(S.map((s) => s.fov), 2),
  clear: R1(clear, 2), solid: S.map((s) => s.solid || null), map: planet ? S.map((s) => (s.map ? [Math.round(s.map[0]), Math.round(s.map[1])] : null)) : null, src: S.map((s) => s.k), subj: Object.fromEntries(Object.entries(scr).map(([k, v]) => [k, { cross: R1(v, 3), xy: v.xy.map((q) => (q ? [+q[0].toFixed(3), +q[1].toFixed(3)] : null)) }])) } };
fs.writeFileSync(path.join(OUT, 'check.json'), JSON.stringify(out));
try { execFileSync('python', [path.join(ROOT, 'dev/tools/camcheck_plot.py'), path.join(OUT, 'check.json'), OUT], { stdio: 'inherit' }); } catch (e) { console.log('(no chart: python with matplotlib draws it)'); }
// the report: each flag with its second; then the move in numbers, second by second
const fmt = (f) => `${String(f.t).padStart(6)}–${String(f.until).padEnd(6)} ${f.rule}${f.peak != null ? ` (${f.peak} ${f.unit})` : ''}`;
console.log(`camcheck ${path.basename(IN)}: ${S.length} frames, ${t0.toFixed(1)}–${t1.toFixed(1)} s, ${flags.length ? flags.length + ' flags' : 'nothing flagged'}`);
for (const f of flags) console.log('  ' + fmt(f));
for (const f of late) console.log('  (' + fmt(f) + ')');
console.log('per second: t | ' + (planet ? 'height above ground m | speed m/s | pace (speed/height) | ' : 'speed | ') + 'yaw pitch roll deg/s | turn deg/s | off the path deg | nearest solid m');
for (let s = Math.ceil(t0); s <= t1; s++) { const i = Math.min(S.length - 1, Math.round((s - t0) * HZ)), mx = (a) => Math.max(...a.slice(Math.max(0, i - 30), i + 30).filter((v) => v != null).map(Math.abs)), q = (v, k = 0) => (v == null ? '-' : (+v).toFixed(k));
  console.log(`  ${String(s).padStart(3)} | ${planet ? `${q(S[i].agl).padStart(8)} | ${q(spS[i], spS[i] < 10 ? 1 : 0).padStart(7)} | ${q(pace[i], 2)} | ` : `${q(spS[i], 4)} | `}${q(mx(yawR), 1)} ${q(mx(pitR), 1)} ${q(mx(rolR), 1)} | ${q(mx(turn), 1)} | ${q(off[i])} | ${clear[i] == null ? '-' : q(clear[i], 1)}`); }
console.log('written', path.join(OUT, 'check.json'), '(chart.png, plan.png beside it)');
process.exitCode = flags.length ? 1 : 0;
