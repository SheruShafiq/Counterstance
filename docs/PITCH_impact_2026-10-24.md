# The impact system: every hit's world answer, one procedural system (PITCH, 2026-10-24/25; CS-239, FB-720, FB-125)

The user: "I asked for impact on ground you made one decal design and have been hammering it everywhere rather than a proper procedural
impact system. You build a system out once, and let the rest of the pieces fall in place" (FB-720); "its the same two or three broken rock
effects and a shitty looking crater used for everything... It all needs to be unique to each attack" (FB-125). This is the pitch: nothing
built. Every moment in the three films where a hit answers through the world was cut frame by frame (13 moments, 32 key frames:
`dev/refs/combat-gods/keys/*_every-frame.jpg`, made by `method/aftermath.py`); today's aftermath of each attack class was shot from the play
camera over ten seconds and at 0.7 m (`node dev/tools/run.mjs dev/scenarios/impact-pitch.js --arg part=today`); the three options were
mocked up in that scenario, nothing in `js/` (`--arg part=mock`): the same five shapes through today's code and through each option, from
both cameras. The pictures are in `dev/refs/combat-gods/ours/2026-10-24_impact_*`.

## What the films do after a hit (the 13 moments agree)

![the films' aftermath, the keys](../dev/refs/combat-gods/ours/2026-10-24_impact_films_aftermath.jpg)

1. **The world answers in air and light, never in scars.** No crater, crack, trench or wall mark in any of the three films. What a hit
   raises is the ground's own dust, low and brown, in the blow's shape: a **Puff** at the feet on every block and step (R 2:34+13, R 4:51+02:
   two frames in, four out, a thin ring at the contact); a **Dome** round a point-blank exchange (R 2:34+04, 8 frames); the **Palm Burst**'s
   flat white cloud thrown sideways with a brown skirt (R 4:46+06, 12 frames, then rags); the **Boom**'s dust ring, a torus seen from inside,
   hanging a second (II 4:33+06); the **Landing Cloud** a fall hides in, two dark frames inside it (II 4:21+00).
2. **The Slam is the big one, and it is a column.** One dark frame with a fire column (R 4:29+11; 2019 3:36+11 is the same drawing; from afar
   2019 1:54+17), a fireball on the sand with a flat base ring rolling out (+12), the column full in 6 frames and hanging over two seconds while
   the fight goes on beside it (through 4:30+23), the thrown body skidding out of its base on a low white wake. The fireball lights it warm for
   its first four frames; then it is flat.
3. **Light first, one frame; then the sound; nothing stops** (part 8: the sound 12 to 70 ms ahead of the picture, no hit-stop, standard 4). A
   clash on the ground gets a **Ground Ring**: an orange ring of light on the sand, 8 frames (2019 1:42+11).
4. **The only mark that stays is the kill's Pool** (2019 3:00): a dark burst with lumps, then a flat dark smear through the whole scene, the
   white puffs landing on it afterwards.

So the films settle the air (the dust's shape and life by the blow), the light (the fire frame, the ring, the dark frame) and the order. The
scar is the user's own ask (FB-125, FB-720, GDD 16.3), and our black world needs it: the films' dust reads because their sand is mid-tone; on
OLED black, dust reads only while something lights it (the mock below: option C's puff is a grey blur at 0.1 s and the bare floor at 3 s).

## Where we stand (today's aftermath, shot and counted)

![today's aftermath per attack class: the play camera at +2 frames, 0.5 s, 3 s, 10 s, then 0.7 m at 0.5 s and 3 s](../dev/refs/combat-gods/ours/2026-10-24_impact_today.png)

| the blow | what it leaves today | who authors it | counted at 0.5 s → 10 s |
|---|---|---|---|
| a cut, a thrust (Vee's s1, s3) | on the ground nothing at all; on a wall the same gash for both (`Destruct.marks.boxScar`, kind 1) | breakables.js `hitSector` | 1 mark |
| the fall cut's slam | a ring, five cracks for 1.4 s, 12 dust, 8 shards; then nothing (no crater: only the plummet's and the drag slam's styles crater) | player.js `groundSlam` | 91 quads, 8 shards → 0 |
| a dive at 40 m/s | a crater (a canvas bowl, 24 rim slabs, 8 thrown), the scorch decal, cracks glowing 40 s, 44 dust, 22 shards, the welding sparks | movement.js `diveImpact`, breakables.js `crater` | 454 quads, 22 shards, 62 chunks, 4 decals → 168 quads, 62 chunks, 4 decals |
| Clyde's shot | on a wall a pock: the ichor's splat shader (`Decals` kind 0 → `marks.wallShot`), two chips | clyde.js `fire` | 9 decals, one a pellet |
| Clyde's burst | a ring, a glow, 16 dust; nothing stays | heavy.js `burst` | 41 quads → 0 |
| the Sun Gun's beam | a round crater every 12 m along the line: the trench is a row of bowls | clyde.js `beam` | 3 craters, 3 scorches |
| the dragon's crash | `Destruct.damage` point, force 9: a crater of R 7, 14 cracks, smoke, embers | counters.js `kaguraCrash` | 1 crater |
| the Star | `Destruct.damage` line, force 10: `marks.trail` (kind 2) with chunks thrown along both edges | counters.js `starStrike` | marks and chunks along 14 m |

**The pattern, FB-720's words confirmed:** nothing knows a blow's shape except `Destruct.damage` (point, line, sweep, cone), which three
Counters call; every other move types its own list of 5 to 15 primitives (fx.js's ring, dust, chips, shard, slashLine and ember, called from
33 files), the same `groundCracks` random walk in five colours, one scorch decal for every slam, dive, meteor and level 3 at a different
size; the crater is one canvas disc; a cut and a thrust leave nothing on the ground and the same mark on a wall; a shot's mark is the
ichor's shader. Nothing scales with mass or speed except by hand (the dive's `v`), and nothing knows the surface (the roofs' stone,
Tombaugh's steel and glass, wood, clay, a body) except Tombaugh's own `present`.

## The one rule (every option shares it)

**One event, fired once where a blow already resolves** (`Combat.strike`, `Player.onHitEnemy`, `hitSector`, the slams, the Counters: today
each calls its own list; they would call this): `Impact.hit({ shape, from, to, dir, E, material, who })`.

- **The shape is the blow's own geometry:** a **point** (a thrust, a round, a heel), a **line** (a cut's path through the surface, a beam),
  an **arc** (a swing's sweep, the wheel), a **cone** (a blast, the shotgun), a **disc** (a slam, a landing, a crash). What a point, a line, an
  arc and a cone leave is one function of the shape: the mark is its signed distance field; the debris flies along its normals (a point
  radially, a line to its two sides, an arc outward along it, a cone forward, a disc up as a column); the dust is the same shape's puff, wake,
  fan, flat cloud and column.
- **E (mass × speed²) sizes everything by one law:** the width ∝ E^⅓, the depth ∝ E^½, the debris' mass ∝ E, the dust's life ∝ E^½, the
  sound's sub length and the camera's jolt ∝ E (standards 17 and 11), the dark frame only when the blow is a serious beat (`Beat`). A thrust
  and the Star are the same code with E a thousand apart; a rush-speed cut is a longer, deeper line than a standing one, by itself.
- **The material sets the palette, the grain, the sound and the yield:** stone (the roofs: slabs and grit), Tombaugh's steel (sparks, no
  bowl), glass (shards, no mark), paving, wood (splinters), clay, a body (the pool).
- **One table per hit orders the beat:** the light (the fire frame, the key light), the sound (12 to 70 ms ahead of the mark, as the films),
  the hit-stop (as it is, FB-1014), the jolt, the dust, the debris, the mark, the haptic, the music's duck; a serious beat adds the dark frame
  and the Ground Ring.
- **Co-op:** the event is the message (twelve numbers and a seed); both machines derive the same answer; the host stays the owner of whatever
  changes collision, as today ('dst', 'crt', 'shapeHit').
- **Every effect gets a setting** (rule 10): "Marks on the world" scales how long marks stay (as today), "Rubble that stays" the debris, the
  dust under Motion FX.

The options differ in one thing: **what carries the mark.**

## Option A: Scars (the shape stamped on the face, lit as relief)

![A: the films' frames it answers, over the mock from the play camera and at 0.7 m](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_A_scars.png)

- **The rule:** every mark is its shape's distance field drawn into one instanced decal buffer on whatever face the blow met (the ground, a
  wall, a panel: `World.raycast` gives the face, as `marks.surface` finds it today; `Decals` and `Destruct.marks` become this one system). The
  fragment shader carves it: a bowl darkened to black (no light reaches it), a torn lip, fissures off a point and a bowl; **the lip and the
  fissures' walls are lit as relief from the field's gradient by the fire light**, one thin bright amber line on the side that faces the fire.
  That is how it reads on black, and it is the look's own rule (tiny very bright amber highlights, the rest black). The fresh cut glows along
  its edge and cools in under two seconds (white-amber, orange, dark red, nothing); then the dark scar stays. A mark deeper than its surface is
  a hole: the existing cells (`Destruct.split`, `carve`) take over, and a roof's cells too (today a roof is skipped): roofs you fall through,
  parapets and railings, from the same event.
- **Size and life:** the width 0.1 to 0.6 m by E (a thrust's pit 20 cm across, the Star's trench three metres); a scar stays the fight (the
  arena resets with it) or the setting's life.
- **Cost:** one draw call for every mark on screen (instanced, a ring buffer of 240 as today's marks), about 60 bytes a mark, the shader runs
  only over the mark's own pixels (the rest discarded); no textures, one ShaderMaterial with plain uniforms (the WebGPU note holds). The
  phone's cheapest option after C. In the mock: one call and two triangles a mark.
- **What it can't do:** at 0.7 m the mark is flat (no parallax: a bowl is a painting); rubble and bodies lie on a crater instead of in it.

## Option B: Wounds (the surface itself carved)

![B: the same frames over the mock's real relief](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_B_wounds.png)

- **The rule:** every face that can be hit owns a damage field (an R8 texture at 2.5 cm a texel: a 20 m roof is 64 KB); the event splats the
  same carve into it (a tiny off-screen draw); the face's material reads the field: the fragment darkens the bowl and lights the lip from the
  field's gradient exactly as A, and under the big ones a pooled subdivided patch sinks in the vertex shader (real relief: the silhouette
  changes, rubble and bodies settle into it); the collision reads the same field (`groundAt` minus the depth), so a wound deeper than the roof
  opens it and a parapet crumbles by the same rule; **the debris' mass is the carved volume**: what left the roof is what flies ("leverage
  the physics").
- **Cost:** the fields (30 faces × 64 to 256 KB: 2 to 8 MB of VRAM, plus a CPU mirror for the collision), one more texture sample on every
  floor and wall pixel always (about 0.1 ms on the phone), the patches capped at three of 25k triangles for 120 fps; a splat per hit is free.
  In the mock: one call and up to 50k triangles a wound, uncapped.
- **Co-op:** deterministic from the event as A, but the field is state: a late joiner replays the events (today's reconnect snapshot leaves
  cosmetic scars out; a wound that changes collision cannot be left out).
- **What it costs beyond the frame:** the biggest build (a field per face, Tombaugh's panels each a face, the patches, the collision), the
  seams at box edges, and WebGPU's render targets (fine in TSL, but more to port).

## Option C: Air (the films' answer; nothing carved)

![C: the films' dust shapes over the mock](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_C_air.png)

- **The rule:** the world answers in air and light: the dust in the blow's shape and E (the Puff, the Wake along a cut, the Fan of a swing,
  the flat Cloud of a blast, the Column of a slam on its base ring, hanging two seconds), lit for its first frames by the hit's own fireball
  and embers, then a silhouette against the lit floor; one dark frame and the Ground Ring for the serious beats; the lasting state is the
  rubble, the bodies, the pools, and a dark dusting where a column stood (a decal, 20 s). The table orders the beat exactly as the films.
- **Cost:** the lowest: nothing new on the GPU (the column about 30 soft quads for 2.5 s, a puff 8); the phone's friend; co-op trivial.
- **What it can't do:** "damage as shapes on the ground and walls" (FB-125, FB-720, the card's Done-when): a cut still leaves nothing; and on
  our black the dust is a grey blur while lit and gone after (the mock's C row at 3 s is the bare floor).

## Recommendation

**A, with C's air and table inside it** (they are the same event: the dust and the light are not an option but the first half of every hit),
**built so B is a renderer swap later**: the mark's data (shape, E, face, seed) is exactly what B's field splat consumes, so if the user
wants the roofs to open under the big Counters for real, the patch goes in under A without touching a move. Why not B first: at the play
camera its look is A's look (a lit lip on black); its gains are at 0.7 m and under rubble, and it is the costliest build and the riskiest
for 120 fps. Why not C alone: it fails the ask; but its dust shapes are right for all three, so they ship inside A. The order if A: the event
and its table first (every move's list replaced by one call: the moves get shorter), the one decal system with the five shapes, the debris
and dust by shape, then the holes through the cells; each step behind `DEV_HOST`, with its settings, measured on the phone (CS-139).

**Decided 2026-10-25 (FB-1036), the user: "A with C's dust inside, but the scars as dark gouges with a thin hot amber edge that cools, lasting the fight."** Building (CS-239).

## What the user must decide

1. **The pick:** A, B or C (or A now, and B's patch under the Counters later).
2. **How long a scar stays:** the films keep only the pool, for the scene; today's marks live 30 s (a scorch) to 15 minutes (a wall scar).
   Proposed: a scar stays the fight and the arena resets with it, "Marks on the world" scaling it as today.
3. **The board's question, Vee's rush (GDD 1.3):** a cut at the rush's speed is the heaviest line she has (E grows with the square of her
   speed), and today any attack ends the rush and spends the invested Weight. Does a hit that lands keep the rush (the momentum carried through
   the body, as a jump or a grapple carries it) or end it as any attack does? The system can do either; the table needs the answer.

## Not checked

Nothing built or played; the mocks are scenario-local shaders at the Dojo with one light direction standing in for the fire rig; the phone
was not measured (the costs are counts and sizes, not frames); co-op not run; the booth's Counter case fires the crash's world call outside its
choreography (the real dragon lands from its own cine shot).

## Appendix: the frames and the shots

The films (`dev/refs/combat-gods/keys/`, every frame of each moment in `<film>_<time>_<beat>_every-frame.jpg`): remake-2026 2:34+03
dome-and-puffs, 4:29+10 slam-column (38 frames), 4:46+05 palm-cloud, 4:51+00 block-puffs; ii-2022 4:21+00 landing-cloud, 4:31+09
one-inch-ripple, 4:33+03 boom-dust-ring, 7:09+03 horizon-blast, 9:32+18 landing-dome-white; 2019 1:42+09 clash-ground-ring, 1:54+15
far-slam-column, 3:00+00 kill-pool, 3:36+10 slam-column-2019. Ours (`dev/refs/combat-gods/ours/`): `2026-10-24_impact_films_aftermath.jpg`
(the keys named), `_impact_today.png` (nine attack classes, six cells each), `_impact_mock_play.png` and `_impact_mock_close.png` (five shapes
× today, A, B, C, at 0.1 s and 3 s from the play camera; at 0.5 s and 3 s from 0.7 m), `_impact_pitch_{A_scars,B_wounds,C_air}.png`.
