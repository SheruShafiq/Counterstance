# How to animate and time effects: principles for Counterstance

Research for the director's request: "extensive research into how to animate and time visual effects, you know good practices, rules and principals."
The standard every rule below serves: "good FX isn't a million particles, but it's a well choreographed well timed movements and flow of many moving parts that all need to compliment the animation and the sound."

Compiled 2026-12-08 from ~200 pages (about 130 opened, the rest seen as search results). Companion files: [checklist.md](checklist.md) (the review gate), [timing_tables.md](timing_tables.md) (numbers), [audit.md](audit.md) (our moves against the checklist), [sources.md](sources.md) (every link, and the best ten to read first). Raw research notes with every quote: `notes/`.

## How to read this

- Each rule: **the rule** in one line → why it works → numbers (at 60 fps; at 24 fps where the source is animation) → **Us:** how it applies to our cue sheets → sources and a mark.
- **SOURCED** = a named source states it. **CONSENSUS** = three or more independent sources agree. **INFERENCE** = our reasoning from the sources, or from our own approved moves. **MEASURED** = counted frame by frame by Neon (clip id given). **STUDENT** = a VFX Apprentice student's own mark on the frames of the studies the director chose (their units mix decimal seconds and seconds.frames, so never mixed with MEASURED).
- Words: *primary* = the one dominant shape of a move. *Secondary* = every quieter layer. *Hold* = an element kept still at its peak. *Spacing* = how far a thing moves from one frame to the next (close spacing = slow, wide = fast). *Ones / twos / threes* = a new drawing every 1 / 2 / 3 animation frames at 24 fps (= every 2.5 / 5 / 7.5 frames at 60): **always film drawings in this document.** For our own effects we write the step in drawn frames at 60, "step N f" (a drawing held N frames at 60); a step of 2 at 60 is not film twos. Never a bare "on 2s" for our effects without "(N f at 60)". *Ease-out* = fast first, slowing to a stop. *Ease-in* = slow first, speeding up. *Hitstop* = the freeze on contact.
- Honesty: Joseph Gilland's books and Riot's own 2017 style-guide PDF could not be opened (403 / redirect); their rules come through secondary write-ups and are marked so. Fighting-game freezes and audio-sync windows are strongly sourced. Nobody we reached publishes life spans for dust, scorch marks, shockwaves or afterimages: those numbers are ours.

## What changes most (the short version)

Re-ordered on 2026-12-08 against Neon's frame-by-frame measurements ([measured/compare.md](measured/compare.md), clip ids D01-D15, R01-R20, C01-C08) and the student timing studies the director chose (section M1). Each line says which moves it is for: **[all]**, **[instant]** (locomotion: stride, tap jump, dash, plain landing) or **[charged]** (charged, combat and special moves). A sniper beam is not a benchmark for a double jump.

1. **[all] Effects leave by changing shape, not by fading.** Break up, thin, cool in value; a blast passes through named states (the students mark them: "change", "slow down", "gone", STUDENT; D02). Nothing holds still and then dissolves. (D4, E4)
2. **[all] The primary lands alone; the rest follow in beats.** Primary on the contact frame with the sound; each other role enters 1-6 f later (60 fps: D12 +1/+2/+4, D14 +5, slams +5..+6); charged moves add one late world beat (+18 to +27 in D08, D12). Never everything on +0 (C01 fires 4 of 4 there). (F1, F2)
3. **[all] A big white area is a flash: 1-5 frames.** Neon measured blinding-white peaks of 1-5 f across the references (at 24 fps, 1-2 drawings = 2.5-5 f at 60); only thin lines stay white longer (D08's cut line). The shape may hold longer, but in grey. Our sprint stop held a white mass 18 f (C07). (B3, E3)
4. **[all] Force goes into the world, the lens and the freeze, not onto Vee.** Control keeps under 5% of the effect on the hero (D10-D12), Doom keeps the screen centre clear (D13), FF7 Remake carries a heavy hit with 3 layers and a 26 f freeze (D08). At most 3 effect layers on screen at once on locomotion and medium moves (often one on instant moves), 4-5 on heavy and ultimate. (F6) (E1, E8, G4, H1)
5. **[all] Three values, not one:** a white core, grey shapes, and black or charcoal shapes against them (D03, D06, C04's dark wake; the drawn puffs with dark cut-outs in the Jinx reel). Vee's silhouette always reads; dust never as bright as the light. (E1-E3, E5)
6. **[charged] Pressure, then release, then a reset.** Stepped build-ups that snap; on the biggest hits, a white frame and a black frame as a pair (1-2 frames each at 24 fps, 2-5 f at 60: MEASURED U01, U02, U05, U07), or a dark still beat before a second shock ("2.00 dark, 2.01 back to normal", STUDENT; D03 ≈22 f). Our two approved moves already do the build and the snap. (A5, A6, B8)
7. **[all] Rates are a tool.** Burst shapes change every frame (ones), break-up shapes are held a few frames (step 2-3 f at 60 for fast and medium dust, 4-5 f for heavy clouds), body and camera on every frame (D01, D02). (B4, B5, B6)
8. **[charged] Hit freeze, sound and camera are one event**, scaled together by weight; the camera is back at rest in about 15 f on everything below an ultimate (D13, D14). (G, H)
9. **[all] Something always carries the motion.** Burst → trail → residue, no empty frames. (F4)
10. **[all] Plan and review each element as a timeline, drawn over the frames:** start, peak, hold, change, gone, and its size and value over life, the way the students did. Then judge as motion, at the play camera, frame-stepped, sound on and off, in greyscale. (L7, L)

---

## A. The shape of an effect over time

**A1. Every effect has a wind-up, a burst, a fall-off, and (for us) a residue.**
Why: the eye reads "something is coming", "it happened", "it is over". An effect with only the middle part pops in and pops out: the "spawn and despawn" the director named.
Numbers: VFX Apprentice calls them wind-up / climax / fall-off; Jevremović anticipation / climax / dissipation, with a spell wind-up of 0.5-2 s.
Us: our WIND-UP → BURST → TRAIL → RESIDUE is this rule. Keep it; the rest of this file is about doing each phase well.
Sources: [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [Jevremović, 80.lv](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · [Riot guide via VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **CONSENSUS**

**A2. Instant moves skip the wind-up but never the exit.**
Why: a player's dash or slash cannot wait for an anticipation, but its fall-off can still be graceful.
Quote (VFX Apprentice): "a crescendo has the time to react, an instant doesn't"; for instants "we skip the anticipation and start with the action of high intensity", and "you can still dissipate them gracefully."
Us: a dash gets one value step on `press +0` (seams on), nothing more. All its craft goes into the exit.
Sources: [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [Salyh, Game Developer](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) ("As much as possible, avoid long wind-up animations; try using explosively exaggerated motions instead.") · **SOURCED (2)**

**A3. Decide for each element: impulse or rhythm.**
Why: an impulse (spark, flash, chip) bursts and dies the same way; a rhythm (cooling cracks, drifting dust, a charge) changes gradually and may loop. Timing them the same way is a common source of mush.
Quote (Dan Elder, VFX Apprentice course): "Impulse effects come to life in a strong burst, and disappear the same way."
Us: label each cue line in the sheet `impulse` or `rhythm`. Impulses get short lives and no fade-in; rhythms get curves and longer lives.
Sources: [VFX Apprentice course](https://www.vfxapprentice.com/courses/fx-timing-principles) · [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · **SOURCED**

**A4. The peak comes early: inside the first quarter of an element's life.**
Why: the peak is what the player must register; a late peak reads as lag.
Numbers: "within the first quarter of the effect's lifespan" (Riot's guide as summarised by VFX Apprentice; the only source with a number).
Us: already our rule. Check it per element, not per move: a ring that is brightest on +2 of a 6-frame life breaks it (see the audit of the double jump).
Sources: [Riot guide via VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **SOURCED (one chain)**

**A5. Pressure, then sudden release.**
Why: the snap is only felt against the hold. Japanese effects animation builds tension with held, contracted poses and irregular rhythm, then releases in one move.
Quotes: Kanada's work has "a sort of pressure in the motion itself, made up of a series of moments of pent-up tension and then sudden release" (Animetudes). Takashi Hashimoto: "what is an explosion but pent-up energy that is suddenly released?" (Full Frontal). Kanada's characters jump, stay "in a contracted pose for a few instants" and drop fast.
Us: the charged jump and ultra launch already do this and the director approved both. Carry it into katana work: an iai draw is a held tame, then one fast stroke.
Sources: [Animetudes, Kanada and the nature of animation](https://animetudes.com/2021/07/21/yoshinori-kanada-and-the-nature-of-animation/) · [Full Frontal, Hashimoto](https://fullfrontal.moe/?p=2335) · [Animetudes, Kanada the first realist](https://animetudes.com/2021/04/10/kanada-the-first-realist/) · **CONSENSUS**

**A6. Build-ups accumulate in steps, not in a smooth ramp.**
Why: a stepped build gives the eye beats to count; a smooth ramp is felt as nothing happening.
Numbers: Strive's charged 5[D] has 28 f of startup against 20 f for the uncharged 5D. Kanada's timing "oscillates between 1s, 2s, 3s and 4s without any regularity" (Animetudes, Maetel's fall).
Us: the charged jump's five stage beats (each with cracks, a dark step, a camera kick) are why it reads. Every charge (sprint charge, future katana charge) should step on beats, 6-10 f apart, each beat a little bigger.
Sources: [Dustloop, Sol frame data](https://www.dustloop.com/w/GGST/Sol_Badguy/Frame_Data) · [Animetudes, Directing Kanada](https://animetudes.com/2021/05/15/directing-kanada/) · **SOURCED + INFERENCE** (from our approved moves)

**A7. Plan the fall-off as its own phase, triggered by the end of the move.**
Why: the exit is where most "spawn and despawn" happens. Driving it from an END anchor lets the move's length change without re-timing the exit.
Quote (VFX Apprentice): "Fall off is how your effect fades away or dissipates after the main event has already happened." Jevremović fires dissipation from an END trigger on its own layer.
Us: every sheet needs explicit `end` / `deep` lines, not just lifetimes on the burst particles.
Sources: [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · **SOURCED (2)**

**A8. Pace reads as intent.**
Why: the same effect timed faster reads as aggressive, slower as calm. A gentle beam becomes a harmful one by changing only its timing (Keyserito).
Numbers (heuristic, one source): faster than a heartbeat reads aggressive; healing effects under 60 BPM.
Us: Vee's movement should feel fast and clean (short, crisp lives); the charge beats can breathe slower so the release contrasts.
Sources: [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [RealTimeVFX, block-ins and timing](https://realtimevfx.com/t/block-ins-and-timing/29830) · **SOURCED**

---

## B. Timing: frames, holds and rates

**B1. Timing and spacing are two decisions.**
Why: timing is how many frames; spacing is where the thing is on each of them. Same frame count, different spacing = a different feeling.
Quotes (Full Frontal): "timing is an objective quality of the motion, and spacing is more subjective and relative"; "timing and spacing don't exist apart from each other." Iso and Imaishi are "both mostly on 3s" but "Iso's spacings are very close, while Imaishi's are as wide as can be."
Us: a cue line has a frame (timing) and needs a curve (spacing). A line with a start, an end and a linear lerp has only half the decision.
Sources: [Full Frontal, timing and spacing](https://fullfrontal.moe/animation-fundamentals-timing-and-spacing/) · [VFX Apprentice](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) ("The more dense the frames are on the chart, the slower your animation moves.") · **CONSENSUS**

**B2. Hard hits arrive in one step: the violence is the size of the gap.**
Why: no in-betweens means the eye never sees the thing travel; it is simply there.
Numbers (Thomas & Johnston, via Full Frontal): 0 in-betweens, "His head is nearly snapped off"; 1, hit by a brick; 2, a nervous twitch; 3, dodging; 4, a crisp order. Canmom gives a hammer blow 2-3 in-betweens. Kanada's hits: "long moments of anticipation and then sudden, very fast motion on the hits."
Us: the primary is drawn **whole** on its first frame (cracks, star, web): already our rule and right. Never grow a primary in over several frames; grow only the things that follow it. Note from the code: toon dust does **not** start at full size; `FX.toonDust` spawns each lobe at 0.35 of its radius (js/fx.js:283) and pops it to full over about 3 frames, then swells slowly (js/fx.js:453). Right for dust, which follows the primary; wrong if dust is ever used as a primary.
Sources: [Full Frontal](https://fullfrontal.moe/animation-fundamentals-timing-and-spacing/) · [canmom, smears](https://canmom.art/animation/smears) · [Animetudes, Directing Kanada](https://animetudes.com/2021/05/15/directing-kanada/) · **CONSENSUS** (counts differ per blow)

**B3. Hold the peak for a short, deliberate time.**
Why: a held frame on a peak is read as a punch; a peak that starts fading at once reads as a blink. Holds are what make an effect feel designed.
Numbers: Kanada, "there's a hold that lasts 6 frames"; "two poses on 3s, one on 4s as he settles"; gun fire "on 1s and takes up two frames". Chris Graf's hidden frames in an explosion last "about two or three frames". At 60 fps: 2-6 drawings at 24 fps = 5-15 frames.
Us: the approved charged jump holds its web at full white +1..+5 and the ultra launch +1..+4. That is the model. Medium moves: hold 2-3 f; heavy 3-5 f; ultimate 4-5 f ([timing_tables.md](timing_tables.md)). **Pure white is capped at 5 f** (E3): by frame 6 a held peak has stepped off white into light grey, though its shape may hold longer.
Why game holds are about half the film holds above (2-5 f against 5-15 f): the film numbers count a held drawing, shape and all, in a shot the viewer only watches; Neon measured the games' and films' **pure-white** peaks at 1-5 f (timing_tables.md § 5a), and in a game the player needs the next frame back for control while the camera keeps moving. INFERENCE from those two facts.
Sources: [Animetudes, Kanada style in context](https://animetudes.com/2021/03/06/the-kanada-style-in-context/) · [Toon Boom, explosive 2D FX](https://www.toonboom.com/?p=13744) · **CONSENSUS** on 2-6 animation frames

**B4. Default effects to twos; ones for the fastest accents; threes and fours for weight.**
Why: a held drawing reads as deliberate and crisp; updating every frame "softens everything".
Numbers: twos = 12 drawings/s (5 f at 60); ones = 24 (2.5 f; Full Frontal notes "around 16" in practice); threes = 8 (7.5 f), "mainstream" in Japanese TV anime; fours = 6 (10 f). Art Babbitt: twos give "a crackly, crispy look. While ones are weak and soften everything." Williams: "use twos for normal actions and ones for very fast actions." Sony Imageworks' particles and debris were "played on 2s".
Us: our effects all update every frame at 60, which is why the toon dust reads soft and video-like. Try a per-element **step clock**, written in drawn frames at 60: fast and medium dust and debris shapes held **2-3 f**, heavy clouds **4-5 f** (film twos would be 5 f, threes 7.5 f; a game camera moves with the player, so start shorter and lengthen by eye; INFERENCE), cracks grow in steps, while positions of fast things (sparks) and the camera stay on every frame.
Sources: [Animation Obsessive, frame-rate modulation](https://animationobsessive.substack.com/p/a-subtle-art-with-visceral-power) · [Full Frontal](https://fullfrontal.moe/animation-fundamentals-timing-and-spacing/) · [VFX Voice, stylised effects](https://www.vfxvoice.com/the-return-of-hand-drawn-and-stylized-effects-animation/) · [ja.wikipedia, limited animation](https://ja.wikipedia.org/wiki/リミテッドアニメーション) · **CONSENSUS**

**B5. Change the rate inside one effect.**
Why: rhythm changes the force while the shapes stay the same. Kanada "usually changed the timing to give his action more impact" (Kozuma); debris by Takashi Nakamura moves on holds that "oscillate freely between 1s, 2s, 3s and sometimes 4s."
Numbers: a classic cartoon shot timed "two on twos, one on fours, two on twos, one on threes"; Hashimoto puts the foreground explosion on ones and the two background ones on twos.
Us: inside one effect, run the burst every frame, the break-up at step 2-3 f at 60, the settling residue at step 4-5 f at 60. Keep to two or three rates per move (INFERENCE).
Sources: [Full Frontal, Kozuma](https://fullfrontal.moe/shinsaku-kozuma/) · [Animetudes, Takashi Nakamura](https://animetudes.com/2021/05/30/takashi-nakamura-spotlight/) · [Full Frontal, Hashimoto](https://fullfrontal.moe/?p=2335) · [Wave Motion Cannon, frame-rate modulation](https://wavemotioncannon.com/2016/12/31/an-introduction-to-framerate-modulation/) · **CONSENSUS**

**B6. Run the camera on a faster clock than the stepped art.**
Why: the screen's motion must read as continuous even when the drawings are stepped.
Numbers: Demon Slayer shot analysis: characters at 12 fps, camera shake at 24 fps.
Us: camera kicks and shake stay on every frame at 60; stepped clocks apply only to effect shapes.
Sources: [Siraudin, Demon Slayer visual grammar](https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar) · **SOURCED (one analysis)**

**B7. Uniform timing is the enemy: vary it within a cluster.**
Why: identical lives, sizes and delays read as a machine.
Numbers: Pixar's delay between dust poofs "followed a 'modified power law distribution'" (VFX Voice). Gilland (secondhand): "it is important to avoid symmetry when designing or animating special effects." Hashimoto: "every single explosion in this sequence is unique", avoiding "the same few frames in cycle."
Us: inside a dust kick, give each shape its own birth offset (0, 1, 1, 3, 6 f, not 0, 0, 0, 0), its own life and size from a skewed distribution (one big, two medium, several small).
Sources: [VFX Voice](https://www.vfxvoice.com/the-return-of-hand-drawn-and-stylized-effects-animation/) · [Full Frontal, Hashimoto](https://fullfrontal.moe/?p=2335) · Gilland via a student blog (snippet only) · [Animation Obsessive](https://animationobsessive.substack.com/p/a-subtle-art-with-visceral-power) · **CONSENSUS**

**B8. Smears and impact frames are punctuation: brief and rare.**
Why: a smear stands in for motion blur and connects a fast move; an impact frame (a black, white or inverted frame) supports the hit. Both die when repeated.
Numbers: smear "over 1-2 frames" (Wikipedia); canmom: "This smear lasts only one frame, so it works on an entirely subconscious level"; "keep 'em brief"; "If every frame is smeared out, it instead looks like your character is a funny shape." Impact frames: Kanada made them "black or/and white; they would not hide the impact, but rather support it." Repeated ones became "the tired speed lines and repetitive impact frames" of the 1990s (Animetudes). A strike in Demon Slayer is a single-frame pose change (Siraudin).
Us: light and medium moves get none. A heavy move may use one 1 f ink frame. Heavy, ultimate and parry **climaxes** may use the 2 + 2 f white-field / black-field pair, plus a 2 f dark settle on ultimates only (M7, M8). Everything goes through the flash budget, at most 3 a second (`FX.flashOK`, js/fx.js:181). Our current ink frame (1 f, release only, behind the `inkFrames` setting) fits the heavy case. For katana cuts: one smear frame along the blade path at the fastest point, not a trail every frame.
Sources: [canmom, smears](https://canmom.art/animation/smears) · [Wikipedia, smear frame](https://en.wikipedia.org/wiki/Smear_frame) · [Animetudes, Kanada style](https://animetudes.com/2021/03/06/the-kanada-style-in-context/) · [Animetudes, the 1990s](https://animetudes.com/2021/06/04/the-new-generation-of-the-1990s/) · **CONSENSUS** on brevity; impact-frame length is snippet-level ("split second")
Added 2026-12-08 (the director's chosen studies): an impact frame works below reading. Riot's 2XKO effects artist: impact frames "are almost always too fast to truly comprehend, but their effect is felt regardless." The student Jayce study (STUDENT, sheet_study_b) shows a climax built from **several** impact frames: "1.2 impact, 1.23 yellow, 1.25 blue, 1.3 yellow, 1.31 blue, 1.6 yellow, 1.66 blue, 2.00 dark, 2.01 back to normal". MEASURED (Neon, native 24 fps, U02): the run is 20 frames (50 f at 60), phrased 1-1-1-1-6-1-8-1, the long holds alive only because the cracks keep spreading, and it ends on one pitch-black frame. That is a film's once-a-season climax, not an every-hit tool: for us, a pair or three on heavy, ultimate and parry climaxes only (M7), inside the 3-a-second flash budget (`FX.flashOK`, js/fx.js:181).
Sources: [VFX Apprentice, 2XKO interview](https://www.vfxapprentice.com/blog/2xko-vfx-artists-interview) · `user_refs/sheet_study_b.jpg` · **SOURCED** (one artist) + **STUDENT**

**B9. A player action's wind-up is short; a threat's telegraph is long.**
Why: the two sources that disagree are talking about different things. Players hate waiting for their own move; they need time to read an enemy's.
Numbers: a blog (weak, unverified origin) gives telegraph onset 120-220 ms (7-13 f) and hold 250-550 ms (15-33 f); Jevremović 0.5-2 s for a spell.
Us: Vee's moves: 0-6 f visible wind-up unless the move is a charge. The Taken's attacks later: long, readable telegraphs.
Sources: [Salyh](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) · [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · **DISPUTED, reconciled by INFERENCE**

---

## C. Spacing and curves

**C1. Nothing moves, grows or fades at a constant rate.**
Why: constant-rate motion reads as a machine; real motion accelerates and decelerates. Gilland's own complaint about effects work (snippet) is timing that is "often constant and flat."
Quote (Salyh): "Adding some acceleration and deceleration to your animations will give them a sense of weight." Riot's guide (via two write-ups) treats linear timing curves as damaging to immersion.
Us: already a rule ("no linear fades"). Extend it to **size and position**, not only alpha.
Sources: [Riot via VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · [gdad.wiki summary of Riot's guide](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [Salyh](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) · **CONSENSUS**

**C2. Bursts start fast and stop slowly; falls start slowly and speed up.**
Why: an explosion spends its energy at once and then drags; gravity accelerates. Japanese animators pack in-betweens toward one key: 後詰め "starts quickly and stops slowly", 先詰め gives "the impression of starting slowly and accelerating toward the end" (Mynavi). Herrera: explosion particles grow on a logarithmic curve, "expanding quickly and then slowly."
Numbers: Mynavi's example packs three in-betweens at 1/2, 3/4, 7/8 of the distance: that is an ease-out with each step half the last. In easing terms: expansions, thrown dust, shockwave radius = ease-out (cubic or exponential); chips falling, seam light draining, residue fading at the very end = ease-in.
Us: name the curve on every cue line that changes over time: `easeOutExpo` for a ripple radius, `easeOutCubic` for a dust shape's growth, gravity (ease-in) for chips, `easeInQuad` for the last step of a residue fade.
Sources: [Mynavi, 先詰め/後詰め](https://news.mynavi.jp/techplus/article/kurieita-23/) · [Herrera, Game Developer](https://gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite) · [easings.net](https://easings.net/) · **SOURCED + INFERENCE** (curve names)

**C3. Expand fast, hold the final size briefly, then let it thin.**
Why: the player needs a moment to read the size of the area; but lingering at full value adds noise.
Numbers: none sourced in seconds. Herrera: a slower lingering phase after expansion lets players register the final size. Riot: keep linger short.
Us: a pressure ripple reaches ~80% of its radius in the first third of its life, then crawls the rest while its width and value fall to nothing.
Sources: [Herrera](https://gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite) · [Riot via VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **DISPUTED, reconciled by INFERENCE**

**C4. A hit reaction comes in fast and settles slowly, with no blend into it.**
Why: a crossfade into a hit makes the body float; the energy must arrive at once.
Quotes (Dead Mage dev blog): "It should start very quick but ends slowly"; "the cross fade times should be equal to zero while transitioning to hit animations."
Us: for katana hits on the Taken (later): zero blend into the hit pose; effects keyed to the first hit frame.
Sources: [Game Developer, the role of animations in hit effects](https://www.gamedeveloper.com/programming/the-role-of-animations-in-hit-effects) · **SOURCED (1)**

---

## D. Shape: design, direction, break-up

**D1. Animate the energy, not the particles.**
Why: every wave, flame, plume or crack is the visible result of a force with a direction. Draw that path first and the shapes follow it.
Quotes: Gilland (secondhand, via an Autodesk paper): "As special effects animators, we do not animate things, we animate energy." Kanada: "it is not the drawings that are moved, but rather the shapes that are drawn"; "Energy, through rhythm, is the core of animation."
Us: write each move's energy path in one line at the top of its sheet ("force goes down through the boots, out along the floor, back up her legs"). Every element must sit on that path. Golden lines "spawning out of nowhere" were elements with no path.
Sources: [Animetudes, Kanada and the nature of animation](https://animetudes.com/2021/07/21/yoshinori-kanada-and-the-nature-of-animation/) · Gilland via [AWN](https://www.awn.com/animationworld/animated-scene-elemental-magic-classical-art-hand-drawn-effects-animation) (403, snippet) and the Autodesk Energy-Brushes paper (snippet) · **SOURCED** (Gilland secondhand)

**D2. Shape language follows the material: curves for smoke, liquid and fire; straight angles for rigid energy.**
Why: the silhouette says what the stuff is before its motion does.
Quotes (Animetudes on Kanada): "In stark opposition with the liquid fire effects, which relied on curves, his late style mostly uses straight lines"; lightning is "made up of many angles and rigid lines."
Us: cracks, seams, sparks and slivers = straight, angular, hard (right as they are). Dust = clustered rounded lobes with hard edges. Pressure = smooth arcs. Do not mix: a ring of straight dashes reads as UI.
Sources: [Animetudes, Kanada and the nature of animation](https://animetudes.com/2021/07/21/yoshinori-kanada-and-the-nature-of-animation/) · **SOURCED (one essay)**
Added 2026-12-08: lightning strikes, it does not travel. VFX Apprentice (Elemental Foundations): "One of the biggest mistakes when drawing lightning effects is designing it to travel across the screen. This actually results in slowing down the entire effect. Getting acquainted with different styles of flash frames will help you avoid this issue!" The students' Jayce and Jinx shots draw each bolt whole on its frame, asymmetric and jagged, and replace it on the next (STUDENT / sheets). MEASURED (Neon, U01, U02, U04, U05, U07): every bolt is redrawn whole on every frame at 24 fps (a new drawing every 2-3 f at 60); U02's lightning even drops away for 2 frames during a camera whip and returns thicker right before contact. Us: Weight arcs and cracks are drawn whole in one frame and redrawn at a new angle, never grown along their length; a crack that spreads does it in 2-3 whole steps.
Sources: [VFX Apprentice, Elemental Foundations](https://www.vfxapprentice.com/courses/elemental-foundation) · `user_refs/sheet_study_b.jpg`, `sheet_arcane_reel.jpg` · **SOURCED** (one school) + **STUDENT**

**D3. Direction lives in the still shape; the front is brightest.**
Why: one paused frame should tell you which way the move went.
Quotes: Riot: "Projectiles should convey the direction they're traveling, even without motion." Kevin Leroy (Riot VFX): directionality is "the most important thing"; "You don't want your hot point to be offset compared to the actual collision box." VFX Apprentice's Riot summary: make the front of a moving shape the brightest, highest-contrast part.
Us: dust thrown opposite the push, sparks fanned along travel, afterimages behind; a centred, symmetric shape (a ring around her) has no direction and is the weakest choice for a directional move.
Sources: [Riot, clarity in League](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) · [80.lv, Kevin Leroy](https://80.lv/articles/constructing-vfx-worthy-of-league-of-legends/) · [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **CONSENSUS**

**D4. Dissipate by breaking the shape apart, then fade the pieces.**
Why: a whole shape that simply turns transparent looks like a video layer fading; a shape that splits, thins and shrinks looks like matter running out of energy.
Quotes: Gilland, *Elemental Magic* p.201 (secondhand, via a student blog): "Upon dissipation, smoke breaks down into smaller shapes rather than fades out with opacity." Pixar's poofs used "subdividing the cloud shapes over time instead of decreasing the opacity" (VFX Voice). Seidel (stylised Zelda-style VFX) still used a faster fade at the end: split first, then fade the fragments.
Us: the single biggest change for our dust and light. Dust shapes subdivide into 2-4 smaller lobes, drift apart, then thin. Cracks cool white → grey, then break into short segments that drop out one by one (the ultra launch already does this, and it is approved). Avoid noise or dither erosion on a hard toon shape: it reads as static, not as break-up.
Sources: [VFX Voice](https://www.vfxvoice.com/the-return-of-hand-drawn-and-stylized-effects-animation/) · [80.lv, Seidel](https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/) · Gilland via [student blog](https://le289293.blogspot.com/2020/12/fx-blog-smoke-plume.html) (404 on fetch; snippet) · [Toon Boom, Graf](https://www.toonboom.com/?p=13744) ("I have to think about design elements in every single drawing as it changes.") · **CONSENSUS** (2 read, 1 secondhand)

**D5. Clusters, not single shapes: big, medium, small, asymmetric.**
Why: one blob reads as a sticker; a cluster with a clear big shape and smaller satellites reads as dust.
Numbers: no source gives counts or ratios (gap). Gilland (secondhand): particles too alike in shape, size and spacing look unnatural.
Us: a hard dust kick = one lead lobe, two or three medium, a few small, born over 3-6 frames, biggest first.
Sources: Gilland via student blog (snippet) · [VFX Voice (Pixar power law)](https://www.vfxvoice.com/the-return-of-hand-drawn-and-stylized-effects-animation/) · **INFERENCE** (supported)

**D6. Shapes gather and scatter around points of tension, and come apart fast.**
Quotes (Animetudes on Kanada): "the lines gather and disperse around and from points of tension"; such figures "are fragile and come undone as quickly and unexpectedly as they appeared."
Us: the charge pulls matter inward to the boots (gather), the release throws it out (disperse). Already in the charged jump; use it for the katana charge and parry.
Sources: [Animetudes](https://animetudes.com/2021/07/21/yoshinori-kanada-and-the-nature-of-animation/) · **SOURCED (one essay)**

**D7. A shockwave is one readable energy shape that dims outward, not a drawn ring.**
Quote (Kozuma on Kanada's shockwave): "a sort of shockwave with the light getting dimmed out in all directions"; when the 3D team missed it, "it just looked like a big round bullet moving around with effects surrounding it."
Us: our pressure ripples should be a refractive bend or a thick-to-thin band that loses value as it travels, never a constant-weight white circle line.
Sources: [Full Frontal, Kozuma](https://fullfrontal.moe/shinsaku-kozuma/) · **SOURCED (anecdote)**

**D8. Hand-made shapes: hard and soft edges together, no photographic or noisy textures.**
Why: a mix of hard and soft edges reads as designed; procedural noise reads as generic.
Sources: Riot's guide via [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) and [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [80.lv, Leroy](https://80.lv/articles/constructing-vfx-worthy-of-league-of-legends/) · **SOURCED**
Us: our hard grey dust fits; give each lobe one soft inner value step (a darker underside) so it is not a flat cut-out.

---

## E. Value, colour and hierarchy

**E1. The hero's silhouette outranks every effect.**
Why: the player tracks Vee by her shape. An effect line at her rim's value crossing her body erases her.
Quotes: Riot: "Silhouettes are the single most important thing for champion recognition in League." Overwatch heroes had to be "immediately identifiable in the middle of battle" (Cook & Becker). A failure case: "The hero's silhouette is barely visible!" (Angstadt).
Us: **0 frames** of an effect at her rim value covering her head or torso on locomotion and air moves (stride, jumps, dashes, landings, stops); **at most 2 frames** on heavy moves and hero flashes. Floor webs under her darken or break where her legs are; rings never centre on her torso. (The same wording is in checklist Q3; Neon's study_template.md says the same in its gate line.)
Sources: [Riot, clarity](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) · [Cook & Becker, Designing Overwatch](https://www.cookandbecker.com/en/article/378/designing-overwatch.html) · [Angstadt, Game Developer](https://www.gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game) · **CONSENSUS**

**E2. One primary at the highest value; everything else quieter.**
Why: "Contrast draws attention, and if everything is drawing attention, nothing will" (Angstadt).
Numbers: Riot's guide (via gdad.wiki): the primary has high value, opacity and a clear silhouette; the secondary has lower value, a simpler or softer shape, lower opacity. Jevremović: climax "Biggest Contrast, High Saturation."
Us: already our rule. Make it measurable: in any frame, the primary is the brightest effect pixel; dust and secondaries sit at least two value steps below. In numbers, on the greyscale capture with bloom off: pure white (230-255) only for the flash and the primary's peak; dust's brightest pixel at most about **170 of 255** (where the grey dust of commit 9d603f5a renders) and at least about 60 below the primary's peak. Starting values, INFERENCE; tune by eye.
Sources: [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · [Angstadt](https://www.gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game) · **CONSENSUS**

**E3. Keep most of an effect in the mid-tones; pure white only for the flash.**
Quotes: Riot (via gdad.wiki): "Avoid using 100% or 0% values, as it can be confused for the game environment or UI." VFX Apprentice: keep most of an effect in mid-tones and save the brightest values for the instant impact flash.
Us: matches our "brightest white reserved for a 1-2 frame flash". It also means the **dust is mid-grey**, never cream or near-white (see the audit of the sprint stop).
Sources: [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **SOURCED (Riot, two write-ups)**

**E4. Value falls as an effect ages.**
Why: the exit is "secondary": quieter by definition.
Quotes: Riot (via gdad.wiki): "Outros should be considered as a secondary effect; with a lower value, saturation, and opacity." Jevremović: dissipation "Low Contrast, Low Opacity."
Us: white → cool grey cooling is exactly this. Apply it to everything: dust darkens as it thins, sparks drop value as they slow, afterimages grey out in age order.
Sources: [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · [VFX Apprentice, timing](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · **CONSENSUS**

**E5. Light needs dark around it.**
Quote (Leroy): "A glow alone is often not really enough." Darkening a 0.5 background to 0.2 raises the glow's headroom from 0.5 to 0.8.
Us: the charged jump's darkHold step is this; the black suit is our best asset. Do not lift the floor with dust brighter than the floor light.
Sources: [80.lv, Leroy](https://80.lv/articles/constructing-vfx-worthy-of-league-of-legends/) · **SOURCED**

**E6. Bloom only on true emitters; if it spreads to the wrong things, raise the emitter, not the threshold.**
Quotes (Don McCurdy): "Emissive surfaces intended to bloom should have higher total luminance than the surrounding scene"; "If you can't isolate the effect to the intended surfaces, the surfaces are probably not bright enough."
Us: our selective bloom: seams, crack light and the flash bloom; dust, chips and afterimages never.
Sources: [Don McCurdy, emission and bloom](https://www.donmccurdy.com/2024/04/27/emission-and-bloom/) · **SOURCED**

**E7. Attention matches importance: size, value, duration and screen share scale with the move.**
Quotes (Riot): "the amount of attention an ability grabs should match its level of importance"; "Spells with big gameplay effects can and should be noisy, to a degree"; "noise should be kept minimal." Riot's guide has six importance tiers, each raising size, saturation, opacity, value range and movement.
Numbers (weak, one blog): a single impact covers at most 12-18% of the viewport.
Us: rank Vee's moves (stride < tap jump < dash < double jump < brake < heavy landing < charged release < ultra launch) and check every element against the rank in the review.
Sources: [Riot, clarity](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) · [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · **CONSENSUS**

**E8. Control the amount of information: erase what does not help.**
Quotes (Shinsaku Kozuma, Kanada school): "the most important thing in animation is to properly control the amount of information"; "you need to be able to realize when some things aren't necessary and to erase them"; "If you want to show the character's movement, maybe some of the effects aren't needed." On many layers: "they can't tell when a certain cel is going in the way of the overall effect."
Us: before adding a layer, name what it tells the player that no other layer does. Review the whole move's layers together, not one at a time.
Sources: [Full Frontal, Kozuma](https://fullfrontal.moe/shinsaku-kozuma/) · [Riot via VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) ("do not stack too many layers") · **SOURCED (2)**

**E9. With a white-only palette, role is carried by shape and timing, not hue.**
Why: games separate threat from ally by hue (Riot, GamineAI; Demon Slayer: "blue for the sword, purple for the enemy, gold for the sparks"). We have only white, grey and (for the Taken) electric blue.
Us: Vee = straight lines, crisp onsets, white. The Taken = electric blue, distinct shapes. Dust = grey lobes. Never tint Vee's elements blue (the double jump's pale-blue needles break this).
Sources: [Siraudin](https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar) · [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · **INFERENCE** from sourced practice

---

## F. Layers, overlap and follow-through

**F1. Build a move from separate elements, each with its own timing, and stagger their exits.**
Why: overlap is what makes many parts read as one flow. If everything enters and leaves together, it is one object popping.
Numbers (Leroy): hit elements fade in order: main glow first, then lens flare, then sparks, small bokeh dots last; secondary sparkles linger longer than the trail. Riot's guide: each effect has a primary and a secondary element.
Us: our entries cascade well (the approved moves fire at +0, +1, +2, +3, +4, +5). Our exits do not: most elements leave together. Write exit lines too: glow off first, the big shapes break up next, small bright flecks last.
Sources: [80.lv, Leroy](https://80.lv/articles/constructing-vfx-worthy-of-league-of-legends/) · [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · **CONSENSUS**

**F2. Secondaries follow the primary by 1-5 frames, biggest first, one layer per frame.**
Why: the eye catches the primary, then reads each follower as a consequence.
Numbers: no external source gives frame offsets between layers (gap). Our two approved moves cascade one layer per frame from +1 to +5.
Us: keep it. Never two new layers on the same frame unless one is tiny.
Sources: **INFERENCE** from our approved evidence; supported by the overlap principle (Leroy, above)

**F3. Different layers can run at different rates.**
Numbers: Hashimoto: the near explosion on ones, the far ones on twos. Disney 1940: "We want this scintillation animation put on two's" while elsewhere the Blue Fairy "moves on twos while her gown twinkles on ones."
Us: the burst every frame, dust at step 2-3 f at 60, residue at step 4-5 f at 60 (B4, B5).
Sources: [Full Frontal, Hashimoto](https://fullfrontal.moe/?p=2335) · [Cartoon Brew, Fantasia sweatbox notes](https://cartoonbrew.com/?p=109312) · [Animation Obsessive](https://animationobsessive.substack.com/p/a-subtle-art-with-visceral-power) · **SOURCED**

**F4. Something always carries the motion: hand off from burst to trail to residue.**
Why: an empty frame between beats is where an effect "despawns". Sucker Punch: "everything needed to move" (Vainio); Salyh: "keep something moving on-screen at all times."
Us: the ultra launch is the model: the web breaks up as the afterimages start, the afterimages give way to floor ribbons. The sprint stop before slice 4 had 25 empty frames; landings have no trail at all into the recovery.
Sources: [PlayStation Blog, Vainio (Ghost of Tsushima)](https://blog.playstation.com/?p=345372) · [Salyh](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) · **SOURCED (2)**

**F5. Follow-through belongs to the body as well as the effect.**
Why: classical follow-through and overlapping action: parts that drag (hair, hems, cloth) arrive after the body stops and overshoot.
Us: our cloth impulses (hair and hems thrown, overshoot at `deep`/`end`) are effects too; give them cue lines with frames like any other layer.
Sources: the 12 principles as taught (follow-through and overlapping action); **INFERENCE** for our cue sheets

**F6. Fewer layers that read, not more that mush.**
Riot (via VFX Apprentice): do not stack too many layers. Kozuma: Toei films were "animated on 2s with a single cel layer"; now "everything's scattered on multiple cels."
Us: at most **3** effect layers on screen at once on locomotion and medium moves (often 1-2 on instant moves), **4-5** on heavy and ultimate moves, kept apart in space and value rank. (Corrected 2026-12-08: an earlier 3-5 / 5-7 did not match the measured references, D04, D05, D07, D08, or the top ten.)
Sources: [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · [Full Frontal, Kozuma](https://fullfrontal.moe/shinsaku-kozuma/) · **SOURCED**; layer counts **INFERENCE**

---

## G. Hit freeze (hitstop) and impact

**G1. On a clean hit, freeze both bodies for the same frames.**
Quote (Sakurai, Famitsu column, fan translation): "With hitstop, both you and your opponent freeze for the exact same amount of time." "When you strike the opponent, both parties momentarily freeze, emphasizing the power of impact. It's a crucial effect."
Sources: [Source Gaming translation](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/) · [SmashWiki, hitlag](https://www.ssbwiki.com/Hitlag) · [Dustloop, BBTag esoterica](https://www.dustloop.com/w/BBTag/Esoterica) · **CONSENSUS**

**G2. Scale the freeze with weight, gently, and cap it.**
Numbers: Xrd light 7 f, heavy ~10 f (Lin et al.); Accent Core levels 1-5 = 11-15 f; Strive heavies 16-20 f; Smash 15% hit = 8 / 10 / 15 f by game, capped at 20 or 30 f. Super freezes 28-44 f. See [timing_tables.md](timing_tables.md).
Quote (Lin et al.): "freeze small taps for fast and light combos to create rhythm and freeze more frames for a pumped attack to amplify the power."
Us: movement launches use 2.6 f (charged jump) and 4.2 f (ultra launch). For katana hits start at light 4-6, medium 7-10, heavy 11-15, finisher/special 16-20 and tune. Write the freeze per move in the sheet.
Measured (Neon): NieR slash 5 f (R16), Hi-Fi Rush parry 4 f (R18), Sifu parry 6-8 f (R19), Strive heavy slash 15 f (R17), FF7 Remake heavy cleave **26 f** (D08). FF7R's slow, committed heavy sits above our heavy band; that is a choice for rare, big hits, not a default (section M).
Sources: [arXiv 2208.06155, Lin et al.](https://arxiv.org/pdf/2208.06155) · [Dustloop GGACR frame data](https://www.dustloop.com/w/GGACR/Frame_Data) · [SmashWiki](https://www.ssbwiki.com/Hitlag) · **CONSENSUS**

**G3. During a freeze the struck body shakes; the world keeps moving.**
Quotes: Sakurai: "we solve this problem by having the characters vibrate visually, but keep the hurtbox locations static." Dustloop: "Objects experiencing hitstop are frozen in place, but other objects are unaffected."
Us: our `real` clock is right: sparks, the flash, the front and the camera play through the freeze while the bodies hold. Add a 1-2 px vibration to the struck body during katana hit freezes.
Sources: [Source Gaming](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/) · [Dustloop BBTag](https://www.dustloop.com/w/BBTag/Esoterica) · **SOURCED (2)**

**G4. Hit freeze, sound and camera are the three things that make impact; drop one and it weakens.**
Quote (Lin et al., study of 16 action games): "hit stop, sound coherence, and camera control may strongly influence players' impact feel"; "The lack of even one of the three features will weaken the performance of impact feel."
Us: every contact line in a sheet carries all three: freeze, sound, camera. The effect is the fourth.
Sources: [arXiv 2208.06155](https://arxiv.org/pdf/2208.06155) · **SOURCED (study)**

**G5. Moderate juice beats none and beats extreme.**
Quote (Kao, via Pichlmair & Johansen): "medium and high levels of juiciness outperformed extreme levels and the absence of juiciness." Against: Folmer Kelly (GDC Europe) argues juice costs immersion; Monster Hunter World's freeze was called "way too hard" overseas.
Us: more is not better; the review checks that weight scales and that the light moves stay light.
Sources: [Pichlmair & Johansen, Designing Game Feel](https://arxiv.org/abs/2011.09201) · [Game Developer, Kelly](https://www.gamedeveloper.com/design/video-indies-resist-the-urge-to-juice-it-or-lose-it-) · [GamesRadar, MH Wilds](https://www.gamesradar.com/games/monster-hunter/monster-hunter-wilds-hitstop-feels-way-better-in-the-non-beta-build-and-the-games-director-was-happy-to-juice-it-back-up-after-overseas-players-apparently-hated-it-in-world) · **DISPUTED**

---

## H. Camera

**H1. Shake in a meaningful direction, scaled by weight, as an additive layer that fades in and out.**
Quotes: Nijman ("The Art of Screenshake", write-up): the screen shakes "slightly in the opposite direction of the player's gunfire." Lin et al.: "a carefully selected easing function in a semantically significant direction communicates more than randomly moving the camera." Dead Mage: "heavy attacks have more amplitude and frequency and light attacks have less frequency and amplitude"; shake "has fade in/out values to let the camera shake get added on top of the current camera movement." Bungie's Stavrides: "a little camera shake goes a long way in selling an effect."
Us: our `kickDir` is directional (good). Keep shake small on movement; the camera is loved on the dash, so do not add to it.
Sources: [Game Developer, Nijman](https://www.gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games) · [Lin et al.](https://arxiv.org/pdf/2208.06155) · [Dead Mage blog](https://www.gamedeveloper.com/programming/the-role-of-animations-in-hit-effects) · [80.lv, Destiny 2](https://80.lv/articles/destiny-2-vfx-production-tips/) · **CONSENSUS**
Not verified: Eiserloh's "trauma squared + Perlin noise" model (talk is member-gated).

---

## I. Sync with animation and sound

**I1. The primary lands on the contact frame, with the sound, within one frame.**
Quotes: VFX Apprentice (fighting games): "the effect must appear exactly at the same time the characters deal or take damage." ITU-R BT.1359-1: sync "should be within ± half a frame" (±8 ms at 60 fps).
Us: the cue runner already anchors on the same frame as `say()`. The check: the frame the primary appears = the frame its sound starts (the charged jump's lock is 2 f ahead of `coilFull`; the slice-1 sheet asked for the sound frame).
Sources: [VFX Apprentice](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [ITU-R BT.1359-1](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf) · **SOURCED**

**I2. Sound may trail the picture slightly; it must never lead it.**
Numbers: detectable at 45 ms sound-early vs 125 ms sound-late (ITU); for action sounds 75 ms early vs ~175-188 ms late (Dixon & Spitz, via two papers). "The perceptual system is more sensitive to detecting asynchrony when the auditory signals arrive before the visual signals" (Eg & Behne).
Us: if anything slips, let the picture lead by one frame. A sound that starts before the flash is the worst case.
Sources: [ITU](https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf) · [Eg & Behne 2015](https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00736/pdf) · [Levitin et al.](https://ccrma.stanford.edu/~lonny/papers/casys1999.pdf) · **CONSENSUS**

**I3. A build-up that grows over several frames starts early so its peak lands on the beat.**
Quote (Ben Bradley): "If an animation's prominence builds over a few frames, triggering it before the beat can provide a better sense of synchronicity, so that the two events 'hit' together."
Us: wind-up lines (seams climbing, dust creeping in) start before the anchor; the anchor is where the peak must be, not where the line starts.
Sources: [Game Developer, Bradley](https://www.gamedeveloper.com/audio/synchronizing-gameplay-and-animation-with-music) · **SOURCED**

**I4. Effects key off the animation's key poses, not timers.**
Quote: Jevremović animates timing from the character's key poses first and builds the effect on top.
Us: anchors must be real animation events: the true lowest hip frame for `deep`, the true heel contact for `heel`. A `deep` anchor that fires 11 f before the body's lowest frame (heavy landing, see audit) breaks this.
Sources: [Jevremović](https://80.lv/articles/vfx-staples-shape-color-and-motion/) · **SOURCED**

**I5. Rhythm across a chain: vary weight so moves contrast.**
Quote (Lin et al.): light hits get small freezes "to create rhythm", the pumped attack gets more. Hi-Fi Rush animated to a 120 BPM / 60 fps grid (press coverage; numbers ambiguous).
Us: in a dash → sprint → stop → jump chain, the light moves stay small so the charged ones land. A katana string should alternate small-small-big, not big-big-big.
Sources: [Lin et al.](https://arxiv.org/pdf/2208.06155) · [Hitmarker, Hi-Fi Rush](https://hitmarker.net/news/syncing-music-with-gameplay-a-closer-look-at-this-rhythm-based-action-game-519880) · **SOURCED + INFERENCE**

---

## J. Residue and world response

**J1. Residue never pops.**
Quote (Bungie's Stavrides): "We try to never have pop on or off of VFX for any reason."
Us: every mark, dent and scorch has a fade line in the sheet (value first, then alpha, eased).
Sources: [80.lv, Destiny 2](https://80.lv/articles/destiny-2-vfx-production-tips/) · **SOURCED**

**J2. Residue shares one time base and one direction with the rest of the world.**
Vainio (Sucker Punch): one global wind drives smoke, fire, sparks, foliage, cloth; characters get dirty from running and falling.
Us (proposal): all cooling (cracks, scorch, dust) uses one cooling curve; settling dust drifts with one air direction per scene. **Today it does not:** `World.wind` moves only embers (js/fx.js:447) and gives smoke its first sideways speed (js/fx.js:230); dust and toon dust get no wind, only drag and any `FX.force` (js/fx.js:444-445).
Sources: [PlayStation Blog, Vainio](https://blog.playstation.com/?p=345372) · **SOURCED**

**J3. Residue scales with the move and is short for frequent moves.**
Quotes: Riot: "We intentionally minimize an effect's linger duration to reduce visual noise for team fights"; "If Your FX Feel Long, They're Waaaaay Too Long."
Numbers: no sourced durations for scorch, dust or embers (gap). Ours: [timing_tables.md](timing_tables.md).
Us: the scorch from a charged jump can stay seconds; a stride's scuff half a second.
Sources: [gdad.wiki](https://gdad.wiki/wiki/sources/source-lol-vfx-style-guide) · [VFX Apprentice](https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips) · **SOURCED**; durations **INFERENCE**

**J4. Residue must be readable at the play camera or it does not exist.**
Why: our charged-jump scorch is invisible at play distance by +69 (audit). If it cannot be seen there, it is cost without effect.
Sources: **INFERENCE** from [Herrera](https://gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite) ("larger particles can be used to make the effect more readable from a distance")

---

## K. The mistakes that read as "spawn and despawn"

Each is a rule above broken. Ordered by how often our strips show it.

1. **Hold, then vanish.** An element appears, stays the same size and value, then fades or dithers out (our sprint-stop dust). Fix: D4, E4.
2. **Everything on one frame.** All layers enter and leave together (d0 before slice 1). Fix: F1, F2.
3. **Constant-rate change.** A ring that grows the same amount each frame, a linear alpha fade. Fix: C1, C2.
4. **No shape design.** A round dot, a flat blob, a perfect circle line. Fix: D2, D5, D8.
5. **Wrong value.** Dust as bright as the light; an effect line at the rim's value over the body. Fix: E1-E3.
6. **No path.** Elements born where nothing pushed them ("golden lines out of nowhere"). Fix: D1, D3.
7. **No hand-off.** Empty frames between the burst and the settle. Fix: F4.
8. **Effect off the beat.** A second beat that fires before the body's deepest frame; a flash a frame or two from its sound. Fix: I1, I4.
9. **Too long.** Light moves lingering (Riot: "If Your FX Feel Long, They're Waaaaay Too Long"). Fix: J3, E7.
10. **Uniform clusters.** Every shape the same size, born the same frame. Fix: B7, D5.

---

## L. How professionals review effects timing

**L1. Solve timing first with rough shapes; polish later.**
Quotes: VFX Apprentice: "It's best to resolve timing in the early stages of the effect before you get caught up in technicalities"; "It's way easier to make changes to the timing chart rather than retiming a fully fleshed-out animation." Keyserito: "solving timing and composition through a block-in during pre-production results in far faster and higher quality results." Chris Graf: "I start rough, with very basic pencil lines to get an idea of timing and spacing." Caution (Unity 2026): greybox "carries hidden costs" because testers react to ugly visuals.
Us: a timing pass on a new sheet uses flat stand-in shapes (a white quad for the primary, grey discs for dust) and the real sound; we judge onset, hold and order before building the real look.
Sources: [VFX Apprentice](https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx) · [RealTimeVFX, Keyserito](https://realtimevfx.com/t/block-ins-and-timing/29830) · [Toon Boom](https://www.toonboom.com/?p=13744) · [Unity, placeholder assets](https://unity.com/blog/placeholder-asset-problem) · **CONSENSUS**

**L2. Watch at full speed first, then frame-step only where it felt wrong; pin every note to a frame.**
Quotes (film VFX review practice, snippets): review "in motion, at full speed and full resolution ... scrub slowly through any moment that felt off"; a note not anchored to a frame wastes time ("make the explosion bigger around the middle part" is the note to avoid). Disney 1940: "Check all inbetweens."
Us: our strips are frame-stepped evidence; the review also needs the 1x clip watched first. Notes read "+6: dust brighter than floor light", never "the dust looks off".
Sources: [Pixazo](https://www.pixazo.ai/blog/how-to-review-a-vfx-shot) (snippet) · [Wipster](https://www.wipster.io/blog/frame-accurate-video-review-what-it-is-and-why-editors-love-it) (snippet) · [Cartoon Brew, Fantasia notes](https://cartoonbrew.com/?p=109312) · **CONSENSUS** (film practice)

**L3. Check value with the colour off and at a squint.**
Quotes: Angstadt: "Take a screenshot, desaturate it, and see if you can immediately and easily understand the image." Salyh: step back and squint.
Us: every strip gets a greyscale row (we started this on slice 4: `_grey` strips).
Sources: [Angstadt](https://www.gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game) · [Salyh](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game) · [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · **CONSENSUS**

**L4. Review at the play camera, in real play, with sound on and off.**
Quotes: "Approving effects only in low-density test scenes" is listed as a mistake (GamineAI); keep a fixed-camera "readability scene". Seidel stepped references frame by frame. Bungie: "a huge believer in playtesting the game."
Us: the chase camera at play distance is the judge; close-ups are for craft. One clip with sound off shows whether the picture carries the beat by itself.
Sources: [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · [80.lv, Seidel](https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/) · [80.lv, Destiny 2](https://80.lv/articles/destiny-2-vfx-production-tips/) · **CONSENSUS**

**L5. Fix random seeds for captures; give each cue its own switch.**
Quotes: Seidel: "Random seeds were hand-picked for every effect so the recorded result was repeatable." Nijman built feel from "30 minor tweaks that each make the game a bit better."
Us: capture runs already use a fixed seed: the harness replaces `Math.random` with a seeded generator (dev/headless.mjs:195-198), and every effect's randomness goes through it (`crand`, js/util.js:90). **Muting one cue line alone does not exist yet:** `cue()` runs every row of a sheet for its anchor with no switch (js/veemove.js:3177-3181); a per-row mute for review builds is a proposal (INFERENCE).
Sources: [80.lv, Seidel](https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/) · [Game Developer, Nijman](https://www.gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games) · **SOURCED**

**L6. A blind read by someone who did not make it.**
Quote (GamineAI): "Have one team member who did not author the effects call out" threat direction, status changes, hit confirmation. "If callouts lag or mismatch, lane separation is still weak."
Us: the director's first look is this test. Before it, a reviewer who did not author the sheet names the primary, the direction and the beat from the 1x clip.
Sources: [GamineAI](https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens) · **SOURCED (one blog)**

**L7. Plan and review every effect as a per-element timeline, drawn over the frames.**
Why: a list of times hides spacing; a drawing over the frames shows it. The director chose three student studies from VFX Apprentice's Timing class because of this form: each student takes one shot and writes on the frames when each element starts, peaks, holds, changes and is gone, and draws its curves (ring positions, flow arrows, emitter-age and scale-over-life curves).
What the students wrote (STUDENT; their units mix decimal seconds and seconds.frames, so these are their notes, not frame counts): Caitlyn's charge "Particle Life Time 0.37 ~ 0.03" with an emitter-age curve, "particle burst 4, particle lifetime ~0.14?, scale by life"; Tengen's cross glint ".03 .1 .16 .26 .33 gone" and slash rings with a rise-hold-fall curve; Jayce's "2.06 change, 2.3 slow down, 3.33 gone". The school teaches the same: "analyze the intensity of VFX, put it on the graph to visualize it for clarity"; "reviewing an effect frame by frame".
The form (from Neon's study template, scratch/neon_review/fx_study_plan_check_2026-12-08.md):
- **Header:** move class (instant / charged / heavy / parry / special), weight tier, total frames at 60, anchors (press, contact, deep, release, end), freeze length and which clock runs through it.
- **One row per element:** role (primary / secondary / trail / residue / world / screen); impulse or rhythm; birth (anchor + offset, clock); peak frame (inside the first 25% of life, A4); hold; change frames and what changes; death frame and exit mode (hard cut, subdivide, erode from tail or core, cool and thin; never a bare even fade); step rate (in drawn frames at 60: every frame, step 2-3 f, step 4-5 f, and any shift); size curve; value curve; layer order; value rank.
- **Beat strip:** one row per key frame: pose, effect births / changes / cuts, camera, screen light, sound.
- **Gate summary:** most layers at once; frames an effect at rim value covers the silhouette; anything the cue runner cannot do yet (audit.md, "What the cue runner can and cannot do today").
- **Scope:** the full form for hero moves (charged jump, ultra launch, heavy landing, katana finishers, parries, counters). Light moves (stride, tap jump, light landing) get a compact row of 3-5 lines.
The template to copy is Neon's [measured/study_template.md](measured/study_template.md) (full form and compact form). The worked example of an approved move beside a weak one, drawn over: [usr_our_pair1_cjump_vs_djump.jpg](measured/strips/usr_our_pair1_cjump_vs_djump.jpg) (C03 charged jump against C05 double jump) and [usr_our_pair2_usprint_vs_stop.jpg](measured/strips/usr_our_pair2_usprint_vs_stop.jpg) (C04 ultra launch against C07 sprint stop; C07's brightness predates commit 9d603f5a).
Us: every new or reworked cue sheet starts as this table with drawings over the approved move's frames beside the weak one's, before any code; the review fills the same table from the capture.
Sources: `user_refs/sheet_week1.jpg`, `sheet_study_a.jpg`, `sheet_study_b.jpg` · [VFX Apprentice, Timing in VFX class](https://www.vfxapprentice.com/timing-workshop-learn-vfx-timing) · [VFX Apprentice, Applied Foundations: Animations](https://www.vfxapprentice.com/courses/applied-foundations-animations) · **STUDENT** + **SOURCED**; the template is Neon's, **INFERENCE**

---

## M. Learning from the director's references

The director's five: Arcane, Demon Slayer, the Remake (read as FINAL FANTASY VII Remake / Rebirth; not confirmed), Control, Doom Eternal. For each: what it does (MEASURED by Neon, with clip ids from [measured/charts.md](measured/charts.md); SOURCED from the studio notes; STUDENT where the numbers are a VFX Apprentice student's own notes on the frame), which rules above it shows, and what we take. Studio research: [notes/refs_arcane_demon_slayer.md](notes/refs_arcane_demon_slayer.md) and [notes/refs_ff7r_control_doom.md](notes/refs_ff7r_control_doom.md).

What we take must fit our look (CLAUDE.md, Visual & World Law): a dark graphic world; effects made of white Weight light, cool grey hard-edged dust, floor cracks and scars; no colour except the Taken's electric blue; Vee's silhouette always readable. So we take their **timing, shape and value**, never their hue (M7).

The shared pattern of the director's chosen shots is in **M8** (five beats, in frames). Every "What we take" is split in two. **Instant / locomotion** (stride, tap jump, dash, plain landing, double jump): spacing curves, exit by shape, silhouette restraint; no strobes, no long charges. **Charged / combat / special** (charged jump, ultra launch, heavy landing, katana finishers, parries, counters): charge, flash and black reset, impact-frame pair, designed dissipation. A sniper beam is not a benchmark for a double jump.

Arcane and Demon Slayer run at 24 fps. One drawing = 2.5 frames at our 60; the 60 fps value is in brackets. Neon has now counted the chosen clips frame by frame in their native 24 fps sources ([measured/charts_user_refs.md](measured/charts_user_refs.md), U01-U07; [measured/compare_user_refs.md](measured/compare_user_refs.md)). STUDENT numbers stay the students' marks; MEASURED numbers are Neon's counts. Where the count corrects a student, it says so. The captures differ: U01 is a 30 fps capture, U02 a 60 fps capture of 24 fps film, U03 a 29.97 fps capture of 23.976 fps film.

### M1. Arcane (Fortiche): an energy effect with a charge, a release, hard impact frames and a designed dissipation

The director set aside our first Arcane study (D01-D03: "I don't think that ones a prticuarly good study") and pointed instead at three VFX Apprentice student timing studies and one reel, all in `user_refs/`. They share one kind of shot: energy that charges, releases, hits with hard impact frames and leaves in drawn stages. The Jinx reel has no notes and he still chose it, so its **look** counts as much as the timing.

**What the chosen shots do** (contact sheets; STUDENT where quoted).
- **Caitlyn's rifle** (`sheet_week1`). Charge: a few particles pulled inward ("spawn rate total 9 particles", "Particle Life Time 0.37 ~ 0.03" with an emitter-age curve, so each later particle lives shorter and the charge tightens), charge rings marked at 0.33, 0.5, 0.53, 0.57, 0.6 and held to 0.73. Release: the beam, then a white impact frame (1.33). Impact circles that "disappear" in steps (1.03, 1.07, 1.1) and a "particle burst 4, particle lifetime ~0.14?, scale by life". The hit on the shield has its own life and scale curve ("Shield life 1.73 to 1.93", "1.87~2.2 fade"), and a second beat later ("3.2 Hold", "3.47 fade"). STUDENT.
- **Jayce's hammer** (`sheet_study_b`). The swing is drawn over with a numbered ellipse of its path (spacing visible). Lightning crawls on the hammer during the swing, each bolt drawn whole on its frame. Then a run of flat two-tone impact frames, cyan-white with blue shatter shapes and one yellow-white frame: "1.2 impact, 1.23 yellow, 1.25 blue, 1.3 yellow, 1.31 blue, 1.6 yellow, 1.66 blue, 2.00 dark, 2.01 back to normal". Then the dissipation has named beats: "2.06 change, 2.3 slow down, 3.33 gone": thin white wisps and debris hang and slow, drawn over with flow lines. STUDENT.
- **Jinx and the gemstone** (`sheet_arcane_reel`, no notes). A full-frame cyan-white flash; two frames of jagged lightning; **one full black frame**; then asymmetric lightning across the frame, re-drawn at a new place each frame; sparks; hard-edged radial beams that hold and rotate behind her; and at the end, hard two-tone drawn cloud puffs (light lobes with darker cut-out pockets) and black ink flecks and a black stroke, before a cut back to the calm opening. Sheet reading; Neon's counts follow.
- **MEASURED, U01-U04 (Neon, native frames at 24 fps; 60 fps in brackets).**
  - **U01 Caitlyn:** the 9 charge orbs over 19 capture frames, each orb's life shrinking from 11 frames to 1 (slow-then-fast); the beam held 9 f; the muzzle rings swell 4 f, then a **1-frame dim pull-back** (#31) before the shot; **two 1-frame impact frames** (#32 black void with a white X, #33 starburst) [2 + 2 f]; 4 impact circles jump about **75% of their radius in one frame** and are gone in 5 f [10 f]; a white silhouette frame (#39); a black/white serrated split on the first shield hit (#55); a **0.8 s quiet breather** with no light; the second hit opens with a **white-void → black/white polarity pair** (#94-#95) [2 + 2 f], then a 2 f hold and fast-then-slow rings for 9 f [18 f]. *Corrections to the student:* the notes are clean decimal seconds at 30 fps and match the count, but the student **missed two impact frames**, #39 (1.30 s, the white silhouette) and #55 (1.83 s, the shield split), and did not mark #32-#33 as two separate impact frames or the #94-#95 polarity flip.
  - **U02 Jayce:** the swing lightning drops away for 2 frames as the camera whips past his eyes, then comes back thick for 3 frames right before contact; the impact run is **20 frames [50 f], phrased 1-1-1-1-6-1-8-1**: four 1-frame alternations, a 6-frame hold while the spiderweb cracks spread, one flash, an 8-frame hold, then **one pitch-black frame** (#64) and normal light the next frame; then the tether whips out fast for 3 frames and "slows down" into tendrils on twos (5 f at 60) for 25 frames [62 f] to gone. *Correction:* the student's notes mix decimal seconds and seconds.frames: "2.00 dark → 2.01 back to normal" means "the next frame" (at 24 fps a frame is 0.042 s, not 0.01), and "1.23 → 1.25" are whole frames apart, not 0.02 s.
  - **U03 Tengen (Demon Slayer):** a 3-beat phrase in 1.75 s with gaps: the glint and ring **on twos** (5 f at 60), then the ring leaps 2.5x wider in one frame and **hard-cuts to one empty frame**; the vortex fills the screen in one frame (#40), an 8-frame eye-flare [20 f], then **every effect clears for 7 frames [17 f]**; a 2-frame blade smear [5 f], a 1-frame ground flash, rock spikes on twos (5 f at 60) for 6 frames [15 f], then debris (the "change"). *Corrections:* the student's 29.97 fps capture hid the twos stepping (pulldown duplicates mask it; the native 23.976 fps source shows it); ".465" is a typo for about 0.50 s; and the green marks drop a leading 1 (".26 … .87 change" means 1.26 … 1.87 s; I had read the last mark as ".83" on the sheet, Neon reads ".87").
  - **U04 Jinx gemstone (no notes):** a 4-frame cyan-white blowout [10 f], jagged lightning redrawn every frame, **one pure black frame** (#64), hard radial beams, drawn puffs stepped **on twos** (5 f at 60) with dark pockets and black flecks, a **one-frame hard cut** out, and a 2-frame black-ink-on-white shatter pair.
- **MEASURED, three more Arcane energy shots Neon added (U05-U07).** U05 (Jayce's cannon): a 34-frame split charge, a 1-frame white lock frame with hairline black cracks, a 23-frame quiet hold, then twice the same formula: a 2-frame ring that leaps about 2x [5 f] → a 1-frame white-field silhouette frame [2.5 f] → a two-tone cut-out sphere that shrinks (16 frames). U06 (Fishbones): radial beams that widen, 22 frames of ink-on-white (a film climax), a polarity flip to dark wedges, a 2-frame crack flash, a 1-frame hard cut to night. U07 (Viktor's beam): a three-stage inward charge, then **one black frame with only a white rim on the face, and one pitch-black void with a single thin white line** (#93-#94) [2.5 + 2.5 f], Neon's "single best monochrome lesson".
- **Secondary (set aside by the director, kept for the record):** MEASURED D01 (Ekko's splash on ones for 4 drawings [10 f], then twos [5 f at 60] as it breaks up), D02 (Jinx's blast through five states with no fade: starburst 5 f → pale clear frame 2.5 f → bloom 15 f → cracked 10 f → curled ribbons 37 f), D03 (a 2-drawing white impact frame with black hairline cracks [5 f], a 9-drawing dark still pause [22 f], an inverted crack frame [2.5 f], a second burst). Full text: M1b below and [notes/refs_arcane_demon_slayer.md](notes/refs_arcane_demon_slayer.md) § 1b. RedShark says the effects run at 12 fps; Neon measured effect ignitions on ones. The measurement wins.
- SOURCED: smoke and fire are hand-drawn 2D over 3D characters (Maunoury; Georgel); "We deliberately alternate darker moments with high-contrast sequences" (Georgel). VFX Apprentice on the same show's energy: "Never try to do too much with a single emitter. Strategic timing and strong, punchy texturing carry the essence of magic" (Jinx rocket breakdown); lightning that travels across the screen "results in slowing down the entire effect" (Elemental Foundations).

**Rules it shows:** A5, A6 (stepped charge, then a snap) · A4 (each element peaks early) · B8 (impact frames, several on a climax) · D2 (lightning whole, not travelling) · D4, E4 (exit by named state change) · E5 (black frame and dark cut-outs against light) · L7 (the per-element timeline itself).

**What we take: instant / locomotion.**
- The spacing on a drawn arc: a numbered path for the dash or the double jump's ring, fast out and slowing (C2), with the exit named ("change", "slow down", "gone") instead of a fade.
- Life shortening over the emitter's age (the charge particles' "0.37 ~ 0.03"): stride and slide spray that thins and shortens as she slows. Nothing else; no flashes, no beams, no impact frames.

**What we take: charged / combat / special.**
- The charge as an inward pull whose pieces live shorter and shorter, stepped rings held at the top, then a one-frame snap to the whole primary.
- A luminance reset at the climax: one white frame and one black frame (the Jinx reel's flash → black), or the monochrome impact-frame pair (M7) on heavy, ultimate and parry climaxes only.
- Lightning and cracks drawn whole each frame at a new angle, asymmetric and jagged (D2); hard radial beams behind Vee, not across her.
- A designed dissipation in named beats: change, slow down, gone; hard two-tone dust lobes with dark pockets and black flecks, never a soft cloud over the hero.

**M1b. The first Arcane study (D01-D03), set aside by the director as secondary.** Kept as written before his correction:
- MEASURED D01: Ekko's paint splash is on ones for 4 drawings (10 f), then on twos (5 f at 60) as it breaks into hanging droplets; the body is on its own rate (slide on twos, push-off on ones).
- MEASURED D02: Jinx's blast passes through five states with no transparency fade: starburst 2 drawings (5 f) → a 1-drawing pale clear frame where 85% of the picture empties (2.5 f) → white-yellow bloom 6 (15 f) → orange cut by white cracks 4 (10 f) → matte shape shrinking into curled ribbons 15 (37 f). A dark soot slab enters as the white leaves. Jinx's 3D body holds on threes meanwhile.
- MEASURED D03: a 2-drawing white impact frame with black hairline cracks (5 f), radial beams, a **9-drawing dark, still pause (22 f)**, then a 1-drawing inverted crack frame (2.5 f) and the second burst.
- SOURCED: Fortiche chases "the imperfect" and wants visuals "hand-shaped" (Linke; Fortiche via ImagineFX).
- Rules it showed: B4, B5, F3 · D4, E4 · B8 · A5, E5 · K1. What we took from it, still valid: a per-element step clock (burst shapes every 2-3 f, break-up every 5 f; body and camera every frame); each primary written as named states with frames (flash → full shape → cracked and cooled to grey → split → gone); on two-beat moves a short dark, still beat before the second shock; one graphic "clear" or ink frame inside the biggest release only.

### M2. Demon Slayer (ufotable): "ridiculously clean"

**What it does.**
- MEASURED D04: Tengen's clash hands off one idea per beat: cyan slash 2 drawings (5 f) → crimson-black ink ribbon from +2 (+5 f) → gold spark needles from +4 (+10 f). Never more than 2-3 effect shapes at once. A circular slash ring lives 1 drawing (2.5 f) and cuts.
- MEASURED D05: Tanjiro's water-to-fire slash uses **two layers** (flat water crescents and the blade edge), locked to the blade with no lag. Every ribbon is thick at the blade and tapers to a needle at both ends.
- MEASURED D06: the ground blast resets value twice: a 1-drawing white disc on a black frame (2.5 f), then 6 drawings (15 f) of black debris shapes across a white frame, then fire framed by black foreground smoke.
- SOURCED: the water is "almost all ... done by hand", with "a little 3DCG" (Takahashi); the director adjusted line thickness so "the effects can go on top ... but also still retain the lines" (Sotozaki); the goal "is clarity" (Sakuga Blog); a strike is a one-frame pose change between a long preparation and a long relax, the camera bumps in the strike's direction, and "each sword strike is announced by a glint on the sword" (Siraudin). Kutsuna: the effects hit hard because of "the ebb and flow of visual stimulation" against dark night scenes (Bunshun).

- STUDENT (`sheet_study_a`, Tengen vs Gyutaro): a cross glint marked ".03 .1 .16 .26 .33 gone"; concentric slash rings ".4 .43 .46 .465 .6 … gone at .93", drawn with a rise-hold-fall curve; a ground hit marked "1.06 .26 .36 .56 .6 .87 change". Each element has its own short life and a named change.

**Rules it shows:** E8, F6 (few layers) · F1, F2 (hand-off in sequence) · D2, D3 (shape says material and direction) · B2 (one-step strike) · B6, H1 (camera on its own clock, kicked by the strike) · E2, E5 (one primary; light against dark) · E9 (roles by colour, which we must do by value and shape).

**What we take: instant / locomotion.**
- For a dash: 2-3 effect layers on screen at most, each new one entering as the last leaves, about 5 f apart.
- Taper every line (seam streaks, slide scars, crack ends) to a needle at both ends; thick only where the force is.
- Roles by value and shape: white-straight-crisp (Vee), grey lobes (dust), electric blue (the Taken only), where Demon Slayer uses blue / purple / gold.

**What we take: charged / combat / special.**
- A three-beat cut: a glint of Weight light along the blade 1-2 f before contact (the students' cross glint lives about a third of a second, STUDENT), the light shape on contact, then sparks.
- Rings in a rise-hold-fall: up fast, held, then gone with a change, not a fade.
- One two-value frame (white shape on black, or black shapes on white) on the single biggest hit of a move, never in a chain.

### M3. FINAL FANTASY VII Remake / Rebirth: "minimal compared to other RPGs but it does SO MUCH"

**What it does.**
- MEASURED D07: Cloud's dodge roll has **one** effect layer: a small grey boot puff at take-off (10 f) and at landing (10 f). No flash, no speed lines, no afterimages, no rings, no camera kick. The flip silhouette is 100% clear and carries the move.
- MEASURED D08: the heavy cleave has **three** layers: one thin white cut line (32 f, turning gold on release), a soft glare from +4, and gold sparks thrown along the swing that are **born on the freeze's release** (+27). The wind-up is 24 f of bare body with no glow; the **hit freeze is 26 f (434 ms)**.
- MEASURED D09: the aerial slam hangs 12 f in the air, drops on a 2 f plunge line, then a pillar on contact, a floor ring and sparks at +2, and low vapour from +20 that lingers to +64 while the bright pillar is gone by +22.
- SOURCED: the effects lead wants every effect to have an in-world reason, not "just making particles sparkle", and says the original's effects were "a bit overboard" (Takai, CGWORLD); big presentations are gated by conditions (Hamaguchi).

**Rules it shows:** E8, F6, E7 (restraint matched to importance) · E1 (silhouette first) · A5, I3 (bare wind-up and hang, then release) · G1, G2 (a long, committed freeze on the heavy) · F4 (bright core hands off to a long, low residue in D09) · J3 (light moves leave almost nothing).
- Where it departs from our rules: its heavy freeze (26 f) is above our heavy band (G2: 11-15 f), and it **holds the secondaries until the freeze ends** instead of letting them play through it (G3). Both work; FF7R's way suits a rare, slow, heavy hit.

**What we take: instant / locomotion.**
- For light and frequent moves (stride, tap jump, dash, plain landing): fewer layers, smaller, darker. One small grey shape at the feet may be enough when the body pose reads (D07).

**What we take: charged / combat / special.**
- A heavy finisher can carry its weight in time: a bare wind-up, a long freeze, then the sparks on the release. Test 20-26 f only for the rarest, biggest katana hits.
- Long, low residue after a short bright core: the light is gone fast, the floor answer stays.

### M4. Control (Remedy): "INCREDIBLE"

**What it does.**
- MEASURED D10: Jesse's throw has almost no light on her (under 5% of the effect); the force is shown by tumbling cabinets (over 48 f), a concrete dust wall over 60% of the corridor (over 75 f), drifting papers, and a fireball that turns her into a black silhouette.
- MEASURED D11: the evade is a dark directional blur and a field-of-view push on her (15 f); the glass wall breaking at +8 (17 f) sells the force.
- MEASURED D12: the ground slam has a **4 f** white crack flash under the boot, then at +1 a **refraction dome that bends the whole room for 18 f** (fast, then slow), sparks at +2 (8 f), props thrown at +4, and a **second dust blast at +18** with sparks lasting over 90 f.
- SOURCED: "We want to avoid magical [visual effects] like fireballs"; effects "get married to the scene" (Kasurinen); when you slam the ground "leaves kick up from the street" (Raitanen); debris in three tiers: big props, small fragments and decals, then dust and sparks (Richter via CGWORLD).

**Rules it shows:** E1 (nothing on the hero) · D1, D7 (one energy path; a shockwave as a bend in space, not a drawn ring) · J2 (the world answers with its own material) · F1, F2, F4 (staggered entries, with a late world beat that keeps the motion going) · C2, C3 (fast-then-slow expansion) · H1 (lens and camera as part of the effect).
- Our approved charged jump (C03: a 5 f refraction dome bending the runway, f0..+4) and ultra launch (C04: 6 f radial blur and field-of-view kick) already use this playbook. Neon notes that is a large part of why they work.

**What we take: instant / locomotion.**
- Nothing extra on Vee; at most a small floor answer (a puff, a scuff) in the floor's own material.

**What we take: charged / combat / special.**
- The force goes into the floor and the air: refraction, floor cracks, thrown chips, grey dust, a lens kick.
- A late world beat (+15 to +20 f): a second dust lift or chips settling, so the motion is carried after the bright core is gone.
- Material sets shape: concrete cracks and chips, Pluto dust in grey lobes, one shared drift direction per scene.

### M5. Doom Eternal (id Software)

**What it does.**
- MEASURED D13: the dash puts dark-and-light streaks **only in the outer 25% of the screen**, never in the centre, with a 1 f field-of-view snap, a 5 f peak, and a clean return by +15 (16 f in all). No flash.
- MEASURED D14: a detonation fires a core flash (4 f peak) and a thin, see-through shockwave ring (29 f) on +0, a flame plume at **+5**, embers and dark smoke at +8; the camera shake settles by +14.
- MEASURED D15: the glory kill is four beats: an 11 f lunge, a 14 f contact hold, a sever burst with a camera whip at +16, and a bright kill-confirm burst at +39.
- SOURCED: "more responsive at the expense of maybe even some visual flair" (Martin); the game holds 60 fps even "if that means we have to dial back some effects" (Khan); Doom (2016)'s glory kills had to fit 30-60 frames, or the player "felt removed from the action" or "didn't know what happened" (Stratton, Hara).

**Rules it shows:** E1 (the centre of attention stays clear) · H1 (lens and screen edge as the effect) · A2 (instant move, no wind-up, clean exit) · F2 (the +5 plume) · I5 (beats with different weights, small then big) · J3 (quick recovery for a frequent move).

**What we take: instant / locomotion.**
- For Vee's dashes at the chase camera: any speed streaks live at the screen edge and behind her, never across her body; everything is back to rest within about 15 f.
- Readability beats flair whenever they disagree.

**What we take: charged / combat / special.**
- Finishers on the Taken (later) as a short crescendo: tension hold → sever → confirm, each beat a clear jump in value, the whole thing inside about 60-80 f.

### M6. What all five share, and what they tell us about our moves

- **Fewer things, timed apart.** Two or three layers at once (D04, D05, D08), entering in beats 1-6 f apart at 60, plus a late world beat (D08, D12). Our unapproved moves fire everything on +0 (C01) or +0..+1 (C02). (F1, F2, E8)
- **White is brief; black is used.** Big white peaks last 1-5 f; dark shapes and dark pauses frame them (D03, D06, D10, C04's wake). (E3, E5)
- **Force is shown by what it does to the world and the lens.** (Control, Doom, and our own approved C03 and C04.) (E1, H1, J2)
- **Exits are changes of state.** (The students' "change, slow down, gone"; Arcane D02; Demon Slayer's tapered whips.) (D4)
- **The director's read holds up in the numbers:** Demon Slayer's cleanness is layer discipline and hand-off (D04, D05); the Remake's "does so much" is time and silhouette doing the work of effects (D07, D08); Control's force is the world (D10-D12).
- **The students show the form, not only the numbers.** Each element gets its own start, peak, hold, change and gone, drawn over the frames (L7).

### M7. What carries over without colour

**INFERENCE: the text reviewer's proposal (Neon via Copilot, scratch/neon_review/fx_study_plan_check_2026-12-08.md), not yet tried in the game.**

**Carries over:**
- Phase choreography and spacing: an inward pull in the charge, a one-frame snap to the whole primary, a held peak, named "change" and "slow down" beats, uneven fast-out ring spacing, a shift from ones to twos.
- Shape language: razor radial beams, asymmetric cracks and lightning, jagged impact spikes, hard two-tone dust lobes with dark pockets and black flecks.
- Luminance resets: one frame of white, one frame of black; "2.00 dark, 2.01 back to normal".

**Does not carry over:**
- Layers kept apart by hue. In white and grey, overlapping rings fuse: at most 3 layers at once on locomotion and medium moves, 4-5 on heavy and ultimate (F6), kept apart in space and in value rank.
- Ageing by hue shift. Age must read as value falling (white → cool grey → charcoal) plus thinning and break-up.
- Long strobes on ordinary moves. Jayce's six-beat strobe (about 0.8 s) is a film climax; the game also has a flash safety budget of 3 a second (`FX.flashOK`, js/fx.js:181, used by js/beatfx.js:115).
- Opaque drawn clouds over the hero: fine in a film close-up, they break the silhouette at the play camera.

**The monochrome version of the alternating impact frames** (heavy, ultimate and parry climaxes only). The yellow / blue alternation works by flipping polarity, value and line geometry, so:
1. f0, 1-2 frames: white field, Vee as a black silhouette, black crack and ray lines.
2. f+2, 1-2 frames: black field, white rim and eyes, the crack and ray lines redrawn in white at a shifted angle and thickness.
3. f+4, 1-2 frames, ultimates only: a dark settle with only cooling cracks and rim, then a hard snap back as debris erupts.
4. Against the Taken only: white (Vee), electric blue (the Taken), black, to show whose Weight is winning. Never blue on Vee alone.
Each pair counts against the flash budget; with the 0.1 s merge in `FX.flashOK` (js/fx.js:181), frames 1 and 2 count as one flash.

**Neon's judgement from motion (2026-12-08, after watching Jayce's hit, U02, at 1x and 4x slow, with U01 #94-#95, U04 #329-#330, U05 #54/#109 and U07 #93-#94).** The white-field / black-field pair works without colour, delivering most of the shock, on two conditions:
1. **The cracks and rays are redrawn on the second frame at a shifted angle (about 15-25°) and a thinner weight**, or as a second crack variant. An inverted copy of the same lines reads in motion as a cheap shader negative. In U02 the shock comes from the polarity flip, the redrawn geometry and the final dark frame, not from yellow against blue.
2. **The black frame doubles as the dark reset** (Jayce's #64), so normal light snaps back on the next frame like a whip.
Neon also says what cannot be copied: the 20-frame six-flip strobe; compress it into one pair of 2 + 2 f at 60, plus 2 f of dark settle on ultimates only.
**For us this is still INFERENCE:** judged on film, untried in the game.

**What the engine already has (read from the code).** More than the study template says. A classic impact frame already **is** a polarity pair: for its first half it draws "ink on paper" (the world hidden, figures flat black on a paper-white field) and for its second half "paper figures on ink, the lines lit" (js/render.js:185-189, js/webgpu/screen.js:261-264). But both halves use the one `seed` and `ang` of that call (js/render.js:189), so the second half's lines are the first half's lines inverted, which is exactly what Neon's first condition rules out. Two chained calls (`chain`, `impactQ`, js/fx.js:311) would each get a fresh seed and angle (js/fx.js:310), so condition 1 is reachable without new rendering code; a clean "white frame, then black frame with redrawn lines" mode is not there as one call. The Cut-in cards (js/fx.js:323-333) also flip polarity (`pol`, js/fx.js:331; js/webgpu/screen.js:236), but all cards of one cut-in share one seed and `ang: 0` (js/fx.js:332). Flash budget: impact frames go through `FX.flashOK` (js/fx.js:308-309); a cut-in's paper is budgeted by `paperAt` (js/fx.js:326-327) and its flips spend none (comment, js/fx.js:319-322). The second condition (black frame as the dark reset, then normal light) needs checking on a capture; I did not find a dedicated dark-reset frame after the pair.

### M8. The five-beat pattern: the summary for charged, combat and special moves

MEASURED across U01-U07 ([measured/compare_user_refs.md](measured/compare_user_refs.md) § 3); 60 fps values are Neon's conversions (×2.5). Not for instant / locomotion moves, which take only the spacing curves and the shape exits (M1, first list).

| Beat | At 24 fps (film) | At 60 fps (ours) | What happens | Clips |
|---|---|---|---|---|
| 1. Inward charge, then a short pull-back | 3 f quick to 15-34 f hero build; ends in a **1-3 f** pull-back or dim hold | 7-8 f quick, 35-85 f hero; **2-7 f** dip before release | Energy pulls toward the origin, slow-then-fast; particle lives shrink as it builds (U01: 11 frames → 1) | U01 #31, U03 #52-#58, U04 #289-#292, U05 #84-#106, U07 |
| 2. Release snap | **1-2 f** to about **75%** (65-100%) of full size | **2-5 f** | The primary ring, beam or dome is at most of its size on its first frame, then slows (fast-then-slow) | U01 #34-#35, U03 #36/#40, U05 #107-#108 |
| 3. Hard luminance-reset impact frame | **1-2 f** white field with dark cracks, or black void with a white rim or line, or a pair | **2-5 f**; never more than 3 flashes a second | A polarity flip with redrawn crack or ray geometry; ends on a dark or clear frame. Film climaxes stretch it (U02's 20 f), we do not | U01 #32-#33, #94-#95; U02 #64; U04 #64; U05 #109; U07 #93-#94 |
| 4. Named shape-change beat | **+2..+5** after the impact | **+4..+12** | The bright shape changes form: ring → cut-out puffs, spikes → cracks or droplets, fast → slow; often ones → twos (2.5 → 5 f at 60; for us, every frame → step 2-3 f) | U02 #68/#71, U03 #68, U04 #123, U05 #110/#124 |
| 5. Designed dissipation | 9-25 f crawl, shrink or erode, **or a 1 f hard cut** | 15-60 f residue, or a crisp 2 f cut | Fast-then-slow; cools white → grey → charcoal and erodes, splits or hard-cuts; never a bare even fade | U01 #96-#104, U02 #71-#95, U05 #110-#126; cuts U03 #37, U04 #323, U06 #178 |

Our approved moves already follow beats 1, 2, 4 and 5: C03's charge grows slow-then-fast for 76 f, its floor bloom peaks for 2 f (+1..+2), and it fractures into cracks on **+4** (the change beat); C04 peaks for 2 f, halves on +3 and hands off to the dark wake at +4. Neither has beat 3; it belongs to heavy, parry and ultimate hits (M7).

