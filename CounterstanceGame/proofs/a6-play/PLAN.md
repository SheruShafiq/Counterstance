# Proof A6: Vee's whole move set in the new way, playable (a draft for the user to cut; 2026-11-16)

Nothing is built yet. The user, 2026-11-16: "let's build a full animation set, basic attack, locomotion, basically try to recreate
Vee's current entire animation suite, except in this new quality and fidelity we have discussed, get it working and let me play it.
That'll be the real proof."

## What "the new way" is (proved today, `..\a5-trace\README.md`)

A few calm poses written as limb directions, solved onto the physical body inside joint limits (Jolt); slow moves driven by the
physics, fast frames snapped; a white stroke on the blade's real path; impact frames for kills. Judged by the user: the hidden
strike "AWESOME, holy crap", the basic slash shown in full "pretty darn good". Both stood on planted feet.

## What Vee has in the old build (read-only inventory of `js/vee.js`, `veemove.js`, `player.js`, `movement.js`)

About sixty body states, all hand-keyed numbers in code plus procedural layers; no imported clips.
- **Moving (13):** sheathed idle, guard, walk / run / sprint (1.8 / 7.2 / 10.5 m/s), rush, back-dash load, dash and air dash
  (about 3.3 m), jump and double jump, charged jump, knee slide, wall run and wall kick, climb and mantle, grapple, dive and landing.
- **Ground string (11):** s1 draw cut, s2 rising backhand, five-cut flurry, long thrust, full-turn wheel, hop-and-fall cut ending in
  zanshin; branches: pause cut, rise cut (launcher), blade throw, impale (chargeable), slide cut, spin cut.
- **Charged (4):** pass-through draw-cut, tagging spray, chase combo, beam.
- **Air (6):** four-cut air string, wheel, air lunge and follow, drag slam, enemy step.
- **Defence (5):** parry (pose built to meet the incoming blade), heavy strain, bullet split, backstep dodge and riposte, catch cut.
- **Finishers and counters (6):** finisher, blink, gather, four counter forms.
- **Hit reactions (5):** hurt, deflected, stumble, dead, low-health hunch.
- **Idle and grips (about 8):** sheathed / reversed / forward grips, sheathe and draw, idle ladder, four flourishes.
- Weapon: katana in the right hand, scabbard on the left hip, sheathed at idle; the first cut is a draw.
- Camera: third person, 0.55 m over the right shoulder, 4.2 m back (4.6 to 9 m in a fight), 58 degree field of view.
- The old build's own core, in its order: idle and grips; run and sprint; parry and strain; s1-s2; the rest of the string; dash and
  backstep; jump and air poses; air string; charged draw-cut; impale; rise cut; finisher; slide; hurt and death.

## Where it can be played

The new engine does not exist. The old build is frozen and the jam entry is not to be changed. So: a small test page of its own
in this folder (three.js and its model loader copied from the old tree's `vendor` and `node_modules`, version 0.170.0, no
download), Vee's model exported from Blender with one clip per move, the old play camera's numbers, keyboard and gamepad on the old
bindings, a flat floor and a dummy. It proves the animation in the hand; it is not the engine.

## What is not known yet

1. **Moving feet.** Every result so far stood still. A run made of solved poses is untested, and most of play is running.
2. **Clips under the hand.** Pose-to-pose clips have to start the instant a button is pressed and chain into each other.
3. **Moves that need a world or an enemy:** wall run, climb, grapple (walls); parry, strain, finisher, hit reactions (an enemy that
   attacks). On a flat floor with a dummy these can be shown but not truly played.
4. **The model.** The proofs use the jam's Vee model, allowed "for this test only".

## The order I recommend (each stage ends with the user playing it)

| Stage | What | Why here |
|---|---|---|
| 0 | The tool: a move is a small data file; one command makes the physics run, the clip and a sheet. The test page. | Sixty moves cannot each have a hand-written script |
| 1 | Sheathed idle, run, stop, s1 and s2, backstep, on a floor with a dummy | Holds unknowns 1 and 2: if the run fails, we learn it first |
| 2 | The rest of the old core: sprint, dash, jump and air poses, the full six-cut string, charged draw-cut, impale, rise cut, slide, hurt and death, the finisher made today | The set that makes it feel like Vee |
| 3 | Everything else, as the test page gains walls and an enemy that swings | Needs more than animation |

## Calls that are the user's

- May the jam's Vee model be used in the test page?
- Is stage 1 the right first thing to play, or should the whole set be made before any play?
