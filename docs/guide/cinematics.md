# Cinematics: how we build a shot (learned on the descent, CS-030)

What the descent from the title to Pod Row taught us, so the next shot is cheaper. The user, 2026-10-14: "Improve the whole segment one
piece at a time and make sure you document everything you learn as you go so that it speeds up our future itterations." Code:
`js/title.js` (the dive off the menu), `js/descent.js` (the fall, the street, the montage). Research: `docs/RESEARCH.md`, "Cutscenes" and
"Tombaugh's ground"; `docs/refs/cutscenes.md`, `docs/refs/pluto-geo.md`.

## 1. What the user wants from a shot

- **Cheat, don't simulate** (2026-10-13: "it's too honest, the camera is going down very literally and very literally travelling that
  distance, whereas most games and movies imply alot of tricks to convey the scale"). A shot is a sequence of readable ideas, not a
  physically correct trip. The previs that fell 4,500 km at a true rate read *smaller*, not bigger.
- **No previs videos, no Try options rows** (2026-10-13). Build it in the game behind `DEV_HOST` (localhost only); the user plays it there;
  production shows only what they approved.
- **It must be smooth on a MacBook Air and phones**, and it must be prettier than what's around it: the solar system title sets the bar.
- **Music is the user's.** Our own score under their song failed twice ("remove your track period. It doesn't work"). A watched sequence
  over a song works like film: picture cut to the music.
- **Vee's dive is the reference for speed and weight** ("one of the best visual feels"): everything grows with speed and nothing caps it;
  threads of air at the true speed; the air ignites past a speed; a stretched clock; an impact that punches the frame.

## 2. Selling scale (the tricks, in the order they matter)

1. **Keep the horizon in frame.** Looking straight down turns a world into a map (the v4 lesson: "the world now feels even smaller").
   Pitch the camera so the horizon and the planet's curve are visible most of the way; go straight down only for a beat (the hang).
2. **Exaggerate the curve.** Pluto's real curvature is invisible below 50 km. The ground's vertex shader drops each vertex by d²/2R with
   R about 0.12 of Pluto's radius high up, growing as we come down (`uCurve`): the horizon bends where the eye needs it, flattens by the
   street. Points (the town's lights) bend by the same formula, so nothing floats.
3. **A ladder of known sizes.** Each thing in frame measures the next: the planet → the shore → the gate (16 km) → the Heart's rock
   (3.7 km tall) → a dome (600 m) → a house → a window. Pass the big ones close (the gate's top at 21 km altitude).
4. **Atmospheric depth.** The far ground fades to Pluto's haze blue (`haze` in the ground shader): distance reads as distance.
5. **Parallax layers.** Haze sheets at three heights rushing past (Pluto's real layers sit at 10-200 km), the air threads close to the
   lens, the town far below: three depths moving at three speeds.
6. **The lens.** Long high up (28°: compression, monumental), wide by the glass (68°: speed, closeness). The angle follows ln(altitude).
7. **Names.** Small labels in the title's code (THE GATE · 16 km, THE HEART, POD ROW): the player learns the map, and a number gives scale.
8. **The year rolling back** in the readouts as we fall (7755 → 7735): time and depth are one move. The user loved it in the previs.

## 3. Selling speed and weight (Vee's dive grammar, applied to a camera)

- **Speed in ln(altitude) per second,** never metres: it feels constant from orbit to roof. Ease it like a body, not a spline:
  fast out of the title's flash, braking (the air) → a hang over the target (anticipation) → the plunge (accelerating) → the swoop that
  carries the plunge's speed into the street (follow-through), easing out onto the end pose. **No pauses**: the v1 previs eased in and out
  of every key and "took pauses"; one curve for the whole fall (`altAt`), the path's horizontal position found from the altitude (`uAt`).
- **Air threads** (3D line segments in a box round the camera that scales with altitude, each fixed in the world, drawn as a streak
  along the motion): true parallax, true speed. The 2D speed lines painted on the screen were "ugly": never draw speed in screen space.
- **The air ignites** in the haze layers: an amber heat at the frame's edge, embers streaming up past the lens, chromatic split (`FX.chroma`),
  a zoom blur toward the look point (`FX.zoomBlur`). Each layer crossed is a burst and a small shake.
- **The impact:** through the dome's glass a hit (shake, a punch of the lens, a white-amber flash, chroma). Then silence of motion: the swoop
  settles.
- **Shake by hand** in a composed shot (the cine camera has none): trauma squared, scaled by altitude, never a turn (rule 5).

## 4. Making it pretty without big assets

- **Resolution-independent ground**: one procedural shader on two quads (60 km coarse, 8 km fine, both following the camera) beats a painted
  texture. The 4,096 px painting "looks horror the closer you get"; a shader is crisp at every height. Ours: the land's dust and craters,
  the shore's chaos, the plain's convection cells at 26 km, 2.6 km and 260 m (each scale keeps detail as the next takes over), the ice 3 km
  below the shore (the cliff, in the vertex shader), the Heart's light pool and the town's, the bay's dark water.
- **A night city is light**: ~21,000 points from the map (every dome's windows on a 9 m grid, the Lower Ring's loop, the Long Streets'
  neon, the strip, the roads, the gate line and the gate's ring, far towns on the shore), one draw, each sized in metres and never smaller
  than a pixel (faint ones fade instead of vanishing). Crisp at any distance, cheap on any GPU.
- **Glass by its edge**: a fresnel shader (rim bright, centre clear) with a faint lattice and a lit base ring. No transparency sorting
  problems (additive), no lights.
- **Windows drawn by the shader**: one instanced draw of houses whose windows come from the fragment's world position on a grid, a lit
  window in three. No texture, no per-house work.
- **Silhouette and shadow for figures**: a mother as a shadow on a sheer curtain lit from inside reads better than a stand-in model.

## 5. Performance (measured on the M4, the machine loaded: divide by the load before trusting a number)

- **Never add a light mid-scene.** A `PointLight` added at New Game changed the light count, and every lit material in the game
  recompiled: a stall. Glow with sprites, emissive and additive shaders instead.
- **Never generate big canvases at runtime.** The 4,096 px town painting took 13 ms to draw and far longer to upload (64 MB once
  mipmapped), and still looked bad close up.
- **Build once, early; compile in the background.** The dive's set is built and its shaders compiled while the title's menu sits
  (`Descent.prepare`, from `title.js arrive`), kept between plays, and only attached at New Game. Whatever else is new in the scene is
  compiled with `renderer.compileAsync` under the white flash, which holds until it's done (cap 2.5 s) instead of freezing the first frame
  (it was 412 ms and 35 programs). **`renderer.compile` skips hidden objects**: compile with the group visible.
- **Points, instancing, shaders over meshes**: the whole town is three draws (lights, houses, domes) plus the ground.
- **Hide the world beneath the set** for the fall (the game's own scene sits at y = 0 under the prologue's set at y = 400).
- **The near plane follows the altitude** (`alt × 0.004`, 0.1-50 m) with a far of 400 km, or the depth buffer fights.
- **Sound.init** costs ~0.6 s on a cold start; in play the title's first key has already run it.
- **A `//` inside a shader template string is a GLSL comment**: a note added at the end of a GLSL line ate the rest of it (the ground
  failed to compile, 2026-10-14). Never put a note on a line of shader code; `dev/check.mjs` only catches it in JavaScript.
- **Headless runs start at once, at full speed** (`dev/headless.mjs`: headless, muted, out of the Dock; no queue since 2026-10-16); only
  the user's quiet switch (`node dev/tools/quiet.mjs`) holds them. A long one still goes in the background: wait for its notification, never poll.

## 6. Multiplane: the 2.5D trick (the user's reference, 2026-10-14)

The user, sending Guillaume Scoffier's opening for Shad Hottaboy's summer tour (made in After Effects; x.com/Botan_cr/status/2109968257822412817,
breakdown frames in `docs/refs/botan-multiplane-sheet.png`): "these are the tricks I keep talking about". What it does:
- **Flat painted cards set out in depth** (the Disney multiplane camera's idea in 3D): a cliff, a jungle, palm silhouettes, the hero, each
  a flat cut-out on its own plane, metres apart. A real 3D camera moves through them, so the parallax is true and the move is huge,
  while every picture is a simple 2D painting. Nothing is modelled.
- **Silhouettes do the depth**: near cards are dark cut-outs (palms, rocks) that whip past the lens; the far cards are the light. A frame
  reads by its layered values, near-dark to far-bright.
- **The camera flies between the cards**, pushes through gaps, and turns round a card to reveal the next layer: the "journey" is the camera
  threading layers, not distance travelled.
- **Graphic colour fields per shot** (a jungle green, a night violet, a hot pink): one hue family a shot, the effects (fire, lightning)
  the only full-bright colour; impact frames in pure black and white.
- **Effects are cards too**: a flame, a bolt, a splash painted flat and placed in depth, so they sit in the parallax.
For us: the last 1-2 km of the descent and the street as multiplane, Pod Row's silhouettes and lit windows painted on cards in depth
(cheap, small textures, crisp because each card is drawn for its distance), the camera threading them down to the two windows.

## 7. The tools

- `node dev/tools/run.mjs <scenario> --size 1440x900`: frames of the shot headless (`window.__descent = true` lets the descent run under
  the harness, `window.__nosong` times the montage without the song). A scenario that wraps functions and times `__run(1/60)` with
  `gl.finish()` gives per-frame cost and new shader programs (`renderer.info.programs`).
- `dev/tools/board.mjs`, `dev/tools/styles.mjs`: storyboards and looks from the game's frames (for planning with the user, not for review).

## 8. The pencil: a drawing that grows up with the child (CS-030, 2026-10-25)

The montage drawn on a sheet by a hand that matures with the child (the user, 2026-10-12: "the whit ebg with pencil like lines looks great
as a stylistic choice"; "I like the growing up progression alot"; FB-591, FB-593). Code: `js/pencil.js`; the clock and the ages: `js/descent.js`
(`AGES`, `montageT`, `ageAt`). What it taught us:
- **One rule, never a filter per shot.** The child's age runs on the montage's clock (the song's seconds); the hand is a table of anchors (the
  sheet's rows: a blank sheet, crayon, pencil, charcoal, charcoal and wash, ink over light, the present) read between by age. The age holds a
  memory's own for the first half of its slot and matures into the next memory's over the back half, so the cut itself changes nothing.
- **Lines from depth, not light.** A `DepthTexture` hung on the composer's antialiased target (`renderTarget1.depthTexture = ...; dispose()`:
  three r170 resolves the depth with the colour) and the second difference of 1/z over r pixels: zero across any one plane however it leans
  (1/z is linear on the screen), a jump where one shape ends and another begins. A shape's line, never a floor's shading; and it does not swim
  when the light moves (FB-591's worry). Thin at 1 px, fat at 3. The light's own edges only for the lit detail (a window's cross), with a high
  threshold, or the floor's tile seams draw as a grid.
- **Where the passes sit.** The edge pass right after the RenderPass, into a target of its own: the depth is only valid then (every later pass
  draws a full-screen quad that writes depth 0 into whatever target it renders into). The paper pass last, after the OutputPass, in display
  colour: before it, the tone mapping crushes paper to grey (the impact frame pre-exposes ×4 for that very reason).
- **A pitch-black scene gives a wash nothing but its lights.** The colour pools must come from a wide bleed (10 and 22 px) and only from real
  light (display brightness past 0.33), or the moonlit floor is a blue carpet (the first run). The tone (graphite's shading) only where the
  scene is really dark (lifted luminance under 0.55) and never far away: the sky hatched itself. Kaguya leaves the background empty: lines
  fade to a quarter past 45 m.
- **The overlay goes paper too** (`.paper` on `#pro-ui`): the fade between memories, the bars, the stamp in sienna. Without it the cut is a
  black blink on a white page and the text white on white.
- **Compiled under the white** (`Pencil.warm` from `Descent.build`); the depth texture hung only while the montage runs (`hang`/`unhang`):
  the resolve blit costs every frame it is there. Measured on the M4 with the harness's own cost in both numbers: 3.2 against 2.8 ms a frame at
  1280×720; at the phone's 852×393, medians 9.1 against 8.4 ms, minimums 5.8 against 5.7 (the two passes well under a millisecond here; the
  iPhone's own GPU not measured).
- **The tools:** `node dev/tools/run.mjs dev/scenarios/pencil-ages.js --size 1280x720` shoots the push into the window and every memory at its
  key moment (`--arg pencil=0` today's look; `--arg only=walk` jumps to one memory; `--arg debug=1` draws the edge texture itself; `--arg time=1`
  the cost in interleaved on/off rounds; `--arg phone=1`; `--arg stop=steps` with `--screenshot` takes the page with its text). A drawn check
  draws only the frames it measures: the check runner draws in software, 28 s of drawn frames took 500 s and killed the browser.
- **Name your shots per run.** Two sessions shooting into one file name (`dev/shots/pencil_vee_100_wedding.png`) handed HQ this session's
  edge-texture debug frame as the wedding (35d9bf7, "a green edge pass on black"). Look at the file's time stamp before calling a bug.

## 9. The memories' places (CS-030, 2026-10-25)

Each memory stands in its own place from the map (`dev/maps/tombaugh-places.js`), built by `Place` in `js/prologue.js`, not on the campaign's
streets (the user, 2026-10-15: "be creative ... beautifully crafted stylized simplicity"). What it taught us:
- **One idea a place, in Pod Row's grammar:** pods on their sides with a lit porthole, lamps strung on sagging cables, black shapes and a
  little very bright light. The market is stalls under the housing pods; the Scrapyard stacked wrecks and a crane's lamp; the Strip a glass
  wall over the white plain and a dead sign. The Heart stands on each skyline (a crag, amber radiators, a beacon), cheated near and small.
- **Compose for the camera the memory already uses.** The first Scrapyard was a ring of heaps and a tower crane twenty metres up: the
  fight's camera looks down at the clearing, so the crane was out of frame and the heaps read as boulders (HQ's gate). Straight-edged stacks
  with gaps, a boom crossing the frame to the lamp over the fight, the sign at the height the frame reaches.
- **Two looks, one set.** In pencil the depth draws every edge; at Pencil 0 a black shape on black is nothing, so each needs something to stand
  against: a horizon glow (the town's light on the dome, a vertex-coloured backside sphere), a pool of light on the floor (an additive disc,
  never a light), and thin lit strips on the edges that face the lamp.
- **Looking down from a promenade** the floor hides anything below it until far away: the plain is cheated from three kilometres down to
  forty metres, so its band sits under the horizon behind the couple. Shots that look across the couple set the background, so the glass
  goes on the side the cameras face.
- **The fight at 14 stays on the town's yard** (its ground, its physics); the campaign's set is hidden (`World.G.visible`) and ours built
  over it. The wedding stays in the town's chapel: its doors open on Chapel Square with no cut.
