# Reference research

Notes on the games and scenes the user refers to, so designs are built on how they actually work. Sources are at the end of each section. Checked 2026-09-25.

## Glasswing · 2026-11-19 · CS-234

The luna moth’s long hindwing tails and paired eyespots make its outline readable at a distance. The Glasswing carries one breakable lens on each forewing. The deflection study separates the silhouette of a projectile from the brief star of contact. In Bellwake, incoming amber glass can hang at the weapon before the player sends it back in a pale blue streak. [Luna moth field guide](https://mdc.mo.gov/discover-nature/field-guide/luna-moth) · [Deflection frame](../dev/refs/combat-gods/keys/ii-2022_4m21s15_kunai-tink-star.jpg)

## Bellwake · 2026-11-18 · CS-234

Bellwake, 2026-11-18. In Counterstance a single good read can carry several contacts and the player chooses when to cash them in. The combat study shows contact occupying a much shorter interval than the preparation and landing poses. Carry those timing relationships into two new weapon rigs. A bronze bell gives the delayed counter an audible attack, decay and a visible place in the world. [Counterstance combat](../js/combat.js) · [Shot timing](../dev/refs/combat-gods/tables/exchanges/2019_07-the-sword-duel.csv) · [Bell acoustics](https://www.hibberts.co.uk/classic-papers-on-bell-tuning/)

## Afterlight · 2026-11-17 · CS-234

The opening-shot capture puts nearly all its light along a single edge. The sword exchange at 3:09 in the 2019 film keeps the fighters apart in silhouette, briefly connects them with a white arc, then holds the landing pose. The original game already awards Weight and catches an entire barrage for one read. For the new edition, use the rail platform's lights to show depth and give a caught blow a short return stroke that a player can choose to take. Keep the authored campaign, the co-op authority model and the rig's hip-to-blade motion. Sources: [opening frame](../dev/refs/title/2026-10-07_opening-shot_2.0s_user-capture.png), [film](https://www.youtube.com/watch?v=d_qGO4GrbQM&t=189s), [exchange breakdown](../dev/refs/combat-gods/tables/exchanges/2019_07-the-sword-duel.csv), [combat rules](../js/combat.js).

## Pluto backlit, and a far planet handed to a near one (2026-11-07, the prologue lane; CS-030, FB-1213)

The user: the intro "isn't very visually nearly as cool as our opening shot". New Horizons' look back 15 minutes after closest approach
shows the night side black and the atmosphere a thin blue ring of more than a dozen haze layers, brightest toward the Sun behind it
(JPL PIA20038; the Planetary Society's annotated hazes). Kerbal Space Program 2 draws a far planet as a mesh and the near ground as
procedural terrain and crossfades them; Pluto has real layers to hide that swap in. **Conclusion:** the dive keeps the title's look (black,
a hairline limb, the Sun's point, fine lights) and the handoff is a dissolve between the two at a matching limb, never a white cut.
Sources: https://www.jpl.nasa.gov/images/pia20038-a-full-view-of-plutos-stunning-crescent/ ;
https://www.planetary.org/space-images/plutos-hazes-annotated ; https://phys.org/news/2015-09-pluto-stuns-spectacular-backlit-panorama.pdf ;
https://forum.kerbalspaceprogram.com/topic/205930-developer-insights-12-%E2%80%93-planet-tech

## Drawing 3D for the pencil: how games and films build 3D for a drawn look (2026-11-04, the prologue lane; CS-030, FB-1214)

The user, playing the prologue: "Whilst the pencil on paper approach is extremely cool, none fo the 3D feels intended to get the most out
of that effect. Our approach is to get the most visually impressive presentation, regardless of what tricks and techniques went into them
behind the scenes." What the four references the card named have in common: **the drawn look is designed in the 3D, not filtered onto it**.
Lines go where an artist would put them, and the shadow shapes are made clean on purpose; a post filter on a scene lit for something else
only finds the light's edges.

- **Guilty Gear Xrd** (Arc System Works; Junya C. Motomura, GDC 2015, "GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D"):
  outlines from an inverted hull (a copy of the mesh pushed out along its normals, drawn back-faces only), its width painted per vertex so
  the line thins where a drawing's would; inner lines placed by hand in the texture, aligned to the UVs so they stay crisp; the shading a
  hard threshold, the shadow's shape steered per vertex (vertex colours, and normals edited so a face's shadow falls in clean graphic
  shapes rather than wherever the geometry's normals put it). Lesson for us: place the lines and the shadow shapes, don't take whatever
  the lighting gives. Sources: [GDC Vault](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The),
  [Motomura's handout (PDF)](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf),
  [Arc System Works on the talk](https://www.arcsystemworks.com/guilty-gear-xrd-art-talk-at-game-developers-conference-2015/),
  [ASW Academy, toon line control](https://image.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng),
  [BlenderNation summary](https://www.blendernation.com/2015/07/26/junya-c-motomura-behind-the-scenes-of-guilty-gear-xrd/).
- **Hi-Fi Rush** (Tango Gameworks; Kosuke Tanaka and Takashi Komada, GDC 2024, "3D Toon Rendering in Hi-Fi RUSH"): a deferred toon
  renderer in UE4 with 2D stylisation on top: flat bands of shade, halftone dots for the tone (a comic's Ben-Day screen), the shade held
  where the art wants it whatever the sun does. Lesson: tone as a printed pattern in a few steps, not a smooth gradient.
  Sources: [GDC Vault](https://gdcvault.com/play/1034251/3D-Toon-Rendering-in-Hi),
  [80.lv, the making of the style](https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style),
  [GDC schedule](https://schedule.gdconf.com/session/3d-toon-rendering-in-hi-fi-rush/899802).
- **Spider-Verse** (Sony Pictures Imageworks): linework kept hand-drawn where it carries the face, with heavy hatching on top; a Stroke
  System in Nuke rendering brushes in 3D space (it replaced costlier 3D render work with compositing); MaskToInk rendering a mask as wet
  ink; on Across the Spider-Verse, Kismet in Houdini outputs curves, so lines sit in 3D round a silhouette. Lesson: strokes are objects
  placed by intent, and hatching rides on the forms. Sources:
  [Cartoon Brew](https://www.cartoonbrew.com/feature-film/if-its-not-broke-break-it-sony-imageworks-renegade-approach-to-spider-man-into-the-spider-verse-167321.html),
  [Foundry, the graphic look in comp](https://www.foundry.com/insights/film-tv/graphic-look-in-comp-spiderman),
  [befores & afters, the inking team](https://beforesandafters.com/2023/06/28/this-was-the-first-cg-animated-movie-ive-ever-heard-of-that-actually-had-a-dedicated-inking-team/),
  [SIGGRAPH 2023, Linework in Across the Spider-Verse](https://history.siggraph.org/learning/linework-in-spider-man-across-the-spider-verse-by-grochola-maccari-lee-and-boulet-gilly).
- **Ōkami** (Clover Studio, 2006): sumi-e and ukiyo-e: calligraphic black outlines of varying weight over flat washes, and a paper texture
  over everything (the "paper filter", stronger on the PS2 than in the remasters); cel shading chosen partly for the hardware, which led
  to the Celestial Brush. No developer write-up of the shaders turned up. Sources:
  [Wikipedia](https://en.wikipedia.org/wiki/Okami), [ACMI](https://www.acmi.net.au/works/117892--okami/),
  [ITE 2018, contour drawing in sumi-e (mokkotsu, horinuri)](https://www.jstage.jst.go.jp/article/iteac/2018/0/2018_31E-4/_article/-char/en).
- **Real-time hatching** (Praun, Hoppe, Webb, Finkelstein, SIGGRAPH 2001): tonal art maps, hatch images at a few tones, each tone's
  strokes a superset of the lighter one's (so the hatching thickens rather than swaps as a surface darkens), the strokes following the
  surface's curvature. Sources: [the paper (core.ac.uk)](https://core.ac.uk/download/42938944.pdf),
  [the record (scilit)](https://scilit.com/publications/7118cf84e41e2f408387f074246ea614).

**What we took (js/pencil.js, the prologue's 3D, 2026-11-04):** the paper pass read the game's own light, so the dark sets drew as an
almost empty sheet (the birth: a few depth lines). Now a second pass rebuilds each surface's normal from the depth and gives the hand
what a drawing has: (1) **form tone under a drawing's light** (above and to the left, the convention every hand draws by), whatever the
game's lamps do; (2) **tone in steps, hatched as a tonal art map** (one direction for the half tone, crossed for the shade, a third for
the core, each step adding strokes over the last), broken as a pencil breaks; (3) **crease lines** where planes meet, the inner lines a
drawing places (GG Xrd's), weighted per hand; (4) **a contact shade** where something nearer stands close round a point (corners, the
floor under a body), the first shade a hand puts down to sit things on the ground. The hand's age sets how much of each (Pencil.HAND:
form, crease). And the sets: the babies as round, simple shapes with clean silhouettes; the first-steps room furnished (a crib's slats, a
low table, blocks, a ball, cushions, a porthole) where it had a floor and a wall. Not taken: inverted-hull outlines (the depth pass
already draws silhouettes, at no cost per mesh) and screen-space halftone (dots read as print, not pencil).

## Drawing 3D for the pencil: how games and films build 3D for a drawn look (2026-11-04, the prologue lane; CS-030, FB-1214)

The user, playing the prologue: "Whilst the pencil on paper approach is extremely cool, none fo the 3D feels intended to get the most out
of that effect. Our approach is to get the most visually impressive presentation, regardless of what tricks and techniques went into them
behind the scenes." What the four references the card named have in common: **the drawn look is designed in the 3D, not filtered onto it**.
Lines go where an artist would put them, and the shadow shapes are made clean on purpose; a post filter on a scene lit for something else
only finds the light's edges.

- **Guilty Gear Xrd** (Arc System Works; Junya C. Motomura, GDC 2015, "GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D"):
  outlines from an inverted hull (a copy of the mesh pushed out along its normals, drawn back-faces only), its width painted per vertex so
  the line thins where a drawing's would; inner lines placed by hand in the texture, aligned to the UVs so they stay crisp; the shading a
  hard threshold, the shadow's shape steered per vertex (vertex colours, and normals edited so a face's shadow falls in clean graphic
  shapes rather than wherever the geometry's normals put it). Lesson for us: place the lines and the shadow shapes, don't take whatever
  the lighting gives. Sources: [GDC Vault](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The),
  [Motomura's handout (PDF)](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf),
  [Arc System Works on the talk](https://www.arcsystemworks.com/guilty-gear-xrd-art-talk-at-game-developers-conference-2015/),
  [ASW Academy, toon line control](https://image.docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng),
  [BlenderNation summary](https://www.blendernation.com/2015/07/26/junya-c-motomura-behind-the-scenes-of-guilty-gear-xrd/).
- **Hi-Fi Rush** (Tango Gameworks; Kosuke Tanaka and Takashi Komada, GDC 2024, "3D Toon Rendering in Hi-Fi RUSH"): a deferred toon
  renderer in UE4 with 2D stylisation on top: flat bands of shade, halftone dots for the tone (a comic's Ben-Day screen), the shade held
  where the art wants it whatever the sun does. Lesson: tone as a printed pattern in a few steps, not a smooth gradient.
  Sources: [GDC Vault](https://gdcvault.com/play/1034251/3D-Toon-Rendering-in-Hi),
  [80.lv, the making of the style](https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style),
  [GDC schedule](https://schedule.gdconf.com/session/3d-toon-rendering-in-hi-fi-rush/899802).
- **Spider-Verse** (Sony Pictures Imageworks): linework kept hand-drawn where it carries the face, with heavy hatching on top; a Stroke
  System in Nuke rendering brushes in 3D space (it replaced costlier 3D render work with compositing); MaskToInk rendering a mask as wet
  ink; on Across the Spider-Verse, Kismet in Houdini outputs curves, so lines sit in 3D round a silhouette. Lesson: strokes are objects
  placed by intent, and hatching rides on the forms. Sources:
  [Cartoon Brew](https://www.cartoonbrew.com/feature-film/if-its-not-broke-break-it-sony-imageworks-renegade-approach-to-spider-man-into-the-spider-verse-167321.html),
  [Foundry, the graphic look in comp](https://www.foundry.com/insights/film-tv/graphic-look-in-comp-spiderman),
  [befores & afters, the inking team](https://beforesandafters.com/2023/06/28/this-was-the-first-cg-animated-movie-ive-ever-heard-of-that-actually-had-a-dedicated-inking-team/),
  [SIGGRAPH 2023, Linework in Across the Spider-Verse](https://history.siggraph.org/learning/linework-in-spider-man-across-the-spider-verse-by-grochola-maccari-lee-and-boulet-gilly).
- **Ōkami** (Clover Studio, 2006): sumi-e and ukiyo-e: calligraphic black outlines of varying weight over flat washes, and a paper texture
  over everything (the "paper filter", stronger on the PS2 than in the remasters); cel shading chosen partly for the hardware, which led
  to the Celestial Brush. No developer write-up of the shaders turned up. Sources:
  [Wikipedia](https://en.wikipedia.org/wiki/Okami), [ACMI](https://www.acmi.net.au/works/117892--okami/),
  [ITE 2018, contour drawing in sumi-e (mokkotsu, horinuri)](https://www.jstage.jst.go.jp/article/iteac/2018/0/2018_31E-4/_article/-char/en).
- **Real-time hatching** (Praun, Hoppe, Webb, Finkelstein, SIGGRAPH 2001): tonal art maps, hatch images at a few tones, each tone's
  strokes a superset of the lighter one's (so the hatching thickens rather than swaps as a surface darkens), the strokes following the
  surface's curvature. Sources: [the paper (core.ac.uk)](https://core.ac.uk/download/42938944.pdf),
  [the record (scilit)](https://scilit.com/publications/7118cf84e41e2f408387f074246ea614).

**What we took (js/pencil.js, the prologue's 3D, 2026-11-04):** the paper pass read the game's own light, so the dark sets drew as an
almost empty sheet (the birth: a few depth lines). Now a second pass rebuilds each surface's normal from the depth and gives the hand
what a drawing has: (1) **form tone under a drawing's light** (above and to the left, the convention every hand draws by), whatever the
game's lamps do; (2) **tone in steps, hatched as a tonal art map** (one direction for the half tone, crossed for the shade, a third for
the core, each step adding strokes over the last), broken as a pencil breaks; (3) **crease lines** where planes meet, the inner lines a
drawing places (GG Xrd's), weighted per hand; (4) **a contact shade** where something nearer stands close round a point (corners, the
floor under a body), the first shade a hand puts down to sit things on the ground. The hand's age sets how much of each (Pencil.HAND:
form, crease). And the sets: the babies as round, simple shapes with clean silhouettes; the first-steps room furnished (a crib's slats, a
low table, blocks, a ball, cushions, a porthole) where it had a floor and a wall. Not taken: inverted-hull outlines (the depth pass
already draws silhouettes, at no cost per mesh) and screen-space halftone (dots read as print, not pencil).

## Hornet in 3D: Silksong's 2D combat translated (2026-11-04, the user's reference)

The user, 2026-11-04: "New refrence to learn from" — a 5 s clip by @MunozArthur1 of Team Cherry's Hornet animated in 3D
([post](https://x.com/indieforgames/status/2117672033178022222); kept: dev/refs/animation/2026-11-04-silksong-3d/). Watched frame by
frame (6 fps contact sheet). What it teaches, and where it lands for us:

- **Figure-ground by one accent, not by light.** A pale, low-contrast, neutral world (grey-blue ground and sky, soft shadow) and one
  saturated colour on the character (the red cloak) with a near-white mask. She reads instantly at any size, with almost no lighting.
  It's the same principle as style frame B (dark figures on a lighter world) seen from the other side: the character owns the
  strongest contrast and the only saturated hue; the world steps back. Vee's crimson can do what Hornet's red does.
- **Pose to pose, then hold.** Every action snaps to a clear key pose and holds it for a beat (the needle out, the landing crouch), then
  moves fast to the next. The holds sell impact more than speed does (our rule 7: perceived speed and impact).
- **Smears as thin white crescents.** Each strike leaves one crisp, curved, short-lived white arc along the blade's path: no glow, no
  particles. A single clean line reads better than a cloud.
- **The thrown needle on a thread.** A throw leaves a thin bright line from her to the needle, and she pulls herself along it: the
  same read as Vee's thrown blade and her grapple; a line makes the throw legible across the screen.
- **Impact on the ground, not on the screen.** Hits crack the floor into a radial spread of flat slabs that stay; the camera barely
  moves. The evidence of force persists.
- **It ends in a fade to near black**, the one dark frame, as punctuation.

Calls: the accent principle goes to the art-direction pick (FB-1215: the style frames). The hold-on-key-pose and the crescent smear go
to the next animation and effects pass as things to measure against (CS-207, CS-239).

## Tooling for the PC and the way we work (2026-11-02, FB-1205)

The user, 2026-11-02: "Feel free to install Node26 as well as all other tooling that might help accelerate your work. Feel free to do
big and wide research on all tooling thatd help improve your output and processes." Six Haiku research agents, one area each; their
claims are from search results and docs, not run here unless said. HQ's calls: **adopt** (done or doing), **spike** (a lane tries it),
**watch**, **no**.

| Area | Find | Call | Why, for this game |
|---|---|---|---|
| Claude Code | PostToolUse hook: `node --check` every edited .js/.mjs | **adopt, done** | A syntax error comes back on the edit, not 20 minutes into a landing (`.claude/hooks/js-check.mjs`) |
| Claude Code | `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` beside the Haiku default | **adopt, done** | Rule 13 pinned by the harness, not only by the hook. The hook's Workflow-by-path branch was silently dead (`require` in an .mjs): fixed |
| Claude Code | `notify_when_idle` on SendMessage | **adopt** | HQ waits on a lane without polling or waking it |
| Claude Code | Background sessions default to their own worktree | **no** (rule 15) | Start lanes from the app, never `claude --bg`, until a setting is verified |
| Claude Code | Agent teams | **no** | Experimental, ~7x tokens |
| Harness | A map from js/ files to the scenarios and checks they touch, so `--only` runs what a change can break | **spike** (the playthrough lane) | Cuts the reruns between landings; the full check stays the landing's proof |
| Harness | Playwright's `channel: 'chromium'` (full Chrome headless) and logging the real GPU path per page | **watch** | Our runs already report ANGLE D3D11 on the 4090 |
| Look | A local vision model (Qwen3-VL 4B/8B on Ollama, about 3-10 GB) pre-screening sheets for blank frames, missing bodies, HUD over a shot | **spiked 2026-11-03: triage for blanks and a chip over a card** | `dev/tools/vision-screen.mjs` (4b-instruct, ~1.3 s a frame): a chip over a card 6 of 6 with 1 false alarm in 18 frames (8b: 6); blanks by pixels; missing bodies and cut text not reliable. HQ's eye stays the gate (dev/refs/tooling/2026-11-03-vision) |
| Look | three.js r170 → r187 on WebGLRenderer, in steps with before/after frames (r180 renamed depth defines, r181 brightened rough specular, r187 changed PMREM and setViewport under render targets) | **watch** | The planned upgrade pass, before the mobile pass; WebGPURenderer would mean rewriting the ink shader and the post in TSL: **no** |
| Look | BatchedMesh / InstancedMesh for the town | **watch** | The Long Streets' cost (5-6.5 ms) is the places lane's next measurement |
| Sound | CLAP embeddings (CC0): a new sound's similarity to approved ones; FFmpeg's `ebur128` for LUFS and true peak on the offline renders | **spiked 2026-11-03** (CS-050) | `dev/tools/sound-rate.mjs`: on the 82 sounds the rejected New set changed, the approved Classic take sat closer to the approved family in 71 (87%); the likeness to the sound replaced and the trim in dB are the useful numbers (dev/refs/tooling/2026-11-03-sound) |
| Sound | Audiobox Aesthetics (CC-BY 4.0) as a quality score | **watch** | Trained on speech and music more than SFX |
| Sound | Faust (WASM), Stable Audio Open | **no** | A second language for sounds already in JS; generated audio breaks rule 9 |
| Motion | WHAM (MIT code; SMPL licence separate) for video to 3D pose | **watch** | Better than MediaPipe for real martial-arts reference; GVHMR and GENMO are non-commercial |
| Motion | NVIDIA Kimodo (SOMA checkpoints commercial-OK; SMPL-X R&D only): text plus keyframes and contacts | **watch** | The closest fit for constrained combat in-betweening, for the cast's set pieces |
| Motion | Cascadeur (commercial GUI: AutoPosing, video mocap, in-betweening) | **the user's call** | A paid tool for a human animator; this project's poses are code |
| Machine | Dev Drive (ReFS) for the checkout and npm's cache | **the user's call** | Vendor says up to 30% on builds and git; it needs a new drive or VHD |
| Machine | Node 26 LTS (26.13) | **adopt, waiting on the user's admin prompt** | Likely clears the poses warning (Node v24 here against the Mac's v26) |
| Machine | ImageMagick (or sharp/libvips) | **adopt** | The playthrough lane's contact sheets need it on the PC |

Sources: [cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging) · [hooks](https://code.claude.com/docs/en/hooks) ·
[sub-agents](https://code.claude.com/docs/en/sub-agents) · [agent teams](https://code.claude.com/docs/en/agent-teams) ·
[Playwright browsers](https://playwright.dev/docs/browsers) · [three.js migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) ·
[r187](https://github.com/mrdoob/three.js/releases/tag/r187) · [WebGPURenderer manual](https://threejs.org/manual/en/webgpurenderer) ·
[CLAP](https://github.com/LAION-AI/CLAP) · [Audiobox Aesthetics](https://huggingface.co/facebook/audiobox-aesthetics) ·
[WHAM](https://github.com/yohanshin/WHAM) · [Kimodo SOMA](https://huggingface.co/nvidia/Kimodo-SOMA-SEED-v1.1) ·
[GVHMR](https://github.com/zju3dv/GVHMR) · [Cascadeur plans](https://cascadeur.com/plans) ·
[Dev Drive](https://blogs.windows.com/blog/2023/06/01/dev-drive-performance-security-and-control-for-developers/) ·
[Qwen3-VL](https://simonwillison.net/2025/Sep/23/qwen3-vl) · [sharp performance](https://sharp.pixelplumbing.com/performance)

## "The Power to Resist", the first 22 seconds: a 6-beat metal riff on a pedal (2026-10-19, FB-1015, CS-020)

**Asked:** "another music track i found for the game to take inspiration from, only uptill the 0:22 mark though". An untagged
YouTube rip (141 s); where it is from is being asked, so no source is guessed. Kept: `dev/refs/music/72-the-power-to-resist.mp3` and
`_0-22.mp3`; separated (Demucs) and transcribed (Basic Pitch), then read with `dev/music/read-riff.py`; the note-by-note readout,
drum map and spectrograms in `dev/refs/music/transcribed/72-the-power-to-resist/README.md`. Measured, not heard.

**The source** (FB-1016, the user: "The power of resist is from Dragon ball super and I want a similar track in our game"): Norihito
Sumitomo's "The Power to Resist", *Dragon Ball Super Original Soundtrack Vol. 2* (February 2018, the series' later arcs), disc 2,
track 20 (the track list posted on Kanzenshuu, 2018-02-03). In the show it scores **"Jiren attacks" in episode 130**, the Tournament of
Power's Goku-Jiren fight (Kanzenshuu's cue list): the antagonist's onslaught, which is what the first 22 s sound like. A 2024 store
listing puts it on side D of a "Vol. 1" vinyl beside "The Ultimate Survival Battle", but that list names tracks from the later arcs and
the Vol. 1 vinyl's own list (Microids) doesn't have it, so Vol. 2 it is. Sumitomo in his own words (the Dragon Ball Official Site,
translated by Kanzenshuu): he had to set aside Shunsuke Kikuchi's brass-led Dragon Ball sound ("first I needed to cast that image
aside"); he writes a film's cues in story order, the battle music "increasingly fierce" toward the climax, each fight distinct but one
score. No primary source describes this cue's band-and-guitar sound; the transcription is the evidence for it.

**What the 22 s are:** modern metal (metalcore or djent) at **104 BPM**, no voice. Down-tuned guitars (the low C at C2) and a
distorted bass on **a C pedal in C Phrygian** (F minor's notes centred on C, its dominant). **The riff is 6 beats long**, the snare
on 2, 4 and 6, so it comes round half a bar early. Four beats of chugged C with Db and Eb stabs on the off-beats, then Ab, Db, Eb or
F, and back to C; **a high C on every beat** above it all (an inverted pedal: a major seventh over the Db). **The bass leaves for the
turnaround** and comes back on the downbeat. The build is three steps: **one guitar in mono, stopping dead** three times (−20 dB to
digital silence in 60–80 ms, no tail; around C it plays every semitone neighbour, F# against C included, always going on to G);
a tom fill; then at 0:07.3 **everything at once, the guitars doubled and panned hard** (side/mid 0.06 → 0.74) for only +3 dB. Then the
riff four times unchanged, and at 0:21.1 a sextuplet tom roll down the kit. The user's cut falls inside that roll. Levels: guitars
−16 LUFS, drums −17, bass −23; the weight at 60–250 Hz (62%), almost no sub (3.5%), bone dry.

**Why the cut is at 0:22 (a reading, not the user's words):** at 0:22.8 the pedal resolves to F minor and the riff becomes an
anthem: held chords F Ab Bb Db C F under an F held on top, +6 dB and brighter. The cut keeps the tension and leaves the arrival.
The show agrees: the cue is Jiren's attack, the menace, and the turn after it is the resistance of the title.
That arrival is the "hopeful" lift the user has rejected before (FB-770).

**What to take (the technique, never the riff):**
- **Dead stops as part of the riff.** The silences are total, with no tail, and the music comes back all at once. The fight score
  already cuts on a parry (music.md); this says the cut should be a real silence, not a duck, and the return should land as a wall.
- **Width as the drop:** one centred voice, then the same part doubled and panned hard. It costs no loudness, but a phone's
  speakers narrow it, so it has to come with something else.
- **An odd-length riff on a pedal, the bass leaving when the harmony moves:** "not typical" by construction (like core 1's 7/8,
  liked). Its colour is the Phrygian semitone, devil 1's own E–F: in E it would be E with F and G stabs, C F G/A back to E, a
  high E on every beat. That is devil 1's vocabulary, so it can sit beside the approved fight score without fighting it.

**What fits the canon** (PROJECT0 §6: "Cyberpunk combat music ... doom metal for the big moments ... magic that sounds
electronic"): the doom-metal half, in its modern form. It is dark (a pedal that never resolves within the cut), not typical, and
has no voices, as the title brief asked. **What fights it:** nothing in it is electronic. It is bright (the guitars' fizz: brightness
median 2.3 kHz, where Ushio's tracks are dark). Its arrival is the heroic anthem. A recorded guitar isn't something the code can
copy without sounding "ancient", but `fx.py`'s `doom` voice (a palm-muted power-chord chug in code) is the house version of this
sound. And a 6-beat riff realigns with the fight score's 4/4 only every 3 bars, so it doesn't divide the score's 8-bar loops: it
needs 12- or 24-bar loops, or its own grid.

**Which cue: none yet** (FB-1017, the user: "None of the fights for now, we are just testing what you would compose roughly
based off of the inspiration ... Do you have any idea how many itterations it took before devil-1 was finalised??"): sketches stand
alone first, many rounds, and where one plays comes after. **Take 1** (2026-10-21): `dev/refs/music/takes/power-to-resist-1.mp3`,
score `dev/music/power-to-resist.mjs`: the technique above in devil 1's E, the riff shrinking a beat a pass, and doom where Sumitomo
turns into an anthem (its .txt has the timeline and the measurements).

**The whole track, for take 2** (FB-1022: "It lacks the epicness of the original track I gave u"; separated and transcribed whole,
`separated/htdemucs/72-the-power-to-resist/`, `transcribed/72-the-power-to-resist/full/`): after 0:22 the arc is the anthem (0:23-0:50: +5 dB,
the top +14 dB against the low end, brightness 1.4 to 2.5 kHz), a breakdown (0:50-1:15: darker, the bass up, the drums thinning to -32 dB,
the stop-start chugs again), a build (1:15-1:45: brightness 1.6 to 2.8 kHz) and the top (1:45-2:13), cut at 2:17. **What makes it big:** more
notes at once (11 a second in the riff, 16 in the anthem, 18.5 at the top), more of them high (11% over C5, then 29%, then 39%), almost none
held (1-4% over half a second): the size is a busy high layer stacked on the band, not pads; no choir (the vocals stem holds blips); the
width near 0.6. **Take 2** (2026-10-21, `dev/refs/music/takes/power-to-resist-2.mp3`, score `dev/music/power-to-resist-2.mjs`) takes the scale and
the layering and the breakdown before the build, and leaves the anthem: the violins busy and high, the brass on the semitone, the low strings
short, the drums many, in devil 1's E.

Not checked: nothing was heard; pitches in distorted guitars are approximate; the high C could be a synth or a guitar; 0:22–0:32
was looked at only to explain the cut; nothing was composed (this pass is the study).

## Head sheets: surface, hair and eyes together (2026-10-19, CS-208)

Revisited the supplied [Vee face sheet](../dev/refs/heads/2026-10-18_user_vee_face_sheet.jpg),
[Clyde face sheet](../dev/refs/heads/2026-10-18_user_clyde_face_sheet.jpg), and their
[head detail](../dev/refs/bodies/2026-10-18_user_vee_head_and_upper_body_detail.webp)
[sheets](../dev/refs/bodies/2026-10-18_user_clyde_head_and_upper_body_detail.webp) directly.
The useful rules are a continuous forehead/cheek/jaw surface, a rounded chin (broader for Clyde), shallow eye recesses and an almond
turned upward at its outer corner. A narrow brow shelf, isolated chin mass or curved eyelid slope exaggerates features the sheets keep
quiet. Hair must be fitted and judged with the face: Vee’s locks cannot hide the outer eye, and Clyde’s crown must flow from its roots.
The rejected horns stay excluded. These generated sheets differ between views; they guide the form, not an exact 3D reconstruction.
Result and visual evidence: `dev/refs/heads/2026-10-19-rebuild/README.md`.

## Jhanzou's Combat Gods, the north star (2026-10-17, CS-238, CS-222, CS-020)

The user, 2026-10-17: "I have one of the most valuable set of references to learn from and if our game and look feel and sound anything
like those references, I'll die a happy man ... I want these references studied endlessly in hopes that our characters and look, move,
feel and sound anything like them." Read beside their verdict on the last animation pass (2026-10-16): "trying too hard to be realistic
... Her arms are all over the place, legs look ridiculous her posture looks awkward and goofy ... I want a badass samurai, ninja, katana
badass girly. Slick, clean, always effortlessly cool."

The user again that evening, asked which moments stand out: "All of them. The guy, who made these. Is what I wish I could be. Much like
him i always have extremely cool combat moves ideas in my head, but I am unable to verbalise them and I don't have the skill to animate
them either... These videos, the fx work, the animation, the pacing, the animation timing... is the closest thing to what's brewing in my
head all the time. And I just wish somehow, I pray to god, you can understand it too, and hopefully we can create some semblance of it in
our game." **Part 9 is for that: a name for every beat in the films, so a move can be said out loud and built** (the short version:
`docs/COMBAT_GODS_VOCABULARY.md`).

**The films** (`dev/refs/combat-gods/`, Git LFS; the YouTube descriptions in `descriptions.txt`): *Combat gods* (2019-06-06, 6:08, 56 M
views), *Combat gods II* (2022-12-17, 14:24), *Combat gods REMAKE* (2026-10-16, 8:00), all 1080p24. Two flat-coloured fighters, Shinji
(yellow, cyan eyes) and Jun (dark red, white or orange eyes), on a dusk beach under a dark sky. **What they are, corrected:** hand-drawn 2D,
not 3D. II's and the Remake's credits show each shot as "Rough" pencil beside "Clean-up" colour (II 13:39-13:59, Remake 6:31-6:52;
animators Jhanzou, Dillongoo, Wolf D), and the Remake's description says "Stick figure models redrawn from start to finish". The Remake is
the 2019 film redrawn: the same beats in the same order, the same duel choreography (2019 3:19+16 is Remake 4:12+14), new scenes added.
**Where the choreography comes from:** the 2019 description lists its "Copied scenes": Naruto vs Sasuke's final battle (credited "Shing
Yamashita"), Kakashi vs Obito (Henry Thurlow), Naruto vs Momoshiki (Weilin Zhang), Sakura vs Sasori ("MasaharuWatanabee"), The Legend of
Korra (In-Seung Choi), Fog Hill of Five Elements, Hyun's "One vs many" and the "Dominate" collab; the credits thank Norio Matsumoto,
Hiroyuki Yamashita, **Arifumi Imai** and Weilin Zhang (`keys/_credits.jpg`). So Combat Gods is TV-anime sakuga, Imai's school among it,
stripped to a silhouette: no faces, no costume, no rendering, only pose, timing, camera, effect and sound. That is why it is the right
standard for our ink-black heroes, and why it agrees with rule 7. **Music:** taiko (Kodō, Wadaiko Matsuriza) and Jeff Williams in 2019 and
the Remake; Sybrid's "Supercharger", Oscar Graae Madsen and Kevin MacLeod in II.

**How it was studied** (rerun: `dev/refs/combat-gods/method/`): a 1 fps map of each film (`sheets/overview/`), then every second frame of
every fight, 29 sequences, 297 sheets of 8 × 6 frames, each frame labelled `m:ss+ff` (`sheets/<film>_<nn>-<sequence>_<start>.jpg`);
full-size key frames and every-frame strips (`keys/`); per-frame numbers for all 40,000 frames (new drawing or held, brightness, cuts,
the camera's shift by phase correlation); `dev/tools/research/freezes.py` for hit-stops; the audio against the flash frames (librosa
onsets, band energy, EBU R128 loudness) and six spectrograms with the flash frames marked (`sound/`). Haiku agents were not needed: one
session read the sheets itself. Jhanzou's own process is not written down anywhere findable: two searches found only scraped pages
(one claims FlipaClip, unverified), so the films and their credits are the source.

**The map** (Remake, the one to study first; the 2019 film has the same beats ~1 min earlier): 0:35-1:12 the walk-in and the sprint ·
1:12-1:30 the first exchange · 1:30-2:00 one against four · 2:00-2:28 the knife · 2:29-2:56 the aura clash · 2:56-3:59 the horde · 4:00-4:47
**the sword duel** (the closest thing to our parry) · 4:47-5:20 the last punches and the X-ray finisher. II: 1:04-2:20 the stare-down ·
2:20-3:12 the first exchange · 4:00-4:45 the kunai and the one-inch punch · 5:30-6:56 the village burning (flashback) · 7:00-7:34 the
power-up · 8:12-9:30 the mob and the swords · 10:04-11:11 the beaten talk · 11:11-11:50 the last rush.

### 1. Bodies between blows

- **The hero is the still one.** In the close trapping exchange (Remake 1:21+10 to 1:23+02, `keys/remake-2026_1m21s16_*`, `_1m22s20_*`)
  Shinji's torso stays upright and his head barely moves through six exchanges in 40 frames; the deflections are forearm turns and an open
  palm, the counter a straight arm from a square shoulder; the chin tucks behind the raised shoulder when he covers. Jun lunges, leans and
  over-commits. The calm one reads as the stronger one.
- **The rest pose is low and quiet.** Between heavy blows (Remake 4:37+18, `keys/..._4m37s18_*`) Shinji sits in a deep wide crouch, the
  blade level ahead of him; Jun stands tall with the blade cocked over his shoulder, point back. Both hold for 8 frames, nearly still (the
  frame changes by 1 to 2 of 255 a frame).
- **Menace is a loop, not a performance.** Jun's ready pose in close-up (Remake 1:07+04 to 1:09+22) is one 12-frame cycle of circling arms
  played six times. Shinji in a stare-down stands loose with the arms down; the eyes glow and the hand closes into a fist in an insert
  (Remake 0:41-0:44, II 2:04-2:06).
- **Every fight pose is one readable silhouette:** limbs apart from the body, nothing crossing the torso in the wide shots, the figure
  20 to 27% of the frame's height there. Detail never carries a pose, because there is none.

### 2. The hit

- **The strike itself is not shown.** Every frame of the heavy-blow cycle (Remake 4:36+06 to 4:37+13,
  `keys/remake-2026_4m36s06_heavy-blow-cycle_every-frame.jpg`): Jun's blade recoils up as a one-frame crescent; he holds it cocked for 8
  frames; a 2-frame coil of the shoulder; then **the blow is a white-out** (1 frame, the frame's brightness from ~75 to 180 of 255), a white
  bloom with a ring (1 frame), the ring and sparks (1 frame), and he is already in the follow-through. Before, light, after: you never see
  the middle of the swing. Grey's reel (below) found the same "reveal".
- **Rhythm by weight.** Light clashes in the wide duel come every 4 to 8 frames (median 5, 0.21 s: 28 flashes from 4:12+14 to 4:20+00,
  `sound/remake_4m12_light-clashes.png`); heavy ones every 13 to 15 frames, with 8 frames of stillness between (4:36 to 4:38). Each heavy
  blow drives the defender a level lower: standing, one knee, both knees, flat (4:36+06 to 4:39+08). Weight is in the defender's body.
- **No hit-stop at all.** `freezes.py` finds no whole-frame stop inside any fight of the three films (the only ones are title cards and
  dialogue). In the fights 90 to 100% of frames are a new drawing: they are drawn on ones, at full 24 fps (rule 8 agrees). What reads as a
  hold is a **moving hold**: the red impact frame after the opening slaughter (Remake 4:00+04 to 4:01+00, `keys/..._4m00s10_*`) is held 20
  frames but settles (the frame's change falls 24, 20, 14, 10, 7, 3, then ~1.5 a frame), with a chromatic jitter on its first and last frame;
  the hand-catch (4:45+06 to 4:45+20) holds 14 frames while sparks drift.
- **The smear is a solid white crescent,** the blade's whole arc filled from the hilt out, brightest at the tip edge (`keys/..._4m02s06_*`),
  living 1 to 3 frames, then gone; the blade itself is drawn at the end of it. In a string a crescent appears on almost every swing, contact
  or not (`keys/remake-2026_4m13s00_light-clashes_every-frame.jpg`).
- **Every clash, three layers in three frames:** a bloom (1 to 2 frames; the whole frame goes up 50 to 100 of 255, the figures washed
  out), a thin expanding ring at the contact (2 to 3 frames), and a cloud of spark dots that keeps drifting for 6 to 10 frames, so sparks
  from three clashes overlap. Big clashes add radial spikes and a cone of light.
- **The victim answers with the world, not a flinch:** a kill in the horde costs one dark frame and a spray of blood the body flies
  through; a decisive cut gets one inverted-colour frame (Remake 4:22+12); a finisher gets an X-ray of the skull and bones (Remake 4:03+20,
  5:17-5:18; II 2:51, 8:26, 9:29).

### 3. Locomotion and traversal

- **Speed is a line, not legs.** The sprint (Remake 1:10+16, `keys/_bodies-and-runs.jpg`) is one straight diagonal from the back foot to
  the head at about 40° above the ground, the front knee high, the forearm across the face. Running with the sword (4:06+10) the torso is
  near horizontal (~65 to 70° of lean) and the sword arm stretches straight back, **the blade continuing the body's line** behind her; at
  4:01+20 the blade trails from the hip to the ground, a rudder. Jun's dash (1:00+20) is the Naruto run: lean ~50°, an arm straight out.
- **The cycle is fast and small on screen.** A stride is 6 frames (Remake 0:59+16 to 1:02+10; 4 steps a second), the runner small in a
  side shot that tracks with them, the far hills sliding 24 to 36 px a frame (1.3 to 1.9% of the width) while the runner holds the frame.
  A cut during the run doesn't stop it (4:07+04: a crescent through a body, a flash, and the run goes on).
- **The dash is two frames.** The stand-off before the first clash (Remake 4:10+06 to 4:11+00): an extreme wide, both fighters a few per cent of the
  frame's height, at its two edges, 18 frames of nothing; then a 2-frame cyan streak, a full white frame, and they have passed each other. The
  approach at 1:12+10: a top-down extreme wide, two specks running in, then the first contact is a white-out.
- **Leaps tuck** (II 2:40+06 to 2:40+16, Remake 3:22+04): knees to the chest, arms folded, a small ball in the air; the long pose is saved
  for the landing.

### 4. The camera

- **Exchanges play in a locked wide side shot, in one take.** The duel's main string is a single shot from 4:12+14 to about 4:25 (~10 s,
  ~50 clashes) with only flashes in it; the first exchange holds wide for 6 s at a time (Remake 1:14 to 1:21). The figures are small, both
  always in frame, read side-on like a fighting game.
- **Close-ups are inserts of 4 to 10 frames** on the beat that matters (a trap, a catch, the eyes, a fist closing). The aura clash and the
  finishers cut fastest (shots median 0.25 to 0.33 s; the Remake's duel 0.46 s); stare-downs and talk hold 2 to 10 s. The horde is one
  long tracking wide (2:56-3:59, shots median 0.67 s, the longest 6.4 s).
- **The camera answers a hit barely.** Heavy clashes jolt it 8 to 20 px (about 1% of the frame) for 3 to 4 frames, then it is still
  (phase correlation, 4:36 to 4:39); in the wide it drifts slowly (4 to 30 px a frame) to keep both in. No zoom on a clash in the wide.
- **Angles for drama, rarely:** a low angle under a leap (II 2:40), a Dutch tilt for the kunai in the dark (II 4:20-4:23), top-down for
  the approach (Remake 1:12), a close tracking shot along a blade (4:44+08).

### 5. Light, colour and FX

- **The ground is mid-tone, the figures flat, white is reserved.** Fight frames average 61 to 73 of 255 (a brown beach, a near-black sky
  band); the bodies are flat saturated colour with no shading; **pure white belongs only to the blade, the smear, the sparks, the flashes
  and the eyes.** The eyes are the only light a body carries: two glints locate the head in a wide shot.
- **For a set piece the world itself changes:** the air clash goes to a near-black void with vertical streaks (Remake 4:25+20 to
  4:29+08, 2.6 s; `keys/..._4m26s04_*`), where every clash is white on black, exactly our look; the multi-kill is white silhouettes on
  red (4:00+04); the kunai deflections in the dark (II 4:21-4:23) are tiny 4-point white stars and thin rings on near black; the
  transformation is a strobe of black-and-white manga frames, 2 frames each (II 7:01+18 to 7:02+04).
- **One dark frame per kill.** In the horde (Remake 2:56-3:59) each kill drops the frame to 12 to 36% of its brightness for **exactly one
  frame**, 45 times in 63 s, about every 18 frames (the 2019 film: 43 times, the same). It is the world's light cut on the blow: our
  rule 3, at 42 ms.
- **Debris is flat:** white cel dust puffs on a landing and a slide, a tall brown dust plume after a slam (4:29+12), blood as flat dark red
  splashes and a smear on the sand.

### 6. Sound

- **Mastered loud and dense:** -8.3 LUFS (2019 and the Remake), -10.5 LUFS with a loudness range of 23 LU (II, the dynamic one). Through
  the Remake's fights the level never leaves -4 to -9 dBFS: the score never stops (taiko and orchestral percussion), and **the score is the
  bed of impacts.** A light clash adds only 1 to 3 dB: a short broadband tick (thin vertical lines to 16 kHz in the spectrogram), no long
  ring, riding the drums.
- **Every visual hit has its sound:** 28 of 28 flashes matched to an audio onset within 70 ms; median, **the sound leads the flash by
  ~40 ms** (one frame), so the ear gets the contact as the eye gets the light.
- **Heavy adds both ends:** heavy clashes add +8 to +12 dB under 80 Hz and +7 to +8 dB above 4 kHz at once (4:36 to 4:38), each preceded
  by a dip of 6 to 10 dB for 150 to 300 ms: a breath before the blow.
- **The biggest blow carves out the top:** the one-inch punch (II 4:27 to 4:36, `sound/ii_4m27_one-inch-punch.png`): the mix fades from
  -10 to -50 dBFS over 1.3 s; the fist lands full-band; the punch itself is +10 dB sub and +12 dB low while the mids and highs drop 10 to
  12 dB under what came before. A boom with the air taken out.
- **Silence before the end:** II 11:27 to 11:38 (`sound/ii_11m26_silence-then-blow.png`): after a hit the mix falls to -55 dBFS and stays
  there about 8 s, with only small foley ticks and a whisper, before the last rush comes back at full level. The 2019 film and the Remake
  have no silences in the action at all.

### 7. The Combat Gods standards (a rule each; the timestamp is where to look; ⚠ where Counterstance does otherwise today; revised the same evening by the frame-by-frame study, part 8)

**How to apply them** (the user, 2026-10-19, FB-1001: "Combat gods should be used more as a reference for combat and I like serious combat
moments. Not casual little fight here and there"): the films' standards are for the serious fights (duels, bosses, the Counter, a streak),
the full presentation escalating into them; ordinary mobs stay lighter. A standard is a technique to learn, never a scene to rebuild.
Built in so far: the white smear (5; 2026-10-18, FB-975); 2026-10-19 (FB-1014), narrowed to the serious moments: every clash's ring and
dots, the bloom and the frame's wash a heavy parry's only (6), one dark frame a serious kill's only (7), a heavy blow's jolt (11), at
most 3 full-frame flashes in any second.

1. **In a close trade the defender is still; the attacker moves.** The defending torso and head hold one line; the forearm, the hand
   and the blade do the work (Remake 1:21+10). (Narrowed by part 8: across all 21,840 action frames the readers describe Shinji and Jun
   as still about equally often, 15 to 33% of frames each, so the stillness belongs to whoever defends, not to the hero alone.) ⚠ Vee's strings turn her whole torso 30 to 36° each way per cut (veemove.js's knife string, the keys at lines 77-84: yaw 34, -30, -36, 30).
2. **Show before and after, hide the middle in light.** A coiled pose, 1 to 2 frames of white (a crescent or a white-out), then the
   finished follow-through (Remake 4:36+06, every frame).
3. **Light hits every 5 frames, heavy every 14 with 8 frames of stillness; the defender sinks a level per heavy blow** (4:12-4:20,
   4:36-4:39). Weight is the defender's body, never the clock.
4. **No hit-stop. Holds are moving holds:** a pose that settles while sparks, dust and blood keep moving (4:00+04, 4:45+06); a held
   body is redrawn on twos and moves 0 to 17 px a drawing, never frozen (4:36+11 to 4:36+19).
   ⚠ combat.js freezes every parry 45 ms (heavy 100, capped at 55): the films use none, and the flash does the job (rule 2 already caps it;
   zero is the films' answer).
5. **A smear is a solid white crescent from the hilt, 1 to 3 frames, then gone** (4:02+06). ⚠ `FX.crescent` (fx.js) lives 0.32 s, about
   8 frames, and is red-rimmed amber; for our look the colour can stay, the life should be a third.
6. **A clash is three layers in three frames:** a 1 to 2 frame bloom, a 2 to 3 frame ring, a cloud of spark dots that drifts 6 to 10
   frames (4:13+00, every frame). ⚠ fx.js rings live 0.35 s (8 frames) and sparks 0.35 s: the ring longer than the films', the sparks shorter.
7. **One dark frame per kill** (the horde, 2:56-3:59: 45 single frames at 12 to 36% brightness). ⚠ deflect.js puts the lights out for
   0.5 s on a parry (0.85 heavy, eased back): the user's approved darkness stays (rule 12); the films' 42 ms blink is a second tool, for
   kills, chains and crowds, where a half-second dark would never let the light back.
8. **Speed is one straight line from the back foot to the head, 40 to 70° of lean, the blade continuing it behind** (1:10+16, 4:06+10,
   4:01+20). Agrees: veemove.js leans 46°, 58° and 66° at the run, the sprint and the rush, built on the user's drawing of the same line.
9. **A dash is stillness, a 2-frame streak, then the after-pose** (4:10+06 to 4:11+06).
10. **Exchanges read wide and side-on, both fighters in frame; the wide holds through a string, and when the view changes, the cut
    hides in a flash or a dark frame:** a third of all action cuts (195 of 589) sit on or beside one, two to three times chance; the duel's side-on string
    changes framing three times inside clash flashes (4:14+13, 4:15+02, 4:20+07; corrected from "one take" by part 8). Close-ups are 4
    to 10 frame inserts. Our composed shots (render.js's `cine`) can change view on the parry's blackout the same way. ⚠ We can't cut and the camera never turns by itself (rules 5 and 6); what we can take is the distance: render.js's
    orbit sits 4.2 m behind the shoulder and adds a punch-zoom on a heavy parry, where the films pull back and hold.
11. **The camera answers a heavy hit with a 1% jolt for 3 to 4 frames, no more** (4:36). ⚠ render.js's trauma shake is rotational and
    builds with trauma; the films' answer is smaller and shorter.
12. **White is reserved for the blade, the smear, sparks, flashes and the eyes; bodies are flat silhouettes; the eyes are the only light a
    body carries** (1:12+04, 4:08). Agrees with our look, which is darker still, so a full-frame flash on our black is harsher than theirs:
    keep ours local.
    **The eyes, seen for CS-190 (2026-10-17):** close up a pointed white blade, slanted, with a cyan glow and a level streak through both
    (Remake 1:12); a glare is the same blades on a dark head (1:07); in profile and far off, one slit and a long thin level streak
    (Remake 0:39, II 2:01). The streak is what finds the head; built so in Try options → Eyes (`dev/refs/eye/2026-10-17_eyes_vs_film.png`).
13. **For the set piece, change the world:** a black void with streaks for the air clash (4:25+20), white on red for the multi-kill
    (4:00+04), one inverted frame for the decisive cut (4:22+12). `FX.impactFrame` (fx.js) and the Ink phrase are our start.
14. **Sound leads light, and every visual hit has its sound** (28 of 28, 4:12-4:20): by 12 ms on a light clash, 30 ms on a kill,
    48 to 68 ms (two frames) on a heavy clash or a landing, 77 ms on a leap's push-off (part 8).
15. **The score is the impact bed; a clash is a short tick on it; heavy adds the sub and the air together, after a 150 to 300 ms dip;
    the biggest blow is a boom with the highs carved out, after a fade to near silence** (4:36; II 4:31-4:33). ⚠ audio.js's parry is a
    layered ring, mass, shing and scrape (Ashina's ring, rule 3, approved): keep it; what the films add is the dip before the heavy and the carve on the
    biggest. fightmusic.js (CS-020) is where the score as a bed of hits belongs.
16. **Silence before the end:** ~8 s of near silence before the last exchange (II 11:27-11:38). heavy.js hushes the sound at a finishing
    kill (`Sound.hush(0.3)`); the films hush before it.
17. **Weight is the sub's length and the snap's height** (part 8's table): a light clash's sub lasts ~40 ms (snap +9 dB over the score),
    a kill's ~100, a heavy clash's ~130 (+16), a finisher's ~300 (+15), the one-inch punch's ~850 (+28); the crunch hardly changes and
    sits high, ~2 to 2.5 kHz. ⚠ audio.js's `thump()` holds 0.35 s unless a call says otherwise, and `crunch()` centres at 650 Hz: the
    films scale the thump's length with the blow and keep the crunch bright.
18. **A clash doesn't ring:** a bright burst over 1 to 18 kHz, gone in 150 to 250 ms (all 20 sword clashes; `sound/hits/`). ⚠ the parry's
    `modal('katana')` rings out to ~0.5 s: that is Ashina's ring (rule 3, approved) and it stays; the films' burst without the bell is
    an option beside it (a light parry, a chain), never in its place.
19. **A pitched whoosh rises into every sword hit:** a tone climbing ~200 to 400 Hz over the last 150 ms, cut at the contact (all eight
    heavy clashes, 4:36-4:38 and 2019's twins). ⚠ `air()` sweeps unpitched pink noise; the films' lead-in is a tone.
20. **The biggest blow ends on a long low falling tone with the top emptied:** a 20 ms crack, then a held tone near 100 to 160 Hz falling
    over 0.7 to 0.9 s while nothing above 1 kHz stands over the score, after a fade to near silence (II 4:31-4:34, 2:51+04, 9:28+18).
21. **The score is cut to the fight, the fight never to the score:** the track jumps to keep its accents with the action (~20 jumps in
    the Remake's duel cue, a dozen in II's "Supercharger"); the hits sit on its beat no more than chance. Agrees: fightmusic.js never
    puts the player on a beat and restarts its loops on a Counter's strike; the films carry the same idea through every beat.
22. **The score comes in with the first move and holds the whole fight; withholding is the big film's tool:** the Remake's drums enter
    with the first sprint (~0:57) and stay above −12 dBFS to the finish; II drops to near silence in the stare-down, the talk and for 10 s
    before the last rush. ⚠ fightmusic.js enters on a bar line with a pickup once an enemy is within 30 m: the films enter on the
    action's first move.
23. **Bodies on ones in action, twos in holds, the two fighters staggered,** so the frame itself changes every frame (54 to 97% of new
    drawings on ones). Agrees with rule 8; at our 60 to 120 fps the lesson is the breathing hold of standard 4, not stepping.
24. **A power effect can pulse on alternate frames** (the aura clash's beams, Remake 2:45+02 to 2:45+13 and 2:47+11 to 2:47+23: on,
    off, on). Behind the flashes setting (rule 10), and never on a parry.

### 8. The frame-by-frame study: every frame, every sound (2026-10-17, evening)

The user, through HQ, the same day: "you don't understand how important those videos are, I need you to analyse those videos on a frame
by frame basis. Including sfx and music! ITS VERY IMPORTANT! that you understand it as much as possible!" Everything below is in
`dev/refs/combat-gods/` (LFS) with the scripts in `method/`; parts 1 to 7 above stand, and part 7's list is revised by what follows.

**Every frame.** All 41,100 frames as one sheet per second (`frames/<film>/<mm-ss>.jpg`: the second's 24 frames, 6 × 4, each
labelled `m:ss+ff`; 369 + 480 + 865 sheets). A machine table of every frame (`tables/frames-<film>.csv`): the flash, the dark frame,
the white coverage and the largest white shape (the smear), each fighter's box, travel and how far the body moved with the travel
taken out (px at 1920, upper and lower half), the camera's shift on the horizon band, the shot. Every detected shot with its first,
middle and last frame (`shots/`, `tables/shots-<film>.csv`), described in words by a reader (`agents/shots-<film>/descriptions.csv`).
Every frame of the 25 action sequences (21,840 frames) in readable columns (`tables/exchanges/<sequence>.csv`: who moves, which half,
the smear, the flash, the dark frame, the camera in px), and beside each a reader's words for every frame (`agents/<sequence>_p<n>/
notes.csv`: the cut it saw, the framing, what Shinji's and Jun's bodies do, what the effects do; 33 Haiku readers, one stretch each,
`agents/INSTRUCTIONS.md`). The numbers below are the machine's, checked against the sheets; the readers' words describe, and where a
reader saw a cut the machine missed, it is listed with the shot list.

**The editing rhythm** (`method/editing.py`; the shot lists corrected by the readers, `tables/cuts-corrected-<film>.csv`: the machine's
541 cuts plus 134 a reader saw away from any flash; action shots median 0.83 to 1.0 s):
- **The cut hides in the light.** A third of the action cuts (195 of 589 on the corrected list: 55 of 160 in 2019, 62 of 175 in the
  Remake, 78 of 254 in II) fall on a flash or a dark frame or the frame beside one, where chance would put 12 to 16% (the share of frames
  that are or touch one): two to three times chance. The white-out or the dark frame is where the camera changes, so the eye doesn't see
  the edit. The duel's long side-on take changes framing three times this way (Remake 4:14+13, 4:15+02, 4:20+07).
- **Calm sequences hold, fights cut fast** (on the machine's cuts; the readers' additions shorten the fast ones further): shots median 3 to 12 s in the openings and the first trades (Remake 1:12-1:30: 4.8 s; 2019's
  1 v 1: 12 s), 0.5 to 0.6 s in the duels (Remake 0.58 s) and 0.17 to 0.5 s in the finishers (Remake 0.50 s; II's knife and one-inch
  punch 0.17 s). Every film accelerates: walk-in, first trade, the clash, the horde, the duel, the finish.
- **Into a hit:** the shot right after a big hit (a flash 60+ over the frames before, or a dark frame) is short (median 0.4 to 1.5 s:
  the finisher 0.38 s, the duel 1.0 s, the horde 0.83 s); the hits themselves play inside the held shots (a length-weighted figure, so
  only a tendency: long shots hold more hits).

**The bodies, frame by frame** (`tables/exchanges/_stats.json`, the readers' notes):
- **Mostly on ones, with twos.** Of each fighter's new drawings, 54 to 97% come one frame after the last (ones), 3 to 34% after a held
  frame (twos), under 8% after two (threes). Runs and dashes are nearest to all ones (Shinji's walk-in and sprint 94 to 97%); the slower
  beats and holds go to twos, and **the two fighters' twos are staggered** (in the heavy-blow hold Shinji redraws on even frames, Jun on
  odd), so the frame itself changes every frame. Rule 8 (standard frame rate) agrees: the picture is on ones; only a held body breathes
  on twos.
- **A hold is a redrawn hold:** in the heavy-blow hold (Remake 4:36+11 to 4:36+19) each body moves 0 to 17 px a drawing (at 1920 wide):
  alive, not frozen.
- **Stillness belongs to the defender, not the hero:** on the 13,841 action frames where both are in shot, the readers describe Shinji as
  still on 16 to 31% and Jun on 15 to 33% (2019 16/23, the Remake 21/15, II 31/33): the one being attacked holds, whoever it is.
- **The menace is a loop:** Jun's ready pose in close-up (Remake 1:07+04 to 1:09+22) repeats exactly (the reader matched the tiles at
  37 to 41 dB PSNR).

**The sound of each hit** (`method/sfx.py`, `tables/sfx-hits.csv`, crops `sound/hits/<type>/` and one sheet per type `sound/hits/
<type>.png`; 53 hits of nine types across the three films). The masters are limited to 0 dBFS (every hit peaks there), so a hit never
rises in level: it rises in **spectrum and shape**. Each hit is read against the score's own median spectrum around it (2.4 s): the dB
figures are how far it stands above the score in that band, the lengths how long it stays 3 dB above. In audio.js's terms (snap: the
2-20 kHz transient in the first 12 ms; crunch: 250 Hz-4 kHz, 12-120 ms; thump: under 120 Hz, 12-350 ms; air: the whoosh in the 150 ms
before; modal: a ring 150-600 ms after; slap/space: 350-900 ms):

| hit (n) | sound vs flash | air before | snap | crunch | thump | sub lasts | mids last | highs last | ring / space | the dip before |
|---|---|---|---|---|---|---|---|---|---|---|
| light clash (12) | 12 ms ahead | +5 dB | +9 | +5 | +3 | 38 ms | 156 ms | 152 ms | +5 / +5 | none to speak of |
| kill, the horde (12) | 30 ms ahead | +4 | +7 | +4 | +3 | 100 ms | 61 ms | 168 ms | +4 / +4 | none |
| heavy clash (8) | 48 ms ahead | +5 | +16 | +8 | +4 | 132 ms | 231 ms | 170 ms | +6 / +6 | −7 dB, ~0.5 s before |
| land (3) | 68 ms ahead | +3 | +11 | +7 | +5 | 293 ms | 328 ms | 142 ms | +3 / +3 | −5 |
| X-ray finisher (5) | 54 ms ahead | +7 | +15 | +8 | +6 | 299 ms | 93 ms | 189 ms | +3 / +4 | −4 |
| first contact, body hit (4) | 13 ms ahead | +5 | +13 | +9 | +7 | 384 ms | 406 ms | 396 ms | +7 / +7 | −6 |
| dash into contact (4) | 16 ms ahead | +5 | +22 | +10 | +8 | 416 ms | 599 ms | 272 ms | +11 / +9 | −6 |
| one-inch punch (2) | 28 ms ahead | +10 | +28 | +8 | +8 | 855 ms | 194 ms | 264 ms | +5 / +5 | **−21 dB** |
| leap, take-off (3) | 77 ms ahead | +2 | +1 | +2 | +5 | 55 ms | — | — | +6 / +7 | −6 |

What the crops show beyond the numbers:
- **Weight is the sub's length and the snap's height,** almost nothing else: from the light clash (snap +9, sub 38 ms) through the kill,
  the heavy clash and the X-ray to the one-inch punch (snap +28, sub 855 ms). The crunch barely moves (+4 to +10) and centres high,
  ~2.0 to 2.5 kHz (what rises above the score; the score fills the low mids).
- **No hit rings.** No type carries a long tonal ring: the highs are gone in 140 to 400 ms, and the narrow peaks the ring test found are
  the score's own tones. The clash is a short bright burst (1 to 18 kHz, ~100 to 230 ms), not a bell.
- **A pitched whoosh leads every sword hit:** in the 150 ms before a heavy clash a tone rises from about 200 to 400 Hz and stops at the
  contact (`sound/hits/heavy_clash.png`, all eight); light clashes carry the same arc, shorter. The dash into contact rises higher
  (800 Hz to 2 kHz, Remake 1:13+18).
- **The biggest blows end in a long low tone with the top emptied:** the one-inch punch (II 4:33+04) and II's X-ray finishers (2:51+04,
  9:28+18) are a 20 ms broadband crack, then a held low tone near 100 to 160 Hz that falls slowly over 0.7 to 0.9 s, while nothing
  above 1 kHz stands over the score for most of a second.
- **Sound leads light,** every type: 12 ms (light clash) to 77 ms (a leap's push-off); heavy hits 48 to 68 ms, two frames ahead.
- **The horde against the duel:** the horde's bed is 2 dB hotter (−5 against −7 dBFS) and its kills stand lower over it (snap +7
  against the duel's +9 light and +16 heavy), one every ~18 frames against a clash every 5: in a crowd each kill is a smaller, quicker
  sound, and the dark frame carries it.

**The music** (`music/`: the cue sheets `cues-<film>.json` by landmark fingerprints against the tracks the descriptions name, in
`music-sources/`; Demucs stems in `stems/<film>/`; Basic Pitch MIDI in `music/midi/`; the score against the picture `music/
score-map-<film>.png`; per cue, the stems' shares `music/stems-per-cue.csv`; the tracks' tempo and key `music/sources.json`):
- **The cues.** 2019 and the Remake: taiko under the openings (Kodō's "O-Daiko", 136 bpm, the Remake's walk-in 0:35-0:52; Wadaiko
  Matsuriza's "Kabuki Gomen-Jyo", ~103 bpm, the first trades, Remake 0:59-1:43, 2019 0:10-1:16), then "Epic Fight Battle Music ~Metal
  Orchestral~" (103 bpm, E minor) from the horde through the duel (Remake 2:51-4:57, 2019 2:00-4:02), then the "Red Like Roses Part II"
  metal cover (~108 bpm, with vocals) for the finisher (Remake 4:55-5:08, 2019 4:01-4:19). II: an hour-long "Dance of the Demons" war-
  drum loop under the stare-down and first exchange (117.5 bpm; a loop, so its positions can't be pinned), Sybrid's "Supercharger"
  (117.5 bpm, D# minor, electronic) from the end of the flashback through the power-up, the mob and the long fall (6:16-10:05), and
  Kevin MacLeod's "Dark Times" (A minor) under the relic scene and the credits (12:22-14:11). Stretches the fingerprints could not
  name are listed as unidentified (the taiko under heavy effects, the aura clashes).
- **The music is cut to the action, not the action to the music.** The Remake's horde-and-duel cue jumps inside the track about 20
  times (film 3:34 plays the track at 2:22, 3:38 at 1:32, 3:49 at 1:43, 3:51 at 2:39 ...); II's "Supercharger" jumps a dozen times. And
  the hits don't land on its beat: 23 to 34% of the flash and dark frames inside identified cues fall within 2 frames of a beat, which
  is what an even spread gives (29 to 33%). Rule 6 agrees (no quantising an action to a beat); what the films add is the other half:
  **the score is edited around the fight.**
- **Enter, hold, leave.** The Remake's score is near silent under the walk-in (−37 to −25 dBFS, the "other" stem, the drums out) and the
  drums come in with the first sprint (~0:57), then the score never drops under −12 dBFS through the horde and the duel (one stretch
  holds 41 s, 3:18-4:00) and leaves after the finisher (5:33). 2019 is the same shape. **II withholds:** quiet pockets under −30 dBFS
  through the stare-down (1:14-2:17, six of them, 1 to 11 s), the flashback, the beaten talk (10:02-11:11) and **10 s before the last
  rush (11:28-11:38)**; its loudness range is 23 LU against 13 and 17.
- **What the score is made of:** in the fights the drums stem holds 75 to 99% of the energy (where Demucs also puts the effects); the
  tonal stems rise in the quieter stretches (the Remake's finisher 4:34-4:50: other 29 to 45%, vocals up to 25%). Taiko and metal-
  orchestral percussion are the bed; melody is rare and short. The level of the score itself: −7 to −13 dBFS per cue in the fights,
  −25 to −37 under the walk-in. dev/music can make the bed (BBC Symphony Orchestra's percussion, `fx.py`'s sub booms and braams, the
  kits); there is no sampled taiko in it today.

**Jhanzou's process.** Nothing he has written about it is findable (four searches; one scraped page claims FlipaClip and InShot,
unverified). The films say what there is: the 2019 description lists the anime fights its choreography copied (the top of this section); the
credits of II and the Remake show each shot's **rough beside its clean-up** (II 13:39-13:59, Remake 6:31-6:52, `keys/credits_*`):
the roughs are a few strokes, a circle head, one line of action, limbs as single lines, **and the smear's crescent is already in the
rough**: the effect is part of the pose from the first drawing. Other animators rough (Dillongoo, Wolf D in II); Jhanzou corrects and
cleans up every shot and does the backgrounds, the effects and the sound edit himself ("Animation/VFX/BG & Sound editing by Jhanzou").

**Not verified:** the readers' words (33 Haiku readers; spot-checked against the sheets in three sequences, not line by line); the shot
lists outside the action sequences (the shot writers flagged 188 of 544 detected shots as possibly holding more than one, mostly titles,
the flashback, the talk and the credits, where no frame reader corrected the cuts); the sound
can't be separated from the score (the "above the score" reading measures what rises over it, so a quiet layer under the score is
invisible); the thump's pitch per type (too noisy against the score's bass, not reported); the tracks' keys from the chroma (the taiko
tracks' keys mean little); "Lance Conrad, Darkness" and "Rising Knight" (II's credits) not matched; the Basic Pitch MIDI not read note
by note; nothing heard by ear.

### 9. The vocabulary: a name for every beat (2026-10-17, night)

The user cannot put the moves in their head into words ("I am unable to verbalise them"); this part gives them the words. Every beat
below recurs in the films; each has a plain name to say out loud, what the body does frame by frame, how long, what the camera does,
what the sound does, where to see it, and the Counterstance move nearest to it (✔ already ours in some form; ⚠ ours differs; none).
**Say them in order and a session can build it:** "a Heavy into the Sink, then the Two-Frame Dash and a Slaughter Pass, Dark Frame on
each kill". The short list the user can read on its own: `docs/COMBAT_GODS_VOCABULARY.md`.
**Where:** R = the Remake, II = Combat Gods II, 19 = the 2019 film; `R 4:36+06` is minute 4, second 36, frame 6, and its sheet is
`dev/refs/combat-gods/frames/remake-2026/04-36.jpg` (II: `frames/ii-2022/`, 19: `frames/2019/`). Sound rows refer to part 8's table.

**Stillness and the stand-off**
1. **The Far Stand-off.** Both fighters tiny at the two edges of an extreme wide; nothing moves for 18 to 24 frames; then both vanish
   toward the middle. Camera: extreme wide, locked, the fighters a few per cent of the frame. Sound: the score alone. See R 4:10+06 to
   4:10+23, 19 3:17+04, II 2:09 to 2:13. Nearest: none (a fight's or a boss's opening).
2. **The Stance-up.** The enemy settles into his stance early (about 12 frames, II 2:14+06 to 2:14+12) and holds; the hero stays
   upright, arms down, until the last moment, then drops into stance in about 10 frames (II 2:18+14 to 2:19+01); cut to a held close
   insert of the stance (24 frames and more, II 2:19+02). Sound: the score low. Nearest: Vee's calm idle into her guard (none exact).
3. **The Eye Glint.** Extreme close on the eyes: two glowing slits, a horizontal lens streak across them for 1 to 2 frames; held 1 to
   4 s; often left on a dark frame. See R 0:45 to 0:48 (Jun), R 1:12+04 (Shinji), II 1:10. Sound: the score or a drone. Nearest: none.
4. **The Fist Close.** Insert: a hand closes into a fist, held; in II it then glows gold. See R 0:41 to 0:44, II 2:04 to 2:06, II 6:51
   to 6:55. Nearest: the Counter's charge (the gather).
5. **The Menace Loop.** A ready pose in close-up, the arms circling, one 12-frame cycle played six times. See R 1:07+04 to 1:09+22.
   Nearest: an enemy's idle (none).
6. **The Kunai Twirl.** Insert: the knife spun round the finger ring, flipped and caught, two glints, 16 frames, ending in a reverse
   grip. See R 2:09+02 to 2:09+18. Nearest: Vee's idle ladder (her dance) ✔ in spirit.
7. **The Slow Draw.** Close: the hand on the hilt, the blade drawn over about 1 s with sparks running along it and a flash at the last
   inch, then the eyes. See R 4:08+12 to 4:09+22. Nearest: Vee's draw from the sheath; the Release crouch ✔.
8. **The Kata.** On a black ground the blade spun round the body in white crescents for 14 frames, ending in the iai pose (the blade
   level at the face, 4 frames still), then a white frame and the slaughter. See II 9:04+16 to 9:05+12. Nearest: a Counter's wind-up.
9. **The Flare-up.** The world drops to black, a pillar of light falls on each fighter (1 frame), it becomes a flame aura (white on Jun,
   cyan on Shinji) held about 40 frames, then fades over 9. See R 2:29+05 to 2:30+23, 19 1:39. Nearest: the Counter's charge, which
   wears the Counter's colours ✔.
10. **The Floating Kanji Kata.** A slow kata while characters appear around the fighter one by one (拳 力 術 狼), then fade as he
    settles into a claw stance; a red pulse runs over the body on the first frame. See R 4:55+09 to 4:56+06. Nearest: the Counter's
    charge.

**Moving**
11. **The Line Sprint.** One straight line from the back foot to the head, about 40° above the ground, the front knee high, a forearm
    across the face; a stride every 6 frames; drawn on ones. Camera: tracks side-on, pushes in as he comes. Sound: in the Remake the
    drums enter with it (~0:57). See R 1:10+00 to 1:10+22, 19 0:22. Nearest: Vee's sprint (veemove.js, the 58° line) ✔.
12. **The Arms-Back Dash.** Leaning about 50°, the arms straight back (or one forward), the legs long. See R 1:00+18 to 1:02+10 (Jun).
    Nearest: Vee's charged sprint and the rush ✔.
13. **The Rudder Run.** Running with the sword low behind, the blade continuing the body's line (trailing to the ground at a run,
    straight back at a sprint), the sword arm long, the other hand at the chest. See R 4:01+20, R 4:06+00 to 4:07+20. Nearest: Vee's
    armed run and sprint ✔.
14. **The Run-Through.** A cut taken mid-sprint without stopping: a crescent across the body (2 frames), a flash (1), and 4 frames later
    the blade is back in the Rudder. See R 4:07+04 to 4:07+14. Nearest: the dash-slash ✔.
15. **The Two-Frame Dash.** From stillness, 2 frames of a coloured streak (cyan) and a white frame: they have crossed and stand in
    their after-poses. Sound: dash row (a rising whoosh, then a bright burst and a sub of ~0.4 s). See R 4:11+00 to 4:11+06, R 1:13+18
    to 1:13+22, 19 3:18+02. Nearest: the dash, the level 1 pass-through slash ✔.
16. **The Afterimage Step.** The body leaves 3 to 5 teal copies for 2 to 4 frames as it steps in. See II 2:43+22, 19 3:03 to 3:05.
    Nearest: the wheel's afterimages ✔.
17. **The Flash Barrage.** The hero is only a cyan beam crossing the screen on alternate frames (the world tinted teal on those frames);
    on the frames between, the victim jerks into a new struck pose, juggled across the frame, a hit every 2 frames; now and then one
    dark-red frame shows the hero mid-hit in afterimages. See R 5:06+09 to 5:07+23, R 5:14+09 to 5:14+15. Nearest: Thunderclap and
    Flash ✔; the level 1 chain ✔.
18. **The Leap-Tuck.** Up in a tight ball, knees to chest, arms folded; the long pose saved for the landing. Sound: leap row (no
    crack; a low swell after the push-off, 77 ms before the frame). See II 2:40+06 to 2:40+16, R 3:22+04. Nearest: the jump ✔.
19. **The Slam.** Driven into the ground: an orange fireball at the contact (2 frames), one dark frame, then a tall brown dust column
    that hangs about 2 s while the fighters reappear in it. Sound: land row (snap +11 dB, sub ~0.3 s). See R 4:29+12 to 4:31+00,
    19 3:36. Nearest: the dive's superhero landing ✔.
20. **The Cartwheel Recovery.** Kicked into the air, the body turns over, lands on one hand, then the feet, into a crouch (6 to 8
    frames). See R 1:16+15 to 1:16+21. Nearest: none (Vee has no air recovery).

**Hand to hand**
21. **The Trap.** Close waist-up trade: the defender's torso and head hold one line; forearm turns and an open palm deflect; the
    counter is a straight arm from a square shoulder; a move every 4 to 6 frames. See R 1:21+10 to 1:23+02. Nearest: the parry and the
    deflect in the right hand ✔.
22. **The Ring Block.** A block marked by a thin ring at the contact and the frame dimming for 2 to 3 frames. See R 1:20+06.
    Nearest: the parry's lights out ✔ (ours is longer and deeper).
23. **The Launch Kick.** A rising kick sends the enemy up past horizontal in 3 frames; he tumbles (then the Cartwheel Recovery). See
    R 1:16+13 to 1:16+15. Nearest: the rising cut (the launcher) ✔; Clyde's boot.
24. **The Lock.** Forearms crossed and pressed, both leaning in, held 13 frames and more with a tremor, speed lines and the eyes lit.
    See R 2:31+11 to 2:31+23. Nearest: none (a bind).
25. **The Dome Flurry.** Point-blank trading inside a dust dome: a contact every 3 frames, each a pale ring, a dust ring on the ground
    and the frame warming; it ends on one white-silhouette frame and one smear frame. See R 2:34+03 to 2:35+11, R 2:38+03 to 2:38+23.
    Nearest: the wheel's storm of cuts (12 hits 0.04 s apart) ✔.
26. **The Disarm.** Inside the knife's arc: each slash a thin crescent; the hero steps in and catches the arm; the two lock in a warm
    glow for about 16 frames. See R 2:10+10 to 2:11+17. Nearest: the parry, then the deflect ✔.
27. **The Catch.** A blade caught bare-handed: the camera runs along the blade (8 frames), a speed-line close of the hero, a white frame,
    then the catch held 14 frames, the body glowing gold, sparks drifting, the enemy's blade dead still. See R 4:44+04 to 4:45+20.
    Nearest: the parry (Clyde's on the forearm) ✔; the Wall.
28. **The Palm Burst.** A palm strike throws a flat white cel-smoke cloud sideways for 6 to 8 frames; the enemy flies back. See
    R 4:46+06 to 4:46+20, II 8:42 to 8:43. Nearest: Clyde's boot (the throw), none exact.
29. **The One-Inch Punch.** Fingers on the chest curl into a fist (6 frames) and hold (8); the Triple Strobe (3); the Name Card
    (~1.5 s); the fist held on the chest 31 frames in near silence; the push (2 frames); a ripple rings out over the body (6); a Negative
    (1); the rings burst (3) and spiral back to a point (29); a White-Out; the victim blown away in one held pose for 34 frames while
    dust rings spread. Sound: the Hush (−10 to −50 dBFS over 1.3 s), then the Boom (sub ~0.85 s, the highs carved out). See II 4:26 to
    4:34. Nearest: Clyde's point-blank blast in shape; as a whole, none (a Counter form).
30. **The Fist Into Camera.** A screaming close-up with radial speed lines, the fist pulled back, then punched into the lens: the frame
    filled by a yellow smear for 3 frames. See R 5:14+16 to 5:14+23. Nearest: none (a composed shot, rule 5 allows it).

**Sword**
31. **The Crescent.** The swing drawn as one solid white crescent from the hilt, brightest at the tip edge, for 1 to 3 frames; the blade
    drawn at its end. See R 4:02+06. Nearest: `FX.crescent` ⚠ (it lives 0.32 s).
32. **The White-Out Trade.** Light clashes in a side-on wide every 4 to 8 frames (median 5): each a 1 to 2 frame bloom, a 2 to 3 frame
    ring, sparks drifting 6 to 10 frames; the camera changes framing inside a bloom. Sound: the Tick. See R 4:12+14 to 4:25+00, 19 3:19 to
    3:25. Nearest: the parry chain and the Wall ✔.
33. **The Heavy.** The attacker's Recoil Cock, a 2-frame shoulder coil, the strike as a White-Out (1 frame), bloom and ring (1), ring
    and sparks (1), already in the follow-through; one every 14 frames. Sound: the Rise-in, then the heavy clash row (snap +16 dB, sub
    ~130 ms), with the Inhale before. See R 4:36+06 to 4:37+13 (every frame: `keys/remake-2026_4m36s06_heavy-blow-cycle_every-frame.jpg`).
    Nearest: the heavy parry ✔.
34. **The Recoil Cock.** After a clash the blade bounces up as one crescent (1 frame) and is held cocked over the shoulder, point back,
    8 frames nearly still. See R 4:36+08 to 4:36+19. Nearest: none (our recoils spring back).
35. **The Sink.** Each Heavy drives the defender a level lower: standing, one knee, both knees, flat. See R 4:36+06 to 4:39+08.
    Nearest: none ⚠ (our parry's posture doesn't sink).
36. **The Void Clash.** They leap, and the world turns near black with vertical streaks; every clash is white on black (crescents,
    rings, spikes); 2.6 s. See R 4:25+20 to 4:29+08. Nearest: air combat (the wheel) with the parry's darkness ✔: exactly our look.
37. **The Kunai Tink.** Thrown blades knocked away one by one: each a tiny four-point white star, a thin ring and a line; the thrower
    tiny in a tilted dark frame. See II 4:21+08 to 4:22+04, R 4:30+16 to 4:31+20. Nearest: the parry against projectiles ✔.
38. **The Slaughter Pass.** The hero cuts through a group: White-Outs, then a Red Frame of white silhouettes held 20 frames (settling),
    then the wide: bodies falling, blood, the hero already past in a low lunge, the blade straight back. See R 4:00+00 to 4:01+18.
    Nearest: the level 1 chain (they find out at the end, all at once) ✔.
39. **The Spin Ring.** One spin, a white ring round the body held 3 frames, then a white explosion. See II 4:23+12 to 4:23+20. Nearest:
    the wheel ✔.

**Light, colour and the world**
40. **The Dark Frame.** One frame, the world down to 12 to 36% of its light, on every kill in a crowd, about every 18 frames. Sound:
    kill row (a quicker, smaller sound: snap +7 dB, sub ~100 ms). See R 2:56 to 3:59 (45 of them), 19 2:24 to 3:07. Nearest: the
    parry's lights out ✔ ⚠ (ours 0.5 s, theirs 42 ms).
41. **The White-Out.** One full white frame where the strike or the cut would be. See R 4:10+02, R 1:13+20, II 4:33+04. Nearest:
    `FX.impactFrame`, the flood ✔.
42. **The Red Frame.** White silhouettes on a deep red ground with splatter, held up to 20 frames and settling, a chromatic jitter on
    its first and last frame. See R 4:00+04 to 4:01+00, 19 2:01 to 2:03 (a red wipe). Nearest: the brutal finisher's colour frame ✔.
43. **The Negative.** One inverted-colour frame (pale blue figures) on a decisive hit. See R 4:22+12, R 4:56+10, R 5:16+08, II 4:27+08,
    II 4:31+15. Nearest: `FX.impactFrame`'s black mode ✔.
44. **The Triple Strobe.** Three single frames in a row: inverted, black figures on white, white figures on black. See II 4:27+08 to
    4:27+10, R 4:56+09 to 4:56+10, R 4:57+03 to 4:57+06. Nearest: the Ink phrase (`FX.phrase`) ✔.
45. **The Name Card.** The technique named on screen: a red ground, a red laser line across it, both fighters in black silhouette
    mid-strike, the name in burning orange kanji. II writes it a character at a time with an English word under each and a pulse on
    each ("ONE. INCH. KILLER. PUNCH.", about 1.5 s); the Remake flashes it for 4 frames (牙拳, R 4:56+11 to 4:56+14) or one (爆,
    R 5:14+05). See II 4:27+11 to 4:29, 19 4:02. Nearest: none (a Counter's name card would be new).
46. **The X-Ray.** The skull under the fist: a strobe of 5 single frames alternating a red X-ray and a black-and-white manga X-ray, then
    a green X-ray held about 32 frames while cracks spread. Sound: X-ray row (snap +15 dB, sub ~0.3 s); in II the Boom. See R 5:16+22 to
    5:18+23, II 2:51, 8:26, 9:29. Nearest: the brutal finisher ✔ (no X-ray in it).
47. **The Manga Burst.** The frame turned to high-contrast black and white ink, radial strokes and a white column, flipping every 1 to
    2 frames for about 20 frames: a power-up or a colossal impact. See II 7:01+18 to 7:02+04, II 7:09+06 to 7:09+18. Nearest: the Ink
    phrase, `FX.impactFrame` ✔.
48. **The Horizon Blast.** The impact seen from very far: two specks meet, a starburst on the horizon, the Manga Burst, a golden
    starburst fading, then a dome ring and a dust mushroom on the horizon held about 1 s. See II 7:09+00 to 7:11+23. Nearest: none
    (a scale trick; the Star's reach is the nearest size).
49. **The Pulse.** A power effect on alternate frames: on, off, on (the cyan beams, the teal world). See R 2:45+02 to 2:45+13,
    R 2:47+11 to 2:47+23. Nearest: none; behind the flashes setting, never on a parry.

**Sound and music**
50. **The Tick.** The light clash's sound: a short bright burst 12 ms ahead of the flash, gone in about 150 ms, no ring. Nearest: the
    parry's snap and shing ✔ ⚠ (ours rings: Ashina's ring, approved).
51. **The Rise-in.** The pitched whoosh into a sword hit: a tone climbing about 200 to 400 Hz over the last 150 ms, cut at the contact.
    See R 4:36 to 4:38 (`sound/hits/heavy_clash.png`). Nearest: `air()` ⚠ (unpitched noise).
52. **The Inhale.** The mix dips 6 to 10 dB for 150 to 300 ms before a heavy blow. See R 4:36 to 4:38. Nearest: none.
53. **The Hush.** The score fades to near silence over 1 to 3 s and stays there: 1.3 s before the One-Inch Punch (II 4:29 to 4:31),
    about 8 to 10 s before II's last rush (11:28 to 11:38). Nearest: `Sound.hush` (heavy.js) ⚠ (at the kill, not before it).
54. **The Boom.** The biggest blow's sound: a 20 ms crack, then a held low tone near 100 to 160 Hz falling over 0.7 to 0.9 s, nothing
    above 1 kHz standing over the score for most of a second. See II 4:33+04, II 2:51+04, II 9:28+18. Nearest: a long `thump()`; the
    finishing kill's sound.
55. **The Drum Entry.** After a near-silent walk-in the score's drums come in on the first move. See R ~0:57. Nearest: fightmusic.js's
    "in" ⚠ (on a bar line once an enemy is near).
56. **The Score Jump.** The track cut so its accent lands with the action (the Remake's duel cue jumps about 20 times). Nearest:
    fightmusic.js restarting its loops on a Counter's strike ✔.

**Editing**
57. **The Hidden Cut.** The view changes inside a flash or a dark frame (a third of all action cuts). See R 4:14+13, 4:15+02, 4:20+07.
    Nearest: render.js's composed shots (`cine`) could change on the parry's blackout.
58. **The Insert.** A 4 to 10 frame close-up on the beat that matters: a hand, the eyes, the catch. See R 1:21 to 1:23, R 4:44 to
    4:45. Nearest: render.js's `cine` (composed shots that glide back, rule 5).

**How they chain in the films** (phrases to borrow): the Far Stand-off → the Two-Frame Dash → a White-Out (R 4:10 to 4:11) · the Slow
Draw → the Eye Glint → the Far Stand-off (R 4:08 to 4:10) · the White-Out Trade → a Hidden Cut → the White-Out Trade (R 4:12 to 4:25) ·
the Recoil Cock → the Heavy → the Sink, three times (R 4:36 to 4:39) · the Leap-Tuck → the Void Clash → the Slam (R 4:25 to 4:30) ·
the Floating Kanji Kata → the Triple Strobe → the Name Card → a Negative (R 4:55 to 4:57) · the Hush → the One-Inch Punch → the Boom
(II 4:26 to 4:34) · the Run-Through, a Dark Frame on each kill (the horde) · the Flash Barrage → the Fist Into Camera → the X-Ray
(R 5:06 to 5:18).

**Not checked (the first pass):** the 2019 film's sequences beyond the duel and the horde were read only on the 1 fps map and their numbers (it is the
Remake's twin); II's flashback, stare-down and talk were read only on the map; nothing was listened to by ear (the sound is measured, not
heard); the spectrograms can't separate the effects from the score (no stem separation was run), so "a short tick" describes what rises
above the music; the camera's shift is measured on the horizon band and is noisy on flash frames; poses were read from frames, not
tracked (MediaPipe doesn't read flat silhouettes reliably).

Sources: the films and their YouTube descriptions, https://www.youtube.com/watch?v=d_qGO4GrbQM ·
https://www.youtube.com/watch?v=axyvgpBNkpg · https://www.youtube.com/watch?v=X2Cv8DbygpA (Jhanzou; Patreon "Jhanzori"). No primary
source on his process was found.

## Devilman Crybaby's score, measured: Ushio's DNA (2026-10-15, CS-020)

**Asked:** "Core 4 and devil man crybaby as a whole is an incredible vibe to chase after"; after ten tracks built on core 4's hook: "I wanted you to use the Devil Man cry baby dna and make 10 unique tracks with it, not 10 versions of the same track ... Would you like to research devil man cry baby's soundtracks a little bit before your next attempt?" ("yes begin researching!").

**What's written about it:** Kensuke Ushio (an EBM producer, as agraph) scored Devilman Crybaby (Netflix, 2018, dir. Masaaki Yuasa): "blockbuster-style techno", electro, cinematic synthwave and hip hop, "roaring synths", beats that are "flashier" than Ping Pong's; the dance tracks come first, the ambient piano material ("the composer's true voice") last; on Ping Pong he wrote sets of stems for the directors to assemble. Rap and beatbox carry narration in the show. The OST has 44 tracks. No interview on his process for this score, and no transcriptions, were found.

**Measured** (31 of the 44 from the official "kensuke ushio - Topic" uploads, `analyze-audio.py --deep`, `style-profile.py`; audio, JSON and sources in `dev/refs/music/devilman/`, the table in `profile.txt`). The pitch tracker's floor is A2, so its repeated "A2" readings are artefacts. My reading of the numbers:
- **The semitone is the devil, not the tritone.** Lead lines move by semitone most (median 33% of moves; Cheesy Drop 100%, The Crawling 86%, Akira the Wild 82%, Wired 80%); the tritone is almost absent (median 0, at most 20%). Core 4 and the ten devil tracks were built on a tritone: the wrong premise.
- **One note squeezed by its neighbours.** Bar after bar the strongest pitches are a centre and the semitones on both sides: Smells Blood G with F# and Ab in every bar; Cheesy Drop F with F# and E; Akira the Wild A with Ab and G; Night Ride F with E and F#; Anxiety B with Bb and C; Death Mask E with Eb and F; The Genesis C# with D and C. It's a cluster around a pitch, not a chord progression.
- **Obsessive two-note ostinatos:** Strategist rocks A–B for its whole length (93% of moves a tone), Buddy, Ryo rocks C#–A (71% major thirds), Crybaby arpeggiates B D F# (63% thirds). Leads crawl chromatically in a narrow range (The Crawling: F F# F F# G F# ...), or trill high (Wired: Eb6–E6), or slide down by semitones (Akira: D6 Eb6 D6 C#6 C6 B5 Bb5).
- **Dark sound:** median 32% of the energy under 60 Hz, 40% at 60–250 Hz, 20% in the middle, 2% at 2–6 kHz, 0.2% above. No bright hats, no claps on top; percussion is 11% of the energy (median); the rhythm lives in pitched bass synths. Clean tones (spectral flatness ~0), not noise or fuzz.
- **Syncopated:** a median 61% of onsets land off the beat. Tempi 81–162 (median 123), minor keys mostly (B minor ×5, F minor ×5, E minor ×4).
- **Two worlds:** the dance tracks (sub-heavy, 4–7 onsets/s: Wired, Strategist, Buddy, Ryo, Akira) and the emotional ones with no sub at all (Tears 99% mid, Ryo, His Heart, From Here to Eternity, Crybaby), piano and strings on simple triads.

**What the next ten take from this** (each a different melody, the style shared): a centre note squeezed by its semitone neighbours; chromatic crawls and trills in a narrow range; two-note ostinatos; syncopation; a dark, sub-heavy sound with nothing bright on top; pitched synth bass as the rhythm; clean tones; voices rare and varied, not a male choir in every track; and, sometimes, the emotional world (piano, strings, triads) instead.

**The sabbath, read for the club (2026-10-28, CS-035):** Ushio's "Sabbath I" (the show's club) separated and transcribed (`dev/refs/music/transcribed/20-sabbath-i/README.md`): 135 BPM, a galloping kick (`X.XX` every beat) under a hit on every quarter, one pedal (F) squeezed by its semitones, the third rubbing major against minor, a big stab every four bars, 88% of the energy under 250 Hz; one break where the sub leaves, then the stabs a semitone above the pedal as the climax. The club's music (`dev/music/club-score.mjs`) takes the engine, in devil 1's E.

Sources: [Wikipedia, Kensuke Ushio](https://en.wikipedia.org/wiki/Kensuke_Ushio) · [This Side Japan, on Ping Pong and Devilman Crybaby](https://thissidejapan.substack.com/p/issue-51-ping-pong?open=false) · [VG+, the music of DEVILMAN crybaby (Japanese)](https://virtualgorillaplus.com/anime/devilman-crybaby-music-electronic-sound-rap/) · [Anime Corner, the 44-track list](https://animecorner.me/milan-records-announces-vinyl-release-for-devilman-crybaby-original-soundtrack-by-kensuke-ushio/) · [Milan Records, 5 questions with Kensuke Ushio](https://milanrecords.com/5-questions-with-composer-kensuke-ushio-japan-sinks-devilman-crybaby/)

## The user's music, measured: 72 tracks and 4 scores (2026-10-14, CS-020)

**Asked:** the user hand-wrote 72 tracks they love ("took me 4 days ... I hope all this hardwork helps you figure out what I like and we can make the coolest, sickest most fun music ever!"), with four MIDI scores (Cornfield Chase, Greenpath, Dirtmouth, Göransson's Can You Hear the Music) and permission to pull the audio with yt-dlp through Haiku agents. Eight agents downloaded and measured 71 (Toxic's AMV is age-gated; no cookies were used) with `dev/music/analyze-audio.py`: tempo, key, the loudness story in 5 s windows, builds, drops before hits, energy by band, percussive share, close-ups of the moments the user named. The scores were read with `dev/music/read-midi.mjs`. The audio and the per-track JSON are in `dev/refs/music/` (ignored by git). Numbers can't hear taste: what follows is what they show, and my reading of it.

**What the four scores show (notes, not guesses):**
- **No plain chords.** Every one colours its harmony: Cornfield Chase lives on Fmaj7, Am(add9), C(add9) over an E pedal; Greenpath on Esus2, Bsus4, Gmaj7; Dirtmouth on E minor with an added F# (the ninth) in almost every bar; Göransson on Dm7, Bbmaj7, Gm(add9), C(add9). My takes 1 and 2 played triads.
- **A figure that never stops:** Greenpath's rocking B–F#–E in 3/4; Dirtmouth's left hand climbing E2 B2 E3 F#3 G3 B3 G3 F#3 every bar; Cornfield's repeated octave Es; Göransson's violins running A Bb C E F D in eighths over cellos hammering one D in sixteenths.
- **Time that moves:** Greenpath slows from 85 to 68 BPM across the piece; Can You Hear the Music speeds from 100 toward 212 (18 tempo changes in 96 bars).

**What the recordings show:**
- **Minor keys, E minor most of all:** Cornfield Chase, Mountains, Coward, No Time for Caution, Before Lights Out, Greenpath, Dirtmouth, A Window to the Past, Destruction, The Rumble of Scientific Triumph, Genos, Mister Impossible. D minor next (Colonel Lodbrok, Arcane's First Steps, Underneath the Spires, Dreamweaver).
- **Two shapes, nothing in between:**
  - *The swell from nothing:* Theme of Violet Evergarden +48 dB, Two Lives +33, Nightmare +29, Before Lights Out +27, Clavar la Espada +25, Greenpath +24, No Time for Caution +23, Colonel Lodbrok and The Rumble of Scientific Triumph +22. Most reach full within a minute.
  - *The wall:* flat within 2–3 dB for minutes: Succession, Who is Queen?, Blood Code, Destruction, Logos Naki World, Gregorius. **All four Ushio tracks are walls** (Buddy Ryo, Smells Blood, Spoken Spell, William Hell: 6–8.5 dB of range), with the most notes per second of anything here (Buddy Ryo 6.4/s) and half their energy in the sub. The Devilman Crybaby feel the user wants is relentless, unbuilt intensity carried by pitched notes, not drums.
- **The drop before the hit** (a fall of 12+ dB, then back): in about 25 tracks, densest in How I'd Kill (11), Heart of Steel (12), Lumière s'éteint (8), Dreamweaver (5), Arlekino (3, up to 24 dB deep), Inside (30 dB at 2:00, "the scariest build up and best drops").
- **Endings that shut like a door** (20+ dB in a few seconds): Apple Seed, Another Name, Can You Hear the Music, Succession, William Hell, Spoken Spell, Smells Blood, Underneath the Spires, the Hunter x Hunter track.
- **Two worlds of bass:** the electronic and hybrid tracks put 43–65 % of their energy under 60 Hz (Stars 65, Phantogram 56, Rät 55, Smells Blood 55, Blood Code 53, Inside 49, Avalon 47); the piano and orchestral ones almost none, 50–85 % in the middle (Grandma 85, Dagger 83, Greenpath 70).
- **Rhythm without drums:** most orchestral favourites are under 10 % percussive yet busy (Cornfield Chase 5.5 notes/s at 3 % percussive). The pulse is a pitched ostinato.
- **"Heavy strings" are low strings:** Colonel Lodbrok has 80 % of its energy under 250 Hz and almost nothing above 2 kHz.

**The moments the user named:**
- **Uzui Tengen at 0:22** ("JAW DROPPING"): the level jumps 16 dB in half a second (−26 to −10), brightness steps from 2.7 to 3.6 kHz and the pitch set changes, with no burst of hits. A bright layer arrives all at once, not a drum.
- **Frieren the Slayer at 2:10** ("MIND BLOWING"): a held B and F# move to E, the level dips 5 dB for half a second and the brightness jumps from 1.6 to 1.9 kHz, then the notes start again at 2:12. A harmonic turn: a held fifth lands on a new root.
- **Buckbeak's Flight** ("the slow let for a second"): a 12 dB dip at 0:57, back within seconds, then the second swell.

**What take 3 (`dev/music/theme-strings.mjs`) took from this:** E minor; add9, maj7 and sus2 chords throughout; a piano alone at both ends; a wordless voice; Göransson's engine (sixteenths on the root, running violins); a swell of about 22 dB within the first minute; one beat of silence before the biggest hit; an electric sub pulse under the orchestra; a Frieren turn (two bars of A major in the last climb); a door-shut ending. The strings carry every big moment (VSCO 2 samples); the brass only growls inside the braams.

## Interstellar's score: what Zimmer did (2026-10-14, CS-020)

**Asked:** "the theme I want you to hunt here is something Hans Zimmer esk, Interstellar" (after the first main theme read as "a typical grasslands, magical rpg. Not our interstellar year 7000").

**What the sources say:**
- **The organ is the heart.** The 1926 four-manual Harrison & Harrison organ at Temple Church, London, played by Roger Sayer; Zimmer asked for it. Its pipes looked to him like rockets, and it works on air: it "breathes", for a film where every breath matters. It was first planned as a sample (the Salisbury organ in Hauptwerk); Zimmer wanted a real organist for the human element.
- **A small ensemble:** 34 strings, 24 woodwinds, four pianos, a choir of 60 (London Voices), harp, tuned percussion, steel guitar, synths.
- **It began as a tiny piece.** Nolan gave Zimmer a one-page letter (a fable about a father and his child, no plot) and one day. Zimmer wrote a four-minute piece for piano and organ overnight, "tiny, tiny little fragile"; Nolan built the film's heart on it, and it plays at the end.
- **Harmony kept simple:** Zimmer: "It all resolves within three chords."
- **The clock:** in "Mountains" (Miller's planet), each tick is a day passing on Earth: a plain, metronomic pulse that makes time dilation felt, broken by organ crashes and silences.
- **A steady surging pulse**, compared by one critic to Philip Glass's *Koyaanisqatsi*; the score moves from gentle keyboard lines to huge organ "wall of sound" crescendos.

**What I took for take 2** (dev/music/theme-space.mjs; my reading, not a quote): the organ as lead and as pedal; a piano figure in rocking eighths that never stops; four chords (Dm Bb F C); the motif slowed to two bars a note; layers added one at a time; a clock that ticks through the whole piece, slows to half rate at the end, and is the only thing left in the pause; the take-1 Phrygian Eb kept as one dark chord in the last climax. What made take 1 read as a fantasy RPG (my analysis): the shakuhachi and koto, a modal tune with a fast pentatonic shape, triads on a bright 80s pad.

Sources: [Wikipedia, Interstellar (soundtrack)](https://en.wikipedia.org/wiki/Interstellar_(soundtrack)) · [Classic FM](https://www.classicfm.com/composers/zimmer/how-wrote-interstellar-music/) · [Den of Geek, Zimmer interview](https://www.denofgeek.com/us/movies/hans-zimmer/241533/hans-zimmer-talks-about-scoring-interstellar-and-why-batman-needs-a-new-theme) · [No Film School, the ticks in "Mountains"](https://nofilmschool.com/interstellar-music-timed-to-physics) · [Musique Fantastique](https://musiquefantastique.com/further-examinations/scoping-out-interstellar/) · [VI-Control, the organ samples](https://vi-control.net/community/threads/how-was-this-sound-in-interstellar-made.141460/)

## Mobile: why strangers couldn't move, in-app browsers, and the way out of portrait (2026-10-14, CS-119)

Two strangers from the trailer, on the production build of about 2026-10-12: "I couldn't get the mobile movement to work" and "Controls on
mobile didn't work, couldn't move" (FB-745, FB-746). Fourteen apps researched by Haiku agents, each claim checked by a second agent that tried
to refute it; the code and real touches (`dev/tools/phone-touch.mjs`, CDP touches in Chromium) checked by the lead.

1. **What can lose the stick** (each now handled in js/touch.js, checked by `stickNeverStuck`):
   - [WebKit bug 239014](https://bugs.webkit.org/show_bug.cgi?id=239014): a swipe from the right edge (forward) fires pointerdown and never
     pointerup or pointercancel (iOS 15.4, still NEW). [WebKit bug 136531](https://bugs.webkit.org/show_bug.cgi?id=136531): a bezel back-drag
     fires touchstart and touchmove and then nothing, by design since iOS 7. So a thumb can vanish with no event at all. Before 2026-10-14 the
     lost one kept the stick (`!this.stick`), and every thumb after it on the left turned the camera instead: "couldn't move".
     Now a new thumb on the left always takes the stick; a new one on the right takes the camera once the old one has been still for 0.8 s;
     no finger on the glass (touchend with `touches.length === 0`), blur, pagehide or a hidden page lets everything go.
   - [WebKit bug 240917](https://bugs.webkit.org/show_bug.cgi?id=240917): `touch-action: manipulation` suppresses pointercancel. Ours is
     `none`.
   - Safari's back and forward swipes start at the screen's edges, where a thumb reaches for the stick. [pqina.nl](https://pqina.nl/blog/blocking-navigation-gestures-on-ios-13-4/)
     (Safari 13.4+): `preventDefault()` on `touchstart`, only within ~20 px of the edges, the listener not passive. Ours: 24 px, while the
     controls are up. iOS 26's "swipe anywhere to go back" is in Apple's own apps, not Safari ([Lifehacker Japan](https://www.lifehacker.jp/article/2506-ios-26-new-back-gesture/)).
     Not yet tested on a device.
   - The audio: `Sound.init()` ran before the stick was made, and in Tap to start and Game.start; anything it threw cost the press. It
     can't throw now (audio.js), and the stick calls it after the stick exists.
2. **Portrait is a dead end for some visitors**, and a page can't fix it by turning the phone: iOS Safari has no `screen.orientation.lock`
   ([caniuse](https://caniuse.com/mdn-api_screenorientation_lock), Safari iOS 3.2 to 27.2; [WebKit 257695](https://bugs.webkit.org/show_bug.cgi?id=257695):
   only in fullscreen, which an iPhone page can't get), and an iOS Home Screen web app ignores the manifest's orientation
   ([caniuse](https://caniuse.com/mdn-manifests_webapp_orientation)). Since iOS 26 a site added to the Home Screen opens as a web app by
   default ([heise](https://www.heise.de/-10749652)).
   - Rotation lock: Apple calls it **Portrait Orientation Lock**, in Control Center: swipe down from the top-right corner (a Home button: up
     from the bottom) ([Apple](https://support.apple.com/en-us/118226)). Samsung's tiles are Auto rotate, Portrait and Landscape
     ([Samsung](https://www.samsung.com/us/support/answer/ANS10001977/)); a Pixel's is Auto-rotate.
   - In-app browsers: none of the fourteen has a source saying whether its browser turns sideways on an iPhone. The apps are portrait-only,
     and iOS asks the app's top view controller which orientations it allows ([Apple, UIKit](https://developer.apple.com/documentation/uikit/uiviewcontroller/supportedinterfaceorientations)),
     so very likely not. Only a device settles it (TO_TEST).
3. **Which app's browser it is**, from the user agent (the samples and [inapp-spy 5.0.10](https://www.npmjs.com/package/inapp-spy)'s
   patterns; the rule order matters, Meta's tokens are broad):
   | App | Token | Notes |
   |---|---|---|
   | Instagram | `Instagram <version>` | its own WKWebView on iOS (Felix Krause, [2022](https://krausefx.com/blog/ios-privacy-instagram-and-facebook-can-track-anything-you-do-on-any-website-in-their-in-app-browser)) |
   | Threads | `Barcelona` | Meta's WKWebView; on Android `; wv)` |
   | Messenger | `FBAN/MessengerForiOS`, `FB_IAB/MESSENGER` | before Facebook's rule |
   | Facebook | `FBAN/FBIOS`, `FBAV/`, `FB_IAB`, `MetaIAB` | never a bare "Facebook": the link crawler `facebookexternalhit` has it |
   | TikTok | `musical_ly`, `trill_`, `BytedanceWebview` | never a bare "TikTok": a native API's UA has it |
   | Snapchat | `Snapchat/` | the link-preview bot's is lowercase with no slash |
   | LinkedIn | `LinkedInApp` | |
   | Pinterest | `Pinterest/`, `Pinterest for iOS` | |
   | Reddit | `Reddit/` | inapp-spy's rule only; no Reddit source |
   | X | `Twitter for iPhone` (old samples) | on iOS most likely SFSafariViewController, which sends Safari's own UA |
   | any app on iOS | no `Safari/` in the UA | an app's own WKWebView; a Home Screen web app has none either, so it's excluded first |
   | any app on Android | `; wv)` | the WebView token ([Android Developers](https://android-developers.googleblog.com/)) |
   Discord and X on iOS probably use SFSafariViewController (Safari's UA, can't be told apart); WhatsApp and Telegram open ordinary links in
   the system browser (Telegram's own browser offers "Open in Safari", from its source).
4. **How to get out**: no app's own help page names its menu item; vendor guides disagree on the menu's place (top right or bottom right) and
   its words ("Open in Safari", "Open in browser", "Open in external browser"); YouTube's help says Menu → "Open in external browser"
   ([Google](https://support.google.com/youtube/answer/16568717)). So the screen names the app, says "tap ⋯ (top or bottom right) and choose
   Open in Safari or Open in browser", and offers **Copy link**, which works in every one of them (the clipboard API, or the old
   `execCommand('copy')` in a web view without it; failing both, the address to press and hold).
5. **What the strangers' build did** (6740214, served locally, a first visit at an iPhone 15 Pro's size in Chromium with real touches): it
   opened on the developer's own "Since you last played" panel (keyboard instructions, z-index 9998) over the title. See the commit for
   whether its GOT IT and its stick worked with a real tap.

## Tombaugh's ground: the real Pluto around the heart's western rim (2026-10-12, CS-030, CS-123)

Asked: "lets layout a map, and it has to make sense with the actual layout of pluto and what we know about it alongside the canon." The full sheet with coordinates and links: `docs/refs/pluto-geo.md`. In short: the site, ~11°N 163°E on Sputnik Planitia's western shore (an estimate: the Gazetteer gives no rim coordinates), sits on the eastern edge of Viking Terra, between Baret Montes (129 km NW) and Hillary Montes (210 km SE). The western margin is chains of tilted water-ice blocks up to 40 km across and 5 km high, ending at a level nitrogen-ice "shoreline"; the plain lies 2.5-3.5 km below, in convection cells 10-40 km across that move a few cm a year, water-ice blocks drifting at their edges. Build on water ice (bedrock), never on the nitrogen plain (it flows and sublimates). 37-42 K, ~10 µbar, ~20 blue haze layers above 200 km. In 7755 the noon Sun stands ~54° high at ~60-70 lux (200 full Moons), the day ~3.6 Earth days and the night ~2.7. **The horizon is the catch:** Pluto is so small that a standing person sees 2.2 km; no named feature shows from the town; from the rim's edge, though, the white plain runs ~84 km out.

## Cutscenes: FF7 Remake, Expedition 33, The Last of Us, and children's bodies (2026-10-12, CS-030)

Asked after playing the montage (FB-579 to FB-582): "Maybe some research into cinematography/cutscening is in order?" The full report with its links: `docs/refs/cutscenes.md`. In short: all three light every shot by hand (FF7's firelight so faces "did not look too flat"; TLOU's lead cinematic lighter); flat fill is what ruined Rebirth's outdoor faces, heavy depth of field what players blamed in E33. TLOU plays its flashbacks (the museum) and flashes a memory into a fight (Joel's guitar); E33's prologue is a walk you play, as ours is. Children by age: about 4 heads tall at birth, 6 at 6-8, 7 at 14, 7.5-8 grown; short legs, little neck, big forehead, soft thick limbs. Ours read as scaled adults for their limbs, necks, hands and the grown-ups' outfits shrunk, not their head counts. For us, by gain per cost: light every shot (key, hard rim, a practical); shots as data with a tool to jump to one; bodies by age with clothes per age; a procedural acting layer (eyes lead, head and chest follow, held silences); hard and match cuts in place of cuts under black; light falloff as our depth of field; a grade per age. The newborn's HUD: one that learns to read as the child grows.

## Four sound redesigns: what makes them deep (2026-10-09, CS-228)

The user, 2026-10-09: "here's better videos to learns sfx from, music and dialogue (mostly) free": [Tengen vs Gyutaro, Sound Redesign](https://www.youtube.com/watch?v=0Kim77YDaCY) (VulpezEdits, Demon Slayer, 25 s), and three "Total Sound Re-DESIGN"s by seikatsu audio: [Saber Alter vs Rider](https://www.youtube.com/watch?v=kJpq9lsldUk) (Fate HF, 3:34), [Excalibur](https://www.youtube.com/watch?v=OAtKdUY_Gnc) (52 s; its pacing is studied above, "Excalibur: the top Counter's reference") and [Benimaru, Crimson Moon](https://www.youtube.com/watch?v=SpcDOqDPVXM) (Fire Force, 28 s). Studied as numbers (every sound event found by spectral flux: 154, 1405, 400 and 143 of them, 7-9 a second), spectrograms beside the frames, and the same meter on ours (`dev/sound/measure.mjs`; today's sounds, the new takes, and a five-second fight in each set). The clips stay out of the repo.

**Measured** (medians; the redesigns' events are each event's first 500 ms):

| | the four redesigns | our fight, today's | our fight, new A / B |
|---|---|---|---|
| one clean tone dominating (`clean`) | 0-18% | 50% | 14% / 32% |
| width (side against mid) | -3 to -10 dB | -10 dB | -19 / -11 dB |
| energy below 200 Hz | 65-81% | 87% | 86% / 74% |
| brightness (centroid) | 0.4-1.5 kHz | | |
| time within 20 dB of the loudest moment | 86-99% | 24% | 16% / 18% |
| half the time, below the loudest by | 4-11 dB | 38 dB | 46 / 41 dB |

Single sounds (the meter corrected the same day: a tone must now stand above both its sides; the band's lower edge, where a bass rumble's slope comes in, had read as one and inflated the first figures): today's strong hit, block and hurt 94-100%, gliding up to 2 octaves a second; the new swings 0-44%; B's hits 0-33% and landings 0-45%, near the redesigns; B's deaths 45-67%, gliding 2-7 (the bodies' resonances and the katana's ring). Every new sound was narrower than the redesigns. **Take C**, built on these the same day: hits 4-13%, landings 17-36%, deaths 19-31%, gliding at most 1.3, width -2 to -6 dB.

**What the depth is made of:**
1. **It never stops.** A redesigned fight is a wall: Tengen's sits within 10 dB of its loudest moment 95% of the time. Sounds overlap (each event has 2-3 more starting within its first 300 ms); every action's tail is still sounding when the next lands. The only drops are deliberate: near-silence for up to a second before the biggest hit (Benimaru 12.5-13.3 s). Ours is blips over silence.
2. **The lows are a field, not a note.** Under Tengen's fight the lows are hundreds of short, irregular thumps (a rumble built from impacts); the mids a speckled crackle; thin quiet blade rings (0.2-0.5 s) sit embedded in hiss above. No layer stands alone.
3. **Pitched material, but rich and fast.** Rider's biggest hits are sub booms, pitched: a dive of ~0.1 s (about 300 Hz to 40 Hz) into a sub that flutters ~20 times a second (a rumble, not a tone); harmonics that curve down together; stacks with vibrato. Pitch is welcome when it's many partials moving together inside texture; a lone clean line is the beep.
4. **The weight arrives just after the crack.** Events peak a median 38-47 ms after their onset (the crack first, the body and the low end building behind it). Ours peak within 2 ms. (Measured inside dense mixes, so read it as "crack, then boom", not an exact figure.)
5. **Wide.** Textures differ in each ear (-3 to -10 dB side against mid); ours are near mono.
6. **Bass-heavy where speakers allow:** most of the energy below 200 Hz, the effects centred at 0.4-1.5 kHz. Ours already carry as much low end; it's not the gap (and a phone loses it, the exciter in audio.js stands in).

**Caveats:** these are cinematic set pieces, mixed for a film, not moment-to-moment play. In a game sound is also information (an enemy's glint before a strike, the parry's timing); a Tengen-style wall would bury the tells. The translation is beds and tails that duck under the tells, and the full wall for the set pieces (the Counters, level 3).

**What it means for the deep kit** (built 2026-10-09 as take C and the fight bed, pause → Try options): keep the swing (approved; it already measures like the redesigns). Take the tones out of the deaths (the body as a dense, noise-driven rumble; a fast dive into a fluttering sub where a boom is wanted; no saturated narrow resonance), the crack first and the weight 20-50 ms behind it, stereo textures that differ in each ear, tails of material and air (0.4-1.5 s, low) so a fight's sounds overlap into a texture. Separately, a fight bed (the seething low field, ember crackle, air) that swells with the fight, ducks under every tell and drops to near-silence before the big hits: the largest single gap, and a design decision because of readability, so an option to try.

## Demon Slayer's sound: Tanjiro against Daki (2026-10-09, CS-228)

The user, 2026-10-09: "I also love the sounds from demon slayer if you wanna use those as refrence" ([Tanjiro vs Daki 4k ND](https://www.youtube.com/watch?v=0yYKIM9CsCo), 1:53, a fan upload of the Entertainment District arc). A full mix (score, voices, effects), so the effects were found as the sharpest attacks above 1.5 kHz (spectral flux, the 24 strongest), then each studied as a spectrogram beside its frame. Numbers measured; the rest read off the pictures.

1. **The attack is a wall.** In every one of the eight studied (the blade clashing in fire at 51.4 s, Daki's kick at 17.5 s, the sash strikes at 78-81 s), 20 Hz to 16 kHz light up in the same frame. A cut is the whole spectrum at once, not a click in one band.
2. **Then a dense body, held.** After the attack, noise fills roughly 200 Hz-16 kHz for 0.3-1 s and more: depth is density over time, not a few resonances decaying. Almost nothing in the effects is a clean line; the curved lines in the pictures are the voices.
3. ~~**Bright, with the weight underneath.**~~ **Corrected the same day:** the 24 attacks were found by searching above 1.5 kHz, so of course they were bright (2.9-6.5 kHz). Measured whole, four redesigns centre at 0.4-1.5 kHz with 65-81% below 200 Hz ("Four sound redesigns", above).
4. **Moves are trains of events.** Daki's sashes (78-81 s) are dozens of small cracks and whips a second, not one sound per strike.
5. **Breath as rhythm.** Tanjiro's Total Concentration breathing (10.4 s) is bands of breath noise pulsing about 1.3 times a second: the character's state, heard.
6. **Mixed hot:** the effects sit on top of the score and the voices, never under them.

**What it means for the deep kit:** ~~a sheared, sparking top over B's weight~~ (withdrawn 2026-10-09: it came from the biased brightness above; B's darkness is in line with the redesigns). The bodies of our hits could be held longer and denser (0.1-0.2 s today), from the material and the air rather than the room (the user found echo "too much" in October). The swing's air (the user: "THIS, this is the depth") already works the reference's way: dense noise held over the whole move.

## Mobile: how the big phone games do touch, menus and UI, and where we stand (2026-10-08, CS-119)

**Asked:** "the controls other than the movement stick just don't feel great, the menus, the UI, the game as a whole just isn't optimized for mobile gaming at all... Perform deep research on what most popular games do and how they approach mobile ports." Named: Control (iPhone), Genshin and HoYoverse's games, CoD Mobile, PUBG Mobile, Apex Legends Mobile. Nothing built.

### 1. Where we stand, measured (`dev/scenarios/phone.js` at 852×393, an iPhone 15 Pro sideways; a scratch text-size scan)
- **The controls:** Modern shows 7 round buttons on the right plus pause and fullscreen; Classic shows 9. The stick takes the left 48% of the screen and floats where the thumb lands; the camera is a touchpad on the rest; sprint comes from a full tilt; the parry button flashes when a blow is coming; a context button changes icon (Hook, Finish, Revive, Dive, Slide). All of these match the field (§2).
- **Text:** the button labels draw at 6 to 7 px, and the canvas HUD's small readouts look the same size in the shot. Apple's floor is 11 pt. In play, 7 of the 11 visible DOM text nodes are 7 px or less.
- **Overlaps:** the Parry button sits on the bottom-right HUD panel. The Weight panel sits bottom-left inside the stick's zone. Keyboard hints still show on a phone ("HOLD E · RELEASE"; the pause menu's "↑↓ or click · enter run · esc resume").
- **The pause menu** is the desktop command palette: a "type a command" field, rows about 36 px tall, 12 px grey descriptions. It reads fine but works like a keyboard tool.
- **No haptics on an iPhone at all:** `Touch.buzz` uses `navigator.vibrate`, which Safari doesn't have. Every press on glass happens without the buzz that tells your thumb it landed.
- **No layout editor:** only one size slider and one opacity slider (CS-025, parked in CS-204).

### 2. What the field does
1. **Don't mirror the controller.** Apple's WWDC26 session "Make your game great with touch" (built around Dredge) opens with this: mapping a pad one to one "clutters the screen with controls that compete for space". It's also the line between ports that worked and ports that didn't. GSMArena called Assassin's Creed Mirage's touch "surprisingly good" and Resident Evil's and Death Stranding's "appalling and borderline unusable". Ubisoft said it iterated on Mirage's controls more times than it could count. Remedy says Control's iPhone port changed "the in-game UI and game mechanics, like aiming and puzzles". Reviews still mostly recommend a controller for its later fights.
2. **Big hit areas, few visible controls.** Apple's rules: the stick answers anywhere on its half of the screen, the camera is a touchpad that moves exactly as far as the finger, sprint comes from tilting the stick past about 0.8 (so no second finger), the center stays clear, and frequent actions go at the bottom corners with rare ones at the top. **Hide what can't be used now** (the stick appears only while touched, a pickup button appears beside the item). Use **dynamic icons**: one button shows whatever it does right now.
3. **Merge two-finger actions into one.** Hold a button and drag to aim, then let go to fire: Apple's example, Diablo Immortal (a small aim control appears right on the skill button, so you can move and aim at once), Wild Rift (drag a skill button to aim, tap to quick-cast at the nearest enemy). Apple's ability wheel is drawn as touch controls themselves and closes by itself after 3 s.
4. **Telegraph more, because glass can't be felt.** Punishing: Gray Raven's attacks warn with a red flash. Zenless Zone Zero's parry is a timed press on a yellow flash. Honkai Impact 3rd's evade rewards a dodge in a 0.6 s window against glowing attacks. ZZZ is the proof that parry combat works on a phone: Android Police found that "parries, dodges, and team assists" all felt good, with "noticeably responsive" controls. The same review said the phone ran hot and the puzzles were "way too involved" by touch.
5. **Assist schemes plus raw control** (already researched: SF6 Modern, CoD Mobile Simple). Apex Legends Mobile and CoD go further: auto-fire, auto-loot, auto-open, each its own switch.
6. **Players arrange the controls themselves.** CoD Mobile's Custom Layout (drag, resize and set the opacity of every element, plus a left-handed swap), Apex Mobile's 3- and 4-finger presets, PUBG's and ZZZ's editors, and Mirage's "fully customizable" controls all let players do it. Genshin shipped with fixed buttons, and its first criticism was buttons "too close together and small" plus a stick that doesn't follow the thumb.
7. **The right side crowds first.** Apex Mobile's HUD was called "extremely crowded" and "overwhelming". EA's CEO said Respawn couldn't carry its fast team play over to touch, and it shut down within a year (2023-05-01). Apple made it its iPhone game of 2022 all the same.
8. **A controller is a first-class way to play on a phone.** Every AAA port supports Bluetooth pads, and HoYoverse games switch to controller glyphs. PGR, Wuthering Waves and ZZZ all added pad support after launch.
9. **Gyro aiming** (PUBG, CoD) is for fine corrections while scoped. It doesn't apply to a melee parry game.
10. **Menus and text:** Apple's text floor is 11 pt and its tap targets are 44 pt with 12 to 24 pt between them. Apple's handheld-games talk (Dylan Edwards, Meet with Apple 243) warns that a console layout shrunk onto a phone is "barely legible". HoYoverse builds one UI for touch and dresses it per platform (Genshin's phone menus as spellbooks, console as star maps; the PC version uses the same big tiles). Nothing in those menus needs typing.

### 3. What a web app on an iPhone can and can't do (the ceiling)
- **Haptics:** there's no Vibration API. A label's `click()` on a hidden `<input type="checkbox" switch>` gives one fixed system tick (Safari 17.4 and up, wrapped by the `ios-haptics` package). It has no strengths or patterns. One tester reports Apple closed it in iOS 26.5 (a single source, unverified). Real patterns need the native shell (CS-204).
- **Fullscreen:** no `requestFullscreen` on an iPhone; only a home-screen app hides Safari, and the status bar and home-indicator area stay.
- **Apple's Touch Controller framework** (WWDC26) is native and Metal-only, so it's no use to us inside a web page. Its design rules (§2.2 to §2.4) apply anyway.
- **Storage:** reports say Safari can evict a web app's data after a week unused (not verified here). Settings and a layout someone arranged could vanish.

### 4. What it means for us (proposals; nothing built)
- **Haptics through the switch trick:** a tick on every button press and on every parry. It's the cheapest fix for "doesn't feel great", if it still works on their iOS (to test on the phone first).
- **A thumb-first HUD on touch:** readouts move to the top edge, text at least 11 pt, no keyboard hints, and nothing under a button. The Counter button's ring already shows Weight, so the bottom-left Weight panel can go while playing by touch.
- **Fewer buttons on the screen:** Counter and Ability appear only when there's Weight to spend (Apple: hide what can't be used now). Ability becomes hold-and-drag from its own button: the wheel opens around the thumb, letting go uses it, dragging back cancels. Today it's a radial in the middle of the screen that needs a second tap.
- **The layout editor** (CS-025): drag, resize and set the opacity of each button, a left-handed mirror, and a reset.
- **Menus by touch:** the same code look, used differently. No text field (a search icon instead), rows of at least 44 pt, flags as chips you tap, a back button, and hints that follow the last device used.
- **A check:** no visible text under 11 px and no control overlapping another at 852×393, kept in `dev/checks.js` so it stays true.
- **Against:** a swiped parry like Infinity Blade's (a swipe has to travel before it can be read, which adds delay and makes a second way to parry, rule 1), and gyro aiming.

Sources: [Apple WWDC26: Make your game great with touch](https://developer.apple.com/videos/play/wwdc2026/358/) · [Apple: Design great interfaces for handheld games](https://developer.apple.com/videos/play/meet-with-apple/243) · [Apple: adapting your game interface for smaller screens](https://developer.apple.com/documentation/metal/adapting-your-game-interface-for-smaller-screens.md) · [Gematsu: Control on iPhone](https://www.gematsu.com/2026/04/control-ultimate-edition-now-available-for-iphone-ipad) · [Digital Trends: Control on iPhone](https://www.digitaltrends.com/gaming/control-ultimate-edition-just-landed-on-iphone-and-ipad-and-i-highly-recommend-it/) · [App Store reviews: Control](https://apps.apple.com/us/app/control-ultimate-edition/id6502953520?see-all=reviews&platform=iphone) · [GSMArena: AC Mirage on iPhone](https://www.gsmarena.com/assassins_creed_mirage_for_iphone_review-news-63311.php) · [TouchArcade: Mirage interview](https://toucharcade.com/2024/06/24/assassins-creed-mirage-iphone-interview-ubisoft-sofia-producer-controller-support-touch-controls-uncapped-frame-rate-ipad-m1-metalfx/) · [Destructoid: Genshin on mobile](https://vip-develop.destructoid.com/?p=260491) · [Activision: CoD Mobile controls](https://blog.activision.com/call-of-duty/2019-10/Getting-a-Grip-on-the-Call-of-Duty-Mobile-Controls) · [Tom's Guide: Apex Mobile](https://www.tomsguide.com/features/apex-legends-mobile-is-flawed-but-it-has-still-consumed-my-life) · [TheSixthAxis: Apex Mobile](https://www.thesixthaxis.com/2022/05/16/apex-legends-mobile-review-iphone-android/) · [Pocket Gamer: Apex Mobile](https://ee.pocketgamer.com/articles/084158/apex-legends-mobile-review/) · [iMore: Apex Mobile shutdown](https://www.imore.com/gaming/apples-2022-iphone-game-of-the-year-is-already-shutting-down-in-may-but-why) · [Android Police: ZZZ hands-on](https://www.androidpolice.com/zenless-zone-zero-hands-on/) · [Automaton: ZZZ controllers](https://automaton-media.com/en/news/zenless-zone-zero-how-to-set-up-a-controller-on-iphone-and-android/) · [Android Police: PGR](https://www.androidpolice.com/2021/07/16/punishing-gray-raven-is-a-gacha-action-rpg-with-graphics-that-actually-impressed-me/) · [Honkai Impact 3rd wiki: combat](https://houkai3rd.fandom.com/wiki/Combat_system?oldid=8887) · [TechRadar: Diablo Immortal on phones](https://www.techradar.com/news/ive-played-diablo-immortal-how-blizzards-dark-action-rpg-plays-on-smartphones) · [Wild Rift guide](https://www.oneesports.gg/wild-rift/the-ultimate-guide-to-wild-rift-for-league-of-legends-players/) · [Android Central: PUBG gyro](https://www.androidcentral.com/how-use-gyroscope-controls-aiming-pubg-mobile) · [Wikipedia: Infinity Blade](https://en.wikipedia.org/wiki/Infinity_Blade) · [ios-haptics](https://npmjs.com/package/ios-haptics) · [Ionic: the switch haptic](https://github.com/ionic-team/ionic-framework/issues/29942) · [iPhone web game guide](https://gist.github.com/fozzedout/5e77925381991a9570151550992baf14) · [MagicBell: PWA limits on iOS](https://www.magicbell.com/blog/pwa-ios-limitations-safari-support-complete-guide)

## Clyde's basics: how a third-person gunman stands, walks, runs, jumps and lands (2026-10-07, CS-207)

**Asked:** "continue on to animations of the basics, better walk run, jump etc etc all the basics that have a lower likelihood for drastic change. Do proper extended research before you begin so that you can deliver a spectacular product" (after FB-338: "his walking animation sucks, his gun holding sucks, all his animations look exceedingly awkward"). **Built from it:** `js/moves.js`, behind Try options → Clyde → Moves (CHANGELOG, 2026-10-07).

### 1. What he had, measured (`dev/scenarios/moves.js`, before)
- **One borrowed body.** He ran on Vee's shared gait (`procRun`, posed for a sword) with `Gun.READY` pinning the shotgun to his chest: in every gait, start, stop and jump the arms did not move at all (the frames, `moves_clyde_before_*`).
- **The run sat back:** knees bent the whole stride, never straightening into a push-off, the torso nearly upright over hips that stayed behind the feet. This is the textbook run-cycle mistake (AnimSchool: the contact leg is near straight, the push straightens it; a seated look is the hips behind the feet).
- **A walk at 3 steps a second** (184 a minute: the shared table's cadence), a scurry for a heavy man; a run at 4.2 a second.
- **No take-off, no tuck, no reach:** a jump was Vee's two air poses with the gun pinned on top.
- **He always faces his crosshair** (`postUpdate`), so every camera turn spun him in place: the root turned and his feet turned with it, sliding round on the roof. And every sideways move rotated the whole stride, knees still pointing at the aim (a crab walk).

### 2. What the field does, and what it became here
- **Locomotion as a controlled fall in four poses** (Richard Williams, *The Animator's Survival Kit*: contact, down, passing, up; personality in the spacing: linger on the down and the walk gets heavy). A walk vaults over the planted leg (the hips highest mid-stance); a run sinks on it (the down) and floats between steps. **Here:** both, blended by how much of the stride is on the ground; a deeper down on the run (6.5 cm) for his weight.
- **Real numbers** (gait biomechanics): the centre of mass rises and falls ~5 cm walking, 5-10 cm running; it sways ~6 cm side to side walking; the pelvis turns ~4° each way and more with speed, and tilts (the free side drops); 160-185 steps a minute running, the trunk ~3-5° forward from the ankles, the elbows ~90°. **Here:** hips 6 cm walking, 11.5 cm running; 135 steps a minute walking, 192 running (heavier and longer than Vee's 184/254); the pelvis turned 7-11° and tilted 5° (a new channel); his weight over the planted foot.
- **Procedural gaits** (David Rosen, *Overgrowth*, GDC 2014: a responsive character from 13 keyframes, a run from two, springs and leans on top; Little Polygon's procedural locomotion: a damped spring for speed, a lean from acceleration, hips on sines whose frequency follows speed, IK feet). **Here:** the same family, our rig's: the stance foot moves exactly with the roof (no skating by construction: the share of the stride on the ground shrinks as speed grows, so a blast-fast run becomes long bounds), the swing a curve through keys (heel kick, knee drive, reach, paw back) that *passes through* them moving (the CS-207 evaluator lesson) and meets the roof at its speed.
- **The AAA standard: starts, stops, pivots, turn in place, strafing** (Epic's *Paragon*, Laurent Delayen: distance matching, stride and orientation warping, sync markers; Lyra after it). Orientation warping: the legs turn toward the motion, the hips part way, the upper body stays on the aim; backwards, a backpedal. **Here:** the legs turn to where he's going, the hips 55% of it, the chest on the aim; knees and feet along the stride (the rig's knee and a new foot-turn channel); past ~110° the cycle runs in reverse, with a little hysteresis so the hips flip once.
- **Turn in place, error-driven** (a 2026 procedural toolkit's description: feet planted while the body turns, a step when the twist builds, the hips following part way and the spine unwinding the rest, weight onto the standing foot, a shuffle for long fast turns). **Here:** exactly that: the feet keep their place and their own facing on the roof while he turns with the camera; past 0.2 m or 34° off their spot, or out of place after a stop, a foot steps (0.22 s, 0.15 s when turning fast), its partner after it; the stop is the same steps.
- **Jumps that respond** (game animators: anticipation of 2-4 frames at most, or players feel the delay; stretch on the way up, squash at the top and on impact; Unreal's distance matching for landings: the legs reach for the ground from the time left to it). **Here:** no crouch before (the jump leaves on the press, as it must); the push shown in the first fifth of a second in the air (the push leg extended, the lead knee up); a running leap gathering into a tuck at the top; the legs reaching for the roof in its last 0.24 s (from the height and the fall speed); a landing that gives by how hard it was, carried through when he's running.
- **Long-gun carries** (the field: low ready, the stock in the shoulder and the muzzle ~45° down; high ready; port arms, diagonal across the chest; sul; games carry the weapon lower in a sprint to say "not ready", on a separate upper-body layer). **Here, three to pick from:** low ready, port arms, and one hand (on his shoulder standing, down at his side swinging as he runs, the free arm pumping: the most expressive, and a one-armed blast flows from it). The aim, the reload and the blasts still take the arms over (`Gun.pose`, `Heavy.pose`).
- **Weight on springs** (Holden, "Spring-It-On": critically damped springs set by a half-life; a weapon's sway and recoil as springs is standard in shooters). **Here:** the hands chase the carry through springs (55-80 ms half-life); every footfall, landing and stop dips the gun and the chest.
- **Idles with life** (the craft: a breath as the ground texture, weight shifts, contrapposto, fidgets on top that say who they are). **Here:** his weight on his back leg, a slow shift every ~11 s, the breath (manner), and left alone a neck roll every 7-12 s.
- **Vanquish's knee slide, Apex's and Sojourn's slides** (the slide as the move: low, fast, shooting). **Here:** his own slide pose: the lead leg out along the roof, the other folded under, leaning back 26-35°, the gun forward.
- **Not for us** (the 10-07 research holds): motion matching and mocap libraries.

### 3. What none of this can judge, and what wasn't verified
- Feel and taste: which carry, how heavy, how bouncy. Hence the options.
- The toolkit description of turn in place is a product page (2026), not a talk; the gait numbers are from clinical gait pages and running guides (ranges, not one study).
- *Paragon*'s and Rosen's talks were known through summaries (the pages fetched have only abstracts); the techniques used are the well-documented ones.

Sources: [Richard Williams' contact method (UW course notes on *The Animator's Survival Kit*)](https://courses.cs.washington.edu/courses/cse459/19au/assignments/assignment_5/index.html) · [AnimSchool, "The Key Poses of a Run Cycle"](https://blog.animschool.edu/?p=634) · [Kinematic analyses of gait (OUHSC)](https://ouhsc.edu/bserdac/dthompso/web/gait/KNMATICS/gait.htm) · [Quantitative evaluation of the major determinants of human gait (J. Biomech. 2014)](https://www.doi.org/10.1016/j.jbiomech.2014.02.002) · [Vertical oscillation for runners (Marathon Handbook)](https://marathonhandbook.com/vertical-oscillation-running/) · [Running form and biomechanics (runbikecalc)](https://runbikecalc.com/blog/running-form-biomechanics-complete-guide-2026) · [David Rosen, "An Indie Approach to Procedural Animation" (GDC 2014, Game Anim)](https://www.gameanim.com/2018/03/04/indie-approach-procedural-animation/) · [Little Polygon, "Procedural Animation: Locomotion"](https://blog.littlepolygon.com/posts/loco1/) · [Bringing a Hero from Paragon to Life (Game Anim)](https://www.gameanim.com/2016/11/23/bringing-hero-paragon-life-ue4/) · [Game Anim Spotlight: Laurent Delayen](https://www.gameanim.com/2016/11/29/game-anim-interview-laurent-delayen/) · [Unreal's AnimDistanceMatchingLibrary](https://docs.unrealengine.com/PythonAPI/class/AnimDistanceMatchingLibrary.html) · [ArtemSereda, Procedural Animation Toolkit: turn in place](https://forums.unrealengine.com/t/artemsereda-procedural-animation-toolkit/2741124) · [Game development animation principles: jump anticipation](https://playbooks.com/skills/dylantarre/animation-principles/game-development) · [Third-person shooter animation guide (MoCap Online)](https://mocaponline.com/blogs/mocap-news/third-person-shooter-animation-guide) · [Long gun ready positions (Guns Magazine)](https://gunsmagazine.com/discover/ready-or-not/) · [Idle animation tips (GarageFarm)](https://garagefarm.net/blog/idle-animation-tips-to-animate-your-characters) · [Daniel Holden, "Spring-It-On"](https://theorangeduck.com/page/spring-roll-call) · [Vanquish's slide (Film Stories)](https://filmstories.co.uk/features/vanquishs-killer-feature-all-on-the-slide/) · [Overwatch's hero animation, personality first (GDC 2016 summary)](https://babel.speldesign.uu.se/?p=113918)

## Animation, from the engine up: what would make our moves look and feel better (2026-10-07, CS-207)

**Asked:** "I want you to do a generalised research on animation, how can we improve animations in our game? You, Claude is who primarily handles all animations, how can we improve our tooling? stack? code? the very understanding of animation? to have better looking and feeling animations?" The 2026-10-05 sweep (the next section; AUDIT §2) already measured the symptoms and the principles. This section looks one level down: **why** the symptoms happen, what the field does about each, and what that means for our rig. **Built 2026-10-07, kept 2026-10-08** (the evaluator, §5's first step; js/rig.js; the user: "fix the animation evaluator asap", then "Keep"; the old evaluator deleted): one monotone cubic per channel through the keys (Fritsch-Butland slopes: the speed carries through a passing key, stops at a reversal, a hold, a chain delay and the end; the contact arrives at the cut's pace, capped at 4x the follow-through's), the body's speed carried into a new clip at `play()` (bounded inertialization), the blade's direction and each hand's place as their own tracks (the great circle of the "overhead cuts' path" option; the hand straight across where the line clears the body). Measured on slash1 (`pose-read.mjs slash1`, and `--old`): the cut's spacing 146·230·112 → 32·102·239 cm a frame (it accelerates into the contact), at contact 5% → 29% of the peak, 32 → 15 ms early, the follow-through 72·43·21·6·2·4 → 27·29·29·26·20·11 (no dead stop), IK short on 40 → 30 frames. Across the 14 attacks (the curves check, 240 Hz): 0% → 17% at contact, every one faster; a cancel 41 → 134 m/s became 38 → 70. What it can't do: make the contact the peak where the follow-through key sits close (slash1's K3 is 1.4 m away 110 ms later; a blade kept at the cut's pace would need 20 m), which is the authoring of CS-207. Not built: the spring layer (§2), reach as a share of the arm (§4.1).

**The short answer:** the stack is right and the rig is right. The weak part is the **evaluator** (how rig.js moves from key to key) and the **authoring** (I write ~34 numbers per key, blind). Most of the flaws the sweep found come from three design choices in `Animator.evalClip`, and the field has known, cheap fixes for all three.

### 1. What the evaluator does today, measured (`pose-read.mjs slash1`, 2026-10-07)

- **Every key is a full stop.** Each segment runs its own ease from the previous key to the next (rig.js `evalClip`), so the body's speed falls to about zero at every key. slash1's blade tip, in cm per 60 fps frame: wind-up `148·112·70·29` (it *starts* at full speed out of the stance and parks at the wind-up), the cut `146·230·112`, then `72·43·21·6·2·4` (it parks again after the cut), then the recovery starts from rest, `1·6·11·24·39·51·60·64…`. An animator's curve passes *through* the middle keys still moving (Williams' "passing positions"); ours start and stop at each one. That is the root of "fastest before contact" (every one of the 16 attacks, today's `--attacks`: at contact the tip moves at 0-13% of its peak). The 'snap' ease only makes it worse. The option "Hits freeze on the fastest frame" (CS-199) moves the freeze to fit; it doesn't fix the curve.
- **A transition forgets how fast the body was moving.** `play()` copies the current pose and eases from it as if it were standing still. Cancel a cut into the next and the body's momentum is dropped for a frame, then picked up again: a small hitch in exactly the moments that should flow (strings, cancels, the dash out of a cut).
- **Angles are blended one number at a time.** Already known for the blade (the "overheads' path" option, `arcBlade`); it holds for the hand's angle around the body too: a hand that should travel straight across the chest swings round the cylinder.
- **Hands are written in metres around the neck, not as reach.** The IK clamps on 40 of slash1's 56 frames (worst 16 cm) and on most attacks; when the bodies changed (CS-208) every clip's reach changed with them. What I write isn't what's drawn, and it breaks again whenever a body changes.
- **Nothing settles.** The kinetic chain (`CHAIN`) delays when each part *starts*; nothing makes a part *finish late* (overlap, follow-through, a settle). The clothes and hair have springs (dress.js); the body itself has none.

### 2. What the field does (the techniques that fit us)

- **Curves through keys, not segments between them.** Hermite and Catmull-Rom splines, or Kochanek-Bartels (TCB: tension, continuity, bias per key; the curve type 3ds Max and most game tools use) carry velocity through a key. Two kinds of key, as animators use them: an **extreme** (the wind-up, the end of the follow-through: the curve may stop there) and a **passing** key (the contact: the curve keeps its speed through it). The contact becomes a marker on the fastest part of the curve, which is where the eye reads impact. Fixes "fastest before contact" at its root, and the dead stops after each cut.
- **Inertialization and dead blending** (David Bollo, *Gears of War 4*, GDC 2018; Daniel Holden, "Dead Blending", 2023). Instead of crossfading from a frozen snapshot, carry the old motion's offset and velocity and decay them smoothly into the new clip. Dead blending needs only what we already have: the current pose and its velocity (a finite difference of the last two frames). Smooth cancels with no hitch, and one clip evaluated instead of two (cheaper on a phone).
- **Springs on top of the pose** (David Rosen, Overgrowth, GDC 2014: a responsive character from 13 keyframes plus springs and procedural layers; Holden, "Spring-It-On", 2021: critically damped springs set by a half-life, which reads in plain words). A post-process: each channel (or the chest, head, free hand and blade) chases the clip's value through a spring. Overlap and follow-through come for free, a hit is an impulse into the springs (the body rocks and settles without a new clip), and the half-life is one number per part the user can feel. Must stay very stiff on the blade and the contact, or it softens the strike (rule 7).
- **Motion matching** (Simon Clavet, *For Honor*, GDC 2016: search a big motion-capture library every frame for the frame that best fits the pose and the stick). The state of the art for locomotion, but it needs minutes of mocap and an animator's markup. **Not for us:** we have no mocap, the game is stylised, and our procedural gait (anims.js `GAITS`, measured so the feet never skate) already does what it buys.
- **Hit reactions sell the hit** (Sakurai, *Creating Games*: shake the one who's hit more than the attacker, horizontally on the ground and vertically in the air, decaying; keep the attacker moving a little through the stop; scale the shake by camera distance; blend into the damage pose rather than snapping). Sifu's lesson ("Sifu's hand-to-hand", at the end of this file) is the same: the victim's side is where feel is cheapest. The enemies are still capsules (Q138), so CS-224 is where most of the "impact" headroom is.
- **Reference capture.** Our tracker (MediaPipe, `ref_pose.py`) loses fast, blurred frames, which are the ones we want (Victor's crouch and air cuts were posed by eye). The 2024 research recovers whole-body motion in world space, through blur, with the root's path and foot contacts: WHAM (CVPR 2024) and GVHMR (SIGGRAPH Asia 2024; 28% better than WHAM on one benchmark, less foot sliding). Both are research code that wants an NVIDIA GPU. They may not run on this Mac; a rented GPU for an hour per reference would do. Not verified.
- **AI that makes motion from text** (MDM, MoMask and others): realistic mocap-style motion, not stylised samurai work, and nothing we could tune. **Not recommended.**

### 3. The understanding: what I should know and check, and don't yet

The sweep gave me the principles (Cooper's 12, the Williams spacing, Sakurai's hit-stop). What's missing is turning more of them into **measures**, because I can't see motion, only numbers and stills:
- **Speed through every key** (the new check): a curve that stops at a key that isn't an extreme is a flaw.
- **Moving holds:** in a hold (the wind-up, the zanshin, the idle), nothing should be perfectly still and nothing should drift more than a few cm. Measure: per-part travel during each hold.
- **Twinning:** left and right doing the same thing at the same time reads as lifeless. Measure: mirror symmetry of the limbs per frame.
- **Line of action and silhouette from the play camera:** how curved the spine-to-leg line is in the wind-up and the contact; whether the limbs and the blade stand clear of the torso (negative space) from behind the shoulder, the camera the player actually has.
- **Overlap order:** after a stop, the hips settle first, then the chest, the head, the free hand, the blade. Measure: when each part comes to rest.
- **Spacing per frame on screen:** the blade crosses ~2 m between two frames at slash1's peak (234 m/s at the tip). That is the ufotable smear look only if the trail fills the gap; without it, the eye sees a jump. Measure the gap against the trail's length.

### 4. The tooling: what to add (the Lab's Motion tab and the pose tools exist)

1. **Write intent, let the solver find the numbers** (the sweep's "fitter", never built): a cut as *a plane, where it starts, where it lands, where it ends, how hard*; a hand as *how far out, as a share of the arm*. The rig solves the channels on each body, so a body change no longer breaks every clip. This also kills the IK clamps at the source.
2. **A curve view** in the Lab's Motion tab: each part's speed over time, keys marked, the contact marked; old and new curves overlaid.
3. **Side by side, voted:** two versions of one move playing at once (on loop, from the play camera and from the side), and a button for which one is better that writes the pick to a file I read. Your verdict reaches me as data, not as a sentence after a deploy (the sweep's problem D).
4. **More checks in `pose-read`** (§3), so every clip has a craft report and a regression shows up in `node dev/check.mjs`.

### 5. Recommendation, and what worries me

- **The order:** the evaluator first (curves through keys, dead blending, the blade and hands as rotations, reach as a share of the arm), *then* the spring layer, *then* the CS-207 pass on every move, *then* hit reactions with CS-224. Redoing the moves before the evaluator would mean redoing them twice.
- **The risk is rule 12.** A new evaluator changes how *every* approved move plays, Victor's level 3 and the jump included. So it goes behind a flag (rule 15), clip by clip, with the old curve one switch away, and the approved moves get compared side by side before anything flips.
- **Prove it on one clip first:** slash1 under the new curve, the spring layer and dead blending, against today's, side by side. If you can't feel the difference, we stop there and keep the cost low.
- **Keep:** the three.js stack, the channel rig, IK, the procedural gait, code-only poses. Skeletal meshes, keyframing in Blender, mocap libraries and motion matching would each cost the thing that works: a rig small enough that I can reason about it and run it in Node.

**Not verified:** whether GVHMR or WHAM run on Apple silicon; how much a spring layer costs per body on an iPhone (it should be tens of channels per frame, which is nothing, but not measured); the Kochanek-Bartels claim about which tools use it is from memory, not a source checked today.

Sources: [David Rosen, "An Indie Approach to Procedural Animation" (GDC 2014, Game Developer)](https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation) · [David Bollo, "Inertialization: High-Performance Animation Transitions in Gears of War" (GDC 2018)](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions) · [Bollo, "High Performance Animation in Gears of War 4" (SIGGRAPH 2017)](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf) · [Daniel Holden, "Spring-It-On: The Game Developer's Spring-Roll-Call"](https://theorangeduck.com/page/spring-roll-call) · [Daniel Holden, "Dead Blending"](https://theorangeduck.com/page/dead-blending) · [Simon Clavet, "Motion Matching and The Road to Next-Gen Animation" (GDC 2016)](https://gdcvault.com/play/1022985/Motion-Matching-and-The-Road) · [Sakurai's eight ways to improve hit-stop (Nintendo Wire)](https://nintendowire.com/news/2022/12/12/this-week-in-sakurai-12-5-12-11-fine-tuning-hit-stop-and-cheating-the-system/) · [WHAM (CVPR 2024)](https://arxiv.org/html/2312.07531v2) · [GVHMR (SIGGRAPH Asia 2024)](https://github.com/zju3dv/GVHMR) · [Jonathan Cooper, *Game Anim* (2nd ed.)](https://www.routledge.com/Game-Anim-Video-Game-Animation-Explained/Cooper/p/book/9780367707651)

## Principles, and how to measure them (2026-10-05, the sweep)

**Asked:** "Maybe our tech is as good as it gets, but we lack in understanding of game dev principals, animation principals, camera principals, gameplay principals, or even ThreeJS and web principals... maybe a good hefty long research into those concepts will improve your output quality." Until now this file held 43 sections on references and almost none on principles (Swink, Sakurai, Cooper, Nesky, Williams: 0 mentions). Four research tracks; the full findings are in docs/AUDIT_2026-10-05.md.

**Animation (verified from the sources below; the measurements are ours):**
- **Responsiveness vs anticipation.** Games shorten the wind-up and sell weight with the recovery, the holds and the follow-through (Cooper). Measure it: wind-up, strike and recovery in 60 fps frames per attack. Ours run about 4:4:19 frames, but some wind-ups are faster than their cuts (s1, the wheel, elimRise).
- **Fastest at contact.** The eye reads impact where the blade is fastest. Measure it: the frame of the blade tip's peak speed against the contact frame. Ours peak 17-112 ms before contact in all 13 attacks, because the 'snap' ease is fastest at the start of its segment.
- **Arcs.** Natural motion travels on arcs. Measure it: whether the blade stays in its swing plane, and the turn per frame. Our overhead cuts leave their plane (slash3 points straight out to the right mid-swing) because the blade's two angles are blended separately.
- **Few poses plus procedural motion** (David Rosen, Overgrowth, GDC 2014) is the nearest precedent to our rig. **Critically damped springs and inertialization** (Daniel Holden; David Bollo, Gears of War, GDC 2018) carry velocity across clip changes; ours throws it away at every `Animator.play`.
- **Timing notation.** Timing sheets and frame data (startup / active / recovery) give a designer and an LLM the same exact words.

**Feel and combat:**
- Swink's six parts of game feel: input, response, context, polish, metaphor, rules.
- An NLP study of player reviews ranks **hit-stop, sound coherence and camera control** as the top three of 19 impact features. All three are measurable headless here.
- **Sakurai on hit-stop:** who freezes, who shakes, and for how long. Smash's hitlag for a mid hit is about 13 frames against our 45 ms, so we sit deliberately at the short (DMC-like) end. "More impact" should go to the victim's hold, light and sound before longer freezes.
- **Freeflow / attack tokens** (Batman Arkham, Doom 2016) and God of War 2018's off-screen attack rules. Our token pool is shared by both co-op players and has no on-screen bias.
- **Camera:** Nesky's "50 Game Camera Mistakes" counts *not* auto-turning while running as a mistake. That opposes rule 5, so we compensate with translation and composition: shoulder swap, look-point bias, lag, never the yaw. Eiserloh's trauma shake is what ours is built on. Our light cuts peak at trauma 0.16-0.19, so their shake is about 0.05°: effectively none.

**The web platform:**
- Safari on iOS reportedly holds pages and home-screen apps near 60 fps unless a feature flag is turned off (unverified on the user's phone: QUESTIONS 141).
- iOS mutes Web Audio on the silent switch unless the page sets `navigator.audioSession.type = 'playback'`.
- `navigator.vibrate` doesn't exist on iOS.
- WebGPU shipped in Safari 26. Moving the game to it means rewriting every custom shader and the post chain in TSL: not worth it now.
- three.js is reportedly at r186, with renames since r170 (from a secondary summary; check the release notes).
- Strudel is AGPL, so a pattern language for the score would be our own small parser.
- Rez and Hi-Fi Rush sync by quantising the player to the beat (rule 6 forbids it). DOOM 2016 and Metal: Hellsinger adapt the music to the player instead.

**LLMs:**
- Vision models are near chance on relative depth (BLINK) and weak on motion across frames (TOMATO).
- Turning visual tool output into structured text raised accuracy by about 22 points in one study ("Perception Programs", arXiv 2604.12896; only the summary was read).
- LLM judges favour the first option shown and their own outputs.
- Anthropic's guidance: keep CLAUDE.md files short (an @-import still loads at launch); use path-scoped rules and skills for reference material; put images before the question, labelled.

**What it means for Counterstance:** every principle above that matters to this game becomes a number the tools can check (AUDIT §2, §5). Talk to me in those terms (AUDIT §9).

**Sources:**
- Cooper, "12 principles of animation in video games": https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games
- Sakurai, "Stop for Big Moments!": https://www.youtube.com/watch?v=OdVkEOzdCPw
- Timing sheets: https://wiki.cartoonedin.com/books/faqs/page/how-to-read-a-timing-sheet
- Rosen, GDC 2014: https://www.youtube.com/watch?v=LNidsMesxSE
- Bollo, Inertialization (GDC 2018): https://www.youtube.com/watch?v=BYyv4KTegJI
- Holden, springs: https://theorangeduck.com/page/spring-roll-call
- Swink: https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient
- Juice It or Lose It: https://www.youtube.com/watch?v=Fy0aCDmgnxg
- Eiserloh, GDC 2016: https://www.youtube.com/watch?v=tu-Qe66AvtY
- Nesky, GDC 2014: https://www.youtube.com/watch?v=C7307qRmlMI
- God of War combat, GDC 2019: https://www.youtube.com/watch?v=hE5tWF-Ou2k
- The impact study: https://arxiv.org/abs/2208.06155
- 120 Hz in Safari: https://www.macrumors.com/how-to/enable-smoother-120hz-browsing-in-safari/
- AudioSession: https://developer.mozilla.org/en-US/docs/Web/API/AudioSession
- Safari 26: https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
- Strudel: https://github.com/tidalcycles/strudel
- BLINK: https://arxiv.org/abs/2404.12390
- TOMATO: https://arxiv.org/abs/2410.23266
- Perception Programs: https://arxiv.org/abs/2604.12896
- LLM-as-judge bias: https://arxiv.org/abs/2306.05685
- Claude memory docs: https://code.claude.com/docs/en/memory
- Claude vision docs: https://platform.claude.com/docs/en/build-with-claude/vision

## Characters: how others make simple figures look alive (2026-10-03, CS-006)

**Asked (the user, after the second dressed pass):** "Vee still looks half decent, save for her weird hair coming around her ears... but Clyde, especially his face and hair look god awful... I don't think expressions are working at all... we need something different, some stylized solution that makes them work... And both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc... forget how I told you to make them look, and how our current implementation works... Do some reasearch, ask me questions, take a good long look at how we do characters or how others have pulled it off... We need to figure out our approach first."

**What others did (verified):**
- **Superhot:** the first crystal men had faces; "it gave too much definition to the enemy", so they were made faceless, "generic representations of people, a bit like 3-D versions of stick figures". Red against white for readability; the simple look also bought time for the mechanics.
- **Inside and Limbo (Playdead):** every character is faceless; the boy comes alive "through exquisite animation" (examining the world, ducking, bursting into a run). Their rendering talk is titled "Low Complexity, High Fidelity".
- **Journey (thatgamecompany):** "not too young or too old, not male or female, no arms, pointy feet, and a simple cloth simulated robe"; its emotions show "only through the swaying cloth". No face, so the figure is anyone; the scarf's length is the only sign of experience.
- **Ape Out:** Bennett Foddy suggested making the ape a one-coloured silhouette (Saul Bass's posters), and "it took a lot of time and experimentation to actually make it look good".
- **Hollow Knight:** "clean and simple" designs that "animation fills ... with personality"; most characters wear masks, and the Grey Mourner's sorrow is "body bent facing the ground".
- **Sable:** thin black outlines, soft flat colours, no shading but comic dots (Moebius); outlines also give depth and distance.
- **Ōkami:** first planned as photoreal 3D; the PS2 couldn't, so it became cel-shaded sumi-e ink, which became the game's identity (the Celestial Brush).
- **Guilty Gear Xrd (Arc System Works, GDC 2015):** "competing with anime" rather than realism: frames deliberately cut so the 3D moves like 2D, cel shading kept consistent by hand-editing normals, hair outlines simplified. It took a dedicated art team.
- **Overgrowth (David Rosen, GDC 2014):** responsive, fluid animation from "only 13 keyframes in total": a run is two poses (pass and reach) blended by distance travelled, with physics and IK layered on top.
- **Rain World:** creatures are "a bunch of points in space" connected at distances, drawn as "a paper doll"; soft, bendable, procedural.
- **Scott McCloud, *Understanding Comics*:** "amplification through simplification": a photo is one person, a smiley is nearly everyone; the simpler the face, the more the viewer fills in and identifies.
- **The uncanny valley of motion:** audiences are far more sensitive to imperfect motion on realistic characters than on stylised ones; the more detail a body has, the more its motion has to earn it.
- **VRoid Studio and three-vrm (pixiv):** a free anime character creator (sliders for faces, hair, outfits) exporting VRM, which three.js loads; VRM carries standard expressions (joy, angry, sorrow, fun, surprised, blink, mouth shapes) and a toon shader (MToon). The creator sets commercial use in the file.

**What it means for us (analysis):** every one of these matched the detail of the drawing to the detail of the motion. Our motion is procedural (a few key poses, IK, springs), which is Overgrowth's and Rain World's level, not Guilty Gear's. The ink silhouette worked because it was as abstract as the motion: the eye fills in what isn't drawn (McCloud, Superhot, Playdead). The dressed passes drew more than the motion could carry (skin, anatomy, faces), so the motion's flaws became the subject. Either the drawing stays that abstract and the character lives in the shape, the cloth and the light (Journey, Inside, Ape Out, Hollow Knight's masks), or the characters come from a tool that gives real anime faces (VRoid), and then the animation has to rise to match, which is the expensive half. The options and questions are in CHARACTERS.md ("The approach, reconsidered").

**Sources:** [Superhot (Fast Company)](https://www.fastcompany.com/3057098/superhot-is-a-video-game-stripped-down-to-nothing-but-violence); [Superhot (Wikipedia)](https://en.wikipedia.org/wiki/Superhot); [INSIDE presentations (Playdead)](https://blog.playdead.com/articles/inside_presentations/inside_publications.html); [The rendering of INSIDE (80.lv)](https://80.lv/articles/the-rendering-of-inside-low-complexity-high-fidelity); [Journey's character, its iterations (ctrl500)](https://ctrl500.com/art/the-main-character-of-journey/); [Journey (Wikipedia)](https://en.wikipedia.org/wiki/Journey_(2012_video_game)); [When we made Ape Out (MCV/Develop)](https://mcvuk.com/development-news/when-we-made-ape-out/); [Hollow Knight character designs (TheGamer)](https://www.thegamer.com/hollow-knight-best-character-designs/); [How Shedworks refined Sable's art (Game Developer)](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability); [Ōkami (Wikipedia)](https://en.wikipedia.org/wiki/%C5%8Ckami); [Guilty Gear Xrd's art style, GDC 2015 (Arc System Works)](https://www.arcsystemworks.com/guilty-gear-xrds-art-style-the-x-factor-between-2d-and-3d-talk-from-gdc-2015-is-now-available-online/); [An indie approach to procedural animation (Game Developer)](https://www.gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation); [Overgrowth-style pose blending (Unreal forums, summarising the talk)](https://forums.unrealengine.com/t/wip-pose-based-animation-blending-overgrowth-style/27768); [Animating Rain World (Game Developer)](https://www.gamedeveloper.com/art/video-animating-i-rain-world-i-and-its-many-squishy-stretchy-creatures); [Amplification through simplification](https://redflagged.wordpress.com/2009/03/01/amplification-through-simplification/); [The uncanny valley in animation (Cascadeur)](https://cascadeur.com/blog/general/the-uncanny-valley-effect-in-animation); [three-vrm (pixiv, GitHub)](https://github.com/pixiv/three-vrm); [VRM explained (Viverse)](https://news.viverse.com/post/vrm-models-explained)

## The heroes' outfits: 2B's boots, David's build (2026-10-03, CS-006)

**Asked:** Vee's boots "like 2B's from Nier Automata, except not as long, so they terminate at her ankles, no further"; Clyde "extremely wide in frame, like David after Episode 6 in Cyberpunk edgerunners, big buff guy". (The outfits themselves are the user's and their wife's pictures: a cream cropped shirt and black wide-leg trousers for Vee; a navy linen hooded henley and black cargo joggers for Clyde; Clyde's shoes from a drawing of wrapped shins over slip-on shoes.)

**What they are (verified):** 2B wears black leather thigh-high boots with heels (cosplay versions measure an 11 cm heel), sleek and glossy. David Martinez, after the time skip between episodes 6 and 7 (about a year), "has become ... an impressively muscular man" from a scrawny kid, taller and broader, with implants added.

**For Counterstance:** Vee's boots are glossy black (one hard highlight), heeled (6 cm here), cut at the ankle. Clyde's build is wider (shoulders 0.235 m from the neck, against Vee's 0.165), taller, with thick arms and neck and sloping traps; no implants (LORE: an ordinary townsman, the tech man).

**Sources:** [YoRHa No.2 Type B (NieR Wiki)](https://nier.fandom.com/wiki/YoRHa_No.2_Type_B); [2B costume guide (Costume Wall)](https://costumewall.com/dress-like-2b-nier-automata/); [David Martinez (Cyberpunk Wiki)](https://cyberpunk.fandom.com/wiki/David_Martinez); [Cyberpunk Edgerunners' time skip (CBR)](https://www.cbr.com/cyberpunk-edgerunners-episode-7-time-skip-strengths-weaknesses/)

## Gigaflare, and guns that are arms (2026-10-03, CS-188)

**Asked (the user, with a clip):** "I also have some inspiration for Clyde's version of the star. All be it, for this requires a new idea I have been having where all the ranged weapons are just his arms, upgrading and modifying as we go, rather than him holding a weapon, all shots come from his arms. His arm is a single shot handgun like at 0, eventually becomes wider and multi muzzle at level 2 or something like a shotgun, then a longer arm with a focused barrel as sniper, and than a much thicker beam canon like arm, basically like the sun gun we already have but as his arm instead, and for gigaflare for example, a bunch of canons build around both of his arms etc..."

**What the reference is (verified):** Bahamut Arisen, a summon in Final Fantasy VII Rebirth and an optional boss in Chadley's combat simulator. Its Gigaflare "fire[s] devastating beams from his wings and mouth" at everyone on the field (the wiki page itself wouldn't load; this is from the search results quoting it and the guides below).

**The clip, measured** (10.7 s, 1280×720 at 60 fps; `dev/refs-analysis/video_sheet.py` at 2 and 5 frames a second, `video_stats.py`):
- 0.8-1.4 s: the charge: purple lightning crawls over the body and wings, red embers rise.
- 1.6-2.6 s: the jaws open; a crackling violet mass gathers at the mouth, then a white-pink sphere.
- 2.8-4.2 s (~1.4 s): a wide bundle of beams rakes low across the floor; a hexagon barrier grid shows on the ground.
- 4.2 s: a flare where it ends; 4.4 s a white-out (~0.2 s); 4.6-8.2 s (~3.6 s) a gold blast wave rolls across the arena, lightning over the hex grid, rocks thrown up; 8.5 s a second white-out; 8.8-9.7 s a fire bloom, violet embers, the party's damage numbers (7185, 7463, 7596); 10-10.6 s the party down.
- Colour: orange 32%, red-pink 18%, violet 16%, teal 13% of the saturated pixels; mean brightness 0.54, 55% of frames bright (far brighter than our OLED black; ours would keep the black and spend the light on the beam and the wave).

**Guns that are arms (precedent, verified):** Barret Wallace (Final Fantasy VII, and Remake's party member) has "a mechanical gun grafted in place of his right arm", and Remake swaps whole gun-arms as weapons (the Gatling Gun is his default). Samus's arm cannon and Mega Man's buster are the other famous ones (not looked up here).

**What it means for Clyde (agreed 2026-10-03):** the forms stop being props in his hand: **a rig he built** (the user's choice, which keeps LORE's "tech man" who "makes the salvaged kinetic-field rigs and firearms work again" with no new story) over his forearm becomes each form: a slim one-shot handgun arm, a wide multi-muzzle shotgun arm, a long focused-barrel sniper arm, the heavy Sun Gun arm at the top. Every pose reads as his own (a shot is a punch, gun-fu an elbow, his parry on the forearm is on the weapon), and the streak shows in his outline. **Gigaflare** becomes his biggest Counter: barrels assemble round both arms, light gathers into them, and a bundle of beams he aims and sweeps himself rakes the field (played, never watched: rule 6), with a white-out and a gold wave where it ends. Built next pass (the user: "Next pass").

**Sources:** [Bahamut Arisen (Final Fantasy Wiki)](https://finalfantasy.fandom.com/wiki/Bahamut_Arisen); [Bahamut Arisen (boss)](https://finalfantasy.fandom.com/wiki/Bahamut_Arisen_(boss)); [Gigaflare](https://finalfantasy.fandom.com/wiki/Gigaflare); [How to get the Bahamut Arisen summon (GameSpot)](https://www.gamespot.com/articles/final-fantasy-7-rebirth-bahamut-arisen-summon-guide/1100-6521353/); [Bahamut Arisen boss guide (TheGamer)](https://www.thegamer.com/final-fantasy-7-rebirth-bahamut-arisen-boss-fight-guide/); [Barret Wallace (Wikipedia)](https://en.wikipedia.org/wiki/Barret_Wallace); [Barret Wallace, VII Remake party member (Final Fantasy Wiki)](https://finalfantasy.fandom.com/wiki/Barret_Wallace_(VII_Remake_party_member))

## Overwatch for Clyde: Shion and Reaper (2026-10-03, CS-178)

**Asked (the user):** "I DO HAVE SOME INSPIRATION OF ONE OF CLYDE'S MOVES! Shion! The new overwatch character! I love her ultimate! It's so good! We need something like that! ANd reaper oh my god! We can draw SO MUCH inspiration for cool gun ideas from Overwatch!!!"

**What they do (verified, summaries):**
- **Shion** (Overwatch's 52nd hero, released 16 June 2026; a damage hero, a flanker). **Primary fire:** two Kira Pistols that alternate. **Execution:** a multi-shot attack at a target. **Evade:** a dodge. **Joyride:** she mounts a red motorbike to travel, and can dismount to launch it at enemies. **Ultimate, Satsuriku Spree:** "dash forward in a spinning motion up to three times, firing her guns as she does", charged slowly over time and faster by dealing damage. The team built her abilities to "combo into one another", from Devil May Cry. They tried a style gauge like Devil May Cry's and removed it because "the on-screen indicator was more stressful for players than fun".
- **Reaper:** Hellfire Shotguns, two short-range spread guns. **Shadow Step:** he teleports to a targeted place. **Wraith Form:** faster and invulnerable, but he can't shoot. **Death Blossom (ultimate):** "in a blur of motion, Reaper empties both Hellfire Shotguns at breakneck speed, dealing massive damage to all nearby enemies".

**What it means for Counterstance:** Clyde's Counters take two shapes from them, both played, never watched (rule 6): **the Spree** (Shion: three spinning dashes, each aimed with the crosshair, both guns firing through the spin) and **the Dome** (the user's dome plus Reaper's blossom: circling the fight at speed, emptying both guns in every direction). Reaper's twin shotguns are an option for the ladder's last rung (twin shotguns instead of twin SMGs), for the user to try. Shion's team on a style gauge is a useful warning for the Devil May Cry grade idea (FB-011): if Counterstance grades combos, the grade belongs in the world (the blade, the gun, the music), not in a meter to watch.

**The footage (the user's clip, 2026-10-03: "Here's shion's ultimate footage"; 11.7 s at 120 fps, read at 4 and 8 frames a second):**
- 0-4.2 s: first person, her two pistols up, plain shooting.
- **4.2 s, the ultimate:** a big blue lightning burst on her, and the camera pulls out to **third person** behind her for the whole ultimate. She becomes a glowing cyan-white electric figure (a voice line: "See what I've become").
- **Each of the three beats:**
  - **a dash:** about 0.25 s, a cyan streak along the floor, about 10 m forward, where she's looking;
  - **a spin:** she plants and spins with **both pistols held straight out to opposite sides**, firing the whole way round. Tracers fly in every direction, a ring of light runs round her, lightning cracks upward, and everyone near her takes repeated hits (bots took 90, then 180). The bots burst into black shards, very like our ink;
  - **a held gun-kata stance** (both guns out), then the next dash.
- The beats are about 2 s apart; the last ends in a pillar of light. **About 6.5 s in all**, then back to first person.
- **For Clyde (the Spree):** the same three beats, each dash aimed with the crosshair: dash, spin with the twin guns out to the sides firing all round, hold, again. The camera stays his (rule 5: it never turns by itself; in first person it steps out to third person for the Spree, the way hers does, and back). Our electric look is the Thunderclap's cyan; the shards are our ink.

**Sources:** [Shion (Overwatch), Wikipedia](https://en.wikipedia.org/wiki/Shion_(Overwatch)); [Overwatch new hero Shion abilities revealed (Insider Gaming)](https://insider-gaming.com/overwatch-new-hero-shion-abilities-revealed/); [Blizzard almost put Devil May Cry's style rank into Overwatch for Shion (PC Gamer)](https://www.pcgamer.com/games/fps/blizzard-almost-put-devil-may-crys-style-rank-into-overwatch-for-its-newest-combo-heavy-hero-shion/); [Reaper, Overwatch (Blizzard)](https://overwatch.blizzard.com/en-us/heroes/reaper/); [Reaper (Overwatch Wiki)](https://overwatch.fandom.com/wiki/Reaper)

## Clyde, gun-first: the GPT report checked, and what Clyde takes from it (2026-10-02, CS-178)

**Asked (the user):** "I don't have refrence clips for u this time, unfortunately, but I did have GPT research my favourite titles for gunfu (see attachted)." Also: aiming with "parry has to be a consistent key", the gun upgrading "as the parry count goes up", Counters "like the character goes around in a dome circle really fast and shoots from all directions", and "both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series". The report is `docs/refs/GPT_RANGED_ACTION_RESEARCH.md` (its titles: John Wick, Modern Warfare 2019, Doom Eternal, Max Payne, Resident Evil 4, Halo, Gears of War, Vanquish, Titanfall 2, Hotline Miami, Bayonetta, Star Wars).

**What the report gets right, and what holds up (checked where it matters for Clyde):**
- Its frame is useful: what makes ranged action satisfying is *credible causality* (intent → a visible shot → a readable hit → a changed fight), not realism. Its design advice is sound and mostly agrees with what's built: give every weapon its own time signature (rate, kick, reload, recovery); make reactions scale with the weapon; let the player author the spectacle; make enemies part of the weapon system (Doom Eternal's "guns are tools, demons are problems").
- **Gears of War's active reload** is the precedent for our reload in the gold: Bleszinski did call its multiplayer damage bonus a mistake (players emptied guns just to trigger it). Our gold gives a breaker round in a game without player-versus-player, so the problem doesn't arise. Verified.
- **Bayonetta's guns on hands and feet:** shooting flows through the melee instead of stopping it. It's the reason Clyde's gun-fu shares one button with his shots.

**What I couldn't use, and why:** its citation markers have no links (they're ChatGPT's internal ones), so every claim I lean on was checked again below. It says it couldn't find Counterstance, so its "blade + gun" section is generic (though its point stands: the two weapons should feed each other, which is what both heroes on the field and their combos are for). Modern Warfare's ballistics, Halo's loop, Titanfall's two scales and Hotline Miami's retry loop are true but don't shape Clyde.

**Checked for the design (verified, summaries):**
- **FF7 Remake's party:** you switch who you control at any moment (left and right on the d-pad). The allies you aren't controlling do basic attacks and blocks, and their ATB gauge fills more slowly than the one you're playing, deliberately, so switching pays. *(Community guides and forum threads, consistent with each other; the official manual wasn't reachable.)*
- **Bayonetta's Bullet Climax:** she fires in every direction while you rotate the stick and press; the more you press, the more bullets; in the air she twirls and fires all round. It's played, not watched, which is the model for the Dome (rule 6).
- **Dante's Rain Storm** (Devil May Cry, Ebony & Ivory): he flips upside down in the air and spins, firing at everything below, and pressing again keeps it going; in DMC5 you can move during it.
- **Equilibrium's gun kata** (2002, Kurt Wimmer and Jim Vickers): positions that cover every angle and stay off the likely lines of return fire, and a close-range form where both fighters keep knocking the other's aim aside. The second is the model for Clyde's forearm parry and his knock-aside.
- **Control's Service Weapon:** one weapon that reshapes into several forms (Grip, Shatter, Pierce and others), each its own way of firing. A second precedent for the modular gun, beside Jak 2's Morph Gun.
- **John Wick's close-range shooting** is a real technique, Center Axis Relock: the gun canted and held close to the chest for retention at close range, the arms extended for distance (Paul Castle's system; Reeves trained with Taran Butler). It's the model for Clyde's ready pose.

**What it means for Counterstance (GDD 3.7b):** the parry stays one key and Clyde is always aiming (no aim button to collide with it), with first person on a view key; the gun grows with the streak, and the Counters are big played moves on top (the Dome, the Sun Gun); his animation set starts from Center Axis Relock and gun kata; both heroes stay on the field, FF7 Remake's way, the one you're not playing fighting modestly so swapping pays.

**Sources:**
- [Bullet Climax (Bayonetta wiki)](https://bayonetta.fandom.com/wiki/Bullet_Climax)
- [Rain Storm (Devil May Cry wiki)](https://devilmaycry.fandom.com/wiki/Rain_Storm)
- [Gun Kata (TV Tropes)](https://tvtropes.org/pmwiki/pmwiki.php/Main/GunKata), [Equilibrium (film), Wikipedia](https://en.wikipedia.org/wiki/Equilibrium_(film))
- [Service Weapon (Control wiki)](https://control.fandom.com/wiki/Service_Weapon), [Control: the Service Weapon's forms (Screen Rant)](https://screenrant.com/control-game-directors-pistol-mods-variants-guide/)
- [Center Axis Relock: is John Wick right or wrong? (Pew Pew Tactical)](https://www.pewpewtactical.com/center-axis-relock/), [Keanu Reeves, serious shooter (Breach Bang Clear)](https://www.breachbangclear.com/john-wick-serious-shooter/)
- [Cliff Bleszinski on active reload (Destructoid)](https://www.destructoid.com/cliff-bleszinski-devs-should-feel-free-to-use-gears-of-wars-active-reload/)
- FF7 Remake's switching and the allies' slower ATB: [GameFAQs board, "Does ATB build way slower for AI characters?"](https://gamefaqs.gamespot.com/boards/168653-final-fantasy-vii-remake/78449372), [GameFAQs board, party AI](https://gamefaqs.gamespot.com/boards/168653-final-fantasy-vii-remake/79192196) (community sources)

## Clyde's modular gun: transforming weapons (2026-10-02)

**Asked (the user):** "I was also thinking having a modular weapon that can become anything. So a heavy pistol by default that becomes like a powerful shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4? Do u se the vision?"

**What exists (verified, summaries):**
- **Jak 2's Morph Gun:** one energy weapon that works as a shotgun-like concussion blaster, a long-range blaster rifle and a laser Gatling. It's almost exactly the user's ladder.
- **Bloodborne's trick weapons:** each has a normal form and a wildly different transformed one (an axe that extends into a halberd, a cane into a whip). The transformation is itself an attack, and switching is part of the combo.
- **Republic Commando's DC-17m:** one rifle that becomes a sniper or an anti-armour launcher by swapping attachments.

**What it means for Counterstance (analysis):**
- The Counter ladder is already a ladder of escalation (Release, Flame Dance, Thunderclap, Star), so mapping Clyde's Counters onto forms keeps one economy for both heroes.
- Taken from Bloodborne: **the transformation hits** (a ring of force round him as the gun unfolds).
- Kept from our rules: the forms are **played**, never watched (rule 6). Each is a different verb:
  - tap a blast (shotgun);
  - one patient piercing shot (sniper);
  - hold to hose (akimbo);
  - charge and release (the cannon, the Star's echo).
- The camera never turns (the body squares to the aim).
- **Lore, kept consistent:** the user chose "any range". Personal fields stop fast projectiles (LORE 5), so every round Clyde builds by hand is a field-breaker. That's why his gun works at range and nobody else's does (STORY: his hand-built rounds).

**Sources:**
- [MorphWeapon in video games (TV Tropes)](https://tvtropes.org/pmwiki/pmwiki.php/MorphWeapon/VideoGames)
- [Top 10 transforming weapons (Game Informer)](https://gameinformer.com/b/features/archive/2015/03/27/top-10-transforming-weapons.aspx)

## Body and weapon blur: FF7 Rebirth and Modern Warfare 2019 (2026-10-02)

**Asked (the user):** "Body can blur too, as long as the world around me doesn't blur. I love the blur in FF7 Rebirth and weapon blur in COD MW2019."

**What they do (verified, community reports and setting guides; no developer talk found):**
- **FF7 Rebirth:** no camera motion blur at all, only **per-object** blur (a sword being swung, a body moving fast). It's Square Enix's own post-processing, not Unreal's stock motion blur, which is why the usual engine variables don't control it on PC.
- **Modern Warfare 2019:** two separate settings, **World Motion Blur** and **Weapon Motion Blur**. The weapon one smears the gun as it moves, aims and fires; the world one blurs everything else.

**What it means for Counterstance (analysis):** our blur was already the FF7 kind (per object, never the camera). It was too faint on bodies, and its rim streaks washed the body grey. Now the body's copies are shaded like the body (ink black, a rim where the surface turns away) and pushed behind it, so the smear shows only outside its outline. There's a separate "Body blur" slider. MW's weapon blur is the model for Clyde's guns when they're built (CS-005).

**Sources:**
- [FF7 Rebirth: motion blur and depth of field (Steam discussions)](https://steamcommunity.com/app/2909400/discussions/0/597390757221907584/?l=english&ctp=5)
- [FF7 Rebirth: remove motion blur (Nexus Mods)](https://www.nexusmods.com/finalfantasy7rebirth/mods/431?tab=posts)
- [Motion blur in Modern Warfare (Windows Central)](https://www.windowscentral.com/motion-blur-call-duty-modern-warfare-dumb-heres-how-disable-it)
- [How to remove motion blur in Modern Warfare (Dot Esports)](https://dotesports.com/call-of-duty/news/how-to-remove-motion-blur-in-call-of-duty-modern-warfare-beta)

## Punchy sound, not cartoon sound (2026-10-01)

**Asked (the user):** "Could you do some research specifically into making better SFX? Your capabilities are too basic and retro, I want more punchy and power sfx. Dont misunderstand the current sfx is good, but it's still too old timey nintendo cartooney gamey." And: "am noticiing reused sfx and fx again, everything must be unique and impactful."

**What the craft says (verified, sources below):**
- **A hit is three parts:** a sharp transient that cuts through the mix, a body that carries the weight, and a tail that puts it in a place. Fight hits stack a movement cue, a contact transient, a low thud, a texture (cloth, skin, debris), sometimes a breath, sometimes the room.
- **Transients of about 10 ms or less** read as immediate. A known trick is to cut every non-impact layer exactly where the impact's transient begins, so it punches through.
- **Trailer hits** layer a low boom, a mid attack and a high crack; a **sub drop** is a falling sine *under* the hit. The strongest moments cut almost everything and leave only the transient and the low end. Contrast does more than loudness: "Lack of sound can be as gripping as an explosion"; over-compression flattens impact.
- **Variation:** randomise pitch and layers slightly, every time.
- **Real sword games record real material.** Ghost of Tsushima had custom katana and wakizashi made, recorded blades scraped, clanged, swung and hung from the ceiling, and cut fruit, vegetables and cloth for flesh. Sekiro's swords are real recordings; Metal Gear Rising's are designed fantasy sounds (an ACM paper compares the two for satisfaction).
- **Synthesis can be as real as recordings,** but only physically informed synthesis. Andy Farnell names "perceived realism" as procedural audio's main problem; modal synthesis (an exciter striking a bank of resonators at a material's own modes) has been rated indistinguishable from recorded impacts in perceptual tests.

**Why ours sounds "Nintendo" (measured with the Lab, `dev/lab/report.mjs`):**
- Every big hit has an **audible pitch slide.** `sub()` is a sine swept 120 → 36 Hz; `slashHit` adds a sawtooth swept 180 → 60 Hz; `finisherKill`'s `chirp` falls 2.6 kHz → 36 Hz, a bright diagonal line on its spectrogram. The ear follows a clean tone sliding and hears "bwow" or "pew": the sound of 8-bit hardware. Real impacts have no single followable pitch.
- **Clean waveforms** (sine, triangle, saw) and one filter per layer. Real material is **inharmonic**: steel and stone ring at modes that aren't multiples of each other.
- **Bass where the weight should be:** the finisher is 86% sub; a phone speaker loses ~17 dB of it.
- **One shared room** (an algorithmic noise tail), mostly centred: little sense of the rooftops around you.

**What we built (2026-10-01, the new kit in audio.js; the old sounds are untouched, Q44):**
- `snap`: three micro-transients stacked in 3 ms, broadband, no pitch.
- `modal`: a struck material, measured mode ratios with decays per material (katana, stone, slab, body). An impulse rings narrow resonators; each Q is set from the mode's decay time.
- `thump`: the body you feel. The pitch drops to its note in about 12 ms, too fast to hear as a slide, then holds and is saturated so a small speaker still plays its harmonics.
- `crunch`: the saturated mids a phone actually plays.
- `grit`: debris as many tiny grains whose gaps widen like things settling.
- `air`: a wide rush, a different noise in each ear, cut dead.
- `slap`: the buildings answering (two or three darkening echoes).
- `roar`: fire.
- `bus`: per-sound saturation and a compressor with a 6 ms attack, so the snap gets through before the squeeze.
- **Charge level 3's four sounds** are the first built from it (`elimBlink`, `elimCut`, `elimRaise`, `elimSlam`): no pitch slides anywhere. Phone loss is 4.5-7 dB, against the old finisher's 17.
- **Bug found while measuring:** a Web Audio wave shaper turns silence into a constant offset (an even-length curve has no zero point), about -60 dB that never ends. The new bus has a 22 Hz DC block. The old sounds don't keep a shaper alive, so they aren't affected.

**Two routes from here (analysis; the user's choice, QUESTIONS 119):**
1. **All code, upgraded:** rebuild the existing sounds on the new kit, one family at a time, measured before and after in the Lab. It keeps "no samples" and every sound unique by construction. Its limit: synthesis gets "physically convincing", rarely "recorded".
2. **Hybrid:** short real recordings for transients and textures (steel, stone, cloth, a cut through fruit), with synthesis for the bodies, tails and variation, so each action still gets its own combination. A free source is the Sonniss GDC bundles: royalty-free, commercial use, no attribution, though their licence forbids AI/ML training. That's not our use, but the full licence text must be read before shipping. It costs download size (short compressed one-shots, likely 1-3 MB) and loading, and it breaks the "everything synthesized" principle.

**Sources:**
- [The Ultimate Guide to the Impact Sound Effect (SFX Engine)](https://sfxengine.com/blog/impact-sound-effect)
- [Punching sound effects: fight hits, body blows and whooshes](https://add.app/sound-effects/punching-sound-effects/)
- [The Anatomy of Combat: modular AAA weapon sound design (Arcella Sound)](https://www.arcellasound.com/post/aaa-weapon-sound-design-architecting-modular-combat-audio-for-xdev-pipelines)
- [How I redesigned For Honor's sword duel sound effects (David Dumais)](https://www.daviddumaisaudio.com/how-i-redesigned-for-honors-sword-duel-combat-sound-effects/)
- [Sword impact sound design, Sekiro (David Dumais)](https://www.daviddumaisaudio.com/sword-impact-sound-design/)
- [Crafting Ghost of Tsushima's tremendous sound (A Sound Effect)](https://www.asoundeffect.com/ghost-of-tsushima-sound/)
- [The satisfaction of sword sound effects: Metal Gear Rising and Sekiro (ACM)](https://dl.acm.org/doi/10.1145/3395245.3396406)
- [Trailer sound design: tips and tricks (Krotos)](https://www.krotosaudio.com/trailer-sound-design-tips-tricks/)
- [Perceptual evaluation of modal synthesis for impact-based sounds](https://www.researchgate.net/publication/333661332_Perceptual_Evaluation_of_Modal_Synthesis_for_Impact-Based_Sounds)
- [An introduction to procedural audio and its application in computer games (Farnell)](https://www.researchgate.net/publication/253200017_An_introduction_to_procedural_audio_and_its_application_in_computer_games)
- [Sonniss GDC game audio bundle](https://gdc.sonniss.com/)

**Not verified:** the Sonniss licence's exact terms for redistributing files inside a shipped web game (the page links the full licence; read it before using any file). The For Honor and Sekiro tutorial videos themselves weren't watched; only their written pages were.

## Victor's clip, tracked (2026-10-01, CS-155)

The user put the clip back in Downloads ("just added the victor clip to downloads"); it's in `dev/refs/victor/` (git-ignored). Tracked with `ref_pose.py`: the tracker reads Victor in the clean overhead (2.25 s: right knee raised high, both hands over the head, elbows out; used for `A.ELIM_OVER`), but **loses him in the motion blur** of the low crouch (it followed Dragunov), the air cuts and the slam. Those beats are posed by eye from the frame sheet. What the frames show and we lacked: thick **crescent trails** (red, a white-hot edge, held a breath), **cyan holographic afterimages** with glitch lines, a **held low crouch** before the launching cut, and a **burning wall of sparks** standing on the slam's line for about half a second. All four are built (GDD 3.2a).

## Zenitsu's crouch, re-measured (2026-10-01, CS-158)

From the user's clips (`dev/refs/zenitsu/`, ep 12 compilation, 28.5 s side view and 60.5 s after the strike). **MediaPipe can't track the anime pose** (only fragments of the legs on the folded body), so the poses are matched by eye, side by side (`dev/scenarios/pose-side.js`). In the crouch, the torso is near flat (about 75°), the head is the lowest point, the hips ride higher than the head, the front shin is near vertical and the rear leg runs long behind. After the strike he is **still low**, folded over the knee, while the blade goes home. Our flash pose stood him up to 38°, so every cut lifted him about 40 cm and dropped him again: the user's "randomly up and then back down".

## The research, read again for tooling (2026-10-01)

**Asked (the user):** "go over all of them, compare our current harness, tooling and configuration and the way you have been working ... focus on other things that the research docs list and suggest". The comparison, item by item, is **[docs/archive/TOOLING.md](archive/TOOLING.md)**. In short:
- **The reports agree on one point above the rest:** give the work eyes before changing it. The motion manual: "Counterstance does not currently need more animation technology nearly as much as it needs animation observability"; the engine report calls debug tools, telemetry and pre-warming "the highest-return unknown unknowns". What we had was good but manual (a console harness); what was missing was one command that says pass or fail, repeatable runs, and numbers that guard what the user approved.
- **Taken now:** a headless check (the review's CS-052), seeded and repeatable runs, approval baselines, performance budgets, the audio latency on screen, the update order written down, "name the problem first" in AGENTS.
- **Verified against our code while doing it:** the first Counter compiles shaders mid-play (the engine report's "warmup" problem, real here); runs weren't repeatable for two reasons the motion manual predicts ("seed presentation RNG"): wall-clock timers and sound sharing the game's random stream.
- **Still not for us:** a camera director (rule 5), WebGPU now, GPU compute, a general ECS or render graph. Unchanged from "GPT's three reports, checked" below.
- **Then the creative side** (the user: "animation toooling, sfx creation, music creation, cloth sim, particle sfx"): each report's advice for making things, as tools: the hit stack and the spectrogram rule (Sound), directional and delayed effects (Particles), springs and Verlet for cloth with cheap collision proxies (Cloth), the motion manual's motion lab (Motion), and the bowstring's adaptive layers (Music). The Lab, `docs/TOOLING.md` §5.

## John Wick's gun-fu, for Clyde's guns (2026-10-01)

**Asked (the user):** "let's also start working on the gun's mechanics" (John Wick named earlier for "deeply satisfying gun combat"; Project_0's gameplay intent lists "John Wick gun-fu").

**What it is (verified):** Keanu Reeves trained with Taran Butler (Taran Tactical Innovations); the training mixed Japanese and Brazilian jiu-jitsu, judo, tactical 3-gun and Center Axis Relock, a close-quarters shooting system by Paul Castle (the gun held compact, close to the face). CAR's own expert says the films use a modified high-ready rather than true CAR. Directors Chad Stahelski and David Leitch built the fights as grappling and point-blank shooting in one flow, every shot accounted for.

**What it means for Counterstance (analysis):** in a world where kinetic fields stop bullets from outside, contact range isn't a style, it's physics: inside the field a shot lands. So Clyde's gun-fu is grappling, throws and point-blank shots, and his "range" comes from hand-built field-breaker rounds. The design is GDD 3.7a (PROPOSED).

**Sources:**
- [Gun fu, Wikipedia](https://en.wikipedia.org/wiki/Gun_fu)
- [The Mag Life: John Wick's guns and how he uses them](https://gunmagwarehouse.com/blog/center-axis-relock-john-wick/)
- [CCW Safe: the Center Axis Relock technique](https://ccwsafe.com/resources/the-center-axis-relock-shooting-technique/)
- [Looper: how John Wick changed action movies](https://www.looper.com/120821/john-wick-changed-action-movies-one-noticed/)

## Victor's Heat Smash (Tekken 8), for charge level 3 (2026-10-01)

**Asked (the user):** "Also remember how I talked about a revamp to the charged attack? For level 3 I want a teleporting combo like this (video attached of Victor from Tekken 8's heat smash). I actually really like Victor's moveset from Tekken 8, his basic attacks across the board are awesome, maybe we can also find something cool for charge level 3."

**What the move is (verified):** Victor Chevalier's Heat Smash, *Élimination Samouraï*: a low horizontal sword slash that launches the opponent, a teleport into the air, a slash that drives them into the ground, an upward slash that knocks them back up, a second teleport, and a final downward slash that knocks them away. If the first hit is blocked, he goes straight to the teleport downward slash. Victor fights with a sword, knife and gun, teleports (Amour Shaft teleports him forward after a gunshot), and has two stances (Iai, Perfumer).

**Measured from the user's clip** (4.0 s, 986×566, about 46 fps; read as 12 fps contact sheets, so times are ±0.08 s; the clip is the user's, not stored):

| Time | What happens |
|---|---|
| 0.0-0.3 s | Blur and ghosting: he blinks in |
| 0.3-1.0 s | A low dash with the blade glowing, then a **held low crouch** (about half a second of anticipation while the opponent is mid-swing) |
| ~1.1 s | The launching slash: a white-hot line across the whole frame, orange and magenta sparks; the opponent flies up |
| 1.3-1.9 s | A **cyan holographic afterimage** where he was; he reappears at the opponent; a red crescent cut in a vertical arc |
| 2.0-2.3 s | In the air against the wall: several blinks, each a cyan wireframe ghost, cutting the airborne opponent |
| 2.3-2.9 s | He lands and raises the sword overhead in both hands: a **long held pose** (about 0.6 s), low camera |
| 2.9-3.4 s | The overhead slam: a fire-red eruption from the ground with purple sparks, debris |
| 3.4-4.0 s | Settle: crouched follow-through, dust and embers |

**What it means for Counterstance (analysis):**
- The structure is **fast, fast, HOLD, fast, HOLD, slam**: speed reads because it's framed by stillness.
- **Each teleport leaves a ghost** where he was, so the eye can follow a body that's moving faster than it can see. We have this already (`FX.ghost`).
- Colours: teleport cold, cuts hot. In our palette: the ghosts cold steel-white, the cuts amber and flame on black.
- **What we can't copy:** the Heat Smash is a cutscene with camera cuts, which breaks our rules (no cutscene attacks, the camera never turns by itself). Ours stays in the gameplay camera, with composed shots that glide back at most, no slow motion, and the world keeps running in co-op.
- The design is in GDD 3.2 ("Level 3, the Victor rework", PROPOSED).

**Sources:**
- [Heat Smash, Tekken Wiki](https://tekken.fandom.com/wiki/Heat_Smash)
- [Victor Chevalier, Tekken 8 movelist (Tekken Wiki)](https://tekken.fandom.com/wiki/Victor_Chevalier/Tekken_8_Movelist)
- [TheGamer: how to play Victor](https://www.thegamer.com/tekken-8-victor-chevalier-special-moves-launchers-heat-rage-complete-guide/)
- [Victor movelist, Wavu Wiki](https://wavu.wiki/t/Victor_movelist)

## GPT's three reports, checked (2026-10-01)

**Asked (the user):** "we need to eventually do a performance and visual fidelity pass, I had GPT prepare some research for u, not sure how much of it is worth while". Filed in `docs/refs/`: `GPT_THREEJS_WEBGPU_ENGINE_RESEARCH.md` (engine conventions, Bruno Simon, WebGPU, performance), `GPT_MOTION_FIELD_MANUAL.md` (animation), `GPT_NOLAN_DIALOGUE_RESEARCH.md` (dialogue).

**Checked against our code:**
- **True:** the arm IK clamps an unreachable target silently (`ik3`, rig.js); a clip's contact moment is inferred from its first `'snap'` easing key (`strikeT`); the loop simulates at a fixed 120 Hz (`STEP`, up to 8 catch-up steps) but draws the latest state with no interpolation between steps; nothing pre-warms shaders, and there's no renderer telemetry (`renderer.info`).
- **Already done:** the screen-resolution cap GPT recommends (1.5× on desktop, 2× on phones, scaled down by the dynamic resolution); pooling and instancing for effects; a live tuning panel (CS-116); the MSAA it recommends as the crisp default.
- **Already on the board:** the Action Director (CS-043), the sim/render split (CS-044), the frame-step debugger (CS-045), A/B layers (CS-046), graphics settings (CS-021), the safety net (CS-022), FSR upscaling (CS-023), the phone tier (CS-024).

**Worth taking (the plan is CS-139):**
1. **Measure first:** an on-screen performance HUD (frame time, CPU vs GPU, draw calls, `renderer.info`), so every later change is judged by numbers.
2. **Pre-warm** shaders and effects at load, so the first Counter or first explosion doesn't hitch.
3. **Give motion "eyes" before changing motion** (the motion manual's core point): explicit contact markers instead of the snap key, a warning when IK clamps, blade-path and screen-speed traces, repeatable replays for before/after.
4. **Selective interpolation** between simulation steps for ordinary motion, never for parries, hit-stops or teleports.
5. **Bruno Simon's lessons:** an explicit update order; fake what the player can't touch, simulate what they can (this suits the breakable-world card, CS-121).
6. **WebGPU later, as its own project:** a move to three's current WebGPU renderer means porting our custom shaders and post chain; worth it for big particle counts or compute, not as a starting point.

**Dropped or doubted:** a general "camera director" with look-ahead and group framing, as written, would turn the camera by itself (AGENTS rule 5); only offsets, zoom and lag are allowed. Motion matching (the report itself advises against it). Temporal anti-aliasing (it blurs, and our look is crisp).

## Writing dialogue: GPT's Nolan study (2026-10-01)

**Asked (the user):** "For dialogue, I'll provide you with Nolan's research, hopefully that'll let you write better dialogue." Filed as `docs/refs/GPT_NOLAN_DIALOGUE_RESEARCH.md`. Its sources (the *Oppenheimer* shooting script, Nolan's *Scriptnotes* interview) are cited inside it; not re-verified line by line here.

**The techniques taken for Counterstance's script:**
- **Complicated nouns, simple turns.** Keep the real terms (regional certificate, revocation, light-hours, cron) and keep the sentences around them short.
- **Correct the smallest consequential detail.** ("Thirty-one." / "Thirty-four. The feed's eleven minutes behind.")
- **Question ladders:** the listener asks the next short question, and each answer narrows the problem (the module scene: signed → by who → forged? → valid → how → why ours).
- **A pause right before the turn,** then the line that changes everything ("Every implant we ever sold.").
- **Callbacks that change meaning:** a phrase first used lightly returns later with weight ("Never through." in the tunnels as a childhood rule, then at the end).
- **Each joke changes something:** status, intimacy or information ("Rude." / "Works both ways.").
- **Give characters different ways of thinking,** not different slang: Clyde narrows things with numbers; Vee cuts to what it means; the priest answers everything with scripture and never with facts.

## Brutal realism: how Yoko Taro and Hajime Isayama write (2026-10-01)

**Asked (the user, 2026-10-01):** "The whole love outweighs a planet is not me, don't like it. The reason I like Yoko Taro and Hajime Isayama's writing so much is because it's brutally real, no fantasy or arbitrary concept can just override the cruelty of reality." "Isayama especially does it perfectly, still using love to resolve things, but in the most believable way possible within Ymir's heart."

**What they do (verified):**
- **Yoko Taro writes backwards.** In his GDC 2014 talk ("Making Weird Games for Weird People") he described starting from the emotion he wants the player to feel at the end, then working back: the reasons to feel it, then the characters, then the setting and lore last. He finds the emotional peaks and scatters material before each one (backstory before a death) so it hits harder. He also described "photo thinking", building scenes around single strong images.
- **Isayama's ending resolves through love that lets go.** In Attack on Titan, Ymir Fritz stayed bound to King Fritz out of love for two thousand years. She is freed by watching Mikasa kill Eren, the person she loves, because it is the right thing to do. Love doesn't overpower anything; it chooses, and pays. (No direct Isayama interview quote was verified here.)
- **Isayama's "love outweighs the world" is the horror, not the answer:** Eren's Rumbling, done out of love for his friends, kills most of humanity and is framed as monstrous.

**What it means for Counterstance (analysis):**
- Write from the ending's feeling backwards (the method fits how the user already works: they love the ending and the start).
- Vee's duel is already Mikasa's choice: she kills the one she loves, in an embrace. That's the Isayama resolution, and it's in the draft.
- If Vee's last act destroys something huge, by Isayama's logic it's the Rumbling (a crime born of grief), not a triumph of love.
- Realism test for every beat: could this happen with the world's rules and the people's reasons, with nothing special stepping in?

**Sources:**
- [GDC 2014: Taro Yoko, "Making Weird Games for Weird People" (Internet Archive)](https://archive.org/details/GDC2014Yoko2)
- [Game Informer: the talk's write-up](https://gameinformer.com/b/news/archive/2014/03/20/making-weird-games-for-weird-people.aspx)
- [Adam Jones: Yoko Taro's reverse storytelling](https://adamjones46.wordpress.com/2017/05/02/yoko-taro-reverse-story-telling/)
- [CBR: the ending as a love story](https://www.cbr.com/attack-on-titan-ending-ymir-mikasa-romance/)
- [Fiction Horizon: how Mikasa freed Ymir](https://fictionhorizon.com/attack-on-titan-heres-how-mikasa-freed-ymir/)

## Truth that doesn't care: Chernobyl and Orb, for the priest (2026-10-01)

**Asked (the user, 2026-10-01),** on the idea that Project_0's aliens can't lie but can wound with the truth: "I definetely wanna take a page from Chernobyl and Orb on this, the whole, truth is always there, it never cares for anyone's faith, feelings or emotions, it's there and there's no way to deny it."

**What the references do (verified):**
- **Chernobyl** (HBO, 2019, written by Craig Mazin). In the last episode, "Vichnaya Pamyat", Valery Legasov testifies: "Every lie we tell incurs a debt to the truth. Sooner or later, that debt is paid." And: "To be a scientist is to be naive. We are so focused on our search for truth, we fail to consider how few actually want us to find it. But it is always there, whether we see it or not, whether we choose to or not. The truth doesn't care about our needs or wants." The reactor explodes because of lies told for years by people protecting a system.
- **Orb: On the Movements of the Earth** (*Chi. Chikyū no Undō ni Tsuite*, manga by Uoto; anime by Madhouse, 2024-25, 25 episodes, Netflix). In 15th-century Europe, scholars risk death to pursue heliocentrism, which the Church calls heresy. The thread that connects its arcs is the search itself, handed from person to person; reviewers describe the theme as truth against fear, and an idea mattering more than any one person who carries it.

**What it means for Counterstance (analysis, not decided):**
- **The priest as the truth that doesn't care.** He can't lie (Project_0), so everything he says is true. He doesn't need to deceive anyone; people deceive themselves (they don't ask, or they explain it away). When he finally speaks to Vee, he only states facts, and the facts are the wound.
- **Lies as debt.** Love Town runs on lies kept for comfort: the AIs filtering the news (LORE 13), the VR overlay painting a dead resort town, Clyde's "I'm fine". In Chernobyl's terms, each is a debt, and the story is the night it's paid. (A side note: the code still calls Weight `Combat.debt`.)
- **Orb, inverted.** In Orb the church hides the truth and the heretics die for it. Here the church's man *is* the truth, and the humans' own systems hide it. The club's motor-off dancing is called heretical; the heretics are the ones who still feel things.
- **Kept out:** the tone of either work wholesale; Counterstance borrows the idea of an indifferent truth, not courtroom speeches.

**Sources:**
- [Chernobyl (miniseries), Wikiquote](https://en.wikiquote.org/wiki/Chernobyl_(miniseries))
- [American Rhetoric: Legasov, "Every lie we tell incurs a debt to the truth"](https://www.americanrhetoric.com/MovieSpeeches/moviespeechchernobyvalerylegasovlies.htm)
- [IMDb, "Vichnaya Pamyat" quotes](https://www.imdb.com/title/tt9166696/quotes/?item=qt5291071)
- [Orb: On the Movements of the Earth, Wikipedia](https://en.wikipedia.org/wiki/Orb:_On_the_Movements_of_the_Earth)
- [Anime Herald: Orb and present-day censorship](https://animeherald.com/2026/01/31/orb-on-the-movements-of-the-earth-and-its-parallels-with-present-day-censorship/)
- [Isabel, iroiro: Orb](https://isabelnocedo.substack.com/p/orb-on-the-movements-of-the-earth)

## A second look at the user's references, measured from the files (2026-09-28)

**Asked (the user, 2026-09-28):**
- "I'll provide you first with all the material I already fed you in another session, maybe you can understand it better this time. The true MP3s are inspirations I want for the finale, and I requested Claude to create soundtracks similar to them... but the generated tracks sounded nothing like it. The video clips are moments from Fate and inspiration for one of the counters. To learn the look, feel, timing, animation, camera, sfx and lighting of what I like."
- Then: "the whole point is that you do a whole new analysis of your own and not look at the existing interpretation." This section was written without reading the earlier notes on these references. Where the two disagree, this one is measured from the files.
- After the first findings on the Flame Dance: "I agree with all the inconsistencies you described in the counter, I also have the exact same complaints."

**The material** (the user's uploads; not stored in the repo, no rights):

| File | Length | What it is |
|---|---|---|
| Fate.mp4 | 2:34, 30 fps | Heaven's Feel II: Saber Alter against Rider in the cave, up to Excalibur Morgan against Bellerophon |
| Saber - Excalibur Total Sound Re-DESIGN.mp4 | 0:52, 60 fps | Saber's Excalibur. The sound is a fan's redesign, not the original track. |
| Hinokami Kagura - SFX Only (Demon Slayer S3).mp4 | 0:28, 24 fps | Tanjiro's Hinokami Kagura, with sound effects only (no music) |
| Absolute Rage.mp3 | 2:58 | The model for the finale song "The End". Its source isn't identified: two web searches found nothing, and the file carries no tags. |
| Best Fire Force Sound Effects Compilation Part 1.mp3 | 2:56 | Fire Force's sound effects, back to back |

**How it was measured.** The tools are in `dev/refs-analysis/` (with a README), and the charts in `docs/figures/`.
- **Pictures:** every frame, measured for:
  - brightness;
  - the near-black and near-white shares;
  - the share of the frame that is one saturated colour, and its hue;
  - the change from the previous frame (for cuts and flashes).

  Contact sheets at 1 frame a second, and 6 a second around the peaks.
- **Sound:**
  - loudness (ITU BS.1770, EBU loudness range);
  - the long-term spectrum in third-octave bands;
  - stereo width per band;
  - the harmonic/percussive split and beat tracking;
  - which notes are used, and the chords per bar;
  - rhythm maps (every bar by 16th step, per band);
  - spectrograms at several zooms.
- **The game's own audio:**
  - "The End" was rendered offline exactly as `Music.render` plays it: 12 s chunks, each with a 5 s pre-roll.
  - 17 of the game's sounds were rendered through a test hook on a copy of `audio.js`; the repo's code wasn't changed.
- **Nothing was listened to.** Audio is measured, never heard.

### Hinokami Kagura (Demon Slayer): what the clip does
- **The structure** (times in the clip):

  | Time | What happens |
  |---|---|
  | 0-0.5 s | A grey fog world; only the blade has colour. |
  | 1-3 s | The blade ignites in close-up. The flame is flat graphic shapes: magenta-pink with a white core and a dark outline, not particles. |
  | 4-6 s | The blade raised against a wall of yellow-orange flame pillars, held about 2 s. |
  | 6.5-7.7 s | **"The breath":** an extreme wide, near-black shot, a tiny figure with a glowing blade, held 1.2 s. |
  | 8-24 s | The dance. |
  | 24.5-28 s | **The final tableau,** held 3.5 s. |

  About 9 of the 28 s are held shots.
- **The strike is a string of 1-2 frame cards:**
  - 7.57 s: black
  - 7.65 s: flat crimson with the hero's silhouette
  - 7.73 s: a huge sun-disc flash
  - 7.82-8.32 s: the flame comet
  - 8.40 s: a white flare
  - 8.65-8.82 s: the demon, then the whole frame flooded red
  - 8.9 s: slashes
  - 9.07 s: an ink frame (white, the demon in black, one magenta line)
  - 9.15-9.99 s: **glowing red wound marks held 0.9 s**
  - 10.07 s: black with one red horizontal line
  - 10.15-10.9 s: **a wide shot with a line of light across the whole frame**
  - 10.99 s: black
  - 11.07 s on: the debris explodes
- **Reaction inserts:** extreme close-ups of the demon's eye at 15.0 s and 20.5 s.
- **The dragon is not a creature.** A golden flame head (18.8-19.3 s) leads a thick ribbon. The last shot is the head at the left and the ribbon coiled into three loops:
  - a crimson outer band;
  - a white-pink core in segments;
  - ragged flame edges;
  - black smoke inside;
  - held completely still.

  There are no legs, teeth, horns, whiskers or scales.
- **Numbers:**
  - The frame is one saturated colour 47% of the time: orange-gold 9.2 s, crimson 3.9 s. The median run is 125 ms, the longest 4.1 s.
  - Median brightness is 0.32: it's bright, not dark.
  - 18 cuts, median shot 1.46 s.
  - 16 flashes, at most 4 in any one second.
  - 4 pure-black frames (84, 42, 42, 42 ms).
- **Sound (effects only):**
  - A sub-bass bed (30-100 Hz) runs under everything.
  - The ignition is falling pitched sweeps (about 4 kHz down to 200 Hz).
  - A full-spectrum hit lands on the 7.7 s cut, and the pitch dives at 15.6-16 s.
  - **There is one true silence, 0.1-0.15 s at 19.4 s** (−70 dB), just after the golden head. Every other "silence" is a dip of about 25 dB.

### Excalibur: what the clip does
- **A 25 s calm build of slow shots** (1.5-5 s each):
  - the command;
  - a tiny figure in a wide night;
  - Saber on a hill against a pink-purple sky;
  - the grip bursting gold;
  - a face lit gold from below;
  - a gold pillar, held 2.3 s;
  - the colossal blade of light with gold specks rising, calm, about 5 s;
  - the target, a dark giant with red points on hot magenta;
  - the name shouted.
- **The release** (25.2-31 s):
  - a push into the eye;
  - a whiteout (25.8-26.2 s);
  - the tiny silhouette inside the light, with a ring (26.3-26.5 s);
  - the landscape lit gold (26.7 s);
  - white-gold with black debris and orange fire (26.8-28.0 s);
  - **an inverted, overexposed pink-magenta picture of the target breaking apart** (28.2-30.2 s);
  - white again (30.3-31 s).
- **The aftermath** (31-51 s):
  - pink-red dust;
  - flat magenta with a gold dot that becomes a gold orb in a pink ring (34-34.5 s);
  - **a deep blue night with red ribbons spiralling** (36-37.5 s);
  - an explosion (38-39 s);
  - red streaks and a red gun-sight circle in a dark sky (39.5-41 s);
  - a gold column spreading sideways (42-42.5 s);
  - **one pure-black frame** (43.0 s);
  - **a four-pointed gold star on the horizon over the dark city, its flare a line across the whole frame** (43.5-46 s);
  - the star becomes gun-sight rings (46.5-48.5 s) and fades to a dark landscape (49-51 s).

  The calmest, longest shot is the aftermath: about 5.5 s.
- **Numbers:**
  - The frame is one saturated colour 33% of the time: crimson-magenta 10.8 s (the longest run 4.7 s), gold 5.2 s.
  - White frames last longer than in the other clips: median 325 ms, the longest 2.55 s. The sword's light is held, not flashed.
  - Median brightness 0.33; 55 cuts.
- **Sound (the fan's redesign):**
  - a sustained chord over a continuous sub;
  - a rising sweep into the name;
  - a flanged, comb-like texture at 33-40 s;
  - almost constant loudness;
  - a 3 s fade.

### Fate HF II (Saber Alter against Rider): what the clip does
- **The world is dark teal, not black.**
  - Median brightness is 0.17 and 59% of frames sit under 0.2, but only 5% are mostly black.
  - The figures read as darker shapes against the lighter teal fog, with rim light and a few small bright accents: pale hair, red lines, violet eyes.
- **Colour comes as full-frame washes, 36% of the clip:**

  | Colour | Time on screen | Whose colour |
  |---|---|---|
  | Teal | 18.4 s | the world |
  | Red | 14.7 s, in 57 runs | Saber Alter's power |
  | Blue | 8.2 s | Rider |
  | Violet | 8.1 s | Rider |
  | Orange | 5.3 s | steel and fire |

  The median run is 133 ms (4 frames); the longest are 2-3 s.
- **Black frames as punctuation:** 22 pure-black frames of 1-2 frames each in 154 s, one every 7 s or so. In 13 of them, a much brighter frame (brightness 0.55-0.99) follows within 0.2 s.
- **White frames:** 73 runs, median 67 ms (2 frames), the longest 1.6 s.
- **Eye close-ups** at 6, 8, 36, 37, 50, 116 and 117 s, like Kagura's eye inserts.
- **About 1-2 cuts a second:** 185 by the detector, median shot 0.53 s. The count depends on the threshold.
- **The clash (124-151 s):**
  - red eyes, red and blue lightning, fire;
  - near-white frames;
  - a white-green Pegasus in yellow rings;
  - then the dark cave again with one silhouette, and black.
- **Sound:**
  - loudness almost constant around −15 dB, with a few deep dips (−40 to −45 dB at about 24 s and 29-34 s);
  - a heavy sub with falling "J" sweeps on the big hits.

### What the three clips share (analysis)
1. **A calm, held build before the strike:** Excalibur's 25 s, Kagura's 1.2 s breath, Fate's shouting close-ups.
2. **The release is a sequence of cards of 1-4 frames, not one flash:**
   - black;
   - a flat colour with a silhouette;
   - a sun or a whiteout;
   - an inverted or overexposed picture;
   - a flooded colour.

   The median card is 109-133 ms in all three clips.
3. **Black frames are punctuation:** 1-2 frames, often right before the brightest moment (13 of Fate's 22, 2 of Kagura's 4).
4. **The aftermath is the longest, calmest shot:**
   - Kagura's coiled dragon, 3.5 s;
   - Excalibur's star on the horizon, 5.5 s;
   - wound marks glowing 0.9 s;
   - **a line of light across the whole frame** in both Kagura (10.2-10.9 s) and Excalibur (43.5-48 s).
5. **Colour says who is acting:** crimson and orange for fire and Saber Alter, violet and blue for Rider, gold for Excalibur. Fire is flat graphic shapes (a white core, a coloured band, a dark outline).
6. **The sound never stops:**
   - a sub bed runs under everything;
   - the "silences" are dips of about 25 dB;
   - the one true silence is about 0.1 s, at the most important moment;
   - big moments open with a pitched sweep.

### What the game does differently (read from the code, 2026-09-28)
- **The Flame Dance (counters.js), after the dance:**
  1. The ribbon kindles (0.22 s).
  2. The dragon flies the path (0.7-1.6 s).
  3. It rears (0.4 s) and hangs (0.26 s).
  4. It dives (0.14 s) and crashes.
  5. The Counter ends 0.95 s later.
  - The dragon is drawn as a creature: clawed legs, jaws with teeth, horns, whiskers, a mane, scales. It's gone when the Counter ends.
  - Two hushes (0.2 s and 0.26 s) cut every sound.
- **The Star, "about a second, start to finish":**
  - apex 0.14 s, swing 0.16 s, strike 0.75 s;
  - the far-end star lives 1.5 s, the scar line 2 s;
  - the release is white and gold only.
- **Colour frames are capped at one per 0.34 s** (`FX.impactFrame`, fx.js), for players sensitive to flashing light (the three-flashes rule). Kagura's card sequence (three cards in 160 ms at 7.57-7.73 s) can't happen under that cap. The cap is deliberate, so this is a real tension (QUESTIONS 74).
- **No pure-black frame is used as punctuation.** `FX.blackout` darkens the world, but not the whole frame.

### The finale song: "Absolute Rage" against the game's "The End" (measured)
Chart: `docs/figures/music-rage-vs-the-end.png`. Overviews, the build and the big moment, and close-ups of sustained notes are beside it.

| | Absolute Rage | The End (game) |
|---|---|---|
| Key | D minor, coloured with E-flat and C-sharp (chroma, D = 1: E-flat 0.66, C-sharp 0.58), a darker, more exotic minor | D minor, plain (E-flat 0.38, C-sharp 0.44) |
| Tempo | about 139 BPM for two minutes, **then about 152 after the drop** (beat tracker; confirm by ear) | 136 throughout |
| Harmony | long stretches on D (7 bars at the start; the last 10 bars all on D), with E-flat chords and a turn through E-flat minor after the drop | a new chord nearly every bar (D minor, B-flat, C, G minor, A) |
| Drums | accents on the first beat and moving syncopation; no steady backbeat; big drum hits whose pitch falls | the same rock beat in every bar for three minutes (snare on 2 and 4, kicks in the same places) |
| Stereo | wide in every band: the side signal 2-7 dB under the middle; left/right correlation 0.61 | **nearly mono:** side 22-33 dB under the middle; correlation 0.99 |
| Where the energy sits | smooth from 60 Hz to 4 kHz: bass 39%, low mids 18%, mids 29%, upper mids 6.9% | peaky: mids 55%, with humps near 630 Hz and 1.25 kHz (nasal); low mids 9% (hollow); upper mids 2.4% (no bite); a flat white-noise shelf above 4 kHz (fizz) |
| Sustained notes | thick, wavering, noisy (many players in a room, real or sampled) | razor-thin, perfectly steady lines; every repeat identical |
| Loudness shape | −12.5 LUFS. It holds back for two minutes, moves ±3 LU bar to bar, then steps up (+1 at about 1:55, +3.5 at 2:01) to −5 at the peak. Loudness range 7.3 LU. | −11.2 LUFS. Flat at −8.5 from the first second (4 LU louder than the reference's opening). Range 4.4 LU. |
| 1:26 | a dip of about 1 LU | a dip of about 4 LU, with the brightness halved |
| The build (1:55-2:00) | stuttering full-band bursts; the percussion doubles | a white-noise riser and a regular snare roll |
| The big moment | **2:00.6: a 0.6 s dip of about 15 dB, with a sub dive and a noise sweep back up. No silence.** | 1:59.2: 0.79 s of digital silence |
| The last 50 s | +3.5 LU, wider, brighter, faster; long chords, settling on D | +2.5 LU; the same width, the same beat |

**What it means:**
- **Some of the gap is writing and mixing, fixable in code:**
  - the stereo image;
  - the balance across the spectrum;
  - the shape of the loudness;
  - drums without a rock backbeat;
  - harmony on a held D with E-flat colour;
  - the jump in tempo at the drop;
  - a sweep instead of silence.
- **Some of it is timbre, which raw oscillators can't reach.** The reference's sustained sound is sections of real (or sampled) instruments in a room.
- The earlier diagnosis (QUESTIONS 72: "the synth can copy structure (key, tempo, sections) but not the sound") was half right. The structure wasn't copied faithfully either: the tempo, the drums, the harmony, the silence and the 1:26 dip all differ.
- The routes are in QUESTIONS 75.

### Fire Force's sound effects against the game's (measured)
Chart: `docs/figures/sfx-fire-force-vs-game.jpg`.
- **The compilation is a continuous wall:** −6.4 LUFS (very loud), clipped (peaks of +3.2 dBFS in the MP3), and almost no silence (one 3.5 s gap at 2:28).
- **Its fire is pitched and moving:**
  - harmonic stacks, like engine whines (100 Hz-2 kHz), that glide: charge-ups rise over 1-4 s (for example 780 up to 1050 Hz), dives fall;
  - crackle on top, and a strong 30-120 Hz roar under everything;
  - long tails in which the highs die first. The big hit at 0:11 is a falling "J" boom, then a 7 s rumble in 60-500 Hz whose top edge sinks.
- **The game's fire is noise and sine waves:**
  - a noise burst, a pure sine sub, static sine partials (`kaguraSun`, `parryHeavy`) and crackle ticks;
  - the tails either stop dead (the sub in `dragonCrash` stops at 2 s) or end brighter than they began (`dragon`, `dragonCrash`, `starPillar`: the noise reverb).
- **Small speakers.**
  - Our six biggest sounds keep 83-85% of their energy under 60 Hz: `dragon`, `dragonCrash`, `starPillar`, `starBeam`, `starBlast`, `groundSlam`.
  - Through a crude speaker model (a steep high-pass at 90 Hz for a laptop, 200 Hz for a phone), they lose:

    | | Laptop | Phone |
    |---|---|---|
    | The game's six biggest sounds | 7-10 dB | 9-14 dB |
    | Fire Force's excerpts | 0.3-2.5 dB | 0.6-8.7 dB |

  - The user plays on an iPhone and on MacBooks. On those speakers our biggest moments play at roughly a third to a half of their loudness.
  - This is a model, not a measurement of the user's devices.
- Existing sounds stay as they are (QUESTIONS 44) until the sound pass (CS-050); these are notes for it.

### The sound takeaways (for the sound pass, CS-050)
The user asked, 2026-09-28: "Also no takeaway on sfx?" Here they are, from the Fire Force measurements above:
1. **Give fire a pitch that moves.**
   - Their fire is engines and voices: harmonic whines that rise while something charges and dive when it's released.
   - Ours is mostly hiss and a pure low tone.
   - Build fire from pitched, gliding layers, with the hiss on top.
2. **Put the weight where speakers can play it.**
   - Our six biggest sounds are 83-85% below 60 Hz. A phone plays almost none of that.
   - Fire Force's weight sits in 60-500 Hz.
   - Move the body up to 80-500 Hz, and drive the deep tones into overtones (soft distortion) so the ear still hears the bass on small speakers (the "missing fundamental").
3. **Let tails rumble and darken.**
   - Their big hits ring for 5-7 s, with the highs dying first.
   - Ours stop dead (the sub in `dragonCrash` at 2 s) or end in brighter hiss (the noise reverb).
   - Use a long low-mid rumble under a closing filter.
4. **Dip, don't go silent.** Keep a bed under big moments; at most one true silence of about 0.1 s.
5. **Layer continuously.** Their big moments are several overlapping events; ours are mostly one event each.
- **The first sound built this way:** `dragonCoil` (the Flame Dance's coil, 2026-09-28), measured against `dragonCrash`:

  | | Level | Energy under 60 Hz | Energy at 80-500 Hz | Loss on the phone-speaker model |
  |---|---|---|---|---|
  | `dragonCoil` (new) | −18.1 LUFS | 1% | 66% | 3.3 dB |
  | `dragonCrash` (existing) | −9.5 LUFS | 84% | 8% | 11.4 dB |

- **The Flame Dance's new sounds, built this way (2026-09-28)**, against the originals. Measured offline; "laptop" and "phone" are the speaker models, and every figure is loudness in LUFS:

  | | Full range | Laptop | Phone |
  |---|---|---|---|
  | `kaguraSun` (original) | −23.7 | −23.7 | −23.7 |
  | `kaguraSun2` (new) | −19.1 | −19.1 | −19.2 |
  | `dragon` (original) | −9.7 | −17.2 | −20.4 |
  | `dragon2` (new) | −8.6 | −8.7 | −11.2 |
  | `dragonCrash` (original) | −9.4 | −18.2 | −20.9 |
  | `dragonCrash2` (new) | −10.5 | −11.2 | −13.4 |

  On full-range speakers the flight and crash are within about 1 LU of the originals; on a phone the new ones are 7-9 LU louder. The trade: the originals have more of the deepest sub on headphones.
- **What the pass would touch** (only with the user's OK, QUESTIONS 44 and 76): `dragon`, `dragonCrash`, `starPillar`, `starBeam`, `starBlast`, `groundSlam` and `waveBoom` for points 2-3; `kaguraSun` and `starIgnite` for point 1.

### What it means for Counterstance (proposals; nothing built)
- **The Flame Dance and the Star:** a menu, in QUESTIONS 73 (BOARD CS-109):
  - a ribbon dragon that ends coiled and held in the world;
  - wound marks;
  - the line of light;
  - black and colour cards;
  - the Star's aftermath held on the horizon;
  - colour inversions in the release.

  Everything stays player driven: the holds are the world's aftermath while you keep control, never a cutscene.
- **Flashes:** QUESTIONS 74 (CS-110).
- **The finale music:** QUESTIONS 75 (CS-111).
- **Small speakers:** QUESTIONS 76 (CS-112).
- **The OLED direction (QUESTIONS 59, CS-029):** Fate isn't black, and a black figure on a black world disappears unless its rim carries it. If the grade goes pitch black, keep something lighter behind the figures: a faint fog, lit ground near them, a backlight (CHARACTERS 7).

### Not verified
- "Absolute Rage": the source wasn't identified.
  - The instruments are guessed from spectrograms.
  - The tempo comes from a beat tracker; the jump to about 152 should be confirmed by ear (TO_TEST).
  - The chords per bar come from template matching and are approximate.
- The cut counts depend on the detector's threshold.
- The speaker figures come from a filter, not the user's devices.
- The WCAG page couldn't be fetched (the network blocked it). The three-flashes rule is stated from knowledge.
- Nothing was heard.

### Sources
- The user's five files (uploaded 2026-09-28; not stored).
- The game's code at `e44ce47`: `js/music.js`, `js/audio.js`, `js/counters.js`, `js/fx.js`.
- [ITU-R BS.1770, loudness measurement](https://www.itu.int/rec/R-REC-BS.1770); [EBU Tech 3342, loudness range](https://tech.ebu.ch/publications/tech3342).
- [WCAG 2.1, 2.3.1 Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html) (not fetched this session).
- Tools: [librosa](https://librosa.org/doc/latest/index.html), [pyloudnorm](https://github.com/csteinmetz1/pyloudnorm), ffmpeg 7.0.2.

## The GPT "Action Direction" bible (the user's, 2026-09-28)

A second ChatGPT study the user shared: "Counterstance — Action Direction, Animation, VFX, Sound and Combat-Feel Research Bible". It was written against commit 4224fcb. Kept in full at `docs/refs/GPT_ACTION_DIRECTION_RESEARCH.md`; the first paper is at `docs/refs/GPT_RESEARCH_ANIMATION_SFX.md`.

**Its thesis:** "Preserve causality and agency. Break realism whenever doing so makes speed, force, emotion or intention more legible." The gap it names is **orchestration, not effects**. Every move calls freeze, trauma, flash, particles and sound on its own, so the effects inflate ("if every action gets all the tricks, no action is special").

**New and worth doing** (board cards CS-043 to CS-048):
- **An Action Director.** Moves describe intent (`ActionDirector.hit({ kind, tier, target, point, direction, importance, kill })`). One layer decides the hit-stop, holds, camera, impact-frame eligibility, lighting, sound layers, ducking, haptics, delayed debris and the music cue, all from **one force vector** and on shared beats (prepare, launch, transit, contact, hold, release, reaction, settle, aftermath). It's the same idea as CS-028 (the impact hierarchy), made structural. It proposes presentation tiers **P0-P6**, where "P6 is not P5 with more particles": each tier adds a new grammar.
- **Separate the simulation body from the render body.** Hitboxes, positions and the network stay exact, while the rendered rig can cheat: limb and weapon stretch, torso stretch, smears, pose holds, render-only root offsets. It's the prerequisite for real smears. *Guilty Gear Xrd* (Junya Motomura, GDC 2015) is the primary source: interpolation off, a mesh deformed per key, limbs scaled toward the camera. It's the proof that this works in real-time 3D.
- **Smears as symbolic in-betweens:** stretch, multiples, silhouette, pose-to-pose disappearance, secondary. It suggests prototyping on exactly three moves (the dash-slash, a Thunderclap leg, the grapple spin) before rolling it out.
- **A frame-step presentation debugger:** pause, step a render frame, and show the sim root vs the render root, hitboxes, the force vector, the action phase, hit-stop timers and the music beat. "More important than another effect."
- **A/B layer testing:** for each important action, test animation only, then add reaction, hit-stop, camera, VFX, audio and music. A layer that changes nothing shouldn't exist.
- **Presentation-only holds for co-op:** hold the local render pose instead of freezing the shared simulation.
- **Directional VFX** (spark fans along the meeting angle, dust along the ground on a downward smash), **persistent marks** (scars, seams, lingering arcs), and **light as an effect** (Guilty Gear Strive forces lighting per part: "what needs to be visible in this frame?").

**Conflicts with the user's answers (not built without asking):**
- **Per-move stepped poses** ("motion exposure": the wind-up on twos, the contact on ones), after *Spider-Man: Miles Morales*' "Vibe the Verse" option. The user said no to an anime frame rate (Q42). This version is narrower: only chosen moves, never the game. Now QUESTIONS 64.
- **A sound priority / HDR mix** (Hideki Hosoi, Monster Hunter Wilds: categories, priorities, voice limits, spectral ducking). It would rebalance sounds the user is happy with (Q44: don't touch them). Now QUESTIONS 65.

**Already true of Counterstance** (the doc says so itself): the parry's reserved signature, silence paired with something to watch, the Star's travelling front, Thunderclap's held corners, the Imai pass's settles, player-driven Counters.

**Unverified claims:** "roughly 100 m between adjacent drawings" (Kunihiro) is cited to Gizmodo and a bangumi blog; I verified the pipeline (Sotozaki, Deadline) but not that number.

Sources (from the doc, spot-checked): [Guilty Gear Xrd GDC 2015 (Motomura)](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf) · [Guilty Gear Strive, Unreal interview](https://www.unrealengine.com/developer-interviews/how-guilty-gear--strive--hits-an-ultra-combo-with-groundbreaking-visuals-and-gameplay) · [Nixxes, Vibe the Verse](https://support.nixxes.com/hc/en-us/articles/48534761314963-Why-is-my-character-movement-choppy) · [Hi-Fi Rush music-synced animation](https://www.gameanim.com/2023/09/08/hi-fi-rush-music-synced-animation/) · [Impact-feel research](https://arxiv.org/abs/2208.06155) · [Riot VFX style guide](https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/) · [Hideki Hosoi, ESA](https://www.theesa.com/behind-the-scenes/designing-the-wilds-how-hideki-hosoi-created-the-soundscape-for-monster-hunter/) · [Monster Hunter Wilds hit-stop](https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers) · [Squirrel Eiserloh, camera juice](https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing)

## Music that waits for the player: the Odyssey's bow (2026-09-28)

**Asked:** "whenever Odysseus strung his bow ... a soft background music would start playing, with no strings playing in it, a constant build up ... and then the heavy string would finally play perfectly synced with the bow ... I want more so than ever, music that perfectly syncs with the gameplay."

**What the film did** (Christopher Nolan's *The Odyssey*, 2026; score by Ludwig Göransson, his third film with Nolan):
- **No orchestra, by instruction.** Nolan asked Göransson not to use one. The score is built from 35 bronze gongs (a Bronze Age metal), synths layered with them, found percussion (railings, scrap metal, air-conditioning units), a lyre and an aulos.
- **The bow is a musical instrument.** Nolan suggested the lyre's sound to represent the pluck of Odysseus's bow; the lyre is played on the soundtrack by musicologist Rosa Fragorapti. One review puts it as treating the bowstring's snap "not merely as a sound effect, but as a central musical leitmotif". Audiences picked the cue out on their own: social media praised the sound that "triggers every time Odysseus plucked the bow".
- **The build is a Shepard tone.** Nolan: "a rhythmic pattern appears to accelerate continuously, creating an escalating sense of anxiety and tension". He developed the technique with Hans Zimmer on *Dunkirk*. The Shepard illusion stacks the same material in several octaves, fading the top out as a new bottom fades in, so it rises forever and never arrives.

**Why it works** (my analysis, not a quote):
1. **The absence.** The bed withholds a whole family of sound (anything plucked or string-like), so the ear keeps the slot open without knowing it.
2. **A build with no scheduled end.** A normal crescendo tells you when it will peak (the bar count). A Shepard build doesn't, so the anxiety has nowhere to go.
3. **The missing sound arrives exactly on the action.** The withheld timbre lands on the frame the bowstring moves. When a sound and an image land together, the brain fuses them into one event (film sound theory calls this *synchresis*, Michel Chion's term). The release is the string itself.
4. **Rarity.** It only happens when the bow comes out, so the first note of the build already means "something is about to happen".

**The game problem, and the answer.** A film can sync because the editor knows the frame. A game doesn't know when the player will let go. Music normally solves that by *quantising*: the game waits for the next beat or bar. That delays the player's action or its payoff, and **the user rejects that** (Q43: the player must never feel they lost agency). The Shepard build solves it, because it has no bar lines to wait for:
- the build runs, endlessly, while the player charges;
- the resolution fires on the exact frame of the player's release (no quantising);
- the music's grid then **restarts from that frame**, so everything after is in time with the player's hit, not the other way round.

**Game precedents:**
- *Metal Gear Rising: Revengeance* (PlatinumGames; composer Jamie Christopherson). PlatinumGames mixed his stems in Wwise and made sure "the lyrics would kick in at the height of the boss battles". The vocal of "Rules of Nature" is scripted to begin at the moment Raiden parries Metal Gear Ray. In the Jetstream Sam fight the vocal thins as the fight intensifies, to represent his thoughts "being overtaken by concentration". It's the closest game version of the bow: the song's biggest entry lands on the player's own action.
- **Vertical layering** (*Dead Space 2*): four stereo layers, one per level of fear, mixed live from game variables such as the distance to enemies.
- **Horizontal resequencing** (*Final Fantasy XV* bosses; Winifred Phillips, GDC 2021): sections are re-ordered on the fly, intensity rising as a boss nears its end.
- **Stingers:** short phrases played over the music for instant reactions, without breaking its flow.
- **Quantised input** (*Tetris Effect*): the player's inputs trigger samples on the beat. It's the opposite of what we want for Counters, but fine for small decoration.
- *Doom* (2016, Mick Gordon): the score is modular layers and loops combined on the fly; calm while exploring, a new phase as soon as you engage.
- From the GPT paper (kept): **don't beat-sync routine combat**, or it becomes a music video. Keep sync for phase changes, finishers, parry climaxes, boss entrances and Counters. **Silence is a weapon**: the music drops out before the biggest blow and returns after it.

**For Counterstance ("the bowstring"), proposed:**
- **The combat score** is procedural (js/music.js already has a synth orchestra and sequencer): a gong and drone bed, a taiko pulse, a low ostinato, and one **withheld voice**. The withheld voice is a struck or plucked low string (a koto or shamisen-like pluck, doubled by a bass string and a gong). Layers enter and leave with the fight's heat, on the score's own grid.
- **The Counter gather is the drawn bow.**
  - The withheld voice never plays in the bed.
  - While you hold E, a Shepard pulse and riser climb, accelerating with each tier. Each tier adds a layer, never a resolution.
  - The instant you let go, the string lands (pluck, bass string, gong, sub) on that exact frame, and the score restarts its bar from it.
- **The same idea smaller:** the finisher's held draw, the wheel's charge, the charged draw-cut (iai) at level 3, and a boss's last phase.
- **Never:** quantising a player action, cutting the player's control to play a cue, or syncing ordinary hits.

Sources: [Wikipedia, The Odyssey (soundtrack)](https://en.wikipedia.org/wiki/The_Odyssey_(soundtrack)) · [Classic FM](https://www.classicfm.com/discover-music/periods-genres/film-tv/ludwig-goransson-score-odyssey/) · [Variety](https://variety.com/2026/artisans/news/the-odyssey-ludwig-goransson-film-score-1236813153/) · [Charlie Parkin, "Texture Over Tradition"](https://www.charlieparkin.co.uk/post/g%C3%B6ransson-s-odyssey-texture-over-tradition) · [NME, Metal Gear Rising's composer](https://www.nme.com/features/gaming-features/metal-gear-rising-composer-talks-meme-resurgence-and-lyrical-boss-fights-3248193) · [Wikipedia, Music of MGR](https://en.wikipedia.org/wiki/Music_of_Metal_Gear_Rising:_Revengeance) · [Game Developer, horizontal resequencing (Phillips, GDC 2021)](https://www.gamedeveloper.com/audio/horizontal-resequencing-and-dynamic-transitions-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-) · [Wikipedia, Adaptive music](https://en.wikipedia.org/wiki/Adaptive_music) · [iZotope, the Shepard tone](https://www.izotope.com/en/learn/shepard-tone) · [Ensigame, Doom's adaptive score](https://ensigame.com/articles/gaming/secrets-of-dooms-music-mick-gordons-adaptive-soundtrack-and-its-impact-on-gameplay-2)

## Finishers that don't take the controller away (2026-09-28)

**Asked (Q41):** "varying finishers for all normal characters, and like Sifu, special finishers for significant characters, and somehow not take player agency away ... it must feel like the player's actions were the finisher, like a basic hit that automatically does a special something, or a counter that has a special variant when done to a certain boss if it kills him."

- **Sifu (Sloclap):** about 56 takedowns. They are short canned finishers that change with context: they use nearby items, furniture and architecture, so they rarely repeat. The motion capture was reworked by hand, about 80%, to match the hand-animated game.
- ***Doom Eternal*'s glory kills:** each demon has several, chosen by the **angle you approach from** and **where you aim** (a Hell Razer's right leg gives a leg sweep). "Death From Above" needs you to be in the air, above them.
- ***Doom: The Dark Ages* dropped fixed glory kills for exactly the user's reason.**
  - Long canned kills let the other stunned enemies recover mid-animation.
  - So id made "asynchronous" executions: quick melee finishers chosen by the enemy's type and size, the weapon, and the player's position. Several staggered enemies can be finished in quick succession.
  - Director Hugo Martin on the goal: "Leonidas at the Hot Gates — you really feel like him because you're flowing through enemies and are unstoppable."
- ***Metal Gear Rising*'s Zandatsu** (general knowledge, no source fetched): in Blade Mode the player aims the cut themselves. The kill is literally the player's input.

**For Counterstance, proposed:**
1. **The killing blow is the finisher.** Whatever move kills gets a kill version of itself, chosen by context: the move, the angle, your height, the enemy type, a wall or ledge nearby. A cut that kills from above is an overhead that splits; a sprint lunge that kills runs through them; the wheel's last hit on a killing grind throws the halves apart.
2. **Asynchronous and short** (Dark Ages): under ~0.4 s, never a camera cut, never a lockout. The world keeps running, and you can cancel into the next enemy.
3. **Significant characters get their own verb-specific ending.** A named enemy or boss has a special death for each thing that can kill it: parried to death (its signature counter-kill), a Counter, the wheel, a finisher. The player chose the verb, so the player "did" the finisher.
4. **Tone** (Q39): "maybe the characters kill everyone very softly cuz they are essentially their known people". The kill versions can be merciful: a clean cut and a catch, the body lowered rather than thrown. This depends on the story's tone pass.

Sources: [Game Rant, Sifu interview](https://gamerant.com/sifu-interview-sloclap-cultural-sensitivity-inspiration-brawler/) · [Point'n Think, Kevin Roger (Sifu's animation director)](https://www.pointnthink.fr/en/interview-kevin-roger-sifu/) · [DoomWiki, glory kill](https://doomwiki.org/wiki/Glory_kill) · [Fextralife, The Dark Ages has fewer glory kills](https://fextralife.com/doom-the-dark-ages-has-fewer-glory-kills/) · [Game Rant, The Dark Ages' parries and glory strikes](https://gamerant.com/doom-dark-ages-glory-kill-strike-parry-shield-combat-gameplay-good/) · [VideoGamer, glory strikes and executions](https://www.videogamer.com/guides/doom-the-dark-ages-glory-strikes-executions-explained-glory-kills/)

## Air combat (2026-09-28)

**Asked:** "normal air combat is still not researched and thought out, I really don't like the tumbling down basic left and right crisscross slashes." Earlier: "the character slowly hovering downwards doesn't feel very great", "player just keeps floating", and (2026-09-26) "I don't like how abruptly the air combos end by themselves into a slam". The wheel is "our answer to all air combat".

- ***Devil May Cry 5* (Dante):**
  - **Aerial Rave** is a fixed **four-hit** air combo that ends in a knockback; jump-cancelling extends it.
  - **Helm Breaker** is the slam from the air: in DMC5 it hits several times on the way down (the first hit only stuns), and it lands instantly with near-instant recovery.
  - **Enemy Step:** jump next to an enemy in the air and you kick off them. It cancels your current action and your falling speed, which is how a player stays up for a long time. Moves that keep the enemy close (Aerial Rave) widen the window to step.
- ***Bayonetta*** (the Aztez combat analysis): the air game "feels just as good as the ground game". What makes it remarkable is a way to cancel an air attack into jumping off an enemy's head: "a way to stay in the air forever once you've nailed the execution". It's accessible, with a hidden depth for skilled players.
- ***Kingdom Hearts II*:**
  - **Aerial Sweep** is a spinning jump at enemies directly above you from the ground (up to three hits).
  - **Aerial Spiral** is an air-dash to flying targets with spinning swipes. It's the same idea as our wheel.
  - **Aerial Finish** is a distinct air combo finisher.
- ***Attack on Titan 2* (Koei Tecmo), the ODM game:** lock on, pick the limb or the nape, anchor, boost, and press strike before you collide. **Damage depends on speed and distance.** An attack is a pass, not a hover.
- ***NieR: Automata* (Takahisa Taura, PlatinumGames):** "If pressing a button doesn't cause an immediate action, then the player will become frustrated." Basic attacks register within about ten frames (0.16 s). A "track enemy" flag turns the body toward the enemy in the early frames, but for a limited time so it doesn't look robotic.
- ***Marvel's Spider-Man* (Insomniac):** launch them, keep them up as long as you can (like DMC), then hold to send them plummeting. The slam knocks nearby enemies down too.

**What that says about ours:**
- The old string was two mirrored cuts alternating forever (air, air2), each giving a 3.6 m/s hop. That produces the "tumbling" left-right bob. Every reference instead has **distinct cuts with an ending** (Aerial Rave's 4 with a knockback, KH's finisher).
- In every reference, **staying up is earned by connecting or by stepping off enemies**, never by pressing attack at nothing. Whiffing falls.
- **Gap-closing is its own move** (Aerial Spiral; Helm Breaker going down; AoT's pass). That's the wheel.
- The ending shouldn't be a forced slam (the user's earlier note), but a knockback that the player can choose to chase.

**Built from this (air combat pass 3), in GDD 3.4:**
1. **A four-cut air string, each with its own shape:** a rising cut, a flat full-body turn, an overhead split, and a send-off thrust (they fly ~7 m, you flip back). Then it starts over. The body stays upright with the legs tucked: no tumbling.
2. **You hang by connecting:** a cut that lands holds you nearly still (gravity ×0.12, fading with the air budget); a miss falls at full gravity. No more hop per cut.
3. **The send-off earns another wheel,** so the natural rhythm is: wheel in → four cuts → send-off → wheel after them → kick → drop.
4. **Enemy Step:** jump beside an enemy in the air (within ~3 m) to kick off them: +9.5 m/s up, your double jump back, three cuts of the air budget back, the wheel back, and they're stunned for a beat. It's the skill route to staying up.
5. **The wheel** is the gap-closer: up at flyers from the ground, and at anything from the air (see GDD).

Sources: [DMC Wiki, Aerial Rave](https://devilmaycry.fandom.com/wiki/Aerial_Rave) · [Game Rant, DMC5 Dante combos](https://gamerant.com/devil-may-cry-5-best-dante-combos/) · [DMC Wiki, Jump Cancel / Enemy Step](https://devilmaycry.fandom.com/wiki/Jump_Cancel) · [Aztez, Combat Analysis: Bayonetta](https://aztez.com/blog/2012/02/08/combat-analysis-bayonetta/) · [KH Wiki, Aerial Sweep](https://www.khwiki.com/Aerial_Sweep) · [KH Wiki, Aerial Finish](https://www.khwiki.com/Aerial_Finish) · [KH Wiki, Air Spiral](https://www.khwiki.com/Air_Spiral) · [player.one, AoT combat guide](https://www.player.one/attack-titan-combat-guide-how-subjugate-titans-ease-553150) · [Koei Tecmo, AoT 2 system](https://www.koeitecmoamerica.com/attackontitan2/system.html) · [Game Developer, how Platinum tuned NieR: Automata](https://www.gamedeveloper.com/design/how-platinum-designed-and-tuned-i-nier-automata-i-to-feel-good) · [SUPERJUMP, Thinking like Spider-Man](https://medium.com/super-jump/thinking-like-spider-man-ac13fe7c2cc7)

## Openings, and building a world without exposition (2026-09-28)

**Asked:** "I need you to do research on what players enjoy more. I personally am the playable kinda guy." And: the montage "builds our characters, not the world, and I don't know how to build the world here ... NPC dialogue? Stray pieces of text? Dedicated cutscenes? ... it never feels like exposition."

**Playable vs cutscene, honestly:**
- I found **no public data** comparing retention for games that open playable versus with a cutscene.
- What exists points one way:
  - Tutorial completion is a leading indicator of retention. One analytics example: 25% day-30 retention for players who finished the tutorial, against 8% for those who skipped it.
  - First-session guidance says to get to core play in about 60 seconds and a "this is fun" moment in about 90.
  - A mobile study found that watching more story didn't by itself predict retention.
- The user's instinct (playable) matches all of it.

**Precedents for the user's opening (a life together as playable vignettes):**
- ***Florence*** (Ken Wong, Mountains; 2018 Apple Design Award) is almost exactly it.
  - A relationship from meeting to its end, told as short playable vignettes, each with its own tiny mechanic: scrubbing to brush teeth, dragging a rice cooker into a box to make room when he moves in, conversation as jigsaw pieces that get easier as they grow closer.
  - Wong's goal: "explore emotions not achieve goals".
- The montage-of-a-life form is also Pixar's *Up* ("Married Life"), which the user's arc resembles; the playable version is Florence.

**Building a world without exposition:**
- **"What Happened Here?"** (Harvey Smith and Matthias Worch, GDC 2010) is the standard talk.
  - The player **pulls** information and interprets it ("what happened here?"), instead of being told.
  - The tools: props, scripted events, texturing, lighting, composition, and **game systems reacting** to the world.
  - Smith: "It has to be possible to miss some things to make finding them meaningful."
- ***Hollow Knight*** (the user's dialogue model) layers it: short NPC dialogue that changes each time you meet them, item descriptions, lore tablets in the world. Nothing is required reading.
- ***Titanfall 2*:** one new mechanic per level, used at its peak, then retired. It's the pacing model for a short game.

**For Counterstance, proposed (in STORY.md):**
- the world comes through **their work**: what people bring to their repair shop, what's on the shelves, what they can't afford;
- through **the same NPCs aging across the montage** (Hollow Knight-style short lines that change each visit);
- through **the shop radio** (broadcasts that change year by year), posters, prices and the ticket fund;
- through **places**: each vignette in a different corner of Love Town, visibly declining over the years.
- Never a narrator, never a codex you must read.

Sources: [Game Developer, how vignettes inspired Florence](https://www.gamedeveloper.com/design/how-simple-mechanics-and-vignettes-inspired-i-florence-i-) · [Wikipedia, Florence](https://en.wikipedia.org/wiki/Florence_(video_game)) · [GamesBeat on Florence](https://gamesbeat.com/florence-uses-clever-interactions-to-create-a-relatable-mobile-game-about-romance/) · [GDC Vault, What Happened Here?](https://gdcvault.com/play/1012647/What-Happened-Here-Environmental) · [Nieman Storyboard, Harvey Smith](https://niemanstoryboard.org/2011/01/14/harvey-smith-on-environmental-storytelling-and-embedding-narrative/) · [Wikipedia, Hollow Knight](https://en.wikipedia.org/wiki/Hollow_Knight) · [Medium, Effect and Cause](https://medium.com/@CaseyEvans_/effect-cause-titanfall-2-masterclass-in-videogame-level-design-9ba31a0bf8a8) · [Game Developer, analysis of Effect and Cause](https://www.gamedeveloper.com/design/a-close-analysis-of-i-titanfall-2-s-i-level-effect-and-cause) · [Countly, retention metrics](https://countly.com/blog/player-retention-analytics-the-metrics-that-predict-long-term-game-success) · [ScienceDirect, storytelling in mobile games](https://www.sciencedirect.com/science/article/pii/S1875952125000746)

## The GPT research paper (the user's, 2026-09-28)

A ChatGPT study the user shared on animation, VFX and SFX feel ("Downloads/GPT Research.txt"). What I kept, what we already have, and what I dropped:

- **Kept, new:**
  - **Masayuki Kunihiro and Yuichi Terao** as references alongside Imai. Verified: for *Infinity Castle*, director Haruo Sotozaki says key frames went to the 3D team, who matched the 3D environments to the 2D animation before it came back for polish. Kunihiro animated Giyu's fight after his Mark appears.
    - The paper's "roughly 100 metres between drawings" and "80% of the fight" claims were **not** verified.
    - The lesson holds: the world conforms to the action, not the other way round.
  - **Terao's compositing view:** the biggest effects should change the world's **lighting**, not sit on top as sprites. Our lights-out parry already does this; the Counters should too.
  - **An explicit impact hierarchy:** light, medium, heavy, critical, narrative. Each tier gets set values for hit-stop, camera, deformation, audio priority and music ducking. We have most of it spread across the code; it should become one table.
  - **Delayed consequence:** a hit, then the target moves, then debris, then dust, then a distant object falls. Stylised animation loves cascades; real physics likes everything at once.
  - **Camera settle:** impulse → overshoot → damp → rest, never continuous noise. Sometimes no shake at all for something catastrophic.
  - ***Monster Hunter Wilds*:** Capcom cut hit-stop from *World*, players said it felt light, and Capcom put it back with extra impact SFX. Evidence that animation alone doesn't make weight.
  - **Music:** duck it on major strikes, and don't beat-sync routine hits (used above).
- **Already built:**
  - anticipation vs action contrast;
  - holds;
  - smears;
  - impact frames used as punctuation;
  - one-to-two-frame squash (the Imai pass);
  - layered hit audio;
  - silence before the biggest blows.
- **Dropped:** "stepped timing inside a 60/120 fps renderer" (animating on twos). The user answered Q42: "frame rate remains standard game. We aren't trying to make an anime here." It's now an optional setting, off.

Sources: [Deadline, Sotozaki interview](https://deadline.com/2025/12/demon-slayer-infinity-castle-director-interview-1236648170/) · [Gizmodo, how ufotable broke anime physics](https://gizmodo.com/demon-slayer-infinity-castle-anime-ufotable-trilogy-akaza-tanjiro-2000703501) · [Variety, Sotozaki](https://variety.com/2026/artisans/news/demon-slayer-infinity-castle-director-haruo-sotozaki-1236625206/)

## Upscaling on phones: MetalFX and the web (2026-09-28)

**Asked (Q49):** "if somehow we can leverage iPhone's metal upscaler that'd be awesome".
- **MetalFX isn't reachable from a web page.** Safari 26 (iOS 26, macOS Tahoe) ships WebGPU on by default, mapping closely onto Metal, but nothing I found exposes MetalFX upscaling to WebGPU or WebGL.
- **What works in a browser: AMD FSR 1** (EASU, an edge-adaptive Lanczos upscale, then RCAS sharpening). It's MIT-licensed, spatial-only and cheap (12 + 5 samples). It has WebGL ports (Shadertoy, Godot), and three.js ships an FSR1 node for its WebGPU renderer (TSL). pmndrs/upscaler ports FSR 2/3's temporal path to WebGPU.
- **Plan:**
  - render the 3D scene at a lower internal resolution on phones;
  - upscale with EASU and sharpen with RCAS in the post chain;
  - offer it as the "Upscaler" setting (off, FSR 1 plus a sharpness slider).
- A native iOS wrapper could use MetalFX later, if the game ships natively.

Sources: [DEV, WWDC 2025 WebGPU on Apple platforms](https://dev.to/arshtechpro/wwdc-2025-webgpu-on-apple-platforms-16pa) · [gpuweb implementation status](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status) · [Apple, MetalFX](https://developer.apple.com/documentation/metalfx) · [pmndrs/upscaler](https://github.com/pmndrs/upscaler) · [AMD FSR 1 demystified](https://jntesteves.github.io/shadesofnoice/graphics/shaders/upscaling/2021/09/11/amd-fsr-demystified.html)

## Arifumi Imai's action in Attack on Titan: an in-depth study (2026-09-27)

The user, 2026-09-27: hold "animated cuts done by Arifumi Imai in Attack on Titan" up as "our standard to visual, audio feel": "there's something so awe inducing, the sounds, the timing, the way the whole scene and background flows." Then: "I'm not satisfied with your research ... Please do an in depth research." This replaces the first, thin note.

### Who he is
- **Arifumi Imai (今井有文)** graduated from Musashino Art University.
  - He came up at **Production I.G** and is now freelance, with strong ties to **WIT STUDIO**.
  - He worked on Guilty Crown and Sengoku Basara before Attack on Titan. [Sakugabooru wiki](https://www.sakugabooru.com/wiki/show?title=arifumi_imai) · [XD interview](https://exp-d.com/interview/18653/)
- **Action animation director** of Attack on Titan seasons 1-3.
  - He co-conceived *how the ODM gear moves in animation* with director Tetsurō Araki, CG director Shūhei Yabuta and animator Yasuyuki Ebara.
  - He storyboarded and key-animated many of the set pieces himself. [AniList](https://anilist.co/staff/126915/Arifumi-Imai) · [Sakugabooru wiki](https://www.sakugabooru.com/wiki/show?title=arifumi_imai)
- **The first ODM ever animated is his:** the 2012 promotional video, Eren chasing the Titan that ate Thomas. [note: the line-art book launch talk](https://note.com/ynkl/n/n2ec12da1a797)
- **His signature sequences:**
  - **Levi vs Kenny's squad** (S3 ep. 2, "Pain"): he storyboarded the entire chase and then spent **about a month key-animating it alone**. [Sakuga Blog](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)
  - **Levi vs the Beast Titan** (S3 ep. 54). [AnimeSenpai](https://www.animesenpai.net/renowned-attack-on-titan-animator-joins-jujutsu-kaisen-season-2-team/)
  - Eren vs the Colossal Titan (S3), in his line-art book. [Tokyo Otaku Mode](https://otakumode.com/shop/5d673ae3c9f2d0191bcb25c9/Attack-on-Titan-Omni-Directional-Mobility-Animation-Artbook-Arifumi-Imai-1)
  - Season 2's titan-slaying and transformation cuts as action animation director. [Sakuga Blog, S2 notes 3-4](https://blog.sakugabooru.com/2017/04/26/attack-on-titan-season-2-production-notes-3-4/)
- **Beyond Attack on Titan:**
  - One Punch Man's Saitama vs Boros (the opening and episodes 5, 8 and 12), where he emphasised "trails of energy and sonic booms";
  - Boruto: Naruto the Movie (Naruto and Sasuke vs Momoshiki);
  - Vinland Saga (Thorfinn vs Thorkell);
  - key animation on Jujutsu Kaisen season 2;
  - assistant director, episode direction and key animation on Ranking of Kings. [ANN](https://www.animenewsnetwork.com/encyclopedia/people.php?id=70938) · [AnimeSenpai](https://www.animesenpai.net/renowned-attack-on-titan-animator-joins-jujutsu-kaisen-season-2-team/) · [XD interview](https://exp-d.com/interview/18653/)
- **His standing:**
  - The Sakuga Blog: he "more or less defined the show's action", "essentially defined the visual vocabulary of this show's battles", and "without him, Attack on Titan definitely wouldn't be what it is".
  - Other animators "began looking up to him as the right way to handle the show's most frenetic sequences".
  - The producers had him **storyboard sequences ahead of the normal production flow** so the promotional footage for new seasons would be his. [Sakuga Blog: At Its WIT's End](https://blog.sakugabooru.com/2019/05/19/attack-on-titan-at-its-wits-end/)
  - WIT published two 400-page books of his ODM line art, "Omni-Directional Mobility", and a digital edition with his X-sheets. [E-SAKUGA](https://www.esakuga.net/en/press-release-en/anime-attackontitan-arifumiimai-e-sakuga-released/)

### How the ODM action is made
- **Hand-drawn bodies, a 3D world and a moving camera.**
  - The production named "how to visualize the spatial movement during ODM use" as **"the most important point"**.
  - The backgrounds and camera paths are 3DCG (MADBOX with Production I.G), and the characters are drawn by hand into them. [Japanese Wikipedia, production](https://ja.wikipedia.org/wiki/%E9%80%B2%E6%92%83%E3%81%AE%E5%B7%A8%E4%BA%BA_(%E3%82%A2%E3%83%8B%E3%83%A1))
  - Imai does the **composition and camera work himself**, drawing digitally in Adobe Animate (Flash).
  - The city therefore turns, recedes and rushes past in true perspective *around* a drawn body, which is the "whole scene and background flows" feeling. [ANN/AniList summaries](https://anilist.co/staff/126915/Arifumi-Imai)
- **The coexistence is brute-forced with speed.**
  - Of Levi vs Kenny: it "bruteforces the coexistence between 3D backgrounds and 2D animation by going fast enough that you won't pay much mind to questionable details but also **not so nimble that it's impossible to follow**".
  - It has "immersive dynamism with Levi **constantly sliding towards and away from the viewer**". [Sakuga Blog](https://blog.sakugabooru.com/2018/07/30/attack-on-titan-season-3-02-episode-39-production-highlights/)
- **Movement from the real world:**
  - The ODM movement is modelled on **parkour**. He spent whole days analysing parkour videos, and **went bungee jumping** to feel a human flying.
  - He studied **GoPro footage** for the first-person sense of velocity. [XD interview](https://exp-d.com/interview/18653/) · [Japanese Wikipedia](https://ja.wikipedia.org/wiki/%E9%80%B2%E6%92%83%E3%81%AE%E5%B7%A8%E4%BA%BA_(%E3%82%A2%E3%83%8B%E3%83%A1))
- **His visual tells** (Sakuga Blog, S2):
  - "the arcs left by the blades";
  - "striking impact frames";
  - "unmistakable bolts" on transformations;
  - effects prioritised "over everything else";
  - and "the attention put at the end of it, giving **just as much care as the landing and movement dying down**". [Sakuga Blog](https://blog.sakugabooru.com/2017/04/26/attack-on-titan-season-2-production-notes-3-4/)

### In his own words (XD interview, translated)
- **Speed says who someone is.** Levi moves faster than the frame can hold and **leaves the frame**, while ordinary soldiers stay centred. The power hierarchy is felt without a word of exposition.
- **Screen shake (画ブレ) is placed with precision.** Impacts and a giant's footfalls get it; used everywhere, it looks exaggerated.
- **Squash and stretch for one or two frames out of 24:** a crushed face at the impact, a stretch before the compression. "Unrealistic but visually impactful."
- **Motion blur over real drawings.** The eye blurs fast things, so he blurs them too, but the full drawing is still made underneath.
- **"Characters are alive."** Each body type moves in its own way, and emotion must come through even in action. The **whole body acts**: "hands are as expressive as faces: angry hands tense, sad hands droop."
- **Stillness is expression.** His formative influence is Takahata's *3000 Leagues in Search of Mother* (layouts by Miyazaki): a boy silently taking in his mother's departure, the camera slowly pushing in over ambient sound. "Emotion doesn't require constant motion."
- **3D gives "spatial conviction and depth".** The young generation's 3D foundations plus 2D final drawings widen what can be expressed.

[XD interview](https://exp-d.com/interview/18653/)

### Why it lands (the synthesis)
1. **The camera is a participant in real space.** It travels with the body through a solid, turning city. You always know where you are, how high, how fast, so the danger and the freedom are both real.
2. **Fast, but never illegible.** Every cut is tuned so the eye can follow the body even while the world smears. Awe needs comprehension.
3. **Real physics, stylised peaks.** Parkour and bungee-true momentum, then a 1-2 frame exaggeration at the hit: believable bodies make the impossible moments land.
4. **Motion is given its ending.** Landings, skids and the movement dying down get as much care as the strike, so there's weight and follow-through, not just speed.
5. **Speed is characterisation.** Who can outrun the camera, and who can't, tells you who matters.
6. **Precision over noise.** Shake, impact frames and blade arcs are placed on the beats that matter, which is why they hit.
7. **Contrast: stillness against motion.** The quiet push-in makes the storm read, and vice versa.
8. **One author per sequence.** He storyboarded and animated whole sequences himself, so the rhythm (burst, hang, fall, strike, settle) is one continuous musical line.
9. **The sound and score carry the flow** (a WIT/Sawano hallmark rather than an Imai credit): the gas hiss per burst, the wire's zip and bite, the blade's shing, the wind rising with speed, the score swelling under the flight.

### What it asks of Counterstance (the standard, made concrete)
- **Space you can read at speed:**
  - the camera moves *with* the body (position, roll, FOV and lag; never an auto-turn);
  - the city rushes visibly past (streaks, parallax, cloud decks);
  - the hero stays readable (rim light, the smear) however fast.
  - *Built:* big air, the speed dolly, streaks.
  - *Next:* a swing camera that lags along the grapple's tangent so the city turns around you; readable silhouettes at the top speeds.
- **Rhythm, not constant intensity:**
  - burst (gas and a whip smear), hang (the weightless beat), fall, strike (1-2 frames of extreme squash, an impact frame), settle (the landing given its own care).
  - *Built:* gas bursts, the hang after a swing, the spin cut, contact-frame hit-stop.
  - *Next:* a settle on every arrival (grapple landings skid, the cloth and hair settling after), and a 1-2 frame extreme squash on big hits.
- **Precision shake:**
  - shake only on impacts and heavy footfalls.
  - *To revisit:* the constant rumble during big air contradicts this; replace it with pulses on the beats (the vapour boom, cloud decks).
- **Speed as hierarchy:**
  - elite enemies and bosses visibly outrun ordinary ones, sometimes leaving the frame for a beat before striking;
  - the hero at full rush can leave the frame in cinematics and finishers.
- **Blade arcs that linger:** the smear holds its arc for a beat after a strike (the presentation pass's CI-15, not yet built).
- **Stillness:** every big moment gets a quiet push-in before it (the finisher's draw and the boss still already do; the story's scenes should).
- **Sound per beat:** hiss per burst, zip and bite per wire, shing per blade, wind with speed, and the score lifting under flight (on the menu: the adaptive score).

## The presentation pass (2026-09-27)

Five research sweeps behind the presentation pass (CHANGELOG 2026-09-27). The techniques that were built, with where they come from:

- **Hit-stop:**
  - **Hold the key pose.** Freeze the most extended silhouette, not the wind-up (Sakurai's hit-stop columns). [sourcegaming.info](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/)
  - **The victim holds longer than the attacker:** 2-4 extra frames of per-body freeze while the blade carries on (Guilty Gear, Capcom). [dustloop: GGST mechanics](https://www.dustloop.com/w/GGST/Mechanics) · [Sicienski on hit-stop](https://shane-sicienski.com/blog/blog-post-title-one-55pmn)
  - **The victim vibrates during the freeze:** horizontal on the ground, vertical in the air, decaying (Smash). [nintendowire: This Week in Sakurai](https://nintendowire.com/news/2022/12/12/this-week-in-sakurai-12-5-12-11-fine-tuning-hit-stop-and-cheating-the-system/)
  - **A punish reads as its own event:** colour and sound (SF6 Punish Counter, GGST Counter). [dustloop](https://www.dustloop.com/w/GGST/Mechanics)
- **Camera:**
  - **Rotation-first trauma shake,** clamped, with noise, not sine (Squirrel Eiserloh, GDC 2016 "Juicing Your Cameras With Math"). [archive.org transcript](https://archive.org/stream/GDC2016Eiserloh/GDC2016-Eiserloh_djvu.txt)
  - **A wall-run roll that anticipates and unwinds** (Titanfall 2). [Footnotes for the Future](https://www.footnotesforthefuture.com/words/wall-running-1/)
  - **FOV and dolly on speed events** (Spider-Man). [jbsiraudin: Spider-Man dolly](https://jbsiraudin.github.io/blog/spiderman-dolly)
  - **A canonical FOV for cinematic beats** (DOOM Eternal).
  - **Off-screen threat indicators** (God of War 2018, GDC). [Sheth, "Evolving Combat"](https://media.gdcvault.com/gdc2019/presentations/Sheth_Mihir_EvolvingCombat.pdf)
- **Anime (ufotable, Arc System Works):**
  - **Held poses at 12-15 fps with strikes on ones** (Guilty Gear Xrd, FighterZ; Demon Slayer's visual grammar). [jbsiraudin: Demon Slayer visual grammar](https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar/)
  - **A long wind-up, a one-frame strike, a long hold, then a delayed kill** (Demon Slayer, Ghost of Tsushima standoffs). [NME on Ghost of Tsushima](https://www.nme.com/news/gaming-news/stances-parrying-and-combat-mechanics-in-ghost-of-tsushima-revealed-2694405)
  - **Sequenced contrast frames:** silhouette, then inverted, then a colour flash.
  - **A calligraphic kill stamp instead of floating words** (Sekiro's 忍殺).
  - **A grey-out with only the energy keeping its colour** (ZZZ Perfect Assist), which is the basis of the murk grade. [ZZZ wiki](https://zenless-zone-zero.fandom.com/wiki/Tutorial/Perfect_Assists_and_Assist_Follow-Ups)
- **Sound:**
  - **The four-layer hit grammar:** transient, body, tail, sweetener. [sfxengine](https://sfxengine.com/blog/impact-sound-effect)
  - **A synthesized tear for blades** (Ghost of Tsushima's sound team). [Bradley Meyer](https://bradleymeyer.com/wp-core/2022/09/10/test-3/)
  - **Sekiro's hierarchy:** the bright ring is only for deflects. [Medium: Sifu, Sekiro and the anatomy of a perfect parry](https://medium.com/@gatherer286/song-of-sword-and-fist-sifu-sekiro-and-the-anatomy-of-a-perfect-parry-2f9c4c26867a)
  - **Pitch as information:** ±cents and a combo ladder. [Game Developer](https://www.gamedeveloper.com/audio/the-power-of-pitch-shifting)
  - **Last-kill braams** (DOOM). [GDC Vault: DOOM behind the music](https://www.gdcvault.com/play/1024068/-DOOM-Behind-the)
  - **Missing-fundamental bass for small speakers.** [Wikipedia](https://en.wikipedia.org/wiki/Missing_fundamental)
  - **HDR loudness priority** (Frostbite, Wwise) is on the menu, not built. [Designing Sound](https://designingsound.org/2013/06/21/finding-your-way-with-high-dynamic-range-audio-in-wwise/)
- **Mobile:**
  - **Threat colour on the answering button:** parryable vs unparryable (ZZZ, Wuthering Waves). [Game8](https://game8.co/games/Zenless-Zone-Zero/archives/435747)
  - **Anti-ghost-touch gaps and big hit halos** (Wuthering Waves mobile patch). [Sportskeeda](https://www.sportskeeda.com/esports/wuthering-waves-addresses-ghost-touch-issues-mobile-controller-issues-custom-keybinding-features)
  - **Haptic vocabularies.** [web-haptics-polyfill](https://github.com/doublej/web-haptics-polyfill)
  - **Ready pops on filled meters** (Genshin) is on the menu.
- **Not built (listed in QUESTIONS as choices):**
  - one kill-beat director;
  - a full shot vocabulary for Counters;
  - an HDR mix bus and voice budget;
  - an adaptive score;
  - encounter valleys;
  - a phone quality tier and layout editor;
  - a diegetic story HUD;
  - light shafts and ink speckle;
  - God of War's Strike Assist;
  - ToTK's height marker.

## Pathfinder's grapple (Apex Legends)

- **Aim and range:** fires a hook at a surface. A crosshair dot turns blue when the target is in range. The maximum range is about 21 m.
- **Straight pull vs swing:** aim straight at a surface and you're pulled toward it. Aim to one side and you **swing** in that direction instead.
- **Letting go:** the rope snaps once the angle between the hook and the body passes 90°, and you keep your momentum. That's deliberate: it's what makes swinging work.
- **Jump timing:** jumping a split second after the hook attaches gives extra momentum. That's the "arc" the user described, versus a flat pull.
- **The slingshot:** hook the ground just ahead while jumping and tilting the camera up, and you're launched forward faster than a sprint, over low obstacles.
- **Cooldown:** its length grows with how far the grapple carried you, mostly horizontally. It stops growing when you slow back to sprint speed, or after 5 s.
- **What this means for us:** GDD 1.9. The open question is whether we copy the distance-based cooldown or keep our surface-reset charge.
- **A press always throws the hook** (2026-09-26, the user: "I wish the grapple shot like path finder, and if it failed then it simply returned"). Pathfinder's hook visibly flies and is reeled back in, and you're never left wondering whether the button worked. The sources don't say what a missed shot costs him, and his cooldown is now a flat 30 s in current patches. We keep our surface-reset charges (now two per trip through the air), and a miss costs nothing.

Sources: [Dexerto: the Pathfinder rework](https://www.dexerto.com/apex-legends/pathfinder-rework-apex-legends-grapple-hitbox-changes-explained-1445414/) · [Apex Legends Wiki (wiki.gg): Pathfinder](https://apexlegends.wiki.gg/wiki/Pathfinder/Mobile) · [TheGamer grapple guide](https://www.thegamer.com/apex-legends-pathfinder-grapple-guide/) · [Apex Legends Wiki: Pathfinder](https://apexlegends.fandom.com/wiki/Pathfinder#Grappling_Hook) · [Apex Movement Wiki: fundamental grapple tech](https://apexmovement.tech/wiki/tech/Legend%20Tech%3EPathfinder%3EFundamental%20Grapple%20Tech%3EBasic%20Grapple%20Tech%20page) · [esports.gg Pathfinder guide](https://esports.gg/news/apex-legends/pathfinder-guide/) · [Dexerto grapple tips](https://www.dexerto.com/apex-legends/best-tips-for-using-pathfinders-grapple-in-apex-legends-1417430/)

## Simplified control schemes: Street Fighter 6's Modern, Call of Duty: Mobile's Simple

- **SF6 Modern:**
  - Three attack buttons plus Assist, Drive Impact and Parry.
  - Specials on one button (plus a direction) instead of motion inputs.
  - Holding Assist and tapping an attack repeatedly plays a preset **Assist Combo** (an auto combo).
  - The price: a one-button special does 20% less damage, and you can't choose its strength.
  - Classic (full manual) stays available.
- **CoD Mobile:** Simple mode fires on its own when the crosshair is on an enemy; Advanced gives full manual control. Players trade precision for ease.
- **What this means for us** (GDD 7, touch):
  - A **Modern** scheme (seven buttons, an auto combo on held Attack, a context button, a tap-to-gather Counter, and the assists on).
  - A **Classic** scheme (every button, no help).
  - Each assist stays its own switch. Unlike SF6 we don't reduce damage, since this is about playing on glass, not a competitive handicap.

Sources: [TheGamer: SF6 control types](https://www.thegamer.com/street-fighter-6-complete-control-guide-classic-modern-dynamic/) · [EventHubs: SF6 Classic, Modern and Dynamic](https://www.eventhubs.com/news/2023/may/04/sf6-modern-dynamic-controls-guide/) · [SuperCombo: SF6 controls](https://wiki.supercombo.gg/w/Street_Fighter_6/Controls) · [Capcom: assist combos](https://www.streetfighter.com/6/column/detail/wtb004) · [Activision: CoD Mobile controls](https://blog.activision.com/call-of-duty/2019-10/Getting-a-Grip-on-the-Call-of-Duty-Mobile-Controls) · [EGO: CoD Mobile fire modes](https://www.egamersonline.com/call-of-duty-mobile-fire-mode-settings/)

## Cloud's moveset (Final Fantasy VII Rebirth)

- **Basic string:** five hits. The fourth, an upward slash, pops small enemies into the air.
- **Two modes, one button:**
  - **Operator mode:** mobile, aerial and ranged, with slightly less melee damage. Holding attack is a spinning slash that pulls in and damages enemies around him.
  - **Punisher mode:** stronger single-target attacks, and he automatically counters melee attacks while guarding. He moves slower and can't block ranged attacks. Holding attack is a heavy strike that sends him into Berserk.
- **Attacking after a dodge-roll** is a different combo: a ranged magic combo of energy blades at distant targets. *Holding* attack during it sends Cloud flying at the target for a mid-air thrust.
- **Lunging:** attacks close distance to the locked or soft-locked target.
- **What this means for us:** GDD 3.1–3.3. Context changes what attack does (after a dash, held from the start, held mid-combo). A Cloud-style mode switch is one candidate answer to "a heavy-attack button?".

Sources: [Final Fantasy Wiki: Cloud (Rebirth)](https://finalfantasy.fandom.com/wiki/Cloud_Strife_(VII_Rebirth_party_member)) · [Operator Mode](https://finalfantasy.fandom.com/wiki/Operator_Mode_(VII_Rebirth)) · [Punisher Mode](https://finalfantasy.fandom.com/wiki/Punisher_Mode_(VII_Rebirth)) · [Gamer Guides: Cloud combat](https://www.gamerguides.com/final-fantasy-vii-rebirth/guide/characters/cloud-strife/cloud-combat-guide) · [TheGamer: how to use Cloud](https://www.thegamer.com/final-fantasy-7-vii-rebirth-cloud-combat-battle-moveset-abilities-guide/)

## Impact without slowing time (for co-op)

- A study of action games found that **impact feel rests on three things together: hit-stop, sound coherence and camera control.** Leaving any one of them out weakens the whole.
- Developers note that freezing the world on every hit feels bad with many enemies. They save it for heavy hits, and some use a frame-skip instead of a full stop.
- **Monster Hunter** applies hit-stop to the hunter's own attack only, and monsters keep moving. Players complain when a monster keeps attacking through a long freeze.
- **What this means for us:** GDD 18.2.
  - Freeze **both** bodies in the exchange (you and the enemy you hit or parried) rather than only the attacker. That avoids Monster Hunter's "it hit me during my freeze" complaint.
  - Leave the rest of the world and your partner running.
  - Carry the rest with camera (punch-in, directional shake) and sound (a duck and a bass hit), the other two parts of the triad.

Sources: [Lin et al., "Features of impact feel" (2022)](https://faculty.washington.edu/zkwen/articles/lin22features.pdf) · [arXiv 2208.06155](https://arxiv.org/abs/2208.06155v1) · [itch.io developer discussion](https://itch.io/post/5731835) · [Steam: "Hitstop is annoying at times" (Monster Hunter Wilds)](https://steamcommunity.com/app/2246340/discussions/0/596268332586453585/)

## Doom Eternal's mission select (for chapter select)

- **Replay:** mission select replays any level at any time. Nothing is missable: collectibles can be found after the story.
- **Per mission:** it shows how many of each collectible you've found there. Each level holds 13–25.
- **Challenges:** from the third mission on, each level has three challenges, each unlocking a reward. Secret encounters and gates add to a per-mission counter that also pays out upgrades.
- **What this means for us:** GDD 11. Per-level records (longest streak, biggest Counter, highest landing), secrets found, and per-level challenges can feed the progression system (chapter 12).

Sources: [Attack of the Fanboy: mission select](https://attackofthefanboy.com/guides/doom-eternal-mission-select-how-to-replay-missions/) · [TechRaptor collectibles guide](https://techraptor.net/gaming/guides/doom-eternal-collectibles-guide) · [PowerPyx collectibles guide](https://www.powerpyx.com/doom-eternal-all-collectible-locations-guide/)

## Iansan's Thunderbolt Rush (Genshin Impact)

- Holding the sprint button switches her into **Thunderbolt Rush**: much higher movement speed and jumping power for a while.
- In the rush she makes **flying leaps off the terrain**, with their own animations, and can spend extra resource (Nightsoul points) to cross water or lava.
- **What this means for us:** GDD 1.3, the charged sprint. Tap Shift to sprint, hold it while sprinting to charge, let go to burst; stored parries (Weight) play the part Nightsoul points do, raising the sprint until the momentum breaks. The user offered a video of the charged sprint: frames can be pulled with ffmpeg for a closer look.

**Studied from the user's clips (2026-09-25, three screen recordings, pulled into frame sheets with ffmpeg).** What sells "breaking through a barrier of speed":
1. **The charge** (about a second): she keeps running while violet crackle climbs her body. There's no stopping to charge.
2. **The break:** a one-frame bright flash (she stays visible at its centre), a burst of energy around the body, and in one clip the ground erupting into shards. Heavy radial blur and lightning streaking off her.
3. **The cut:** the camera snaps far back, low to the ground and wide. She becomes small in frame with lightning trailing her, and the ground streams toward one vanishing point. This is what implies the extra speed.
4. **The run:** bounding strides, each one a leap with knees high, both feet off the ground between push-offs, hair streaming, and a puff and ring at every push-off.
- **What we built from it:** GDD 1.3 "How the charged sprint feels".

Sources: [Genshin Impact Wiki: Iansan](https://genshin-impact.fandom.com/wiki/Iansan) · [esports.gg: Iansan kit](https://esports.gg/news/genshin-impact/genshin-impact-iansan-kit-skills-and-more/) · [Prydwen: Iansan](https://www.prydwen.gg/genshin-impact/characters/iansan)

## Apex Legends' slide (for GDD 1.8)

The user asked for the slide to work exactly like Apex's. From the community movement wiki (hu/s = Source units; we convert at sprint 300 hu/s = 10.5 m/s, so 1 hu/s is about 0.035 m/s):
- **The slide has no timer.** It lasts until ground friction takes the speed away. On flat ground you always stop; a downward slope can cancel the friction out.
- **Entering:** a ground slide needs more than 200 hu/s of horizontal speed. From the air, the landing slides if you're crouched with 90 hu/s horizontal and 200 hu/s downward.
- **Slide boost:** +150 hu/s on the first frame, but only up to 400 hu/s, with a **2 s cooldown from the last time you entered a slide**.
- **Steering:** short inputs are almost ignored; held inputs steer very slightly and slow you; opposite inputs slow you drastically.
- Sliding drops you to the crouched collision height at once.
- **What this means for us:** GDD 1.8. The boost, the cap, the cooldown, the no-timer rule and the steering are taken as they are; friction is Source-style (proportional to speed). Crouch is a toggle, so a tap is enough and the slide stays armed through the air.

Sources: [Apex Movement Wiki: Fundamental Slide Tech](https://apexmovement.tech/wiki/tech/General_Tech%3EFundamentals%3ESlide%3EFundamental_Slide_Tech_Article) · [Apex Legends Wiki: Movement](https://apexlegends.fandom.com/wiki/Movement)

## Demon Slayer as the animation reference (for GDD 1.1 onwards)

The user set the direction on 2026-09-25: posing and animation should be extremely stylised samurai and katana work, cool rather than realistic, with Demon Slayer as the primary reference. The user offered to supply clips; the first gait pass (a lowered-blade walk, a one-handed run with the blade trailing, a two-handed *waki-gamae* charge) is a starting point to be checked against them.

## Fire Force's sound (the user's compilation, studied as spectrograms)

The user sent "Best Fire Force Sound Effects Compilation (Part 1)" as audio (176 s). I can't listen, so I read it with ffmpeg as spectrograms and waveforms. What the pictures show:
- **A sub bed that never lets up:** 20–400 Hz stays saturated through almost everything. Every hit sits on a rumble.
- **The drop-boom:** a big hit is a tone plunging from about 3 kHz to about 40 Hz in half a second (a falling "pew" turning into a boom), on a full-band burst. Then a rumble tail of six seconds or more, with the highs dying first.
- **The cut:** right before a slam there's 0.1–0.3 s of near silence, sometimes after a fade where the highs vanish first. Then everything, every band at once.
- **Shinra's jet:** a stack of harmonics (about 300, 450, 600, 900, 1100 and 1700 Hz) that slowly *rises* in pitch, over sub rumble and granular fire crackle.
- **Round 2** (the user: the dash and jet sounded wrong, and asked where the "loud deathly" opening sound and the explosions and speed sounds were):
  - **The deathly sound** (the opening clip, 5.4–18 s): a pulsing roar builds, then a very fast pitch dive (above 3 kHz to 60 Hz in 0.15 s). Then **a deep harmonic drone**: a buzz at about 60 Hz with its full ladder (60, 120, 180, 240, 300 Hz and up), steady and sinking slightly, under noise, for 2.6 s. Then a broadband burst, **0.2 s of total silence**, the loudest hit (a pitch dive from above 3 kHz to 40 Hz in 0.35 s), and a six-second tail of low rumble and thinning crackle.
  - **Explosions** (22.9 s): an instant full-band hit, then **a sub boom at 20–80 Hz that holds for about two seconds** with a fast flutter, while the highs close off above it.
  - **Speed** (19.3–21 s): evenly spaced tonal lines across the spectrum, the fingerprint of **a comb filter** (noise through a short feedback delay, a flanged jet). It isn't stacked saws. My first "jet" used saws at 150 Hz pitched *up*, which is why it read as harsh.
  - **The rule:** the silence cut comes *before* the hit, never after it.
- **What this means for us** (`js/audio.js`, the heavy toolkit; round 2 added `flange`, `explode` and `diveDrone`, and rebuilt `jet` on `flange`):
  - `chirp`: the drop-boom tone.
  - `tail`: the long rumble.
  - `crackle`: a scatter of fire cracks.
  - `jet`: rising distorted saw harmonics.
  - `swell`: a reverse riser cut dead at impact.
  - `slam`: all of them at once.
  - `hush`: the cut before the biggest hits (the rush break, charged jumps from tier 1, the dive).

## Hinokami Kagura (Demon Slayer season 3; the user's clip, dialogue removed)

The user shared this **as a study of their approach to animation, effects and sound, not as a build request** (their clarification, 2026-09-25). When a Counter like it is built, their picks are Demon Slayer's palette (crimson and magenta turning to sun gold) and **the ribbon becoming a dragon** (the strokes' trail shaped into serpentine curves with a stylised head). I read 28 s of video as frame sheets, and the sound as a spectrogram and waveform. The beats:
1. **Ignition (0–2 s):** a tiny figure in fog, and only the blade glows. Then it catches, in jagged crimson-magenta flame with a white core, licking up the blade in close-up.
2. **The world becomes fire (2–7 s):** the background is replaced by pillars of yellow-orange flame; he raises the blazing sword overhead. Whiteout.
3. **The breath (7.5–8.5 s):** a hard cut to near-dark, the hero tiny in the frame with only the blade lit. Then a giant sun-disc flash.
4. **The dance (9–16 s):** one razor-thin line of light across the whole frame (the cut). Then flowing flame ribbons tracing every stroke as he spins through cut after cut, debris bursting, the demon torn apart. The sound is a sustained, sub-heavy roar.
5. **The dragon (19.5 s onward):** a black band of total silence, then the impact. Then the strokes' trails hang in the air as a huge serpentine dragon of fire (S-curves, crimson into gold), over a long crackling tail.
- **Palette:** two fires, demon-slaying crimson and magenta, and sun yellow and orange.
- **Structure:** dark, then light, then dark, then flash, then continuous motion, then silence, then the frozen shape.
- **The approach it teaches** (what to apply everywhere):
  - Contrast before payoff: darkness and silence before light and sound.
  - The world is replaced by the effect: fire backdrops, ink frames.
  - Motion leaves shapes that persist: ribbons, trails.
  - Every beat has its own sound layer.
  - The biggest moment is framed as a still image to linger on.

## Fate/stay night: Heaven's Feel II, Saber Alter vs Rider (ufotable)

The user: "one of my favourite fight scenes and sfx work. Ideally this is what the game looks and feels like." I studied 154 s as frame sheets (1 fps, plus 4 fps on the peaks), a cut count, spectrograms and a waveform. (A steady tonal band at about 570 Hz runs under the whole clip. It's probably score or an extraction artifact, so I left it out.)

**Pace.** 359 cuts in 154 s: the mean shot is 0.42 s, and 275 shots are under half a second. A game can't cut like that; its equivalents are camera snaps, impact frames, colour flashes and hit-stops.

**The look:**
- **A dark baseline:** murky teal-green night, fog and rain, desaturated. The energy is the only real light, rim-lighting bodies red, magenta and electric blue.
- **Colour takes the frame:**
  - a single solid red frame;
  - a white frame with ink shards (an impact frame in colour);
  - whiteouts on the biggest clash;
  - the whole world flooding red or violet for a beat.
- **Energy as line:** jagged lightning (magenta, violet, blue), and crimson veins crawling across the ground *and across Saber Alter's armour and face*.
- **Motion as shape:** Rider's enormous hair and her chains whip across the frame as ribbons, and bodies smear into streaks. Debris hangs suspended; the ground erupts in chunks; shock domes.
- **Camera:**
  - extreme angles: upside-down, dutch tilts;
  - rotated about 90° while Rider runs up a cliff face;
  - whip pans that smear the frame;
  - extreme eye close-ups with ink speckle;
  - wide shots where the fighters are tiny against the dark.

**The sound** (the peaks at 22 s and 112 s, and the build around 33 s):
- **A storm bed under everything:** dense granular rain and wind noise across the whole spectrum.
- **The vacuum** (Fate's version of the cut): before the big hits, the lows *and* highs drop away for about 0.5–1 s, leaving a thin mid band hanging. Then the slam. It isn't full silence like Fire Force; the air is sucked out instead.
- **A ringing shimmer:** during tension, sustained metallic lines from 400 Hz to 4 kHz (a blade or energy singing) hold for seconds.
- **The heartbeat:** a low throb at about 120 and 280 Hz, pulsing about every 0.33 s under the build.
- **Power-up sweeps:** thin whistles rising through 3–4 kHz.
- **Dense transients:** clashes, and chain rattles as bright ticks at 6–10 kHz, packed tight.

**What it means for us** (candidates):
1. **Colour impact frames:** a solid red, white or violet frame with ink shards, alongside our paper-and-ink frame.
2. **The vacuum:** band-limit the master before the biggest hits, as a second kind of cut next to `hush`.
3. **A heartbeat and a shimmer** under every held charge: the rush coil, the charged jump, and later the Counter.
4. **Power-up sweeps** on tier-ups.
5. **Energy veins** crawling over the hero's body as charge and Weight build.
6. **Camera:**
   - a much stronger wall-run roll, toward Fate's 90°;
   - dutch angles on big moments;
   - a whip smear (a roll kick plus a directional blur) on dashes;
   - wide shots that make the hero tiny on the biggest moments.
7. **Longer motion ribbons** (scarf, hair, sword trail) at speed.
8. **A storm bed:** rain and wind that rise with the action.

## "Demon Slayer-Inspired Movement, Posing & FX Bible" (a ChatGPT study the user shared, 64 pages)

It's a generated reference, grounded mainly in JB Siraudin's breakdown "The visual design of Demon Slayer's combats" and in ufotable production interviews. It's useful: it's written as instructions a game can follow. The parts that matter to us, in brief:
- **Contrast is the core rule:** prepare long, strike short, recover long. The strongest moments are rare and short against visual quiet. (Our clips agree: Hinokami's dark before the light, Fate's teal murk before the colour.)
- **Superhuman speed is a different grammar, not a faster run.** Don't raise the cadence past a point. Lengthen displacement, cut the number of readable contacts, and move from a treadmill to discrete bursts: launch, stretched transit, one or two recontacts, arrival.
- **Charged dashes in four phases:**
  1. Compression: the body goes almost still.
  2. Launch: the sharpest spacing; debris *opposite* the vector; the camera lags a few frames as if outrun.
  3. Travel: deliberately under-described.
  4. Arrival: a crisp pose, braking, a dust crescent, cloth overshoot.
- **The environment is the speedometer:** directional dust cones rather than radial bursts, scrape decals that outlast the particles, ground streaks.
- **Camera:** encode force direction. Short *directional* impulses, very little rotation, quick decay; avoid random noise shake. Keep the action core near the centre. Use lag as a designed beat, then recover framing at once.
- **Secondary motion:** lead, lag, snap, settle, with each material damped differently. (Ours already staggers scarf, hair and tails.)
- **Feet and root must agree;** sliding feet cheapen everything. (Our gait model already locks cadence to the stance.)
- **Impact is layered:** body, contact, camera, world, aftermath, all on one force vector. The brightest frame lands on the exact contact frame.
- **Trails:** fast rise, fast decay; keep the torso and face clear.
- **Deflects** (for combat later): the defender barely moves, the attacker pays the recoil, and all feedback converges on one contact point.
- **Useful process:** a 60 fps timing table (a perfect deflect is 0–4 frames of prep, 1–2 frames of correction and 1 frame of contact; a charged dash is 12–24 frames of compression and 1–3 frames of launch), a 17-point diagnostic checklist, a per-animation work packet, and an intensity-tier ladder (0 locomotion to 5 finisher).

**Where it disagrees with the user, and the user wins:**
- It says to keep impact frames rare and one frame long, and to keep baseline locomotion quiet with a stable camera. The user asked for *more* ink frames, *longer*, and a fun camera on everything.
- We keep the user's taste, but take the document's *hierarchy*: the biggest moments must still be the most extreme, so the ladder keeps its top rungs clear.

## Excalibur: the top Counter's reference (Fate/stay night UBW; the user's clip, "Total Sound Re-Design")

The user: "this is what I had in my mind when I wrote down god counter". That's the top rung of the Counter ladder, formerly "God Slayer"; LORE.md retired the name, and the new one is open. I studied 52 s (a 60 fps source) as frame sheets, cut times, spectrograms and a waveform.

**Structure (the pacing is the lesson):**
- **Slow, then fast, then strobing, then stillness.** Only five cuts in the first 20 s, the cuts speeding up at 23–26 s, a strobe at 38–39 s (a flash every 2–3 frames), then long, still, silent shots to the end.
1. **The command (0–4 s):** a single order; a red flash floods the frame.
2. **The ignition (4–9 s):** close-ups of the grip and face; the blade kindles gold, lighting her from below.
3. **The pillar (9–13 s):** a column of gold light erupts from the ground where she stands, bigger than her by orders of magnitude.
4. **The gathering (13–18 s):** calm and dark. The blade is a colossal shaft of light pointing at the sky, and motes of gold rise *from the ground toward it*, like fireflies. This is the charge, and it's beautiful rather than violent.
5. **The target (18–21 s):** the enemy, huge, on magenta.
6. **The name (21–23 s):** she raises the sword overhead and shouts the name.
7. **The release (23–35 s):** the swing and a gold whiteout. The beam tears through the enemy in inverted, overexposed colour (negative magenta and white frames), fire, and the core destroyed.
8. **The star (35–43 s):** a thin horizontal line of light with a ring, red ribbons spiralling, then an **extreme wide shot of the whole city at night: a four-pointed star cross on the horizon with concentric rings expanding**.
9. **The quiet (43–52 s):** the rings dissipate, the star fades, night, black.

**The sound** (read off the spectrogram):
- **Before the charge:** the lows are sucked out (the vacuum) and small tonal chirps hang.
- **The charge:** the full band returns with **a sustained shimmering chord** (about 900, 1300, 1600, 2000 and 2800 Hz), the sword singing, for almost four seconds over rumble.
- **The pillar:** a pitch dive (from about 900 Hz to 200 Hz) drops into a throbbing roar (pulses about every 0.2 s).
- **The beam:** a huge **flanged roar**, a crossing diagonal lattice from 500 Hz to 6 kHz. It's a comb filter sweeping up and down at once (our `flange`, massively scaled), with a low throb.
- **Before the star:** the highs drain away and a thin, high sine whistle hangs alone. A hard cut to near-silence, then the star lands on **a sustained chord, not a boom**, shimmering.
- **The end:** everything fades, highs first, into silence.
- **Levels:** heavily compressed and sustained, with no single giant peak. The power is in *duration and density*; the dips before each escalation are the punctuation.

**What it means for the top Counter** (a concept only; nothing is built):
1. **Charge = gathering.** The world goes dark and still. Motes of light rise from the ground (and from every parry you've stored) toward the blade, and the blade grows into a pillar that dwarfs the hero. The sound is the singing chord over rumble, with the vacuum first.
2. **The name:** a held pose, the blade raised, the camera close on the face.
3. **The release:** a whiteout, inverted-colour frames, the beam (a flanged roar), and the strobe.
4. **The star:** the camera cuts to an extreme wide shot of the whole area. A four-pointed star cross with expanding rings marks where the beam landed, carried by the shimmering chord.
5. **The quiet:** the rings fade, silence, and the world back to night. The damage numbers land in that silence.

## Tanjiro's fall (Demon Slayer)

The user's reference for the dive: a long fall onto a demon, where the wind grows louder and louder until his surroundings and feet ignite from the speed. It's the model for GDD 1.5–1.6: sound that rises with speed, fire that appears past a threshold, and an impact that pays it all off.

## The two songs for the ending (the user's files, 2026-09-25)

Studied as spectrograms and loudness envelopes (0.1–2 s windows); tempo is estimated from onset autocorrelation. The files stay in the user's uploads, and nothing is in the repo or the build until the rights question is answered (QUESTIONS 27).

**"Absolute Rage"** (2:57.7), for the last Counter:
- **0:00.5:** it starts at full level. There's no intro: from the first beat it sits around −12 dB RMS. That's why it feels like "THE END": there's no ramp, the world is already over.
- **0:00–0:33:** the opening figure, four phrases of about 8 s, each topped with a bright figure around 2–3.5 kHz. This is where the cue, the shaking hands and the first charge sit.
- **0:33–1:28:** development at a steady level, about 136 BPM (a beat every 0.44 s, a bar every 1.76 s). Thunder cracks can land on the beat.
- **1:28–1:31:** a thinning (down to about −24 dB). A natural place for the black hole: a beat where something is taken out and put in.
- **1:31–2:00:** the last build.
- **2:00.4–2:01.2:** **the song's own pre-hit silence**: about 0.8 s, down to −29 dB. It's the Fire Force cut before the slam, already written into the music. **The instant move belongs here.**
- **2:01.3:** the loudest section starts (about −9 dB RMS, denser in every band), exactly where the strike should land.
- **2:01–2:50:** about 50 s at full force, enough for the top of the planet turning to dust. Then a short fall to silence at 2:54.

**"I'll never stop loving you"** (4:48.6), for the walk and the memories:
- **0:00–1:05:** piano alone, quiet (about −25 dB), about 74 BPM. At 0:28 a high repeating figure joins (around 2 kHz).
- **1:05:** strings and body enter (about −17 dB).
- **2:04.8–2:07.4:** a rise into the big section (about −12 dB).
- **3:04–3:18:** a softer passage, a breath.
- **3:20–4:25:** heavy accents about every 6–8 s (3:20, 3:28, 3:36, 3:42, 3:48, …). Memory cuts can land on them.
- **4:26–4:40:** the peak, the loudest of the song (about −7 dB).
- **4:42:** **it ends like a door closing**, falling 40 dB in about a second. That's the cut to the monster's reveal and the vow.
- **The handoff:** this song slams shut at 4:42, and "Absolute Rage" opens at full level with no intro. Played back to back, the silence between them is the reveal.
- **Key and harmony** (chroma analysis): "Absolute Rage" is in D minor at about 136 BPM, mostly i, v and VI with a borrowed major V. Its climax lifts through chromatic mediants. "I'll never stop loving you" is in A minor at about 74 BPM, circling i, VI and v.
- **No rights (2026-09-25),** so these are references only. The originals written to the same shape are in `js/music.js`:
  - **Vow:** a new melody and arrangement, in A minor at 74 BPM, with the section turns at 1:05, 2:06, 3:05, 3:21, 4:26 and 4:42.
  - **The End:** new melodies, in D minor at 136 BPM, full from the first beat. A thinning at 1:26, the build, the silence at 1:59.1, the hit at 2:00.0, and the lift a semitone up at 2:14.
- **As settled** (LORE 24): the sorrow song covers the walk, the reveal and the auto-parried barrage. Its end at 4:42 is the hard prompt to Counter, and the hold runs for the length of "Absolute Rage".
  - That gives the barrage's parries 3:20–4:25 of heavy accents to land on, and the 4:26 peak.
  - In "Absolute Rage", the cutscene beats map onto the song: the cue and the shaking in 0:00–0:33, the charge and thunder on the beat to 1:28, the black hole at the 1:28 thinning, the build to 2:00, the move in the 2:00.4 silence, and the strike on the 2:01.3 hit.

## Zenitsu's Thunderclap and Flash (Demon Slayer S1 ep 12 and ep 17; the user's clips and stills, 2026-09-25)

Studied as frame sheets (1 fps overviews, and 3–6 fps around the strikes) and loudness envelopes.

- **The pose (the user's stills):** folded almost flat over a deep front knee, the rear leg long behind, head down. The right hand is on the hilt at the left hip, the left thumb on the guard, the blade still in its scabbard laid back along the hip. Asleep, eyes closed. A breath of steam before the move.
- **Ep 12 (one strike), the rhythm:**
  - About 2 s on a tight close-up of the hand and guard, a glow flaring where the blade leaves the scabbard: the anticipation has something to look at.
  - A wide shot, then one white frame.
  - Dust bursting, lightning crawling along the floor under it.
  - The enemy, still: it hasn't registered. A shocked face, a cyan flash across the neck, another white frame.
  - Wide: a dead-straight horizontal line of light from where he was to past the enemy. The head falls, dust rolls out along the line, lightning crawls it for about 1.3 s.
  - Close on him, low, the blade going home: a gold four-point star at the guard (the click).
- **Ep 12, the sound:** near silence during the close-up (−25 to −32 dB). The strike jumps about 20 dB (−9 dB), a 0.3 s dip (the lull), then a second, longer roar as the cut lands (−7 dB for 2 s).
- **Ep 17 (six-fold):**
  - White ink frames of the face.
  - Lightning erupting out of the ground around him as he charges.
  - Each strike a straight line of light, with a four-point star at every corner of the zigzag.
  - A cut through the air, and a silhouette against the full moon.
- **What we took** (GDD 6.2):
  - The Release's gather stance, and Thunderclap's.
  - The glint and near-silence before; the white beat.
  - Straight lines with stars at the corners; lightning on the floor and rolling dust.
  - The lull, then the roar; the click and gold star.
  - For the god variant (the user's idea of Zenitsu going up and down with lightning), the moon silhouette.

## The heroes from Alien X (2026-10-06, CS-208)

The user's references for both heroes' bodies: six images of Ben 10: Alien Force's **Alien X** and a **female Celestialsapien**. Alien X: concept art by Eric Canete, the final design by Glenn Wong, colour styling by Chris Hooten ([Ben 10 Wiki](https://ben10.fandom.com/wiki/Alien_X_(Classic))); "a black, blank humanoid with eyes, horns and a star-patterned skin" ([TV Tropes](https://tvtropes.org/pmwiki/pmwiki.php/Characters/Ben10OmnitrixAliensAlienForce)).

What makes them work, and what it means for us:
- **Matte black.** No shine anywhere; the form is told by the edge. Our latex gloss read as a mannequin ("Clyde just looks like a robot"): drop it.
- **A wide, hard rim on the lit side,** ending in tapered points, plus a few interior white curves that draw the anatomy (under the pecs, the inside of the leg, the forearm). Ours is a thin even rim. The interior curves are where our razor-thin streaks can run: the light lines *are* the anatomy lines.
- **Long and tapered, small heads on long necks,** about 8.5-9 heads tall. Limbs taper hard to slim wrists and ankles; feet and hands end in points. Him: all chest and lats over a narrow waist, long arms, big hands. Her: slender, a narrow waist, a modest bust, slim long legs (not heavy thighs), an elongated neck. (So the heroes' earlier complaint, "bizarrely small and rounded face", was the roundness, not the size.)
- **Tiny white star specks** across the body: the "little lights" idea, already in the reference. Open with the user: specks, streaks, or both.
- **Glowing almond eyes** in a blank face: our canon has eyes glowing red in combat mode and blue when hacked (PROJECT0 §2).
- **Measured, not guessed (2026-10-06, image 20, the female Celestialsapien front on; `dev/refs/alienx/20.spec.json` by eye off
  `dev/scenarios/ref-grid.js`, compared in `body-match.js --arg spec=...`):** as fractions of her height, crown to toe tip: the head
  13.5% crown to chin and 9.5% wide (not small: ours was 12%; "small heads" above was wrong for her), the neck 3.5-4.3% wide, the
  shoulders 21%, the bust 17% at 73.5%, the waist **10%** at 67%, the hips 20.6% just above the crotch at 56%, each knee 4.9% at
  **38%**, each calf 6.7%, each ankle 2.6% at 12.5%. Her thigh and shin are about Vee's length; her legs read long because she stands
  **on pointed feet**, a foot's length (12.5% of her height) below the ankle, and her torso is shorter. A heel is the version a person
  can stand on: it gets about a third of that; the rest is proportion (Try options "Vee's feet" and "Vee's body").
- **The AI turnarounds (2026-10-06, evening; the user: "I asked multiple AI models to help you understand the design better ... I don't
  know how useful it is"):** five sheets in `dev/refs/alienx/ai-*` (two of the six were the same file). Useful as **agreement across
  sheets**, not as measurements: every one draws the foot as a toe-less wedge with a **small heel** that runs straight on from the
  Achilles, a flat sole, a seamless ankle; the male neck **narrower than the jaw** with the trapezius starting part way up it (the pair
  sheet's; the male sheet's bull neck is the outlier); the female side profile with the chin forward of the throat; the back's spine
  line and shoulder blades. **Not trustworthy:** their proportions disagree with each other (the female sheet is a far heavier hourglass
  than the pair sheet's, both labelled 7.5 heads), and the three.js "blueprint" is invented: both shoulders at the same coordinates,
  "density" in metres, a 1.95 m figure with a 0.7 m chest. What they changed here: Clyde's neck slimmed and his trapezius lowered,
  Vee's heel shortened.

## Overwatch: Sojourn's slide, Shion and Hanzo (2026-10-06, night; CS-222, CS-223)

**Asked:** "I am playing overwatch and I love Sojourns boosted slide in air and on ground, I really want it badly in my actual gameplay for
Clyde too" (a note for his combat, CS-222); "if some future LLM release is giga smart to pull it off, I wish Vee looked exactly like
Overwatch's Shion and Clyde looked like Hanzo" (CS-223, parked).

**Sojourn's Power Slide:**
- Blizzard's text: "Ground slide that can cancel into a high jump". She slides the way she's moving with a speed boost; jumping out of it,
  at any point, throws her high (a jump late in the slide goes furthest).
- A 7 s cooldown now (the sources disagree on what it was before).
- She shoots through it: the Railgun and the Disruptor Shot work during the slide and the jump.
- Since the patch of 2026-06-30, **Dual Thrusters** (a perk until then) is in her base kit: "Power Slide gains an additional charge and its
  jump height shifts to lateral movement" (two slides, and the jump out of one goes long rather than high). The same patch: sliding into
  enemies knocks them into the air.
- **Not confirmed:** whether a slide can be started in the air. The user's "in air and on ground" may mean the long leap out of it, or the
  second charge used after the leap. Look in the game before designing.
- **For us:** the approved Apex slide (GDD 1.8: no timer, Source friction, a 2 s boost cooldown) stays for both heroes. Sojourn's is a
  different move: an ability on its own cooldown, a big fixed boost, a leap out of it that goes far, shooting all the way. It fits Clyde's
  gun-first kit (GDD 3.7b) as his own, built with his combat (CS-222).

**Shion** (Overwatch's 52nd hero, June 2026; her kit and ultimate: "Overwatch for Clyde", above, where her Satsuriku Spree became his Spree): an omnic, a robot, with a human-like face and white hair, a boss of the Hashimoto clan; a
clean white business suit, "bright red neon lights that run through the mechanical parts of her body", a scarlet motorcycle, dual pistols
and a cyber knife; Japanese cyberpunk, with an oni and geisha-mask twist.

**Hanzo:** the Shimada archer: a kimono-style top worn open on one side over the arm with his dragon tattoo (in Overwatch 2 a shirt under
it), hakama, his hair tied back, a beard; in Overwatch 2 older, greying; dragon spirits on his arrows.

**What it means for us:** both are Blizzard's characters and the game is public, so not copies; and Vee's design is final. The approach is
what carries: light that runs through the body's mechanical seams (Shion's; close to the circuit the user just approved on Clyde); one
strong asymmetry (Hanzo's open side); one signature piece each (her motorcycle, his bow). Parked for a later model.

Sources: [Overwatch: Sojourn](https://overwatch.blizzard.com/en-us/heroes/sojourn) · [Overwatch patch notes, June 2026](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2026/06/) · [Overwatch patch notes, August 2025](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2025/08/) · [TechRadar: Sojourn](https://www.techradar.com/how-to/overwatch-2-sojourn-guide-story-abilities-and-tips-on-how-to-get-better) · [IDC Games: Shion](https://idcgames.com/en/overwatch/news/shion,-the-new-cyberpunk-aesthetic-dps-hero,-arrives-in-overwatch-to-dominate-the-battlefield-2026-06-12-11-25-13253) · [PCGamesN: Shion](https://www.pcgamesn.com/overwatch/new-hero-shion) · [Wikipedia: Hanzo](https://en.wikipedia.org/wiki/Hanzo_(Overwatch)) · [Dexerto: the Overwatch 2 redesigns](https://www.dexerto.com/overwatch/overwatch-2-hero-design-changes-revealed-1579045)

## Sifu's hand-to-hand, against ours (2026-10-07, CS-222)

**Asked:** "hand to hand combat never feels great in action RPGs, never felt great in Naraka or Warframe. We gotta fully commit to Sifu, which is kinda impossible because we don't have the kinda animation expertise".
- Sloclap brought in a Pak Mei master, Benjamin Colussi, to choreograph Sifu's combat; his movements were motion-captured and then refined by animators, over 160 action motions in all. Moves change with the situation (contextual animation): attacks that slam enemies into walls, counters.
- **For us:** the feel is bought with choreography, motion capture and synced, situational animation, the three things code-built poses do worst. A blade reads through its arc, its trail and light (ours); a fist only through the body and the one it lands on. What carries over cheaply is the victim's side: big, physical, weight-driven reactions (CS-224).

Sources: [Unreal Engine: Old Boy, John Wick, Sifu: the design of a Pak Mei master](https://www.unrealengine.com/developer-interviews/old-boy-john-wick-sifu-the-design-of-a-pak-mei-master) · [EIP: Sloclap brought in a kung fu master to choreograph combat](https://eip.gg/sifu/news/sloclap-brought-in-a-kung-fu-master-to-choreograph-combat/)

## Clyde, the heavy: Doom Eternal, Modern Warfare 2019, Vanquish, Hulk, Max Payne 3, Sifu's room (2026-10-07, CS-222)

**Asked:** "a marraige between Modern Warfare 2019's gun play and feel, with Sifu's hand to hand combat mixed in and Apex's + Sojourns movement while having Hulks build ... if CLyde just could be esssentially DOom eternal, I'd be happy too". Each game read for where its feel comes from (GDD 3.7d has the design built from it).
- **Doom Eternal (id, Hugo Martin):** "The solution to all the problems is to be aggressive": ammo from the chainsaw, health from glory kills, armour from the flame belch, the Blood Punch from more glory kills; "speed chess" (split-second choices, enemies that force the weapon). The dash (in any of four ways) and the Super Shotgun's meathook close the gap; the loop costs no animation. Its finishers' successor (The Dark Ages: short, asynchronous) is in "Finishers that don't take the controller away" above.
- **Modern Warfare 2019 (Infinity Ward):** each weapon its own voice by its mechanism (gas piston, direct impingement, bolt), the shell's flight heard, "a nice thump to the chest" (Stephen Miller); two recording trips just for reflections; larger rounds knock bodies further, heavier rounds tear doors; tactical and empty reloads apart, weight in every animation (Mark Grigsby: "The devil's in the details"). What carries here: the sound, the light, the throw by calibre; its slow, aim-down-sights pace doesn't (Doom's pace wins).
- **Vanquish (PlatinumGames, Shinji Mikami):** the rocket-powered knee slide, shooting through it, boosting into or away from a fight, a melee out of it that kills most in one; jets on every limb were "a great excuse" for impossible motion. The third-person proof of thrusters plus guns.
- **The Incredible Hulk: Ultimate Destruction (2005):** a nearly fully interactive city, anything picked up, smashed or thrown; "weaponizing" (a car made into steel fists, a bus a shield); the feel of being the Hulk from the world giving way, not from his animation.
- **Max Payne 3 (Rockstar, NaturalMotion's Euphoria):** bodies react to the force, its direction and the part hit, in real time, so no two falls are alike: the victim's half of a hit made by simulation. Ours is a light version (bodies.js).
- **Sifu (Sloclap), the room:** bottles (fast, break on impact) and bricks (slower, thrown again and again) picked up and thrown to stagger or interrupt; tables and chairs thrown or used as shields; enemies slammed into walls, kicked down stairs, off ledges and through windows. All of it physics, so it carries; the choreography doesn't (round 6 above).

Sources: [Game Developer: Doom Eternal's aggressive resource management](https://gamedeveloper.com/design/the-aggressive-resource-management-of-i-doom-eternal-i-) · [Shacknews: Hell Razer, the making of Doom Eternal](https://www.shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=4) · [DoomWiki: Dash](https://doomwiki.org/wiki/Dash) · [Activision: MW2019, animation and authenticity](https://blog.activision.com/call-of-duty/2019-07/Modern-Warfare-Initial-Intel-Detailing-Advancements-in-Animation-and-Authenticity) · [Activision: MW2019, the weapon sounds](https://blog.activision.com/call-of-duty/2019-07/Modern-Warfare-Initial-Intel-Creating-an-Orchestra-of-Incredible-Audio-Effects-Weapon-Sounds-in-Call-of-Duty-Modern-Warfare) · [Giant Bomb: knee sliding](https://giantbomb.com/wiki/Concepts/Knee_Sliding) · [Wikipedia: Hulk: Ultimate Destruction](https://en.wikipedia.org/wiki/The_Incredible_Hulk:_Ultimate_Destruction) · [TechRadar: the technology of Max Payne 3](https://www.techradar.com/news/gaming/the-technology-of-max-payne-3-1082751) · [Ludo: Sifu's environmental interactions](https://www.ludo.guide/guide/sifu/environmental-interactions)

## Clyde, all shotgun: Doom Eternal's meat hook, Shotgun Cop Man, Downwell, the Force-A-Nature (2026-10-07, CS-222)

**Asked:** "let's replace his grapple hook for a shotgun meat cleaver just like Doom eternal"; "no double jump, no dashes for him, all movement is shotgun based". (The user's "meat cleaver" is the meat hook.)
- **Doom Eternal's meat hook** (the Super Shotgun's mod): an underslung grappling-hook launcher fired into demons, not the walls; you fly to them, to the shotgun's point-blank range; demons smaller than a Prowler are held in place, larger ones aren't stunned and can hit you on the way; a dash, a double jump or a knockback hit unhooks you; the momentum carries, so you can swing past a demon to reach somewhere out of reach, jumps and dashes reshaping the swing; it recharges (the Quick Hook upgrade speeds that up by 25%); its mastery sets the hooked demon on fire (armour drops when shot).
- **Shotgun Cop Man** (DeadToast, Devolver, 1 May 2025): exactly the ask: "you use your pistol and shotgun instead of jumping or dashing"; the recoil throws you away from where you aim; the shotgun fires three times before it needs reloading, each kill reloads one shell and landing reloads the rest; the pistol's smaller recoil keeps you in the air.
- **Downwell** (Ojiro Fumoto, 2015): the gunboots fire down and hold you up; they refill on landing: on the ground, on an enemy (the stomp) or on a breakable.
- **TF2's Force-A-Nature** (the Scout): fired in midair, its knockback throws you up and away from where you face (the force jump).
- **For Clyde:** each of these answers the same question, what gives the gun its shots back when the gun is how you move: kills (Shotgun Cop Man, Doom's chainsaw) or landing (Downwell, Shotgun Cop Man). He keeps his reload (the gold reload), so kills.

Sources: [DoomWiki: Super shotgun (Doom Eternal)](https://doomwiki.org/wiki/Super_shotgun_(Doom_Eternal)) · [Gamer Journalist: Doom Eternal weapon mods](https://gamerjournalist.com/doom-eternal-weapon-mods-guide/) · [Stevivor: id Software on the Slayer 2.0](https://stevivor.com/features/interviews/id-software-on-the-slayer-2-0-in-doom-eternal) · [PCGamesN: Doom Eternal weapons](https://www.pcgamesn.com/doom-eternal/weapons) · [Nintendo Life: Shotgun Cop Man review](https://www.nintendolife.com/reviews/switch-eshop/shotgun-cop-man) · [Gematsu: Shotgun Cop Man announced](https://www.gematsu.com/2025/02/devolver-digital-and-deadtoast-entertainment-announce-side-scrolling-precision-platformer-shotgun-cop-man-for-switch-pc) · [TV Tropes: Downwell](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Downwell) · [TF2 Wiki: Jump](https://wiki.tf2.com/wiki/Jump) · [StrategyWiki: TF2 Scout](https://strategywiki.org/wiki/Team_Fortress_2/Scout)

## The solar system as it is, for the title (2026-10-07, CS-202)

- **The helix videos are right in kind, exaggerated in time.** The Sun moves ~230 km/s around the galaxy (~246 km/s with its own motion, toward Cygnus); the planets' plane is tilted ~60° to that heading (not 90°, as the "vortex" videos have it). In one Earth year the Sun covers ~48 AU, so Earth's real path is a nearly straight line with a 1 AU wobble ([Universe Today on Rhys Taylor's correction](https://www.universetoday.com/articles/is-the-solar-system-really-a-vortex)). Worked out here from the IAU galactic frame: the galactic centre at ecliptic latitude -5.5°, the galactic pole at +29.8°, the heading at +60.6°.
- **Positions in 7755:** JPL's approximate Keplerian elements run forward (mean longitude, perihelion and node carried on; a, e, I held). Pluto: 42.4 AU, ecliptic longitude ~341°. Checked: the same code gives Pluto's sub-solar latitude as +51° for 2015, matching New Horizons.
- **Pluto:** sunlight about 1/1000 of Earth's; noon matches Earth ~10 minutes after sunset ([NASA Pluto Time](https://solarsystem.nasa.gov/plutotime), [Sky & Telescope](https://skyandtelescope.org/astronomy-news/pluto-time-061620155/)). Surface pressure ~10 microbar, gravity 0.62 m/s², day 6.39 Earth days ([NASA fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html)). Sputnik Planitia lies near the anti-Charon point, so Charon never rises over it ([Wikipedia](https://en.wikipedia.org/wiki/Sputnik_Planitia)). Pole: IAU RA 132.99°, Dec -6.16°. What this means for the story: QUESTIONS 152.


## Cyberpunk 2077's HUD (CS-202, 2026-10-07: "I like Cyberpunk 2077 UI the most")

- **It's an implant's projection.** The HUD is drawn as if cast onto the Kiroshi optics (the eye implants): chromatic aberration and ghosting on every element, the offset growing with distance from the screen's centre, so it reads as light on a lens, not stickers on the screen ([dotesports](https://dotesports.com/cyberpunk/news/cyberpunk-2077-hud-feature-looks-like-a-glitch-on-ultrawide-monitor)).
- **Mostly text, one hue.** An off-red, low-fi palette with cyan for accents and alerts; thick square fonts and circuitry-like shapes from 80s computing ([hudsandguis](https://www.hudsandguis.com/home/2019/cyberpunk-2077), [interfaceingame](https://interfaceingame.com/articles/cyberpunk-2077-ux-ui-critique)).
- **Layout:** health as a segmented bar top left with the level; the map and objective top right; quickhacks and RAM bottom left; weapon and ammo bottom right; enemy bars and scan brackets over the world; notifications slide in with a glitch.
- **Built from one framework** that also draws the city's billboards and screens ([GDC Showcase 2023, Arkadiusz Antonik](https://expo.gdconline.com/news/learn-how-cyberpunk-2077-built-its-impressive-ui-gdc-showcase-session)).
- **For us:** Project_0's canon already has it: everyone's neural implant, and **combat mode glows red** (a hacked one glitches to blue). So the HUD can be Vee's and Clyde's implant in combat mode: red, projected, aberrated toward the edges, a hacked flicker of blue when something's wrong. Round 1's "A the implant" (2026-10-07) was rejected as a look, so the risk is in the look, not the idea.

## Anime high-speed runs, for Vee's charged sprint (2026-10-08, CS-207, FB-462)

The user: "I want more cooler poses, like naruto run or something similar from Demon slayer at high speed, whatever anime characters do at high speed running." No frame-by-frame breakdown of either exists online; what there is:
- **The Naruto run:** the torso pitched far forward, both arms trailing straight back, the head up. Read as speed itself; explained in-universe as less drag and a harder target, and by animators as a simple pose that's cheap across many frames ([AnimeNation, "Why do anime characters run without moving their arms?"](https://animenation.net/blog/?p=1193); [Sportskeeda on the physics](https://www.sportskeeda.com/anime/why-naruto-run-arms-back-the-physics-behind-it-explained); [Know Your Meme](https://knowyourmeme.com/memes/naruto-run): the run predates Naruto, the show made it famous).
- **Demon Slayer, Zenitsu's Thunder Breathing, First Form (Thunderclap and Flash):** a dash from a low crouch into one draw-cut, first in episode 12; the pose is the iaijutsu stance carried at speed, a hand on the hilt at the hip (fan summaries only: [one](https://stripe.jhu.edu/news/zenitsus-electrifying-thunderclap-and-flash-learn-the-secrets-of-godspeed)); the reference to watch is the episode.
- What we took: the cadence sells the speed (the user: "I like her accelerated steps"), so both keep her fast steps; Naruto's trailing arms and blade; Thunderclap's crouch with both hands at the hilt and feet barely leaving the ground; afterimages at top speed (Settings → motion effects scales them).

**The references (2026-10-08, afternoon; FB-472: "Still not a fan of Vee's pose during any of the new extreme sprint, here's some references").** Three images: an anime girl sprinting, seen from the side, with "pro tips" marked on the torso and hair, the rear leg and the push-off foot; a boy sprinting straight at the camera with speed lines; a woman sprinting, seen from the side (a stock illustration). What all three share, read off them: the torso pitched 30-40° forward in one line of action from the rear foot to the head, the head up and the eyes ahead; the rear leg straight behind with the toe pushing off (the stock one's leg ~45° behind the hip, the anime one's a little less); the lead knee driven high and forward, the thigh about level; the arms bent at the elbow, about 90°, pumping straight front and back opposite the legs, the front fist at chin height, the back elbow high behind the shoulder; the hands open or loosely closed; hair and skirt streaming straight back; dust kicked off the push-off foot (the "pro tip 3"). None of the three is a Naruto run; none crouches. What was built from them (anims.js procRush, 'sprint' and 'blade'; the gait table's rush rows): the lean 36°, the stance set back under the hips so the planted leg leaves straight at 33° behind, the lead thigh level (89°) at its highest, the elbows at 80-100°, the front fist 10 cm below the neck, the back elbow turned up behind the shoulder, the toes pointed behind and flat ahead, the pelvis dropping on the swinging side, dust off the push-off foot, afterimages at speed; her fast steps kept (9.8 a second at 17 m/s, 12 at 26, under gaitRate's cap). Measured by `dev/scenarios/vee-rush.js` (pushLegDeg, kneeDeg, elbowDeg, handUp), the x-ray sheet `dev/shots/vee_rush.png`.

## The Attack on Titan games' ODM gear, for Vee's hook (2026-10-10, CS-186, FB-566)

The user, 2026-10-10: "do your research in extreme depth with the aot grapple hook, I have very high hopes for Vee's grapple hook". The
full report, with every source marked verified or not: `docs/refs/vee/aot-grapple-research.md`. In short:
- **Three physics models hide behind "ODM":** pull (Koei Tecmo's games, Titanfall, our Pathfinder grapple), pendulum (Spider-Man: Insomniac's
  GDC 2019 talk lists ~8 hidden assists: a pivot that moves and rises, a swing floor, upswing gravity tuned), and **orbit**, the fan game's
  secret (Attack on Titan Tribute Game, read in its decompiled and open-source code): with gas held, speed is never lost, only turned, the
  velocity set ~88° from the line each tick at |v| + a little; reeling in aims it at the anchor; nape damage 10 × closing speed, only from
  within 70° of behind. Its "Levi" skill is the user's catch: a fast hook, an impulse into the target, a spin cut.
- **Koei Tecmo (official manual):** holding the wire button re-fires it by itself (travel without aiming); a strike fails too close or too
  slow; a boost just before it adds damage; reviewers loved the feel, hated the camera in tight streets, the refill pauses and the repetition.
- **The anime:** S3 ep. 2 "Pain": Levi hooks one of Kenny's men, uses him as a shield, cuts the others down before they reload.
- **Our problems:** the playground tops out at 5.2 m (a swing needs height; the levels' towers are good); Spider-Man's camera turns by
  itself, which rule 5 forbids (FOV, roll, follow distance and screen position instead).
- **Proposals:** B "Wings" (the orbit, one line; the first pick), C "Flight" (hold to travel, an assisted pendulum, two lines), D "Hunt"
  (lock-on circling, one button on touch), and the catch cut as Levi's pass (a separate row). Today's grapple stays (approved).
- **2026-10-29, the stills, for the flight's pose (HQ's gate on 0942e1a3: "Judge them against the stills ... Imai's ODM shots; Levi's spin,
  the Beast Titan fight"):** three of Imai's cuts from Sakugabooru, kept in dev/refs/vee/aot-odm-imai/ with a contact sheet each: the Kenny
  squad chase (S3 ep. 2, [post 52967](https://www.sakugabooru.com/post/show/52967), [52969](https://www.sakugabooru.com/post/show/52969)) and
  an Imai cut of Levi against the Beast Titan ([post 297290](https://www.sakugabooru.com/post/show/297290)). What they show: a rider on the wires
  hangs from the hips with the legs together and nearly straight, the body along the line rather than under it, the arms back and low with the
  weapons; Levi's drill out of the smoke is flat along his wire with the **knees tucked up**, both arms out with the blades reversed, the body
  spinning about the line (a spiral of smoke drawn round him). Built from it: the flight's body from the speed and the wires (hook.js
  Hook.pose), the drill's tucked knees (beast_drill_v.jpg).
- **2026-10-28, the build (CS-186, HQ's brief: "two anchors fired at surfaces, the swing around them, gas boosts, reeling in, releasing the
  wire and keeping momentum"):** the sources re-read before building. The fan game's 2014 guide ([dnaniel213](https://dnaniel213.blogspot.com/2014/09/the-complete-guide-to-attack-on-titan.html)):
  Q and E fire one hook each "at the crosshair's direction", Space both at once and reels in; the scroll wheel reels; gas held is "roughly
  twice" the speed; it calls the gear "a pendulum", and too much gas turns a turn into "a pendulum loop" round a neck; keep one hook back
  as a spare. Koei's games ([Steam thread](https://steamcommunity.com/app/449800/discussions/0/350542145698762606), [Gamertweak, AoT2](https://gamertweak.com/how-to-kill-a-titan-in-attack-of-the-titan-2-final-battle/amp/),
  [Primagames](https://primagames.com/tips/attack-titan-game-find-best-3d-maneuver-gear)): anchor, circle, charge in and strike before
  contact, a boost adds damage; the gear rated by reel speed, anchor range and strength; low gas disables boosting and the second anchor.
  **What B takes:** both wires on one key (the fan game's Space, Koei's one button: a phone has one thumb for it), fanned either side of
  the aim so two lines read; held = on the wires (both games); the fan game's orbit on gas held (Space, the jump key: in the air it was
  the double jump only); reel on the stick (toward the anchor in, away out), not a scroll wheel a phone hasn't got; Shift a burst of gas
  (Koei's boost); a 3 s tank refilled on any surface (Koei's refill pauses were the most hated thing in its reviews); the release keeps
  everything. **Levi's pass** from the fan game's Levi skill (hook, an impulse into the target, the spin) and the scene (S3 ep. 2: he hooks
  a man, rides the line in, cuts through): attack on a wire in an enemy rides it in at 34 m/s at least and spins through, today's spin cut
  as its body (the reverse-grip drill pose is the animation lane's: veemove.js). Not taken: Koei's lock-on and anchor meter (D), the
  Spider-Man camera (rule 5), a separate key per hook (Q is the ability wheel, E the Counter).

## The ink phrase: @yablochyizombie's bird, and the tricks around it (2026-10-12, FB-597 to 599)

- **The source:** https://x.com/i/status/2105025570975138209 (a 3.4 s loop, 82 frames at 24 fps; `docs/refs/x/`). A bird puts its
  foot down on a wire. The user: "it's a simple bird putting his foot down, but the way it's animated is soo cool"; then "understand
  the idea beneath it and what makes it look so cool and other similar tricks".
- **Frame by frame:** heavy ink scribbles draw the head in (0.2 s) · thin boiling pencil while the foot rises at the lens (1.2 s) ·
  the paper drains white to black in six steps (0.25 s) · six frames of inverted brush chunks, each a new drawing (0.25 s) · the claw
  glowing on a grid of wires, its hue stepping through the whole rainbow a frame at a time (0.4 s) · the light collapsing into one
  thin electric wire with a spark at the contact (0.15 s) · back to paper, a thick line thinning frame by frame to pencil (0.8 s).
- **What makes it work:** (1) an ordinary act told as one phrase in order, not everything at once: calm, a total break, calm again,
  about one second of event in 3.4 (contrast, not size); (2) for a few frames the picture stops being a picture (abstraction at the
  peak: the eye fills in the force); (3) the light leaves before the hit (anticipation by value, our parry's lights out); (4) every
  frame a new drawing at the peak (no tweening: crackle reads as energy); (5) a stepped colour cycle with a white-hot core keeps the
  hit ringing after it; (6) the energy collapses to the point of contact (a line, a spark); (7) the settle is authored as carefully as
  the hit (line weight thinning: energy decaying).
- **The same family elsewhere:** impact frames and inverted frames (the Kanada school; Jujutsu Kaisen, Chainsaw Man, Mob Psycho 100);
  Kanada light (flat geometric flash shapes); Into the Spider-Verse (held frames, Kirby krackle, misregistered colour, line effects
  drawn over 3D); fighting games' super flash (the background dropped to black or one colour for a beat, Street Fighter, Guilty
  Gear Strive's counter hit); hit-stop with the victim shaking (Smash, Street Fighter); the screen split along the cut (Metal Gear
  Rising, Zenless Zone Zero); afterimages and echo outlines; Sekiro's and Okami's ink splashes. **Ours already has much of it:** the
  ink and colour frames, the cut, drop and ring shapes, spatter, the world split, the shockwave, light shafts, the Kagura's black card
  with one line of light (point 6 exactly), the Star's strobe.
- **What we lacked:** the order (our big moments fire every layer in the same frame), the frame-by-frame crackle, the colour ring and
  the authored settle. **Built** behind a flag (pause → Try options → Ink phrase, `FX.phrase`): a BREAK (three 42 ms frames, each a new
  drawing: the world black, the bodies in the moment's colour, then white, then a deeper hue; dry-brush chunks thrown along the blow,
  white-hot only near the contact), a RING (the bright things step through the moment's colour, its neighbours and white-hot, 42 ms a
  step, with a hot core), a WIRE (one line of light through the contact on the ground) and an ECHO (the body's outline left behind).
  Kept dark: no paper (the user: "Paper white on a very dark lit game isn't a great call"); colours are each moment's own (the
  Counter forms' colours, the jump's gold, the sprint's ice, a hot dive's ember).
- **Only extreme moments** ("Ink impact frames on flow moves" is REJECTED): a Counter's biggest hit (the Release collecting 12+ Weight;
  the Kagura's crash, the Thunderclap's landing and the Star's strike at level 3 and up), a dive or Clyde's meteor that costs health
  (over 35 m/s), a jump or sprint charged past the strain's ceiling. A launch gets no break (you need to see where you're going). At
  most one break a second; Flashes under half turns the break and the ring off; Ink frames off turns the break off. In co-op the
  partner sees the wire and the echo, never your screen effects.

## Graphics menus, and workers, a service worker and WebGPU for us (2026-10-12, CS-139, FB-629, FB-631)

**The Last of Us Part I on PC** (the user: "match the last of us levels of configurations with A|B preivews"): a VRAM meter at the
top of the Graphics menu (an estimate; patch 1.0.2.0 corrected its readings), presets, and dozens of per-category settings
(textures per category, LOD per category, shadows by light type, effects density, volumetrics, post), each with a description and
a preview of what it changes (the previews from memory: the sources found don't show them). Sources:
[Steam, the VRAM meter](https://steamcommunity.com/app/1888930/discussions/0/4141690215241981458),
[DSOGaming, patch 1.0.2.0](https://www.dsogaming.com/patches/the-last-of-us-part-i-update-1-0-2-0-released-promises-to-reduce-cpu-usage-full-patch-notes/),
[TechSpot's benchmark](https://www.techspot.com/review/2656-the-last-of-us-gpu-benchmark/).
**For us:** their meter answers "will it fit"; our limit is time, not memory, so the bar is **milliseconds**: each option shows its
measured cost on this machine (a benchmark fight fills the numbers), and an A/B preview (the same frozen frame, both values, a
wipe between them). Only settings that change something (we have no shadow maps: no Shadows row).

**What a browser lets us use, against what we measured** (the CPU spends 7.5 to 10 ms a frame on an M4: the loft 2 to 4, the scene's
submission 3 to 4, the HUD 1.2 to 1.9; the simulation under 1):
- **A service worker:** loading and offline only (the game from the cache, instant reloads, the PWA offline on the phone); no frames.
  Its risk is a stale build (a push is a deploy the user plays): it must take a new build on the next load.
- **Web workers:** could take the loft and cloth (the biggest CPU cost, doubled in co-op), and the HUD through an OffscreenCanvas
  (Safari 16.4+). Shared memory needs cross-origin isolation (COOP/COEP headers: fine on Vercel and in the Electron shell, but every
  subresource must be same-origin or opt in); without it, arrays are posted each frame and the body arrives a frame late (a blade a
  frame ahead of its arm). The whole renderer in a worker is a rewrite: our singletons share state with input, sound and the DOM.
  Sources: [web.dev, OffscreenCanvas](https://web.dev/articles/offscreen-canvas),
  [ITNEXT, rendering in workers](https://itnext.io/rendering-3d-offscreen-getting-max-performance-using-canvas-workers-88c207cbcdc2),
  [cross-origin isolation](https://developer.chrome.com/docs/extensions/mv3/cross-origin-isolation).
- **WebGPU:** on by default in Safari on iOS 26 and macOS 26, and in Chrome. three.js's WebGPURenderer needs node materials (TSL):
  every ShaderMaterial we have (the ink, the clothes, FX, the post) rewritten; the GLSL to TSL transpiler is partial. The gains:
  render bundles (cheaper submission) and compute shaders (the loft, cloth and particles on the GPU). With ~130 draw calls the
  submission win is a few ms; compute is the big one. The rewrite risks every approved look. Sources:
  [web.dev, WebGPU in all major browsers](https://web.dev/blog/webgpu-supported-major-browsers),
  [WebGPU in iOS 26](https://appdevelopermagazine.com/webgpu-in-ios-26/),
  [three.js Transpiler](https://threejs.org/docs/pages/Transpiler.html),
  [three.js forum, WebGL2 or WebGPU](https://discourse.threejs.org/t/whats-going-on-with-webgl2-webgpu/13115).
- **The order this gives:** first what costs nothing in risk (garbage, the town's culling, the HUD, the shader burn, the submission),
  then the loft (made cheaper in place, then a worker if it still costs), WebGPU last as a measured spike (one ink material ported,
  its frame time compared) before any commitment.


## Supplemental pose springs (2026-10-13, CS-234)

Implementation references: Daniel Holden's [Spring-It-On](https://theorangeduck.com/page/spring-roll-call) for the exact critically damped spring update, and [Inertialization transition cost](https://theorangeduck.com/page/inertialization-transition-cost) for thinking about continuity of motion at a transition. Our existing authored evaluator already carries clip velocity; this experiment adds bounded support/load offsets and force response on a separate visual pose, not a replacement evaluator. A transition must not carry the same force twice. The step-size and transition regression checks are in `dev/checks.js`; no claim of motion matching or a full physical character simulation.

## Phone controls: Genshin Impact and Zenless Zone Zero, PUBG Mobile, Fortnite and Call of Duty Mobile (2026-10-13, night, CS-119, FB-708)

The user: "use PUBG/Fortnite mobile and Genshin's control scheme as your standard. Ditch both Classic and Modern ... Just recreate" them.
Researched before building (two research passes; most sources are guides from 2019 to 2024, no source gives button sizes in pixels).

**Genshin Impact** ([GameWith](https://gamewith.net/genshin-impact/article/show/40478), [TouchTapPlay](https://www.touchtapplay.com/genshin-impact-mobile-controls-and-settings/),
[GuruGamer on gliding](https://gurugamer.com/mobile-games/how-to-glide-upwards-in-genshin-impact-19085/amp), [BlueStacks on climbing](https://www.bluestacks.com/blog/game-guides/genshin-impact/gi-exploration-guide-en.html)):
a fixed stick on the left; Normal Attack in the bottom-right (tap: the combo; hold: the charged attack); the Elemental Skill to its left
(tap or hold), the Burst further left, its energy shown on the button and glowing when ready; Sprint in the corner (a press at the right
moment dodges); Jump on the right edge (pressed again in the air: the glider); the party's portraits on the right edge, a tap swaps (a
portrait whose burst is ready glows); attack in the air from height is the plunge; climbing is walking into a wall; a second finger turns
the camera. A critique after launch wanted a floating stick ([Destructoid](https://vip-develop.destructoid.com/?p=260491)).
**Zenless Zone Zero** ([GamesFuze](https://gamesfuze.com/guides/complete-combat-guide-for-zenless-zone-zero/), [HostedGG](https://hostedgg.com/blog/zenless-zone-zero-assist-dodge-parry-guide),
[Siliconera](https://www.siliconera.com/hoyoverse-explains-how-zenless-zone-zero-combat-gameplay-works/)): the buttons in a bottom-right
cluster; the perfect dodge in the last ~0.2 s before contact; a flash of colour on the thing that answers (yellow: swap in for the parry
assist; red: dodge); the ultimate gated by a meter on its button.
**PUBG Mobile** ([PocketGamer](https://www.pocketgamer.com/pubg-mobile/pubg-mobile-cheats-and-tips-everything-you-need-to-adjust-to-mobile-pubg/),
[Gfinity](https://www.gfinityesports.com/article/pubg-mobile-how-to-lean-leaning-guide-tutorial-player-unknowns-battlegrounds), [GuruGamer](https://gurugamer.com/mobile-games/firing-modes-in-pubg-and-how-to-use-them-6346/amp)):
the stick on the left; a fire button on the right edge, and a second one on the left ("pretty much essential when aiming"); aim with the
right thumb's drag; at a full push a lock appears over the stick, drag onto it and lift, and the run keeps going (the sprint lock); the
free-look eye; drag, resize, transparency and three saved layouts in the editor.
**Fortnite** ([Epic, touch controls](https://dev.epicgames.com/documentation/en-us/fortnite/developer-customizable-touchscreen-controls-in-fortnite),
[accessible.games on its HUD tool](https://accessible.games/accessible-player-experiences/access-patterns/personal-interface/)): Auto Fire,
Tap Anywhere or a dedicated button; touch area and icon size set apart; Combat and Build layouts; never hide a control the game needs.
**Call of Duty Mobile** ([Activision](https://blog.activision.com/call-of-duty/2019-10/Getting-a-Grip-on-the-Call-of-Duty-Mobile-Controls),
[Outsider Gaming](https://outsidergaming.com/call-of-duty-mobile-complete-controls-guide/)): Simple (auto-fire) or Advanced; the
bottom-right kneel button slides when tapped at a sprint and goes prone when held; the jump button mantles by a ledge; a full push sprints.

**What we built from it** (js/touch.js; the user's "respectively" read as the shooter for Clyde and the action game for Vee, and either
scheme can be picked for either hero in Settings → Touch): ACTION for Vee (the thumb's arc: Parry in the corner, the biggest, since
our core is the parry; Attack beside it, tap or hold, in the air the air string or the plunge; Dash the sprint and the dodge; Jump;
Crouch its own button, held in the air the dive; Hook; the Counter wearing the Weight as the burst's ring, glowing when it's affordable;
the Ability); SHOOTER for Clyde (a big Fire where the aiming thumb is, a second Fire on the left by the stick, Crouch in the corner
(CoD's kneel: at a sprint a slide, held in the air his meteor), Jump on the edge, Reload by the fire, Blast, Kick, the Meathook, the
Counter, the Ability). Both: a floating stick, full tilt sprints, PUBG's sprint lock, a drag anywhere else is the camera (it never turns
by itself: rule 5), a tap on an enemy locks on, Genshin's swap portrait in the Playground, climbing by walking into walls; no context
button and no auto-play (Modern's auto combo, auto Counter, wider parry and the camera that followed were rejected with it). Left for
later, if asked: auto-fire as an option for Clyde (Fortnite's default for newcomers), ZZZ's coloured flash on the button that answers.

## The web swing: Insomniac's Spider-Man, for the phone's grapple (2026-10-13, night, CS-119, FB-685)

The user: "its supposed to auto aim me to the ideal point always to get me a full spiderman swing". Insomniac hasn't published its anchor
logic (the GDC 2019 talk "Concrete Jungle Gym" is behind a login); what's public: holding the trigger, the game "looks for an object
nearby to shoot a web at" ([Game Developer](https://gamedeveloper.com/design/making-insomniac-s-i-spider-man-i-do-what-a-spider-can));
the engine "maps the whole building", and the point comes from the heading, the steering and the buildings round you
([The Ringer](https://www.theringer.com/2018/9/24/video-games/marvels-spider-man-swing-success)); webs attach to buildings, never the sky
([PlayStation Blog](https://blog.playstation.com/?p=191925)); near the street the web shortens, facades push you out, no input bends the
arc to a straight line ([Game Developer's analysis](https://www.gamedeveloper.com/design/marvel-s-spider-man-design-analysis)); players
"don't need to time when the web sticks" but do time the release ([NME](https://www.nme.com/features/how-the-web-swinging-of-marvels-spider-man-makes-its-superhero-fantasy-soar-3287136)).
Spider-Man 2: a steering assist and a launch boost ([GamingBolt](https://gamingbolt.com/marvels-spider-man-2-developer-confirms-fall-damage-and-swing-steering-assist-settings),
[EGMNow](https://egmnow.com/marvels-spider-man-2-with-great-power-comes-way-faster-swinging/)). A devlog that weighed auto-picking the
point ([Shutdown](https://thesenate2002.itch.io/shutdown/devlog/503831/grapple-hook-swing-optimal-attach-point)).

**What we built** (js/movement.js `swingAnchor`, `stateSwing`; the desktop's Pathfinder hook on X untouched, approved): hold Hook on a
phone. The anchor is the game's: every rooftop edge in reach (World's 8 m bands, the high boxes only), the heading and a little either
side of it tried so the line you swing along passes the building instead of running into it (a pendulum goes under its anchor: the first
build swung Vee into the tower), scored by how far ahead, how high, how far to the side; the rope keeps its length (no reel) and is
shortened so the arc clears the street (from a roof, the bite hauls you up to it first). Gravity carries you through the bottom, each
drop adds a little speed up to ~30 m/s, the stick steers, and letting go keeps every bit of it (rising, a little lift). Held through the
arc's forward end, it lets go and bites the next rooftop by itself, and held off the rope (a wall run, a jump, back on a roof) it looks
again every 0.2 s: in Tombaugh, held from Chapel Square, four rooftops in a row, 106 m. No charges for the swing: the hold is its cost.

## Settings that show what they do: The Last of Us Part I on PC, and the menus around it (2026-10-14, CS-139, FB-691)

The user, 2026-10-13: "There's an image and it takes real time effects of your settings, the picture selected to show per setting must be
tailor made for that setting ... I keep asking you, please do proper research into the last of us's remake settings on PC" (the entry of
2026-10-12, "Graphics menus", had said the previews were "from memory: the sources found don't show them", and built an A/B wipe from that).

- **The Last of Us Part I, PC (2023):** "Clicking on each option gives you a comparison image on the right" ([GamingBolt](https://gamingbolt.com/the-last-of-us-part-1-pc-graphics-analysis-what-is-going-on-with-the-pc-port));
  options explained "in text and pictures" ([PCGH](https://www.pcgameshardware.de/The-Last-of-Us-Part-1-Spiel-73749/Specials/CPU-und-GPU-Benchmarks-Technik-Test-Check-1423635/)).
  Patch 1.0.4.0 "Added descriptions in the Graphics menus to better explain when certain settings may affect another" and made the VRAM bar
  at the top of the menu read true ([mobiflip, quoting Naughty Dog](https://www.mobiflip.de/?p=436721)); each option says which hardware it
  costs and how much ([Magnetic](https://magneticmag.com/2023/04/the-last-of-us-part-1-pc-review-a-disasterpiece-of-a-masterpiece/)).
  Whether the pictures are stills or live renders, no source says.
- **Ghost of Tsushima, PC:** the change shown "on the fly" in one fixed scene behind the menu ([GamingBolt](https://gamingbolt.com/ghost-of-tsushima-pc-vs-ps5-graphics-comparison-performance-visual-parameters-and-more)).
  **Ratchet & Clank: Rift Apart, PC:** changes "in real-time" ([GamingBolt](https://gamingbolt.com/ratchet-and-clank-rift-apart-pc-vs-ps5-improvements-performance-and-more)),
  but in a separate menu, which a review faulted for the back-and-forth ([Player2](https://www.player2.net.au/2023/08/ratchet-clank-rift-apart-pc-review-amazing-adventure-acceptable-port/)).
  **Resident Evil 2 (2019):** a picture and a cost bar per setting, applied without a restart ([Kotaku](https://kotaku.com/resident-evil-2-remake-on-pc-has-a-fantastic-graphics-m-1832085885)).
  **Digital Foundry** asks for "visually responsive graphical options" and faulted Redfall for "no preview screens showcasing how changing the
  options affect the game's visual quality" ([Wccftech, quoting DF](https://wccftech.com/redfall-is-yet-another-poor-pc-port-according-to-digital-foundrys-analysis/amp/)).
- **Corrected:** The Last of Us Part II's accessibility menu doesn't play a video per option (the videos are on the PlayStation Blog's post).

**What we built** (js/preview.js, js/shell.js): beside the list, on the same screen (The Last of Us's placement), a window into the game
itself: a hole cut in the menu, the camera aimed so the hero sits in it, framed for the window, and drawn by the game's own renderer with
every setting as it is (Ghost's live change). Each row has its own shot and its own moment, looped: the parry for the darkness, the flashes,
the ink frames; a cut landing for the damage numbers, the hit-stop, the shake, the zoom blur; the roof cracking for the marks; the lamp in the
rain; the game's own camera for the field of view and the camera's distance; a close-up for the antialiasing, the lines on the heroes and the
cloth. The rows you hear play a parry; the ones that change how it runs say so in words. Graphics keeps its measured cost per option
(Measure every option: The Last of Us's and RE2's cost per option, in milliseconds, since our limit is time, not memory). The A/B wipe went
(and with it a stall: every graphics change re-rendered ~90 frames to build it). On a phone, the sections are tabs along the top and the
preview sits beside the list. Not built: a picture for the title when no fight is paused (it films the hero the title stands in front of).

## Grey's reel: the ronin with Salvador Avila's 2D effects, and the hold (2026-10-14, FB-733)

- **The source:** https://x.com/A_Grey_Person/status/2110130711399448689, a 3D animator's 63 s highlight reel (24 fps; `docs/refs/x/`,
  the key frames in `agreyperson-2110130711399448689-keys.png`). About ten pieces: a Ganondorf-like ronin with a katana, its 2D effects by
  Salvador Avila (0 to 8.5 s, the one for us), Sonic, Rollin' Rascal (Curiomatic), a parkour course (Coloso), Marvel Animation (Stellar), a
  dialogue scene, Shadow, Mega Man, Break the Night (aucritas), Samus against a boss. The user: "yet another excellent little clip to study".
- **The ronin, frame by frame** (on a flat grey stage, so the 2D effects carry everything): a purple-lightning strike, its shards gone in 5
  frames · a sweep: **one frame where the blade is a solid black-and-white crescent**, then 2 frames of yellow shards along the cut and thin
  white wind arcs · **then he holds the follow-through for about 14 frames (0.6 s) while the dummy keeps flying at full speed** · a dash
  with flat cel dust puffs, an uppercut (one crescent frame again), another hold · an air string, a hit every 5 to 6 frames, ending on one
  big yellow crescent burst · a dive: a single white streak, then a crash of flat two-tone dust clouds and black and white chunks that
  hang for a second · the finisher: a low close-up, the blade drawn slowly while purple lightning crawls along it (0.9 s), one white
  slash across the frame, black with a red star, white with his black silhouette and a red sigil, **ten frames of red brush strokes
  filling the screen, which tear away to reveal him already in the after-pose** · a second charge where **the grey world dims to near
  black while he crouches**, then a thrust: manga focus lines, a purple cross star on black, white, and back wide, the dust exploding and
  the rocks hanging in the air.
- **What makes it work:** (1) **the hold belongs to the body, not the clock:** the hero freezes in his finished pose while the world (the
  target, the rocks, the dust) keeps moving at full speed, so the hit reads as done and weighty with no slow motion at all; (2) **the swing
  is one drawn shape, not a trail:** the blade's whole path appears for one frame as a solid crescent, then only thin echoes; (3) every
  effect is short (2 to 5 frames) and points along the blow; (4) the rhythm: quick hits on 5 to 6 frame beats, then one big one, then
  stillness; (5) the big moment is an ordered phrase (charge, dark, cut, black, white, colour, reveal), the same grammar as the bird
  (above); (6) **the reveal**: the colour wipe hides the in-between, so the next thing seen is the finished pose; (7) **the light leaves
  during the charge**, before the blow.
- **What we already have:** the ordered phrase (Ink phrase, `FX.phrase`, behind its flag), lights out on the parry, Vee's ink brush trails
  (FB-565), flat dust and debris, spark fans. **What we lack:** the body-only hold (the research bible's "presentation-only holds for co-op",
  CS-043 to 048, never built), the one-frame crescent smear ("blade arcs that linger", CI-15, not built), the colour wipe that reveals, and
  the world dimming during a held charge.
- **The parkour (Coloso, 27.9 to 33.1 s), the posing** (the user: "did you learn nothing from the parkour pass? The posing?"; missed
  in the first pass, which looked at it at 6 fps for effects): a grey mannequin with no effects that still reads, which is our ink-black
  heroes' case exactly. A sprint with a near-150° stride, a slide onto one knee and a launch that is one straight line from foot to
  head (frame 47), a tucked leap, a sprawled landing that skids 15 frames on a spread planted hand, a push up into a crouch that gathers
  12 frames, a pencil-straight jump, a slow tucked turn at the apex while the sky goes to night, the arms overhead until the feet land,
  a deep crouch held to the end. The rules drawn from it and the ronin are in `docs/guide/animation.md` (for CS-207).
- **For our dark look:** his smears are black on grey; ours have to be the inverse (bright on black, amber or the moment's colour), and
  the flat dust becomes dark ink with an amber rim.

## Breakdown poses: ABA against ABCA, and the gradient that avoids grey (2026-10-14, FB-738, FB-740)

- **The sources:** a thread the user found after the trailer. @SilencedVouivre (https://x.com/SilencedVouivre, 2026-10-12): a gradient
  tutorial's tip, a straight blend between two colours (blue to yellow) cuts through the middle of the RGB cube, where the greys are,
  so the gradient goes muddy; route it through a third colour on the cube's outside (blue, then green, then yellow) and it stays vivid.
  Austin Hardwicke (@chompotron, an animator) quoted it: "This is also why breakdown poses in animation are important", then "Going
  from pose A to pose B works alright, but adding in a pose C can really make an animation shine", with a 57 s clip
  (https://x.com/chompotron/status/2109921901544178062, `docs/refs/x/chompotron-2109921901544178062.mp4`) from GDC 2016's Animation
  Bootcamp panel "Tricks of the Trade" ([GDC Vault](https://gdcvault.com/play/1023116/Animation-Bootcamp-Tricks-of-the),
  [80.lv's summary](https://80.lv/articles/animation-tips-from-riot-games-5th-cell-ilm-and-epic-games); six animators, three tricks
  each, hosted by Riot's Alex Lehmann): its "Trick #01: ABA vs ABCA", on a League of Legends champion (the slide credits Riot Games).
- **The trick:** an attack from the ready pose A to the strike B and straight back to A rewinds along the same path: it reads
  mechanical, like a tape played backwards. Add C, a recovery pose that is neither A nor B (here lower, compressed, the weight
  caught and the blades drawn in), and go A, B, C, A: the return takes a different road, the motion becomes a loop (an arc), and the
  strike reads as having cost something. Played side by side, ABCA is visibly heavier and more alive with the same A and B.
- **Why the two tips are one:** a straight blend between two states passes through the dull middle (grey in colour, a halfway pose
  in motion: neither the ready nor the strike, the "half-to-half" of `docs/guide/animation.md` rule 2). A third state off the line
  bends the path round the outside, where it stays saturated.
- **For us:** our evaluator runs one curve per channel through the keys (CS-207), so a clip whose last key is its first pose
  retraces the way it came unless a key in between sends it elsewhere. pose-read can catch it (a check proposed in CS-238: the
  return path overlapping the strike path). The rule is in `docs/guide/animation.md`. **Colours:** our only colour blends in code are
  the blade's tint (player.js and net.js: blue-grey toward amber with the streak, toward ice cyan with the glow); amber to cyan does
  cross the grey axis, but at its HDR brightness the middle reads white-hot, which is the look we want for a hot blade, so nothing
  to fix. The Ink phrase's colour ring steps hues frame by frame (no blend), the same idea done right. Shaders not audited.

## The animation breakthrough research: ~400 agents, and what they found (2026-10-14, FB-774 to 779)

**Asked:** "I want you to in general mass research and deep dive into everyway we can improve our animation work, it's the single
most important thing to me ... We need a massive breakthrough before I attempt yet another animation improvement pass ... question
every part of our process, skim nothing." Then: "Go even crazier"; then (on 600 verifiers) "it's starting to feel redundant".

**How it ran:** about 400 Haiku agents in three rounds, orchestrated by Opus (rule 13): round 1, 26 tracks (7 audits of our own code and verdicts,
19 field tracks); round 2, 49 tracks (the starved ones deepened, 30 new angles, 6 deeper audits) and 50 talk readers (full
transcripts of Guilty Gear Xrd, Overwatch's Mei, GDC 2016 Tricks of the Trade, Rosen's Overgrowth, Bollo's Gears of War, Clavet's
For Honor, Insomniac's Spider-Man, Holden's GDC 2018, Cooper's Assassin's Creed III notes); then one check each on the 17 external claims the
plan rests on (all sources exist and every number held; the corrections were to interpretation, applied here). Raw results, digests and per-track JSON: `docs/archive/anim-research-2026-10-14/`. **What limited it:** the shared
web-search budget (200 a turn) ran out in round 1; after that, our own volume got this machine rate-limited by YouTube's captions,
DuckDuckGo and OpenAlex (a real headless browser got the same blocks; bot checks are not something we get round), so many talks
were read as articles, not transcripts. Blanket verification was stopped at 69 checks: Haiku skeptics answered "partly" to all 69
(no signal), though their corrections were useful. What could not be reached is listed at the end, for the user to supply.

### 1. What we measured (our 89 clips against tracked references; `scratchpad` scripts, pose-lib on the game's own rig)

| | ours | Coloso parkour | Grey's ronin | Victor (approved) |
|---|---|---|---|---|
| legs mirrored (same knee bend, same foot height) | 70% of frames | 10% | 5% | 15% |
| a pose's size: range inside one move | 0.07 | 0.36 | 0.26 | 0.39 |
| change of size per 0.2 s | 0.04 | 0.13 | 0.08 | 0.11 |
| hip height, share of the leg | 0.87 | 0.63 | 0.73 | 0.66 |

**And the humbling result:** these numbers do not separate the moves the user approved from the ones rejected (36 approved vs 9 not;
I8). Approved slash1, wheel and riseCut are as tall and mirrored as the rejected dive. So pose metrics are for catching defects and
for describing, never targets; the judge stays the user.

**Defects no check catches today:** elbows and knees fold past human range (hurt 163°, mantle 162°: ik3 limits only the far reach,
`js/rig.js:249-253`, no fold floor); 41 clips ask for more reach than the arm has, silently (landHeavy 50 cm on every frame); the
blade is fastest 12-27 ms before the contact frame on 15 of 17 attacks (the freeze holds a slowing blade); Vee's parry blade misses
its blow by a median 13 cm; fallCut is 33 cm short (perhaps why the string's last cut "rarely ever hits"); 9 clips are never played.

**The tools see a different body than the game draws:** the joints' torso is one straight segment (`rig.js:272-278`) but the drawn
torso bows, its upper back up to 24-30° past the rig at leans of 30-60° (`dress.js:266-282`); the node tools load an old Vee (legs
~7% short) and measure Clyde's torso 24% long; the fingerprint hashes gameplay state and a few channels, rounded, with no movement
keys, so it cannot prove an approved pose unchanged (I13).

**The user's verdicts, classified by how each motion was made (I3, I4):** hand-keyed alone approved about 30% of the time;
procedural or physical about 57%; keyed with a procedural or physical layer about 65%. The "goddamn perfection" level 3 was posed
by eye against reference frames (only its overhead tracked). Most rejections are specific, checkable defects (arms through the body, a
dive that stands), and the same moves fail round after round (Vee's sprint five times) because nothing in the loop converges.

### 2. What the field converges on (primary sources)

1. **The author sees exactly what the player sees, at once.** Guilty Gear Xrd: "the artist's intention is the X factor"; their
   animators posed in a live preview identical to the game; "3D accuracy is not priority" (Motomura, GDC 2015, read in full).
   Overwatch reviews from the player's camera (Gibson, Boehm); Insomniac checks readability in two passes.
2. **A few visible controls; a solver fills the rest.** Disney's BDX drives torso and head and leaves the legs to the policy
   (Grandia et al. 2025; Hopkins et al. keep pelvis height and feet in task space); Cascadeur's AutoPosing and AutoPhysics (keys as priority frames, a physics pass that keeps them);
   Rosen animated Overgrowth's whole movement set from about 13 keys plus one spring transition law ([10:10]); for LLMs, the
   gains come from a closed vocabulary plus a solver plus a readout: CoMo (edits pose codes, >70% preferred), SceneCraft
   (constraint scores + optimiser + render critic: 88.9 against 5.6 for a plain LLM; the ablation rows are cumulative), MotionScript
   (deterministic text from joints, 82% preferred over LLM captions; the paper's own counts do not fully reconcile).
3. **Reference in view; capture, then refine.** Strive, Sifu, SF6, Tekken capture and then hand-polish; PlatinumGames' designers
   rehearse moves with a wooden sword before keying (Taura); our own level 3. Apple's Vision 3D body pose (macOS 14+, 17 joints in
   metres, height assumed 1.8 m without LiDAR) can track the user's own footage on this Mac with no third-party licence.
4. **Weight from layers, not more keys.** Overshoot and settle from a spring after the keys (Gibson); Clyde's impact bus
   (`moves.js:186-197`) is the approved version; inertialization for transitions (Bollo; FF7 Remake uses it); a still body is
   loaded, not frozen (Kyogen's so-called still body keeps the centre of gravity 7.7 cm low with the legs pushing: Yoshioka et al. 2012); Sakurai's one shared
   freeze, capped, with the shake kept off the hitboxes; Smash's perfect shield freezes only the attacker.
5. **Timing: the blade is fastest at contact, and weight lives before and after.** Kendo defines the strike instant as the last
   frame before the shinai slows (Murase et al. 2017); in throws the distal peak lands at release (sports biomechanics); anime
   timing crowds the spacing into the hit (tsume); fighting-game light normals recover in 7-11 frames, heavies 18-24, while ours
   all land contact at 7-10 frames and recover 14-20 regardless of weight (frame data: SF6 Ryu, GGST Sol). A causal read of a launch is
   destroyed by about 200 ms of asynchrony (Scholl and Nakayama 2002, dots, not bodies): the victim must answer the blow at once.
6. **Stylise deliberately, after the body works.** Xrd scales limbs per key and breaks each key on purpose; a key-preserving
   exaggeration operator scales the motion between fixed keys with one knob (Zamani et al. 2026, arXiv 2610.12316; needs a
   foot-skate pass); exaggerate inside the space of approved poses (caricature: Hill and Pollick 2000); render-only stretch along
   velocity (Velocity Skinning, Rohmer et al. 2021).

### 3. What it means for us: the loop is the problem, so the loop is the breakthrough

No single technique fixes our animation; five things in the loop stop it converging: **blind** (the author cannot see the drawn body
or the reference), **the wrong language** (34 numbers per key instead of intent), **no reference** in view, **a rig that cannot make
the shapes** (straight spine, no hands or wrists, no head roll, no shoulder reach, no fold floor) and **no safety net** (so every rig
change risks approved work). The plan rebuilds the loop in that order (BOARD CS-238, CS-207):
0. **A pose golden** in node: every channel and joint of every clip at full precision, plus locomotion; proves a zero-default change
   bit for bit (I13).
1. **Eyes:** one readout per key: posecode text (PoseScript/MotionScript-style), the defect lints above (reach, folds, blade through
   the body, contact at peak, ABA, balance, foot contact), and the real drawn body (the bowed torso) beside the reference frame.
2. **Intent:** a move card per move (intent sentence, phases, the driving segment at each key, contact, reach budget: the bible format
   from N20 and Gibson's constraints-and-wants sheet), compiled by a solver (damped least squares with the closed-form hand inverse
   already in `veemove.js`, a house-style prior from approved poses: Grochow 2004) into channels. The author writes goals; the
   solver writes numbers; the readout says what happened.
3. **Pilot on one rejected move** (Vee's dive), with reference (the user's sketch, the wife's landing drawing, a filmed take),
   judged by the user side by side with today's.
4. **Rig:** zero-default channels appended at the end (NET_PROTO bump): a curved spine (Fonseca's expression cord or two interior
   points; the drawn torso already bows), pelvic tilt with the lean, head roll, shoulder reach, wrist and a few hand shapes, a fold
   floor and soft reach in ik3.
5. **Feel layers:** the spring layer for every hero (Clyde's impact bus, lead-compensated so strikes stay sharp), a loaded hold after
   finishers (body only, any input ends it), contact at peak as a per-strike option, ABCA recoveries, render-only stretch and the
   one-frame crescent as effects, a per-pose rim light.
6. **Then the pass** (CS-207), move by move, with the bible per hero.

### 4. The references, one by one (24 studied; the rule each gives)

- **Vee's sprint (Naruto, Zenitsu, the FB-472 images):** the references are three phases, not one pose: a block exit (trunk 55-62° off
  vertical), top speed (8-14°) and the anime extreme (about 70°, arms trailing). Our procRush leans 36° (`anims.js:431-447`), which
  is none of them: that is why five rounds of tuning failed. The next sprint round is a choice of phase, then a pose.
- **Grey's ronin and the Coloso parkour:** line or ball, rarely between; hips about half of standing in lunges, a quarter in folds; lead
  arm straight with the blade on its line, the rear arm bent or open; the fold needs the curved spine.
- **Tanjiro against Daki's sashes (the Wall and flurry):** plant the feet for the whole barrage (a flurry that steps reads as a dance);
  one crouch dial; lay the blade across each blow's line without returning to guard; test the blade leading inside the contact window.
- **Riot's ABCA:** the recovery C sits below the A-B line, the lowest hips of the move, weapon pulled in; the return is a loop.
- **Sifu:** three named phases per strike (build-up shows the limb and direction; impact short; release commits and must not retrace).
- **Victor's Élimination Samouraï:** read through the blade path first, the body answers it; curvature alternates beat to beat (round,
  arched, upright, round); an anticipation freeze under ~0.15 s.
- **2B:** long and narrow; upright still torso between hits; heavies get a held top (about 3 f anticipation, 8 f fall, 14 f top) and the
  body leads the blade by 10-15 f; cancels enter the next clip at the matching phase (one CGWorld example).
- **Levi and Imai's ODM:** speed is framing (the hero leaves the frame, others stay centred); one load side per move sets the braced
  knee, pelvis tilt and counter-arm, so nothing mirrors; cuts as parametric arcs and helices.
- **Clyde's blasts and hook (Doom):** one impulse vector per blast through the joints; the body's answer lags the push (chest, then
  head); the reel is a velocity the body follows, not keys ("now it just looks like he's farting").
- **Neferpitou's coil:** a dense triangle (knees splayed, both hands planted, head between the arms), then one long diagonal; check the
  sheet's time order against the clip.
- **Finishers (Doom, Sekiro):** one selector (visible state, one press, approach angle) over a few shared actions; finishers v2 is
  REJECTED and GDD 3.5 (no lock-in) is settled, so this is noted, not proposed.
- **Fate HF:** Saber Alter against Rider is in Heaven's Feel III (Spring Song), not II (three sources agree); our docs say II.
- **Most studies ended on one need:** frames from clips the user owns (Neferpitou, Iansan, Cloud's thrust, the AoT cuts), measured by
  eye and tracker, for study only.

### 5. Smaller facts worth keeping
- Naming and defining each parameter for an LLM cut its error about 80x in one study (KeyframeFace); PD() takes degrees for only 24 of
  our 42 channels, so the units themselves mislead the author.
- A minimum-jerk stroke is at 13% of peak speed by 90% of its duration: our contacts (10-29% of peak) sit exactly there.
- A blade's tip speeds up 1.5-1.72x when the hand end brakes (Sakai, Budo studies); our blade is pinned to the right hand, so the
  pommel can't brake.
- The CMU mocap database allows use in commercial products (credit, no resale) and has swordplay trials; Mixamo is royalty free for
  games; AMASS, LAFAN1, Bandai Namco's set and SMPL are not commercial.
- Safari keeps a web page's frame loop at 60 Hz; 120 needs the native shell (QUESTIONS 141).
- Co-op: the guest sees strikes a one-way latency late and never sees the body react to host-side hits.
- Hit sounds keyed to a clip wait out the hit-stop (up to 55 ms late on a parry); schedule them on the audio clock.

**Not recommended:** motion matching or learned motion (needs data we don't have and can't ship: LAFAN1, AMASS, Bandai Namco are
non-commercial); AI video as a key source (strikes the world doesn't answer, limbs that vanish; a previs toy at best); physics-driven
bodies (Exanima: a physics change broke hundreds of hand-made attacks; the user removed our ragdoll); global limited animation (rule 8;
Xrd itself keeps the camera smooth while bodies step); blanket verification by Haiku (no signal at volume).

**Not reached (asked of the user, FB-779):** Ghost of Tsushima's "Master of the Katana" (GDC 2021), God of War's "Breathing New Life
into a Hardened Spartan" (GDC 2019), Taura's NieR:Automata CEDEC 2017 talk, FF7 Remake's CEDEC 2020 character animation talk, Tekken 8's
CEDEC 2024 animation talk, Sakurai's YouTube episodes on animation, the Line of Action papers (Guay 2013, 2015), SMEAR (2024), Reitsma and
Pollard 2003, Liu and Popović 2002, Kwon and Lee 2008, Mattesi's FORCE and Williams's Survival Kit, the FB-472 sprint images.

## shader-effects-inc/shaders: a WebGPU effects library, read as a source of techniques (2026-10-07; written up 2026-10-15)

The user, 2026-10-07: "Hey I just saw this, could this be used for our project in any way shape or form???"
(https://github.com/shader-effects-inc/shaders; its editor is shaders.com). The answer that day, found in an archived thread on the
user's Mac and written up here at the machine move (it was offered for this file and never landed):
- **What it is:** about 200 MIT-licensed effects (god rays, lens flare, smoke, ink flow, chromatic aberration, film grain, shatter), each
  drawing on its own WebGPU canvas, packaged for React and Vue sites.
- **Not as a package:** a second engine and canvas beside three.js r170 on WebGL (`js/render.js` owns the one post chain); a second
  canvas costs the phone (rule 10); it needs a bundler, the game is classic scripts built into one HTML file; its glossy web look is not
  ours (OLED black, small amber highlights).
- **As a reference, yes:** MIT, so a shader (`packages/core/src/shaders/<Name>`) can be read and rewritten in GLSL as a pass in our chain,
  behind a setting. The shortlist: Godrays / LightLeak (the light coming back after a parry's blackout, rule 3); ChromaticAberration /
  LensFlare (a brief hit on the heaviest parries, rule 2's "light and camera"); SmokeFlow / InkFlow (ufotable smoke and ink for the
  Counters); Shatter / PixelThrow (a kill transition). shaders.com's sliders are a quick mood board for the user ("this, but amber").
- **When:** with the parry and Counter visuals, or the impact system (CS-239), not before.

## Expanding the music tooling: hosts, libraries, synths, AI tools and licences (2026-10-16, FB-861)

The user: "I still feel like our tech is lacking, do deep-research into how we can expand our tooling and resources." Five research
tracks and a report: `docs/research/reports/Music tooling expansion.md` (notes in `docs/research/research_notes/Music tooling expansion/`).
The headline: the biggest gain is a better host, not a new library. DawDreamer (instrument graph, sends, sidechain, automation, saved
plugin state) replaces pedalboard's instrument hosting and the homemade mixer; Vital through `vita` gives patches the LLM can write as
JSON; BBC SO renders made reliable (state saved once, CC1/CC11 set, a silent lead-in, silent-note checks); Karoryfer's CC0 SFZ cellos and
choirs for the lone cello and the stabs; stems-then-transcribe (BS-RoFormer, allin1) and Matchering for study. **Red flag:** Dirt-Samples
(dev/music/kits.py's drums) has no licence at all; replace before anything ships. Spitfire forbids anything that works as a sample
library (ship phrases and stems, never per-note renders sequenced at runtime).

## geodraws' beam breakdown: an effect built one layer at a time (2026-10-16, FB-886)

The user: "I found this clip on twitter to learn fx" (https://x.com/geodraws_art/status/2111106847302455602; the clip and its
metadata in `dev/refs/fx/geodraws/`). An Unreal Engine 5 real-time effect by geodraws, 12 s at 60 fps, posted as the first of a
10-post thread; only the first post could be fetched (X hides the replies without a login), so the clip's own labels are the source.

**What it shows, in order** (each label is one layer added on top of the last): **Main Beam** (a bright cylinder, white-hot core to
pink edges, vertical streaks scrolling up); **Dark Base** (dark crimson flame shapes eating the beam's bottom); **Speedlines/Diamonds**
(thin streaks and four-point stars riding up the beam); **Spiral Base** (hard-edged petals around the foot); **Spiral Ribbons** (dark
and bright ribbons winding up the beam); **Spikes (Ground Interaction)** (shards and a dark scorch where it meets the floor); **Soft
Smoke** (a low crimson haze at the foot); **Sparkles** (small debris flung out). Then in context: a thin needle of light rises from
the sword (the anticipation), **one white frame with both bodies in black**, the full beam for about a second, and it dies into
smoke, then a long quiet.

**What we take from it:**
1. **Carve light with dark.** Half the layers are dark shapes over the bright core; the beam reads because of what eats it, not
   because it glows more. This is the answer to bloom that flattens on our black: a heavy effect gets a dark layer cutting into
   its own light (matches "pitch black with tiny, very bright highlights").
2. **Hard cel shapes, not soft particles.** Petals, ribbons and spikes are flat shapes with clean edges; only the smoke is soft.
3. **Where an effect meets the ground is what sells it**: scorch, spikes, a haze ring. Our `FX.ring(... ground: true)` and
   `Decals` do half of this; the spikes and the dark scorch are missing.
4. **The process is the lesson**: add one named layer, look, add the next. The FX booth can do the same (one booth image per layer).
5. Already ours: the one-frame black-on-white impact frame (`FX.impactFrame`, mode `'black'`, counters.js), so that part needs nothing.

## Cool, not real: how the references hold a body at a run (2026-10-17, CS-238, FB-932)

The user, 2026-10-16, late night, on the animation pass: "we are trying too hard to be realistic... and we can cheat and use tricks to make
her look cool and sleek ... I want a badass samurai, ninja, katana badass girly. Slick, clean, always effortlessly cool." The brief that
followed (approved): poses before motion, stillness over simulation. Frames, not clips, kept in `dev/refs/vee-cool-locomotion/` (Git LFS;
`sheet.jpg` is all twelve):

- **Ghost of Tsushima**, Jin with the blade out and sheathed ("Ghost of Tsushima Animations [Walk, Run, Sprint ...]",
  [x349AuiCrCA](https://www.youtube.com/watch?v=x349AuiCrCA), 9:04-10:07 drawn, 2:42-3:06 sheathed). Drawn, the sword hand never leaves his
  right hip; at a run the blade points low and ahead of him, at a sprint it hangs low behind, one fixed line; the off arm bent and quiet;
  the torso straight with a forward lean that grows with speed (about 10° to 35°), the head level under the hat. Sheathed sprint: the left
  hand holds the scabbard at the hip, the right pumps small. Compact: nothing leaves the silhouette.
- **Sekiro**, Wolf's sprint ("Sekiro: Shadows Die Twice Animations ...", [QVgcC2jY_MY](https://www.youtube.com/watch?v=QVgcC2jY_MY),
  6:00-7:06): the sword in his right hand low and out to the side, the blade trailing back and down at a set angle the whole time; the lean
  deep, the head up. The blade is a rudder, not a pendulum.
- **Naruto**, the run ([pPeACdLYbDk](https://www.youtube.com/watch?v=pPeACdLYbDk)): a straight leaning torso, the head forward, both arms
  straight back and a little up, the legs long. It reads instantly because the arms are one shape held still, and it's comic only when
  played for laughs: straight-faced it is a ninja's trail.
- **Demon Slayer**, Zenitsu's Thunder Breathing, First Form ([Ju7T2F-4fKQ](https://www.youtube.com/watch?v=Ju7T2F-4fKQ)): the body near
  horizontal and very low, both hands at the sheathed sword on the left hip (the right on the hilt, the left on the scabbard), the scabbard
  angled up behind him. The stillest pose there is, and the most loaded.
- **Samurai Champloo**, Jin (Ep 11's brothel escape, [Bd02f1xn4Z8](https://www.youtube.com/watch?v=Bd02f1xn4Z8)): no running in what we
  hold; what reads is his hand resting on the hilt while everything around him moves. Stillness as character.

What was learned, the rules the poses are built on: **economy**, one held shape for the arms instead of a swing; **the blade one straight
line** fixed to the hand, never flopping; **the head level** and the chest open, the lean from the ankle through a straight back, never a
curl; **low and long legs** under a calm top half. Realism (2B's mocap stride, push-off angles, cadence) was the wrong standard: every
reference cheats toward a silhouette. The Combat Gods study ("Jhanzou's Combat Gods, the north star", §7) then set the numbers: standard 1
(the torso and head hold one line), 8 (one straight line from the back foot to the head at 40 to 70°, the blade continuing it, Remake
1:10+16, 4:06+10, 4:01+20) and 12 (one silhouette, the limbs apart, nothing across the torso).

**The poses** (2026-10-17): three held keys per speed, the line at 42° (run), 55° (sprint) and 65° (charged sprint; measured on her drawn
body 41°, 54°, 65°, bent at the waist 2 to 5°), the hips as low as the line puts them, the back leg straight on it, the front foot under her
chest; the torso and head fixed on the line, square, the eyes lifted a little. **A, the ninja trail** (Naruto; the films' 1:00+20): both arms
straight back off the line, a little out, the blade continuing the sword arm. **B, the samurai hold** (Jin, Wolf; the films' 4:01+20; GDD
1.1's run "one-handed with the blade trailing low"): the sword hand still at the hip, the blade a rudder whose tip skims the roof, the off
hand on the scabbard. **C, the films' run** (4:06+10, 1:10+16): the sword arm and blade one line straight back, the off fist up before the
face. Real rig poses solved by `dev/tools/pose-solve.mjs` (`dev/cards/vee-loco-c.mjs` now, A's and B's cards deleted with the pick; shared body in
`vee-loco-legs.mjs`, every channel in `vee-loco-poses.json`), shot on her real body in the eye beside the user's drawing and the film's frame:
`dev/refs/eye/2026-10-17_pose_run.png`, `_sprint.png`, `_charged.png`. What the eye showed on the way: a blade trailing straight back points
into the play camera and blooms into a glow that hides her (every option angles it out); from the play camera behind her the line mostly
foreshortens away, so what reads there is where the hands and the blade are; at the charged sprint the camera has pulled back until she is
57 of 1000 px tall (the sheets add a magnified crop). For the motion after the pick: the pose's arm, blade, torso and head channels replace
procRun's base, never a blend over its swing (the note in the JSON).

**Picked 2026-10-18 (FB-974), the user: "recreating the Combat gods poses for extreme running one for one. Whatever combat gods [do] with
their sword moveset, do that."** C, the films' run, is her run, sprint and charged sprint with the blade out (veemove.js `VEE_RUN_C`: her arms
and blade take its key for her speed, from the run up, replacing the jog's); A and B deleted. The motion beside the film:
`dev/refs/eye/2026-10-18_run_films_c.png`.

## The eyes' comic shapes: anime's manpu on two lit eyes (2026-10-21, CS-190, FB-1021)

The user: "aim for extreme expressiveness, you know how anime does cute random little crazy eyes? Completely unrealistic but it's
adorable?" Our case is the hardest one for it: the heroes' faces are only two lit almonds on dark sheet heads (The sheet, approved),
so the eyes' shape is the whole face.

**The vocabulary (manpu, 漫符, manga's symbols for an inner state shown from outside):** `><` squeezed (embarrassed, flustered,
laughing hard, effort); `@@` spirals (dizzy, overwhelmed, knocked silly); dot or bean eyes (deadpan, stunned, "what?"); white blank
circles, the pupils gone (shock, or with a stern brow barely held rage); `^^` thick happy arcs (delight, cute); sparkles and stars
(excited, star-struck, showing off); hearts (smitten); waterfall tears (overblown joy or grief; the eye squeezed shut above two
streams); `XX` (out cold, comically dead); jito-me, the flat half-lid (the unimpressed stare; no source found for it, it is from
common use); sanpaku (white above or below the iris: menace). Sweat drops and veins sit beside the eyes, not in them. Sources:
[Wikipedia, Manga iconography](https://en.wikipedia.org/wiki/Manga_iconography) (opened);
[Anime Art Academy, How to draw manpu](https://animeartacademy.com/p/how-to-draw-anime-manpu) (opened); TV Tropes
[Wingding Eyes](https://tvtropes.org/pmwiki/pmwiki.php/Main/WingdingEyes) and [Expressive Mask](https://tvtropes.org/pmwiki/pmwiki.php/Main/Expressivemask);
[Sanpaku](https://en.wikipedia.org/wiki/Sanpaku); [kaogei 顔芸](https://www.japanesewithanime.com/2019/12/kaogei.html) (the face
performance: the scene plays, then the face cuts in after it); [Chibi (style)](https://en.wikipedia.org/wiki/Chibi_(style)) (the
deformed register as a break from the serious plot); [Face fault](https://wikipedia2007.classicistranieri.com/en/f/a/c/Face_fault.html).

**Faces that are only eyes (our case):** EVE (WALL-E): "simple graphic elements produced with a marvelous economy of pixels" carry
"mood, intent, emotion and personality" ([Core77](https://www.core77.com/posts/54328/Whats-the-One-Design-Element-That-Can-Make-a-Robot-Lovable), opened).
Baymax: two dots and a line, a mouth and brows tried and dropped; the blink and the head's tilt do the rest
([Jim Hill Media](https://jimhillmedia.com/how-a-droopy-diaper-and-a-cute-rice-cooker-helped-inspire-baymaxs-distinctive-look-and-movement-in-disneys-big-hero-6/), snippet).
Protogen LED visors (fan costumes): a preset set of eye glyphs on a dark visor, swapped whole (happy, grumpy, shocked, OwO, sleepy), the
nearest working example of exactly this
([ProtosoftToasterOS](https://github.com/BadgerCode/ProtosoftToasterOS), snippet). Spider-Verse: Sony brought back drawn "lines for
acting" over CG ([Slashfilm](https://slashfilm.com/564384/spider-man-into-the-spider-verse-featurette-art)); nothing found on the
mask lenses themselves. Searched, nothing usable: Kamen Rider, Ultraman, Hollow Knight, Clank, Sackboy, Haro, Tachikoma.

**Timing:** no source gives frame counts. What the sources do say: one symbol per beat, then normal eyes in the next panel (Anime
Art Academy); the face cuts in after the scene, it doesn't grow into it (kaogei); limited animation drops the in-betweens and holds
the drawing ([Limited animation](https://en.wikipedia.org/wiki/Limited_animation)). Our reading for the lab, not a sourced rule: the
shape replaces the almond with no in-between, one overshoot frame at 118%, a hold (about a third of a second to a second, the
shape alive inside it: the swirl turning, the heart's beat, the tears running, the star's twinkle), one squash frame at 80%, the almond back.

**Adorable, not goofy (the sources and what the sheet showed):** simple, round, few strokes (EVE, Baymax); brief, one beat then
back; in contrast with seriousness, so it never shows in a serious beat (Chibi; the user's FB-1001 "I like serious combat
moments"); one design language: here every shape is the same light as the almond, the same weight of line, on the same patch,
so the head stays The sheet and only the light changes. Goofy is what lingers, what clutters (two symbols at once), and what
shows when it should be serious.

**The lab** (dev/lab/eye-manpu.js, dev/scenarios/eye-manpu.js; dress.js untouched): twelve shapes as distance fields on the existing
eye patches, the live eye's size, side and colour copied each frame. Sheets: `dev/refs/eyes/2026-10-21_eye_manpu_{vee,clyde}.png`
(front and 3/4 at 0.7 m, the play camera cropped), strips `..._strip_{vee,clyde}.png`. **What the sheets show:** at 0.7 m all twelve
read on both heroes. At the play camera (4.3 m, the face three-quarters on, one eye seen) squeeze, blank, star, heart, X, sleep and
dot read; the swirl becomes a crossed disc, plead a blob, the tears a bar, jito a smile and joy a frown: those five need a
far version (fewer turns, a thicker stroke, a taller arc), or only close shots. **The far versions (2026-10-21, HQ: "bolder and simpler, with fewer strokes, so each still reads at about 30 px"):**
joy a thick pointed `^`, swirl two wide turns round a centre dot, tears a flat thick lid over one wide stream (`T`), jito a flat bar
(`-`), plead a tall oval with one large dark catchlight. The lab picks the drawing by the almond's width on screen: the far one below
44 px, the close one back above 56. At the play camera the almond is 13.5 px wide at 1280x720 and 27 px at 2560x1440 (a Retina
MacBook), so the far drawing is the one played there; at 0.7 m it is about 88 px. Old beside new: `dev/refs/eyes/2026-10-21_eye_manpu_far_{vee,clyde}.png`
(rendered at 2560x1440, the face turned 165° to the play camera). All five read better than the old far drawings, Clyde's clearly; on Vee
her front lock can cover the near eye at that angle, whatever its shape. **Built into play (2026-10-21, HQ: "Build them into play now, without waiting for Codex"):** js/manpu.js, after dress.js,
which it never touches (it wraps the figure's update and the calls it answers, and swaps each eye's material while a shape lives); Settings →
Impact → Comic eyes, localhost. The switch measured in play: the almond is **53 px at 0.7 m and 13 px at the play camera at 1280x720**
(twice both at 2560x1440), so the far drawing is below 36 px and the close one back above 44. (The lab's 0.7 m sheets drew the shapes
too big, about 1.7 times: the eyes' size there was still the play camera's. The in-play sheets set it as dress.js does for 0.7 m.) HQ's mapping:
squeeze on a heavy whiffed at someone and on a landing from 5 m; swirl on a heavy blow; dot on a hit from behind; star on an ordinary kill's
flourish; joy on a wave cleared; jito on three misses running and on the partner's stray cut; sleep after 30 s still, a dot on waking; X on a
death in the Playground only; in co-op tears downed and revived, a heart for the reviver and for a heal from afar, plead when low with the
partner near. Sheets of each trigger in a real fight: `dev/refs/eyes/2026-10-21_eye_manpu_play_{vee,clyde}.png`. Cost at 852x393 (the phone
scenario's size, on the M4): 1.52 to 1.62 ms a frame with a shape, 1.60 to 1.70 with the almonds, the same within noise; its own work 0.001 ms
a frame; its one shader compiled when the eyes first appear (a first use cost 0.4 ms before). Cost: no triangles and no draw calls (the same
patch, its material swapped); built in, one branch in the eyes' existing fragment shader on two small patches; not measured on a phone.

**Where each would play (a proposal for HQ and the user; nothing built in):** the serious beats keep Codex's set (calm, focus,
strain, hurt, rage, shock, dark; the streak and red), and no comic shape ever shows while one is live (a duel, a boss, the top of
the heat, the Counter's gather and release, a serious kill: FB-1001, FB-997 to 999). Outside them:
- **Idle:** a long idle drifts to sleep (`u u`), a nudge or a sound pops it to dot, then the almond (waking up); a rare dot-eyed
  look around.
- **Co-op:** a revive: the one revived, tears then joy; the reviver, a heart (one beat). A shared parry (both on one blow), or a
  partner's big kill seen: stars on the watcher. Bumping into each other or a friendly hit: squeeze `><` on the one bumped, jito on
  the other.
- **Comic beats:** a big fall's landing or being launched and spun: swirl, or X for a beat if it knocked them down; a missed
  Counter (the whiff) in an ordinary fight: squeeze; the first frame back from a respawn: sleep to dot.
- **Story scenes:** any of them, through the hook a scene already has (`ent.eyeSay`), where the scene is better for it (rule 6).
- **Would undercut a fight if it showed there:** hearts, stars, joy, tears and plead anywhere a fight is live (the beat turns cute);
  swirl and X on a death in a serious fight (a death becomes a gag); jito and sleep in combat at all. Squeeze, dot and blank are
  the only ones that could pass in an ordinary mob fight, as a one-beat reaction.
- **A budget, so it stays adorable:** at most one comic shape every several seconds per hero, never two heroes at once except a
  shared beat, and a setting to turn them off (rule 10).

## Gargantua: how Interstellar drew its black hole, for the Heart's emblem (2026-10-29, CS-029)

The emblem over the Heart is the town's picture of its black hole (the real one is subatomic: PROJECT0). Its model is Interstellar's
Gargantua, the user's model for the score too (FB-758). Source: O. James, E. von Tunzelmann, P. Franklin, K. S. Thorne, "Gravitational
lensing by spinning black holes in astrophysics, and in the movie Interstellar", Classical and Quantum Gravity 32, 065001 (2015),
arXiv:1502.03808 (the DNGR renderer, Double Negative). What it gives the picture: a thin, nearly edge-on disc; the disc's far side is lensed
into the arc over the top of the shadow and the near side's underside into a thinner one beneath; a thin photon ring hugging the shadow; the
star field around it bent toward an Einstein ring. The film left out the Doppler shift and beaming (one side would be far brighter and bluer,
the other dim and red) so audiences wouldn't be confused; the paper shows what it would look like. Here, at HQ's word, the beaming is in,
gently (about 2.4 to 1 across). Built as a 2D picture on one quad (heart.js): a thin-lens deflection for the stars (β = θ(1 − θE²/θ²)), the
arcs mapped from the disc's radii, no ray marching (a phone can afford it everywhere).

## Zenless Zone Zero's impact frames, frame by frame (2026-10-30, FB-1169)

The user, 2026-10-30: "I found this incredible video demonstrating what good impact frames look like". The clip: lyn's "ZZZ CRAZY impact
frames" (https://x.com/lyn49556/status/2115822224481587445), kept at `dev/refs/impact/2026-10-30_x_lyn49556/` (video.mp4, 27.6 s,
1080x600, 60 fps). Studied at every frame: per-frame luminance, saturation and scene-change scores (ffmpeg signalstats, scdet), and
labelled 60 fps sheets around every burst of cuts (13 windows). What was learned:

**What the clip is.** A compilation of 13 moments, about 2 s each. Every one is a composed cinematic camera on one Agent (close-ups,
portrait framings, a summon), so these are Ultimate and EX/chain cut-ins, not ordinary hits. The video names none; the cameras say it.
Each clip ends on its last ink card **frozen by the video's maker for about 100 frames**: luminance flat to 0.1 and scene change near 0
across 270-380, 912-1011, 1048-1137, 1286-1384 and the others. So the long holds are the edit, a pause to admire the card, and **not the
game's timing**. The game's timing is in the frames before the freeze.

**The grammar, the same in nearly every clip:**
1. **A build to white** (the flash swells over 2 to 6 frames: 397-403, 656-661, 775-776). The 3D render is still there under it.
2. **A black card, 1 to 3 frames**: the whole screen black except the hot element itself, lit: the blade's glow (404-405), a crossed pair
   of light beams (905-906), the contact's star (1041-1042), the lightning bolt alone (1279), a white-hot core (777-778, 1536-1540). This is
   our parry's blackout exactly (rule 3: the world goes dark, only the sparks remain). In ZZZ it is the beat *before* the ink.
3. **The ink cards, 2 frames each (33 ms at 60 fps)**, often flipping polarity card to card: light on dark, then dark on light. The katana
   slash (1022-1047) is the clearest: 1026-27 inverted burst, 1028, 1029-32, 1033-34 dark, 1035-36, 1037-38 light, 1039-40 a washed-out
   ghost, 1041-42 black with the star at the contact, then the last card. Lightning (1279-1282): black with the bolt, two inverted, then
   positive. A strike (777-781): black with the core, two inverted, then positive.
4. **The last card**, which in play holds a little longer (the video freezes it, so its in-game length isn't shown here).
The whole staccato from the black card to the last card is 4 to 16 frames: **67 to 270 ms**.

**How the scene becomes ink:**
- **Two tones per moment, never more.** Each clip has one hue on paper or on black: cyan on near-black (258-273), pale cyan on white
  (406-411, 907-912), cream on burnt orange (1026-1047, 777-787), white on violet (1541-1547), white on black (1255-1256), red-orange line
  art on white-hot (153-163). The hue is the move's own element colour carried into the ink: lightning cyan, fire orange.
- **The 3D is redrawn, not hidden.** The characters, the weapon and the ground stay in the card as heavy contour lines with vertical or
  radial hatching for the shadow side; faces become shapes (in 266-273 the face is a black void with two white slit eyes). The background
  becomes either flat paper or flat black with a few spiked silhouettes.
- **Everything converges on the contact.** Radial speed lines and spiky starbursts point at the point of contact; a four-pointed star
  sits on it in most cards (907, 1041, 1541).
- **Colour fringing (an RGB split)** on the ink lines in about half the cards: red and blue ghosts a few pixels apart (407-411, 632-636,
  1541-1547), and once a rainbow ring (153-154).
- **Entry and exit are hard cuts.** No fades into or out of ink; the only soft move is the white build before the black card.

**What ZZZ fires them on.** The one sourced statement found: the 3DJuegos interview of 21 June 2024 (producer Zhenyu Li) calls them
flashes that add impact to a hit or an explosion, in the line of anime, Into the Spider-Verse and Street Fighter's frame-by-frame feedback,
and says the team works them frame by frame, some taking over two months
(https://www.3djuegos.com/juegos/zenless-zone-zero/noticias/one-piece-spider-man-han-convertido-tendencia-street-fighter-parte-su-adn-ahora-zenless-zone-zero-quiere-llevarlo-paso-alla).
It names no moves. Combat guides describe the moments big enough for them (the Ultimate at 3,000 Decibels, Chain Attacks off a stunned
enemy, the perfect dodge's flash and its Dodge Counter: https://mobalytics.gg/blog/zenless-zone-zero/zzz-combat-guide/,
https://gamewith.net/zenless-zone-zero/46171). Every clip in this video is a cinematic Ultimate or EX/chain cut-in; none shows a plain hit
or a perfect dodge as ink. Reading: ZZZ spends its ink on the big, rare moments, not on every blow.

**What it means for ours (FX.impactFrame, js/fx.js, js/render.js; Settings → Ink frames):** ours already has the black card (mode
'black': only a dark world drops to it, the line alone) and the polarity flip (parry and 'due' turn over at half), and the burst, cut,
drop and ring shapes converge on the contact. What ZZZ has that ours doesn't: the scene redrawn as line art (ours hides the world and
draws figures as flat black silhouettes, no inner lines, no hatching), a hue per moment (ours is paper and ink, or one flat colour),
2-frame cards in a sequence (ours is one card of 50 to 200 ms with one flip), and the RGB fringe on the ink. The pitch to HQ sets these
against rule 2 (a parry's freeze at most 55 ms) and rule 3 (the parry's blackout is its signature).

**Ours beside it:** `dev/refs/impact/2026-10-30_x_lyn49556/zzz_vs_ours.jpg` (twelve ZZZ cards above; below, every mode of ours frozen at
Vee and a ronin by `dev/scenarios/impact-zzz.js`). Ours reads as a silhouette on an even hair-line burst; ZZZ's as a drawing: contours and
hatching inside the figures, the ground kept as lines, fewer and fatter spikes, a star on the contact, one hue. Our black card, with no
line set, is plain black: it has nothing hot in it yet.

## NVIDIA MotionBricks: generated motion, and what it would cost us (2026-10-31, FB-1180)

The user's reference: monoradio's browser port on WebGPU, a VRM driven by the arrow keys (dev/refs/motion/2026-10-31_x_monoradio102/).
- **What it is:** NVIDIA's real-time motion model, SIGGRAPH 2026 (arXiv 2604.24833). Motion as in-betweening: recent poses are the
  context, "smart primitives" (velocity, heading, style) give the target keyframes, a pose module predicts tokens and a decoder makes
  them continuous. One backbone for about 350,000 motion skills, from about 700 hours of motion capture (the dataset proprietary).
  NVIDIA's figures: 15,000 FPS batched, 2 ms latency; it is the motion layer of GR00T Whole-Body Control.
- **What is public:** the checkpoints in NVlabs/GR00T-WholeBodyControl (Git LFS), for the Unitree G1 robot's 34-joint skeleton:
  about 272 MB (VQ-VAE), 1.5 GB (pose) and 391 MB (root); a GGML conversion holds about 183 million F32 parameters. The weights are
  under the NVIDIA Open Model License (commercial use and derivatives with attribution, per the mirrors; read the repo's own text
  before use); the C++ port motion-bricks.cpp is Apache 2.0. No retargeting from NVIDIA.
- **What the port shows:** dash, crouch-walk, stops, turns and vaults over boxes, never a loop; 132 to 160 ms per generation in the
  browser (its own status line).
- **For Counterstance, at runtime: no.** Hundreds of MB to GB of weights against a 16 MB game, 150 ms per generation against a parry
  read in a frame, a robot's skeleton, and capture's realism against rule 7's perceived speed over simulation.
- **Offline, as a source of motion: worth a spike.** Generate starts, stops, turns, pivots, idle shifts and vaults with the C++ port,
  retarget the G1's 34 joints to our rig, stylise (timing snapped, poses pushed, the way CS-238 made the heroes' cycles) and bake them
  as our own clips: no runtime cost, our look kept. First on the townsfolk (new, nothing approved) and the enemies' approach.

Sources: [the post](https://x.com/monoradio102/status/2116102225705730249), [the paper](https://www.alphaxiv.org/abs/2604.24833),
[GIGAZINE](https://gigazine.net/gsc_news/en/20260615-nvidia-motionbricks/), [i-scoop](https://www.i-scoop.eu/nvidia-motionbricks/),
[MotionBricks-G1-GGML](https://huggingface.co/LocalAI-io/MotionBricks-G1-GGML),
[motion-bricks.cpp](https://huggingface.co/chibifire/motion-bricks.cpp/blob/main/README.md),
[the checkpoints' mirror](https://huggingface.co/suvadityamuk/motionbricks-ckpts).

## The MotionBricks spike: generated motion for the townsfolk and the stand-ins, offline (2026-11-01, FB-1180, FB-1183, FB-1188)

The question (HQ, with the user's yes to the download): can NVIDIA's MotionBricks give the townsfolk and the stand-ins better motion
than the hand-made motion they have, offline, as data the game plays back? Sheets, numbers and clips:
dev/refs/motion/2026-11-01_motionbricks_spike/; the code: dev/motion/motionbricks/. Nothing in the game changed.

- **Verdict: adopt for some cases.** Adopt for what the townsfolk and the stand-in have no motion for today: starts and stops, the
  turn at the end of a line, idle shifts at a shopfront (weight onto a leg, a look round), a hurt walk, a vault, the stand-in's
  catch-up jog easing into a walk. The hand-made side has none of these: a TownFolk "turns" by braking through zero and flipping its
  yaw, stands as a statue (0 cm of arm movement, 0° of sway in 12 s), and can't vault or limp. Don't replace the plain walk cycle yet:
  MotionBricks' walk is better (hip bob 7.3 cm and arm swing 34 cm against kidPose's 2.7 and 18, a weight that kidPose's stiff
  upright walk lacks, never the same step twice), but kidPose's walk is the one every body in the story shares, so a new walk is one
  baked loop per build, judged in play first. Never for the heroes' approved motion or combat (rule 7: capture's realism against
  perceived speed; rule 12).
- **What's public now (it changed since 2026-10-31):** NVIDIA's own repository github.com/NVlabs/motionbricks (v0.2.0, commit
  54fc563a, 2026-10-23) ships a **SOMA human** model (30 joints) beside the G1 robot, as ONNX (opset 17), FP32 758 MB, plus
  SafeTensors checkpoints on huggingface.co/nvidia/MotionBricks. A human skeleton made the retarget easy; the G1 robot would not have
  been. Only the SOMA FP32 ONNX (sha256 856419dc…f4fb, matching its LFS id) and nine sample clips were downloaded: about 0.8 GB, not
  4.5 GB.
- **The licences, read:** the code is Apache 2.0 (docs and media CC-BY-4.0). The model weights and ONNX files are under the NVIDIA
  Open Model Agreement: commercial use, derivatives and redistribution allowed, with its notice kept ("Licensed by NVIDIA Corporation
  under the NVIDIA Open Model Agreement"), and "NVIDIA does not claim ownership to any outputs generated using the Works". **The catch:**
  the sample clips in assets/motions (Bones RigPlay captures) are under the NVIDIA Sample Data Evaluation License: internal evaluation
  of NVIDIA technology only, no distribution. This spike's context and target poses came from those clips, which is evaluation. **For
  clips that ship, the targets must be our own poses** (kidPose's keys, or poses authored with pose-solve, written into SOMA's layout:
  the retarget below, run backwards), so nothing the game plays derives from the sample data.
- **Speed:** on this Mac's CPU (no NVIDIA GPU; TensorRT needs CUDA) through onnxruntime 1.31.1 on 2 threads, about 50 ms per generation
  (one generation is 0.6 to 1.9 s of motion), the six cases (48 s of motion) in under a minute, niced. No GPU needed.
- **The retarget (positions, onto the IK channels):** the game's rig is IK targets, not joint rotations (rig.js solveRig), so each
  30 Hz frame's SOMA joints become channels: the root is the hips' ground path and the pelvis's facing averaged over 0.5 s; hx/hz/hy
  the hips' offset from it; yaw and cYaw the pelvis's and the chest's facing (the hip joints' and the shoulders' left-to-right line
  crossed with up); lean and roll the spine (Hips to Neck1) in the chest's frame; hdY/hdP the head's forward (its rotation applied to
  the rest pose's +Z); the feet in the root frame; the hands as our shoulder plus SOMA's shoulder-to-hand at our arm length, then
  turned into rR/aR/yR from our neck. Lengths scale by the leg ratio (1.12 on the gunner) and the arm ratio (1.04), **the root's path
  too** (or every planted foot slides by the ratio). **Feet are locked on MotionBricks' own predicted contacts** (heel and toe per foot):
  the rig's foot is one point, so a heel rolling up on a planted toe otherwise reads as the foot leaving the ground and sliding (82
  cm/s measured before the lock; 4.6 cm/s after, against kidPose's 6.3; the source itself slides 7 cm/s on its contacts). Not
  retargeted: elbow and knee poles (the rig's defaults: an arm hanging forward sometimes points its elbow forward), the fingers, the
  toes' own bend.
- **What the sheets show** (each: the motion at play distance, 10 m side-on at the game camera's 58° on 1080 px, a strobe every 0.13 s,
  then eight frames close up, side and back, MotionBricks on the left, the hand-made on the right at the same frames, and the numbers):
  the walk starts and stops in real steps; the turn plants, pivots and sets off (the hand-made backpedals through zero); the idle
  shifts weight, turns the head and the shoulders; the hurt walk clutches its side, head down, and limps on; the vault lifts the hips 42 cm with the knees
  tucked over a crate; the catch-up jogs (hip bob 15.5 cm), brakes into the walk and stops square. No IK came up short on any body but
  one frame of the hurt walk.
- **To adopt (not built; a lane's work, after HQ's yes):** targets from our own poses (above); bake each clip's channels at 30 Hz into a
  small data file (about 40 channels × 30 Hz: tens of KB per clip as JSON, a few KB keyed) that Animator plays on a Walker in place of
  kidPose for that action, the root motion from the clip; foot plants already in the data; a sheet beside kidPose and a look in play
  before it replaces anything. Nothing generated at runtime.

**The recipe** (about 15 minutes from nothing, CPU only):
1. Code and model, into their own empty folder (outside the repo): `mkdir -p ~/.cache/motionbricks-dl && cd ~/.cache/motionbricks-dl &&
   GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 https://github.com/NVlabs/motionbricks.git && cd motionbricks && git lfs pull --include=
   "motionbricks/assets/onnx/soma/mmm_v6_soma_fp32.onnx,motionbricks/assets/human/**,assets/motions/soma/locomotion/**,assets/motions/soma/variations/injured_*,assets/motions/soma/jump/jump_over_obstacle_0_5m_R_001__A415.bvh"`.
   Check `shasum -a 256` of the ONNX against `git lfs ls-files -l`.
2. A venv outside the repo: `uv venv --python 3.12 ~/.venvs/motionbricks && VIRTUAL_ENV=~/.venvs/motionbricks uv pip install
   "warp-lang>=1.17.0" numpy==2.4.3 scipy==1.17.1 onnxruntime pillow usd-core==26.3 trimesh` (got warp 1.18.0, onnxruntime 1.31.1).
   No torch, no TensorRT; the weights are ONNX (protobuf data, nothing unpickled).
3. Generate (from the repo root; every Python with `-I`, paths as arguments): `nice -n 15 ~/.venvs/motionbricks/bin/python -I
   dev/motion/motionbricks/gen.py ~/.cache/motionbricks-dl/motionbricks <out dir> [scenario ...]`. mb_ort.py keeps NVIDIA's engine and
   all its Warp kernels on Warp's CPU device and swaps only the TensorRT call for onnxruntime (a stub stands in for the tensorrt import).
   **Pass NVIDIA's space transform to the engine** (`model_to_runtime`, SpaceConverter MUJOCO, as their examples do): without it the
   model is fed upside-down poses and returns bodies tilted 30° to 80° with a plausible root path (the first run here). The scenarios
   are in gen.py (SCEN): legs of (seconds, clip, clip time, speed, direction, how far ahead), steered like NVIDIA's
   docs/examples/locomotion_loop.py.
4. Export for the retarget: `~/.venvs/motionbricks/bin/python -I dev/motion/motionbricks/export.py ~/.cache/motionbricks-dl/motionbricks
   <out dir>` (one JSON per case: the 18 joints the rig needs, the head's forward, the contacts).
5. Retarget and sheet: `nice node dev/motion/motionbricks/sheet.mjs <out dir> <scenario> [--build gunner]` (the game's own util.js,
   rig.js, anims.js and prologue.js's kidPose in a vm; the hand-made side simulated with the walker's own step at 120 Hz; the PNG
   through dev/headless.mjs). The committed clips replay without the model: `node dev/motion/motionbricks/sheet.mjs
   dev/refs/motion/2026-11-01_motionbricks_spike/clips town_walk`.

Sources: [NVlabs/motionbricks](https://github.com/NVlabs/motionbricks) (README, LICENSE, docs/soma_model.md, docs/onnx_inference.md),
[the checkpoints](https://huggingface.co/nvidia/MotionBricks),
[the NVIDIA Open Model Agreement](https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-agreement/),
the sample data's licence (assets/motions/LICENSE.txt in the repository), [the paper](https://arxiv.org/abs/2604.24833).

**The build (2026-11-01, HQ's go: "adopt for the gaps only").** Four clips play in the game (js/mbclips-data.js, 52 KB; js/mbclips.js;
the setting Townsfolk motion, on): **turn** (a line's end in one movement, 3.5 s), **pause** (a line's end: stop, look round, turn on the
spot, walk back, 7.7 s), **look** and **shift** (a shopfront: a look round, the weight onto one leg then the other, 6.6 and 7.2 s).
- **Targets from our own poses only.** ours.mjs solves kidPose's stand and walk (1.15 m/s) and four standing poses authored on kidPose's
  stand (a look left and right: hdY ±1.05, cYaw ∓0.28; the weight on one leg: hx ∓0.07, pelvis tilt, the free knee forward) on the
  gunner's body; soma_pose.py turns each SOMA bone from its rest direction onto ours, twisted by the pelvis's, the chest's or the face's
  facing (clavicles, hands, fingers ride their parents, the feet flat), keeps SOMA's lengths and stands the lower ankle at 6.5 cm. Its
  bone directions match ours to the second decimal. gen2.py drives the model from those alone: no NVIDIA sample clip is read, so nothing
  the game plays derives from the evaluation-only data. The notice ("Licensed by NVIDIA Corporation under the NVIDIA Open Model
  Agreement") is kept in the data file's header.
- **The bake** (bake.mjs): the spike's retarget on the gunner (root path and facing over 0.5 s, feet locked on the predicted contacts),
  plus **the elbow poles** (eR/eL): the turn about the shoulder-to-hand line that puts our elbow where MotionBricks has it. Measured over
  every frame (elbows.mjs): no elbow ahead of its shoulder-to-hand line in any clip (the most forward is 4.7 to 5.8 cm behind it); the
  spike's forward elbows came from the sample clips' arms. 30 Hz rows of the root's right, forward and turn and 23 channels as int16
  thousandths in base64; lengths scale by a body's leg length in play.
- **The player** (js/mbclips.js) wraps TownFolk.build from outside and each walker's own step and face: a line's end is the wanted way
  turning back while the walker still walks the old one (the turn, or the pause one time in three); a shopfront person, standing, gets a
  look or a shift every 6 to 14 s (crand/cpick: only seen). The clip carries the root (a wall in its way hands back early), the Animator
  blends in over 0.25 s and back to the walker's own pose over 0.3 s, the gait's phase set by the foot that ended forward.
- **Not built, no place in ordinary play:** the stand-in's catch-up (the story's solo partner follows with a speed recomputed every frame,
  v = min(5.5, 2.5·d) in story.js, day2.js and chapter4.js: a clip with its own root would fight the steering; what it lacks is a gait,
  not a clip), the hurt walk (no place has a hurt person), the vault (no walking line crosses a crate). Each can be generated the same way
  the day a scene needs it.
- **Evidence:** dev/scenarios/mb-bodies.js shoots the dressed bodies in the game's look at a Chapel Square shopfront, each clip at three
  frames, front, 3/4, side and back, at 2 m and 0.7 m, beside what the hand-made walker does at the same moment, and one play-distance shot
  of the square as a walker turns (dev/refs/motion/2026-11-01_motionbricks_spike/bodies/). The check 'townsfolk clips'.
- **Recipe, the build's steps** (after steps 1 and 2 above): `node dev/motion/motionbricks/ours.mjs <ours.json>`; `nice -n 15
  ~/.venvs/motionbricks/bin/python -I dev/motion/motionbricks/gen2.py ~/.cache/motionbricks-dl/motionbricks <ours.json> <takes dir>`;
  `~/.venvs/motionbricks/bin/python -I dev/motion/motionbricks/export.py ~/.cache/motionbricks-dl/motionbricks <takes dir>`; `node
  dev/motion/motionbricks/bake.mjs <takes dir> js/mbclips-data.js`; `node dev/motion/motionbricks/elbows.mjs js/mbclips-data.js`. The
  takes are kept (dev/refs/motion/2026-11-01_motionbricks_spike/build/takes/), so a rebake needs no model.

## Style frames: dark characters on a dark night (2026-11-04, CS-029, FB-1215)

The user, after playing the story: "one of the biggest standout things is confliction between our black characters and even darker
envoirnment... and next to no lighting... it doesnt work. Our art direction is a mess." Before any change, three style frames to pick
from (dev/refs/look/2026-11-04-style-frames/). What the references do, and how sure we are of each point. Pages opened unless marked
*(snippet)*: only the search result was read.

**ufotable (Demon Slayer, Fate/stay night: Heaven's Feel).** Yuichi Terao, ufotable's digital team chief: correct lighting is what makes
characters sit in a background, "no matter what style they're drawn in"; shadows built from "a complex array of gradients", never flat
black; a corner kept unlit even in bright shots; fog and glow added in the compositing (satsuei) pass over the merged layers
([ANN interview, 2018](https://www.animenewsnetwork.com/feature/2018-01-10/interview-yuichi-terao-chief-of-ufotable-digital-team/.125658)).
Satsuei is ufotable's in-house stage where characters, effects, backgrounds, light and camera become one frame
([Emory film blog](https://scholarblogs.emory.edu/introtofilm2025/?p=1340), *(snippet)*;
[Sportskeeda on the director](https://sportskeeda.com/anime/demon-slayer-director-reveals-secrets-behind-show-s-jaw-dropping-animation), *(snippet)*).
A compositor's tip for night scenes: dark backgrounds make characters too dark, so the flare and the rim take the colour of the lamp
outside (orange for a warm lamp) ([Shoost tips](https://www.patreon.com/posts/shoost-tips-tips-80139319), *(snippet)*, not ufotable's own).
Not found: a ufotable interview on night lighting specifically. **For us:** the figures take the light of the place's own practicals
(our TownArt sources), and dark is a gradient, not zero.

**Blade Runner 2049 (Roger Deakins).** Silhouettes come from haze: scenes "shrouded in smog, mist, rain or snow"; one motivated source
and the rest allowed to go black ("you see what you need to see"); backlight as a mood ("One moment a character is in mysterious
backlight"); Las Vegas a "soft, orangey-red" field against cold Los Angeles
([Neil Oseman on Deakins](https://neiloseman.com/roger-deakins-oscar-winning-cinematography-blade-runner-2049/)); sets designed so a
figure stays in silhouette, and moving light patterns where there are no windows ([ASC](https://theasc.com/articles/deakins-blade-runner-2049)).
**For us:** frame B (warm lit haze, dark figures, rim) is Deakins' Las Vegas; frame A's single motivated key is his K.

**Cyberpunk: Edgerunners (Studio Trigger).** Press only: the palette carries the show ("splashes of violent red to the neon haze of
city streetlights", [Gizmodo AU](https://gizmodo.com.au/?p=1818158), *(snippet)*; [AWN](https://www.awn.com/print/animationworld/cyberpunk-edgerunners-vibrant-ode-retro-anime), *(snippet)*).
Credits disagree on the art and colour leads; the artbook has the colour guides
([Reframe's review](https://buttondown.com/reframe/archive/cyberpunk-edgerunners-artbook-review/)). Not verified: any colour-script
technique; the artbook is the source to get. **For us:** frame C (teal, magenta and amber sources, coloured light on the figures).

**Sekiro (Ashina at night, the Hirata estate).** No technical source found; a study reads the palette as low-saturation grey, brown and
dark red under moonlight and mist, the Hirata estate "a burning manor against a night sky"
([study blog](https://furikura07.blogspot.com/2025/06/game-studies-exercise-1-sekiro-shadows.html)). Unknown how Wolf is kept
readable; a capture of our own would settle it before the look pass.

**General principles.** Plan value bands (shadow floor, body midtone, highlight cap); figure and ground part by luminance, not hue;
the squint test in greyscale; lift the background with air, not the hero; a tight outer rim scaled to importance, with a luminance
backup to a coloured rim ([Gamineai, 2D but general](https://gamineai.com/blog/lighting-2d-action-game-silhouettes-rim-ambient-shader-basics-2026)).
Silhouettes emphasised by rim highlights rather than dark outlines (Valve, [GameFest 2008](https://cdn.fastly.steamstatic.com/apps/valve/2008/GameFest08_ArtInSource.pdf), *(snippet)*);
physically convincing lighting can erase the contrast play needs (Clint Hocking, via
[gamedev.net](https://gamedev.net/news/3499-splinter-cell-designer-says-modern-lighting-has-made-stealth-games-harder-to-read/), *(snippet)*).
No source gave a number for figure-ground contrast, so the frames are measured against each other (the README).

**What the frames found (measured, dev/scenarios/style-frames.js).** The game today separates its figures by their contour line alone:
the silhouette's step is 20 to 22 of 255 and only 21 to 30% of the outline steps 12 or more; their bodies (0.002 to 0.003 linear) sit on a
ground nearly as dark (body:ground 1.01 to 1.34). A, lit dark: the step doubles to 41 to 57 and 66 to 69% of the outline reads.
B, backlit: the bodies stay black (0.006) on a lit ground (body:ground 1.6 to 2.1), 68 to 73% of the outline reads. C, neon: 43 to 76,
69 to 76%. A parry's blackout takes every frame to the same dark (frame luminance 0.003 to 0.006): rule 3 reads in every one.
Then the user, on the sheet: "Why's the floor black to begin with???" The play camera looks mostly at the ground, so the ground is the
background, and A to C left it black outside the pools. **D, the lifted floor** (Hornet in 3D's pale ground, above, at night): the
ground a cool slate wet street at about 28% value, walls and sky as now, a soft contact shadow under each figure, the figures untouched:
the step 53 to 61, 75 to 83% readable, the bodies 2.4 to 2.6 times darker than the ground; D+B (with B's haze) 3.0 to 3.4.

## Ninja Gaiden 4's air route and the Bloodbath Kill (the user's reference for Vee, 2026-11-04, FB-1227)

**The user:** "This is also a fun inspiration for Vee's conbat", with https://x.com/hohonooniku/status/2117981797120434523 (a 10.8 s
NINJA GAIDEN 4 training route with Yakumo: a launcher, two bombs stuck on the enemy and blown while he's on the ground, an air dodge, Wind
Path off the enemy, an air string, a dive, then the Bloodbath Kill 血殺: a red painted card with both figures as black silhouettes, held
about 0.9 s, breaking into mist). Timed sheets and sources: `dev/refs/vee/2026-11-04_x_hohonooniku_ng4/README.md` ([the official system
page](https://teamninja-studio.com/ng4/us/system/), [Xbox Wire Japan](https://news.xbox.com/ja-jp/2025/10/21/ninja-gaiden-4-launch/),
[Yuji Nakao's dev blog](https://www.platinumgames.co.jp/dev-ninjagaiden4/article/214)).

**What we learn, for Vee (HQ's thinking room):**
- Already ours: Wind Path is Enemy Step; the air dodge is the NieR dash; the route is playable with Vee today; co-op's bombs are CS-034's
  hand-off and catch.
- The card's grammar is the lesson: at a full stop (never mid-fight), the 3D gives way to one composed, near-still tableau of shade and
  ink, then leaves as mist. For us: only at the boss kill or a wave's last body, up to about 0.8 s, no kanji (rejected 2026-09-29), never
  a colour on the taken, only on the killer's screen in co-op, as an option (CS-239).
- The bombs' idea without the tool (rule: one sword): something set during the string pays off later. Proposed: the seams her cuts leave
  open burst on her next sheathe's click (with FB-1222's sheathe-first), throwing the enemies back up.
- Nakao's design note worth keeping: strings grow stronger toward their third hit, and a power move broken later and closer gives a longer
  opening (more risk, more reward).

## The club: six club-to-fight references (2026-11-04, CS-035)

For the user's "I need you to be 50 times more creative with the club scene. THere's dance, music, a dramatic cut to fight... so much
potential...." (2026-11-04). A Haiku research pass with sources; what could not be verified is said. No source gave timestamps.

**John Wick (2014), the Red Circle.** Long takes tracking the action, choreography learned the night before by Reeves, the directors
ex-stunt coordinators (https://www.joblo.com/john-wick-the-red-circle-club/); neon blue and red with strobes, the club's levels, glass
walls and corners as the fight's structure, the crowded floor as sensory overload (a blog's reading:
https://screenagewasteland.com/that-scene-from-john-wick-2014/). The album has Le Castle Vania's "LED Spirals" and "The Red Circle"
(https://en.wikipedia.org/wiki/John_Wick_(soundtrack)); where they play is not sourced.
- **Learned:** the room's geometry is the fight's structure; the lead kept wide in frame.

**Blade (1998), the blood rave.** Pump Panel's reconstruction of New Order's "Confusion", found by Snipes at a 1996 warehouse party; a
siren-like build that drives the scene until Blade arrives and the party collapses; producer Tim Taylor: "the acid riff synched with the
blood gushing over bodies" (https://daily.redbullmusicacademy.com/2019/02/blade-303). Ceiling sprinklers re-rigged for blood, a strobe
on the camera, the vampires' delight beside the humans' horror (https://screenrant.com/blade-movie-iconic-blood-rave-scene-explained/).
- **Learned:** the crowd's ecstasy turning to horror is the wrongness; the music's collapse is the cut, no countdown.

**Sifu (2022), the Club.** The floor a fight room with rules: bottles to throw, ledges, vaultable glass walls; a cutscene and a Dancer
mini-boss close the room (https://eip.gg/sifu/guides/the-club-walkthrough). Howie Lee's score planned per level with the level designers,
electronic beats for the club ("urban wuxia"), a big-drum layer giving "a clear beat to follow"
(https://eip.gg/sifu/news/howie-lee-melds-old-and-new-on-soundtrack/, https://www.tmtpost.com/6011250.html,
https://www.gcores.com/articles/147258); readable keyframed moves over mo-cap (https://digitaltrends.com/gaming/sloclap-sifu-animation-interview).
No source found for music reacting to the fight.
- **Learned:** one clear percussion layer to dance against; readable poses; the floor's props as the arena.

**Kill Bill Vol. 1 (2003), the House of Blue Leaves.** Months of Yuen Woo-ping's choreography for a crowd; a set rebuilt on a stage for
the crane; the entry as one tracking shot; the banister run on a track matched to the runner
(https://inverse.com/entertainment/kill-bill-anniversary-crazy-88-scene-choreographer); light going from soft to high contrast as the
threat builds, the silhouette fight against blue (ASC, from a search excerpt: https://theasc.com/magazine/oct03/cover/page3.html). Whether
the black-and-white covers the whole fight or a stretch, sources conflict.
- **Learned:** light carries the change before the first hit; silhouettes against one colour.

**Hotline Miami (2012).** No club level found. The score from Bandcamp artists after the planned one couldn't be licensed, aimed at a
film score; music dropping to ambience between buildings; fast restarts (https://en.wikipedia.org/wiki/Hotline_Miami,
https://daily.bandcamp.com/features/moon-hotline-miami-interview).
- **Learned:** the music as the drive of the violence, and its drop between fights.

**Cyberpunk: Edgerunners (2022).** No club or bar breakdown found. Trigger chose and placed the base game's tracks in the edit
(https://www.dbltap.com/features/interview-studio-trigger-cd-projekt-red-cyberpunk-edgerunners); Imaishi's taste for the "a little
excessive" (https://www.slashfilm.com/1012757/why-the-director-of-cyberpunk-edgerunners-loves-michael-bay); yellow, magenta and blue.
- **Learned:** colour turned up for the action; excess as a style.

**What it gives the club** (dev/refs/lanes/2026-11-04-club.md): the beat a guide, never a snap (rule 6); one percussion layer; the drop as
the transition; the light changing first; the room's geometry as the rules; the crowd as delight, then threat; readable poses; both
players kept in frame without turning the camera (rule 5).

## Dance in games: the press as the accent (2026-11-04, CS-035)

For the club's dance (FB-1224; HQ: "how the 2.5D/3D games that did dance well ... cut a move into readable accents"). A Haiku research
pass; what could not be opened is said.

**Hi-Fi Rush (Tango Gameworks, 2023).** Off-beat presses still attack, only weaker; rhythm makes the attack stronger; the director, John
Johanas, on a pulse cue in the world (the cat) instead of a prompt, since a visible prompt makes players think they must press
(https://vice.com/en/article/88qyw5/how-a-designer-known-for-horror-made-the-musical-gaming-triumph-hi-fi-rush). Key poses on the tempo,
timings adjusted per track's BPM (https://hitmarker.net/news/syncing-music-with-gameplay-a-closer-look-at-this-rhythm-based-action-game-519880).
A search excerpt of Epic's interview says each hit is retimed to land on the beat
(https://www.unrealengine.com/en-US/developer-interviews/hi-fi-rush-was-inspired-by-shaun-of-the-dead-and-futurama, 403 on fetch: unconfirmed).
GDC 2024, "Developing 'Hi-Fi RUSH' Backwards" (https://www.gdcvault.com/play/1034256; abstract only).
- **Learned:** grade the press, never gate it; the beat in the world. **Not taken:** retiming the hit (rule 6).

**Bayonetta (PlatinumGames).** Animator Kai: an action's readability is a gather and a release in few frames; dance and ballet as source
material (https://platinumgames.com/official-blog/article/1334). No source found on the taunts themselves.
- **Learned:** an accent is a short gather and a clean release frame, then the pose.

**Persona 3/5 Dancing (Atlus).** Choreography made at several times the needed length and most of it discarded, the usable half remade
until it fit the characters; a brief glance between partners reads; practice and replay modes
(https://blog.kouhi.me/translation-p3d-p5d-official-visual-book-interview, a translation of the visual book's interview).
- **Learned:** a character's movement vocabulary is found by discarding; short windows read.

**Dance Central (Harmonix).** A patent (US8702485B2, https://patents.google.com/patent/US8702485B2/en) describes inner and outer windows per
key pose, full credit inside, falling away between, a trainer mode with no score; GDC Europe 2011 "Break it Down!"
(https://www.gdcvault.com/play/1014957/Break-it-Down-How-Harmonix, members only).
- **Learned:** graded windows forgive without snapping (the club's heat: a press's distance from the beat or the offbeat, never moved).

**Sifu (Sloclap).** About 200 moves keyframed from video when raw mocap failed the gameplay; readability against authenticity
(https://digitaltrends.com/gaming/sloclap-sifu-animation-interview).

**What it gives the club:** each press plays at once and only its grade depends on the beat; the beat lives in the body's groove and the
room (Vee's own dance, VEE_MOTION §10, under her moves); the accent a short gather and a release into a held shape; the one prompt line,
then the room teaches.

## Trailer craft and the platforms the trailer goes to (2026-11-06, trailer v5)

**Asked:** the user, 2026-11-05: "a sick hype trailer showing all functionalities and aspects of the game ... made like it's the first one
... the trailer should get the viewer extremely excited" (for LinkedIn, Reddit, sometimes Hacker News). A Haiku research pass, every claim
with its source; what was not reachable is said.

- **Gameplay first, no logo up front.** Derek Lieu: "Starting strong as an unknown game means starting with gameplay"; logos no more than
  a second each, and at the end ([Lieu, 2022](https://derek-lieu-yrd2.squarespace.com/blog/2022/9/26/three-ways-to-think-of-game-trailers);
  [Lieu, 2023](https://derek-lieu-yrd2.squarespace.com/blog/2023/3/11/i-made-the-worst-firewatch-trailer-ever)).
- **The first two seconds, sound off.** LinkedIn: "Some videos on LinkedIn may play automatically without sound as you scroll"
  ([LinkedIn help](https://www.linkedin.com/help/linkedin/answer/a565326)); TrailerFarm's rule of thumb, 1.6 s to grab a viewer
  ([Keywords/TrailerFarm, 2025](https://www.keywordsstudios.com/en/5-top-indie-trailer-tips-from-my-14-years-of-trailer-making/)). The
  often-quoted sound-off shares are self-reported (85% of Facebook views, Digiday 2016; 92% on mobile, Verizon/Publicis 2019): no
  independent recent study was found.
- **Length.** TrailerFarm: 60 s good, 90 s the outer limit; Steam Page Analyzer's 60-90 s is convention, not measured. X's standard
  accounts stop at 140 s and 512 MB ([X help](https://help.x.com/en/using-x/premium-longer-videos), excerpt); Reddit 15 min; LinkedIn page
  video up to 10 min, aspect 1:2.4 to 2.4:1 ([LinkedIn help](https://www.linkedin.com/help/linkedin/answer/a1311816)).
- **Cutting.** Sync action to the beat; layer the impacts; let shots breathe; "Don't cut fast for the sake of cutting fast" (shot lengths
  run 1.3 s to 4.25 s across his examples) ([Lieu, 2024](https://derek-lieu-yrd2.squarespace.com/blog/2024/5/5/professional-video-editing-tidbits);
  [Lieu, 2023](https://derek-lieu-yrd2.squarespace.com/blog/2023/4/23/more-trailer-editing-is-not-better-trailer-editing)). One
  player-perspective shot early, at most a couple of debug-camera shots.
- **Words.** No hype words, "show the game is good, don't tell"; one line at a time, two lines at most. End on the strongest image, then a
  slate with the title and the playable link.
- **Hacker News** wants the playable thing ("Show HN is for something you've made that other people can play with"), not a video
  ([HN](https://news.ycombinator.com/showhn.html)).
- **"Made by one person"** framed A Game About Digging A Hole's viral clip ([Spilled, 2025](https://spilled.gg/a-game-about-digging-a-hole));
  no evidence was found either way for stats cards or terminals on LinkedIn.
- **Not reached:** Reddit's and X's help pages (403), Lieu's GDC 2019 talk (members only), Mark Cooke / Trailer Cooks.

**What v5 does with it** (dev/trailer/v5/NOTES.md): a parry with the lights going out in the first 1.5 s (readable muted), the title's own
`> counterstance` as the only logo, ~98 s (the user's "every feature" over the 60-90 s norm, under X's 140 s), labels lower left one at a
time, the end card a typed fact sheet with the URL (the evolution trailer's, which the user published).

## The p(doom) music video: how a viral Claude-made video was made (2026-11-06, trailer v5)

The user, 2026-11-06: "Here's a video that was going viral the other week, made with a Claude Opus 5.5 session, and it's really
impressive how cool the video looks, extremely high quality ... The creator also shared how they made it, could be something to maybe
learn from, unless our workflow is already superior to them."

- **The video:** "i'm upping my p(doom)", mexicat (Giacomo Magnanini), YouTube 2026-09-27, 2:37, uploaded in 4K60
  (https://www.youtube.com/watch?v=5EoO5413dBY; ~197k views by 2026-11-06); its first cut on X (2026-09-24) had 1.6M views
  (https://x.com/_mexicat/status/2103108369569726802). Kept at 1080p60: `dev/refs/trailer/2026-11-06_pdoom-video_mexicat.mp4`.
- **The code and its docs (MIT):** https://github.com/mexicat/pdoom-video (3.8k stars): README, `docs/ENGINE.md` (the engine and the
  export), `docs/TREATMENT.md` (the style bible and the plates).
- **The creator's own account** (https://x.com/_mexicat/status/2103904518929055853, 2026-09-26, a thread): "this is not a one-shot
  prompt. i had a vague vision of the type of video i wanted it to be that i refined during a long conversation with claude"; the
  constraints: "maximalist typography, limited color palette, not a literal rendition of each verse, lyrics always perfectly in sync";
  Claude "spent a lot of time with whisper models and audio analysis tools to get timestamps for *everything* in the song"; "tens of small
  and big adjustments and changes of trajectory" (the HUD's p(doom) readout moved into the scenes, "and the video became way more visually
  interesting"); "approach these tools with a director mindset"; "these tools raise the floor ... the ceiling is still set by having a
  good creative vision". (It answered a one-prompt, twelve-hour Opus 5.5 run another user posted: pleometric, 2026-09-24.)
- **What it is:** kinetic typography, not footage: 17 "plates" (one module each) in one palette (ink black, bone, one hazard orange; one
  acid green owned by one 2 s moment), Archivo in many widths for the lyrics, IBM Plex Mono as the machine's voice, Cormorant for the
  prophetic lines, every sung word on its timing. The treatment's tone rules: "something is always moving, and big changes land on the
  beat (cuts on downbeats, hits on kicks/snares, camera moves that ease into downbeats) ... strong eases, holds, then snaps"; "Not slop
  ... Nothing that looks AI-generated".
- **How it is rendered:** every frame a pure function of song time (the browser preview and the export identical; three.js and
  TypeScript); the audio analysed (Demucs stems; CTC forced alignment checked against Whisper for word times; beats, downbeats, onsets and
  loudness envelopes per stem); post: bloom, halation, chromatic aberration, film grain, vignette; the export drives headless Chrome, sends
  raw frames over a WebSocket to ffmpeg (x264 CRF 16); **motion blur:** each frame the average of sub-frames over a fifth of the frame
  time, counted per 32×32 tile (12 where still, 36 for camera moves, 108-324 for whips and slams) until more samples change nothing by
  3/255; **a true 4K render** (every layer at the physical size, about 57 min for the song on an M5 Pro). Checking: stills and contact
  sheets looked at with the Read tool, a sheet at every cut; the scenes written by parallel agents, the engine by a lead.
- **Against our pipeline (dev/trailer):** the process is ours already: the user directs, many rounds, deterministic frames, the music's
  grid (ours exact: we wrote the score, they had to measure theirs), contact sheets, a check at every cut, and checks they lack (flashes at
  most 3 a second, loudness). Their render was ahead: (1) true 4K, (2) motion blur, (3) frames to the encoder without a lossy step,
  (4) post. **Adopted for v5:** true 4K through the game's own settings (Ultra at its 2160p resolution on a 2× display: `capture.mjs`
  SCALE=2, the HUD at 2× too), the 1080p cut supersampled from it, the takes encoded at 160 Mbit/s. **Not adopted:** motion blur (the
  game steps a fixed 120 Hz simulation without interpolation, so blur means re-stepping each take in sub-steps, which changes how it
  plays, costs about 8× the render, and turns the ink frames' and the parry blackout's hard cuts into one-frame fades, and those impact
  frames are the look, rule 7); their post (grain, halation, aberration would restyle the game's approved look); their typography (a
  lyric video's; the trailer's words stay few, the user's trailer rules).

## Crowds of shades told apart by their outline (2026-11-05, CS-191)

**Asked:** the user, 2026-11-04: "The characters around also look extremely generic", then "Everyone is shades" (FB-1226): variety from
the silhouette alone. The thinking room's review of the cast lane's plan (hq-think-silhouettes, 2026-11-05): "the silhouette is the face".

**References, aimed:**
- **Fan Ho's Hong Kong street photographs (1950s and 60s):** working people as dark shapes against lit streets and haze, told apart by
  what they carry, how they stand and the light, never by a face. The crowd's standard on the lifted ground ("real places look real", for
  crowds). [Phillips](https://www.phillips.com/detail/fan-ho/NY040024/106),
  [ArtAsiaPacific](https://artasiapacific.com/news/ho-fan-1931-2016).
- **Team Fortress 2's silhouette test** (Valve, "Illustrative Rendering in Team Fortress 2", NPAR 2007): each class readable by outline
  alone. Ours is the kinds' guard (no townsperson reads as a kind; no townsperson's coat reaches the ankle, the duelist's), not the
  townsfolk's goal. [Valve](https://www.valvesoftware.com/publications/2007/NPAR07_IllustrativeRenderingInTeamFortress2.pdf)
- **Inside's controlled crowds (Playdead):** they move as one. The model for the taken: their own bodies (you recognise your customers),
  one stance, the heads turning together.
- **Hollow Knight's named characters:** one signature shape each, kept everywhere; the crowd gets combinations.

**What it means for us (measured, dev/scenarios/cast-silhouette.js):** a mean IoU rewards average difference, but the failure is two
people who look alike. So each person's nearest neighbour, as masks from the play camera at the pixel size 1080p gives them (244 px tall at
10 m, 97 at 25 m). Chapter 5's 41 looks before (seeds 1-41): the worst pair 0.928 at 10 m, 10 with a near twin over 0.9; every twin was
the same plain man (about 1.00 scale, trousers, short hair, no hat, nothing carried). Loads barely show from the front, and two average
men of one height overlap over 0.92 whatever their heads, so the fix is the crowd's palette: the 41 most distinct of 200 (CAST_CROWD),
worst 0.846, no twins, with no one left plain in the generator. The taken's 5 cm glint, a ray from the play camera: a hard hat's front
brim hid it at 10 and 25 m, nothing else did.

**Umbrellas, and rain in the story (HQ, 2026-11-05):** the umbrellas show only where World.rain does (the Arcade, Explore, the
Playground). The Storyboard never puts rain in the story's places, and the lifted night (GDD 16.6) was built and judged dry, so the
campaign stays dry and no umbrella shows there. If the town ever rains in the story, that is a world-look change for the user first,
proposed with its best beat: the umbrellas dropping as the crowd turns (built: castUmbrellaDrop), the canopies falling and rolling on the
wet ground, the heads and the blue underneath.

## The club: six club-to-fight references (2026-11-04, CS-035)

For the user's "I need you to be 50 times more creative with the club scene. THere's dance, music, a dramatic cut to fight... so much
potential...." (2026-11-04). A Haiku research pass with sources; what could not be verified is said. No source gave timestamps.

**John Wick (2014), the Red Circle.** Long takes tracking the action, choreography learned the night before by Reeves, the directors
ex-stunt coordinators (https://www.joblo.com/john-wick-the-red-circle-club/); neon blue and red with strobes, the club's levels, glass
walls and corners as the fight's structure, the crowded floor as sensory overload (a blog's reading:
https://screenagewasteland.com/that-scene-from-john-wick-2014/). The album has Le Castle Vania's "LED Spirals" and "The Red Circle"
(https://en.wikipedia.org/wiki/John_Wick_(soundtrack)); where they play is not sourced.
- **Learned:** the room's geometry is the fight's structure; the lead kept wide in frame.

**Blade (1998), the blood rave.** Pump Panel's reconstruction of New Order's "Confusion", found by Snipes at a 1996 warehouse party; a
siren-like build that drives the scene until Blade arrives and the party collapses; producer Tim Taylor: "the acid riff synched with the
blood gushing over bodies" (https://daily.redbullmusicacademy.com/2019/02/blade-303). Ceiling sprinklers re-rigged for blood, a strobe
on the camera, the vampires' delight beside the humans' horror (https://screenrant.com/blade-movie-iconic-blood-rave-scene-explained/).
- **Learned:** the crowd's ecstasy turning to horror is the wrongness; the music's collapse is the cut, no countdown.

**Sifu (2022), the Club.** The floor a fight room with rules: bottles to throw, ledges, vaultable glass walls; a cutscene and a Dancer
mini-boss close the room (https://eip.gg/sifu/guides/the-club-walkthrough). Howie Lee's score planned per level with the level designers,
electronic beats for the club ("urban wuxia"), a big-drum layer giving "a clear beat to follow"
(https://eip.gg/sifu/news/howie-lee-melds-old-and-new-on-soundtrack/, https://www.tmtpost.com/6011250.html,
https://www.gcores.com/articles/147258); readable keyframed moves over mo-cap (https://digitaltrends.com/gaming/sloclap-sifu-animation-interview).
No source found for music reacting to the fight.
- **Learned:** one clear percussion layer to dance against; readable poses; the floor's props as the arena.

**Kill Bill Vol. 1 (2003), the House of Blue Leaves.** Months of Yuen Woo-ping's choreography for a crowd; a set rebuilt on a stage for
the crane; the entry as one tracking shot; the banister run on a track matched to the runner
(https://inverse.com/entertainment/kill-bill-anniversary-crazy-88-scene-choreographer); light going from soft to high contrast as the
threat builds, the silhouette fight against blue (ASC, from a search excerpt: https://theasc.com/magazine/oct03/cover/page3.html). Whether
the black-and-white covers the whole fight or a stretch, sources conflict.
- **Learned:** light carries the change before the first hit; silhouettes against one colour.

**Hotline Miami (2012).** No club level found. The score from Bandcamp artists after the planned one couldn't be licensed, aimed at a
film score; music dropping to ambience between buildings; fast restarts (https://en.wikipedia.org/wiki/Hotline_Miami,
https://daily.bandcamp.com/features/moon-hotline-miami-interview).
- **Learned:** the music as the drive of the violence, and its drop between fights.

**Cyberpunk: Edgerunners (2022).** No club or bar breakdown found. Trigger chose and placed the base game's tracks in the edit
(https://www.dbltap.com/features/interview-studio-trigger-cd-projekt-red-cyberpunk-edgerunners); Imaishi's taste for the "a little
excessive" (https://www.slashfilm.com/1012757/why-the-director-of-cyberpunk-edgerunners-loves-michael-bay); yellow, magenta and blue.
- **Learned:** colour turned up for the action; excess as a style.

**What it gives the club** (dev/refs/lanes/2026-11-04-club.md): the beat a guide, never a snap (rule 6); one percussion layer; the drop as
the transition; the light changing first; the room's geometry as the rules; the crowd as delight, then threat; readable poses; both
players kept in frame without turning the camera (rule 5).
