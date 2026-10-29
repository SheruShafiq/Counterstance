// The proposed fix for Pod Row's frame, measured: the solo stand-in (Story.scene.mate, a Kid with a full hero body) rebuilt only while the
// camera can see it (its pose still animated and solved every frame); its ms a frame over the same 10 s walk, now and with the skip.
//   node dev/tools/run.mjs dev/scenarios/standin-cull.js --size 852x393
await import('/dev/drive.js'); Settings.v.partner = false; Settings.set('touchMode', 1); Touch.apply(); R.resize(); HUD.resize(); Settings.set('hero', 'vee'); Player.setHero('vee', true);
const gl = R.renderer.getContext(), med = (a) => { const s = a.slice().sort((x, y) => x - y); return +s[s.length >> 1].toFixed(2); };
const fr = new THREE.Frustum(), M = new THREE.Matrix4(), sph = new THREE.Sphere(), c = new THREE.Vector3();
const seen = (k) => { R.camera.updateMatrixWorld(); M.multiplyMatrices(R.camera.projectionMatrix, R.camera.matrixWorldInverse); fr.setFromProjectionMatrix(M); sph.set(c.set(k.x, (k.y || 0) + 0.9 * (k.scale || 1), k.z), 1.2 * (k.scale || 1)); return fr.intersectsSphere(sph); };
const walk = (cull, gpu) => { Campaign.start({ v: 1, place: 'podrow', stage: 0, clock: 88200, explore: false, serial: 0 }); __run(0.3); const K = Story.scene.mate, u0 = K.update;
  if (cull) K.update = function (dt) { this.time += dt; this.anim.update(dt, this); solveRig(this, this.J); if (seen(this)) this.fig.update(this.J, this); else this.fig.lastPos = null; }; // (the proposed change: the body only rebuilt when it can be seen)
  let kt = 0; const ku = K.update; K.update = function (dt) { const q = performance.now(); try { return ku.call(this, dt); } finally { kt += performance.now() - q; } };
  const render = R.render; R.render = () => {}; hold('KeyW', true); __run(10); hold('KeyW', false); R.render = render; K.update = u0; return +(kt / 600).toFixed(3); };
const now = [], cull = []; for (let r = 0; r < 4; r++) { now.push(walk(false)); cull.push(walk(true)); }
return { standInMsPerFrame: { now: med(now), cull: med(cull) }, now, cull };
