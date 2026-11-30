// MOTOR / OFF, the Lower Ring's old crawler depot (design sheet 5, approved 2026-11-22: https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc).
// The high bay where the ice crawlers came in from the surface, were washed of ice dust and serviced; the night happens inside what it
// was. The lock's inner door at the south (the vestibule joins there); the old suit room is the coat check; the main service pit, under
// glass, is the dance floor; the light rigs ride the crane rails; the bar is the parts counter, its back the wash bay's windows, and
// beyond them the great vehicle door, its lock now a service way inside the newer dome, the depot's name painted over it. The DJ is up
// on the bridge between the galleries, facing the floor. The scenes read the bar, the floor and the panes where the plan puts them
// (js/club.js atBar, onFloor, wallOpen; the campaign's gate and exit in js/campaign.js).
'use strict';

{
  const pitFloor = (x, z) => (Math.abs(x) < 10 && z > -18 && z < 14 ? -0.6 : 0);
  // the walls' light under the galleries: bars of white along each side wall, washing down over the booths
  const washers = []; for (let z = -28; z < 22; z += 6) { washers.push([-29.66, 4.25, z, -29.66, 4.25, z + 4.5, 'white', [1, 0, 0]], [29.66, 4.25, z, 29.66, 4.25, z + 4.5, 'white', [-1, 0, 0]]); }
  PLANS.club = {
    id: 'club',
    parts: [
      // the depot: 60 x 84 m, 15.5 m to the roof; the lock's door at the south, the vehicle door's opening in the north wall
      { k: 'hall', w: 60, d: 84, h: 15.5, t: 0.6, mat: 'dark', floor: 'pave', tile: 4, holes: [[-10, 10, -18, 14]], roof: 'dark', truss: 6,
        openings: [{ side: 's', at: 0, w: 6, h: 4.2 }, { side: 'n', at: 0, w: 16, h: 10 }] },
      { k: 'door', name: 'vehicleDoor', x: 0, z: -42.15, w: 16, h: 10, wicket: [1.8, 2.3] },
      { k: 'sign', text: 'MOTOR / OFF', x: 0, y: 12.2, z: -41.84, w: 12, h: 2.2, colour: '#e23cff', on: 'n' },
      { k: 'glows', list: [[-6, 1.2, -40.4, 9, '#ffd2a0'], [6, 1.2, -40.4, 9, '#ffd2a0']] },
      // the dance floor: the main service pit, 0.6 m down, glass over light (lit from below by the show); a few steps in at its ends
      { k: 'pit', x: 0, z: -2, w: 20, d: 32, depth: 0.6, mat: 'lumen', tile: 2 },
      { k: 'stairs', mat: 'pave', list: [{ x: 0, z: 13.4, w: 4, len: 1.2, rise: 0.6, base: -0.6, up: 1 }, { x: 0, z: -17.4, w: 4, len: 1.2, rise: 0.6, base: -0.6, up: -1 }] },
      // the galleries, the old parts galleries, +4.8 m on their columns, railed and lit along their fronts; the bridge between them over
      // the floor's far end, the DJ on it
      { k: 'slab', name: 'galleryW', x: -24, z: -2, w: 12, d: 56, y: 4.8, mat: 'metal', columns: { xs: [-18.3], zs: [-29.6, -18, -6, 6, 18, 25.6] }, rails: ['e'], edge: { colour: 'rose', face: { e: [1, 0, 0] } } },
      { k: 'slab', name: 'galleryE', x: 24, z: -2, w: 12, d: 56, y: 4.8, mat: 'metal', columns: { xs: [18.3], zs: [-29.6, -18, -6, 6, 18, 25.6] }, rails: ['w'], edge: { colour: 'rose', face: { w: [-1, 0, 0] } } },
      { k: 'slab', name: 'bridge', x: 0, z: -23.1, w: 36, d: 2.6, y: 4.8, mat: 'metal', rails: ['n', 's'], edge: { colour: 'blue', face: { s: [0, 0, 1], n: [0, 0, -1] } } },
      { k: 'counter', name: 'dj', x: 0, z: -23.1, y: 4.8, w: 4, d: 1, h: 1.05, mat: 'dark', glow: [[0.52, 'rose'], [-0.52, 'blue']] },
      { k: 'stairs', list: [{ x: -22, z: 29, w: 3.6, len: 6, rise: 4.8, up: -1 }, { x: 22, z: 29, w: 3.6, len: 6, rise: 4.8, up: -1 }] },
      // the sound: stacks at the floor's north corners and on the bridge either side of the DJ; behind the DJ, an LED wall the length of a
      // crawler, low enough to leave the depot's name over it in sight from the floor
      { k: 'speakers', list: [[-12.4, -19, 's'], [12.4, -19, 's'], [-11.6, 13.6, 'n'], [11.6, 13.6, 'n']], w: 1.3, h: 3.2 },
      { k: 'speakers', list: [[-4.6, -22.7, 's', 4.8], [4.6, -22.7, 's', 4.8]], w: 0.8, h: 1.7 },
      { k: 'screen', name: 'wall', x: 0, y: 5.35, z: -24.62, w: 8.4, h: 2.0, face: 's' },
      // the bar: the parts counter facing the floor; its back the wash bay's glass (each pane its own; a door in the middle, the way
      // out), bottles on glass shelves along it, the depot's shift clock over the door
      { k: 'counter', name: 'bar', x: 0, z: -29, w: 24, d: 1.2, h: 1.1, mat: 'dark', top: 'cream', front: ['white', 's'] },
      { k: 'stools', x0: -11, x1: 11, z: -27.5, step: 1.5 },
      { k: 'glazing', z: -34, panes: [-15, -12, -9, -6, -3, 3, 6, 9, 12, 15], pw: 2.95, h: 5, t: 0.28, hp: 2, frame: 'blue', face: 1 },
      { k: 'walls', list: [[-18, -34, -16.5, -34], [16.5, -34, 18, -34]], h: 5, t: 0.3, mat: 'metal', hp: 30 },
      { k: 'counter', name: 'lintel', x: 0, z: -34, y: 3.2, w: 3.2, d: 0.3, h: 0.3, mat: 'metal', hp: 30 },
      { k: 'sign', text: '00:16', x: 0, y: 4.3, z: -33.7, w: 2.6, h: 0.7, colour: '#ffdda5', clock: true, on: 'lintel' },
      { k: 'sign', text: 'EXIT', x: 0, y: 3.35, z: -33.82, w: 0.9, h: 0.26, colour: '#4fd18a', on: 'lintel' },
      { k: 'shelves', x0: -12, x1: 12, z: -33.66, ys: [1.3, 1.9, 2.5], gap: [-1.6, 1.6], light: 'amber' },
      // the light: eight heads on two gantries riding the crane rails, washes from the rig, a mirror ball; neon up the side walls over
      // the galleries
      { k: 'rig', rails: { xs: [-11, 11], z0: -30, z1: 20, y: 11 }, floor: pitFloor, spread: 2.6,
        gantries: [{ z: -12, heads: [[-7.5, 'rose'], [-2.5, 'blue'], [2.5, 'rose'], [7.5, 'blue']] }, { z: 4, heads: [[-7.5, 'blue'], [-2.5, 'rose'], [2.5, 'blue'], [7.5, 'rose']] }],
        washes: [[-5, -6, 9, 'rose'], [6, 4, 9, 'blue']], ball: [0, 8.4, -4] },
      { k: 'neon', list: washers },
      // under the galleries: booths along the walls, each with its lamp; standing tables between the floor and the columns
      { k: 'booths', list: [[-28.2, -20, 'e'], [-28.2, -8, 'e'], [-28.2, 4, 'e'], [-28.2, 16, 'e'], [28.2, -20, 'w'], [28.2, -8, 'w'], [28.2, 4, 'w'], [28.2, 16, 'w']], len: 3.6, lamp: true, base: 'rose' },
      { k: 'tables', list: [[-14, -12], [-14, 0], [-14, 10], [14, -12], [14, 0], [14, 10]], h: 1.1 },
      // the way in: the old suit room in the south-west corner is the coat check; a rope line before the floor
      { k: 'walls', list: [[-30, 32, -18.2, 32], [-18.2, 32, -18.2, 35.4]], h: 3, t: 0.3 },
      { k: 'counter', x: -18.2, z: 38.7, w: 0.8, d: 6.2, h: 1.1, mat: 'dark', top: 'cream' },
      { k: 'glows', list: [[-24, 2.6, 37, 5, '#ffcf90']] },
      { k: 'rope', z: 28, x0: -10, x1: 10, step: 2, gap: [-2, 2] },
      // the emergency doors, shut, and the exit signs over them and over the way in
      { k: 'counter', name: 'doorW', x: -29.55, z: 0, w: 0.3, d: 1.6, h: 2.3, mat: 'metal', hp: 30 },
      { k: 'counter', name: 'doorE', x: 29.55, z: 0, w: 0.3, d: 1.6, h: 2.3, mat: 'metal', hp: 30 },
      { k: 'sign', text: 'EXIT', x: -29.35, y: 2.7, z: 0, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: Math.PI / 2, on: 'w' },
      { k: 'sign', text: 'EXIT', x: 29.35, y: 2.7, z: 0, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: -Math.PI / 2, on: 'e' },
      { k: 'sign', text: 'EXIT', x: 0, y: 4.55, z: 41.85, w: 0.9, h: 0.26, colour: '#4fd18a', yaw: Math.PI, on: 's' },
      // the night's people (js/crowd.js): the floor full, thickest toward the DJ; along the galleries' rails looking down; at the bar;
      // round the floor's edges, by the booths, a few at the coat check
      { k: 'crowd', groups: [
        { area: [-9.6, 9.6, -16.4, -2], n: 170, kind: 'dance', face: [0, -23], y: -0.6, holes: [[-2.4, 2.4, -18, -16.4]] },
        { area: [-9.6, 9.6, -2, 12.4], n: 95, kind: 'dance', face: [0, -23], y: -0.6, holes: [[-2.4, 2.4, 12.4, 14]] },
        { area: [-21, -18.6, -28.5, 25], n: 34, kind: 'stand', face: 'in', y: 4.8 }, { area: [18.6, 21, -28.5, 25], n: 34, kind: 'stand', face: 'in', y: 4.8 },
        { area: [-11, 11, -27.9, -26.8], n: 20, kind: 'stand', face: [0, -40], gap: 0.72 },
        { area: [-17.2, -10.6, -17, 14], n: 32, kind: 'dance', face: [0, -12] }, { area: [10.6, 17.2, -17, 14], n: 32, kind: 'dance', face: [0, -12] },
        { area: [-25.4, -21.4, -26, 22], n: 16, kind: 'stand', face: 'in' }, { area: [21.4, 25.4, -26, 22], n: 16, kind: 'stand', face: 'in' },
        { area: [-27.5, -20, 33.5, 40], n: 7, kind: 'stand' },
      ] },
    ],
  };
}

// ─── The club slice (?slice=club, 2026-11-28): the Sky-Dome club, to the two locked targets (dev/targets/club_fight_wide.jpg, _close.jpg)
// Behind the switch only (the club above is the game's until the slice is played and kept). An old Earth-tourist dome on the uplands,
// reclaimed as a club: one round room 52 m across under a geodesic frame and pressure glass, Pluto's sky straight through it. A round dance
// floor 26 m across sunk 0.45 m into it, amber light in its seams; the bar a warm arc along the west-north-west of the glass, its people
// behind it; the DJ up on a scaffold riser across the floor to the north-east, speakers stacked either side; the lamp rings hung over
// the floor, a third of them dead after 00:17. No signs on the walls. The dome and its sky are drawn by js/webgpu/looks.js (skyDome,
// danceBowl); this says where, and gives the room its collision and its light.
Object.assign(Plan, {
  // bowl { r, depth, R }: a round floor sunk depth below the rest, r across. Uses 1 sunken floor box + exact O(1) analytic circular rim
  // hooks on World (replacing 1,152 thin boxes that slowed World.near() ~200x per frame while still keeping exact 0.000 m circle precision).
  bowl(p, TA) {
    for (const n of TownStructure.nodes) if (n.ground) { n.alive = false; n.latent = true; if (n.b) { n.b.off = true; const i = World.boxes.indexOf(n.b); if (i >= 0) World.boxes.splice(i, 1); } TownStructure.draw(n); }
    if (TA.L && Plan.owns(TA.L)) TA.L.seamIn = null;
    const [w, d] = (TA.L && TA.L.size) || [p.R * 2 + 8, p.R * 2 + 8], X = w / 2, Z = d / 2, r = p.r, down = -p.depth;
    // One base ground box at the sunken dancefloor depth; the outer terrace (hypot(x,z) >= r) at y=0 is solved analytically below
    World.box({ x0: -X, x1: X, y0: down - 0.6, y1: down, z0: -Z, z1: Z, ground: true });
    World._clubBowl = { r, r2: r * r, depth: p.depth, layout: World.layout };
    if (!World._clubBowlHooked) {
      World._clubBowlHooked = true;
      const bowl = () => (World._clubBowl && World.layout === World._clubBowl.layout ? World._clubBowl : null);
      const origGround = World.groundAt;
      World.groundAt = function (x, z, fromY = 1e9) {
        let best = origGround.call(this, x, z, fromY);
        const B = bowl();
        if (B && x * x + z * z >= B.r2 && 0 <= fromY + 0.05 && 0 > best) best = 0;
        return best;
      };
      const origSolid = World.solidAt;
      World.solidAt = function (x, y, z) {
        const B = bowl();
        if (B && x * x + z * z >= B.r2 && y < 0 && y > -B.depth - 0.6) return true;
        return origSolid.call(this, x, y, z);
      };
      const origMove = World.moveBody;
      World.moveBody = function (b, dt) {
        const B = bowl(), step = b.step ?? b.snap, prevY = b.y;
        const res = origMove.call(this, b, dt);
        if (B && b.y < -0.02 && b.y + b.h > -B.depth - 0.6) {
          const dist = Math.hypot(b.x, b.z), lim = B.r - (b.r || 0);
          const canStep = step && (0 - prevY <= B.depth + 0.06) && this.headroom(b, 0);
          if (canStep) {
            if (dist >= B.r) { b.y = 0; if (b.vy < 0) b.vy = 0; res.ground = true; }
          } else if (dist > lim && dist > 1e-5) {
            const nx = -b.x / dist, nz = -b.z / dist;
            b.x = -nx * lim; b.z = -nz * lim;
            const vn = b.vx * nx + b.vz * nz;
            if (vn < 0) { b.vx -= nx * vn; b.vz -= nz * vn; }
            res.wall = true; res.wallN = [nx, nz];
          }
        }
        return res;
      };
      const origRay = World.raycast;
      World.raycast = function (ox, oy, oz, dx, dy, dz, maxD) {
        let hit = origRay.call(this, ox, oy, oz, dx, dy, dz, maxD);
        const B = bowl(); if (!B) return hit;
        let best = hit ? hit.d : maxD;
        if (dy < -1e-6) {
          const t = (0 - oy) / dy;
          if (t > 0.01 && t < best) {
            const hx = ox + dx * t, hz = oz + dz * t;
            if (hx * hx + hz * hz >= B.r2) { best = t; hit = { d: t, x: hx, y: 0, z: hz, nx: 0, ny: 1, nz: 0, box: null }; }
          }
        }
        const a = dx * dx + dz * dz;
        if (a > 1e-9) {
          const hb = ox * dx + oz * dz, c = ox * ox + oz * oz - B.r2, disc = hb * hb - a * c;
          if (disc >= 0) {
            const sq = Math.sqrt(disc);
            for (const t of [(-hb - sq) / a, (-hb + sq) / a]) {
              if (t <= 0.01 || t >= best) continue;
              const hy = oy + dy * t;
              if (hy >= -B.depth && hy <= 0) {
                const hx = ox + dx * t, hz = oz + dz * t, inv = 1 / B.r;
                best = t; hit = { d: t, x: hx, y: hy, z: hz, nx: -hx * inv, ny: 0, nz: -hz * inv, box: null };
              }
            }
          }
        }
        return hit;
      };
    }
    TownStructure.flush(); World.index();
    if (typeof WGPU !== 'undefined' && WGPU.Looks && WGPU.Looks.danceBowl) TA.G.add(WGPU.Looks.danceBowl({ r: p.r, depth: p.depth, R: p.R, rings: p.rings, bar: p.bar, pools: p.pools }));
  },
  // skydome { R, crown, foot, open: [azimuth°, width], rings: [[r, y]], lamps: per ring, sky }: the dome (looks.js draws its glass, frame,
  // lamp rings, cables, tarps and the sky beyond); here its footing, a wall of alloy plates round the glass's foot you can't pass, a way
  // in through it, and the rings' light (lamps a ring, as the room's real lights)
  skydome(p, TA) {
    const R = p.R, n = 64, [oa, ow] = p.open || [180, 0], open = (a) => { const d = Math.abs(((a - oa * Math.PI / 180 + Math.PI * 3) % (Math.PI * 2)) - Math.PI); return d * R < ow / 2; };
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) / n * Math.PI * 2; if (open(a)) continue; const x = Math.sin(a) * R, z = -Math.cos(a) * R, len = Math.PI * 2 * R / n + 0.08;
      TA.box(x, p.foot / 2, z, len, p.foot, 0.5, 'metal', false, { hp: 99, ry: -a });
      World.box({ x0: x - 0.5, x1: x + 0.5, y0: 0, y1: p.foot + 6, z0: z - 0.5, z1: z + 0.5 });
    }
    const D = typeof WGPU !== 'undefined' && WGPU.Looks && WGPU.Looks.skyDome ? WGPU.Looks.skyDome(p) : null; if (D) TA.G.add(D.group);
    (p.rings || []).forEach(([r, y], j) => { for (let k = 0; k < (p.lamps || 4); k++) { const a = (k + 0.25 + j * 0.37) / (p.lamps || 4) * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, f = TA.box(x, y + 0.05, z, 0.3, 0.14, 0.3, 'metal', false, { hp: 99 }); TA.glowAt(x, y - 0.4, z, 11, '#ffa040', f); this.tag(TA, 'ring', j * 10 + k); } });
  },
  // the last light a part put in, named for the room's light (js/webgpu/light.js under the slice: what it keeps of its budget, how each one
  // breathes with the music: the lamp rings, the bar, the DJ, the lounge's lamps, the mezzanine's)
  tag(TA, tag, i = 0) { const L = TA.lights[TA.lights.length - 1]; if (L) { L.tag = tag; L.tagI = i; } },
  // arcbar { r, from, to (azimuth°), h, d }: a bar bent round an arc of the room, facing its middle: the counter in pieces you can break,
  // its front a warm glow, its top, stools before it; the back bar along the glass, lit shelves and bottles on them
  arcbar(p, TA) {
    const a0 = p.from * Math.PI / 180, a1 = p.to * Math.PI / 180, L = Math.abs(a1 - a0) * p.r, n = Math.max(2, Math.round(L / 1.25)), h = p.h || 1.1, d = p.d || 1;
    const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
    const segs = [], fronts = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (i + 0.5) / n, [x, z] = at(a, p.r), w = L / n + 0.04, ry = -a;
      const c = TA.box(x, h / 2, z, w, h, d, 'dark', true, { hp: 6, ry }); segs.push(c);
      // (Track 6A, 2026-11-30, club_fight_wide.jpg's left: the counter's front a warm backlit amber slab, onyx-like, veined, its panels
      // framed; drawn by js/webgpu/looks.js barFront over the dark carcass, each panel gone with its piece of counter)
      { const [fx, fz] = at(a, p.r - d / 2 - 0.014); fronts.push({ n: c, x: fx, z: fz, ry, w: w - 0.05, y0: 0.09, y1: h - 0.1 }); }
      TA.box(x, h + 0.025, z, w + 0.02, 0.05, d + 0.16, 'metal', false, { hp: 1, ry, supports: [c] }); // (the counter top dark metal: the reviewed slice, 2026-11-28, had a blinding block of amber here)
      { const [fx, fz] = at(a, p.r - d / 2 - 0.09); TA.box(fx, h - 0.06, fz, w - 0.02, 0.025, 0.02, 'amber', false, { hp: 1, ry, supports: [c], face: [0, -1, 0] }); } // (the warm wash under the counter's lip, down its dark front)
      const [bx, bz] = at(a, p.r + 2.4), back = TA.box(bx, 1.5, bz, w, 3, 0.3, 'dark', true, { hp: 20, ry });
      const [sx0, sz0] = at(a, p.r + 2.1);
      for (const y of [1.15, 1.75, 2.35]) { const s = TA.box(sx0, y, sz0, w - 0.1, 0.035, 0.3, 'glass', false, { hp: 1, ry, supports: [back] }); this.drinks(TA, sx0, y + 0.02, sz0, 0.2, s, i * 7 + y * 10); }
      TA.box(sx0, 1.1, sz0, Math.min(0.78, w - 0.06), 0.025, 0.04, 'amber', false, { hp: 1, ry, supports: [back] });
      // (wave 3, 2026-11-28, the user: "the Club ... is bare"; dev/targets/club_fight_wide.jpg's bar glows from behind its bottles): the back
      // bar backlit, a warm panel behind the shelves, a thin light under each shelf, the bottles on every shelf of every bay
      { const [px, pz] = at(a, p.r + 2.23); TA.box(px, 1.75, pz, w - 0.14, 1.55, 0.02, 'dim', false, { hp: 1, ry, supports: [back], face: [-Math.sin(a), 0, Math.cos(a)], tint: '#8a3c14' }); } // (a deep amber glow behind the bottles, not a cream page: tinted down)
      for (const y of [1.72, 2.32]) TA.box(sx0, y - 0.03, sz0, w - 0.3, 0.012, 0.02, 'amber', false, { hp: 1, ry, supports: [back] });
      // the footrest, a scuffed rail low along the counter's front on its brackets; the canopy beam over the back bar
      { const [fx, fz] = at(a, p.r - d / 2 - 0.32); TA.box(fx, 0.24, fz, w + 0.03, 0.045, 0.045, 'metal', false, { hp: 2, ry, supports: [c] }); if (i % 2 === 0) TA.box(fx, 0.12, fz, 0.04, 0.24, 0.04, 'metal', false, { hp: 2, ry, supports: [c] }); }
      { const [kx, kz] = at(a, p.r + 2.55); TA.box(kx, 3.2, kz, w + 0.02, 0.22, 0.3, 'metal', false, { hp: 20, ry, supports: [back] }); }
      if (i % 2 === 0) this.drinks(TA, x, h + 0.05, z, 0.25, c, i * 13 + 5);
      if (i % 2 === 1) { const [sx, sz] = at(a, p.r - d / 2 - 0.75), s = TA.cyl(sx, 0.38, sz, 0.05, 0.76, 'metal', true, { hp: 2 }); TA.cyl(sx, 0.78, sz, 0.2, 0.06, 'dark', false, { supports: [s] }); }
    }
    for (let k = 0; k < 4; k++) { const [x, z] = at(a0 + (a1 - a0) * (k + 0.5) / 4, p.r - 1); TA.glowAt(x, 1.2, z, 7, '#ffae5a', segs[Math.min(n - 1, Math.floor((k + 0.5) / 4 * n))]); this.tag(TA, 'bar', k); }
    // the back bar's own warm bounce, behind the bottles toward the floor (Track 6A: the shelves read lit, the patrons behind the counter rimmed)
    for (let k = 0; k < 2; k++) { const [x, z] = at(a0 + (a1 - a0) * (k + 0.5) / 2, p.r + 1.6); TA.glowAt(x, 2.1, z, 4.2, '#ff9a48', segs[Math.min(n - 1, Math.floor((k + 0.5) / 2 * n))]); this.tag(TA, 'backbar', k); }
    // the stanchions: posts behind the counter up to the canopy, each tied back to it
    for (let k = 0; k <= 5; k++) { const a = a0 + (a1 - a0) * k / 5, [x, z] = at(a, p.r + 0.9), [bx, bz] = at(a, p.r + 2.55); const post = TA.cyl(x, 1.6, z, 0.07, 3.2, 'metal', true, { hp: 30 }); TA.beam([x, 3.15, z], [bx, 3.15, bz], 0.09, 'metal', post); }
    if (typeof WGPU !== 'undefined' && WGPU.Looks && WGPU.Looks.barFront) TA.G.add(WGPU.Looks.barFront(fronts));
  },
  // mezz { r0, r1, from, to (azimuth°), y }: the old observation lounge's upper balcony, bent round the bar's side of the dome (Track 6A,
  // 2026-11-30, club_fight_wide.jpg's upper left, club_fight_close.jpg's): a deck on columns behind the back bar and hangers up to the dome's
  // frame, its front a dark fascia with a warm amber strip under its lip and its underside glowing amber, a railing with a warm line under its
  // handrail and lanterns on it, people along it looking down at the floor. The deck is a picture to stand people on (its pieces break, it
  // is not walked: a turned box's collision is its unturned one, js/town.js add)
  mezz(p, TA) {
    const a0 = p.from * Math.PI / 180, a1 = p.to * Math.PI / 180, y = p.y, r0 = p.r0, r1 = p.r1, rm = (r0 + r1) / 2, n = Math.max(4, Math.round(Math.abs(a1 - a0) * r1 / 1.5));
    const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r], dA = (a1 - a0) / n, people = [];
    const domeY = (r) => (p.foot || 2.6) + (p.crown || 19) * Math.sqrt(Math.max(0, 1 - (r / (p.R || 26)) ** 2));
    // the columns behind the back bar, one every third bay, each holding its three bays of deck (cut one and they come down, and all on them)
    const cols = []; for (let i = 0; i < n; i += 3) { const a = a0 + dA * (i + 0.5), [cx, cz] = at(a, r1 - 0.7), col = TA.cyl(cx, (y - 0.13) / 2, cz, 0.14, y - 0.13, 'metal', true, { hp: 40 }); TA.box(cx, y - 0.2, cz, 0.36, 0.14, 0.36, 'metal', false, { hp: 99, ry: -a, supports: [col] }); cols.push(col); }
    for (let i = 0; i < n; i++) {
      const a = a0 + dA * (i + 0.5), ry = -a, wOut = Math.abs(dA) * r1 + 0.06, wIn = Math.abs(dA) * r0 + 0.04, [x, z] = at(a, rm);
      const deck = TA.box(x, y, z, wOut, 0.26, r1 - r0, 'metal', false, { hp: 60, ry, supports: [cols[Math.floor(i / 3)]] });
      { const [fx, fz] = at(a, r0 + 0.06); const fas = TA.box(fx, y - 0.12, fz, wIn, 0.56, 0.12, 'dark', false, { hp: 20, ry, supports: [deck] });
        const [sx, sz] = at(a, r0 + 0.16); TA.box(sx, y - 0.42, sz, wIn, 0.035, 0.05, 'amber', false, { hp: 1, ry, supports: [fas], face: [0, -1, 0] }); }
      { const [ux, uz] = at(a, r0 + 1.15); TA.box(ux, y - 0.145, uz, wIn + 0.1, 0.02, 1.7, 'dim', false, { hp: 1, ry, supports: [deck], face: [0, -1, 0], tint: '#b0561c' }); } // (the underside's warm glow near its edge)
      { const [ux, uz] = at(a, r0 + 3.2); TA.box(ux, y - 0.15, uz, Math.abs(dA) * (r0 + 3.2), 0.02, 2.2, 'dim', false, { hp: 1, ry, supports: [deck], face: [0, -1, 0], tint: '#4a240e' }); }
      // the railing: a post a bay, the handrail, a mid rail, a warm line under the handrail toward the floor
      { const [px, pz] = at(a0 + dA * i, r0 + 0.18); TA.box(px, y + 0.6, pz, 0.05, 0.95, 0.05, 'metal', false, { hp: 4, ry, supports: [deck] });
        const [hx, hz] = at(a, r0 + 0.18), hand = TA.box(hx, y + 1.08, hz, wIn + 0.02, 0.06, 0.08, 'metal', false, { hp: 4, ry, supports: [deck] });
        TA.box(hx, y + 0.62, hz, wIn, 0.035, 0.035, 'metal', false, { hp: 3, ry, supports: [deck] });
        const [lx, lz] = at(a, r0 + 0.13); TA.box(lx, y + 1.035, lz, wIn - 0.06, 0.014, 0.014, 'dim', false, { hp: 1, ry, supports: [hand], tint: '#e08a3c' });
        if (i % 4 === 2) { const lamp = TA.cyl(hx, y + 1.25, hz, 0.07, 0.24, 'amber', false, { hp: 1, supports: [hand] }); TA.cyl(hx, y + 1.385, hz, 0.09, 0.025, 'metal', false, { hp: 1, supports: [lamp] }); } }
      // the hangers from the deck's edge up into the dome's frame, every third bay
      if (i % 3 === 1) { const [hx, hz] = at(a, r0 + 0.45); TA.beam([hx, y + 0.13, hz], [hx, domeY(r0 + 0.45) - 0.2, hz], 0.035, 'metal', deck); }
    }
    // organic clustered patrons along the balcony rail (groups of 2-3 leaning near the rail & a few slightly back, never evenly-spaced fence posts)
    { const clusters = [0.09, 0.13, 0.16, 0.28, 0.32, 0.44, 0.47, 0.50, 0.64, 0.68, 0.72, 0.83, 0.87, 0.91];
      const lim = Math.min(p.people || 14, clusters.length);
      for (let k = 0; k < lim; k++) {
        const u = clusters[k], aa = a0 + (a1 - a0) * u, rr = r0 + 0.58 + ((k * 37) % 7) * 0.14;
        const [qx, qz] = at(aa, rr), turn = ((k * 53) % 9 - 4) * 0.1;
        people.push([qx, qz, Math.atan2(-qx, -qz) + turn, y + 0.13]);
      } }
    // the stair up to it behind the back bar, under the deck's far end (its look: treads on two stringers, not walked)
    { const rS = r1 - 1.7, span = 6 / rS * Math.sign(dA), aT = a1 - dA * 0.4, aB = aT - span;
      const str = [-0.55, 0.55].map((off) => { const [ax, az] = at(aT, rS + off), [bx, bz] = at(aB, rS + off); return TA.beam([ax, y - 0.1, az], [bx, 0.05, bz], 0.06, 'metal'); });
      for (let s = 1; s < 15; s++) { const u = s / 15, aa = aT - span * u, [tx, tz] = at(aa, rS); TA.box(tx, (y - 0.1) * (1 - u), tz, 0.3, 0.05, 1.2, 'metal', false, { hp: 4, ry: -aa, supports: str }); } }
    if (people.length) this.patrons({ list: people, state: 'civil' }, TA);
  },
  // stacks { list: [[x, z, face, y]], w, h }: the speaker stacks (Plan.speakers) with their cones' rims lit a breath of amber, each with its box
  stacks(p, TA) {
    const n0 = TownStructure.nodes.length; this.speakers(p, TA);
    const boxes = TownStructure.nodes.slice(n0).filter((q) => q.mat === 'dark' && q.solid), w = p.w || 1.1, h = p.h || 2.8;
    for (const [x, z, f, y = 0] of p.list) {
      const ns = f === 'n' || f === 's', s = f === 's' || f === 'e' ? 1 : -1, o = 0.8 / 2 + 0.035, own = boxes.filter((q) => Math.abs(q.x - x) < 0.05 && Math.abs(q.z - z) < 0.05), sub = own[0], top = own[1] || own[0];
      for (const [yy, rr] of [[y + h * 0.18, Math.min(w * 0.36, h * 0.12)], [y + h * 0.52, Math.min(w * 0.3, h * 0.1)], [y + h * 0.84, Math.min(w * 0.3, h * 0.1)]]) {
        const par = yy > y + h * 0.36 ? top : sub, px = ns ? x : x + s * o, pz = ns ? z + s * o : z, rot = ns ? { rx: Math.PI / 2 } : { rz: Math.PI / 2 };
        if (!par) continue;
        TA.cyl(px, yy, pz, rr, 0.016, 'dim', false, { hp: 1, ...rot, supports: [par], tint: '#6e3610' });
        TA.cyl(ns ? px : px + s * 0.008, yy, ns ? pz + s * 0.008 : pz, rr * 0.86, 0.016, 'dark', false, { hp: 1, ...rot, supports: [par] });
        TA.cyl(ns ? px : px + s * 0.016, yy, ns ? pz + s * 0.016 : pz, rr * 0.22, 0.016, 'metal', false, { hp: 1, ...rot, supports: [par] });
      }
    }
  },
  // lounge { list: [[azimuth°, r, span°]] }: the booths round the terrace, each a bench bent round its arc facing the floor, its back high,
  // a low round table before it with an amber lamp on it and drinks, two stools across the table. All of it breakable
  lounge(p, TA) {
    const at = (deg, r) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, -Math.cos(a) * r, a]; };
    for (const [az, r, span] of p.list) {
      const n = Math.max(3, Math.round(span / 4)), segL = span * Math.PI / 180 * r / n;
      for (let i = 0; i < n; i++) {
        const d = az - span / 2 + span * (i + 0.5) / n, [x, z, a] = at(d, r), ry = -a, [bx, bz] = at(d, r + 0.42), [fx, fz] = at(d, r - 0.4);
        const seat = TA.box(x, 0.23, z, segL + 0.03, 0.46, 0.78, 'dark', true, { hp: 4, ry });
        TA.box(bx, 0.72, bz, segL + 0.03, 0.62, 0.2, 'dark', false, { hp: 3, ry, supports: [seat] });
        TA.box(bx, 1.05, bz, segL + 0.03, 0.05, 0.24, 'metal', false, { hp: 2, ry, supports: [seat] }); // (the back's metal cap)
        { const [cx, cz] = at(d, r + 0.3); TA.box(cx, 1.03, cz, segL - 0.02, 0.014, 0.014, 'dim', false, { hp: 1, ry, supports: [seat], tint: '#c86a2a' }); } // (a thin warm line along the back's top: the booth's curve read against the dark wall)
        TA.box(fx, 0.05, fz, segL - 0.06, 0.02, 0.02, 'dim', false, { hp: 1, ry, supports: [seat], face: [0, -1, 0] }); // (a breath of amber under the seat's front)
      }
      const [tx, tz] = at(az, r - 1.45), tb = TA.cyl(tx, 0.27, tz, 0.11, 0.54, 'metal', true, { hp: 3 }), top = TA.cyl(tx, 0.56, tz, 0.62, 0.05, 'dark', false, { supports: [tb], hp: 2 });
      const lamp = TA.cyl(tx, 0.74, tz, 0.1, 0.3, 'amber', false, { supports: [top], hp: 1 }); TA.cyl(tx, 0.9, tz, 0.13, 0.035, 'metal', false, { supports: [lamp], hp: 1 }); TA.cyl(tx, 0.6, tz, 0.13, 0.03, 'metal', false, { supports: [lamp], hp: 1 }); // (a lantern: its glass lit, a cap and a foot)
      TA.glowAt(tx, 1.15, tz, 3.8, '#ffb468', lamp); this.tag(TA, 'lounge', az);
      this.drinks(TA, tx, 0.585, tz, 0.42, top, (az * 7 + r * 3) | 0);
      for (const da of [-span * 0.28, span * 0.28]) { const [sx, sz] = at(az + da, r - 2.5), st = TA.cyl(sx, 0.24, sz, 0.05, 0.48, 'metal', true, { hp: 2 }); TA.cyl(sx, 0.5, sz, 0.2, 0.05, 'dark', false, { supports: [st] }); }
    }
  },
  // lowtables { list: [[azimuth°, r, k]] }: low round club tables with three stools each, nearer the floor; a lamp on every other one
  lowtables(p, TA) {
    for (const [az, r, k = 0] of p.list) {
      const a = az * Math.PI / 180, x = Math.sin(a) * r, z = -Math.cos(a) * r, tb = TA.cyl(x, 0.3, z, 0.08, 0.6, 'metal', true, { hp: 2 }), top = TA.cyl(x, 0.62, z, 0.46, 0.04, 'dark', false, { supports: [tb], hp: 2 });
      if (k % 2 === 0) { const l = TA.cyl(x, 0.78, z, 0.085, 0.26, 'amber', false, { supports: [top], hp: 1 }); TA.cyl(x, 0.92, z, 0.11, 0.03, 'metal', false, { supports: [l], hp: 1 }); }
      this.drinks(TA, x, 0.64, z, 0.3, top, (az * 5 + r * 13) | 0);
      for (let j = 0; j < 3; j++) { const b = a + 0.9 + j * 2.1 + k * 0.4, sx = x + Math.sin(b) * 0.95, sz = z - Math.cos(b) * 0.95, st = TA.cyl(sx, 0.36, sz, 0.045, 0.72, 'metal', true, { hp: 2 }); TA.cyl(sx, 0.74, sz, 0.19, 0.05, 'dark', false, { supports: [st] }); }
    }
  },
  // riser { x, z, yaw, w, d, h }: an improvised stage of scaffold: its deck on tube legs, cross-braced, a frame at the back, the DJ's desk
  // at its front lit amber, speakers stacked either side on the floor
  riser(p, TA) {
    const c = Math.cos(p.yaw), s = Math.sin(p.yaw), at = (u, v) => [p.x + u * c + v * s, p.z - u * s + v * c], h = p.h;
    const [dx, dz] = at(0, 0), deck = TA.box(dx, h - 0.08, dz, p.w, 0.16, p.d, 'metal', true, { hp: 40, ry: p.yaw });
    // (Track 6A, 2026-11-30, the supports audit: every tube, brace and strip of the riser hangs off the deck, so breaking the deck brings its
    // frame and its trim down with it; the legs stand on the floor and hold it)
    for (const u of [-p.w / 2 + 0.1, 0, p.w / 2 - 0.1]) for (const v of [-p.d / 2 + 0.1, p.d / 2 - 0.1]) { const [x, z] = at(u, v); TA.cyl(x, (h - 0.16) / 2, z, 0.05, h - 0.16, 'metal', false, { hp: 99, supports: [deck] }); }
    for (const v of [-p.d / 2 + 0.1, p.d / 2 - 0.1]) { const [x0, z0] = at(-p.w / 2 + 0.1, v), [x1, z1] = at(p.w / 2 - 0.1, v); TA.beam([x0, 0.1, z0], [x1, h - 0.2, z1], 0.05, 'metal', deck); }
    for (const u of [-p.w / 2 + 0.1, p.w / 2 - 0.1]) { const [x0, z0] = at(u, -p.d / 2 + 0.1); TA.beam([x0, h, z0], [x0, h + 3.4, z0], 0.05, 'metal', deck); }
    { const [x0, z0] = at(-p.w / 2 + 0.1, -p.d / 2 + 0.1), [x1, z1] = at(p.w / 2 - 0.1, -p.d / 2 + 0.1); TA.beam([x0, h + 3.4, z0], [x1, h + 3.4, z1], 0.06, 'metal', deck); TA.beam([x0, h + 1.05, z0], [x1, h + 1.05, z1], 0.04, 'metal', deck); }
    // the DJ's desk: its front a warm panel with five lit slats (the console seen from the floor, club_fight_wide.jpg's riser), the mixer's
    // small lights on its top, its light over the desk breathing with the music (light.js, 'dj')
    { const [x, z] = at(0, p.d / 2 - 0.7), desk = TA.box(x, h + 0.5, z, 2.6, 1, 0.8, 'dark', false, { hp: 8, ry: p.yaw, supports: [deck] });
      const [fx, fz] = at(0, p.d / 2 - 0.29); TA.box(fx, h + 0.55, fz, 0.75, 0.05, 0.02, 'amber', false, { hp: 1, ry: p.yaw, supports: [desk] }); TA.glowAt(fx, h + 1.2, fz, 6, '#ffb060', desk); this.tag(TA, 'dj', 0);
      const [px, pz] = at(0, p.d / 2 - 0.285); TA.box(px, h + 0.47, pz, 2.4, 0.8, 0.012, 'dim', false, { hp: 2, ry: p.yaw, supports: [desk], tint: '#6a2c0c' });
      for (let i = 0; i < 5; i++) { const [sx, sz] = at(-0.96 + i * 0.48, p.d / 2 - 0.278); TA.box(sx, h + 0.47, sz, 0.05, 0.62, 0.012, 'dim', false, { hp: 1, ry: p.yaw, supports: [desk] }); }
      for (let i = 0; i < 7; i++) { const [kx, kz] = at(-0.9 + i * 0.3, p.d / 2 - 0.62 - (i % 2) * 0.18); TA.box(kx, h + 1.012, kz, 0.06, 0.02, 0.06, i % 3 ? 'amber' : 'white', false, { hp: 1, ry: p.yaw, supports: [desk] }); }
      // the uplights at the deck's front foot, warm on the deck's edge and the desk
      for (const u of [-p.w / 2 + 0.5, p.w / 2 - 0.5]) { const [ux, uz] = at(u, p.d / 2 + 0.35), can = TA.cyl(ux, 0.12, uz, 0.12, 0.24, 'metal', false, { hp: 3, supports: [deck] }); TA.cyl(ux, 0.245, uz, 0.1, 0.012, 'amber', false, { hp: 1, supports: [can] }); }
    }
    // (the back frame a dark scaffold truss, not a lit outline: the final pass, 2026-11-28, after review: the second pass's amber tubes up
    // both posts and along the top beam read as a glowing wireframe box against the Solar Gate behind it. Now a second chord under the top
    // beam with a zig-zag of braces between them, and a second tube beside each post laddered to it, all unlit metal; the warmth comes low
    // and small instead, a strip along the desk's top lip, the console's, the deck's front edge and the stacks' back edges, so the Gate
    // and the Heart's spire stay the horizon's only lit shapes)
    { const [x0, z0] = at(-p.w / 2 + 0.1, -p.d / 2 + 0.1), [x1, z1] = at(p.w / 2 - 0.1, -p.d / 2 + 0.1), yT = h + 3.4, yB = h + 2.95, n = 8;
      TA.beam([x0, yB, z0], [x1, yB, z1], 0.04, 'metal', deck);
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, lx = (q) => x0 + (x1 - x0) * q, lz = (q) => z0 + (z1 - z0) * q; TA.beam([lx(a), i % 2 ? yT : yB, lz(a)], [lx(b), i % 2 ? yB : yT, lz(b)], 0.022, 'metal', deck); } }
    for (const u of [-p.w / 2 + 0.1, p.w / 2 - 0.1]) { const [xa, za] = at(u, -p.d / 2 + 0.1), [xb, zb] = at(u, -p.d / 2 + 0.5); TA.beam([xb, h, zb], [xb, h + 3.4, zb], 0.035, 'metal', deck);
      for (let k = 0; k < 6; k++) { const y0 = h + 0.3 + k * 0.52; TA.beam([xa, y0, za], [xb, y0 + 0.52, zb], 0.018, 'metal', deck); } }
    { const [x, z] = at(0, p.d / 2 - 0.3); TA.box(x, h + 1.0, z, 2.4, 0.018, 0.018, 'dim', false, { hp: 2, ry: p.yaw, supports: [deck] }); } // (the desk's top lip, a breath of warm)
    { const [x, z] = at(0, p.d / 2 + 0.02); TA.box(x, h - 0.17, z, p.w - 0.1, 0.02, 0.02, 'amber', false, { hp: 2, ry: p.yaw, supports: [deck], face: [0, -1, 0] }); } // (the deck's front edge, low, warm)
    const L = []; for (const u of [-p.w / 2 - 0.9, p.w / 2 + 0.9]) { const [x, z] = at(u, 0.3); L.push([x, z, 's']); }
    const n0 = TownStructure.nodes.length; this.stacks({ list: L, w: 1.2, h: 3.4 }, TA);
    const stack = TownStructure.nodes.slice(n0).filter((q) => q.mat === 'dark' && q.solid);
    for (const u of [-p.w / 2 - 0.9, p.w / 2 + 0.9]) for (const e of [-0.62, 0.62]) { const [x, z] = at(u + e, 0.3 - 0.42), [sx, sz] = at(u, 0.3), own = stack.filter((q) => Math.abs(q.x - sx) < 0.05 && Math.abs(q.z - sz) < 0.05).pop(); TA.box(x, 1.7, z, 0.025, 3.3, 0.025, 'dim', false, { hp: 2, ry: p.yaw, supports: own ? [own] : [] }); } // (the stacks' back edges, a breath of amber)
  },
  // patrons { list: [[x, z, yaw]], state: 'civil' | 'taken' }: people who stand where they are, as the slice's faceless shades
  // (js/webgpu/figure.js: one draw for all of them; their eyes dim amber while they are themselves, blue once taken)
  // (a fourth number in an entry: the height they stand at, for people up on a deck that isn't walked: the mezzanine's)
  patrons(p, TA) { if (typeof WGPU !== 'undefined' && WGPU.Figures && WGPU.Figures.patrons) TA.G.add(WGPU.Figures.patrons(p.list.map(([x, z, yaw, y]) => [x, y ?? World.groundAt(x, z, 3), z, yaw]), p.state)); },
});

if (typeof location !== 'undefined' && /[?&]slice=club\b/.test(location.search)) {
  // the bar's arc as azimuths from north (−z) toward east (+x); the people behind it, facing the floor
  const BAR = [262, 318], bar = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
  // the lounge's booths [azimuth°, radius, span°] round the terrace (clear of the bar's arc, the DJ's riser near 20° and the way in at 180°),
  // the low tables [azimuth°, radius, k] nearer the floor; their lamps' light pooled on the metal floor by the bowl's shader (no lights paid)
  const LOUNGE = [[52, 22.6, 20], [84, 22.8, 22], [116, 22.8, 22], [148, 22.6, 20], [212, 22.6, 20], [240, 22.6, 18], [338, 22.6, 18]];
  const LOWT = [[68, 16.6, 0], [100, 16.4, 1], [132, 16.6, 2], [160, 16.8, 3], [200, 16.8, 4], [226, 16.4, 5], [346, 16.8, 6]];
  const POOLS = [...LOUNGE.map(([d, r]) => [...bar(d, r - 1.45), 2.4, 1]), ...LOWT.filter((t) => t[2] % 2 === 0).map(([d, r]) => [...bar(d, r), 1.8, 0.7])];
  const behind = []; for (let i = 0; i < 11; i++) { const d = BAR[0] + 4 + i * (BAR[1] - BAR[0] - 8) / 10, [x, z] = bar(d, 20.4 + (i % 3) * 0.3); behind.push([x, z, Math.atan2(-x, -z) + (i % 2 ? 0.25 : -0.2)]); }
  PLANS.club = {
    id: 'club', gate: false, // (no door on a wall: the way in is the gap in the footing, south)
    own: true, // (Track 6A, 2026-11-30: the plan is the whole place: none of the town's generic fill, its floor strips, props, crates or vestibule, js/town.js)
    parts: [
      { k: 'bowl', r: 13, depth: 0.45, lift: 30, reach: 27.5, R: 26, // (rings, bar: what its satin floor reflects, js/webgpu/looks.js danceBowl: the lamp rings below, the bar's lit front)
        rings: [[5.5, 12.4], [10, 11], [15, 9.6]], bar: { r: 18.7, a0: (BAR[0] - 360) * Math.PI / 180, a1: (BAR[1] - 360) * Math.PI / 180, h: 1.1 }, pools: POOLS },
      { k: 'skydome', R: 26, crown: 19, foot: 2.6, open: [180, 6], rings: [[5.5, 12.4], [10, 11], [15, 9.6]], lamps: 4, tarps: 12, cables: 22,
        lowTarps: 9, scaffold: [[44, 3], [128, 2], [226, 3], [350, 2]], // (wave 3: patched cloth between the lower ribs; maintenance scaffolds against the glass, [azimuth°, bays])
        sky: { gate: [20, 520, 95, 48], spire: [4, 700, 230], colony: true } },
      { k: 'arcbar', r: 19.2, from: BAR[0], to: BAR[1], h: 1.1, d: 1 },
      { k: 'mezz', r0: 18.3, r1: 24.6, from: 252, to: 326, y: 4.6, R: 26, crown: 19, foot: 2.6, people: 14 }, // (the balcony over the bar's side, Track 6A)
      { k: 'riser', x: 6.5, z: -18.5, yaw: -0.35, w: 6, d: 3.2, h: 1.8 },
      { k: 'tables', list: [bar(258, 15.4), bar(283, 15.2), bar(306, 15.4), bar(330, 15.8), [-14.5, 6.5], [12.5, 9.5], [16, -4]], h: 1.1 },
      { k: 'stools', x0: 14.6, x1: 17.6, z: 1.6, step: 1.5 },
      // (wave 3, 2026-11-28, the user: "The Club and the outside world are bare"): the terrace dressed to dev/targets/club_fight_close.jpg's
      // lounge, the round floor left clear for the fight: booths round the glass, low tables with lamps and stools nearer the floor, speaker
      // towers stacked beside the DJ's truss
      { k: 'lounge', list: LOUNGE },
      { k: 'lowtables', list: LOWT },
      { k: 'stacks', list: [[-0.4, -20.8, 's'], [13.8, -15.2, 's']], w: 1.3, h: 4.6 },
      { k: 'stacks', list: [[-1.8, -20.4, 's'], [14.9, -14.2, 's']], w: 1.0, h: 2.2 },
      { k: 'patrons', list: behind, state: 'civil' },
    ],
  };
}
