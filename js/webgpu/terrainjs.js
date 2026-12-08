// The ground's height round Tombaugh on the CPU, for a camera's route and its check (dev/tools/camcheck.mjs): pluto.js terrain()'s
// height, the parts a lens can meet (the shore's slope, its peaks and their crags, the pass through them, the town's plateau), the same
// maths and hash in doubles. Map frame (js/webgpu/pluto.js): metres, x east, z south, y the height over the town's datum. ?fall=2 only.
export const PLAIN = -2500;
const fract = (x) => x - Math.floor(x);
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const shoreX = (z) => 2000 + 250 * Math.sin(z / 2900 + 0.4) + 120 * Math.sin(z / 1100 + 2);
function h22(px, py) { let a = fract(px * 0.1031), b = fract(py * 0.103), c = fract(px * 0.0973); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return [fract((a + b) * c), fract((a + c) * b)]; }
function vn(px, py) { const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = h22(ix, iy)[0], b = h22(ix + 1, iy)[0], c = h22(ix, iy + 1)[0], d = h22(ix + 1, iy + 1)[0]; return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy; }
const ridge = (x, y) => 1 - Math.abs(vn(x, y) * 2 - 1);
// the pass (round four): the way up from the plain to the town through the shore's peaks, along the line from the gate to the glass. Its
// floor is the slope itself (no peak in it); its walls the peaks either side, kept standing. z0: the line's z; half: the floor's half width
export const PASS = { z0: 0, half: 650, wall: 1500, x0: 1400, x1: 7600,
  // its walls: peaks either side of the way, their tops over the camera's line (map x, offset from the line in z, the top's height over
  // the datum, the foot's radius)
  peaks: [[2700, 2100, 1500, 1300], [2950, -2300, 1750, 1400], [3900, 2450, 2150, 1500], [4200, -2050, 1900, 1400], [5150, 2250, 2300, 1550], [5450, -2600, 2450, 1600], [6400, 2500, 1950, 1450], [6650, -2200, 2050, 1500]] };
// the walls' height at a point (over the datum, before the base slope is added back: a peak's height over the base there)
export function passPeaks(x, z, P = PASS) { let h = 0; for (const [px, dz, top, rad] of P.peaks) { const dx = x - px, dzz = z - (P.z0 + dz), r = Math.hypot(dx, dzz) / rad; if (r >= 1) continue;
  const base = PLAIN * sst(0, 4000, px - shoreX(P.z0 + dz)), H = top - base, k = Math.pow(1 - r, 1.25) * (1 + 0.25 * (dx / rad) * 0.5 - 0.1 * (dzz / rad)); h = Math.max(h, H * k); } return h; }
export function passK(x, z, P = PASS) { return sst(P.half, P.wall, Math.abs(z - P.z0)) * 1 + (1 - sst(P.x0 - 600, P.x0, x) * sst(P.x1, P.x1 - 600, x)); }
export function blocks(x, z) { return blocksRaw(x, z, true); }
export function blocksRaw(x, z, pass = false) {
  const qx = x / 3000, qz = z / 3000, ix = Math.floor(qx), iz = Math.floor(qz), fx = qx - ix, fz = qz - iz; let out = 0;
  for (let gy = -1; gy <= 1; gy++) for (let gx = -1; gx <= 1; gx++) {
    const cx = ix + gx, cz = iz + gy, o = h22(cx, cz), hh = h22(cx + 17.3, cz + 17.3), rx0 = fx - gx - (o[0] * 0.7 + 0.15), rz0 = fz - gy - (o[1] * 0.7 + 0.15), th = o[0] * 6.283, cs = Math.cos(th), sn = Math.sin(th);
    const rx = rx0 * cs - rz0 * sn, ry = rx0 * sn + rz0 * cs, d = Math.max(Math.abs(rx) * (o[1] * 0.6 + 0.8), Math.abs(ry)), H = hh[0] > 0.25 ? hh[1] * hh[1] * 2700 + 300 : 0;
    const top = H * Math.pow(Math.min(1, Math.max(0, (0.56 - d) / 0.5)), 0.9) * (rx * 0.5 + ry * 0.3 + 1), apron = H * 0.18 * sst(0.7, 0.42, Math.hypot(rx0, rz0));
    out = Math.max(out, top, apron);
  }
  return pass ? Math.max(out * Math.min(1, passK(x, z)), passPeaks(x, z)) : out;
}
// the height of the ground (the lod of a lens close to it: crags and all)
export function heightAt(x, z, pass = true) {
  const r = Math.hypot(x, z);
  const e = x - shoreX(z), w = pass ? 1 - sst(PASS.half, PASS.wall * 1.6, Math.abs(z - PASS.z0)) : 0, base = (sst(0, 4000, e) * (1 - w) + sst(0, 8000, e) * w) * PLAIN; let bl = 0; // (along the pass a graded way up, twice as long)
  if (e > -400 && e < 6800) { const b0 = (pass ? blocks(x, z) : blocksRaw(x, z)) * sst(-400, 700, e) * sst(6800, 3800, e); bl = b0 + (ridge(x / 520, z / 520) - 0.5) * Math.min(b0 * 0.35, 600) + (ridge(x / 160, z / 160) - 0.5) * Math.min(b0 * 0.08, 120); }
  return base + bl * (1 - sst(1900, 1650, r)); // (flat round the town)
}
