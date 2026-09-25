# Changelog

Newest first. Each pass lists what changed, why, and how it was checked. "Checked" means scripted runs and captured frames unless it says played. Audio is measured, never heard.

## 2026-09-25 · Catch-up: another model's pass (commit bf22746)

Recorded after the fact, from the diff. Not re-verified in play.

- **Story mode, "Night One: The Burning Ward"** (`js/level.js`): a linear line of rooftops. Six rooms whose gates (wards) stay shut until the room is clear: The First Question, Lead, Weight, A Hundred Cuts, Fire and Light, and a boss duel with **Kagerō, the sword that waits** (a new `duelist` enemy). Hazard zones between rooms, checkpoints per room, and a fall off the roof costs 15 HP and returns you to the last safe footing.
- **Menus** (`js/menu.js`): title, pause, death, victory and options screens, fully navigable by mouse, keyboard or pad, with key rebinding. The title offers Continue, Night One, Arcade, Controls and Settings.
- **Movement:** sprint (hold dash), a backstep, a slide that keeps and builds momentum (with slide-jump and a rising slide-cut), vault and mantle, wall-run (it triggers on touching a tall wall at speed), a superhero landing from high falls, and a slide on landing that turns the fall into speed.
- **Perfect dodge:** every dash opens a 0.16 s dodge window. A blow read inside it slows and greys the world, and an attack inside that beat is a riposte. This brings back Ashina's dodge reward, which VISION.md had proposed dropping. It's now an open design question.

## 2026-09-25 · Feedback waiting for implementation

Held until the design baseline in `docs/GDD.md` is agreed:
- **Camera:** closer by default; pull back for fast or cinematic moments (sprint, slide, dashes, the Release).
- **Title screen:** far too much text. Make it minimal, like Sifu's main menu.
- **Deflects:** the animations need more variety, and a heavier parry must *look* heavier.
- **Wall-run:** make it player-driven like Titanfall; right now it feels automated.
- **Slide:** has little purpose yet; levels need slopes.

## 2026-09-24 · The chain

- **Asked:** can two independent attacks at very short intervals be covered by one read?
- **Change:** after any parry, a blow that arrives within 0.3 s of game time (`CHAIN_GRACE` in `js/combat.js`) is answered too, as the same parry, and extends the chain. The exception is the middle of a barrage that wasn't read from the front, so fluking cut five of twelve still buys nothing.
- **Checked:** a second attacker at 0.1, 0.2 and 0.28 s after a parry is answered; at 0.35 and 0.5 s it needs its own press. The guard is back immediately after a success, so that press is always possible. In 25 s on wave 2: idle took 9 hits and died, mashing took 4–5 hits, reading took 0. Mashing now takes fewer hits than the 7–8 it took before the chain, but it still loses clearly. Waves 1–8 cleared by the scripted player with no errors.

## 2026-09-24 · One parry, lights out

- **Asked:** carried parries still looked and sounded different from pressed ones ("it should just be another parry, right after the other", Rengoku vs Akaza). Also: all light goes away on a parry except a glint at the contact, with welding sparks falling to the ground.
- **Changes:**
  - One code path (`Combat.answer`) for every parry: the same sound, effects, 45 ms freeze (100 ms heavy) and deflect animation. The body snaps to each blow; forehand and backhand alternate when blows come quickly.
  - The Wall stays up while any answered blow keeps coming.
  - Removed the Wall's separate look and feel: cyan tint, half-speed music, the "time-stop" swell, ghosts, the post-process grade.
  - Lights out (`FX.blackout`, `Lit` in `js/render.js`): every world light and glow scales to about 3.5%. A parry while it's already dark keeps it dark.
  - The glint (`FX.clash`) and welding sparks (`FX.weld`): the sparks bounce, split and cool, and their heat moves the contact light down with them.
  - The parry sound is rebuilt on Ashina's eight-partial steel ring, level-matched to the old parry. The world ducks, each new clang cuts off the previous ring, and the sparks tick as they land.
- **Fixed:**
  - Screen flash, chromatic shift, the key light and the shockwave only faded during hit-stops (`FX.realTick` now runs every frame).
  - Enemies walking straight into a building never hopped it (the check now uses steering intent, not velocity).
  - A crash when parrying the dancer's blink strike, which has no hit list.
- **Checked:**
  - Frame sequences of a single parry, a heavy parry and the dancer's 12-cut barrage (1 read, 11 carried, dark throughout).
  - Waves 1–8 cleared twice with no errors, under 1 ms of CPU per frame.
  - The Release still plays through a blackout.
  - The bundle boots and plays.

## 2026-09-23 · 3D remake

The first 3D build: a remake of the 2D game on Three.js. See README.md.
