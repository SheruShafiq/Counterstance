// Places are designed before they are built (the user, 2026-11-22, of the old ones: "these architectures and structures of location
// aren't thought through or planned at all"). A place is a plan in metres, written as data (js/plans/), and this one builder turns any
// plan into the place kit's pieces (TownArt: panels with their own collision and health, lamps, signs, lit strips), so a place's
// geometry, collision, destruction and light all come from its plan, the same way for every place. The designs the plans follow:
// https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc (approved 2026-11-22).
// A plan is { parts: [ { k: kind, ...numbers } ] }, built in order. x runs east, z south, y up, from the middle of the place at its
// floor. Each kind below says what its numbers mean.
'use strict';

const PLANS = {};

const Plan = {
  build(plan, TA, G, L) {
    this.TA = TA; this.L = L; this.sides = { n: [], s: [], e: [], w: [] }; this.named = {};
    for (const p of plan.parts) { const f = this[p.k]; if (!f) throw new Error('plan ' + (plan.id || '') + ': no kind of part called ' + p.k); f.call(this, p, TA); }
    return this.named;
  },
  // the node a part hangs from or stands on, by name (a part with `name` keeps its main node there)
  keep(p, n) { if (p.name) this.named[p.name] = n; return n; },
  // the wall segment of a side that covers a point along it, for something mounted on that wall
  wallAt(side, along) { return this.sides[side].find((n) => (side === 'n' || side === 's' ? Math.abs(n.x - along) <= n.w / 2 : Math.abs(n.z - along) <= n.d / 2)) || this.sides[side][0] || null; },

  // hall { w, d, h, t: wall thickness, mat, floor, tile, holes: [[x0, x1, z0, z1]] (no floor: a pit goes there), openings:
  // [{ side: n|s|e|w, at, w, h }], roof, truss: spacing of the roof's beams }. The hall owns its floor: the place's generic paving
  // under it is lifted (the paving's own tiles kept latent, so a reset leaves them gone).
  hall(p, TA) {
    const { w, d, h } = p, t = p.t || 0.6, tile = p.tile || 4, holes = p.holes || [];
    for (const n of TownStructure.nodes) if ((n.ground || (n.y < 0.12 && n.h <= 0.1)) && Math.abs(n.x) < w / 2 && Math.abs(n.z) < d / 2) { n.alive = false; n.latent = true; if (n.b) { n.b.off = true; const i = World.boxes.indexOf(n.b); if (i >= 0) World.boxes.splice(i, 1); } } // (and what was painted or laid on it: the generic place's floor lines)
    const inHole = (x, z) => holes.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
    for (let x = -w / 2 + tile / 2; x < w / 2; x += tile) for (let z = -d / 2 + tile / 2; z < d / 2; z += tile) if (!inHole(x, z)) TA.box(x, -0.3, z, tile - 0.02, 0.6, tile - 0.02, p.floor || 'pave', true, { hp: 5, ground: true });
    const ops = p.openings || [];
    for (const side of ['n', 's', 'e', 'w']) {
      const ns = side === 'n' || side === 's', len = ns ? w + 2 * t : d, line = side === 'n' ? -d / 2 - t / 2 : side === 's' ? d / 2 + t / 2 : side === 'e' ? w / 2 + t / 2 : -w / 2 - t / 2;
      const cuts = ops.filter((o) => o.side === side).map((o) => [o.at - o.w / 2, o.at + o.w / 2, o.h]).sort((a, b) => a[0] - b[0]);
      let from = -len / 2;
      const seg = (a, b, y0 = 0, y1 = h) => { if (b - a < 0.05) return; const c = (a + b) / 2, l = b - a, n = ns ? TA.box(c, (y0 + y1) / 2, line, l, y1 - y0, t, p.mat || 'dark', true, { hp: 20 }) : TA.box(line, (y0 + y1) / 2, c, t, y1 - y0, l, p.mat || 'dark', true, { hp: 20 }); this.sides[side].push(n); };
      for (const [a, b, oh] of cuts) { seg(from, a); if (oh < h) seg(a, b, oh, h); from = b; }
      seg(from, len / 2);
    }
    if (p.roof) TA.box(0, h + 0.25, 0, w + 2 * t, 0.5, d + 2 * t, p.roof, false, { hp: 99 });
    if (p.truss) for (let z = -d / 2 + p.truss / 2; z < d / 2; z += p.truss) TA.box(0, h - 0.45, z, w, 0.5, 0.35, 'metal', false, { hp: 99 });
  },

  // walls { list: [[x0, z0, x1, z1]], h, t, mat }: inside walls, straight lines
  walls(p, TA) {
    const t = p.t || 0.3, h = p.h || 3;
    for (const [x0, z0, x1, z1] of p.list) { const dx = x1 - x0, dz = z1 - z0; TA.box((x0 + x1) / 2, h / 2, (z0 + z1) / 2, Math.abs(dx) || t, h, Math.abs(dz) || t, p.mat || 'dark', true, { hp: p.hp || 8 }); }
  },

  // pit { x, z, w, d, depth, mat, tile, edge: [colours] }: a floor sunk below the rest (the hall leaves a hole for it), its tiles with
  // a lit strip each if edge names colours, taken in turn ('lumen': glass lit from below, its light the show's, js/webgpu/show.js)
  pit(p, TA) {
    const tile = p.tile || 2, y = -p.depth, edge = p.edge || [];
    for (let x = p.x - p.w / 2 + tile / 2, i = 0; x < p.x + p.w / 2; x += tile, i++) for (let z = p.z - p.d / 2 + tile / 2, j = 0; z < p.z + p.d / 2; z += tile, j++) {
      const f = TA.box(x, y - 0.15, z, tile - 0.02, 0.3, tile - 0.02, p.mat || 'glass', true, { hp: 1, ground: true });
      if (edge.length) TA.attached(f, x, y + 0.012, z, tile * 0.9, 0.015, 0.035, edge[(i + j) % edge.length]);
    }
  },

  // stairs { list: [{ x, z, w, len, rise, base, up: -1 rises toward north, +1 toward south }], mat }
  stairs(p, TA) { for (const s of p.list) TA.stairs(s.x, s.z, s.w, s.len, s.rise, s.base || 0, s.up || -1, p.mat || 'metal'); },

  // slab { x, z, w, d, y, mat, columns: { xs, zs, size, mat }, rails: [n|s|e|w], edge: { colour, face } }: a deck on its columns (the
  // columns are its supports: cut them and it comes down), railed where asked, a lit strip along a railed edge's face if asked
  slab(p, TA) {
    const C = p.columns, cols = [];
    if (C) for (const x of C.xs) for (const z of C.zs) cols.push(TA.box(x, p.y / 2, z, C.size || 0.6, p.y, C.size || 0.6, C.mat || 'copper', true, { hp: 6 }));
    const tiles = this.keep(p, TA.deck(p.x, p.y, p.z, p.w, p.d, p.mat || 'metal', cols));
    for (const e of p.rails || []) {
      const ex = e === 'e' ? p.x + p.w / 2 : e === 'w' ? p.x - p.w / 2 : p.x, ez = e === 's' ? p.z + p.d / 2 : e === 'n' ? p.z - p.d / 2 : p.z;
      TA.rail(ex, p.y, ez, e === 'n' || e === 's' ? p.w : p.d, e === 'n' || e === 's' ? 'x' : 'z', tiles[0]);
      if (p.edge) { const ns = e === 'n' || e === 's', s = TA.box(ex, p.y - 0.42, ez, ns ? p.w : 0.06, 0.07, ns ? 0.06 : p.d, p.edge.colour, false, { hp: 1, supports: [tiles[0]], face: p.edge.face && p.edge.face[e] }); }
    }
  },

  // counter { x, z, w, d, h, y: base, mat, top: the top's colour, name, glow: [[dz, colour]] lines along it, front: [colour, n|s] its
  // front lit (a bar's front panel, the light on the stools and the people at it) }: a bar, a desk; solid
  counter(p, TA) {
    const y0 = p.y || 0, c = this.keep(p, TA.box(p.x, y0 + p.h / 2, p.z, p.w, p.h, p.d, p.mat || 'dark', true, { hp: p.hp || 4 }));
    if (p.top) TA.attached(c, p.x, y0 + p.h + 0.02, p.z, p.w + 0.1, 0.04, p.d + 0.1, p.top);
    if (p.glow) for (const [dz, col] of p.glow) TA.attached(c, p.x, y0 + p.h * 0.55, p.z + dz, p.w * 0.96, 0.03, 0.03, col);
    if (p.front) { const s = p.front[1] === 'n' ? -1 : 1; TA.box(p.x, y0 + p.h * 0.5, p.z + s * (p.d / 2 + 0.015), p.w - 0.2, p.h * 0.7, 0.02, p.front[0], false, { hp: 1, supports: [c], face: [0, 0, s] }); }
  },

  // glazing { z, panes: [x], pw, h, t, hp, frame }: a wall of glass panes across x at z, each its own panel (break one and it is gone);
  // its frames a thin line each, gone with the pane
  glazing(p, TA) {
    const pw = p.pw || 2.95, h = p.h || 5, t = p.t || 0.28, fz = p.z + (p.face || 1) * (t / 2 + 0.02);
    for (const x of p.panes) {
      const g = TA.box(x, h / 2, p.z, pw, h, t, 'glass', true, { hp: p.hp || 2 });
      if (p.frame) { for (const y of [0.06, h - 0.04]) TA.attached(g, x, y, fz, pw - 0.05, 0.035, 0.035, p.frame); for (const s of [-1, 1]) TA.attached(g, x + s * (pw / 2 - 0.03), h / 2, fz, 0.035, h - 0.1, 0.035, p.frame); }
    }
  },

  // shelves { x0, x1, z, ys, gap: [x0, x1], light }: glass shelves on a wall of glass, bottles on them, a lit strip under the lowest
  shelves(p, TA) {
    const segs = p.gap ? [[p.x0, p.gap[0]], [p.gap[1], p.x1]] : [[p.x0, p.x1]];
    for (const [a, b] of segs) for (const y of p.ys) {
      const s = TA.box((a + b) / 2, y, p.z, b - a, 0.04, 0.32, 'glass', false, { hp: 1 });
      for (let x = a + 0.3, i = 0; x < b - 0.2; x += 0.42, i++) TA.cyl(x, y + 0.16, p.z, 0.05 + (i % 3) * 0.012, 0.28 + (i % 4) * 0.04, i % 3 ? 'glass' : 'amber', false, { hp: 1, supports: [s] });
      if (p.light && y === p.ys[0]) TA.attached(s, (a + b) / 2, y - 0.04, p.z, b - a, 0.03, 0.05, p.light);
    }
  },

  // rig { rails: { xs, z0, z1, y }, gantries: [{ z, heads: [[x, colour]] }], washes: [[x, z, r, colour]], ball: [x, y, z], floor }:
  // a club's lights on crane rails: each head a fixture with its lens, its beam down to the floor (its pool and its cone in the air,
  // which the renderers make light of), washes from the rig, a mirror ball
  rig(p, TA) {
    const R = p.rails, y = R.y, floor = (x, z) => (p.floor ? p.floor(x, z) : 0);
    for (const x of R.xs) TA.box(x, y, (R.z0 + R.z1) / 2, 0.4, 0.5, R.z1 - R.z0, 'metal', false, { hp: 99 });
    for (const g of p.gantries) {
      const span = Math.abs(R.xs[1] - R.xs[0]), gb = TA.box((R.xs[0] + R.xs[1]) / 2, y - 0.45, g.z, span, 0.4, 0.45, 'metal', false, { hp: 99 });
      for (const [x, c] of g.heads) {
        const f = TA.box(x, y - 0.95, g.z, 0.5, 0.45, 0.5, 'metal', false, { supports: [gb] }); TA.attached(f, x, y - 1.2, g.z, 0.36, 0.04, 0.36, c);
        const fy = floor(x, g.z), h = y - 1.22 - fy;
        TA.pool(x, fy + 0.06, g.z, 3.2, TA.colors[c], f, 5); TownHaze.cone(x, y - 1.22, g.z, h, p.spread || 2.6, TA.colors[c], f, TA.lights[TA.lights.length - 1]);
        TownHaze.list[TownHaze.list.length - 1].head = true; // (a moving head: on ?gpu=1 the show moves it, js/webgpu/show.js)
      }
    }
    for (const [x, z, r, c] of p.washes || []) { TA.pool(x, floor(x, z) + 0.08, z, r, TA.colors[c] || c); if (TA.colors[c]) TA.lights[TA.lights.length - 1].named = c; } // (a named colour is the look's)
    if (p.ball) { const [bx, by, bz] = p.ball, b = TA.cyl(bx, by, bz, 0.45, 0.8, 'metal', false); TA.beam([bx, y - 0.45, bz], [bx, by + 0.4, bz], 0.02, 'metal', b); } // (a mirror ball gives no light of its own: it throws the rig's)
  },

  // neon { list: [[x0, y0, z0, x1, y1, z1, colour, face]] }: lit tubes and strips, straight; face: the way the light goes (a unit
  // vector), the side away from what holds them
  neon(p, TA) {
    for (const [x0, y0, z0, x1, y1, z1, c, face] of p.list) {
      const t = p.t || 0.06;
      TA.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) || t, Math.abs(y1 - y0) || t, Math.abs(z1 - z0) || t, c, false, { hp: 1, face });
    }
  },

  // booths { list: [[x, z, facing: e|w|n|s]], len, lamp, base: a colour lit along the seat's foot, onto the floor before it }: a padded
  // seat with its back, a low table, a table lamp
  booths(p, TA) {
    const len = p.len || 3.6;
    for (const [x, z, f] of p.list) {
      const along = f === 'e' || f === 'w', dir = f === 'e' ? 1 : f === 'w' ? -1 : f === 's' ? 1 : -1;
      const seat = along ? TA.box(x, 0.24, z, 0.9, 0.48, len, 'dark', true, { hp: 4 }) : TA.box(x, 0.24, z, len, 0.48, 0.9, 'dark', true, { hp: 4 });
      if (p.base) { const face = along ? [dir, 0, 0] : [0, 0, dir]; if (along) TA.box(x + dir * 0.46, 0.05, z, 0.03, 0.04, len - 0.1, p.base, false, { hp: 1, supports: [seat], face }); else TA.box(x, 0.05, z + dir * 0.46, len - 0.1, 0.04, 0.03, p.base, false, { hp: 1, supports: [seat], face }); }
      if (along) TA.box(x - dir * 0.4, 0.75, z, 0.16, 0.6, len, 'dark', false, { supports: [seat] }); else TA.box(x, 0.75, z - dir * 0.4, len, 0.6, 0.16, 'dark', false, { supports: [seat] });
      const tx = along ? x + dir * 1.2 : x, tz = along ? z : z + dir * 1.2, tb = TA.cyl(tx, 0.36, tz, 0.5, 0.72, 'dark', true, { hp: 3 });
      if (p.lamp) { const l = TA.cyl(tx, 0.84, tz, 0.08, 0.22, 'amber', false, { supports: [tb] }); TA.glowAt(tx, 1.2, tz, 3.2, '#ffc890', l); }
      this.drinks(TA, tx, 0.72, tz, 0.4, tb, (x * 7 + z * 3) | 0);
    }
  },

  // tables { list: [[x, z]], h }: standing tables
  tables(p, TA) { for (const [x, z] of p.list) { const s = TA.cyl(x, (p.h || 1.1) / 2, z, 0.06, p.h || 1.1, 'metal', true, { hp: 2 }), t = TA.cyl(x, p.h || 1.1, z, 0.42, 0.05, p.top || 'cream', false, { supports: [s] }); this.drinks(TA, x, (p.h || 1.1) + 0.025, z, 0.3, t, (x * 5 + z * 11) | 0); } },

  // what stands on a table: bottles and glasses, a few, seeded by the table's place (not a part: booths and tables call it)
  drinks(TA, x, y, z, r, on, seed) {
    let s = (Math.abs(seed) * 9301 + 49297) % 233280; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280, n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, d = rnd() * r, bottle = rnd() < 0.45, h = bottle ? 0.26 + rnd() * 0.06 : 0.09 + rnd() * 0.04;
      TA.cyl(x + Math.cos(a) * d, y + h / 2, z + Math.sin(a) * d, bottle ? 0.034 : 0.038, h, bottle && rnd() < 0.5 ? 'amber' : 'glass', false, { supports: [on], hp: 1 }); }
  },

  // stools { x0, x1, z, step }
  stools(p, TA) { for (let x = p.x0; x <= p.x1 + 1e-6; x += p.step || 1.5) { const s = TA.cyl(x, 0.38, p.z, 0.05, 0.76, 'metal', true, { hp: 2 }); TA.cyl(x, 0.78, p.z, 0.2, 0.06, 'dark', false, { supports: [s] }); } },

  // rope { z, x0, x1, gap: [x0, x1] }: posts and a rope between them, an opening in it
  rope(p, TA) {
    const posts = []; for (let x = p.x0; x <= p.x1 + 1e-6; x += p.step || 2) { const q = TA.cyl(x, 0.5, p.z, 0.05, 1, 'metal', true, { hp: 2 }); posts.push([x, q]); }
    for (let i = 0; i + 1 < posts.length; i++) { const [a, q] = posts[i], [b] = posts[i + 1]; if (p.gap && a >= p.gap[0] - 1e-6 && b <= p.gap[1] + 1e-6) continue; TA.beam([a, 0.92, p.z], [b, 0.92, p.z], 0.04, 'copper', q); }
  },

  // door { x, z, w, h, side, wicket: [w, h], name }: a big door shut in its wall (a vehicle door), ribbed, a small door set in it
  door(p, TA) {
    const d = this.keep(p, TA.box(p.x, p.h / 2, p.z, p.w, p.h, 0.3, 'metal', true, { hp: 40 }));
    for (let y = 1.2; y < p.h; y += 1.6) TA.attached(d, p.x, y, p.z + 0.2, p.w - 0.2, 0.12, 0.08, 'metal');
    if (p.wicket) TA.attached(d, p.x, p.wicket[1] / 2, p.z + 0.17, p.wicket[0], p.wicket[1], 0.04, 'dark');
  },

  // sign { text, x, y, z, w, h, colour, yaw, clock, on: a wall's side (mounted on it) or a part's name }: painted or lit letters
  sign(p, TA) {
    const parent = p.on ? (this.named[p.on] ? [].concat(this.named[p.on])[0] : this.wallAt(p.on, p.on === 'n' || p.on === 's' ? p.x : p.z)) : null;
    this.keep(p, TA.sign(p.text, p.x, p.y, p.z, p.w, p.h, p.colour, p.yaw || 0, !!p.clock, parent));
  },

  // glows { list: [[x, y, z, r, colour]] }: small sources (a lamp in a room, a floodlight on a door), as far as r, each with its fixture
  // (break the fixture and the light goes)
  glows(p, TA) { for (const [x, y, z, r, c] of p.list) { const f = TA.box(x, y + 0.12, z, 0.28, 0.16, 0.28, 'metal', false, { hp: 2 }); TA.glowAt(x, y, z, r, c, f); } },

  // speakers { list: [[x, z, facing: n|s|e|w, y]], w, h }: a stack: two cabinets on a sub, their grilles the way they face
  speakers(p, TA) {
    const w = p.w || 1.1, h = p.h || 2.8;
    for (const [x, z, f, y = 0] of p.list) {
      const ns = f === 'n' || f === 's', s = f === 's' || f === 'e' ? 1 : -1, d = 0.8, sub = TA.box(x, y + h * 0.18, z, ns ? w * 1.1 : d, h * 0.36, ns ? d : w * 1.1, 'dark', true, { hp: 8 });
      const top = TA.box(x, y + h * 0.68, z, ns ? w : d * 0.9, h * 0.64, ns ? d * 0.9 : w, 'dark', true, { hp: 8, supports: [sub] });
      for (const [yy, hh] of [[y + h * 0.18, h * 0.28], [y + h * 0.52, h * 0.26], [y + h * 0.84, h * 0.26]]) { const o = (ns ? d : d) / 2 + 0.01; if (ns) TA.attached(yy > y + h * 0.36 ? top : sub, x, yy, z + s * o, w * 0.86, hh, 0.02, 'metal'); else TA.attached(yy > y + h * 0.36 ? top : sub, x + s * o, yy, z, 0.02, hh, w * 0.86, 'metal'); }
    }
  },

  // screen { x, y: its foot, z, w, h, face: n|s|e|w, name }: an LED wall, its picture the show's (js/webgpu/show.js), lighting what is
  // before it; a frame round it
  screen(p, TA) {
    const ns = !p.face || p.face === 'n' || p.face === 's', s = p.face === 'n' || p.face === 'w' ? -1 : 1, t = 0.12;
    const n = this.keep(p, ns ? TA.box(p.x, p.y + p.h / 2, p.z, p.w, p.h, t, 'screen', false, { hp: 6 }) : TA.box(p.x, p.y + p.h / 2, p.z, t, p.h, p.w, 'screen', false, { hp: 6 }));
    for (const [dy, hh] of [[-0.06, 0.12], [p.h + 0.06, 0.12]]) TA.attached(n, p.x, p.y + dy, p.z, ns ? p.w + 0.24 : t + 0.1, hh, ns ? t + 0.1 : p.w + 0.24, 'metal');
    for (let i = 0; i < 3; i++) { const a = (i - 1) * p.w / 3; TA.lights.push({ x: p.x + (ns ? a : s * 1.6), y: p.y + p.h / 2, z: p.z + (ns ? s * 1.6 : a), r: 16, color: '#ffffff', parent: n, screen: true }); }
  },

  // crowd { groups: [{ area: [x0, x1, z0, z1], n, kind: dance|stand, y, face: [x, z] | 'in', gap, holes }] }: the place's people
  // (js/crowd.js: hundreds of them as a few instanced draws, moving on the song's clock)
  crowd(p, TA) { if (typeof Crowd !== 'undefined') Crowd.make(p.groups, TA.G); },
};
