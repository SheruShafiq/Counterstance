// Film scene (dev/tools/anim-film.mjs): any of a hero's moves as the game plays it, for the animation pass over both heroes (2026-11-26).
//   node dev/tools/anim-film.mjs dev/film/move.js --arg hero=clyde --arg move=parry:medium:0 --arg limbN=1 --cams side,front --marks
// move:
//   parry:<cls>:<dy>[:<n>]  a blow of that class (light, medium, heavy, shell, bolt, wave) at dy m above his chest, from the ronin ahead,
//                           through the game's own Player.onParry (the hero's pick, the push back, the strain); n blows 0.25 s apart
//   keys:<k>@<frame>,...    keys tapped on those frames (Mouse0 the attack, KeyZ Clyde's kick, Space, ShiftLeft ...); <k>@<f>-<t> held f to t
//   clip:<name>             the clip played straight onto him, standing (a pose the game reaches some other way: a landing, a death)
// The feet's slip on the ground in the world: node dev/tools/feet-slip.mjs <out>/data.json
const V = (j) => [j.x, j.y, j.z];
window.FilmScene = {
  async setup(A) {
    Game.startPlayground(9); __run(0.6); for (const q of Enemies.list) q.alive = false; Enemies.list.length = 0;
    const P = Player; Player.setHero(A.hero || 'clyde', true); place(-95, 7, 0); __run(0.5);
    this.A = A; this.d = A.d || 2.2;
    this.e = Enemies.spawn(A.foe || 'ronin', P.x, P.z - this.d, { spawn: 'none' }); this.e.cooldown = 99; this.e.guards = () => false; this.e.think = () => {}; this.e.hp = this.e.maxHp = 999; __run(0.6);
    if (!window.__filmLight) { const L = new THREE.DirectionalLight('#ffffff', A.light ?? 40); L.position.set(P.x + 6, P.y + 5, P.z + 2); L.target.position.set(P.x, P.y + 1, P.z - 1); R.scene.add(L, L.target); window.__filmLight = L; }
    if (A.clay) { const N = new THREE.MeshLambertMaterial({ color: '#d6d2ca' }), E = new THREE.MeshLambertMaterial({ color: '#9a7a78' }), S = this;
      R.scene.add(new THREE.HemisphereLight('#ffffff', '#505058', 6));
      this.preStill = () => { const kept = []; Player.fig.group.traverse((o) => { if (o.isMesh && o !== Player.fig.shadow) { kept.push([o, o.material]); o.material = N; } }); const ef = S.e && S.e.fig; if (ef) ef.group.traverse((o) => { if (o.isMesh && o !== ef.shadow) { kept.push([o, o.material]); o.material = E; } }); S.kept = kept; };
      this.postStill = () => { for (const [o, m] of S.kept || []) o.material = m; S.kept = null; }; }
    if (A.nofx) { FX.impactFrame = () => {}; FX.screenFlash = () => {}; }
    if (A.feet) Variant.set('feetStep', A.feet); // (--arg feet=A: as keyed, the before)
    if (A.dump) { const an = P.anim, play = an.play.bind(an); an.play = (c, sp) => { if (!window.__dumpAt) window.__dumpAt = JSON.stringify({ pose: an.pose, vel: an.vel, base: an.basePose }); return play(c, sp); }; } // (--arg dump=1: what the first clip starts from)
    P.yaw = Math.PI; P.limbN = A.limbN || 0; this.x0 = P.x; this.z0 = P.z; this.y0 = P.y;
    const mv = String(A.move || 'parry:medium:0').split(':'); this.kind = mv[0]; this.mv = mv;
    if (this.kind === 'keys') this.keys = mv.slice(1).join(':').split(',').map((s) => { const [k, f] = s.split('@'), [a, b] = f.split('-'); return b === undefined ? [k, +a] : [k, +a, +b]; }); // (k@f a tap, k@f-t held from f to t)
  },
  step(i, dt) {
    const P = Player, mv = this.mv, start = 4;
    if (this.kind === 'parry') { const n = +(mv[3] || 1), gap = 15; if (i >= start && (i - start) % gap === 0 && (i - start) / gap < n) {
      const e = this.e, dy = +(mv[2] || 0); P.limbN = (this.A.limbN || 0) + (i - start) / gap;
      P.onParry({ x: P.x, y: P.y + 1.25 + dy, z: P.z - 0.6, fx: e.x, fz: e.z, src: e, dmg: mv[1] === 'heavy' ? (this.A.dmg || 18) : 8, cls: mv[1] }, mv[1] === 'heavy', mv[1]); } }
    else if (this.kind === 'keys') { for (const [k, f, to] of this.keys) { const mb = /^Mouse\d$/.test(k) ? +k[5] : -1; if (to === undefined && i === f) tap(k); else if (i === f) { hold(k, true); if (mb >= 0) Input.mouse.b[mb] = true; } else if (i === to) { hold(k, false); if (mb >= 0) Input.mouse.b[mb] = false; } } } // (a mouse button held is Input.mouse.b, not a key)
    else if (this.kind === 'clip' && i === start) { P.state = 'strain'; P.stateT = 0; P.strainDur = 9; P.anim.play(A[mv[1]], 1); }
    __run(dt);
    const c = P.anim.clip, name = c ? Object.keys(A).find((k) => A[k] === c) || 'clip' : 'proc';
    const G = P.gun, H = P.heavy, Em = P.embodied, ex = G ? ` k${(G.kick || 0).toFixed(1)}` + (H && H.bl ? ` bl${(H.bl.k || 0).toFixed(1)}` : '') + (H && H.ld ? ` ld${H.ld.n}` : '') + ` g${P.vGrip || 0} yl${((P.embodied && P.embodied.yawLag) || 0).toFixed(2)} am${G.ammo} hv${H ? 1 : 0}${Input.held("attack") ? "H" : ""}` + (G.chargeT ? ` ch${G.chargeT.toFixed(2)}` : '') + (Em && Em.force ? ` f${Em.force[0].toFixed(2)}` : '') : '';
    let dump = ''; if (this.A.dump && P.anim.clip && !this.dumped) { this.dumped = true; dump = ' DUMP' + JSON.stringify({ start: P.anim.clipStart, at: JSON.parse(window.__dumpAt || 'null'), clipT: P.anim.clipT, speed: P.anim.speed }); } // (--arg dump=1: the first clip's start, written into that frame's label in data.json)
    const ap = P.anim.pose, ep = Embodied.pose(P), dg = this.A.dbg ? ` aP ${(ap.bY * 57.3).toFixed(0)}/${(ap.bP * 57.3).toFixed(0)}/${(ap.cYaw * 57.3).toFixed(0)}/${(ap.aR * 57.3).toFixed(0)} eP ${(ep.bY * 57.3).toFixed(0)}/${(ep.bP * 57.3).toFixed(0)}/${(ep.cYaw * 57.3).toFixed(0)}/${(ep.aR * 57.3).toFixed(0)} ln ${(ap.lean * 57.3).toFixed(0)}/${(ap.cLean * 57.3).toFixed(0)}/${(ep.lean * 57.3).toFixed(0)}/${(ep.cLean * 57.3).toFixed(0)} cs ${(P.anim.clipStart.bY * 57.3).toFixed(0)}/${(P.anim.clipStart.bP * 57.3).toFixed(0)}` : ''; // (--arg dbg=1: the blade's channels, the animator's and as drawn)
    return { label: `${P.state} ${name} ${P.anim.clipT.toFixed(2)}${ex}${dg}${dump}`, done: i > (this.A.frames || 36) };
  },
  cams() { const fo = this.A.follow, x = fo ? Player.x : this.x0, z = fo ? Player.z : this.z0 - 0.4, y = fo ? Player.y : this.y0; return { // (--arg follow=1: the cameras ride along with him, square to the world)
    hands: { pos: [x + 1.3, y + 1.45, z - 0.9], look: [x, y + 1.15, z - 0.25], fov: 34 }, top: { pos: [x + 0.01, y + 5, z - 0.3], look: [x, y, z - 0.3], fov: 40 }, side: { pos: [x + 4.4, y + 1.0, z], look: [x, y + 0.9, z], fov: 32 }, front: { pos: [x - 3.4, y + 1.3, z - 2.6], look: [x, y + 0.95, z], fov: 34 }, feet: { pos: [x + 2.6, y + 0.5, z + 1.2], look: [x, y + 0.15, z], fov: 34 } }; },
  tracks() { const J = this.A.raw ? Player.J : Embodied.joints(Player); const d = J.bDir, h = J.haR; return { haR: V(J.haR), haL: V(J.haL), head: V(J.head), hip: V(J.hip), ftR: V(J.ftR), ftL: V(J.ftL), root: [Player.x, Player.y, Player.z], yw: [Player.yaw, Player.anim.pose.yaw + Player.anim.pose.cYaw, 0], elR: V(J.elR), elL: V(J.elL), shR: V(J.shR), neck: V(J.neck), bd: [h.x + d.x, h.y + d.y, h.z + d.z] }; }, // (bd: a metre along the barrel or the blade from the hand: dev/tools/grip-audit.mjs)
};
