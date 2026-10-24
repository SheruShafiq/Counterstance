# The impact system: every hit leaving its mark (PITCH, 2026-10-24; CS-239, FB-720, FB-125)

The user: "a proper procedural impact system"; "You build a system out once, and let the rest of the pieces fall in place"; "It all needs to be
unique to each attack". Nothing is built (nothing in `js/`). The films' aftermath was cut frame by frame (13 moments, 32 keys:
`dev/refs/combat-gods/keys/*_every-frame.jpg`), today's aftermath of nine attack classes was shot, and three options were mocked up in a
scenario (`dev/scenarios/impact-pitch.js`, `--arg part=today|mock`). Hand-over detail: the side-session note `impact-pitch.md`.

## What the films do after a hit

![the films' aftermath, 16 keys](../dev/refs/combat-gods/ours/2026-10-24_impact_films_aftermath.jpg)

**The world answers in air and light, almost never in scars.** Names for the vocabulary:
- **Puff** (R 2:34+13, R 4:51+02): a low dome of the ground's own dust at the feet, 2 frames in, 4 out, a thin ring at the contact. Every block, every step.
- **Slam Column** (R 4:29+11 to +17): one dark frame with a fire column, then a fireball on the sand with a flat **base ring** rolling out, full height in 6 frames, hanging 2 s+; the thrown body skids out of its base (the **Skid Wake**). Identical in 2019 (3:36) and from far away (1:54).
- **Palm Cloud** (R 4:46+06): a flat white cloud sideways, brown skirt, 12 frames. **Dust Ring** (II 4:33+06): a torus seen from inside, hanging. **Ground Ring** (2019 1:42+11): an orange ring of light on the sand, 8 frames. **Landing Cloud** (II 4:21): the fall hidden in the ground's dust, two dark frames.
- **The only mark that stays: the kill's Pool** (2019 3:00): a dark burst with lumps, then a flat dark smear the white puffs keep landing on. No crater, crack, trench or wall scar anywhere (the films are sand, no walls).
- **Order:** light first (one frame), sound 12 to 70 ms ahead, then dust. Shape and life of the dust follow the blow's weight.

So the films settle the **air layer** and the **light layer**. The **scar layer** (damage as shapes on ground and walls) is your own ask (FB-125, FB-720, GDD 16.3), not the films'. Also: the films' sand is mid-tone; on our black world dust only reads while something lights it.

## Where we stand

![today, nine attack classes: play camera +2 frames, 0.5 s, 3 s, 10 s; 0.7 m 0.5 s, 3 s](../dev/refs/combat-gods/ours/2026-10-24_impact_today.png)

- A **cut, thrust and shot leave nothing on the ground**; the sheet's rows are black (their wall marks, a gash and a pock, need a wall in frame, which the booth does not give; a mark only on a wall is itself the finding). The shot and the thrust share no shape logic with each other.
- The **slam, dive, beam, star** leave the strongest result: scorch decal, cracks, chips, a crater (a dive at 40 m/s: 454 quads, 22 shards, 62 chunks, 4 decals, 1 crater at 0.5 s). The slam by 3 s has left nothing on the sheet. The beam's trench is a row of round craters; the star's marks are flat discs.
- Only `Destruct.damage` knows a blow's shape (point, line, sweep, cone; three Counters call it). Everything else is hand-typed numbers in about 40 places (`FX.chips/shard/dust`). Not measured (the read reset before it was taken): draw calls.
- At 0.7 m a dive's flare floods the frame to white for over 3 s; today's marks at that range are few and flat.

## The one system, in every option

One event, `Impact.hit({shape: point|line|arc|cone|disc, from, to, dir, E, material, who})`, fired once where a blow already resolves (strike, hit, the slams, the Counters). `E` (mass × speed²) sizes everything by one law: width ∝ E^1/3, depth ∝ E^1/2, debris mass ∝ E, dust life ∝ E^1/2, jolt and sub ∝ E; the dark frame only for a serious beat (Beat.fire). Material (stone, steel, glass, wood, a body) is palette, grain, sound and yield. One table orders each hit: light, sound, hit-stop (as it is), jolt, dust, debris, mark. Co-op: the event is the message (a dozen numbers and a seed); both machines derive the same picture. A shape's fall-out: a **point** leaves a pock and a puff, a **line** a gash with sparks along it, an **arc** a crescent and a fan of dust, a **cone** a wedge widening away from you, a **disc** a bowl, a ring and a column.

## Option A: Scars (stamp the shape, light it as relief)

![A on the five shapes, beside the films](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_A_scars.png)

The shape is stamped into one instanced decal buffer on the face the blow met. The shader carves a black bowl and a torn lip and lights **the lip as relief by the fight's fire: one bright amber line on the lit side**. Hot along the cut, cooling to a dark scar over 2.5 s that stays for the fight. **Seen in the mockup:** at the play camera every shape has its own readable silhouette (line, crescent, wedge, ring), bright at 0.1 s, thin amber outline at 3 s; that is the OLED look. At 0.7 m the lip reads as real relief, but the mock lamp over-lights the first 0.5 s; the arc's cell missed the ground there.
Cost: one draw call, about 56 B a mark, no textures. Merges `Decals` and `Destruct.marks`. Flat up close; rubble does not settle into it.

## Option B: Wounds (the surface is really carved)

![B](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_B_wounds.png)

A damage field per face (2.5 cm texels); large wounds displace real geometry, collision and fall-through read it, debris mass equals the carved volume. **In the mockup** it is the best at 0.7 m (a real bowl with a lit rim, a held trench) and about the same as A from the play camera, where nobody sees depth. Cost: 2 to 8 MB of fields, an extra sample on every floor and wall pixel, patches capped near 75k tris for the phone; the field is state (a late joiner replays events). The biggest build and the biggest risk to 120 fps.

## Option C: Air (the films' answer, nothing carved)

![C](../dev/refs/combat-gods/ours/2026-10-24_impact_pitch_C_air.png)

Dust in the blow's shape and E (Puff, Wake, flat Cloud, Column with base ring, Ground Ring), lit by the hit's fireball then a silhouette against the lit floor; one dark frame for serious hits; what lasts is rubble, bodies, pools and a dark dusting for 20 s. **In the mockup** it reads well for 0.1 s (a puff, a flat fan, one column) and by 3 s the ground is empty again. Cheapest, trivial in co-op, truest to the films. It does not meet "damage as shapes on the ground and walls".

## Cost and rules, together

| | A | B | C |
|---|---|---|---|
| Draw calls | 1 (+ the dust it already pays) | 1 + patches | the dust it already pays |
| Memory | ~56 B a mark | 2 to 8 MB | none |
| Phone (rule 10) | safe, cap marks | at risk, needs a measured pass | safest |
| Setting each (rule 10) | Scars on/off, how long they stay | + Relief quality | Dust amount |
| Co-op (rule 11) | event + seed, no state | event + replayed field | event + seed |

**Rules 1 to 3:** one parry: the parry's mark is the same Impact event for pressed or Wall, sized by the blow's weight, no second path. Rule 2: no slow motion, freeze unchanged (cap 55 ms), none of this touches the clock. Rule 3: the dark and the ring on a parry stay as they are (Clyde's lights stay on, Vee's go out); the mark comes after the light, in the lit afterglow. The films' one dark frame is only for serious beats.

## Recommendation

**A, with C's air and the one table inside the same event, built so that B is a renderer swap later** (a mark's data is B's splat). A is the cheapest thing that makes a cut and a thrust leave their shape and reads on black by its lit lip; C alone meets the films but not your ask; B's depth only pays at 0.7 m and costs the phone.

## What you decide

1. The pick (A with C, B, or C alone).
2. **How long a scar stays:** the films keep only the pool; today 30 s to 15 min; proposed: the fight, fading in the last seconds.
3. The board's open question: does a hit that lands keep Vee's rush (GDD 1.3 ends the rush on any attack; a rush-speed cut is her heaviest line)?

## Not checked

The booth's cut, thrust and shot rows show no wall marks (the wall is out of frame), the Counter case threw (`Game.kaguraCrash` needs `r.targets`), the draw-call figures read 0, the mocks are scenario code, not the game's shaders. The sheets: `dev/shots/impact_today.png`, `impact_mock_play.png`, `impact_mock_close.png` (copies in `ours/`).
