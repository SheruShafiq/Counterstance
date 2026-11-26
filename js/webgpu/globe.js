// Pluto as one world for the camera (minute one, round four, 2026-11-26): the title's globe and the fall's ground are the same planet, so
// a camera can be handed from one to the other at any height. Two frames, plain maths, no three.js (the checks in dev/tools read it too):
//  · the planet frame: metres, Pluto's centre at the origin, its axes the town's (x east, y up, z south at Tombaugh), so the town is
//    (0, R, 0) and the Sun is pluto.js's SUN (bearing 225, 8 degrees up) as a fixed direction. The title's globe turns into it by the
//    town's basis (js/title.js); a camera's whole move can be written in it, from 2,700 km up to the street;
//  · the map frame the fall draws in (js/webgpu/pluto.js): metres, x east, y the height over the town's datum, z south, the world curved
//    round the camera's foot. A point's map x, z is its foot's place on the azimuthal equidistant map round the town (its distance along
//    the ground and its bearing from the town); a direction is written in the frame carried from the town along that great circle, so at
//    the town the two frames agree, and far off the Sun, the ground and the horizon stay where they truly are round the camera.
export const R = 1188000;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// the foot of a map point (x, z) on the unit sphere, and the frame there: up, the radial direction (away from the town along the great
// circle) and the transverse one, each paired with the map direction it stands for
export function foot(x, z) {
  const rho = Math.hypot(x, z), th = rho / R;
  if (rho < 1e-6) return { up: [0, 1, 0], rad: [1, 0, 0], tr: [0, 0, 1], u: [1, 0], w: [0, 1], th: 0 };
  const ux = x / rho, uz = z / rho, c = Math.cos(th), s = Math.sin(th);
  return { up: [s * ux, c, s * uz], rad: [c * ux, -s, c * uz], tr: [-uz, 0, ux], u: [ux, uz], w: [-uz, ux], th };
}
// map point (x, height, z) -> planet frame
export function toPlanet(x, y, z) { const f = foot(x, z), r = R + y; return [f.up[0] * r, f.up[1] * r, f.up[2] * r]; }
// a map direction at map point (x, z) -> planet frame
export function dirToPlanet(d, x, z) {
  const f = foot(x, z), r = d[0] * f.u[0] + d[2] * f.u[1], q = d[0] * f.w[0] + d[2] * f.w[1];
  return [r * f.rad[0] + q * f.tr[0] + d[1] * f.up[0], r * f.rad[1] + q * f.tr[1] + d[1] * f.up[1], r * f.rad[2] + q * f.tr[2] + d[1] * f.up[2]];
}
// planet frame point -> { x, z, alt } (alt over the sphere of radius R, the town's datum)
export function fromPlanet(P) {
  const r = len(P), n = [P[0] / r, P[1] / r, P[2] / r], th = Math.acos(Math.max(-1, Math.min(1, n[1]))), h = Math.hypot(n[0], n[2]);
  if (h < 1e-12) return { x: 0, z: 0, alt: r - R };
  return { x: R * th * (n[0] / h), z: R * th * (n[2] / h), alt: r - R };
}
// a planet direction -> the map direction at map point (x, z)
export function dirFromPlanet(v, x, z) {
  const f = foot(x, z), r = dot(v, f.rad), q = dot(v, f.tr), b = dot(v, f.up);
  return [r * f.u[0] + q * f.w[0], b, r * f.u[1] + q * f.w[1]];
}
// how far above the limb a direction from a point is (radians; negative: it meets the ground). sphere: the ground's radius
export function overLimb(P, d, sphere = R) { const r = len(P), dn = nrm(d), dip = Math.acos(Math.min(1, sphere / r)); return Math.asin(Math.max(-1, Math.min(1, dot(dn, P) / r))) + dip; }
export const V = { dot, len, nrm, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k] };
