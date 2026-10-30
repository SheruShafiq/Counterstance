// ─── Counterstance · Vee's hook in co-op: the partner sees your grapple's line ─────────────────────────────────────────────────────────
// The grapple itself is movement.js (the approved Pathfinder grapple, "soo good, it's beautiful", BOARD §5). This file only puts the line in
// the state snapshot (Hook.ends, net.js) and draws it on the partner's body (Hook.drawFor). The ODM gear that lived here (CS-186's B) is
// gone: the user, 2026-10-29 (FB-1161): "her pathfinder grapple hook was so much better in function. I think we can revert that too".
'use strict';

const Hook = {
  ends(P) { // where each of this player's lines ends right now, for the partner: [x, y, z, ...] or null
    const out = [];
    if (P.hook && P.hook.tx !== undefined) { const h = P.hook, J = P.J, // (Clyde's meathook is P.hook too, with no anchor: heavy.js; it drew NaN wires, the arcade6 co-op check, 2026-10-29)
      u = h.back ? 1 - clamp01(h.t / h.T) : clamp01(h.t / h.T); out.push(r3(lerp(J.haL.x, h.tx, u)), r3(lerp(J.haL.y, h.ty, u)), r3(lerp(J.haL.z, h.tz, u))); }
    else if (P.grapple && Number.isFinite(P.grapple.x)) out.push(r3(P.grapple.x), r3(P.grapple.y), r3(P.grapple.z));
    return out.length ? out : null;
  },
  drawFor(E, pts) { // the partner's line on the partner's body, from the left hand as the grapple's own
    const J = E.J; if (!J) return;
    for (let i = 0; i + 2 < pts.length; i += 3) {
      const f = J.haL, fx = f.x, fy = f.y, fz = f.z;
      this.cable(fx, fy, fz, pts[i], pts[i + 1], pts[i + 2], 0.03, Time.real * 50 + i, 0.02, '#ffd0dc', 0.85);
      FX.quad(T_GLOW, pts[i], pts[i + 1], pts[i + 2], '#ff8fb0', 0.6, 0.14);
    }
  },
  cable(x0, y0, z0, x1, y1, z1, amp, ph, w, col, a) { // a wire with a wave running down it (the grapple's own look)
    const N = 12, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, px = -dz / L, pz = dx / L;
    let lx = x0, ly = y0, lz = z0;
    for (let i = 1; i <= N; i++) { const u = i / N, off = amp * Math.sin(u * Math.PI) * Math.sin(u * 9 - ph), x = x0 + dx * u + px * off, y = y0 + dy * u + off * 0.6, z = z0 + dz * u + pz * off; FX.beamQuad(lx, ly, lz, x, y, z, w, col, a); lx = x; ly = y; lz = z; }
  },
};
