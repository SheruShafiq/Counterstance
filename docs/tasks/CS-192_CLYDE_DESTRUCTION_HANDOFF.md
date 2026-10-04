# Clyde destruction integration for the owning session

2026-10-04, CS-192 / CS-181. The user asked for stronger destruction and weapon impacts. The shared API and Star/Thunderclap/dragon calls are built. As requested in CODEX_CS-181_SHAPED_DESTRUCTION.md, Codex has not edited clyde.js in this pass.

## Sun Gun: exact replacement

In `Gun.beam`, replace these three statements (the middle statement is the entire crater loop):

```js
Destruct.line(m[0], m[2], ex, ez, m[1], W, rung ? 2 + 4 * k : 10);
if (!rung) for (let d = 8; d < len; d += 12) { const px = m[0] + dx * d, pz = m[2] + dz * d, gy = World.groundAt(px, pz, m[1] + 2); if (Number.isFinite(gy) && m[1] - gy < 2.5) Destruct.crater(px, gy, pz, 1.2 + k); }
for (const b of Breakables.list) if (b.alive && segDist2D(m[0], m[2], ex, ez, b.x, b.z) < W + b.r) Breakables.damage(b, rung ? 3 + 4 * k : 9, [dx, dz], true);
```

with:

```js
Destruct.damage({kind:'line',from:[m[0],m[1],m[2]],to:[ex,m[1],ez],radius:W,force:rung?2+4*k:10,ground:!rung});
```

This handles props, panels, wall carving, scorch trails and torn edges in one host-owned call. No row of circular craters. If the current beam has acquired vertical aim, use its real endpoint height in `to`.

## Other callers

Use the actual shot's muzzle and endpoint for a sniper capsule:

```js
Destruct.damage({kind:'line',from:[m[0],m[1],m[2]],to:[ex,ey,ez],radius:.3,force:wall||3});
```

Replace the existing endpoint-only world damage for penetrating shots, not enemy hit logic. A shotgun can submit one cone with `from`, `to` indicating direction, `reach`, `angle` (half-angle in radians), `radius` (vertical tolerance), and `force`; avoid applying this in addition to every pellet's architecture damage. The cone API is present but no shotgun hook has been switched here.

`ground:true` intentionally carves ground within 2 m below a line. Omit it for ordinary airborne bullets. Scars for existing wall-hit decals already use the struck surface without any Clyde edit. Geometry snapshots replicate after reconnect; cosmetic scars are only live events.

## Still open

CS-181's variable-depth bowls, full legacy shape conversion, cone weapon tuning and other hero hooks remain. The campaign foundation is still -6 m. Do not label the entire card complete on this API integration alone.
