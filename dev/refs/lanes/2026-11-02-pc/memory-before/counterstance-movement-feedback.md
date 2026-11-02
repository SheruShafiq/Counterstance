---
name: counterstance-movement-feedback
description: "User's exact spec for Counterstance's sprint (tap-latched, Iansan charged burst, Weight-raised speed lost with momentum) and slide (exactly Apex's)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-25T12:09:22.242Z
---

Given 2026-09-25 while testing the movement playground:
- **Sprint:** tapping Shift while walking switches to constant sprinting (latched, no holding). While sprinting, press and hold to charge; on release, a burst of speed sized by the charge. Parries (Weight) invested raise the sprint speed proportionally. The moment the momentum is lost (stopping sprinting, running into a wall, anything that kills the speed), the invested boost runs out. The reference is Iansan's charged sprint (Genshin); the user offered a video of it.
- **Slide:** "exactly like Apex". A tap of C slides, and the slide keeps going as long as there's momentum (no timer, no holding). A tap in the air lands sliding.

- The feel they want (from their Iansan clips): "breaking through a barrier of speed". About a second of charge, then the break, with the camera snapping far back, low and wide, and the FOV widening to imply the speed. They want FX, animation and SFX to make it even more satisfying than the reference.

**Why:** the user thinks in the terms of specific games' movement and notices when an implementation drifts from the reference (the first version held Shift to sprint and had a timed slide that ended when C was released).
**How to apply:** when the user names a game's mechanic, match its rules and numbers (research them, log in docs/RESEARCH.md, see [[research-referenced-games]]) rather than approximating. A video can be studied by pulling frames with ffmpeg (installed via winget) and reading them as images. Related: [[counterstance-feel-feedback]], [[counterstance-project-vision]]

2026-09-26, big air: the user wants long climbs and dives to feel weighty and last longer than the physics says ("I know that's whatever the math says ... I want to prolong it"), sold with perception tricks rather than slow motion. Built as a stretched vertical clock high up (real speed near the ground) plus speed cues at the true speed (GDD 1.5 "Big air"). Tune that, don't revert to raw ballistics.
