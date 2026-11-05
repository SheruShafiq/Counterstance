# The enemies' tells, Clearer tells off and on, in the Playground (HQ's thinking room, 2026-11-05)

For HQ's question on 6d8b2ffd (the accessibility lane: "The tells by shape by default"): did FB-1216 warrant changing combat's tells by
default? The verdict is in HQ's notes folder, `hq-think-tells-2026-11-05.md`.

**The frames:** the Playground's sandbox (station 10), Vee, the game's own camera (camera distance ×1, FOV 58°, pitch 0.2), 1920x1080
on the RTX 4090. Each tell is shown at its peak, the middle of its 0.37 s life, about 0.24 s before contact (the glint fires 0.42 s
ahead, 0.55 s for a heavy: combat.js GLINT_LEAD). Left: Clearer tells off (the old glints). Right: on (the new default).

| File | What |
|---|---|
| `pair_light.jpg` | a ronin's slash at 2.9 m: a white star with a red glow, then a white star with a small white glow |
| `pair_heavy.jpg` | a brute's slam: a white star in a gold bloom, then a gold star in a gold ring |
| `pair_pierce.jpg` | a parry-only slash: the crimson slit, then the magenta diamond |
| `pair_three.jpg` | a light, a heavy and a parry-only at once, a fourth enemy waiting: a fight's screen |
| `pair_three_dark.jpg` | the same in a parry's dark (FX.blackout 0.45 s, the call Deflect makes, rule 3) |

**Measured** (the scene's `measure`, CSS px at 1080p): the heavy's ring is 176-200 px across, and the enemy 172-197 px tall at 3 to 4 m.
The ring is the size of the whole body, drawn over its head and shoulders.

**The colours under colour blindness** (`cvd.py`: Machado, Oliveira and Fernandes 2009 at full severity on linear RGB, CIELAB ΔE76;
under 10 is hard to tell apart):

| Pair | Normal | Protan | Deutan | Tritan |
|---|---|---|---|---|
| old: the light's red glow / the parry-only's crimson | 13.1 | 12.0 | 11.8 | 12.1 |
| old: the light's red / the heavy's gold | 81.2 | 59.4 | 30.8 | 72.4 |
| new: the light's white / the heavy's gold | 64.6 | 67.3 | 63.8 | 31.0 |
| new: the heavy's gold / the parry-only's magenta | 143.1 | 131.7 | 111.5 | 46.7 |
| new: the light's white / the parry-only's magenta | 106.7 | 76.6 | 57.3 | 71.8 |
| the magenta / the club rig's pink beams (clublights.js PINK) | 37.8 | 32.6 | 37.3 | 16.4 |
| the magenta / the club dancers' pink rim (#ff7fae) | 60.9 | 52.8 | 51.4 | 15.3 |
| the magenta / the club dancers' lavender rim (#c8a0ff) | 54.1 | 25.4 | 8.1 | 54.4 |

**Artifacts in the frames, not the game:** the figures standing behind the target are earlier cases' enemies, taken off the list by
the scene but left in the world. The Playground's own banner ("TAB: summon anything") shows in some frames.

**To make them again:** `node dev/tools/run.mjs dev/refs/fx/2026-11-05-tells-on-off/tells-onoff.scenario.js --size 1920x1080`
(→ `dev/shots/hqt_<case>_<off|on>.png`), then each pair with ffmpeg's `hstack` (both scaled to 960 wide). `python -I cvd.py` for the table.
