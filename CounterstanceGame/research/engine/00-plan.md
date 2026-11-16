# The engine: one plan from the four research notes (draft for the user to cut; 2026-11-16)

Not decided. Nothing is built. The detail and every source are in `01-renderer.md`, `02-game-layer.md`, `03-runtime-parts.md`
and `04-agent-facing.md` beside this file. Estimates are guesses; the jam's ran two to three times over.

## What the user asked for (their words, 2026-11-16)

- An engine for this one game, built for agents; "no engine feature exists until a scene needs it" (agreed).
- DLSS "must have for sure, RTX HDR, and so much more, I want every single possible thing to be there."
- The look bar is Sifu, "not GTA 6 levels of fidelity"; strength is "the gameplay loop, fx and sfx work".
- "I still want ray tracing, ray traced reflections especialy ... Raytraced lighting too."

## The stack

| Part | Pick | Why | We write ourselves |
|---|---|---|---|
| Renderer | NVIDIA Donut + NVRHI + Streamline, D3D12; start from RTXPT's Intro Sample | Raster base with ray-traced reflections, bounce light and many-light neon added in steps; DLSS SR/DLAA/RR, frame generation and Reflex already wired; skinned glTF works; licences allow Steam | HDR10 output, the stylised look, a baked-light floor for weaker cards |
| Game layer | TypeScript, bundled by esbuild, run by QuickJS-NG; state in engine-owned data | Reloads by swapping one file; no JIT, so nothing runs differently between runs; small, MIT | Engine-supplied maths and random numbers; the old fight code is a port, not a copy |
| Physics | Jolt | Deterministic on one machine, MIT | Coats as spring bones; pre-fractured destruction |
| Animation | ozz-animation plus our own graph as text; retarget offline in Blender | MIT, proven | Motion warping to the opponent, paired moves, hit reactions, IK for grips |
| Assets | Blender to glTF to our own cooker; the game loads cooked files only | One load path, so dev and shipped builds cannot differ | The cooker |
| Sound | miniaudio plus our own buses, ducking and meters | Can render the mix offline for measurement | The mix system |
| Window, input | SDL3 | Gamepad, haptics, raw mouse | |
| Text | Our own subtitle text renderer; RmlUi for menus | Text carries the story | |
| Effects | Our own data-driven system | No reusable open one fits | All of it |

## The agent-facing rules (what makes it "AI-optimised")

1. One program: dev is the shipping build with a flag. Every claim is tied to the build hash it was checked on.
2. Fixed tick, seeded randomness, inputs recorded every session. Two replay modes: exact (against the archived code) and re-test
   (the user's presses stored relative to the enemy's move, run against changed code).
3. The engine answers in text and numbers; any claim about a pose or a look needs a sheet of frames.
4. A hard stop on compiles, Blender and encodes while the user's play copy runs.
5. A self-describing command line (`help`, `status`), one generated interface file, errors that name the fix.

## The honest gaps

- **Animation is the Sifu bar, and no engine closes it.** Sloclap hand-keyed about 200 moves. Our video-to-motion gives bodies
  without fingers or impacts, and needs a hand polish pass nobody here has yet done well.
- **Time.** The parts add up to many months of engine work before the game is content-complete, at agent speed and with overruns.
- **Unmeasured:** frame rate of the hybrid on the 4090; QuickJS speed (bar: a tick in 2 ms at 300 entities); whether Ray
  Reconstruction accepts a stylised look; streaming the town with no stutter (4 to 8 weeks, the least certain job).
- Multi-frame generation above 2x cannot be tested on a 4090.

## The smallest proof of concept: "one corner of the club"

The user, 2026-11-16: "MY personal big wow moment in terms of lighting and visual and everything really is the club scene from
Sifu. Compared to our club scene in Counterstance, ours looks sad, I think maybe that could be our first test?" And on Ray
Reconstruction: "if ray reconstruction doesn't work, it doesn't work ... we can have realistic lighting in a stylised game."
So: stylised shapes and materials, lit realistically. Sifu's club is the standard, not a template: this is Counterstance's own club
(old references: the old tree's `dev/refs/club`). Where the table says street, read one corner of the club: a dance floor that
reflects, coloured lights moving on a beat, haze, Vee standing in it. Light beams in haze are not confirmed in NVIDIA's code and
may be ours to write. The fight and the crowd come after this proof, one at a time.

One question each, in the order that kills the idea soonest. No fight, no sound, no HDR, no menus.

| Step | Proves | Pass |
|---|---|---|
| 1. Build RTXPT's Intro Sample untouched and measure it | The renderer base, on this PC | Ray-traced reflections and many-light neon with DLSS at a playable rate at 1440p; frame generation and Reflex switch on |
| 2. Our content in it: a grey street block, neon signs, a wet floor, Vee's model with one clip | Our Blender-to-engine path; skinned characters | She stands in the street, lit by the signs, reflected in the floor |
| 3. QuickJS-NG with a TypeScript script that moves her | The game layer and its reload | A change shows in about a second; 300 dummy entities tick in 2 ms |
| 4. Fixed tick, input recording, headless replay | Exact replay | A recorded walk replays with the same state hash every tick |
| 5. A 12-frame sheet from the replay, with known-bad poses mixed in | Whether the agent can see motion this way | The bad poses are caught from the sheet alone |
| 6. The user walks her down the street | The look and the feel of control | Their call |

Guess: one to two weeks; expect it to run over. Steps 1 and 2 compile and render, so they load the PC and run only when the
user is not playing.
