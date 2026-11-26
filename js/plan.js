// Places are designed before they are built (the user, 2026-11-22, of the old ones: "these architectures and structures of location
// aren't thought through or planned at all"). A place is a plan in metres, written as data (js/plans/), and this one builder turns any
// plan into the place kit's pieces (TownArt: panels with their own collision and health, lamps, signs, lit strips), so a place's
// geometry, collision, destruction and light all come from its plan, the same way for every place. The designs the plans follow:
// https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc (approved 2026-11-22).
// A plan is { parts: [ { k: kind, ...numbers } ] }, built in order. x runs east, z south, y up, from the middle of the place at its
// floor. Each kind below says what its numbers mean.
'use strict';

const PLANS = {};

// what a row's buildings were painted (a tint on the palette's surface: punched and panel fronts on cream, ribbons on stone): a town put
// up over decades, each owner's own colour, the sun-faded colours of a frontier town and not a city's grey; trim for the cornices and piers
const FACADES = {
  punched: ['#ffffff', '#f2dcc2', '#e7a989', '#cfd4d2', '#dcc396', '#bf9d8c', '#a9a69c', '#e9c9a7'],
  ribbon: ['#ffffff', '#ece4da', '#cdbcab', '#a7afb6'],
  panel: ['#dfe6e8', '#f0cf96', '#e39a78', '#b9cbbd', '#c8d3e0', '#efe6d4'],
  trim: ['#f4efe4', '#8d8778', '#6b5a4e', '#c9b896', '#55606a'],
};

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

// ─── The town's pressure architecture (2026-11-22, the design's sheets 2 to 4) ─────────────────────────────────────────────────────────
// Outside is 40 K and a hundred-thousandth of an atmosphere, so everyone lives under glass: the domes and the vaulted streets hold 70 kPa,
// every square metre of them pulling up with seven tonnes, held down by cable nets anchored in the water-ice bedrock. These kinds are that
// architecture, for every place in town: a glazed vault, the pressure frames that cross it, a dome with its net and anchors, the founders'
// metal hall, and the ordinary buildings that stand inside them. A plan whose place is the whole of what it says (own: true) gets none of
// the town's generic fill (TownArt.steps: no street lamps, skyline, props or cables of its own); gate: false, it builds its own way out.
Object.assign(Plan, {
  // the plan that builds a place now, if any (a plan may say when it applies: when(L), e.g. only on the wedding night)
  applies(L) { const P = L && PLANS[L.id]; return P && (!P.when || P.when(L)) ? P : null; },
  owns(L) { const P = this.applies(L); return !!(P && P.own); },
  // a plan built a part at a time, so the Streamer can build a place ahead a slice a frame (js/streamer.js); a part with `when`, a
  // function of (TA, L), is built only when it says so (a place's other days: the chapel's Day 4)
  *steps(plan, TA, G, L) {
    this.TA = TA; this.L = L; this.sides = { n: [], s: [], e: [], w: [] }; this.named = {}; TA.planMoves = null; let n = 0;
    for (const p of plan.parts) {
      if (p.when && !p.when(TA, L)) continue;
      const f = this[p.k]; if (!f) throw new Error('plan ' + (plan.id || '') + ': no kind of part called ' + p.k);
      const r = f.call(this, p, TA); if (r && typeof r.next === 'function') yield* r; else if (++n % 3 === 0) yield;
    }
    return this.named;
  },
  // points round a half ellipse, its feet at ±half on the ground and its crown at `crown`, n segments of equal angle (a vault's section)
  arc(half, crown, n) { const out = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; out.push([half * Math.cos(a), crown * Math.sin(a)]); } return out; },

  // vault { z0, z1, half, crown, bay, segs, catwalk: { w, y }, up: [every so many bays, colour, reach] }: a glazed barrel vault along z
  // (the Long Streets' roof, sheet 4b): vacuum-gap glazing, each pane its own, in a net of light cables (a rib every bay, purlins along
  // it), its feet anchored in the bedrock every bay; uplights at its feet, cool, so the glass reads as a ceiling at night; a catwalk hung
  // under its crown. The two panes either side of the crown are solid (a jump off the catwalk stops at the glass); the rest are out of reach
  *vault(p, TA) {
    const half = p.half, crown = p.crown, n = p.segs || 12, pts = this.arc(half, crown, n), za = Math.min(p.z0, p.z1), zb = Math.max(p.z0, p.z1);
    const bays = Math.max(1, Math.round((zb - za) / (p.bay || 6.25))), step = (zb - za) / bays, ribs = [];
    for (let b = 0; b <= bays; b++) {
      const z = za + b * step;
      for (let i = 0; i < n; i++) { const r = TA.beam([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], p.rib || 0.14, 'metal'); r.hp = r.maxHp = 99; if (i === n / 2) ribs.push(r); }
      for (const s of [-1, 1]) TA.box(s * (half + 0.5), 0.5, z, 1.4, 1, 1.4, 'stone', true, { hp: 99 }); // (the anchor block a rib's cable runs down into)
      if (b % 8 === 7) yield;
    }
    for (let i = 1; i < n; i++) TA.box(pts[i][0], pts[i][1], (za + zb) / 2, 0.1, 0.1, zb - za, 'metal', false, { hp: 99 }); // (the purlins)
    yield;
    for (let b = 0; b < bays; b++) {
      const z = za + (b + 0.5) * step;
      for (let i = 0; i < n; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], top = i === n / 2 - 1 || i === n / 2;
        TA.box((x0 + x1) / 2, (y0 + y1) / 2, z, Math.hypot(x1 - x0, y1 - y0) - 0.05, 0.07, step - 0.08, 'vglass', top, { rz: Math.atan2(y1 - y0, x1 - x0), hp: 2 });
      }
      if (b % 10 === 9) yield;
    }
    if (p.up) { const [every, c, reach] = p.up; for (let b = 0; b <= bays; b += every) for (const s of [-1, 1]) { const z = za + b * step, f = TA.box(s * (half - 0.6), 7.4, z, 0.3, 0.2, 0.3, 'metal', false, { hp: 2 }); TA.glowAt(s * (half - 1.6), 11, z, reach || 12, c, f); } }
    if (p.catwalk) {
      const { w, y } = p.catwalk, deck = TA.deck(0, y, (za + zb) / 2, w, zb - za, 'metal', ribs);
      for (const s of [-1, 1]) TA.rail(s * w / 2, y, (za + zb) / 2, zb - za, 'z', deck[0]);
      for (let b = 0; b <= bays; b += 2) { const z = za + b * step; for (const s of [-1, 1]) TA.beam([s * w / 2, y, z], [s * 1.2, crown - 0.3, z], 0.04, 'metal', deck[0]); } // (its hangers)
    }
  },

  // frame { z, half, crown, face: the street's half-width, roof: the buildings' height, t: its thickness, gate: 'open' | 'shut', gauge: the
  // pressure it reads, stair: { x, up } a stair from its bridge up to the catwalk at `catwalk`, clock }: a pressure frame across a vault
  // (sheet 4: one every 125 m, so a breach never empties the street): a heavy rib the vault's shape, piers either side the buildings' depth,
  // the gate's two leaves folded into the piers (open) or across the way (shut), a bridge over the gateway at the roofs' height, amber
  // status lights and a pressure gauge on each pier's face; clock: a clock over the gateway (Chapel Square's own)
  frame(p, TA) {
    const z = p.z, f = p.face || 7, h = p.roof || 17, t = p.t || 3, half = p.half || 17, pts = this.arc(half + 0.5, (p.crown || 24) + 0.5, 16), fz = p.facing || 1; // (facing: the side you come up to it from)
    const piers = [-1, 1].map((s) => TA.box(s * (f + half) / 2, h / 2, z, half - f, h, t, p.mat || 'dark', true, { hp: 99 }));
    if (p.rib !== false) for (let i = 0; i < 16; i++) { const r = TA.beam([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], 0.9, 'metal'); r.hp = r.maxHp = 99; } // (rib: false, a gate in a street with no vault over it)
    const deck = TA.deck(0, h, z, 2 * f, t, 'metal', piers); for (const s of [-1, 1]) TA.rail(0, h, z + s * t / 2, 2 * f, 'x', deck[0]);
    TA.box(0, h - 0.9, z, 2 * f, 1.1, t - 0.4, 'dark', false, { hp: 99, supports: piers }); // (the gate's head over the way)
    for (const s of [-1, 1]) {
      const pier = piers[s < 0 ? 0 : 1];
      if (p.gate === 'shut') TA.box(s * f / 2, (h - 1.5) / 2, z, f, h - 1.5, 0.7, 'metal', true, { hp: 99 });
      else { TA.box(s * (f + 0.3), (h - 1.5) / 2, z, 0.6, h - 1.5, t - 0.6, 'metal', false, { supports: [pier] }); for (let y = 2; y < h - 2; y += 3) TA.attached(pier, s * (f - 0.02), y, z, 0.06, 0.12, t - 0.7, 'metal'); }
      for (const dz of [-1, 1]) { const l = TA.attached(pier, s * (f - 0.04), 3.2, z + dz * (t / 2 - 0.25), 0.1, 0.22, 0.22, 'amber'); TA.glowAt(s * (f - 0.8), 3, z + dz * (t / 2 + 0.6), 3.5, '#ffaa48', l); }
      if (p.gauge) { const g = TA.attached(pier, s * (f - 0.05), 1.8, z + fz * (t / 2 - 0.5), 0.06, 0.5, 0.5, 'dark'); this.words({ list: [[p.gauge, s * (f - 0.1), 1.8, z + fz * (t / 2 + 0.02), 0.62, 0.16, '#ffb347', fz > 0 ? 0 : Math.PI]], lit: true, on: g }, TA); }
    }
    if (p.stair) { const { x, up } = p.stair, y = p.catwalk; TA.stairs(x, z + up * (t / 2 + 3), 1.4, 6, y - h, h, up, 'metal'); TA.deck(x, y, z + up * (t / 2 + 6.8), 1.4, 1.6, 'metal', deck); }
    if (p.clock) TA.sign(p.clock, 0, h - 2.6, z + fz * (t / 2 + 0.05), 2.4, 0.66, '#ffd9a0', fz > 0 ? 0 : Math.PI, true, deck[0]);
  },

  // row { side: -1 west | 1 east, face: the street front's |x|, z0: where s = 0 is, dir: which way s runs, steps: [[|x|, h]] the
  // buildings' section back from the street (sheet 4b), storey, lots: [[s0, s1, what]], lit: the share of windows with a lamp on, words:
  // [[lot, name]] painted on shutters, civic: a square's older fronts, mostly masonry }: a row of ordinary buildings along a street, each lot its own building: its masses solid (their
  // tops the roofs you run), at the street a shop's shutter (down at night) and its fascia, above a band of windows a storey. A lot's
  // `what` (axis: 'x', a row along x instead): 'blank' a front without windows (a wall to run), 'escape' a fire escape up it to the roof, 'balconies', 'awning'
  *row(p, TA) {
    const s = p.side, f = p.face, H = p.storey || 3.4, words = new Map(p.words || []), X = p.axis === 'x';
    // (a row along x: the same row with x and z swapped; `a` across the street, `b` along it)
    const box = (a, y, b, wa, h, wb, mat, solid, o) => (X ? TA.box(b, y, a, wb, h, wa, mat, solid, o) : TA.box(a, y, b, wa, h, wb, mat, solid, o));
    const att = (n, a, y, b, wa, h, wb, mat, tint) => box(a, y, b, wa, h, wb, mat, false, tint ? { supports: [n], hp: 1, tint } : { supports: [n], hp: 1 });
    const cyl = (a, y, b, r, h, mat, o) => TA.cyl(X ? b : a, y, X ? a : b, r, h, mat, true, o);
    const deck = (a, y, b, wa, wb, mat, sup) => (X ? TA.deck(b, y, a, wb, wa, mat, sup) : TA.deck(a, y, b, wa, wb, mat, sup));
    const seed = f * 13.37 + p.z0 * 0.071 + (X ? 51.3 : 0), rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7 + seed) * 43758.5453; return v - Math.floor(v); };
    for (let li = 0; li < p.lots.length; li++) {
      const [s0, s1, what = ''] = p.lots[li], z = p.z0 + p.dir * (s0 + s1) / 2, l = s1 - s0, fx = s * f;
      // each lot its own building: how it was built (a masonry front with windows punched in it, a ribbon of glass a storey, or the colony's
      // prefab panels) and what colour it was painted (FACADES), so a row reads as buildings put up one at a time and not as one wall
      const r0 = rnd(li, 11), kind = what === 'blank' ? 'blank' : r0 < (p.civic ? 0.7 : 0.42) ? 'punched' : r0 < (p.civic ? 0.95 : 0.72) ? 'ribbon' : 'panel';
      const mat = kind === 'ribbon' ? 'stone' : 'cream', pal = FACADES[kind] || FACADES.punched, tint = pal[Math.floor(rnd(li, 12) * pal.length)], trim = FACADES.trim[Math.floor(rnd(li, 13) * FACADES.trim.length)];
      let x0 = f; const masses = [];
      for (const [x1, h] of p.steps) { masses.push(box(s * (x0 + x1) / 2, h / 2, z, x1 - x0, h, l, mat, true, { hp: 99, tint })); x0 = x1; }
      const m = masses[0], top = p.steps[0][1], storeys = Math.round(top / H);
      // the street floor: a shutter down, its slats, the fascia over it
      // (a share of them open late, p.open: the shutter half up on a lit shop, a strip over its door, and every other one its light out on the
      // pavement, the street's light from its own fronts and not only its lamps; the rest shut, their slats)
      const open = rnd(li, 5) < (p.open ?? 0.3);
      if (open) {
        box(fx - s * 0.07, 2.7, z, 0.1, 0.8, l - 1.4, 'metal', false, { supports: [m] }); att(m, fx - s * 0.02, 1.55, z, 0.04, 1.5, l - 1.6, 'dim', '#a08068'); att(m, fx - s * 0.02, 0.4, z, 0.04, 0.8, l - 1.6, 'dark'); for (let c = -1; c <= 1; c += 2) att(m, fx - s * 0.08, 1.4, z + c * (l - 1.6) * 0.18, 0.06, 1.9, 0.12, 'dark'); att(m, fx - s * 0.1, 0.5, z + (rnd(li, 6) - 0.5) * (l - 4), 0.1, 1, Math.min(3, l * 0.3), 'dark'); for (const q of [-0.3, 0.3]) for (let k = 0; k < 3; k++) att(m, fx - s * 0.06, 1.1 + k * 0.45, z + (l - 1.6) * q, 0.05, 0.05, (l - 1.6) * 0.22, 'dark'); // (its mullions, a counter, shelves against the light)
        att(m, fx - s * 0.16, 2.25, z, 0.05, 0.06, l - 2, 'amber'); if ((this.openN = (this.openN || 0) + 1) % 2) TA.glowAt(X ? z : fx - s * 1.2, 2.2, X ? fx - s * 1.2 : z, 4.5, '#ffc98a', m);
      } else {
        box(fx - s * 0.07, 1.55, z, 0.1, 3.1, l - 1.4, 'metal', false, { supports: [m] });
        for (const y of [0.9, 1.8, 2.6]) att(m, fx - s * 0.13, y, z, 0.03, 0.05, l - 1.5, 'dark');
      }
      att(m, fx - s * 0.15, H - 0.05, z, 0.3, 0.45, l, 'dark');
      if (words.has(li)) this.words({ list: [[words.get(li), fx - s * 0.14, 2.35, z, Math.min(l - 2, 3.2), 0.42, p.paint || '#8c7a62', X ? (s > 0 ? Math.PI : 0) : -s * Math.PI / 2]].map((w) => (X ? [w[0], w[3], w[2], w[1], ...w.slice(4)] : w)) }, TA);
      // above: the front, a storey at a time (a wall to run has no windows: panels, each its own edges)
      if (what === 'blank') for (let zz = -l / 2 + 1.25; zz < l / 2; zz += 2.5) att(m, fx - s * 0.06, (top + H) / 2, z + zz, 0.1, top - H - 0.3, 2.44, 'dark', tint);
      else this.front(m, kind, { fx, z, l, top, storeys, H, s, lit: p.lit || 0.1, tint, trim, rnd: (a, b) => rnd(li * 7 + a, b) }, att);
      // its corners stand proud a little (piers to the cornice), the cornice over all, the roof's edge on it
      for (const c of [-1, 1]) att(m, fx - s * 0.12, (top + H) / 2, z + c * (l / 2 - 0.3), 0.26, top - H, 0.6, mat, kind === 'panel' ? trim : tint);
      att(m, fx - s * 0.28, top - 0.3, z, 0.56, 0.6, l + 0.2, kind === 'panel' ? 'metal' : 'cream', trim);
      att(m, fx - s * 0.12, top + 0.1, z, 0.25, 0.2, l, 'metal'); // (the roof's edge)
      // on the roof, back from its front (the run along it kept clear): the building's plant against the sky, a water tank on its stand, a
      // heat exchanger's box, a mast with a red light on it, a vent
      const back = s * (p.steps[0][0] - 1.4), along = (k) => z + (rnd(li, k) - 0.5) * Math.max(0, l - 5), mast = rnd(li, 14);
      if (rnd(li, 9) > 0.55) cyl(back, top + 0.6, along(3), 0.5, 1.2, 'metal', { supports: [m], hp: 4 });
      if (rnd(li, 15) < 0.4 && l > 9) { const b = along(16); box(back, top + 0.4, b, 2, 0.8, 2, 'metal', true, { supports: [m], hp: 6, tint: '#5a5550' }); cyl(back, top + 1.9, b, 1, 2.2, 'metal', { supports: [m], hp: 6, tint: trim }); }
      if (rnd(li, 17) < 0.5) { const b = along(18), u = box(back, top + 0.7, b, 1.4, 1.4, 2.4, 'metal', true, { supports: [m], hp: 4, tint: '#b8b4aa' }); att(u, back, top + 1.42, b, 1.1, 0.04, 1.1, 'dark'); }
      if (mast < 0.3) { const b = along(19), h = 4 + mast * 12, pole = box(back, top + h / 2, b, 0.1, h, 0.1, 'metal', false, { supports: [m], hp: 2 }); for (let y = top + 1.5; y < top + h - 0.5; y += 1.4) att(pole, back, y, b, 0.04, 0.04, 1.2 - (y - top) / h * 0.7, 'metal'); att(pole, back, top + h + 0.08, b, 0.14, 0.16, 0.14, 'red'); }
      if (what === 'escape' && !X) this.escape(m, fx - s * 0.75, z, l, storeys, H, s, TA);
      if (what === 'awning') { const a = deck(fx - s * 1.6, 3.6, z, 3.2, Math.min(8, l - 2), 'copper', [m]); att(a[0], fx - s * 3.15, 3.5, z, 0.1, 0.25, Math.min(8, l - 2), 'dark'); } // (a noodle bar's awning out over the pavement: the hook bites it)
      if (what === 'balconies') for (let k = 2; k < storeys; k++) { const zz = z + (k % 2 ? -1 : 1) * l / 4, b = deck(fx - s * 0.6, k * H, zz, 1.2, 2.6, 'metal', [m]); if (X) TA.rail(zz, k * H, fx - s * 1.2, 2.6, 'x', b[0]); else TA.rail(fx - s * 1.2, k * H, zz, 2.6, 'z', b[0]); }
      if (li % 4 === 3) yield;
    }
  },
  // a fire escape up a front at x round z (the lot's length l): stairs a storey at a time, back and forth, a landing at each turn, the last
  // flight up onto the roof
  // a building's front above its shop, a storey at a time, as it was built: 'punched' a masonry wall with windows in it (each its sill
  // and head, a sill-course a floor, here and there an air conditioner under one), 'ribbon' a band of glass a storey, mullions floor to
  // roof, 'panel' the colony's prefab: painted panels, their seams, small framed windows, a service duct down one side. The glass dark,
  // the night outside in it; a lit window a room with its lamp on (no light of its own), warm mostly, a few cool, a TV's blue, a blind
  // half down in some. (att: the row's own attach, its axis already turned)
  front(m, kind, o, att) {
    const { fx, z, l, top, storeys, H, s, lit, trim, rnd } = o, w = l - 1.4, GLASS = '#3b4752';
    const lamp = (y, b, ww, wh, k, c, d = 0.05) => { // (in panes each under 0.8 m: a bigger emitter is a lit strip, and lights the street)
      const r = rnd(k, c + 40), col = r < 0.6 ? '#ffffff' : r < 0.78 ? '#ffd9b0' : r < 0.9 ? '#c9d6ff' : '#8fa8ff', nx = Math.ceil(ww / 0.78), ny = Math.ceil(wh / 0.78), blind = rnd(k, c + 50) < 0.35;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) att(m, fx - s * d, y - wh / 2 + (j + 0.5) * wh / ny, b - ww / 2 + (i + 0.5) * ww / nx, 0.02, wh / ny - 0.04, ww / nx - 0.04, 'dim', blind && j === ny - 1 ? '#6e5444' : col);
    };
    if (kind === 'punched') {
      const bays = Math.max(1, Math.round(w / 2.6)), bw = w / bays, ww = Math.min(1.5, bw * 0.58), wh = H * (rnd(0, 60) < 0.3 ? 0.64 : 0.56); // (some an older house's taller windows)
      for (let k = 1; k < storeys; k++) {
        const y = k * H + H * 0.52;
        att(m, fx - s * 0.08, k * H + 0.1, z, 0.16, 0.16, l - 0.6, 'cream', trim); // (the sill-course)
        for (let c = 0; c < bays; c++) {
          const b = z - w / 2 + (c + 0.5) * bw;
          att(m, fx - s * 0.02, y, b, 0.04, wh, ww, 'glass', GLASS);
          att(m, fx - s * 0.1, y - wh / 2 - 0.06, b, 0.2, 0.1, ww + 0.24, 'cream', trim); att(m, fx - s * 0.06, y + wh / 2 + 0.1, b, 0.12, 0.2, ww + 0.16, 'cream', trim); // (its sill, its head)
          att(m, fx - s * 0.07, y, b, 0.05, wh, 0.06, 'dark'); // (its mullion)
          if (rnd(k, c) < lit) lamp(y, b, ww - 0.1, wh - 0.1, k, c);
          else if (rnd(k, c + 70) < 0.12) att(m, fx - s * 0.3, y - wh / 2 - 0.42, b + ww * 0.2, 0.42, 0.5, 0.75, 'metal', '#c9c6bd'); // (an air conditioner under it)
        }
      }
    } else if (kind === 'ribbon') {
      const cells = Math.max(1, Math.round(w / 1.6)), cw = w / cells, gh = H * 0.62;
      for (let k = 1; k < storeys; k++) {
        const y = k * H + H * 0.55;
        att(m, fx - s * 0.02, y, z, 0.04, gh, w, 'glass', GLASS);
        att(m, fx - s * 0.06, k * H + 0.3, z, 0.12, 0.5, l - 0.6, 'stone', trim); // (the spandrel's edge)
        for (let c = 0; c < cells; c++) if (rnd(k, c) < lit) lamp(y - 0.05, z - w / 2 + (c + 0.5) * cw, cw - 0.12, gh - 0.2, k, c);
      }
      for (let c = 0; c <= cells; c++) att(m, fx - s * 0.1, (H + top) / 2, z - w / 2 + c * cw, 0.2, top - H, 0.08, 'metal', '#3a3f44'); // (mullions, floor to roof)
    } else {
      const bays = Math.max(1, Math.round(w / 3)), bw = w / bays, ws = [1.2, 0.9];
      for (let c = 1; c < bays; c++) att(m, fx - s * 0.03, (H + top) / 2, z - w / 2 + c * bw, 0.06, top - H, 0.06, 'dark'); // (the panels' seams)
      for (let k = 1; k < storeys; k++) {
        const y = k * H + H * 0.55;
        att(m, fx - s * 0.03, k * H, z, 0.06, 0.06, l - 0.4, 'dark');
        for (let c = 0; c < bays; c++) {
          const b = z - w / 2 + (c + 0.5) * bw;
          att(m, fx - s * 0.015, y, b, 0.03, ws[1] + 0.2, ws[0] + 0.2, 'metal', trim); att(m, fx - s * 0.045, y, b, 0.03, ws[1], ws[0], 'glass', GLASS); // (a frame, its glass)
          if (rnd(k, c) < lit) lamp(y, b, ws[0] - 0.08, ws[1] - 0.08, k, c, 0.07);
        }
      }
      const side = rnd(1, 80) < 0.5 ? -1 : 1, dz = z + side * (l / 2 - 1.1), duct = att(m, fx - s * 0.3, (top + 0.3) / 2, dz, 0.4, top - 0.3, 0.4, 'metal', '#8a8f94'); // (a service duct down it)
      for (let k = 1; k < storeys; k++) att(duct, fx - s * 0.15, k * H + 1.6, dz, 0.3, 0.08, 0.6, 'metal', '#5a5f64');
    }
  },
  escape(m, x, z, l, storeys, H, s, TA) {
    const run = Math.min(5.4, l / 2 - 1.4), a = z - run / 2 - 1, b = z + run / 2 + 1;
    for (let k = 0; k < storeys; k++) {
      TA.stairs(x, z, 1.3, run, H, k * H, k % 2 ? -1 : 1, 'metal');
      if (k + 1 < storeys) { const at = k % 2 ? a : b, land = TA.deck(x, (k + 1) * H, at, 1.4, 2, 'metal', [m]); TA.rail(x - s * 0.7, (k + 1) * H, at, 2, 'z', land[0]); }
    }
  },

  // lamps { list: [[z, side, |x|]], x: the posts' |x|, y, colour, r, reach }: street lamps on posts at the kerb, arms out over the street,
  // each lighting a pool on the paving, dark between
  lamps(p, TA) {
    for (const [z, s, x0] of p.list) {
      const x = s * (x0 ?? p.x), y = p.y || 5.5, c = p.colour || '#ffc47a', post = TA.box(x, y / 2, z, 0.18, y, 0.18, 'metal', true, { hp: 2 });
      TA.attached(post, x - s * 0.7, y, z, 1.5, 0.14, 0.3, 'metal'); const head = TA.attached(post, x - s * 1.1, y - 0.1, z, 0.6, 0.06, 0.28, 'amber');
      TA.pool(x - s * 1.1, 0.045, z, p.r || 4.5, c, head, p.reach || 7); TownHaze.cone(x - s * 1.1, y - 0.15, z, y - 0.15, p.spread || 3, c, head, TA.lights[TA.lights.length - 1]);
    }
  },
  // blades { list: [[z, side, text, colour, y]], face }: signs out from the fronts on brackets, edge-on to the street, lit (the few left on)
  // festoons { list: [[z, y]], face, sag, every }: strings of bulbs across a street from front to front, sagging (a street that keeps its
  // strings lit after the shops shut). They light nothing (the lamps do): the street's sparkle, seen down its length
  festoons(p, TA) {
    const f = p.face - 0.15, sag = p.sag || 0.9, n = Math.round(2 * f / (p.every || 0.9));
    for (const [z, y = 7.5] of p.list) {
      const at = (t) => [-f + 2 * f * t, y - sag * 4 * t * (1 - t)];
      for (let i = 0; i < 8; i++) { const [x0, y0] = at(i / 8), [x1, y1] = at((i + 1) / 8); TA.beam([x0, y0, z], [x1, y1, z], 0.025, 'dark'); }
      for (let i = 1; i < n; i++) { const [x, yy] = at(i / n); TA.box(x, yy - 0.09, z, 0.11, 0.13, 0.11, 'white', false, { hp: 1, tint: i % 5 === 2 ? '#ffb0a0' : '#ffe2b8' }); }
    }
  },
  blades(p, TA) {
    for (const [z, s, text, c, y = 5.4] of p.list) { const br = TA.box(s * (p.face - 0.9), y + 0.5, z, 1.8, 0.07, 0.07, 'metal', false, { hp: 2 }); TA.sign(text, s * (p.face - 1.5), y, z, 2.6, 0.8, c, 0, false, br); }
  },
  // words { list: [[text, x, y, z, w, h, colour, yaw]], lit, on }: letters (a shop's name painted on its shutter, a gauge's reading); unless
  // lit, they give no light of their own (TA.sign's glow taken back)
  words(p, TA) {
    for (const [text, x, y, z, w, h, c, yaw = 0] of p.list) { const n = TA.sign(text, x, y, z, w, h, c, yaw, false, p.on || null); if (!p.lit) { const i = TownHaze.list.findIndex((g) => g.parent === n); if (i >= 0) TownHaze.list.splice(i, 1); } }
  },
  // ground { x0, x1, z0, z1, mat, tile }: paving beyond the place's own floor (through a gate, the street seen going on)
  ground(p, TA) { const t = p.tile || 4; for (let x = p.x0 + t / 2; x < p.x1; x += t) for (let z = p.z0 + t / 2; z < p.z1; z += t) TA.box(x, -0.3, z, t - 0.02, 0.6, t - 0.02, p.mat || 'pave', true, { hp: 5, ground: true }); },
  // block { x, z, w, d, h, y: its foot, mat, name }: a plain building mass
  block(p, TA) { return this.keep(p, TA.box(p.x, (p.y || 0) + p.h / 2, p.z, p.w, p.h, p.d, p.mat || 'dark', true, { hp: 99 })); },
  // beatdoor { x, z, w, h, colour }: a club's door whose lit edges and the spill before it pulse with the kick you hear through the wall
  // (ClubMusic.street, the song's own clock), steady when its music isn't playing. Picture only: nothing waits on the beat
  beatdoor(p, TA) {
    const beat = () => { const M = typeof ClubMusic !== 'undefined' && ClubMusic.clock && ClubMusic.clock(), c = typeof Sound !== 'undefined' && Sound.ctx; if (!M || !M.playing || !c) return 0.55; const b = (c.currentTime - (c.outputLatency || c.baseLatency || 0) - M.t0) / M.BEAT; return 0.4 + 1.2 * Math.exp(-7 * (b - Math.floor(b))); };
    const { x, z, w, h } = p, col = new THREE.Color(p.colour || '#ff6fa0'), em = new THREE.MeshBasicMaterial({ color: col.clone() }), edges = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), em, 3), m4 = new THREE.Matrix4();
    [[x, h + 0.05, z + 0.4, w + 0.4, 0.06, 0.06], [x - w / 2 - 0.1, h / 2, z + 0.37, 0.06, h, 0.06], [x + w / 2 + 0.1, h / 2, z + 0.37, 0.06, h, 0.06]].forEach(([a, b, c, sx, sy, sz], i) => edges.setMatrixAt(i, m4.makeScale(sx, sy, sz).setPosition(a, b, c)));
    const sm = new THREE.MeshBasicMaterial({ map: TA.palette.pool.map, color: col.clone(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), spill = new THREE.Mesh(new THREE.PlaneGeometry(w + 3, 7), sm);
    spill.rotation.x = -Math.PI / 2; spill.position.set(x, 0.05, z + 3.6);
    edges.onBeforeRender = () => { const k = beat() * Lit.k; em.color.copy(col).multiplyScalar(k); sm.color.copy(col).multiplyScalar(k * 0.9 * Settings.get('townGlow')); };
    edges.name = 'clubPulse'; spill.name = 'clubSpill'; TA.G.add(edges, spill);
  },
  // folk { list: [[x, z, yaw, kind, walk]] }: the place's people (TownFolk: they stand, turn to you, say their lines; walk: where they go)
  folk(p) { for (const [x, z, yaw, kind, walk, o] of p.list) TownFolk.add(x, z, yaw, { kind, ...(walk ? { walk } : {}), ...(o || {}) }); },
  // moves { list: [[z, piece, side]] }: where the place's movement pieces stand, for the story's teaching (js/story.js NightWalk.near)
  moves(p, TA) { TA.planMoves = p.list; },
  // heart { x, z }: the Heart's tower on the bearing of (x, z), at its distance on the town's map (js/heart.js)
  heart(p, TA) { TA.heart(p.x, p.z); },

  // dome { x, z, r, crown, meridians, rings, anchors, plinth, cut: [half, crown, z] }: a dome on the ground (sheet 2: every dome in town): its
  // glass, each pane its own, in a net of cables, meridians and rings; every few meridians a heavy one down to an anchor block in the
  // bedrock at the rim; a plinth round its foot (the ring beam the net pulls on). cut: where a vaulted street comes in (its section, half
  // and crown, from z on toward +z): no glass, net or plinth inside it
  *dome(p, TA) {
    const { r, crown } = p, cx = p.x || 0, cz = p.z || 0, M = p.meridians || 32, N = p.rings || 9, A = p.anchors || 8, ph = (j) => (Math.PI / 2) * j / N, P = (a, j) => [cx + Math.cos(a) * r * Math.cos(ph(j)), crown * Math.sin(ph(j)), cz + Math.sin(a) * r * Math.cos(ph(j))];
    const C = p.cut, inCut = (x, y, z) => !!C && z > C[2] && (x / C[0]) ** 2 + (y / C[1]) ** 2 < 1, open = (a, j = 0) => { const q = P(a, j); return inCut(q[0], q[1] + 1, q[2]); };
    const q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), V = (a) => new THREE.Vector3(...a);
    for (let i = 0; i < M; i++) {
      const a = (i / M) * TAU, heavy = i % (M / A) === 0;
      for (let j = 0; j < N; j++) { const u = P(a, j), v = P(a, j + 1); if (inCut((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2)) continue; const b = TA.beam(u, v, heavy ? 0.3 : 0.1, 'metal'); b.hp = b.maxHp = 99; }
      if (heavy && !open(a)) TA.box(cx + Math.cos(a) * (r + 2.4), 1.4, cz + Math.sin(a) * (r + 2.4), 3.2, 2.8, 3.2, 'stone', true, { hp: 99, ry: -a });
      if (i % 8 === 7) yield;
    }
    for (let j = 1; j < N; j++) for (let i = 0; i < M; i++) { const u = P((i / M) * TAU, j), v = P(((i + 1) / M) * TAU, j); if (inCut((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2)) continue; const b = TA.beam(u, v, 0.1, 'metal'); b.hp = b.maxHp = 99; }
    yield;
    // the panes: one in each quad of the net, a thin box laid on the curve
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < M; i++) {
        const a0 = (i / M) * TAU, a1 = ((i + 1) / M) * TAU, am = (a0 + a1) / 2;
        const c = [0, 1, 2].map((k) => (P(a0, j)[k] + P(a1, j)[k] + P(a0, j + 1)[k] + P(a1, j + 1)[k]) / 4); if (inCut(...c)) continue;
        vx.copy(V(P(a1, j))).sub(V(P(a0, j))); const w = (vx.length() + V(P(a1, j + 1)).sub(V(P(a0, j + 1))).length()) / 2; vx.normalize();
        vz.copy(V(P(am, j + 1))).sub(V(P(am, j))); const d = vz.length(); vz.normalize();
        vy.crossVectors(vz, vx).normalize(); vz.crossVectors(vx, vy); m4.makeBasis(vx, vy, vz); q.setFromRotationMatrix(m4); e.setFromQuaternion(q, 'XYZ');
        TA.box(c[0], c[1], c[2], w * 0.97, 0.06, d * 0.97, 'vglass', false, { rx: e.x, ry: e.y, rz: e.z, hp: 2 });
      }
      yield;
    }
    // the plinth: the ring beam at its foot, solid and above head height (the edge of the town's room)
    const ph0 = p.plinth || 3.5; for (let i = 0; i < M * 2; i++) { const a = ((i + 0.5) / (M * 2)) * TAU; if (open(a)) continue; TA.box(cx + Math.cos(a) * (r + 0.6), ph0 / 2, cz + Math.sin(a) * (r + 0.6), 1.4, ph0, (TAU * r) / (M * 2) + 0.3, 'stone', true, { hp: 99, ry: -a }); }
  },

  // barrel { x, z0: its closed end, z1: its door end, w, wall: the side walls' height, rise, t, mat, bay, door: [w, h], slits, hold: (TA,
  // L) => the house held shut (nothing breaks it till the story says), holds: [[group, z0, z1]] the panels the story breaks in, antennas }:
  // a metal-shelled barrel hall standing on its own (the founders' first pressure hall, sheet 3: now the chapel): side walls in panels, a
  // barrel roof of panels, the door end with its leaves standing open, slit windows lit from within, copper ribs, and on its back the
  // radio station's antennas, the oldest things in town. Hands back the panels the chapel's story breaks (TA.chapelHold)
  barrel(p, TA) {
    const { x, w, t = 0.5 } = p, za = Math.min(p.z0, p.z1), zb = Math.max(p.z0, p.z1), dir = Math.sign(p.z1 - p.z0), wall = p.wall || 4, rise = p.rise || w / 2, bay = p.bay || 4.5, mat = p.mat || 'metal';
    const late = !!(p.hold && p.hold(TA, this.L)), keep = late ? { hold: true } : {}, hold = TA.chapelHold = { west: [], east: [], roof: [] }, inHold = (g, z) => late && (p.holds || []).some(([k, a, b]) => k === g && z >= a && z <= b);
    const nb = Math.round((zb - za - 2 * t) / bay), bl = (zb - za - 2 * t) / nb, pts = this.arc(w / 2, rise, 10);
    for (let b = 0; b < nb; b++) {
      const z = za + t + (b + 0.5) * bl;
      for (const s of [-1, 1]) {
        const n = TA.box(x + s * (w / 2 - t / 2), wall / 2, z, t, wall, bl - 0.02, mat, true, { hp: 20, ...keep }); if (inHold(s < 0 ? 'west' : 'east', z)) hold[s < 0 ? 'west' : 'east'].push(n);
        if (p.slits) TA.attached(n, x + s * (w / 2 - t / 2), wall * 0.55, z, t + 0.06, wall * 0.6, late ? 0.18 : 0.3, 'amber'); // (lit from within: its own light, js/webgpu/light.js strips)
      }
      for (let i = 0; i < 10; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = TA.box(x + (x0 + x1) / 2, wall + (y0 + y1) / 2, z, Math.hypot(x1 - x0, y1 - y0) + 0.04, t * 0.6, bl - 0.02, mat, i === 4 || i === 5, { rz: Math.atan2(y1 - y0, x1 - x0), hp: 12, ...keep }); if (inHold('roof', z) && i > 2 && i < 7) hold.roof.push(n); }
    }
    // the ribs (copper, the founders' frames), between every two bays, outside and in
    for (let b = 0; b <= nb; b++) { const z = za + t + b * bl; for (const k of [1.03, 0.9]) { for (let i = 0; i < 10; i++) TA.beam([x + pts[i][0] * k, wall + pts[i][1] * k, z], [x + pts[i + 1][0] * k, wall + pts[i + 1][1] * k, z], 0.22, 'copper'); for (const s of [-1, 1]) TA.box(x + s * (w / 2) * (k > 1 ? 1.01 : 0.9), wall / 2, z, 0.3, wall, 0.3, 'copper', false); } }
    // the ends: the closed end whole; the door end with its opening, the leaves standing open; the end walls up into the barrel
    for (const [z, isDoor] of [[za + t / 2, dir < 0], [zb - t / 2, dir > 0]]) {
      const [dw, dh] = isDoor ? p.door : [0, 0], cuts = isDoor ? [[-w / 2, -dw / 2], [dw / 2, w / 2]] : [[-w / 2, w / 2]];
      for (const [a, b] of cuts) TA.box(x + (a + b) / 2, wall / 2, z, b - a, wall, t, mat, true, { hp: 20, ...keep });
      if (isDoor) { if (dh < wall) TA.box(x, (wall + dh) / 2, z, dw, wall - dh, t, mat, true, { hp: 20, ...keep }); for (const s of [-1, 1]) TA.box(x + s * (dw / 2 + 0.55), Math.min(dh, wall) / 2, z + dir * 1.05, 0.12, Math.min(dh, wall), dw / 2 - 0.1, 'dark', false, { ry: s * dir * 0.35 }); }
      for (let i = 0; i < 6; i++) { const yy = wall + rise * (i + 0.5) / 6, hw = (w / 2) * Math.sqrt(Math.max(0, 1 - ((yy - wall) / rise) ** 2)); if (hw > 0.2 && !(isDoor && yy - wall < dh - wall)) TA.box(x, yy, z, 2 * hw, rise / 6 + 0.02, t, mat, true, { hp: 20, ...keep }); }
    }
    // the antennas on its back: junk of every age bolted on, a bent mast with its guys, two dead dishes, whips along the crown, cable down
    // its side, one red pilot; nothing that reads as working
    if (p.antennas) {
      const cy = wall + rise, zc = (za + zb) / 2;
      const mast = TA.box(x + 0.6, cy + 6, zc - 4, 0.14, 12, 0.14, 'metal', false); TA.beam([x + 0.6, cy + 10, zc - 4], [x + 2.4, cy + 12.2, zc - 3.6], 0.08, 'metal', mast); TA.attached(mast, x + 0.6, cy + 12.05, zc - 4, 0.1, 0.1, 0.1, 'red');
      for (let i = 0; i < 4; i++) TA.beam([x + 0.6, cy + 2 + i * 2.5, zc - 4], [x + (i % 2 ? 3 : -3), cy - 0.6, zc - 4 + (i - 1.5) * 2], 0.025, 'dark', mast);
      for (const [dx, dz, a] of [[-2.4, 5, 0.5], [2.6, 9, -0.7]]) { const d = TA.cyl(x + dx, cy + 1, zc + dz, 1.1, 0.12, 'metal', false, { rx: 0.9, rz: a }); TA.box(x + dx, cy + 0.2, zc + dz, 0.1, 1.1, 0.1, 'metal', false, { supports: [d] }); }
      for (let i = 0; i < 7; i++) TA.box(x + (i % 2 ? -0.5 : 0.5), cy + 1.2 + (i % 3) * 0.7, za + 3 + i * (zb - za - 6) / 6, 0.05, 2.4 + (i % 4) * 0.9, 0.05, 'metal', false);
      for (let i = 0; i < 3; i++) TA.beam([x + w / 2 * 0.9, wall + rise * 0.4, zc - 6 + i * 4], [x + w / 2 + 0.1, 0.3, zc - 5 + i * 4.5], 0.05, 'dark');
    }
    return TA.chapelHold;
  },
  // pews { x, z0, z1, step, side: their x either side of the aisle, len, dir: the way their backs face, mat, cap, candles }: benches either
  // side of an aisle; candles: one at every other pew's aisle end, a small pool of its own
  pews(p, TA) {
    for (let z = p.z0, i = 0; z <= p.z1 + 1e-6; z += p.step, i++) for (const s of [-1, 1]) {
      const n = TA.box(p.x + s * p.side, 0.225, z, p.len, 0.45, 0.55, p.mat || 'copper'); TA.attached(n, p.x + s * p.side, 0.85, z + p.dir * 0.3, p.len, 0.8, 0.08, p.mat || 'copper');
      if (p.cap) TA.attached(n, p.x + s * p.side, 1.27, z + p.dir * 0.3, p.len, 0.05, 0.12, p.cap);
      if (p.candles && i % 2 === 0) { const ex = p.x + s * (p.side - p.len / 2 + 0.15), c = TA.attached(n, ex, 0.5, z - 0.1, 0.06, 0.12, 0.06, 'amber'); TA.pool(ex + s * 0.15, 0.045, z - 0.4, 1.1, '#ffc47a', c, 2.2); }
    }
  },
  // fountain { x, z, r }: a round basin (water is the one thing Pluto has plenty of), its water lit cool from below, a jet in the middle
  fountain(p, TA) {
    const { x, z, r } = p;
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; TA.box(x + Math.cos(a) * r, 0.35, z + Math.sin(a) * r, 0.5, 0.7, (TAU * r) / 24 + 0.05, 'stone', true, { hp: 8, ry: -a }); }
    TA.cyl(x, 0.12, z, r - 0.2, 0.24, 'ice', false, { hp: 99 });
    const jet = TA.cyl(x, 0.9, z, 0.35, 1.8, 'stone', true, { hp: 8 }); TA.cyl(x, 1.95, z, 0.1, 0.5, 'ice', false, { supports: [jet] });
    const glow = TA.cyl(x, 0.26, z, r * 0.45, 0.03, 'blue', false, { supports: [jet] }); TA.glowAt(x, 0.9, z, r * 2.2, '#8fd8ff', glow);
  },
  // trees { list: [[x, z]], h, light }: trees in planters, each under its own grow light on a mast
  trees(p, TA) {
    for (const [x, z] of p.list) {
      const h = p.h || 6, pl = TA.cyl(x, 0.35, z, 1.4, 0.7, 'stone', true, { hp: 8 }), tr = TA.cyl(x, 0.7 + h * 0.3, z, 0.18, h * 0.6, 'copper', true, { hp: 6, supports: [pl] });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = i ? 0.9 + (i % 3) * 0.35 : 0, y = h * 0.55 + (i ? 0.5 + (i % 4) * 0.55 : 1.2), r = i ? 0.95 - (i % 3) * 0.15 : 1.5; TA.cyl(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, r, r * 1.3, 'leaf', false, { supports: [tr], hp: 2 }); } // (a crown of rounded masses)
      if (p.light) { const m = TA.box(x + 1.9, (h + 2.4) / 2, z, 0.12, h + 2.4, 0.12, 'metal', true, { hp: 3 }), l = TA.attached(m, x + 1.3, h + 2.3, z, 0.7, 0.08, 0.5, 'white'); TA.glowAt(x + 0.6, h + 1.2, z, h + 2, p.light, l); }
    }
  },
  // benches { list: [[x, z, yaw]] }
  benches(p, TA) { for (const [x, z, yaw] of p.list) { const c = Math.cos(yaw), s = Math.sin(yaw), seat = TA.box(x, 0.45, z, 2.2, 0.12, 0.6, 'metal', false, { ry: yaw }); TA.box(x - s * 0.3, 0.8, z - c * 0.3, 2.2, 0.6, 0.08, 'metal', false, { ry: yaw, supports: [seat] }); } },
  // stalls { list: [[x, z, side, colour, kind]], shut }: street stalls (TownArt.stall), shut under their covers or open with their keepers
  stalls(p, TA) { for (const [x, z, side, c, kind] of p.list) TA.stall(x, z, side, c || '#ffb65c', kind || 'gunner', !!p.shut); },
  // town { at: [x, z] where the place's middle is on the town's map, turn: the place's frame turned from the map's (radians), keep: [[x0,
  // x1, z0, z1]] the place's own ground, in its frame }: Tombaugh round the place, far off, as one shared backdrop (the user, 2026-11-22:
  // the town is under one great dome, not many small ones; "a lot of games resolve such colossal buildings into skybox"). Built once from
  // the town's map for every place, so it stands where it is as you walk (a painted sky would slide in a 500 m street), in three draws:
  // the great dome's cable net (Ø 2.8 km, its crown 600 m up, clear of the Heart's tower), the districts as dark blocks lit by the Sun,
  // and their windows. The map (design sheet 2, one dome now): the Heart's pit at the middle, Ø 300; the Lower Ring's districts round it,
  // the Upper Ring's further out to r 1250; eight radial streets 34 m wide between. No collision, no light of its own: it's far
  // Tombaugh's map (design sheet 2, one dome), shared by every place that shows the town (town, below) and by the fall onto it
  // (js/webgpu/fall.js): metres, x east, z south, the Heart's tower at the middle. The dome's section is flatter than a half ellipse (its
  // net pulls it down, its feet stand steep), so the glass is 450 m over Pod Row; its meridians run to the collar on the Heart's tower.
  TOWN: { R: 1400, crown: 600, collar: 45, pod: [-760, -760], chapel: [0, -935], depot: [0, -285], lock: [1330, 540], dead: [1000, -850] },
  domeY(r) { const T = this.TOWN, u = Math.min(1, r / T.R); return T.crown * Math.sqrt(Math.max(0, 1 - u * u * u)); },
  // the districts: blocks on a polar grid, off the radial streets, the ring road, the Heart's pit and a few open lots ([x, z, w, d, h,
  // turn] each), and their windows ([x, y, z]); made once
  districts() {
    if (this.distCache) return this.distCache;
    const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, blocks = [], wins = [];
    for (let r = 190, ri = 0; r < 1250; r += 38, ri++) {
      const n = Math.floor((TAU * r) / 38);
      for (let i = 0; i < n; i++) {
        const a = (i + (ri % 2) * 0.5) / n * TAU, sp = (a / (TAU / 8)) % 1, ring = Math.abs(r - 600) < 22;
        if (Math.min(sp, 1 - sp) * (TAU / 8) * r < 22 || ring || rnd(ri, i) < 0.12) continue;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, w = 20 + rnd(i, ri) * 12, d = 20 + rnd(ri, i + 3) * 12, h = 10 + rnd(i + 7, ri) * (r < 600 ? 14 : 26), bw = [];
        for (let k = 0; k < 6; k++) if (rnd(i * 13 + k, ri) < 0.55) { const side = rnd(k, i) * TAU, rr = Math.max(w, d) * 0.5; bw.push([x + Math.cos(side) * rr, 3 + rnd(k + 2, i) * (h - 4), z + Math.sin(side) * rr]); }
        blocks.push([x, z, w, d, h, -a, bw]);
      }
    }
    for (const b of blocks) wins.push(...b[6]);
    return (this.distCache = { blocks, wins });
  },
  // town { at: [x, z] where the place's middle is on the town's map, turn: the place's frame turned from the map's (radians), keep: [[x0,
  // x1, z0, z1]] the place's own ground, in its frame }: Tombaugh round the place, far off, as one shared backdrop (the user, 2026-11-22:
  // the town is under one great dome, not many small ones; "a lot of games resolve such colossal buildings into skybox"). Built once from
  // the town's map for every place, so it stands where it is as you walk (a painted sky would slide in a 500 m street), in three draws:
  // the great dome's cable net, the districts as dark blocks lit by the Sun, and their windows. No collision, no light of its own: it's far
  town(p, TA) {
    const G = TA.G, W = window.WGPU, [ax, az] = p.at, t = p.turn || 0, c = Math.cos(t), s = Math.sin(t), keep = p.keep || [];
    const local = (mx, mz) => { const dx = mx - ax, dz = mz - az; return [dx * c + dz * s, -dx * s + dz * c]; }; // (map to the place's frame)
    const lit = (col, k) => { if (!W) return new THREE.LineBasicMaterial({ color: col, fog: false }); const m = new THREE.LineBasicNodeMaterial({ fog: false }); m.colorNode = W.TSL.color(new THREE.Color(col)).mul(W.Light.whiteNode()).mul(k); return m; };
    // the great dome: meridians from the anchors round its foot to the collar on the Heart's tower, and rings
    const T = this.TOWN, M = 72, N = 16, v = [], P = (a, j) => { const r = T.collar + (T.R - T.collar) * Math.cos((Math.PI / 2) * j / N), [x, z] = local(Math.cos(a) * r, Math.sin(a) * r); return [x, this.domeY(r), z]; };
    for (let i = 0; i < M; i++) { const a = (i / M) * TAU, b = ((i + 1) / M) * TAU; for (let j = 0; j < N; j++) v.push(...P(a, j), ...P(a, j + 1)); for (let j = 0; j < N; j++) v.push(...P(a, j), ...P(b, j)); }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const net = new THREE.LineSegments(ng, lit('#9fb3c4', 0.07)); net.frustumCulled = false; net.name = 'greatDome'; G.add(net);
    // the districts, kept off the place itself
    const blocks = [], wins = [], inKeep = (x, z, r) => keep.some(([x0, x1, z0, z1]) => x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r);
    for (const [mx, mz, w, d, h, ry, bw] of this.districts().blocks) {
      const [x, z] = local(mx, mz); if (inKeep(x, z, Math.max(w, d) / 2 + 4)) continue;
      blocks.push([x, z, w, d, h, ry + t]); for (const [wx, wy, wz] of bw) { const [lx, lz] = local(wx, wz); wins.push(lx, wy, lz); }
    }
    if (blocks.length) {
      const g = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('townHide', new THREE.InstancedBufferAttribute(new Float32Array(blocks.length), 1));
      const mesh = new THREE.InstancedMesh(g, TA.palette.dark, blocks.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      blocks.forEach(([x, z, w, d, h, ry], i) => mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h / 2, z), q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(w, h, d))));
      mesh.name = 'townBlocks'; mesh.frustumCulled = false; G.add(mesh);
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wins, 3));
      const wm = W ? new THREE.PointsNodeMaterial({ fog: false }) : new THREE.PointsMaterial({ color: '#ffc27a', size: 1.5, sizeAttenuation: false, fog: false }); if (W) wm.colorNode = W.TSL.color(new THREE.Color('#ffc27a')).mul(W.Light.whiteNode()).mul(0.9);
      const pts = new THREE.Points(wg, wm); pts.frustumCulled = false; pts.name = 'townWindows'; G.add(pts);
    }
  },
  // spill { x, z, r, colour, reach }: light thrown out through a doorway onto the ground before it
  spill(p, TA) { TA.pool(p.x, 0.045, p.z, p.r, p.colour, null, p.reach || p.r * 1.8); },
});
