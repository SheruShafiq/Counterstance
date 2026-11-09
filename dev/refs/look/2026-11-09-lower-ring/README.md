# The Lower Ring to the bar, and the 18:17 sirens (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day2.md)

The brief's line: "the best of the four, but about twenty lights of equal weight ... The ground is a clean showroom tile grid."

- **The ground:** `TownLook.GROUND.ring`, laid market stones, trodden and wet, the stalls' light in the puddles.
- **The pools:** `TownLook.ART.ring = 1`, the ground lit in pools by its own lights.
- **The sirens:** `js/day2.js`, on loan for this, light only. HQ: "no gameplay, timing or wave change".
  - At 18:17 (`turn()`) four beacons' light comes in from the side streets at the fight room's edges (|x| 14), red and blue turning on the
    wet stones.
  - Full for 15 s, gone by 25 s. They're the town's light, so a parry blacks them out.
  - They sit at |x| 14 so they stay among the nearest 32 lights (`TownArt.lightFrame`). At |x| 44 they were never drawn.

**Tried and dropped:** the string bulbs as the 'dim' material, as the low tier of a light hierarchy. They read as dead brown blocks, so
they're as they were. The hierarchy comes from the stalls' bulbs and the sirens instead.

**Frames:**
- `before_after.jpg`: HEAD against after at the start view.
- `sirens.jpg`: the turn at +0.2 s and +0.45 s, the fight at +8 s, passed at +26 s.
- `beside_opening_shot.jpg`.

The +26 s frame first came out grey: the probe let the hero die (`PG.invulnerable` holds only in the Playground), so the death screen
greyed it (HQ and Claude Work found it, QA 0516afe8). Re-shot with the hero's hp kept full; `sirens.jpg` is the new set. The red at +26 s
is the hurt flash from the hits still taken.

**Not checked:**
- the sirens heard against their light (the sound is the scene's own `siren()`);
- the run at full speed, and the Mac.
