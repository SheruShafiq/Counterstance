// Minute one's camera, round four (?fall=2; the review session's shot direction, 2026-11-26, from the user's notes on round three: "it
// feels directionless, like a headless chicken", while the title's camera "feels like it has intent behind it"). One move from the press
// to rest between the two homes, written once in globe.js's planet frame, so the title's globe draws it until the cut in totality and
// the fall draws the rest (js/title.js, js/webgpu/fall.js). The camera takes the road people take into Tombaugh:
//  · the eclipse: from the menu's view onto the line from the Sun through Pluto (the title blends into this by 6.3 s), falling, looking
//    down at the black disc in its ring of haze; the cut to the fall's world at 7.0 s, in totality;
//  · the Sun breaks the limb at 10.0 s (solved for: the camera's place on the way that grazes the limb then), and from it one arc, turning
//    right, falling into the sunrise, onto the line from the gate to the town by 18 s; the Sun leaves the frame to the left, the gate ahead;
//  · from there no turn and no climb, the view along the travel: the whole ring a third of the frame at 20.0, through it, low, at 25.0, then
//    one straight slope through the pass in the shore's peaks to the dome's net at 34.0 (the spot on the glass the slope was aimed at);
//  · inside, one right-hand turn, steady, never reversing, the speed falling to walking pace at 50.3, at rest in the two-shot by 56.
// Every turn is to the right, each tighter than the last; the speed is the height's (a steady pace over the ground), slowing a little at
// each landing (20.0, 25.0, 47); the camera banks a few degrees into its turns. Numbers checked by dev/tools/camcheck.mjs.
import * as G from './globe.js';
import { shoreX } from './terrainjs.js';

const deg = Math.PI / 180, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const s5 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };
const PLAIN = -2500, BASE = (x, z) => PLAIN * sst(0, 4000, x - shoreX(z));
// a monotone cubic through knots (Fritsch and Carlson); m0/m1: the end slopes, if given
function mono(ts, ys, m0 = null, m1 = null) {
  const n = ts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (ts[i + 1] - ts[i]));
  m[0] = m0 ?? d[0]; m[n - 1] = m1 ?? d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (ts[i + 1] - ts[i - 1])) / ((2 * ts[i + 1] - ts[i] - ts[i - 1]) / d[i - 1] + (ts[i + 1] + ts[i] - 2 * ts[i - 1]) / d[i]);
  return (t) => { if (t <= ts[0]) return ys[0] + m[0] * (t - ts[0]); if (t >= ts[n - 1]) return ys[n - 1] + m[n - 1] * (t - ts[n - 1]); let i = 0; while (t > ts[i + 1]) i++;
    const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1]; };
}
const bisect = (f, lo, hi, n = 50) => { let flo = f(lo); for (let i = 0; i < n; i++) { const mid = (lo + hi) / 2, fm = f(mid); if (Math.sign(fm) === Math.sign(flo)) { lo = mid; flo = fm; } else hi = mid; } return (lo + hi) / 2; };
const dip = (t, at, k = 0.2, w = 0.6) => 1 - k * Math.exp(-(((t - at) / w) ** 2));
// a turn's rate over time: up over `ramp` s from a, steady, down over `ramp` s to b; its integral 0 to 1
const turnW = (a, b, rampA, rampB) => { const N = 2000, c = new Float64Array(N + 1); for (let i = 0; i < N; i++) { const t = a + ((i + 0.5) / N) * (b - a); c[i + 1] = c[i] + sst(a, a + rampA, t) * sst(b, b - rampB, t); }
  return (t) => { if (t <= a) return 0; if (t >= b) return 1; const q = ((t - a) / (b - a)) * N, i = Math.min(N - 1, Math.floor(q)); return (c[i] + (c[i + 1] - c[i]) * (q - i)) / c[N]; }; };

export const HIT = { press: 0.05, totality: 6.3, cut: 7.0, sun: 10.0, line: 18.0, ring: 20.0, gate: 25.0, net: 34.0, homes: 47, walk: 50.3, rest: 56, end: 60 };

// o: { end: [x, y, z] the rest pose (map), look: [x, y, z] what it looks at there, endFov, domeY(r), gate: { x, z }, sun: [planet dir] }
export function route4(o) {
  const H = HIT, SUN = G.V.nrm(o.sun), gateX = o.gate.x, E = o.end, endBear = Math.atan2(o.look[0] - E[0], -(o.look[2] - E[2])) / deg; // (the stage's look as a bearing)
  // ── the height in space: ln of the height over the plain falls at a rate that eases in from the press to 0.30/s by 6 s ──
  const H0 = 2.7e6 - PLAIN, r1 = 0.3, rIn = (t) => r1 * sst(0.5, 6, t);
  const lnHpT = (() => { const N = 6000, T = 30, c = new Float64Array(N + 1); for (let i = 0; i < N; i++) c[i + 1] = c[i] + rIn(((i + 0.5) / N) * T) * (T / N); return (t) => { const q = Math.min(N, Math.max(0, (t / T) * N)), i = Math.min(N - 1, Math.floor(q)); return Math.log(H0) - (c[i] + (c[i + 1] - c[i]) * (q - i)); }; })();
  const ySpace = (t) => Math.exp(lnHpT(t)) + PLAIN;
  const yG = o.gateY ?? 3000, D20 = o.ringDist ?? 58000, DT = 1 / 240;

  // ── the speed, one law from the arc to rest: ln(speed) a smooth curve through its values at 18, 20, 25, 34 and 50.3 (walking pace),
  // slowing a little at each landing, easing to rest by 56. Before 18 it is the height's (a steady pace over the plain, cOut). Its values
  // are solved for where the camera must be: the glass passed RG from the dome's middle at 34.0, the gate at 25.0, the ring D20 ahead at
  // 20.0, the Sun grazing the limb at 10.0 ──
  const RG = o.glassR ?? 1150, WALK = 1.4, SDT = 1 / 120;
  const Win = turnW(H.net, H.rest, 1.6, 3.0), dPsiIn = ((endBear - 270 + 540) % 360) - 180, psiIn = (t) => (270 + dPsiIn * Win(t)) * deg;
  const Wout = turnW(H.sun, H.line, 1.4, 1.6), dPsiOut = o.arc ?? 45, psiOut = (t) => (270 - dPsiOut * (1 - Wout(t))) * deg;
  const hp = (t) => Math.exp(lnHpT(t));
  let cOut = 0.9, v20 = 20000, v25 = 5000, v34 = 650;
  const law = () => { const v18 = cOut * hp(H.line), LV = mono([H.line, H.ring, H.gate, H.net, H.walk], [v18, v20, v25, v34, WALK].map(Math.log), -rIn(H.line), null);
    return (t) => (t < H.line ? cOut * hp(t) : Math.exp(LV(t)) * dip(t, H.ring, 0.2, 0.6) * dip(t, H.gate, 0.2, 0.55) * dip(t, H.homes, 0.18, 0.7) * (1 - sst(51, H.rest, t))); };
  // the way back from rest: [t, x, z] at each step, the heading's turns where they are, straight between
  const way = (V, dt = SDT, until = H.sun) => { let x = E[0], z = E[2]; const pts = []; for (let t = H.rest; t >= until - 1e-9; t -= dt) { pts.push([t, x, z]); const v = V(t), p = t > H.net ? psiIn(t) : t > H.line ? 270 * deg : psiOut(t); x -= Math.sin(p) * v * dt; z += Math.cos(p) * v * dt; } return pts.reverse(); };
  const xAt = (pts, t) => { const i = Math.min(pts.length - 1, Math.max(0, Math.round((t - pts[0][0]) / (pts[1][0] - pts[0][0])))); return pts[i]; };
  for (let it = 0; it < 5; it++) {
    v34 = bisect((v) => { v34 = v; const q = xAt(way(law(), SDT, H.net), H.net); return Math.hypot(q[1], q[2]) - RG; }, 50, 4000, 36);
    v25 = bisect((v) => { v25 = v; return xAt(way(law(), SDT, H.gate), H.gate)[1] - gateX; }, 500, 40000, 36);
    v20 = bisect((v) => { v20 = v; return xAt(way(law(), SDT, H.ring), H.ring)[1] - (gateX + D20); }, 2000, 120000, 36);
    cOut = bisect((c) => { cOut = c; const q = way(law(), SDT, H.sun)[0], P = G.toPlanet(q[1], ySpace(H.sun), q[2]); return G.overLimb(P, SUN, G.R + PLAIN); }, 0.2, 4, 36);
  }
  const V = law(), WAY = way(V, DT, H.sun), at34 = xAt(WAY, H.net), x34 = at34[1], zc = at34[2], y34 = o.domeY(Math.hypot(x34, zc));
  const B = [WAY[0][1], WAY[0][2]], vB = V(H.sun), psiB = psiOut(H.sun);
  // ── the height: in space the law above; from the gate to the glass one straight slope; 18 to 25 eased from the one onto the other;
  // inside, down to the eye's height at rest ──
  const kLine = (yG - y34) / (gateX - x34), lineY = (x) => y34 + (x - x34) * kLine, hp25 = yG - PLAIN, m25 = (-kLine * V(H.gate)) / hp25;
  const lnY = mono([H.line, H.gate], [lnHpT(H.line), Math.log(hp25)], -rIn(H.line), m25), y1825 = (t) => Math.exp(lnY(t)) + PLAIN;
  const yIn = mono([H.net, 37, 41, 44.5, H.homes, H.walk, H.rest], [y34, y34 * 0.5, 70, 38, 24, 12, E[1]].map(Math.log), (-kLine * v34) / y34, 0); // (leaving the glass on the outside slope's own descent)
  // [6.6, 10]: from over the point opposite the Sun (totality) to the arc's start, eased out of the hold; before it, the hold
  const Ap = G.fromPlanet(G.V.mul(SUN, -G.R)), A = [Ap.x, Ap.z], TA = 6.6, TB = H.sun, Th = TB - TA;
  const pre = (t) => { const u = Math.min(1, Math.max(0, (t - TA) / Th)), h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u, vx = Math.sin(psiB) * vB * Th, vz = -Math.cos(psiB) * vB * Th; return [A[0] + (B[0] - A[0]) * h01 + vx * h11, A[1] + (B[1] - A[1]) * h01 + vz * h11]; };
  const OUT = { cOut, v20, v25, v34 };

  // ── the whole path, tabulated at 240 Hz: the map's x, z, the height ──
  const T = H.end, n = Math.round(T / DT) + 1, X = new Float64Array(n), Z = new Float64Array(n), Y = new Float64Array(n);
  const lerpW = (t) => { const i = Math.min(WAY.length - 2, Math.max(0, Math.floor((t - WAY[0][0]) / DT))), a = WAY[i], b = WAY[i + 1], u = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0] || 1))); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  for (let i = 0; i < n; i++) { const t = i * DT; let x, z, y;
    if (t < TB) { [x, z] = pre(t); y = ySpace(t); }
    else if (t < H.rest) { const q = lerpW(t); x = q[0]; z = q[1]; y = t < H.line ? ySpace(t) : t < H.gate ? y1825(t) : t < H.net ? lineY(x) : Math.exp(yIn(t)); }
    else { x = E[0]; z = E[2]; y = E[1]; }
    X[i] = x; Z[i] = z; Y[i] = y; }
  const Pl = []; for (let i = 0; i < n; i++) Pl.push(G.toPlanet(X[i], Y[i], Z[i]));

  // ── the view: along the travel; in the eclipse straight down at the disc, its top toward where the Sun will break; tilted up to the
  // travel by 10.8 s; at the end onto the stage's look ──
  const { nrm, sub, dot, cross, mul, add } = G.V, gs = (arr, sig) => { const r = Math.ceil(sig * 3), w = []; for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * sig * sig))); return arr.map((_, i) => { let s = [0, 0, 0], ws = 0; for (let k = -r; k <= r; k++) { const j = Math.min(arr.length - 1, Math.max(0, i + k)); s = add(s, mul(arr[j], w[k + r])); ws += w[k + r]; } return mul(s, 1 / ws); }); };
  const vel = []; for (let i = 0; i < n; i++) { const a = Pl[Math.max(0, i - 1)], b = Pl[Math.min(n - 1, i + 1)]; vel.push(sub(b, a)); }
  const velS = gs(vel, 0.12 / DT), lookP = G.toPlanet(o.look[0], o.look[1], o.look[2]);
  const hA = (() => { const up = nrm(Pl[0]), d = sub(G.toPlanet(B[0], 0, B[1]), G.toPlanet(A[0], 0, A[1])); return nrm(sub(d, mul(up, dot(d, up)))); })();
  // (the frame's up from the same heading and tilt as its look, never from the look alone: looking straight down at the disc, up is the
  // way the camera will go, so the tilt up to the limb is a pure tilt, never a spin)
  // ue: the menu's own up at the press (setEclipseUp): the frame's top turned from it to the way the camera goes inside totality (5.8 to
  // 9.0 s), where the ring is round and a turn of the frame cannot be seen; before, it stays as the menu had it
  let Fs, U; const view = (ue) => { const F = [], Uu = [], Ups = [];
  for (let i = 0; i < n; i++) { const t = i * DT, up = nrm(Pl[i]), sp = Math.hypot(...velS[i]); let tr = sp > 1e-3 ? nrm(velS[i]) : null;
    let h = tr ? sub(tr, mul(up, dot(tr, up))) : null; h = h && Math.hypot(...h) > 0.02 ? nrm(h) : nrm(sub(hA, mul(up, dot(hA, up))));
    const pTr = tr ? Math.asin(Math.max(-1, Math.min(1, dot(tr, up)))) : 0, k = s5(H.cut, 10.8, t), p = -Math.PI / 2 + (pTr + Math.PI / 2) * k;
    if (ue && t < 9.0) { let a = sub(ue, mul(up, dot(ue, up))); if (Math.hypot(...a) > 1e-3) { a = nrm(a); const w = s5(5.8, 9.0, t), ang = Math.atan2(dot(cross(a, h), up), dot(a, h)) * w, c = Math.cos(ang), sn = Math.sin(ang); h = nrm(add(add(mul(a, c), mul(cross(up, a), sn)), mul(up, dot(up, a) * (1 - c)))); } }
    let f = add(mul(h, Math.cos(p)), mul(up, Math.sin(p))), u = add(mul(h, -Math.sin(p)), mul(up, Math.cos(p)));
    const e = s5(46, 51, t); if (e > 0) { f = nrm(add(mul(f, 1 - e), mul(nrm(sub(lookP, Pl[i])), e))); u = nrm(sub(up, mul(f, dot(up, f)))); }
    F.push(f); Uu.push(u); Ups.push(up); }
  Fs = gs(F, 0.2 / DT).map(nrm); const Us = gs(Uu, 0.2 / DT).map(nrm);
  // the bank: into the turn, a little of its rate (right turn, right side down), up to 5 degrees, smoothed
  const head = []; for (let i = 0; i < n; i++) head.push(Math.atan2(X[Math.min(n - 1, i + 1)] - X[Math.max(0, i - 1)], -(Z[Math.min(n - 1, i + 1)] - Z[Math.max(0, i - 1)])));
  const roll = new Float64Array(n); for (let i = 0; i < n; i++) { const t = i * DT; if (t < H.sun || t > H.rest) continue; let d = head[Math.min(n - 1, i + 1)] - head[Math.max(0, i - 1)]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; roll[i] = Math.max(-5, Math.min(5, (0.7 * d) / (2 * DT) / deg)) * deg * sst(H.sun, H.sun + 1.5, t) * sst(H.rest, H.rest - 2.5, t); }
  { const r = Math.ceil(0.4 / DT * 3), w = []; for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * (0.4 / DT) ** 2))); const src = Array.from(roll); for (let i = 0; i < n; i++) { let s = 0, ws = 0; for (let k = -r; k <= r; k++) { const j = i + k; if (j < 0 || j >= n) continue; s += src[j] * w[k + r]; ws += w[k + r]; } roll[i] = s / ws; } }
  U = []; for (let i = 0; i < n; i++) { const f = Fs[i]; let u0 = sub(Us[i], mul(f, dot(Us[i], f))); if (Math.hypot(...u0) < 1e-4) u0 = hA; u0 = nrm(u0); const r = nrm(cross(f, u0)), c = Math.cos(roll[i]), s = Math.sin(roll[i]); U.push(nrm(add(mul(u0, c), mul(r, s)))); }
  }; view(null);
  // the lens: the whole ring in the frame over the eclipse, then long down onto the plain, a little wider through the gate and the town
  const fovK = mono([10.5, H.line, H.ring, H.gate, H.net, 41, H.homes, H.rest], [50, 46, 44, 48, 54, 54, 52, o.endFov], 0, 0);
  const fovAt = (t) => { const ringFov = Math.min(80, Math.max(40, 2 * Math.asin(Math.min(1, 1.08 / (1 + Math.max(0, ySpace(t)) / G.R))) / deg * 1.18)), w = s5(H.cut + 0.2, 10.5, t); return t < H.cut + 0.2 ? ringFov : ringFov * (1 - w) + (t < 10.5 ? 50 : fovK(t)) * w; };

  const at = (t) => { const q = Math.min(n - 1, Math.max(0, t / DT)), i = Math.min(n - 2, Math.floor(q)), u = q - i; return [i, u]; };
  const L3 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  return {
    T, HIT: H, zc, x34, y34, ...OUT, B, A, kLine, gateY: yG,
    setEclipseUp(ue) { view(ue ? nrm(ue) : null); },
    // the camera at press-time t: planet frame (P metres, f, u), the map's place (x, y, z), the lens
    planet(t) { const [i, u] = at(t); return { P: L3(Pl[i], Pl[i + 1], u), f: nrm(L3(Fs[i], Fs[i + 1], u)), u: nrm(L3(U[i], U[i + 1], u)), fov: fovAt(t), map: [X[i] + (X[i + 1] - X[i]) * u, Y[i] + (Y[i + 1] - Y[i]) * u, Z[i] + (Z[i + 1] - Z[i]) * u] }; },
    // the same in the map frame the fall draws in (globe.js): where, which way, which way is up, the Sun there, the turn of the sky (town map
    // directions -> here), how fast
    local(t, out = {}) { const c = this.planet(t), [x, y, z] = c.map; out.x = x; out.y = y; out.z = z; out.dir = G.dirFromPlanet(c.f, x, z); out.up = G.dirFromPlanet(c.u, x, z); out.sun = G.dirFromPlanet(SUN, x, z);
      out.sky = [G.dirFromPlanet([1, 0, 0], x, z), G.dirFromPlanet([0, 1, 0], x, z), G.dirFromPlanet([0, 0, 1], x, z)]; out.fov = c.fov; out.P = c.P; out.sunUp = G.overLimb(c.P, SUN, G.R + PLAIN); const [i] = at(t); out.speed = Math.hypot(...velS[i]) / (2 * DT); return out; },
  };
}
