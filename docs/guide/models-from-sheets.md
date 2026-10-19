# Models from the user's sheets: the method behind the approved heads

Written 2026-10-19 from the thirteen rounds that built the heads (git log 7a12eb7..f51614c, CS-208), Codex's two landings (bdffce4,
f51614c; their evidence in `dev/refs/heads/2026-10-19-codex/README.md` and `dev/refs/heads/2026-10-19-rebuild/README.md`) and HQ's gate.
The user on f51614c: "Oh my god it's perfect ... I LOVE IT! FINALLY!", then: "we gotta learn how he pulled it off! And if with whatever
technique he did we can improve our other models too, design enemy models eventually!" This is that recipe. The code's names are as of
f51614c in `js/dress.js`; the cleanup of 2026-10-19 (The sheet the only head) keeps them. Codex's own implementation record, with
every approved number and the coordinate conversions, is `dev/refs/heads/2026-10-19-rebuild/METHOD.md` (bfb1163): read it before
touching the heads' numbers; the approved result is frozen, a new model gets its own table.

**The one insight.** Every round that failed added parts: rows shaped one at a time, a hull of outlines, a dozen primitives joined and
cut, a brow bolted on, eyes as panels hovering over the skin, a hair cap fitted to a different head. The head that won is **one
continuous envelope** (twelve measured sections, a smooth curve through them, a rounded square per section), with the features as
**shallow dents and swells in that one surface** (a bridge 4.5% of the head's half-length high, eye recesses 2.5% deep), the **eyes
cut from the skin's own triangles** and the **hair rooted inside that same skin**, and the whole thing judged **complete, at the user's
distance, from twelve angles**, never a part at a time. Outline matching is not shape; a part at a time never adds up to a face.

## 1. The reference sheets: what to ask the user for and how to read them

The user generates these with an image model (2026-10-18: "I asked an image gen model to create a reference sheet for both Vee and
Clyde's face shape that I want"). Ask for the same set for every new model; the set that worked is in `dev/refs/heads/` and
`dev/refs/bodies/` with the date and `user` in the name.

| Sheet | What it is | What it governs |
|---|---|---|
| **The face sheet** (`2026-10-18_user_<hero>_face_sheet.jpg`) | The head alone, rendered, rim-lit on black: front, 3/4, profile (Clyde's also the back). No cowl, no body | **The shape**, profile included: the sections' half-width (front), front and back reach (profile), the chin, how the forehead leans, the eye's place and tilt. The rim is what the silhouette tools find (`dev/tools/head-hull.py`, "rim") |
| **The head turnaround** (the top strip of `..._head_and_upper_body_detail.webp`) | Drawn, eight views: front, both sides, back, 3/4 front, 3/4 back, top, bottom; eye detail (front, side, 3/4) | **The features and the plan view**: the top view (round behind, narrowing to the face), the bottom view (the jaw's V), the eye's almond (wider at the outer edge, tilted up). Its front, side and back draw a cowl from the skull to the shoulders that the face sheet does not have: not used for the outline |
| **The model sheet** (`..._model_sheet.webp`, `..._body_front-side-back.jpg`) | The whole body, front, side, back, in a rest pose; the head-count is readable off it | **Proportion**: Vee is 8 heads tall on hers, which set the head's `size` 1.09 (FB-980). For the bodies, the sections per height of every limb and the torso |
| **The detail sheets** (`..._head_and_upper_body_detail.webp`, `..._lower_body_detail.webp`) | Panels: neck to trapezius, shoulder cap, upper arm, forearm, chest and ribcage (front, 3/4, side), waist; the legs and feet below | **The surface inside the outline**: where a mass is, how the neck meets the yoke, the chest's planes. The bodies' pass reads these the way the heads read the eye detail |

How to read them, learned the hard way:

- **Read the sheet as one connected form, then check it by measure.** The approved numbers were hand-tuned against the sheets and
  the rendered character together (Codex: "not automatic image-to-3D reconstruction"; "shape, scale and identity were judged together"),
  and the measuring tools are the check, not the source: each view's head is found inside its rim and boxed crown to chin in head
  units (y +1 the crown, −1 the chin; `head-hull.py`'s `V` table has the boxes per view in the sheet's pixels; `head-overlay.py`'s
  `SHEETS` the same for the face sheet; `head8-compare.py`'s `HEAD` for the turnaround's eight panels), and the model is laid back over
  the sheet at the same crown-to-chin height before anyone calls it a match. Rows read off a grid alone made a wall (round 1); a
  shape tuned by eye alone, never overlaid, drifts; it takes both.
- **The views disagree with each other** (they are generated): the profile's chin is further forward on the detail sheet than on the
  face sheet, Vee's 3/4 panel is turned past 45°. The face sheet wins for shape, the turnaround for features, the model sheet for
  proportion; say which one a number came from. "Not an exact reconstruction" (Codex) is the honest claim.
- **The one view that matters most is the one the user judges from:** the front 3/4 from a little above, close. Front and profile
  outlines can both sit on the sheet while the 3/4 is a muzzle (rounds 1 to 7).
- **What the sheet leaves out, decide and write down:** the jaw's underside (no silhouette carries it; the neck fills it), the ears
  (the sheets have none, so the heads have none), what the neck does under the chin (the sheets' necks stand under the face's half,
  the skull reaching far behind, so the whole head sits back over the neck).
- **For the next model, ask for more than these sheets had** (Codex's `METHOD.md` §7, the fuller specification): a hair-free front and
  true profile at one scale with crown, chin and eye-line guides, orthographic or with the projection stated; rear, top and underside;
  both 3/4s and a clay or neutral-light render (rim-lit beauty art hides the planes); the neck and shoulders on a full-body view with the
  head-count; eye close-ups from front, 3/4 and profile with centres and corners marked, and the expressions; hair-on turnarounds plus a
  scalp and hairline drawing showing where the locks join the skull; a materials panel and one image at the game's size; and KEEP /
  EXCLUDE notes with the authoritative panel named where views conflict (these sheets' horns were the lesson).

## 2. The geometry, step by step, as it was finally done

Head units throughout: the crown at y +1, the chin at −1, x across (the hero's left positive in the data), z toward the face. The
figure scales the result onto today's head box (`headS`, the crown and chin kept where the neck meets them), so hair anchors and
collision keep a head of the right size. The numbers below are the code's at f51614c, checked against Codex's record (`METHOD.md`,
its §2 to §4, which has the full tables and the conversion from head units to the mesh's: `L1 = L0 · size`, `cy1 = cy + (size − 1) · L0`,
scaled about the chin). Where the record and the code disagree, the code wins and this guide says so: checked 2026-10-19, they agree
everywhere the code can be read (the sections, the Gaussians, the ray origins, the eye offsets, the feather and root rules, the
lock anchors, the cap's rim and sheen). The one disagreement is inside the code: the comment on the eyes' distance cheat says 9 m,
the formula reaches 1.7× at 5.1 m (§2.4). Codex's intermediate values (Clyde's prototype half-widths, the locks' first refit) are
not in git and cannot be checked; they are the record's word.

### 2.1 The envelope: measured sections, a smooth curve through them, a rounded square per section

`HEAD_SHEET.<hero>.sections`: twelve rows of `[height, half-width, front, back]`, from the chin (`[-1, 0.02, 0.36, 0.34]`) to the crown
(`[1, 0.02, -0.10, -0.12]`), read off the face sheet's front (half-width) and profile (front and back). Clyde's widest row is
`[0.3, 0.69, 0.59, -0.92]`, Vee's `[0.38, 0.68, 0.57, -0.89]`; the chin rows differ in width (Clyde `[-0.96, 0.25, ...]` broad,
Vee `[-0.96, 0.15, ...]` fine), and that is the whole difference between a square jaw and a pointed one: no jaw box, no chin capsule.

`headSection(S, y, k)` interpolates column k between rows with a **monotone cubic** (Fritz-Carlson slopes: `slope(u, v) = 2uv/(u+v)`,
zero where the neighbours disagree in sign), so a row never overshoots into a bump or a hanging chin. That is the difference from
round 2's sections (9bcb4a2), which were the same idea with a hand-built brow, a square and a nape bolted on, and read as a muzzle.

`headField(H, x, y, z)` is the signed distance of a point from that envelope: at height y, the section is a **superellipse** centred at
`mid = (front + back) / 2` with half-axes `w` (the half-width) and `deep = (front − back) / 2`, and `power = 2 + 0.35 · (1 − sstep(0.2, 0.8, y))`:
round (2) at the crown, squarer (2.35) from the eyes down, which is what gives cheek planes and a jaw's corners without any cut. The
field is `(|x|/w)^p + (|z − mid|/deep)^p` to the 1/p, minus 1, times `min(w, deep)`, capped by `|y| − 1` at the poles.

### 2.2 The features: shallow, soft, and in the same surface

Two Gaussians added to the section's **front** before the superellipse is built, so they are part of the envelope, not pieces on it:

- the bridge, a swell: `+0.045 · exp(−(x/0.14)² − ((y + 0.17)/0.25)²)`;
- the eye recesses, a dent: `−0.025 · exp(−((|x| − 0.31)/0.18)² − ((y − 0.03)/0.15)²)`.

That is all: no brow shelf, no socket cut, no nose, no cheekbone pair. Depths of 2 to 4.5% of the half-length with blends of 0.14 to
0.25 head units. HQ's parallel "Rebuilt" head (e857ac9, since removed) found the same numbers from the other side: features as smooth
field ops at protrusions of 0.02 to 0.04 with blends of 0.2 to 0.32 read as a face; a first round with depths of 0.05 and blends of
0.1 to 0.2 "gave bars, pits and a blade". Anything you can see as a separate shape at 0.7 m is too much.

### 2.3 The mesh: a sphere's grid marched onto the field, once, and cached

`sheetHead(R, H, box, hS)`: a `SphereGeometry(R, 96, 72)` (7,081 vertices; at 48 × 36 the brow, nose and chin showed as steps at 2 m,
8299a1a), each vertex carried along its direction to the field's surface by `headPoint` (a 0.02 step out, then 14 bisections). The ray
starts from a point that **slides with the direction** (`sstep(−0.35, 0.25, dy)` between them): `c0` low and forward for downward rays
(Vee `[0, −0.45, 0.2]`, Clyde `[0, −0.4, 0.2]`; so the rows fall densest at the chin; from the middle, the 5° rows stepped over Vee's fine
chin), `c1 [0, 0.1, 0.1]` for upward ones (from below, rays grazed a
brow's underside and the vertices alternated between its edge and the sockets' floor: a comb of fins). Built once per hero and size
(150 to 230 ms here), cached in `H.geoCache`; the figure's per-frame cost is unchanged, the head is a fixed mesh of 13.6k triangles.

With it, `g.userData.rad`: the surface's distance from the geometry's middle in every grid direction (97 × 73). `skullAt(g)` reads that
for the hair, because the grid's (θ, φ) is no longer the direction from the middle once the vertices are marched from sliding points;
read as if it were, the cap and clumps floated with gaps you could see into (309548d).

### 2.4 The eyes: patches of the skin, the almond drawn in the shader

`headEyePatch(head, cx, cy, hw, span, anchor)` (bdffce4): the triangles of the head within `pad = hw · span · 1.8` of the eye's centre on
the face's side (z > 0, normal z > 0.05), copied **0.2 mm off the skin along its normal** (0.0002 in head-local units), with a uv that
maps the almond's frame onto them. The eye's centre on the head: `ey = (0.05 + eye[4]) · R`, `ex = ±(0.39 + eye[5]) · R`, `hw = 0.27 · R`,
`M = 1.7` (the frame's span). Before, each eye was a flat lens offset 8.5 to 9.5 mm along the normal: in profile it stood off the cheek
as a floating disc, and inside a socket the socket's walls clipped it into a circle. Now the whole almond follows the cheek round the
turn. The check `sheet eye surface (CS-208)` in `dev/checks.js` samples both eye meshes against the skin (within 0.21 mm) and fails on
"still a flat eye".

The shape is the existing eye shader (CS-190: a lens pointed at both ends, open × (1 − x²), tilt, squint, a glow inside, a white-hot
core that travels with the look). Two rules from f51614c:

- **The almond is rotated as a whole, never bent:** with `uSheet` on, the shader turns (x, y) by `uTilt · 0.28` and drops the per-lid
  tilt terms (`uTilt · (1 − uSheet) · ...`). Bending the upper and lower lids by the tilt made a hooked shape.
- **The distance cheat grows the light, not the geometry:** past 3 m the eyes grow, to 1.7× by 5.1 m (`clamp(cd / 3, 1, 1.7)`; the
  code's own comment says 9 m and is wrong, the formula wins), so a face reads from the play camera; on the sheet head that is
  `uSize` in the vertex shader (the uv's frame shrinks), the mesh's scale stays 1. The check fails
  if the distance "moves surface instead of light".

The per-head table, `HEAD_SHEET.<hero>.eye = [opening, tilt bias, width, reserved, up, outward]`: Vee `[0.94, 1.05, 1.05, 0, 0.02, 0.10]`,
Clyde `[0.86, 1.2, 1.05, 0, 0.06, 0.14]` (his higher and further apart, more tilted, narrower; a positive fifth value moves the eyes
up, whatever an older comment says: the centres are `ey = (0.05 + up) · R`, so Vee's eyes sit at (±0.49 R, 0.07 R), Clyde's at
(±0.53 R, 0.11 R), in the mesh's units before `headS`, not the field's head units). The calm opening is 0.5 before the multiplier
(`HeroFigure.EYES.calm`), so 0.47 for Vee and 0.43 for Clyde; the calm rotation in the shader 0.294 rad for Vee and 0.336 for Clyde
(`tilt bias · 0.28`), angles in eye space, not on screen. The hard edge with the glow inside the
shape (e0253b8: the almond's body just under the frame's bloom threshold of 0.86, no halo outside it) is kept.

### 2.5 The hair: rooted inside the skin, fitted to this skull, judged with the face

The approved cuts are reused (`HAIR.clydeF`, `VEE_HAIR.blade` with `HAIR[...]`'s clumps), refitted, not redrawn:

- **The cap** (`hairGeometry(R, line, vol, skullAt(head))`) lies on this skull and its edge is **laid onto the skin over its last 45%**:
  `lerp(1.009 + vol, 1.004, sstep(0.55, 1, θ/θmax))`. Standing 1 to 2% off, its underside read as a hat's brim round the head at 0.7 m;
  tucked under, the skin broke through it in teeth. Its material (f51614c) carries `vHairRoot = uv.y` and, over the last 22% toward
  the hairline (`smoothstep(0.78, 1.0)`), mixes the albedo to the scalp's colour and adds `0.6 · HEAD_SHEEN` of sheen, so the hairline
  is a gradient into skin, not a line. The hair's sheen is 0.4 of the skin's `HEAD_SHEEN` (0.08); at 0.8 it read as plastic, unlit it
  was a dark band.
- **The clumps** (`clumpHair(R, clumps, skullAt(head))`), per clump on the sheet head: `feather: 0.4` (the clump's thickness rises from
  8% to full over the first 40% of its length), `rootFade: 0.24` (its width too, from nothing), `seg ≥ 28` and `sides: 10` (the old 12
  segments showed as steps up close), `flat × 0.8`, the path's first point at `r 0.997`, **inside the scalp**, and the lift over the
  crown reduced to 40% ahead of γ 2.1 to 2.9 rad (`1 + (r − 1) · lerp(0.4, 1, sstep(2.1, 2.9, γ))`): a lower crown with the same trailing
  points behind. Lifting off the skin at once, the front read as a helmet's shelf at the hairline in profile.
- **Vee's thin side locks** (the `wrap` strands of `VEE_HAIR.blade`) are re-anchored from `[-0.42, 0.12, ±0.86]` to `[-0.04, 0.23, ±0.88]`
  (the anchor's frame is `[back, up, side]` in head radii, not the sections' `[x, y, z]`): the temple, behind the outer corner of the
  eyes. Anchored for today's narrower head they hung off the face and crossed the eyes; Codex's first refit (`[-0.04, 0.18, ±0.97]`)
  cleared the eye but left the join standing outside the temple. The strands' own numbers (`r0 0.015`, `bulge 0.004`, `flat 0.35`,
  eight rope points) are unchanged; her cap clumps get `rootFade: 0.15` only.
- **The sheen on the heads** (`ShadowShader uSheen`, `HEAD_SHEEN` 0.08, localhost): a broad soft highlight that shows the planes; without
  it, a dark face in rim light is a formless rim (309548d). Measured: the frame's near-white share unchanged.

### 2.6 Why each earlier method failed (the thirteen rounds, 2026-10-18 to 19)

| Round | Method | Why it failed, in the words of the time |
|---|---|---|
| 7a12eb7 | Rows `[height, half-width, reach forward, reach back]` read by hand, each ring shaped by a power about the neck's line | "I matched outlines, not the head": Clyde's front a wall (a box from the front, a slab in profile), Vee's a ridge from brow to chin, both teardrops from above |
| dff727e | The rings pointed down the face as the top view draws them | Front and profile unchanged, the 3/4 closer; still rows, not a surface |
| 9bcb4a2 | Sections as ovals per height, a brow, a square (`sq`), a nape added on | The right idea done with parts: in clay his profile "still reads as a muzzle under the brow"; bottom views ovals where the sheets' are onions |
| 6736c90 | The visual hull of the sheets' silhouettes (`head-hull.py`, a 150³ grid) | "the hull gives the outlines, not the planes inside them": soft, lumpy blobs, a seam down the face where the mirrored 3/4 met itself, the chin blunted by the smoothing. Kept as the check |
| 79c465f, 4cd0dfd | A signed distance field of a dozen primitives (skull, face, dome, cheeks, chin capsule, brow, nose, jaw box) joined and cut | Joined masses stand the lower face forward: "a fox's snout, a jutting chin"; the planes soft, "pushed harder it became a visor's hard slab"; the sockets clipped the eyes into discs; the chin "two lobes from above" |
| f963503 | Horns instead of hair, from the sheets | The user: "Nix the horns entirely, hair are far superior" (FB-982). Never bring them back |
| 8299a1a, af84180 | A grid four times finer (kept); the face plane rule ("no point below the brow forward of the brow's front") | Fixed the beak at 2 m; at 0.7 m the user: "oh god almighty why does she look like that, are u not reviewing her before go?" (a hard visor crease, blob eyes, a formless rim, the hair cap floating). 2 m is not close enough |
| 79bded9, 309548d, e0253b8, bf9520c | HQ's 0.7 m gate; the brow softened, the eyes out of the sockets, the sheen, `rad` for the hair (kept), the cap's edge onto the skin (kept), hard-edged eyes (kept), the horns gone, Vee to 8 heads (kept), Clyde broad | Each fix held, but one at a time on a head of joined parts: "Vee's eyes from the 3/4 are round blobs", "Clyde still looks hideous" (FB-981), "the eyes not sitting right or some parts being too pointy or too slim" (FB-984), "godawful ... you don't account for the hair and eyes at all" (FB-985) |
| bdffce4 (Codex) | The eyes as patches of the skin (kept); brows blended; Clyde's masses merged | Better, but reported its flaws as caveats ("Clyde's hairline and rear jaw/neck contour still differ"): "That was the wrong stopping point" |
| f51614c (Codex) | The continuous envelope, the almond rotated, the hair rooted and refitted, judged complete from twelve angles | "I LOVE IT! FINALLY!" |

## 3. The judging loop: how a round is looked at, and what ship-worthy means

Every round, before anything reaches the user, and in this order (the cheap, honest views first; the beauty frame last):

1. **The sheet beside the model, measured:** `node dev/tools/run.mjs dev/scenarios/head8.js --arg hero=vee > h8.json`, then
   `~/.venvs/motion/bin/python -I dev/tools/head8-compare.py vee h8.json out.png`: the turnaround's eight panels with the model's outline
   over each in red at the same height, a row in clay, a row as a silhouette. Clay (a matcap, no effects) is where a lump, a seam or a
   muzzle shows; the game's own dark look hides them ("makes the animations look WAY better than they are").
2. **HQ's gate, the user's distance:** `node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee`: 0.7 m, hair on, eyes on, front,
   front 3/4, profile, back 3/4. The user judges from here (2026-10-18: "Just take a couple closeup screenshots. Iam positive, you'd spot
   what am seeing too"). HQ runs it on every landing.
3. **The complete head from twelve angles:** `node dev/tools/run.mjs dev/scenarios/head-orbit.js --arg hero=clyde [--arg bare=1]`: front,
   both 3/4s, both sides, both back 3/4s, back, high and low front, high and low 3/4, at 0.7 m, the gaze and expression fixed so the
   angle is the only variable. Hair and eyes on: the head is never judged bald unless `bare=1` is the question.
4. **At the game's distance:** `node dev/tools/run.mjs dev/scenarios/head-2m.js --arg hero=vee`: 2 m, hair on and off, five views and
   the play camera. A head that is right at 0.7 m must still read at the play camera (the eyes as small bright points, not slits).
5. **Alive:** `node dev/tools/run.mjs dev/scenarios/head-expressions.js` (calm, focus, rage, shock, 2 m, then a real ronin hit with the
   AI and damage on: 12 hp); `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=vee` (idle, run, jump from the side, the front, the
   play camera: the hair in motion on the new skull).
6. **The cost and the checks:** the head's triangles and first-build time (13.6k and about 150 ms, then cached; the eyes 7.2k); the
   draw at the phone's size unchanged within noise (852 × 393); `node dev/check.mjs` (the eye-surface check, the eye system, the poses).
7. **The verdict, written:** in the commit body, Checked / Still off / Not checked, with the sheets under `dev/refs/heads/<date>-<who>/`
   and a README that says what was read in the sheets, what changed, what is still off. A session that reports the flaws as caveats and
   stops is at "the wrong stopping point" (the user, of bdffce4): "honestly decide is this a character good looking enough for us to
   ship ... if the answer is no continue iterating."

**Ship-worthy, from the rounds:** no shape readable as a separate part at 0.7 m (a shelf, a visor, a muzzle, a lobe, a seam); the eyes
on the skin, hard-edged, the glow inside, following the cheek in profile; no line where the hair meets the skin from any of the twelve
angles, no gap under the cap, no lock across an eye; the outline on the sheet's in every view at the same height; the head-count of the
model sheet; the play camera's read unchanged; and your own answer to "would you ship this" is yes without a caveat you are hiding in
"Still off".

## 4. Where it applies next, and what it takes

**The bodies against `dev/refs/bodies/*`** (the model sheets front, side, back; the detail sheets' panels). Today's bodies are lofts
through the solved joints every frame (`Loft`, `Chain`; the torso's rows through `torsoXZ` and `suitShape`, the yoke's rows
`[dz, half-width, front, back, ...]` in `DRESS.clyde`, the feet `SOCK_FOOT`'s rows `[z, half-width, top, arch, lean]`). They are already
the sections method in metres; what the heads add is the discipline: **every row measured off the sheet** (a tool like `head-hull.py`
for the model sheet's three views, boxed per limb, the half-width from the front and the front and back reach from the side, in a unit
per segment), **a monotone curve through the rows and a superellipse per row** with the squareness as a column (a round upper arm,
a squarer forearm and shin, the chest's front flatter than its back), **the features as Gaussians in the row's front or side**
(the trapezius, the shoulder cap, the chest's planes, the knee, the calf) rather than a part per feature, and the eight-view clay
sheet beside the detail panel before any beauty frame (`onion.js` before and after, `model-sheet.js`, the model viewer). Reusable as is:
`headSection` for any row table, the superellipse field, the clay and silhouette sheet, the overlay tools with new boxes. Needs
building: the row tables per hero per segment, read off the sheets; the 2026-10-06 approved body (Clyde's suit body, Vee's form) is
the baseline, improved beside itself as options, never dulled.

**Hands and feet.** The fist is a superellipsoid (`fistGeometry`, power 3.2), the open hand lofts in metres (`openHandGeometry`), the
foot a lofted sole (`sockFootGeometry`, `SOCK_FOOT`). The model sheets draw open hands with fingers and sleek sock feet: a hand panel set
from the user (front, side, back, top of a relaxed hand and a fist, as the detail sheets do for the forearm) is what is missing; with it
the rows of each finger and the palm get measured the same way. Judged at the hands' own distance (0.5 m) in clay from six sides before
the game's look.

**An enemy from a new sheet.** What the user must supply, the same set as the heroes': a face sheet (the head alone, rim-lit, front,
3/4, profile, back), a head turnaround with an eye detail, a model sheet front, side and back, and the detail panels (neck to trapezius,
shoulder, arm, chest, waist, legs). Reusable as is: `HEAD_SHEET`'s shape (a `sections` table, an `eye` row, `girth`, `size`, `c0`/`c1`),
`headSection`, `headField`, `headPoint`, `sheetHead` (its cache is per table, so a new table is a new head), `headEyePatch` and the eye
shader (its colour per hero through `SUIT_WHITE`), `skullAt`, `hairGeometry`, `clumpHair` with `feather`/`rootFade`, the cap's root
shader, and every scenario above once it takes an enemy instead of a hero. What is not there yet: an enemy's figure is `Figure`
(enemies.js, `this.fig = new Figure(build, ...)`), not `HeroFigure`; it has no head table, no eye system, no hair, no skin sheen hook.
The honest cost is a head slot on `Figure` that takes a `HEAD_SHEET`-shaped table and the eye row, and a scenario that stands an enemy
at 0.7 m; the method itself transfers whole. The feature Gaussians are the one place the numbers are a hero's (the bridge and recesses
are written into `headField`): an enemy with a different face (a visor, no eyes, a beak on purpose) needs its own two or three
Gaussians in the table, not in the function. The envelope's limits, from the record: it mirrors x, has one connected section per
height, and takes the first exit of a ray from an inside point, so deep folds, holes, overhangs, disconnected pieces or an asymmetric
face need separate parts or another representation; a whole enemy is not one stretched head envelope. Keep the discipline: twelve
angles at 0.7 m with everything on, clay beside the sheet, a verdict without caveats. Budget: one head is 13.6k triangles and 150 ms once; ten enemy types on a phone is a cheaper grid per type
(48 × 36 reads fine past 2 m, where enemies live) and the same cache.

## 5. Pitfalls, from the rounds

- **Outline matching is not shape.** Front and profile can both sit on the sheet while the head is a wall, a slab or a teardrop
  (7a12eb7). Judge the 3/4 from above, in clay, before the outline.
- **2 m is not close enough.** Everything looked fine at the play camera and "godawful" at 0.7 m. The gate is the user's distance.
- **A hard brow shelf.** Every attempt to carve the brow as a part became a visor or a crease across the forehead. The brow is the
  envelope's own curve with a 4.5% bridge and 2.5% recesses, nothing else.
- **Eyes as panels.** A lens offset off the skin floats in profile; a lens in a socket is clipped to a disc. Eyes are the skin's own
  triangles, 0.2 mm out, the almond drawn on them; the distance cheat scales the light, never the mesh.
- **A hair cap fitted to the old head.** A cut drawn for one skull floats, gaps or crosses the eyes on another; refit the roots
  (inside the scalp, feathered, the cap's edge laid on) and re-anchor the locks, then look from the back 3/4 and below.
- **A part at a time.** Fixing the brow, then the eyes, then the hair, each judged alone, never added up; the head is judged complete,
  hair and eyes on, from every angle, in one sheet.
- **Caveats are not a verdict.** "Still differs from the reference" in Not checked is a no. Keep iterating or say it is a no.
- **The sheets disagree with each other.** Name which view a number came from; never average two views into a shape neither has.
- **Marching from the middle.** A fine chin is stepped over, a brow's underside grazed into fins: march from a point that slides with
  the direction, and carry `rad` for the hair.
- **Horns.** Rejected (FB-982). Not an option, not a pitch.
