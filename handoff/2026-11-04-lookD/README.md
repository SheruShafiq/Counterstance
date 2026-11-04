# Look D, the lifted floor, pre-built (2026-11-04, CS-029, FB-1210)

The user, after playing the story, said: "confliction between our black characters and even darker envoirnment... and next to no
lighting". On the style frames (`dev/refs/look/2026-11-04-style-frames/`) they added: "Why's the floor black to begin with???".
HQ recommends D. This folder holds D built as one system in the game's own town shader, for every place, ready to land the moment the
user picks it. **It is not live.** `lookD.patch` applies cleanly to main at the time of writing (`patch -p1 --dry-run`, run outside the
shared checkout).

## What it does

Every walkable face becomes a cool wet slate, #46546a, about 28% value on screen, as in the style frame D_play. A walkable face is the
ground's paving, deck and roof tiles, and bridges: a box top at least 1.5 m both ways and a slab no thicker than 0.6 m. Bench and pew
tops, counters, kerbs, barriers and glowing faces are excluded. Walls, fronts, sky and the figures are untouched.

The floor has its own value and texture, so it isn't a flat grey plane:

- lighter in the lamps' pools (the practicals' own light, on top of the slate);
- darker within about 2.4 m of a wall or a drop (a tile's side with no neighbour at its height) and into the distance (down to 40% by
  75 m, then the fog);
- each real paving tile a little different in value, worn in broad patches about 14 m across;
- the puddles 32% darker and mirroring every practical (the town's own wet reflections, stronger on the lifted floor);
- a soft contact shadow under each body: the hero, the partner in co-op, the nearest enemies and townsfolk, up to 8.

The new setting **Town floor** (0 to 1.5, default 1) scales it, and 0 is the floor as it ships (rule 10).

## Rule 3

All of it is multiplied by the world's light (`townLit`), so a parry still blacks it out. `parry-D.png` shows the heavy parry's blackout
on the Long Streets with D on, four frames in: frame luminance 0.033, against 0.21 for the same street with D lit.

## Cost

Measured on an RTX 4090 at 1280×720, at the Long Streets' start, as the render alone timed to the GPU's finish (median of bursts): 0.65 ms
with Town floor at 0, and 0.68 ms with D. No new draws, textures or passes; it is one branch in the town fragment shader.

## Files

- `lookD.patch`: js/town.js (TownLook.floor, the floor bit 16 in the hide attribute, the shader term, the feet each frame), js/input.js
  (the setting's default), js/menu.js and index.html (the Settings row, a dev row beside Wet ground).
- `sheet.png`: every place from the play camera, the same frame now and with D: the Long Streets, Pod Row, the club, the roof, the strip,
  the port, the line, the chapel.
- `parry-D.png`: the blackout with D on.
- `lookD-sheet.js`: the scenario that made them. Apply the patch first, then run
  `node dev/tools/run.mjs handoff/2026-11-04-lookD/lookD-sheet.js --size 1280x720`.

## To land it once picked

Apply the patch and run `--only "places lived in"`, `nightLight`, `"exits read"`, `"the signs on sheets"` and the settings ledger. Move
the Settings row out of `data-dev` if the user wants it visible. Add a FEEDBACK row for the pick, then land with `--check`.

## Not checked

- co-op on two machines (the partner's shadow uses `Partner.here`);
- the arcade's arena, which is not a town place and has no lifted floor;
- the story's own lit scenes (Rafe's key, the sit), which only gain from a lighter floor behind them;
- the Mac's GPU.
