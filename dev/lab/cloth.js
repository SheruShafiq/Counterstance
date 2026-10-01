// Dev-only: the Lab's Cloth tab. Tune the hero's scarf, hair and coat tails live; try a better rope solver against the
// game's own; and prototype real cloth (a cape: a grid of points with stretch, shear and bend links, colliding with the
// body) for the character redesign (CS-006, docs/CHARACTERS.md). The research: "procedural secondary motion" with springs
// and Verlet, "springs are for the scarf, hair, cloth strips, not for every joint" (motion manual), Bruno Simon's antenna
// (opposite acceleration plus a restoring force), and "cheap proxies" for collision (engine report).
// The game's ropes are never edited: the Lab wraps Rope3.prototype.update, and turning everything off puts it back exactly.

export default {
  id: 'cloth', title: 'Cloth',
  mount(el, Lab) {
    const { ui } = Lab;
    const GROUPS = ['scarf', 'hair', 'tails', 'enemies'];
    const ov = {}; for (const g of GROUPS) ov[g] = { gravity: 1, drag: 0, flutter: 1, wind: 1, seg: 1 };
    const solver = { on: false, iters: 4, bend: 0, collide: false, radius: 0.22, inertia: 0 };
    const show = { points: false };
    const group = (r) => (r === Player.scarf ? 'scarf' : r === Player.hair ? 'hair' : Player.tails && Player.tails.includes(r) ? 'tails' : 'enemies');

    // ── the wrap: multipliers on the game's own options, and optionally the Lab's solver ──
    const orig = Rope3.prototype.update;
    const body = []; // collision spheres from the hero's solved joints: [x, y, z, r]
    Rope3.prototype.update = function (ax, ay, az, dt, o = {}) {
      const g = group(this), m = ov[g];
      if (this._seg0 === undefined) this._seg0 = this.seg;
      this.seg = this._seg0 * m.seg;
      const w = o.wind || [0, 0, 0], o2 = { ...o, gravity: (o.gravity ?? 9) * m.gravity, drag: Math.min(0.95, (o.drag ?? 0.06) + m.drag), flutter: (o.flutter || 0) * m.flutter, wind: [w[0] * m.wind, w[1] * m.wind, w[2] * m.wind] };
      if (!solver.on || g === 'enemies') return orig.call(this, ax, ay, az, dt, o2);
      return labUpdate.call(this, ax, ay, az, dt, o2, g);
    };
    // the Lab's solver: the game's integration, plus more iterations, a bend link (i to i+2), the anchor's motion carried
    // into the first points (inertia), and pushing points out of the body's spheres
    function labUpdate(ax, ay, az, dt, { gravity = 9, wind = [0, 0, 0], drag = 0.06, flutter = 0, time = 0, floor = -1e9 }, g) {
      const pts = this.pts, dt2 = dt * dt, a0 = pts[0], dax = ax - a0.x, day = ay - a0.y, daz = az - a0.z;
      a0.x = a0.px = ax; a0.y = a0.py = ay; a0.z = a0.pz = az;
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i], k = 1 - drag, carry = solver.inertia * Math.max(0, 1 - i / 4);
        const vx = (p.x - p.px) * k, vy = (p.y - p.py) * k, vz = (p.z - p.pz) * k;
        p.px = p.x; p.py = p.y; p.pz = p.z;
        const fl = flutter ? Math.sin(time * 17 + i * 1.3) * flutter * (i / pts.length) : 0;
        p.x += vx + dax * carry + (wind[0] + fl * 0.4) * dt2; p.y += vy + day * carry + (-gravity + wind[1] + fl) * dt2; p.z += vz + daz * carry + (wind[2] + fl * 0.3) * dt2;
        if (p.y < floor) p.y = floor;
      }
      const link = (a, b, rest, pinA, stiff = 1) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, diff = (d - rest) / d * stiff;
        if (pinA) { b.x -= dx * diff; b.y -= dy * diff; b.z -= dz * diff; } else { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; a.z += dz * diff * 0.5; b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5; b.z -= dz * diff * 0.5; } };
      for (let it = 0; it < solver.iters; it++) {
        for (let i = 1; i < pts.length; i++) link(pts[i - 1], pts[i], this.seg, i === 1);
        if (solver.bend > 0) for (let i = 2; i < pts.length; i++) { const a = pts[i - 2], b = pts[i], d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); if (d < this.seg * 2 * solver.bend) link(a, b, this.seg * 2 * solver.bend, i === 2, 0.5); }
        if (solver.collide) for (let i = 1; i < pts.length; i++) collide(pts[i]);
      }
    }
    function collide(p) { for (const s of body) { const dx = p.x - s[0], dy = p.y - s[1], dz = p.z - s[2], d = Math.hypot(dx, dy, dz); if (d < s[3] && d > 1e-5) { const k = s[3] / d; p.x = s[0] + dx * k; p.y = s[1] + dy * k; p.z = s[2] + dz * k; } } }
    function refreshBody() { // cheap proxies: a few spheres down the torso and the thighs (the engine report: "collision is authored for gameplay, not visual fidelity")
      const J = Player.J; body.length = 0; if (!J || !J.hip) return; const r = solver.radius;
      for (let k = 0; k <= 3; k++) { const u = k / 3; body.push([J.hip.x + (J.neck.x - J.hip.x) * u, J.hip.y + (J.neck.y - J.hip.y) * u, J.hip.z + (J.neck.z - J.hip.z) * u, r * (1 - u * 0.25)]); }
      for (const [a, b] of [['hpR', 'knR'], ['hpL', 'knL']]) for (let k = 0; k <= 2; k++) { const u = k / 2; body.push([J[a].x + (J[b].x - J[a].x) * u, J[a].y + (J[b].y - J[a].y) * u, J[a].z + (J[b].z - J[a].z) * u, r * 0.55]); }
    }

    ui.note(el, 'Move in the dojo while you tune: sprint, dash, jump, stop. Every knob is a multiplier on the game\'s own value (1 = as shipped), so "Copy" tells you what to change in player.js.');
    ui.title(el, 'The hero\'s ropes');
    let gsel = 'scarf'; const kn = ui.h('div', {}, el);
    ui.select(el, 'rope', GROUPS, gsel, (g) => { gsel = g; knobs(); });
    el.insertBefore(el.lastChild, kn);
    function knobs() {
      kn.innerHTML = ''; const m = ov[gsel];
      ui.slider(kn, 'gravity ×', 0, 4, 0.05, m.gravity, (x) => { m.gravity = x; });
      ui.slider(kn, 'drag +', -0.05, 0.5, 0.005, m.drag, (x) => { m.drag = x; });
      ui.slider(kn, 'flutter ×', 0, 4, 0.05, m.flutter, (x) => { m.flutter = x; });
      ui.slider(kn, 'wind and speed ×', 0, 4, 0.05, m.wind, (x) => { m.wind = x; });
      ui.slider(kn, 'length ×', 0.3, 3, 0.05, m.seg, (x) => { m.seg = x; });
    }
    knobs();
    const r1 = ui.row(el);
    ui.button(r1, 'Reset this rope', () => { ov[gsel] = { gravity: 1, drag: 0, flutter: 1, wind: 1, seg: 1 }; knobs(); });
    ui.button(r1, 'Copy the changes', () => ui.copy(JSON.stringify(Object.fromEntries(GROUPS.map((g) => [g, ov[g]]).filter(([, m]) => m.gravity !== 1 || m.drag || m.flutter !== 1 || m.wind !== 1 || m.seg !== 1)), null, 1)));
    ui.check(el, 'show the points and links', false, (x) => { show.points = x; });

    ui.title(el, 'A better rope solver (try it against the game\'s)');
    ui.check(el, 'use the Lab\'s solver on the hero', false, (x) => { solver.on = x; });
    ui.slider(el, 'iterations (game: 4)', 1, 16, 1, solver.iters, (x) => { solver.iters = x; });
    ui.slider(el, 'bend: keeps it from folding', 0, 1, 0.05, solver.bend, (x) => { solver.bend = x; });
    ui.slider(el, 'inertia: the anchor\'s jerk', 0, 1, 0.05, solver.inertia, (x) => { solver.inertia = x; });
    ui.check(el, 'collide with the body (it stops going through the chest)', false, (x) => { solver.collide = x; });
    ui.slider(el, 'body radius (m)', 0.05, 0.5, 0.01, solver.radius, (x) => { solver.radius = x; });

    // ── a cape: real cloth ──
    ui.title(el, 'Cloth: a cape (prototype)');
    ui.note(el, 'A grid of points hung from the shoulders: stretch links keep its size, shear links its shape, bend links its stiffness; it collides with the body. A prototype for the redesign, drawn only in the Lab.');
    const cape = { on: false, cols: 9, rows: 12, width: 0.5, length: 0.95, stiff: 1, shear: 0.8, bendK: 0.3, iters: 8, drag: 0.04, gravity: 9, wind: 1, color: '#14101a', rim: '#ff8a3a' };
    let C = null;
    const build = () => {
      if (C) { R.scene.remove(C.mesh); C.mesh.geometry.dispose(); C.mesh.material.dispose(); }
      const n = cape.cols * cape.rows, pts = new Float32Array(n * 3), prev = new Float32Array(n * 3);
      const J = Player.J; for (let r = 0; r < cape.rows; r++) for (let c = 0; c < cape.cols; c++) { const i = (r * cape.cols + c) * 3; pts[i] = prev[i] = J.neck.x; pts[i + 1] = prev[i + 1] = J.neck.y - r * 0.05; pts[i + 2] = prev[i + 2] = J.neck.z; }
      const links = [], dx = cape.width / (cape.cols - 1), dy = cape.length / (cape.rows - 1), add = (a, b, rest, k) => links.push([a, b, rest, k]);
      for (let r = 0; r < cape.rows; r++) for (let c = 0; c < cape.cols; c++) { const i = r * cape.cols + c;
        if (c + 1 < cape.cols) add(i, i + 1, dx, 1); if (r + 1 < cape.rows) add(i, i + cape.cols, dy, 1);
        if (c + 1 < cape.cols && r + 1 < cape.rows) { add(i, i + cape.cols + 1, Math.hypot(dx, dy), 'shear'); add(i + 1, i + cape.cols, Math.hypot(dx, dy), 'shear'); }
        if (c + 2 < cape.cols) add(i, i + 2, dx * 2, 'bend'); if (r + 2 < cape.rows) add(i, i + cape.cols * 2, dy * 2, 'bend'); }
      const g = new THREE.BufferGeometry(), idx = [];
      for (let r = 0; r + 1 < cape.rows; r++) for (let c = 0; c + 1 < cape.cols; c++) { const a = r * cape.cols + c; idx.push(a, a + 1, a + cape.cols, a + 1, a + cape.cols + 1, a + cape.cols); }
      g.setAttribute('position', new THREE.BufferAttribute(pts, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); g.computeVertexNormals();
      const mat = new THREE.MeshLambertMaterial({ color: cape.color, emissive: cape.rim, emissiveIntensity: 0.12, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; R.scene.add(mesh);
      C = { pts, prev, links, mesh, g, n };
    };
    const step = (dt) => {
      if (!C || !cape.on) return; const J = Player.J; if (!J || !J.shR) return;
      const P = C.pts, Q = C.prev, dt2 = dt * dt, k = 1 - cape.drag;
      const wind = [World.wind * 2.5 - Player.vx * 2.4 * cape.wind, 1.5 - Player.vy * 0.4, -Player.vz * 2.4 * cape.wind];
      for (let i = cape.cols * 3; i < P.length; i += 3) { const vx = (P[i] - Q[i]) * k, vy = (P[i + 1] - Q[i + 1]) * k, vz = (P[i + 2] - Q[i + 2]) * k; Q[i] = P[i]; Q[i + 1] = P[i + 1]; Q[i + 2] = P[i + 2];
        P[i] += vx + wind[0] * dt2; P[i + 1] += vy + (wind[1] - cape.gravity) * dt2; P[i + 2] += vz + wind[2] * dt2; }
      const pin = () => { for (let c = 0; c < cape.cols; c++) { const u = c / (cape.cols - 1), i = c * 3; // the top row rides the shoulders, a little behind them
        P[i] = Q[i] = J.shL.x + (J.shR.x - J.shL.x) * u - J.cF.x * 0.09; P[i + 1] = Q[i + 1] = J.shL.y + (J.shR.y - J.shL.y) * u + 0.02; P[i + 2] = Q[i + 2] = J.shL.z + (J.shR.z - J.shL.z) * u - J.cF.z * 0.09; } };
      pin(); refreshBody();
      for (let it = 0; it < cape.iters; it++) {
        for (const [a, b, rest, kind] of C.links) { const s = kind === 1 ? cape.stiff : kind === 'shear' ? cape.shear : cape.bendK; if (s <= 0) continue;
          const ia = a * 3, ib = b * 3, dx = P[ib] - P[ia], dy = P[ib + 1] - P[ia + 1], dz = P[ib + 2] - P[ia + 2], d = Math.hypot(dx, dy, dz) || 1e-5, diff = (d - rest) / d * s * 0.5;
          const pa = a < cape.cols ? 0 : 1, pb = b < cape.cols ? 0 : 1, wsum = pa + pb || 1;
          P[ia] += dx * diff * 2 * pa / wsum; P[ia + 1] += dy * diff * 2 * pa / wsum; P[ia + 2] += dz * diff * 2 * pa / wsum;
          P[ib] -= dx * diff * 2 * pb / wsum; P[ib + 1] -= dy * diff * 2 * pb / wsum; P[ib + 2] -= dz * diff * 2 * pb / wsum; }
        for (let i = cape.cols * 3; i < P.length; i += 3) { const p = { x: P[i], y: P[i + 1], z: P[i + 2] }; collide(p); P[i] = p.x; P[i + 1] = p.y; P[i + 2] = p.z; const gy = Player.y + 0.03; if (P[i + 1] < gy) P[i + 1] = gy; }
      }
      C.g.attributes.position.needsUpdate = true; C.g.computeVertexNormals(); C.mesh.visible = Player.visible;
    };
    const render = Player.render.bind(Player);
    Player.render = function () { if (cape.on && !Lab.paused) step(Math.min(1 / 30, Game._labDt || 1 / 60)); else if (cape.on && Lab.step) step(1 / 60); return render(); };
    Lab.onFrame((dt) => { Game._labDt = dt * Lab.timeScale; });
    ui.check(el, 'wear the cape', false, (x) => { cape.on = x; if (x) build(); else if (C) C.mesh.visible = false; });
    const rebuild = () => { if (cape.on) build(); };
    ui.slider(el, 'columns', 3, 16, 1, cape.cols, (x) => { cape.cols = x; rebuild(); });
    ui.slider(el, 'rows', 3, 24, 1, cape.rows, (x) => { cape.rows = x; rebuild(); });
    ui.slider(el, 'width (m)', 0.2, 1.2, 0.02, cape.width, (x) => { cape.width = x; rebuild(); });
    ui.slider(el, 'length (m)', 0.3, 2, 0.05, cape.length, (x) => { cape.length = x; rebuild(); });
    ui.slider(el, 'stretch stiffness', 0, 1, 0.05, cape.stiff, (x) => { cape.stiff = x; });
    ui.slider(el, 'shear stiffness', 0, 1, 0.05, cape.shear, (x) => { cape.shear = x; });
    ui.slider(el, 'bend stiffness', 0, 1, 0.05, cape.bendK, (x) => { cape.bendK = x; });
    ui.slider(el, 'iterations', 1, 24, 1, cape.iters, (x) => { cape.iters = x; });
    ui.slider(el, 'drag', 0, 0.3, 0.005, cape.drag, (x) => { cape.drag = x; });
    ui.slider(el, 'gravity', 0, 30, 0.5, cape.gravity, (x) => { cape.gravity = x; });
    ui.slider(el, 'wind and speed ×', 0, 4, 0.05, cape.wind, (x) => { cape.wind = x; });
    const cr = ui.row(el, 'colour, rim'), c1 = ui.h('input', { type: 'color', value: cape.color }, cr), c2 = ui.h('input', { type: 'color', value: cape.rim }, cr);
    c1.addEventListener('input', () => { cape.color = c1.value; if (C) C.mesh.material.color.set(c1.value); }); c2.addEventListener('input', () => { cape.rim = c2.value; if (C) C.mesh.material.emissive.set(c2.value); });
    ui.button(el, 'Copy the cape\'s settings', () => ui.copy(JSON.stringify(cape)));
    const cost = ui.out(el, '');

    // draw the points, the links and the body's spheres
    Lab.onDraw((g) => {
      if (!show.points) return;
      const ropes = [Player.scarf, Player.hair, ...(Player.tails || [])];
      g.lineWidth = 1;
      for (const r of ropes) { if (!r) continue; g.strokeStyle = '#8ff4ff'; g.beginPath(); r.pts.forEach((p, i) => { const s = Lab.toPx(p.x, p.y, p.z); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.stroke();
        g.fillStyle = '#ffd27a'; for (const p of r.pts) { const s = Lab.toPx(p.x, p.y, p.z); g.fillRect(s[0] - 2, s[1] - 2, 4, 4); } }
      if (solver.collide || cape.on) { refreshBody(); g.strokeStyle = 'rgba(255,138,58,0.6)'; for (const s of body) { const c = Lab.toPx(s[0], s[1], s[2]), e = Lab.toPx(s[0] + s[3], s[1], s[2]); g.beginPath(); g.arc(c[0], c[1], Math.abs(e[0] - c[0]), 0, 7); g.stroke(); } }
    });
    Lab.onFrame(() => { if (el.offsetParent && C && cape.on) cost.textContent = `${C.n} points · ${C.links.length} links × ${cape.iters} iterations a frame`; });
    window.LabCloth = { ov, solver, cape, build, step, get C() { return C; } };
  },
};
