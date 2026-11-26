// A camera move worked out whole before it plays (2026-11-23, the user, of the first fall onto Tombaugh: "the camera work is abysmal it
// just jolts around with no clear cinematic path"). What it is made of:
//  · a path through points (a centripetal Catmull-Rom curve, read by its length, so its pace is the speed's and nothing else's);
//  · a speed that follows the height: ds/dt = rate(t) x height. The eye reads speed against what is under it, so a fall seen from
//    40 km and from 40 m sweeps the ground past at one steady rate; rate eases in from the opening still and brakes to a stop at the end;
//  · the view aimed where the path is going, eased toward what the shot is about (each aim a target with a weight over time), with
//    a pitch and a turn of its own where a shot wants one (the limb in the opening, the Sun in frame); aims, the biases and the lens are
//    functions of the time and of when the camera passes each point (times[i]), so a shot's beats can be timed to the path;
//  · banked into its turns, as a bird or a plane is;
//  · every channel smoothed (a Gaussian over time, so it doesn't lag), and the end matched exactly to the shot that takes over.
// Sampled at 120 Hz once, then read: the same move at any frame rate, in a still or in play. Any cutscene can use it; the fall onto
// Tombaugh is the first (js/webgpu/fall.js).
export function CamPath({ points, T, rate, height, hMin = 30, ahead = 1.4, aims = () => [], fov = () => 50, pitchBias = () => 0, yawBias = () => 0, look = null, endFov = null, endBlend = 0.6, bank = 0.16, smooth = 0.22, hz = 120 }) {
  const THREE = window.THREE, V = THREE.Vector3;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)), false, 'centripetal');
  const NS = 8000, pts = curve.getSpacedPoints(NS), L = curve.getLength();
  const at = (s, out = new V()) => { const u = Math.min(NS, Math.max(0, (s / L) * NS)), i = Math.min(NS - 1, Math.floor(u)); return out.copy(pts[i]).lerp(pts[i + 1], u - i); };
  // where each point of the path is along it (the nearest place on the curve), for timing the shot's beats
  const sOfPoint = points.map((p) => { const q = new V(...p); let best = 0, bd = Infinity; for (let i = 0; i <= NS; i++) { const d = pts[i].distanceToSquared(q); if (d < bd) { bd = d; best = i; } } return (best / NS) * L; });

  // the speed: ds/dt = k rate(t) max(hMin, height), with k found so the path ends exactly at T
  const DT = 1 / 480, steps = Math.ceil(T / DT), p = new V();
  const run = (k, keep) => { let s = 0; for (let i = 0; i < steps; i++) { if (keep) keep[i] = s; at(Math.min(s, L), p); s += k * rate(i * DT) * Math.max(hMin, height(p)) * DT; } if (keep) keep[steps] = s; return s; };
  let lo = 0, hi = 1; while (run(hi) < L && hi < 1e9) hi *= 2;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (run(mid) < L) lo = mid; else hi = mid; }
  const S = new Float64Array(steps + 1); run((lo + hi) / 2, S); const sc = L / S[steps]; for (let i = 0; i <= steps; i++) S[i] = Math.min(L, S[i] * sc);
  const sAt = (t) => { const u = Math.min(steps, Math.max(0, t / DT)), i = Math.min(steps - 1, Math.floor(u)); return S[i] + (S[i + 1] - S[i]) * (u - i); };
  const timeAtS = (s) => { let a = 0, b = steps; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] < s) a = m; else b = m; } return b * DT; };
  const times = sOfPoint.map(timeAtS); // when the camera passes each of the points

  // the samples: where, which way, how wide, how banked
  const n = Math.ceil(T * hz) + 1, pos = [], dir = [], fv = new Float64Array(n), roll = new Float64Array(n), spd = new Float64Array(n), tmp = new V(), q = new V();
  const aimList = aims({ times, T });
  for (let i = 0; i < n; i++) {
    const t = Math.min(T, i / hz), s = sAt(t), here = at(s, new V()); pos.push(here);
    spd[i] = (sAt(Math.min(T, t + 0.01)) - sAt(Math.max(0, t - 0.01))) / (Math.min(T, t + 0.01) - Math.max(0, t - 0.01) || 1);
    // where the path is going: a point ahead, further the higher we are
    const D = Math.min(30000, Math.max(25, ahead * Math.max(hMin, height(here))));
    let a; if (s + D <= L) a = at(s + D, tmp).sub(here); else if (look) a = q.set(...look).sub(here); else a = at(L, tmp).sub(at(L - 5, q));
    if (a.lengthSq() < 1e-6) a = dir.length ? dir[dir.length - 1].clone() : new V(0, 0, -1);
    const d = a.clone().normalize(); let wsum = 0; const blend = new V();
    // (an aim lets go of what swings far off the line of travel, as an operator lets a passing thing leave the frame: no whip after it)
    for (const A of aimList) { let w = A.w(t); if (w <= 0) continue; const to = q.set(...A.at).sub(here).normalize(), off = Math.acos(Math.max(-1, Math.min(1, to.dot(d)))) / (Math.PI / 180), [c0, c1] = A.cone || [28, 55];
      w *= 1 - Math.min(1, Math.max(0, (off - c0) / (c1 - c0))) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (off - c0) / (c1 - c0)))); if (w <= 0) continue; wsum += w; blend.addScaledVector(to, w); }
    if (wsum > 1) blend.multiplyScalar(1 / wsum);
    d.multiplyScalar(Math.max(0, 1 - wsum)).add(blend).normalize();
    // a turn and a tilt of the shot's own
    let yaw = Math.atan2(d.x, -d.z), pit = Math.asin(Math.max(-1, Math.min(1, d.y)));
    yaw += yawBias(t, times); pit = Math.max(-1.5, Math.min(1.5, pit + pitchBias(t, times)));
    dir.push(new V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)));
    fv[i] = fov(t, times);
  }
  // smoothed: a Gaussian over time, each sample the weighted mean of its neighbours (no lag, no overshoot)
  const gauss = (arr, sigma, get, set) => { const r = Math.ceil(sigma * 3), w = []; for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * sigma * sigma))); const src = arr.map(get);
    for (let i = 0; i < arr.length; i++) { let acc = null, ws = 0; for (let k = -r; k <= r; k++) { const j = Math.min(arr.length - 1, Math.max(0, i + k)), v = src[j], wk = w[k + r]; acc = acc === null ? (typeof v === 'number' ? v * wk : v.clone().multiplyScalar(wk)) : typeof v === 'number' ? acc + v * wk : acc.addScaledVector(v, wk); ws += wk; } set(arr, i, typeof acc === 'number' ? acc / ws : acc.multiplyScalar(1 / ws)); } };
  gauss(dir, smooth * hz, (v) => v, (a, i, v) => { a[i] = v.normalize(); });
  const fvArr = Array.from(fv); gauss(fvArr, 0.3 * hz, (v) => v, (a, i, v) => { a[i] = v; });
  // the end: the shot that takes over, matched exactly (the view onto its target, its field of view)
  const tEnd0 = T - endBlend;
  for (let i = 0; i < n; i++) { const t = i / hz; if (t < tEnd0) continue; const u = Math.min(1, (t - tEnd0) / endBlend), e = u * u * (3 - 2 * u);
    if (look) dir[i].lerp(q.set(...look).sub(pos[i]).normalize(), e).normalize(); if (endFov != null) fvArr[i] += (endFov() - fvArr[i]) * e; }
  // banked into the turns: the heading's turn rate, a little of it as roll (right turn, right wing down), smoothed, level at the end
  for (let i = 0; i < n; i++) { const a = dir[Math.max(0, i - 1)], b = dir[Math.min(n - 1, i + 1)], cross = a.z * b.x - a.x * b.z, dot = a.x * b.x + a.z * b.z, horiz = Math.hypot(a.x, a.z) * Math.hypot(b.x, b.z);
    const turn = horiz > 1e-4 ? Math.atan2(cross, dot) / (2 / hz) : 0; roll[i] = Math.max(-0.13, Math.min(0.13, turn * bank)) * Math.min(1, Math.max(0, (T - i / hz) / 1.2)); }
  const rollArr = Array.from(roll); gauss(rollArr, 0.3 * hz, (v) => v, (a, i, v) => { a[i] = v; });

  const P = {
    T, L, times, points,
    // the camera at time t: position, direction (unit), vertical field of view (degrees), roll (radians), speed (m/s)
    sample(t, out = {}) {
      const u = Math.min(n - 1, Math.max(0, t * hz)), i = Math.min(n - 2, Math.floor(u)), f = u - i;
      out.pos = (out.pos || new V()).copy(pos[i]).lerp(pos[i + 1], f); out.dir = (out.dir || new V()).copy(dir[i]).lerp(dir[i + 1], f).normalize();
      out.fov = fvArr[i] + (fvArr[i + 1] - fvArr[i]) * f; out.roll = rollArr[i] + (rollArr[i + 1] - rollArr[i]) * f; out.speed = spd[i] + (spd[i + 1] - spd[i]) * f; return out;
    },
    // how hard the view turns: its fastest turn (°/s) and its hardest change of turn (°/s²), for a check
    stats() {
      let w = 0, wt = 0, wd = 0, wdt = 0, prev = 0; for (let i = 1; i < n - 1; i++) { const r = dir[i - 1].angleTo(dir[i + 1]) / (2 / hz) * (180 / Math.PI); if (r > w) { w = r; wt = i / hz; } if (i > 1 && Math.abs(r - prev) * hz > wd) { wd = Math.abs(r - prev) * hz; wdt = i / hz; } prev = r; }
      let a = 0, at2 = 0; for (let i = 1; i < n - 1; i++) { const x = Math.abs(spd[i + 1] - spd[i - 1]) / (2 / hz) / Math.max(1, spd[i]); if (x > a) { a = x; at2 = i / hz; } }
      const prof = []; for (let k = 0; k <= Math.floor(T); k++) { let m = 0; for (let i = Math.max(1, k * hz); i < Math.min(n - 1, (k + 1) * hz); i++) m = Math.max(m, dir[i - 1].angleTo(dir[i + 1]) / (2 / hz) * (180 / Math.PI)); prof.push(Math.round(m)); }
      return { turn: +w.toFixed(1), at: +wt.toFixed(2), turnChange: +wd.toFixed(1), changeAt: +wdt.toFixed(2), accelRel: +a.toFixed(2), accelAt: +at2.toFixed(2), perSecond: prof.join(' '), length: Math.round(L) };
    },
  };
  return P;
}

// A camera move set by its landings (2026-11-26, the fall's new law: one continuous move that lands on composed pictures on the music's
// beats, holds or nearly holds, and falls on; the height falling by a steady ratio, so the speed reads the same from 100 km to 5 m). Each
// key: t (s), p (where the camera is), look (what it looks at), fov. Between keys every channel is a monotone cubic (it never overshoots;
// two keys close together with little between them are a near-hold). The height is interpolated as ln(height above the ground under it),
// so it falls by a ratio, not by metres. The view is smoothed over time (a Gaussian, no lag). ground(x, z): the ground's height there.
// Same interface as CamPath: sample(t) -> { pos, dir, fov, roll, speed }, T, times.
export function KeyPath({ keys, ground = () => 0, smooth = 0.6, hz = 120 }) {
  const THREE = window.THREE, V = THREE.Vector3, ts = keys.map((k) => k.t), T = ts[ts.length - 1] - ts[0], t0 = ts[0];
  const mono = (ys) => { const n = ts.length, d = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(1e-6, ts[i + 1] - ts[i]));
    m[0] = d[0]; m[n - 1] = 0; /* (it comes to rest) */ for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (ts[i + 1] - ts[i - 1])) / ((2 * ts[i + 1] - ts[i] - ts[i - 1]) / d[i - 1] + (ts[i + 1] + ts[i] - 2 * ts[i - 1]) / d[i]);
    return (t) => { if (t <= ts[0]) return ys[0] + m[0] * (t - ts[0]); if (t >= ts[n - 1]) return ys[n - 1]; let i = 0; while (t > ts[i + 1]) i++;
      const h = ts[i + 1] - ts[i], s = (t - ts[i]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1]; }; };
  const X = mono(keys.map((k) => k.p[0])), Z = mono(keys.map((k) => k.p[2])), LH = mono(keys.map((k) => Math.log(Math.max(0.5, k.p[1] - ground(k.p[0], k.p[2])))));
  const LX = mono(keys.map((k) => k.look[0])), LY = mono(keys.map((k) => k.look[1])), LZ = mono(keys.map((k) => k.look[2])), F = mono(keys.map((k) => k.fov));
  const at = (t, out = new V()) => { const x = X(t), z = Z(t); return out.set(x, ground(x, z) + Math.exp(LH(t)), z); };
  const n = Math.ceil(T * hz) + 1, pos = [], dir = [], fv = [], spd = [];
  for (let i = 0; i < n; i++) { const t = t0 + Math.min(T, i / hz), p = at(t); pos.push(p); dir.push(new V(LX(t), LY(t), LZ(t)).sub(p).normalize()); fv.push(F(t)); }
  for (let i = 0; i < n; i++) spd.push(pos[Math.min(n - 1, i + 1)].distanceTo(pos[Math.max(0, i - 1)]) / ((Math.min(n - 1, i + 1) - Math.max(0, i - 1)) / hz || 1));
  const r = Math.ceil(smooth * hz * 3), w = []; for (let k = -r; k <= r; k++) w.push(Math.exp(-(k * k) / (2 * (smooth * hz) ** 2)));
  const src = dir.map((d) => d.clone()); for (let i = 0; i < n; i++) { const a = new V(); for (let k = -r; k <= r; k++) a.addScaledVector(src[Math.min(n - 1, Math.max(0, i + k))], w[k + r]); dir[i] = a.normalize(); }
  return {
    T, times: ts.map((t) => t - t0), keys,
    sample(t, out = {}) { const u = Math.min(n - 1, Math.max(0, t * hz)), i = Math.min(n - 2, Math.floor(u)), f = u - i;
      out.pos = (out.pos || new V()).copy(pos[i]).lerp(pos[i + 1], f); out.dir = (out.dir || new V()).copy(dir[i]).lerp(dir[i + 1], f).normalize();
      out.fov = fv[i] + (fv[i + 1] - fv[i]) * f; out.roll = 0; out.speed = spd[i] + (spd[i + 1] - spd[i]) * f; return out; },
    stats() { return { length: Math.round(pos.reduce((a, p, i) => a + (i ? p.distanceTo(pos[i - 1]) : 0), 0)) }; },
  };
}
