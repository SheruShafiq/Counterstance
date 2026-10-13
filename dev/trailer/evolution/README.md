# The evolution trailer (dev only, not shipped)

**Counterstance: The Evolution** (2026-10-13, 2:39): every iteration the user built, in order, cut to the God Counter Track
from the Unity prototype's OST (130 BPM): Unity Scene 0.1 (the capsule), 0.2 (the Ronin), 0.3 (Meta), the Ashina web build,
the 2D build, then this game. The user: "the parry flames and the music cut is fantastic!". The last beat is a parry: the hard
cut lands on the apex of its ring (also the song's final hit) into `> counterstance` with the parry's real sparks flying over
it, then a terminal session types itself out.

The footage and renders live outside the repo (`D:\CSTrailer` on the Windows machine: `frames/`, `clips/`, `audio/`,
`cards/`, `build2/`); the tools are here. Paths inside the scripts are that machine's, as in `dev/trailer/env.sh`.

## The pieces

| Folder | What |
|---|---|
| `unity/` | Recording the Unity prototype (`C:\Users\Sheru\Counterstance_Unity`) through the Unity CLI's `eval_file`, all runtime-only (nothing saved to the project). `core.cs` adds virtual keyboard/mouse/gamepad devices, hooks the PlayerLoop and captures every frame with `Time.captureFramerate` (perfect 60 fps). `s01.cs`-`s03.cs` are the three scenes' choreography (0.3 swaps the generated lab for the original Starter Assets playground and its pre-lab lighting, at runtime). `take.sh <scene> <driver>` runs one take. |
| `web/` | A virtual-time recorder for the other web builds (`capture.mjs`: requestAnimationFrame, performance.now, Date.now and timers replaced, so every captured frame is exactly 1/60 s), and the takes for Ashina, the 2D build and an early pass on this game. This game's own shots use `dev/trailer/capture.mjs` (with its sound). |
| `edit/` | `build2.py` cuts the trailer from `edl3.json`: every cut placed on a bar of the song (`bar`, or `hit: [frame, bar]` to land an impact frame on a bar), title overlays, typed terminal cards (`term_cards.mjs`, `endterm.mjs`), a spark plate screened over a card (`sparks`), each clip's own game audio under the music (`game`, `game_src`, `game_dur`), extra SFX (`sfx`), a peak limiter and a two-pass LINEAR loudness to -14 LUFS (the dynamic one flattened the breakdown). `typing_sfx.py` makes the end terminal's keys (take A, mechanical, was picked). |
| `crew_brief.md` | The brief the shooting agents worked from, with the user's round-2 notes (never pin enemies: they moonwalk; slow motion only as in-game speed ramps, never on a parry; nothing may block the camera). |

## This game's shots

The latest build's shots are `dev/trailer/shots/e_*.js` (crews: `e_m` movement, `e_c` strings, `e_p`/`e_v_p` parries,
`e_k`/`e_q` Counters and co-op, `e_v` Vee's charged basics, air combo and movement into combat, `e_y` Clyde's kit).
`e_v_p_single_plate.js` is the same parry as `e_v_p_single.js` with everything but the FX group hidden at render time: a
clean spark plate (the recorder is deterministic, so the sparks match the real take spark for spark). Not usable as recorded:
`e_q_thunder.js` (the level-10 sky drop's own camera fills the lens; the cut uses the mid-level `e_k_thunder.js`).
