// Dev test / example: a custom arena (a square roof, a raised ledge, two pillars), a swordsman ring, a grapple to a pillar.
const hook = (x, y, z) => { const P = Player; P.aim = { x, y, z, dist: Math.hypot(x - P.x, y - P.y - 1.3, z - P.z), ok: true }; P.fireHook(); };
const tl = timeline([[0.4, () => hook(8, 12, -13.1)], [2.2, 'tap', 'Space']]);
window.SHOT = { pre: 0.8, dur: 4,
  setup() {
    customSet({ start: { x: 0, z: 0 },
      roofs: [{ x: 0, z: 0, w: 30, d: 30, y: 0 }, { x: 0, z: -30, w: 10, d: 10, y: 8, eave: true }, { x: -26, z: 0, w: 8, d: 8, y: 0 }],
      walls: [{ x: 8, z: -15, w: 3, d: 3, y0: -60, y1: 14, trim: true }, { x: -6, z: -8, w: 2, d: 2, y0: 0, y1: 3 }],
      props: [{ k: 'lantern', x: -10, y: 0, z: 10 }, { k: 'lantern', x: 10, y: 0, z: 10 }],
      area: { x0: -14, x1: 14, z0: -14, z1: 14 } }); // roofs/walls/props: World's format; area: where enemies and blinks stay
    startSet(0, 8, Math.PI); Combat.debt = 6; autoParry(true);
    window.G = [...ring('ronin', 5, 7, 0, -2, 0.3, {}), ...ring('brute', 1, 3, 0, -2, 0, {})]; for (const e of G) { blue(e); e.cooldown = 99; } // hold their attacks; drop cooldown = 99 for a real fight
  },
  each(k, t) { tl(t); operator([Player], { yaw: 2.6, dist: 8, up: 1.4, follow: 0.7, lookUp: 1.3, k: 3.5 }); },
  log(k) { return k % 30 === 0 ? `${k} ${Player.state} x=${Player.x.toFixed(1)} y=${Player.y.toFixed(1)} z=${Player.z.toFixed(1)}` : null; },
};
