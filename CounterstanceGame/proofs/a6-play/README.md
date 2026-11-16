# Proof A6: Vee's moves made the new way, in the hand

Asked (the user, 2026-11-16): "let's build a full animation set ... get it working and let me play it. That'll be the real proof."
The plan and the old build's full move list: `PLAN.md`. This file is what exists. Nothing is committed; no git here.

## Stage 0 and 1, made 2026-11-16 (not yet played by the user)

**The tool: a move is a small data file.** `python tools/move.py moves/<name>.json`
- `poses.json`: poses as limb directions. `tools/add_poses.py` writes the generated ones (cut two, the backstep, the run's eight keys).
- `moves/*.json`: beats (hold, snap, arrive short and settle, turn over n frames), whether the feet are pinned, whether the physics
  runs over the timeline, marks for the game (hit, arrive, recover), the white stroke's path.
- Each pose is solved once onto the physical body (a5's `pose3d_solve.py`, a4's Jolt program) and cached in `build/poses`.
- `tools/bake_clip.py` (Blender, headless): the parts onto Vee's rig, out as `play/clips/<name>.glb`, with `<name>.json` (frames,
  marks, the stroke) beside it and `build/moves/<name>/sheet.jpg` for checking. `-- model <out.glb>` writes her model.

**The moves.**
| Move | Frames at 24 | How | Note |
|---|---|---|---|
| idle | 2, looped | the ready stance (the flick the user liked) | sword drawn: there is no scabbard on this model yet |
| run | 17, looped | eight solved keys, turned between; feet free; no physics over the timeline | first move with travelling feet; 4.6 m/s |
| slash1 | 19 | the slash the user judged "pretty darn good", raise cut from five frames to three; hit on frame 6 | physics: 0 overlap |
| slash2 | 16 | a rising backhand from where cut one ends; hit on frame 2 | chains from cut one's hold |
| backstep | 16 | hop back and land low; two solved poses; the page moves her 14 m/s for four frames | a small hop, not a dash |

**The page.** `play/` (three.js 0.170.0 and its loader copied from the old tree's `node_modules`; no download).
- Serve the folder and open it: `python -m http.server 8791 --bind 127.0.0.1` in `play/`, then http://localhost:8791/
- WASD or left stick to move, mouse (click to grab) or right stick to look, left mouse / J / X to cut (press again in the hold to
  chain), Shift / RT to backstep, T to switch held frames on and off, R to reset.
- The old play camera's numbers: 4.2 m behind, 0.55 m over the right shoulder, aimed at 1.35 m, 58 degree view.
- Cuts and the backstep play on held frames (a pose stays until the next, as drawn); the run and the blends are smooth.
- A red post to hit: it flashes and rocks, the world holds for 0.07 s.
- For checking: `?sheet=<clip>&cols=8&view=side|front|back` puts a clip's frames in one picture; `?play=<clip>&view=side` loops one.

**Checked by me:** every clip's frames on a sheet; in the page by stepping the game by hand: run reaches 4.5 m/s, a cut lands on
the post, a second press chains cut two, the backstep travels 2.3 m, no console errors.
**Not checked:** how any of it feels at speed (the browser pane was hidden, so I never saw it move), the gamepad, the mouse.

## What I think is weak (before the user's word)

- The run is the unknown. From the side its keys read as a run; in motion it may read as a march. The upper body is deliberately quiet.
- Cut two ends with the arm held out to her right for six frames; it may look like pointing.
- The backstep is a small hop.
- Her hands are open (no finger poses), so the sword is not truly gripped.
- Blends between clips are plain cross-fades.

## The user's verdict on stage 1 (2026-11-16, after playing)

"Her locomotion doesn't feel or look goo[d] at all, and her 'good looking' slash is weirdly low framerate compared to the rest of the
game, backstep is abysmal. oh wait that was framesheld, yeah framesheld is cool, but doesn't feel great no."

- Run: rejected, look and feel. Written poses turned between do not make a run.
- Backstep: rejected, the worst of it.
- Cuts: the held frames read as a low frame rate in play. Cool as a look, not good in the hand.
