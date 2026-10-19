# How the approved heads were built

2026-10-19 · CS-208 · Codex's implementation record for `bdffce4` and `f51614c`.

**The approved result is The sheet at `f51614c`. It is frozen.** The user approved it with “it's perfect, I LOVE IT!” (FB-990, `ba367a9`). These numbers record that result; they are not an invitation to retune it. A new character gets its own data and review. A future idea for these heroes must be a separate option.

The stable source is `git show f51614c:js/dress.js`; the first pass is `git show bdffce4:js/dress.js`. Names such as `HEAD_SHEET`, `sheetHead` and option S below refer to those revisions. The production cleanup can remove option plumbing without changing this recipe. [README.md](README.md) records the original review; its “pending approval” wording predates FB-990.

The method was **manual interpretation of the sheets, a small procedural surface, and repeated inspection of the complete character**. It was not automatic image-to-3D reconstruction. Claude's earlier work supplied the head meshing, skull sampling, bodies, approved hairstyles and expressive-eye system. `bdffce4` contributed eyes that conform to the actual face and a partial shape refinement. `f51614c` replaced that incomplete face construction with the continuous envelope and fitted the hair and eye shapes to it. HQ's separate R/“Rebuilt” head in `js/head.js` was not the version the user approved.

## 1. Read the references as a connected form

Sources, inspected directly:

- [Vee face sheet](../2026-10-18_user_vee_face_sheet.jpg) and [Clyde face sheet](../2026-10-18_user_clyde_face_sheet.jpg): the broad form, front and profile, rounded chin ends, forehead-to-cheek continuity.
- [Vee head/upper-body detail](../../bodies/2026-10-18_user_vee_head_and_upper_body_detail.webp) and [Clyde detail](../../bodies/2026-10-18_user_clyde_head_and_upper_body_detail.webp): turnarounds, eye outline and its upward outer corner, neck relationship.
- The existing approved hair: Vee's Fuller v2 tail with thin side locks; Clyde's slicked-back volume and trailing points. The horns pictured in the sheets had been explicitly rejected. They were not part of this reconstruction.

The useful reading was a smooth dark mask with restrained features. Clyde needed a broad lower jaw; Vee needed a finer but rounded chin. Separate brow, cheek and chin lumps exaggerated the features. Hair and eyes had to participate in every close review: a good bald silhouette could still become a poor complete character.

The generated sheets are not perfectly consistent between views. The values below were hand-tuned against them and the actual rendered character, not extracted as exact measurements. Shape, scale and identity were judged together.

## 2. The sections envelope

### Coordinates and size

The field uses dimensionless **head units**: `y = -1` at the chin, `y = +1` at the crown, x across the face, positive z forward. A section is `[y, halfWidth, frontZ, backZ]`. Width is a half-width, not the full head width. Profile depth is `frontZ - backZ`.

These field coordinates are different from the mesh's local coordinates and from the hair-anchor coordinates below. `sheetHead` maps field points into the existing figure:

```text
L0  = half the old head's height after its vertical scale
L1  = L0 * size
cy1 = cy + (size - 1) * L0
headS = [sampledHalfWidth * L1 / R, L1 / R, sampledBackReach * L1 / R]
meshPoint = [x * L1 / headS.x,
             (cy1 + y * L1) / headS.y,
             z * L1 / headS.z]
```

`R` is the build's `headR`. The figure subsequently applies `headS` and its normal pose transform. Scaling about the chin keeps the neck attachment: `cy1 - L1 = cy - L0`.

| Parameter | Vee | Clyde | Purpose |
|---|---:|---:|---|
| `size` | 1.09 | 1 (implicit) | Vee retains the earlier proportion correction: approximately 8.05 heads tall, rather than the prior 8.7. This pass did not invent another body scale. |
| `girth` | 0.95 | 0.8 | Existing neck/yoke adjustment to meet the sheet head. Not a multiplier on the section widths. |
| Low ray origin `c0` | `[0,-0.45,0.2]` | `[0,-0.4,0.2]` | Sample the chin from a low, forward interior point. |
| Upper ray origin `c1` | `[0,0.1,0.1]` | `[0,0.1,0.1]` | Sample the upper head from inside the skull. |

### Exact approved section tables

These are the complete tables from `f51614c`, ordered chin to crown. Close rows at the ends control the rounded chin and crown without a sharp point. The lower rows carry the jaw's character; the upper rows carry skull volume and the hair's support.

```js
// [y, halfWidth, frontZ, backZ]
Clyde = [
  [-1,    0.02, 0.36,  0.34],
  [-0.96, 0.25, 0.44,  0.27],
  [-0.84, 0.37, 0.49,  0.10],
  [-0.64, 0.48, 0.52, -0.20],
  [-0.40, 0.58, 0.55, -0.52],
  [-0.18, 0.66, 0.58, -0.73],
  [ 0.06, 0.67, 0.60, -0.87],
  [ 0.30, 0.69, 0.59, -0.92],
  [ 0.55, 0.65, 0.53, -0.86],
  [ 0.77, 0.53, 0.40, -0.71],
  [ 0.93, 0.29, 0.19, -0.43],
  [ 1,    0.02,-0.10, -0.12]
];
Vee = [
  [-1,    0.02, 0.35,  0.33],
  [-0.96, 0.15, 0.43,  0.25],
  [-0.83, 0.28, 0.48,  0.02],
  [-0.62, 0.39, 0.52, -0.28],
  [-0.38, 0.51, 0.57, -0.57],
  [-0.14, 0.61, 0.61, -0.76],
  [ 0.12, 0.67, 0.62, -0.87],
  [ 0.38, 0.68, 0.57, -0.89],
  [ 0.63, 0.60, 0.47, -0.79],
  [ 0.82, 0.46, 0.32, -0.63],
  [ 0.95, 0.25, 0.12, -0.39],
  [ 1,    0.02,-0.12, -0.14]
];
```

Clyde's first envelope was still too narrow below the eyes. At y `[-0.96,-0.84,-0.64,-0.40,-0.18]`, the prototype half-widths were `[0.23,0.32,0.40,0.51,0.60]`; they became `[0.25,0.37,0.48,0.58,0.66]`. This broadens the jaw continuously rather than attaching a separate square chin. Vee's smaller low widths keep her distinct without making the endpoint a needle.

### Interpolation and the field

`headSection` interpolates width, front and back independently with cubic Hermite curves. Between neighboring rows, it uses the secant slope `d`. At an interior join, consecutive slopes `u,v` become zero when their signs disagree or either is zero; otherwise their tangent is `2*u*v/(u+v)`. Endpoints use their segment's secant. The Hermite tangents are multiplied by the segment's height. This preserves the intended rises/falls without introducing oscillating ridges between sparse rows.

At a sample `(x,y,z)`, clamp y to `[-1,1]` for the section lookup, then evaluate:

```text
bridge = 0.045 * exp(-(x/0.14)^2 - ((y+0.17)/0.25)^2)
socket = 0.025 * exp(-((abs(x)-0.31)/0.18)^2 - ((y-0.03)/0.15)^2)
front  = sectionFront + bridge - socket
back   = sectionBack
mid    = (front + back)/2
deep   = (front - back)/2
p      = 2 + 0.35 * (1 - smoothstep(0.2,0.8,clampedY))
F      = max(abs(y)-1,
             (( (abs(x)/width)^p + (abs(z-mid)/deep)^p )^(1/p) - 1)
             * min(width,deep))
```

The zero surface is the head. This is an **implicit inside/outside field**, not an exact Euclidean signed-distance function. The sampler brackets a sign change; it does not use the field magnitude as a sphere-tracing step.

The lower cross-section's exponent is 2.35, easing to the rounder exponent 2 above. That gives a slightly squarer mask while retaining a rounded skull. The bridge is only 0.045 head units high, centered at y -0.17 with widths 0.14 across and 0.25 vertically. The paired recesses are only 0.025 deep, centered at x ±0.31, y 0.03, with widths 0.18 and 0.15. A featureless envelope had become too flat; these shallow terms restored form without rebuilding the old brow shelf. Both heroes share these terms; their envelope and eye placement establish the differences.

### Turning the field into a mesh

The existing `sheetHead` machinery was retained:

1. Start with the indexed topology of `SphereGeometry(R,96,72)` and project each vertex direction to the field's surface. This is not marching cubes.
2. Blend the interior ray origin from `c0` to `c1` with `smoothstep(-0.35,0.25,direction.y)`.
3. Search outward in 0.02 head-unit increments, up to 2.4, for the first positive field sample; bisect its bracket 14 times. A low chin origin avoids skipping its fine curvature or crossing a feature from the wrong side.
4. Apply the coordinate conversion above, recompute vertex normals and cache positions per head table and size. `headExtent` samples 25 latitude rows by 32 directions for the fitted scale.
5. Separately build a **97 × 73 radius lookup from the mesh's actual origin**, searching in `0.04*R` increments up to `3*R`, again with 14 bisections. `skullAt` bilinearly interpolates this lookup for hair.

The second lookup matters: the head's vertices were cast from moving interior origins, so their original sphere-grid directions are not their directions from the mesh origin. Treating that grid as a simple sphere made fitted hair float or sink. The radius table gives the cap and clumps the surface they actually sit on.

For a new model, create a fresh table/cache. Editing a table in place while retaining `ext` or `geoCache` can leave stale results; the approved constructor's cache key contains size/scale, not a hash of every section value. The 96 × 72 grid was inherited from the earlier anti-faceting work, not a universal polygon budget.

## 3. Eyes: use the face's triangles

### The contribution in bdffce4

The old sheet eyes were flat panels, offset by 8.5–9.5 mm in head-local units (`0.0025` plus a per-head `0.006` or `0.007`). Raising them cleared the sockets but exposed a floating lens in profile. A more favorable camera angle could not fix that.

`headEyePatch` copies an indexed region of the **already finished head mesh**:

- Eye centers are specified in mesh-local x/y. `hw = 0.27*R`, `span = 1.7`, and the generous candidate padding is `hw*span*1.8`.
- Keep a triangle when at least one vertex has `z > 0`, normal z `> 0.05`, and lies within that padding in x and y. Include the whole triangle. Deduplicate its vertices by original vertex index.
- Copy each vertex at `P + N*0.0002 - anchor`, retaining its normal. Position the eye object at `anchor`. This reconstructs the skin triangles 0.2 mm off the surface **in head-local units**, avoiding coincident-depth flicker. It is not a claim of constant 0.2 mm after nonuniform world scaling.
- Map x/y around the desired eye center to UV: `0.5 + delta/(2*hw*span)`. The approved S head uses no static UV rotation; the optional `rot` added for HQ's separate R head is zero here.
- Draw the light shape in the shader; the patch itself is not an eyeball or a facial bump. The indexed surface stays attached while expression and gaze move the light across it.

Distance readability also moved into the shader. `g = clamp(cameraDistance/3,1,1.7)` becomes `uSize`; UV-derived coordinates are divided by g, enlarging the lit area. The eye mesh's scale stays 1. **The formula reaches 1.7 at 5.1 m**, despite the old nearby comment saying 9 m. Enlarging the surface geometry itself would lift it off the face again.

### The contribution in f51614c

The six entries in `eye` are `[openingMultiplier, tiltBias, widthMultiplier, reserved, yOffset, outwardOffset]`.

| Setting | Vee at bdffce4 → approved | Clyde at bdffce4 → approved | Why |
|---|---|---|---|
| Opening multiplier | 1.05 → **0.94** | 0.95 → **0.86** | Keep a defined almond within the new face instead of a broad glowing blob. |
| Tilt bias | 0.95 → **1.05** | 1.2 → **1.2** | Outer corners rise; the new rotation rule supplies the angle. |
| Width multiplier | 1.1 → **1.05** | 1.05 → **1.05** | Fit the cheek and preserve space between the eyes. |
| Reserved lens offset | 0 → **0** | 0 → **0** | Floating-panel offsets are obsolete. |
| y offset | 0 → **0.02** | -0.02 → **0.06** | Fit the eye line to the new mask. Positive values move upward, despite an older “lower” comment. |
| Outward offset | 0 → **0.10** | 0.06 → **0.14** | Reposition the pair across the wider face. |

Thus `ey=(0.05+offsetY)*R` and `ex=(0.39+offsetOut)*R`: Vee's centers are `(±0.49R,0.07R)`, Clyde's `(±0.53R,0.11R)`, before `headS`. These are not the field's normalized x/y coordinates.

The approved shape rotates the whole almond in mirrored eye coordinates:

```text
x = (vP.x - gaze.x) * side / width
y = vP.y - gaze.y
a = (expressionTilt + heroTiltBias) * 0.28
[x,y] = [x*cos(a)+y*sin(a), -x*sin(a)+y*cos(a)]
w = max(0,1-x*x)
top = opening*w
bottom = -opening*0.78*w + lowerLid*opening*1.4*w
```

For calm, the shader-space rotation is 0.294 radians for Vee and 0.336 for Clyde (about 16.8° and 19.3°). These are not guaranteed screen angles on a curved, scaled head. The old additional x-dependent lid slopes are disabled for S. Applying curved slopes to the lids had produced hooked or worm-like eyes; a single rotation preserves the almond's contour.

The existing expression system still supplies opening, tilt, lower-lid lift, brightness and width; gaze, blink, trails and Counter glints were reused. Calm opening is 0.5 before the hero multiplier, giving 0.47/0.43. Existing light weights `core*0.84 + glow*core + hot*0.35` keep the outline legible; increasing brightness to hide a bad fit is not the method.

## 4. Hair: fit the roots as carefully as the silhouette

### Shared scalp and cap

The approved cuts remain `HAIR.clydeF` and Vee's `VEE_HAIR.blade`/`HAIR.veeHigh`. A clump path point is `[gamma,x,r]`: gamma advances from the front over the crown to the back, x steers sideways, and r scales the skull radius in that direction. Catmull–Rom interpolation supplies the path. `skullAt` provides the actual skull radius; multiplying a round sphere radius instead would recreate a floating hat.

The cap uses 48 angular segments and 14 crown-to-hairline segments. Its radius multiplier eases from `1.009 + volume` toward `1.004` over the final 45% of its descent (`smoothstep(0.55,1,theta/thetaMax)`). This small positive clearance avoids skin breaking through it. Vee retains cap volume coefficients `[0.012,0.008]`; Clyde retains `CLYDE_CAP`'s hairline and volume functions.

`f51614c` adds UVs to the cap, with v running from crown 0 to hairline 1, and blends its edge into the scalp:

| Parameter | Approved value | Purpose |
|---|---:|---|
| Edge blend | `smoothstep(0.78,1,v)` | Match hair albedo to skin over the last 22%; soften the separate cap edge. |
| Cap rim coefficient | 0.45 | Keep the hairline from becoming a bright brim. |
| `HEAD_SHEEN` | 0.08 | Existing soft surface highlight. |
| Cap sheen | `0.08*0.4 = 0.032` | Darker crown. |
| Additional edge sheen | `blend*0.08*0.6` | Reach the skin's 0.08 sheen at the boundary. |

This is a color/highlight transition, not an alpha fade or a hole in the hair. The cap remains double-sided. Its geometry clearance and its shading solve different problems.

### Clyde's roots and crown

The final pass transforms his approved clump specifications rather than replacing the haircut:

| Parameter | Approved rule | Why |
|---|---|---|
| Segments along each clump | `max(oldSegments || 12,28)` | Remove steps visible at 0.7 m. |
| Cross-section sides | 10 | Smoother close silhouette than the earlier 8. |
| Width at the root | Multiply by `smoothstep(0,0.24,u)` | Grow out of the scalp, not a blunt front slab. |
| Thickness feather | `0.08 + 0.92*smoothstep(0,0.4,u)` | Delay the raised thickness until behind the hairline. |
| Flattening | `(oldFlat || 0.45)*0.8` | Reduce plate-like bulk without removing the clumps. |
| First path radius, non-flow clumps only | **0.997** | Start just inside the skull. The flowing accent points are not forced into this rule. |
| Other path radii | `1+(oldR-1)*lerp(0.4,1,smoothstep(2.1,2.9,gamma))` | Reduce excessive crown lift; recover the original radius offsets toward the back. |

Gamma is in radians: 2.1–2.9 is approximately 120–166°. Before 2.1, the excess radius above the skull is 40% of its original value; at/after 2.9 it is unchanged. This is not a 60% shrink of the entire hair. The swept-back volume, rear points and their existing spring/flow behavior survive.

Width fading precedes the existing `+0.0008` half-width floor. Thickness remains derived from that width and the lens-shaped cross-section. Width fade alone left the silhouette too abrupt; thickness feather, a buried start and enough path samples had to work together. Earlier trial values were root fade 0.18, feather about 0.35 and the original coarse samples; the final 0.24/0.4/28 combination made the attachment cleaner.

### Vee's temple locks

Her cap clumps receive `rootFade=0.15`, preserving their existing leaf outline. The Fuller v2 ponytail's strands, length, taper, lift and rope behavior stay unchanged. Only the two `wrap` side-lock anchors are refitted.

Anchors use **[back, up, side]**, multiplied by `R` and the matching `headS` components in the head's frame. Positive back travels along negative face-forward; this is not the sections table's `[x,y,z]` order.

```text
old:          [-0.42, 0.12, ±0.86]
first refit:  [-0.04, 0.18, ±0.97]
approved:     [-0.04, 0.23, ±0.88]
```

Moving the root back clears the outer eye in profile. The first refit cleared the eye but left the attachment too far outside the temple; moving it inward and slightly upward buried the join. The side-lock specification retains `r0=0.015`, `bulge=0.004`, `flat=0.35`, eight rope points and `seg=0.024`. Those are the code's radius/profile parameters, not a new claim about measured on-screen width. The approved thin-lock design was not made thicker or shortened.

## 5. What failed, and what changed the result

The abandoned shape tuning in `bdffce4` explains why the envelope replaced the primitives. Vee's brow center moved from `[0.2,0.13,0.5]` to `[0.2,0.19,0.43]`, its radii from `[0.34,0.11,0.34]` to `[0.34,0.17,0.29]`, and its blend width from 0.2 to 0.24: higher, farther back and blended over more height, to soften the shelf. Clyde's brow similarly moved from `[0.24,0.13,0.56]` to `[0.23,0.19,0.46]`, with radii `[0.34,0.16,0.25]` and blend 0.24. His separate cheek and nose masses were removed; face radii grew from `[0.6,0.62,0.56]` to `[0.64,0.7,0.61]`, with the face blend increased from 0.22 to 0.28. Chin depth retreated from z 0.64–0.66 to 0.47, and its blend grew from 0.16 to 0.24 to merge it into the jaw. These are historical field units, **not parameters to restore**: the softer parts still read as parts.

| Attempt | Failure seen | Lesson carried into the approved result |
|---|---|---|
| The inherited primitive-based face, softened in bdffce4 | Smoother brow/jaw still left a separated brow, Vee's pointed chin, and Clyde's poor hair/head relationship. | Change the continuous envelope before polishing individual features. bdffce4 alone was not the approved result. |
| Earlier section/visual-hull attempts in the project | The recorded reviews describe a flat face with a hanging chin, then smooth blobs with the right outlines but little internal form. | Matching silhouettes alone is insufficient. Smooth interpolation, mild section squareness and shallow surface features all matter. These were earlier project attempts, not all authored in these two commits. |
| First continuous envelope | Too featureless; Clyde still narrow below the eyes. | Broaden the low width rows and add only the small bridge/recess terms above. |
| Flat eye panels lifted out of sockets | Floating lenses in profile; distance scaling worsened the separation. | Reuse the skin's triangles and grow the shader shape, not the mesh. |
| Curved lid slopes used to create tilt | Hooked or worm-like eyes instead of an intact almond. | Rotate the contour as a whole in eye coordinates. |
| Hair evaluated on a nominal sphere/grid | Visible gaps or clipping because the surface and sampling origins disagreed. | Use the actual-origin radius lookup. |
| High, coarse Clyde clumps | A raised shelf, faceted crown and heavy root plates. | Lower excess crown lift, bury and feather roots, increase path sampling; retain the back points. |
| Cap sunk below the skin to hide its edge | Earlier work recorded the skin cutting through it in teeth. | Keep slight geometric clearance and blend its shading at the boundary. Buried clump starts are a separate, local operation. |
| Vee's original side-lock anchors, then the first refit | Eyes hidden from the side, then exposed/blunt root attachment. | Fit the locks against the finished face, then inspect both profiles and the back three-quarters. |
| Ending the first pass with “still off” caveats | Known visible problems were handed back to the user. | The agent's own complete-character review is a stopping condition. Passing tests does not excuse a visibly bad head. |

The fixed comparisons are [Vee before](vee-before.png) / [after](vee-orbit.png) and [Clyde before](clyde-before.png) / [after](clyde-orbit.png). Before uses e857ac9's S head, which is the bdffce4 result; it is not HQ's separate R alternative. [The combined preview](preview.png) shows the approved heads with hair and eyes.

## 6. The inspection loop that mattered

Review the bare form and the complete character, in that order, on every substantial shape change:

1. Front/profile and front three-quarter against the sheet at equal crown-to-chin height. Compare planes and silhouette, not lighting alone.
2. Eight bare-head clay/silhouette views: front, both sides, rear, front/back three-quarter, top and bottom. See [Vee clay](vee-clay.png) and [Clyde clay](clyde-clay.png).
3. Twelve complete-head views at **0.7 m**: front; left front-three-quarter/profile/back-three-quarter; rear; the same three on the right; high front, low front, high three-quarter and low three-quarter. Camera directions are relative to the head's quaternion, not just the body's yaw. Fix calm expression, gaze and blink for this comparison.
4. Expressions at close range, a 2 m shot, ordinary idle/run/jump from multiple sides and the gameplay camera, then actual enemy hits with the real damage rules. Both heroes took **12 hp** in the recorded ronin tests. Inspect the face with its neck, shoulders, outfit and moving hair.
5. Technical checks: no browser/shader errors; eye samples stay within **0.21 mm in head-local coordinates** of source vertices; mesh scale remains 1 at distance; expressions, gaze and trails still work. Inspect performance separately from visual quality.

At f51614c the review entry points were `dev/scenarios/head-orbit.js`, `head8.js`, `head-expressions.js`, and `moves.js` (the latter with `--arg only=idle,run,jump` and the S-head/eyes-B variants). The historical scenario versions can be read with `git show f51614c:dev/scenarios/<name>.js`. Use their current equivalents after cleanup; do not restore retired head options just to follow this document.

The recorded full check passed **123 checks, 2 warnings, 0 failures**; 223 authored poses matched the golden. Indexed eye-patch triangles for both eyes combined fell from 8,678 to **7,188** for Vee and 8,737 to **7,222** for Clyde as the face changed. The count was an outcome, not the fitting target. Eye draw-call count did not grow; Clyde's finer hair added vertices. [Preservation data](preservation.json) confirms the other two head options' geometry/specifications were unchanged during this pass. Renders used the real Apple M4 Metal GPU. Physical iPhone frame time and two-human co-op visuals were not measured; scripted co-op was in the full check.

## 7. What the next model's reference sheet must contain

This is the input specification for applying the same method to another model, not a claim that the original supplied sheets contained every ideal view. An artist or image generator must keep one design consistent across panels.

| Required reference | What it determines |
|---|---|
| Neutral, hair-free front and true profile at the same scale, with crown/chin and eye-line guides | Section half-widths, front/back depths and vertical proportions. Avoid wide-angle perspective; state camera projection or use orthographic views. |
| Rear, top and underside; both sides when asymmetric | Skull depth, rear jaw/neck junction and section squareness. Front/profile alone cannot uniquely determine a 3D surface. |
| Front and rear three-quarter views, plus a simple clay/neutral-light rendering | Whether the interpolated volume has the intended cheek, forehead and jaw planes between silhouettes. Rim-lit beauty art alone conceals these. |
| Neck and shoulders with a neutral full-body view; height or head-count ratio | Head scale, chin height, neck girth and attachment. A disconnected bust does not establish body proportion. |
| Eye close-ups from front, three-quarter and profile, with centers and corners marked | Opening, spacing, tilt, surface placement and what should remain visible in profile. Include calm, focus, hurt, shock and closed eyes for expressive characters. |
| Hair-on turnarounds plus a separate scalp/hairline drawing | Hairline, roots, parting, tie point, overall volume and the directions of swept clumps. Show where locks join the skull, not only their tips. |
| Hair/cloth at rest and in motion, with lengths and stiff versus loose regions indicated | Which curves need fixed geometry, which need ropes/springs, and how to preserve the intended silhouette at speed. |
| A materials/color panel and one target in-game-size image | Separate actual geometry from painted highlights, bloom and rim light; establish what must read at gameplay distance. |
| Explicit KEEP/EXCLUDE notes and a named authoritative panel if views conflict | Preserve identity and avoid treating unwanted accessories as part of the model, as with these sheets' rejected horns. |

A practical new-model pass starts by marking crown, chin, eye line, widest skull, cheek, jaw corner and neck junction on those views. Normalize the head to ±1, place rows where width/depth changes, and choose section roundness from the top/bottom and three-quarter views. Then build the bald envelope, fit its surface features, derive the eye patches, fit the hair to that same surface and run the full visual loop. Do not copy Vee's or Clyde's numbers and expect a different identity.

**Limits of this exact implementation:** it mirrors x, uses one connected cross-section per height, and takes the first field exit along a ray from an interior point. Deep folds, holes, disconnected pieces, pronounced overhangs or an asymmetric face need another representation or separate parts. Large ears, open mouths, teeth and ordinary eyeballs are not solved by these glowing eye patches. The head and neck remain separate meshes fitted together; this is not a watertight, anatomically rigged face system.

The transferable ideas for bodies and enemies are the continuous section envelope, attachments derived from the actual surface, and the complete-character review loop. Articulated bodies still need their existing joint/skin system and pose checks; a whole enemy is not one stretched head envelope. New characters also need their own silhouette, expression and gameplay-distance readability decisions, plus a measured phone budget. Nothing here authorizes changing the approved hero heads or starting new model work.
