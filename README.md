# Counterstance 3D

A 3D remake of the 2D build in `../Counterstance_Opus5.5_Test`. It's the same game: a lone swordsman on the rooftops of a burning city in a storm, where everything that can hurt you can be parried. This version is a third-person 3D arena. It uses Three.js r170 (loaded from jsDelivr) for rendering and post-processing. Every sound is synthesized in code.

To run it, serve the folder over HTTP, since ES modules don't load from `file://`:

```
python -m http.server 8000
```

Then open http://localhost:8000. Or run `node tools/build.mjs` to get the single-file `dist/counterstance3d.html`.

## Controls

| | Keyboard / mouse | Gamepad |
|---|---|---|
| Move / look | WASD + mouse (click to capture), ← → to turn | Left / right stick |
| Jump ×2 / wall-jump · dash | Space · Shift | A · LB/RT |
| Slide · plunge | C while running · C + attack in the air | LS click |
| Attack (hold for a charged draw-cut) | Left click / J | X |
| **Parry** (hold to guard) | **Right click / K** | **RB / B** |
| Collect debt (hold, then release) | E / L / Q / middle click | Y |

## Changes from the 2D build (from playtest feedback)

- **Flow runs at full speed.** There's no slow motion when the wall starts and no slow time while it lasts.
- **Auto-parries are full-weight snaps.** Each one uses the same sound family as a manual parry, pitched up the streak's scale, with the world ducking around it. It also gets the same sparks, key light, shockwave and camera kick. A short 35ms hit-stop gives the chain a rhythm without slowing the fight.
- **The parry is built like a miniature of the counter.** The razor transient lands instantly. Then the world bus ducks almost to silence while a sub drop, a distorted low sweep and a long steel ring bloom in the gap, with a slap-back echo off the far rooftops. On screen there's a two-frame ink impact frame, a screen-space shockwave, chromatic aberration and a light that swings every rim in the scene toward the contact.

## How it's built

- `js/rig.js`: a procedural 3D rig. Poses are authored as *hand position around the body + blade direction*, and arms and legs are solved with two-bone IK. Strikes use the same kinetic-chain animator as the 2D build (hips → chest → hand → blade), so the steel always arrives last.
- Figures use a custom ink shader: near-black bodies with a crisp rim band lit by the moon, the fires and any parry flash. Kills slice the figure in two with clipping planes.
- **Hitboxes never read the art.** Attacks are angular sectors authored in gameplay code.
- `js/fx.js`: one instanced quad engine draws all particles (billboards, velocity-stretched streaks, ground rings).
- `js/render.js`: one post pass handles impact frames, speed lines, shockwave distortion, the world split, grading and the vignette.
- `js/combat.js`: the same rules and numbers as the 2D build (150ms window, 70ms grace, 380ms rust, 420/550ms glints), plus the Flow changes above.

`dev/` holds a test harness and a scripted player. They drive the game on a fake clock and capture frames, and they aren't part of the build.
