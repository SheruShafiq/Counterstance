// Film scene (dev/tools/anim-film.mjs): Clyde's PULL on a ronin 7 m out, frame by frame. The aim in the hang is scripted onto the body
// in the air (a player's mouse following it); --arg shots=N clicks N times in the hang, --arg d=metres sets the distance.
//   node dev/tools/anim-film.mjs dev/film/pull.js --cams side,front,game --fps 30
const V = (j) => [j.x, j.y, j.z];
window.FilmScene = {
  async setup(A) {
    Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
    const P = Player; Player.setHero('clyde', true); place(-95, 7, 0); __run(0.5);
    this.d = A.d || 7; this.gather = A.gather || 0.5; this.shots = A.shots ?? 3; this.type = A.type || 'ronin';
    this.e = Enemies.spawn(this.type, P.x, P.z - this.d, { spawn: 'none' }); this.e.cooldown = 99; this.e.guards = () => false; this.e.think = () => {}; this.e.hp = this.e.maxHp = A.hp || 400; __run(0.6);
    // a key light from the film camera's side, so the bodies read (dev only: the playground at night is near black)
    if (!window.__filmLight) { const L = new THREE.DirectionalLight('#ffffff', A.light ?? 40); L.position.set(P.x + 6, P.y + 5, P.z + 2); L.target.position.set(P.x, P.y + 1, P.z - this.d / 2); R.scene.add(L, L.target); window.__filmLight = L; }
    // the player's aim, scripted: on the body in the air (or the target) once the Counter's going
    const aimRay = Gun.aimRay.bind(Gun), S = this; Gun.aimRay = function (P) { const e = S.e; if (P.pull && e) { if (e.alive) { const c = e.center; S.last = { e, x: c[0], y: c[1], z: c[2], dist: Math.hypot(c[0] - P.x, c[2] - P.z) }; } if (S.last) return (P.gun.aimHit = { ...S.last, e: e.alive ? e : null }); } return aimRay(P); }; // (dead: the aim stays where it was)
    // --arg clay=1: the playblast look: his body in plain shading by its surface's turn (form and silhouette read at a glance, whatever the
    // night's light), the gun solid orange, the one he hits grey. Swapped every frame (the bodies make meshes as they go)
    // (swapped only for the still and put back: the hero's render sets his own materials' rim and flash, and throws on any other)
    if (A.clay) { const N = new THREE.MeshLambertMaterial({ color: '#d6d2ca' }), G = new THREE.MeshBasicMaterial({ color: '#ff8a1a' }), E = new THREE.MeshLambertMaterial({ color: '#9a7a78' }), S = this;
      R.scene.add(new THREE.HemisphereLight('#ffffff', '#505058', 6));
      this.preStill = () => { const kept = []; const f = Player.fig; const guns = new Set(); for (const k in (f.guns || {})) if (f.guns[k].visible) f.guns[k].traverse((o) => guns.add(o));
        f.group.traverse((o) => { if (o.isMesh) { kept.push([o, o.material]); o.material = guns.has(o) ? G : N; } });
        const ef = S.e && S.e.fig; if (ef) ef.group.traverse((o) => { if (o.isMesh) { kept.push([o, o.material]); o.material = E; } });
        S.kept = kept; };
      this.postStill = () => { for (const [o, m] of S.kept || []) o.material = m; S.kept = null; }; }
    if (A.nofx) { FX.impactFrame = () => {}; FX.screenFlash = () => {}; } // (--arg nofx=1: the pose without the frame's flashes over it)
    Combat.debt = A.debt || 14; P.yaw = Math.PI; this.clicks = 0;
    this.x0 = P.x; this.z0 = P.z;
  },
  step(i, dt) {
    const P = Player;
    if ((!P.pull || P.pull.phase === 'hang') && this.e.alive) { const c = this.e.center, o = R.camera.position, dx = c[0] - o.x, dz = c[2] - o.z; Cam.yaw = Math.atan2(-dx, -dz); Cam.pitch = -Math.atan2(c[1] - o.y, Math.hypot(dx, dz)) + 0.12; } // (the player's aim: the crosshair on them)
    if (i === 2) hold('KeyE', true); // the charge, as a player holds it (--arg gather=s), then let go
    if (i === 2 + Math.round((this.gather || 0.5) * 60)) hold('KeyE', false);
    if (P.pull && P.pull.phase === 'hang' && this.clicks < this.shots && P.pull.cool <= 0 && P.pull.hangT > 0.18 + this.clicks * 0.12) { tap('Mouse0'); this.clicks++; }
    // a frame of film is dt of real time: in bullet time the world gets dt × its pace and he gets dt (his own clock)
    __run(dt);
    const S = P.pull; return { label: S ? `${S.phase} τ=${(S.tau ?? 0).toFixed(3)} sh=${S.shells}` : P.state, done: i > 6 && !P.pull && P.state === 'free' && i > 40 };
  },
  // side: square to the swing, from his right, framing him and the blow (2.5 m wide at him); front: from in front and to his left, as the
  // one he hits sees it; wide: the whole flight, the hook to the top of the throw
  cams() { const x = this.x0, z = this.z0 - 0.55, y = Player.y; return { side: { pos: [x + 4.6, y + 1.2, z], look: [x, y + 1.05, z], fov: 30 }, front: { pos: [x - 4.2, y + 1.5, z - 1.6], look: [x, y + 1.15, z - 0.2], fov: 34 }, wide: { pos: [x + 9, y + 2.4, this.z0 - this.d / 2], look: [x, y + 1.8, this.z0 - this.d / 2], fov: 50 } }; },
  // the joints as drawn (the Embodied layer's, embodied.js, when it's on: what's on screen is what's judged), and the gameplay muzzle beside them
  tracks() { const J = Embodied.joints(Player), G = Player.J, h = J.haR, d = J.bDir, f = J.faceF; return { gaze: [J.head.x + f.x * 0.35, J.head.y + f.y * 0.35, J.head.z + f.z * 0.35], butt: [h.x - d.x * 0.3, h.y - d.y * 0.3, h.z - d.z * 0.3], muzzle: [h.x + d.x * 0.6, h.y + d.y * 0.6, h.z + d.z * 0.6], haR: V(J.haR), haL: V(J.haL), head: V(J.head), hip: V(J.hip), ftR: V(J.ftR), ftL: V(J.ftL), gMuz: [G.haR.x + G.bDir.x * 0.6, G.haR.y + G.bDir.y * 0.6, G.haR.z + G.bDir.z * 0.6] }; },
};
