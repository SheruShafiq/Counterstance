// The Riggers' Yard: the Playground made a place (design: https://claude.ai/artifact/D6xnoATpiTwkSUcWdDY97e; the user, 2026-11-22: "Yes
// to all three, go build it"). The training ground of the crews who keep the great dome's net, at the dome's north foot behind the chapel,
// where the glass comes down to the ground: the builders' laydown yard while the dome went up, kept as the crews' base. Every station is
// what that yard would have, at the size the Playground already plays it, where it already stands (playground.js PLAYGROUND.stations):
// the muster square, the run lane, the mock pane (slide hill), the chimney (the alley), the wall rack (the climb), the obstacle lane (the
// hurdles), the mast grove (the garden), the drop stands with their lifts (the drops: a real tower and a lift you ride, the user's pick
// over pads that throw you), the pane bays (the gaps), the ring (the sandbox). Words in the world are the stencils a yard has (station
// numbers, heights, distances); the how-to text stays in the menu and the HUD.
// Built when the places are (?gpu=1 or ?places=1, PLANNED_PLACES); the old Playground otherwise. x east, z south, the yard's middle at
// the town map's (0, -1230): the foot line of the glass runs along z ≈ -170, 1400 m from the Heart.
'use strict';

if (PLANNED_PLACES) Object.assign(PLAYGROUND, { id: 'yard', size: [256, 256], planned: true,
  // the things lying about each station to knock over and break (Breakables): a crew's gear, not the old rooftop's pots and roof tiles.
  // Equipment cases in the crews' teal and safety yellow, gas bottles (white, a grey collar), concrete ballast blocks, stacked panes
  props: { kinds: ['crate', 'crate', 'vent', 'vent', 'tiles', 'pillar'],
    col: { crate: ['#2f6a70', '#c99412', '#1e3c40'], vent: ['#5d6166', '#d9d6cc', '#3a3d42'], tiles: ['#7b98a2', '#90acb4', '#4f6870'], pillar: ['#8f8a80', '#a39d92', '#6a665e'] } } });
// the yard's paints and materials (the user, 2026-11-23, of the first build: "everything is gray with next to no texture or material work"):
// cast concrete, composite floor plates, structures painted safety yellow, the crews' hall in their teal, hazard stripes on every edge you can
// fall off, the tall masts in obstruction red and white (on WebGPU each with its wear: js/webgpu/surface.js)
Object.assign(TownArt.colors, { concrete: '#a39d92', plate: '#66707a', yellow: '#d39d12', teal: '#2a7479', hazard: '#d39d12', bands: '#c23a1c', paint: '#b8452a',
  cont_blue: '#24518a', cont_orange: '#c2531c', cont_green: '#2f6b40', cont_white: '#c9c6bd', reel: '#8a6a44' }); // (the laydown's containers and crates)

{
  // The light trailer and height boards stand on the old approach. Spawn in the clear lane onto the same 5 m wall.
  if (PLANNED_PLACES) PLAYGROUND.stations[4].x = -6.25;
  const MAP_Z = -1230, R = 1400;
  const rimZ = (x) => -MAP_Z - Math.sqrt(R * R - x * x) ; // (where the glass meets the ground, x along the yard)
  const glassY = (x, z) => Plan.domeY(Math.hypot(x, z + MAP_Z)); // (the glass's height over a point of the yard)
  const FLOOD = '#e6ecf2', LAMP = '#ffc47a', TOWER = '#ffe4bf'; // (a tower's lamps a warm white, the masts' a cool one, the posts' sodium)

  Object.assign(Plan, {
    // footline: the dome's foot along the yard's north edge: the ring beam and its service gallery, the lowest glass in panes between
    // the net's meridians (steep, nearly sheer for its first 60 m), anchor block N outside with its cable bundles lit from below, and the
    // uplands beyond (ice, in the Sun)
    footline(p, TA) {
      const X = 150, col = 8, rows = [0, 6, 14, 26, 42, 62, 86, 116, 150];
      for (let x = -X; x < X; x += col) {
        const xm = x + col / 2, z0 = rimZ(xm);
        const beam = TA.box(xm, 1.5, z0 + 1.5, col - 0.1, 3, 3, 'concrete', false, { hp: 99 }); // the ring beam
        TA.attached(beam, xm, 3.04, z0 + 2.6, col - 0.4, 0.07, 0.25, 'blue', ); // (its uplight: a cool strip up the glass's foot)
        // the glass: a pane a row, following the dome's section up from the foot
        const seg = (y) => { // z at height y on this meridian, from the dome's section (its glass is over the foot line by r)
          let lo = 0, hi = 140; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (glassY(xm, z0 + m) < y) lo = m; else hi = m; } return z0 + lo; };
        for (let i = 0; i < rows.length - 1; i++) {
          const ya = rows[i] + (i ? 0 : 3), yb = rows[i + 1], za = seg(ya), zb = seg(yb), dz = zb - za, dy = yb - ya, L = Math.hypot(dz, dy);
          TA.box(xm, (ya + yb) / 2, (za + zb) / 2, col - 0.25, L, 0.12, 'vglass', false, { hp: 99, rx: Math.atan2(dz, dy) });
          TA.box(x, (ya + yb) / 2, (za + zb) / 2 - 0.2, 0.35, L, 0.35, 'metal', false, { hp: 99, rx: Math.atan2(dz, dy) }); // the meridian
        }
      }
      // outside: the uplands' ice, and anchor block N with its cables going up over the glass
      for (let x = -X; x < X; x += 20) for (let z = -300; z < -160; z += 20) if (z + 20 < rimZ(x + 10) - 4) TA.box(x + 10, -0.5, z + 10, 20, 1, 20, 'cream', false, { hp: 99 }); // (water ice at 40 K is matte, frost-dulled: a glossy one only mirrored the black sky
      // inside, round the yard: the town's paving out to its districts (seen, not walked: the yard's own floor is the place's)
      for (let x = -420; x < 420; x += 24) for (let z = -170; z < 420; z += 24) { const cx = x + 12, cz = z + 12; if (Math.abs(cx) < 128 && cz > -116 && cz < 128) continue; /* (the yard's own floor is the place's tiles) */ if (cz - 12 < rimZ(cx) + 3) continue; TA.box(cx, -0.5, cz, 24, 1, 24, 'plate', false, { hp: 99 }); }
      const az = rimZ(0) - 26, anchor = TA.box(0, 10, az, 64, 20, 22, 'stone', false, { hp: 99 });
      for (const ax of [-24, -12, 0, 12, 24]) {
        let prev = [ax, 20, az + 10];
        for (const y of [30, 55, 90, 140]) { let z = rimZ(ax) - 1.2; for (let i = 0; i < 40 && glassY(ax, z + 1.2) < y; i++) z += 1; const q = [ax, y, z]; TA.beam(prev, q, 0.5, 'metal', anchor); prev = q; }
        TA.glowAt(ax, 20.4, az + 9, 3, '#bfe8ff', anchor);
      }
    },
    // flood { list: [[x, z]], h }: floodlight masts: four heads, neutral white, a pool of light below each; a red beacon on top
    flood(p, TA) {
      const h = p.h || 25;
      for (const [x, z] of p.list) {
        const mast = TA.box(x, h / 2, z, 0.5, h, 0.5, 'bands', true, { hp: 20 });
        TA.attached(mast, x, h + 0.2, z, 0.25, 0.25, 0.25, 'red');
        let head = null; for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) head = TA.attached(mast, x + dx * 0.6, h - 0.6, z + dz * 0.6, 0.7, 0.35, 0.7, 'white');
        // (its four heads' light as one lamp: the yard's general light, some 16 lux at its foot, as a yard's masts give between the work
        // areas, which their own light towers light; at 70 lux the masts lit the whole yard evenly, a car park, 2026-11-23)
        TA.lights.push({ x, y: h - 0.8, z, r: 70, color: FLOOD, parent: head, cd: 9000 });
      }
    },
    // posts { list: [[x, z, h]], colour, r }: a lamp on a post, its pool (the square's and the ring's)
    // towers { list: [[x, z, yaw]] }: mobile light towers, a yard's own: a trailer on its outriggers, a mast run up nine metres, a bar of
    // four lamps facing yaw; some 160 lux under it, 50 at ten metres (2026-11-23: each station lit where it is played)
    towers(p, TA) {
      for (const [x, z, yaw = 0] of p.list) {
        const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = fz, sz = -fx;
        const base = TA.box(x, 0.75, z, Math.abs(fx) > 0.5 ? 1.4 : 2.4, 0.9, Math.abs(fx) > 0.5 ? 2.4 : 1.4, 'yellow', true, { hp: 6 });
        for (const [a, b] of [[1.5, 1], [1.5, -1], [-1.5, 1], [-1.5, -1]]) TA.attached(base, x + sx * a, 0.15, z + sz * a + 0, 0.25, 0.3, 0.25, 'metal'); // (the outriggers' feet)
        const mast = TA.attached(base, x, 5.4, z, 0.18, 8.4, 0.18, 'metal');
        const bar = TA.attached(mast, x + fx * 0.15, 9.5, z + fz * 0.15, Math.abs(fx) > 0.5 ? 0.12 : 1.7, 0.12, Math.abs(fx) > 0.5 ? 1.7 : 0.12, 'metal');
        let head = null; for (const k of [-0.6, -0.2, 0.2, 0.6]) head = TA.attached(bar, x + fx * 0.3 + sx * k, 9.35, z + fz * 0.3 + sz * k, Math.abs(fx) > 0.5 ? 0.14 : 0.34, 0.3, Math.abs(fx) > 0.5 ? 0.34 : 0.14, 'white');
        TA.lights.push({ x: x + fx * 1.2, y: 9.3, z: z + fz * 1.2, r: 45, color: TOWER, parent: head, cd: 14000 });
      }
    },
    posts(p, TA) {
      for (const [x, z, h = 3.2] of p.list) { const post = TA.box(x, h / 2, z, 0.16, h, 0.16, 'metal', true, { hp: 2 }); const head = TA.attached(post, x, h + 0.1, z, 0.4, 0.2, 0.4, 'amber'); TA.pool(x, 0.05, z, p.r || 4, p.colour || LAMP, head, (p.r || 4) * 1.7); }
    },
    // blocks { list: [[x, z, w, d, h, y0]], mat, top: a paint line on its top edge }: solid training structures
    blocks(p, TA) {
      for (const [x, z, w, d, h, y0 = 0] of p.list) { const b = TA.box(x, y0 + h / 2, z, w, h, d, p.mat || 'stone', true, { hp: p.hp || 30 }); if (p.top) TA.attached(b, x, y0 + h + 0.02, z, w + 0.06, 0.04, d + 0.06, p.top); }
    },
    // slope { x, z, w, d, lo, hi, up, colour }: a ramp you stand on (World.ramp: its slope is the floor), drawn as a lit surface
    slope(p, TA) { World.ramp(TA.G, { ...p, color: p.colour || '#6f9aa6' }); },
    // stencils { list: [[text, x, y, z, w, h, yaw]], colour }: painted words: numbers, heights, distances (no light of their own)
    stencils(p, TA) {
      const from = TownStructure.nodes.length; this.words({ list: p.list.map(([t, x, y, z, w, h, yaw]) => [t, x, y, z, w, h, p.colour || '#e8e2d2', yaw]) }, TA);
      if (p.loose) for (const n of TownStructure.nodes.slice(from)) { n.solid = false; const i = World.boxes.indexOf(n.b); if (i >= 0) World.boxes.splice(i, 1); } // loose: seen, never touched (the wall rack's heights, below)
    },
    // drops { x, z0, dz, heights }: the drop stands: a lattice of four columns to a deck at each height, a lift cage in the middle you
    // stand in and ride to the deck (World.lifts; Lift, below); the last is the tower, its red beacon on top
    drops(p, TA) {
      p.heights.forEach((h, i) => {
        const z = p.z0 + i * p.dz, x = p.x, s = h > 100 ? 3.4 : 2.6, hole = 1.25, cols = [];
        for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) cols.push(TA.box(x + dx * s, h / 2, z + dz * s, h > 100 ? 1.1 : 0.4, h, h > 100 ? 1.1 : 0.4, 'bands', true, { hp: 40 }));
        for (let y = 8; y < h - 2; y += 8) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) TA.beam([x + a[0] * s, y, z + a[1] * s], [x + b[0] * s, y + 8, z + b[1] * s], h > 100 ? 0.25 : 0.12, 'yellow', cols[0]);
        // the deck at the top, round the shaft (the cage comes up through the hole), railed with a kick plate
        const W = s * 2 + 2, ring = [[0, -(hole + (W / 2 - hole) / 2), W, W / 2 - hole], [0, hole + (W / 2 - hole) / 2, W, W / 2 - hole], [-(hole + (W / 2 - hole) / 2), 0, W / 2 - hole, hole * 2], [hole + (W / 2 - hole) / 2, 0, W / 2 - hole, hole * 2]];
        for (const [dx, dz, w, d] of ring) TA.box(x + dx, h - 0.15, z + dz, w, 0.3, d, 'plate', true, { hp: 40, supports: cols });
        TA.attached(cols[0], x, h + 0.3, z - W / 2, W, 0.6, 0.06, 'hazard'); TA.attached(cols[0], x, h + 0.3, z + W / 2, W, 0.6, 0.06, 'hazard');
        TA.attached(cols[0], x + s, h + 0.25 + (h > 100 ? 2.5 : 0.4), z + s, 0.3, 0.3, 0.3, 'red');
        Lift.add(TA.G, x, z, h, hole - 0.15);
      });
    },
    // containers { list: [[x, z, colour, along: 'x'|'z', stack]] }: 40 ft shipping containers (12.2 x 2.6 x 2.4 m), solid, stacked; the
    // laydown's parts came in them and the crews keep them as stores
    containers(p, TA) {
      for (const [x, z, c, along = 'z', n = 1] of p.list) for (let k = 0; k < n; k++) {
        const ax = along === 'x', y = k * 2.6 + 1.3, cols = ['cont_blue', 'cont_orange', 'cont_green', 'cont_white'], mat = typeof c === 'number' ? cols[(c + k) % 4] : c;
        TA.box(x + (k % 2) * (ax ? 0.4 : 0.15), y, z + (k % 2) * (ax ? 0.15 : 0.4), ax ? 12.2 : 2.44, 2.59, ax ? 2.44 : 12.2, mat, true, { hp: 60 });
      }
    },
    // marks { list: [[x0, z0, x1, z1]], colour, w }: lines painted on the floor (a zone's outline, a walkway's edges)
    marks(p, TA) {
      const w = p.w || 0.15, c = p.colour || 'yellow';
      for (const [x0, z0, x1, z1] of p.list) { if (z0 === z1 || x0 === x1) TA.box((x0 + x1) / 2, 0.012, (z0 + z1) / 2, Math.abs(x1 - x0) || w, 0.02, Math.abs(z1 - z0) || w, c, false, { hp: 99 }); else for (const [a, b, cc, d] of [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]]) this.marks({ list: [[a, b, cc, d]], w, colour: c }, TA); }
    },
    // mockpane { deck: [x, z, w, d, h], slopes: [[x, z, w, d, hi]] (each rising toward -z, from 0 at its south end) }: a full-size piece
    // of the dome's foot glazing for practising slides on it (2026-11-23, the user: the test pieces "still don't feel lore friendly"): its
    // panes of glass in a steel frame, laid at the two slopes the glass has near the ground, on a truss of yellow steel, from a scaffold
    // deck twelve metres up. Sliding is on the glass (World.ramp: the slope is the floor; its own wedge is hidden, the panes are its face)
    mockpane(p, TA) {
      const [dx, dz, dw, dd, dh] = p.deck, cols = [];
      for (let x = dx - dw / 2 + 0.3; x <= dx + dw / 2 - 0.29; x += (dw - 0.6) / 4) for (const z of [dz - dd / 2 + 0.3, dz + dd / 2 - 0.3]) cols.push(TA.box(x, dh / 2, z, 0.35, dh, 0.35, 'yellow', true, { hp: 30 }));
      for (let y = 3; y < dh - 1; y += 3) for (const z of [dz - dd / 2 + 0.3, dz + dd / 2 - 0.3]) TA.box(dx, y, z, dw - 0.6, 0.18, 0.18, 'yellow', false, { hp: 30, supports: cols });
      TA.box(dx, dh - 0.2, dz, dw, 0.4, dd, 'plate', true, { hp: 40, supports: cols });
      for (const [x, z, w, d] of [[dx, dz - dd / 2 + 0.05, dw, 0.1], [dx - dw / 2 + 0.05, dz, 0.1, dd], [dx + dw / 2 - 0.05, dz, 0.1, dd]]) TA.box(x, dh + 0.5, z, w, 1, d, 'hazard', false, { hp: 10, supports: cols });
      for (const [x, z, w, d, hi] of p.slopes) {
        World.ramp(TA.G, { x, z, w, d, lo: 0, hi, up: '-z' }); TA.G.children[TA.G.children.length - 1].visible = false;
        const th = Math.atan2(hi, d), L = Math.hypot(hi, d), n = Math.max(2, Math.round(L / 2.5)), z0 = z - d / 2;
        for (let i = 0; i < n; i++) { // the panes, each its own, mullions between them, down the slope
          const u = (i + 0.5) / n, zc = z0 + u * d, yc = hi * (1 - u) - 0.05;
          TA.box(x, yc, zc, w - 0.3, L / n - 0.06, 0.06, 'pane', false, { hp: 20, rx: th - Math.PI / 2 }); // (its long side up the slope)
          const um = i / n; TA.box(x, hi * (1 - um) + 0.02, z0 + um * d, w, 0.08, 0.14, 'metal', false, { hp: 20, rx: th });
        }
        for (const sx of [-1, 1]) { // the frame's edges, and the truss under them every few metres
          TA.box(x + sx * (w / 2 - 0.1), hi / 2, z, 0.22, 0.3, L, 'yellow', false, { hp: 30, rx: th });
          for (let zz = z0 + 4; zz < z0 + d - 1; zz += 5) { const yy = hi * (1 - (zz - z0) / d); if (yy > 0.8) TA.box(x + sx * (w / 2 - 0.3), yy / 2, zz, 0.25, yy - 0.1, 0.25, 'yellow', false, { hp: 30 }); }
        }
      }
    },
    // netbays { list: [[x, z, w, d, h]], ramp: [x, z, w, d] }: a raised mock-up of the net's squares: each a pane in a steel frame on four
    // trestle legs, hazard tape on the edges you jump from, the gaps between them widening; a steel ramp up to the first
    netbays(p, TA) {
      if (p.ramp) { const [x, z, w, d, h] = p.ramp; World.ramp(TA.G, { x, z, w, d, lo: 0, hi: h, up: '+x', color: '#4a525a' }); }
      for (const [x, z, w, d, h] of p.list) {
        const legs = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) legs.push(TA.box(x + sx * (w / 2 - 0.3), (h - 0.2) / 2, z + sz * (d / 2 - 0.3), 0.25, h - 0.2, 0.25, 'yellow', true, { hp: 20 }));
        for (const sz of [-1, 1]) TA.box(x, h * 0.45, z + sz * (d / 2 - 0.3), w - 0.6, 0.12, 0.12, 'yellow', false, { hp: 20, supports: legs }); // (the trestles' braces)
        TA.box(x, h - 0.06, z, w, 0.12, d, 'pane', true, { hp: 30, supports: legs }); // the pane you land on
        for (const sz of [-1, 1]) TA.box(x, h - 0.12, z + sz * (d / 2 - 0.08), w, 0.24, 0.16, 'yellow', false, { hp: 20, supports: legs });
        for (const sx of [-1, 1]) TA.box(x + sx * (w / 2 - 0.08), h - 0.1, z, 0.16, 0.22, d, 'hazard', false, { hp: 20, supports: legs });
      }
    },
    // ring { x, z, r }: the sparring ring painted on the paving
    ring(p) {
      const m = new THREE.Mesh(new THREE.RingGeometry(p.r - 0.35, p.r, 96), new THREE.MeshStandardMaterial({ color: '#8a2433', roughness: 0.8, metalness: 0 }));
      m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.012, p.z); this.TA.G.add(m);
    },
  });

  // painted marks: the run lane's every 10 m, the wall rack's and the obstacle lane's heights, the station numbers
  const marks = [];
  for (let i = 1; i <= 10; i++) marks.push([`${i * 10}`, 12 + i * 10, 1.45, 29.3, 0.9, 0.36, 0]);
  const rack = []; [2, 3, 4, 5, 6, 7, 9].forEach((h, i) => rack.push([`${h} M`, -20 + i * 5, Math.min(h - 0.5, 1.6), -39.2, 1.6, 0.5, 0])); // (loose: their posts and board 5 cm off each wall's face caught a climber before the wall, fix1 2026-12-08)
  [0.6, 0.9, 1.2, 1.6, 2.0, 2.4].forEach((h, i) => marks.push([`${h.toFixed(1)}`, -17.95, h * 0.5, 20 + i * 6, 0.8, 0.32, Math.PI / 2]));
  { let x0 = 37.5; for (const g of [0, 4, 6, 8, 10, 12, 14]) { if (g) marks.push([`${g} M`, x0 + g + 1.2, 2.2, 69.05, 1.2, 0.4, 0]); x0 += g + 5; } } // (painted on the side of the bay past each gap)
  const nums = [[1, 0, -2.2], [2, 8, 34], [3, -50, -88.9], [4, 34.25, -24.4], [5, -5, -38], [6, -22.5, 16], [7, 55, -36], [8, -64, 44], [9, 22, 60.8], [10, -95, 15]];
  for (const [n, x, z] of nums) marks.push([`${n}`, x, 2.3, z, 0.9, 0.9, 0]); // (each on a board on its post: the posts are a part below)

  PLANS.yard = {
    id: 'yard', own: true, gate: false, when: (L) => L.kind === 'playground' && L.planned,
    parts: [
      { k: 'town', at: [0, MAP_Z], keep: [[-140, 140, -190, 140]] },
      { k: 'footline' },
      // the crews' hall at the south edge, its windows lit along its front; its name painted over the door
      { k: 'blocks', list: [[0, 115, 80, 22, 10]], mat: 'teal' },
      { k: 'neon', list: [[-36, 2.4, 103.9, -4, 2.4, 103.9, 'white', [0, 0, -1]], [4, 2.4, 103.9, 36, 2.4, 103.9, 'white', [0, 0, -1]], [-36, 6, 103.9, 36, 6, 103.9, 'dim', [0, 0, -1]]], t: 0.5 },
      { k: 'stencils', list: [['NET CREWS · NORTH YARD', 0, 8.3, 103.85, 14, 1.1, Math.PI]] },
      // 1 · the muster square: its four lamps
      { k: 'posts', list: [[-6, 6], [6, 6], [-6, 18], [6, 18]] },
      // 2 · the run lane: marker posts every 10 m both sides
      { k: 'blocks', list: Array.from({ length: 20 }, (_, i) => [22 + Math.floor(i / 2) * 10, i % 2 ? 38.6 : 29.4, 0.2, 0.2, 1.2]), mat: 'hazard', hp: 2 },
      // 3 · the mock pane: the deck twelve metres up, the two slopes of the dome's foot glazing, and the cable saddle to slide under
      { k: 'mockpane', deck: [-50, -95, 24, 10, 12], slopes: [[-56, -60, 10, 60, 12], [-44, -75, 10, 30, 12]] },
      { k: 'blocks', list: [[-56, -24, 10, 0.6, 0.65, 1.15], [-61.2, -24, 0.3, 0.3, 1.15], [-50.8, -24, 0.3, 0.3, 1.15]], mat: 'copper', hp: 6 },
      // 4 · the chimney: two shear walls to bridge between, then staggered panels, and the landing block
      { k: 'blocks', list: [[31, -50, 1, 50, 9], [37.5, -50, 1, 50, 9], [31, -90, 1, 10, 9], [37.5, -105, 1, 10, 9], [31, -120, 1, 10, 9], [37.5, -135, 1, 10, 9], [34.25, -152, 8, 8, 3]], mat: 'concrete', top: 'hazard' },
      // 5 · the wall rack: graded walls, 2 to 9 m
      { k: 'blocks', list: [2, 3, 4, 5, 6, 7, 9].map((h, i) => [-20 + i * 5, -40, 3, 1.5, h]), mat: 'yellow', top: 'hazard' },
      // 6 · the obstacle lane: vault blocks, then mantles
      { k: 'blocks', list: [0.6, 0.9, 1.2, 1.6, 2.0, 2.4].map((h, i) => [-20, 20 + i * 6, 4, 1.2, h]), mat: 'hazard' },
      // 7 · the mast grove: practice masts for the line launcher, and the stretch of net walkway between the two tallest
      { k: 'blocks', list: [[60, -50, 3, 3, 14], [78, -58, 3, 3, 20], [95, -48, 3, 3, 26], [70, -78, 3, 3, 18], [90, -85, 3, 3, 30], [108, -70, 3, 3, 22], [62, -100, 3, 3, 24], [85, -108, 3, 3, 16], [55, -122, 3, 3, 28], [105, -122, 3, 3, 28]], mat: 'yellow', top: 'red' },
      { k: 'blocks', list: [[80, -122, 47, 1.2, 0.22, 27.78]], mat: 'plate' },
      // 8 · the drop stands, 10 to 250 m, each with its lift
      { k: 'drops', x: -70, z0: 52, dz: 12, heights: [10, 30, 60, 120, 250] },
      // 9 · the pane bays: the ramp up, then platforms the size of the net's squares, each gap 2 m wider
      { k: 'netbays', ramp: [31.25, 65, 12.5, 8, 4], list: (() => { const out = []; let x0 = 37.5; for (const g of [0, 4, 6, 8, 10, 12, 14]) { x0 += g; out.push([x0 + 2.5, 65, 5, 8, 4]); x0 += 5; } return out; })() },
      // 10 · the ring, its eight lamps
      { k: 'ring', x: -95, z: 0, r: 14 },
      { k: 'posts', list: Array.from({ length: 8 }, (_, i) => [-95 + Math.sin(i / 8 * TAU) * 15.5, Math.cos(i / 8 * TAU) * 15.5, 2.6]), r: 5 },
      // the floodlight masts, and the marks painted on everything
      { k: 'flood', list: [[-120, -118], [120, -118], [-120, 118], [120, 118], [0, -60], [80, 10], [-58, 8], [-118, -60], [120, -40], [40, 100], [-30, -100], [60, 55], [-110, 60], [10, -130], [-85, 95]] },
      // the light towers: each station lit where it is played, facing into it
      { k: 'towers', list: [[17, 12, -Math.PI / 2], [40, 45, Math.PI], [95, 45, Math.PI], [-33, -62, -Math.PI / 2], [26, -95, Math.PI / 2], [45, -140, -Math.PI / 2], [-4, -31, Math.PI],
        [-29, 35, Math.PI / 2], [47, -84, Math.PI / 2], [116, -84, -Math.PI / 2], [-59, 76, -Math.PI / 2], [62, 76, Math.PI], [112, 76, Math.PI], [-77, -15, -Math.PI / 4]] },
      // the laydown: containers along the east and west edges, some stacked two high (solid: they climb), crates of panes by the hall
      { k: 'containers', list: [[121, -100, 0, 'z', 2], [121, -86, 1], [121, -72, 2, 'z', 2], [121, -20, 3], [121, -6, 0, 'z', 2], [121, 8, 1], [121, 84, 2, 'z', 2], [121, 98, 3],
        [-121, -110, 1, 'z', 2], [-121, -96, 2], [-121, -40, 3, 'z', 2], [-121, 40, 0], [-121, 54, 1, 'z', 2], [-121, 110, 2], [-50, 120, 3, 'x'], [55, 121, 0, 'x', 2], [80, 121, 2, 'x']] },
      { k: 'blocks', list: [[-30, 96, 2.4, 1.2, 1.6], [-27, 96, 2.4, 1.2, 1.6], [-28.5, 96, 2.4, 1.2, 1.6, 1.6], [28, 96, 2.4, 1.2, 1.6], [31, 96, 2.4, 1.2, 1.6], [29.5, 96, 2.4, 1.2, 1.6, 1.6]], mat: 'reel', hp: 6 },
      // the floor's paint: each station's zone outlined in yellow, the walkway from the hall in teal
      { k: 'marks', list: [[-14, -2, 14, 26], [-63, -102, -37, -20], [28, -158, 41, -22], [-24, -43, 13, -37], [-24, 17, -16, 53], [50, -126, 112, -44], [-76, 46, -64, 106], [24, 59, 128, 71], [12, 28.6, 122, 28.6], [12, 39.4, 122, 39.4]] },
      { k: 'marks', list: [[-3, 26, -3, 103], [3, 26, 3, 103]], colour: 'teal', w: 0.3 },
      { k: 'blocks', list: nums.map(([, x, z]) => [x, z - 0.12, 0.12, 0.12, 2.9]), mat: 'metal', hp: 3 },
      { k: 'blocks', list: nums.map(([, x, z]) => [x, z - 0.06, 1.1, 0.04, 1.1, 1.75]), mat: 'dark', hp: 3 },
      { k: 'stencils', list: marks },
      { k: 'stencils', list: rack, loose: true },
    ],
  };

  // The yard is a training ground: the whole of it the Playground's (TownArt builds it as a place, js/town.js steps)
  const scrapyard = TownArt.yard;
  TownArt.yard = function* (G, L) {
    if (!Plan.applies(L)) { scrapyard.call(this, G, L); return; }
    yield* Plan.steps(PLANS.yard, this, G, L);
    // the yard is flat ground everywhere: its floor is solid at its own level, not the place kit's 6 m down under the paving (a dive from
    // the tower at its speed went through the paving's tiles to that, 2026-11-23: the user "did clip through the floor when I dived")
    World.floorY = 0; World.floorSolid = true;
  };
}

// Lifts: a cage you stand in and ride up its tower to the deck at the top, and that goes back down once you have stepped off (the
// Riggers' Yard's drop stands; any place's lift). Riding, you stand on its floor; jump and you are off it. World.lifts, stepped for the
// player by movement.js.
const Lift = {
  add(G, x, z, top, r) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#8a96a0', roughness: 0.5, metalness: 0.8 }), lamp = new THREE.MeshBasicMaterial({ color: '#ffb65c' });
    const part = (w, h, d, px, py, pz, mat = m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(px, py, pz); g.add(o); };
    part(r * 2, 0.12, r * 2, 0, -0.06, 0); part(r * 2, 0.08, r * 2, 0, 2.45, 0);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) part(0.08, 2.5, 0.08, a * r, 1.2, b * r);
    for (const [a, b, w, d] of [[0, r, r * 2, 0.04], [0, -r, r * 2, 0.04], [r, 0, 0.04, r * 2]]) part(w, 0.05, d, a, 1.05, b);
    part(0.18, 0.1, 0.18, 0, 2.55, 0, lamp);
    g.position.set(x, 0, z); G.add(g);
    const floor = World.box({ x0: x - r, x1: x + r, y0: -0.12, y1: 0, z0: z - r, z1: z + r, lift: true }); // (its floor is a floor: the ground under whoever rides it)
    World.lifts.push({ x, z, r, top, y: 0, v: 0, state: 'down', wait: 0, t: 0, mesh: g, floor, vmax: Math.min(16, 3 + top / 12) });
  },
  step(P, dt) {
    for (const L of World.lifts) {
      const inCage = Math.hypot(P.x - L.x, P.z - L.z) < L.r && Math.abs(P.y - L.y) < 0.35 && P.state !== 'dead';
      // riding: stood on the cage's floor; kept inside its walls only while it moves (at the top you step out onto the deck: the user,
      // 2026-11-23, "couldn't exit once I reached the top"); a jump is never held down
      const hold = (y, walls) => { if (P.vy > 0.5) return; P.y = y; P.vy = 0; P.onGround = true; if (!walls) return; const dx = P.x - L.x, dz = P.z - L.z, d = Math.hypot(dx, dz), k = L.r - 0.25; if (d > k) { P.x = L.x + dx / d * k; P.z = L.z + dz / d * k; } };
      if (L.state === 'down') { if (inCage && P.onGround) { L.wait += dt; if (L.wait > 0.6) { L.state = 'up'; L.v = 0; } } else L.wait = 0; }
      else if (L.state === 'up') { L.v = Math.min(L.vmax, L.v + 5 * dt, Math.sqrt(Math.max(0.5, 2 * 5 * (L.top - L.y)))); L.y = Math.min(L.top, L.y + L.v * dt); if (inCage) hold(L.y, true); if (L.y >= L.top) { L.state = 'top'; L.t = 0; } }
      else if (L.state === 'top') { if (inCage) { hold(L.top, false); L.t = 0; } else if ((L.t += dt) > 2.5) L.state = 'back'; }
      else if (L.state === 'back') { L.y = Math.max(0, L.y - Math.min(L.vmax, 12) * dt); if (L.y <= 0) { L.y = 0; L.state = 'down'; L.wait = 0; } }
      L.mesh.position.y = L.y; L.floor.y1 = L.y; L.floor.y0 = L.y - 0.12;
    }
  },
};
