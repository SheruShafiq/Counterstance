// The body blur while only the camera moves (2026-10-06, the user: "What's that weird translucent, white block I keep seeing on both
// characters everytime I move the camera even the slightest bit"). The hero stands still; the camera orbits a little each frame; the
// blur's copies drawn are counted and the frame captured, against the same with the camera still and with the hero swinging.
//   node dev/tools/run.mjs dev/scenarios/blur-orbit.js [--arg hero=vee|clyde]
const P = Player, out = {};
Settings.set('bodyBlur', 1); Settings.set('objectBlur', 1); Settings.set('motionFx', 1);
Game.startPlayground(9); __run(0.4); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
window.__cells = [];
for (const hero of (ARGS.hero ? [ARGS.hero] : ['vee', 'clyde'])) {
  P.setHero(hero, true); place(-95, 7, 0); __run(1.0);
  const look = () => { MotionBlur.sync && 0; return { dark: MotionBlur.dark ? MotionBlur.dark.m.count : 0, glow: MotionBlur.glow ? MotionBlur.glow.m.count : 0 }; };
  __run(0.3); out[hero + ' still'] = look(); __cell(`${hero} camera still`, P.x, P.y + 1.0, P.z, 360);
  let n = 0; __run(0.25, () => { Cam.yaw += (ARGS.rate || 0.052); n++; }); out[hero + ' orbit'] = look(); __cell(`${hero} camera orbiting`, P.x, P.y + 1.0, P.z, 360);
  tap('Mouse0'); __run(0.12); out[hero + ' swing'] = look(); __cell(`${hero} attacking, camera still`, P.x, P.y + 1.0, P.z, 360);
  __run(1.0); tap('Space'); __run(0.35); tap('Space'); let mx = 0; __run(0.3, () => { mx = Math.max(mx, MotionBlur.dark ? MotionBlur.dark.m.count : 0); }); out[hero + ' somersault (most copies in a frame)'] = mx; __cell(`${hero} double jump`, P.x, P.y + 1.0, P.z, 360);
  __run(1.5);
}
await __sheet('blur_orbit', 4);
return out;
