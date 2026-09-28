# Counterstance — Action Direction, Animation, VFX, Sound and Combat-Feel Research Bible

**Prepared for the current `SheruShafiq/Counterstance` main branch**  
**Repo snapshot inspected:** `4224fcb9303552d0c31b1bcd7e6efdd82fe6cb61`  
**Date:** 2026-09-28

---

## Purpose

This document is not a generic list of “juice” tricks and it is not a request to make Counterstance look like one specific anime.

It is a production and implementation guide for one specific artistic goal:

> **Counterstance should feel like an expressive 2D action-animation language has been given control of a real-time 3D game, without giving up player agency, mechanical readability or input responsiveness.**

The target is not physical realism. The target is **emotional physics**.

A movement may be physically impossible, a body may deform for two frames, a sword may cross twenty metres between readable poses, the camera may lag behind a character that has “outrun” it, lighting may ignore the actual lights in the scene, the sound may contain frequencies no real sword could make, and the environment may react late for dramatic clarity. All of that is acceptable if the player clearly understands:

1. what action was intended;
2. what direction the force travelled;
3. what made contact;
4. how powerful that contact was;
5. what consequence followed;
6. whether the player caused it through skill.

The north star is:

> **Preserve causality and agency. Break realism whenever doing so makes speed, force, emotion or intention more legible.**

This is the common thread connecting Arifumi Imai, Masayuki Kunihiro, Nozomu Abe, Yuichi Terao, Yutaka Nakamura, Yoshimichi Kameda, the Kanada school, Arc System Works, Monster Hunter, Sekiro, Sifu, Final Fantasy VII Remake/Rebirth, Hi-Fi Rush, Spider-Man: Miles Morales, and the existing strongest parts of Counterstance.

---

# 1. Counterstance today: what is already correct

This research was grounded in the current repo, especially:

- `docs/GDD.md`
- `docs/VISION.md`
- `docs/RESEARCH.md`
- `docs/QUESTIONS.md`
- `docs/TO_TEST.md`
- `docs/CHANGELOG.md`
- `js/anims.js`
- `js/movement.js`
- `js/combat.js`
- `js/deflect.js`
- `js/counters.js`
- `js/fx.js`
- `js/audio.js`
- `js/music.js`
- `js/render.js`
- `js/time.js`

The repo has already converged on several unusually good decisions.

## 1.1 The correct philosophy is already in the GDD

The “juice” section already understands that perceived speed, impact and weight matter more than the literal implementation. Counterstance already contains:

- squash/stretch;
- directional camera kicks;
- FOV/dolly changes;
- zoom blur and chromatic distortion;
- impact frames;
- ground cracks;
- dust, sparks, shards, ghosts and directional trails;
- hit-stop;
- darkness / lights-out on parry;
- unique deflect responses by attack class;
- per-action synthesized audio;
- pre-impact silence;
- delayed boom/tails;
- specific Counter cinematography;
- procedural animation with authored key poses;
- player-driven special attacks rather than long automatic cutscenes.

Those are not the problem.

## 1.2 Counterstance already has a presentation vocabulary

The strongest existing ideas are genuinely aligned with the target:

- **Parry as one visual language:** hot contact light, welding sparks, dark world, a bright steel ring, directional response.
- **The Star:** player-held charge, visual growth, controllable aim, breath at apex, huge release, travelling ground reaction, distant final blast.
- **Thunderclap:** instantaneous transit separated from readable held corners.
- **Grapple / Imai pass:** moving camera, weightless beat, gas burst, fast arrival, settle.
- **Fire Force-inspired sound:** drop-booms, pitch dives, comb-filtered speed sounds, sub tails and deliberate cuts.
- **Fate-inspired compositing:** colour-frame intrusions, energy as lighting, wide shots that dwarf the character, vacuum before escalation.

The repo also correctly discovered a critical rule through playtesting:

> Silence is only powerful when there is something visually meaningful to watch during it.

That is an important production principle and should remain.

## 1.3 The current gap is orchestration, not a lack of effects

Counterstance has many good ingredients, but much of the presentation is still authored inside individual move functions.

The long-term risk is that every move becomes a bespoke pile of:

`freeze + trauma + flash + particles + sound + blur + crack + trail`

That makes the game increasingly expensive to tune and makes escalation difficult. It also causes “juice inflation”: if every action gets all the tricks, no action is special.

The next architectural step should be an **Action Direction layer** that coordinates all presentation systems around a shared beat structure.

That recommendation is developed later in this document.

---

# 2. The core artistic model: emotional physics

Counterstance should not simulate force faithfully. It should **communicate force convincingly**.

These are different goals.

Physical simulation asks:

- where is the centre of mass?
- how fast is the sword moving?
- what impulse is transferred?
- what trajectory should the body follow?

Expressive action direction asks:

- what does the player need to notice first?
- how much anticipation is necessary to read the action?
- which frame should feel like contact?
- how long should the eye be allowed to register that contact?
- what should move first after the hit?
- what should move late?
- what should sound louder than reality?
- what should disappear from the mix entirely?

The best work often uses realistic **causal structure** with unrealistic **magnitudes and timings**.

A character can travel 20 m in a few frames if:

- the launch pose is clear;
- the direction is obvious;
- the path is indicated by the environment or a persistent trail;
- the arrival pose is crisp;
- the target reaction agrees with the vector;
- the sound marks departure/contact/aftermath distinctly.

The brain does not require every intermediate world position to be shown.

This is one of the most important lessons for Counterstance.

---

# 3. The practitioners Claude should study

These people are useful because their work demonstrates repeatable techniques, not merely because their shots look good.

## 3.1 Arifumi Imai — spatial velocity and moving-camera action

**Study for:**

- camera travelling with the body;
- high-speed movement through legible 3D space;
- perspective and parallax as speed indicators;
- 1–2 frame stretch/crush exaggerations;
- precision screen shake;
- stillness before/after motion;
- characterisation through how quickly a person can move relative to the frame.

Imai explicitly describes stretch and squash that exists for only one or two frames, including faces being stretched before impact and crushed on contact. The point is not realism; the point is sharper visual expression.

Reference:  
https://exp-d.com/interview/18653/

Counterstance translation:

- velocity should be readable in the **relationship between character and world**, not just through particles;
- elite characters may “outrun” framing briefly;
- fast arrivals need a settle;
- a fast move should not be uniformly fast from first frame to last.

## 3.2 Masayuki Kunihiro — impossible spacing that remains convincing

**Study for:**

- enormous spacing between key drawings;
- strike/retreat rhythms;
- fight choreography that ignores what a physics simulation would prefer;
- designing the 2D action first, then forcing the environment to support it.

For *Demon Slayer: Infinity Castle*, staff described Kunihiro’s characters moving roughly 100 m between adjacent drawings. Normal destruction/physics simulation could not keep up with those transitions. Ufotable therefore lets his key animation lead and adapts the 3D environment around it instead of requiring his action to obey the 3D layout.

Reference:  
https://gizmodo.com/demon-slayer-infinity-castle-anime-ufotable-trilogy-akaza-tanjiro-2000703501  
https://bangumi.tv/blog/365733

This is almost the perfect philosophical reference for Counterstance:

> **The expressive action is authoritative. The simulation and environment support it.**

In a game, this does **not** mean lying about hitboxes. It means separating the simulation body from the render body so the render body can cheat.

## 3.3 Nozomu Abe — effects as animation, not decoration

**Study for:**

- lightning, fire, sparks, smoke and explosive shapes that themselves animate with authored rhythm;
- cross-shaped flashes;
- impact frames;
- momentary blur/distortion drawn into the action;
- making supernatural energy have a distinct visual handwriting.

Abe’s work is particularly valuable because the effects carry the movement. They are not simply emitted after the character animation has finished.

Useful production discussion:  
https://note.com/morikai33/n/n887294f062b9?hl=en

The important translation is:

> **VFX should describe force and trajectory, not merely fill empty screen space.**

## 3.4 Yuichi Terao — compositing as action direction

**Study for:**

- integrating 2D character animation with 3D environments;
- virtual camera placement;
- lighting the final shot rather than accepting physically correct lighting;
- smoke/rain/colour as compositional tools;
- preserving character readability under extreme effects;
- treating the final composite as a designed image.

Terao describes the photography/compositing role as receiving character animation, backgrounds and effects, then combining them into the shot and adding lighting, colour, rain, snow, smoke and additional 2D effects.

Reference:  
https://scifijapan.com/articles/demon-slayer-kimestu-no-yaiba-infinity-castle-fan-packed-san-diego-comic-con-panel-on-saturday-july-26th  
https://www.crunchyroll.com/news/interviews/2025/7/27/demon-slayer-kimetsu-no-yaiba-infinity-castle-staff-interview-climax-and-working-as-one

For Counterstance, `render.js` should ultimately behave less like a passive renderer and more like a **shot-finishing department**.

## 3.5 Yutaka Nakamura — impact rhythm, choreography and environmental consequence

**Study for:**

- quick/slow contrast;
- camera attachment to motion;
- strong silhouette poses;
- debris and environmental destruction as force communication;
- choreography where the environment is part of the action.

Reference interviews:  
https://wavemotioncannon.com/2016/10/05/interview-yutaka-nakamura-web-anime-style-7192003-part-1/  
https://wavemotioncannon.com/2016/11/02/interview-yutaka-nakamura-web-anime-style-7192003-part-2/

For Counterstance, Nakamura is especially relevant for **aftermath**: an impact does not end at contact.

## 3.6 Yoshimichi Kameda — graphic violence and impact abstraction

**Study for:**

- black/white impact frames;
- brush-like forms;
- linework that becomes emotion;
- deliberately departing from weight/centre-of-gravity realism for intensity;
- inserting stronger compositions when the storyboard is not strong enough.

Reference:  
https://fullfrontal.moe/kameda/

Kameda is useful for understanding why an impact frame works: it is not a camera flash. It is a moment where normal representation is replaced by **graphic interpretation**.

## 3.7 Yoshinori Kanada and the Kanada school — irregular timing as a style

**Study for:**

- extreme poses;
- large pose changes;
- varying exposure lengths;
- speed lines and flares;
- deliberately uneven timing;
- impact frames;
- treating a frame as a composition rather than merely a sample on a smooth trajectory.

A particularly useful historical discussion notes that when Kanada-school timing was moved into CG, CG artists often inserted smooth in-betweens that were never supposed to exist, weakening the timing.

Reference:  
https://fullfrontal.moe/shinsaku-kozuma/  
https://animetudes.com/2023/07/21/remembering-yoshinori-kanada/

That is directly relevant to a 120 Hz real-time game: high render frequency does **not** mean every visual property should update smoothly at 120 Hz.

---

# 4. “Kill the 3D”: the strongest game precedent is Arc System Works

The clearest answer to the question “has a real-time 3D game actually done anime-style smears and deliberate 2D cheating?” is **yes**.

The canonical technical reference is *Guilty Gear Xrd*.

## 4.1 Guilty Gear Xrd: literal mesh deformation per keyframe

Arc System Works’ GDC 2015 presentation explains the pipeline explicitly:

- keyframe interpolation was disabled;
- every visible frame was intentionally authored;
- the rig had an unusually high bone count so artists could control individual features;
- scale animation was used aggressively;
- the mesh was intentionally deformed every keyframe;
- hands, feet and limbs were scaled to exaggerate perspective;
- facial features were allowed to move away from anatomically correct positions;
- 3D accuracy was sacrificed for the composition.

The goal was to remove the “rigid 3D object” perception that appears when geometry moves perfectly through perspective.

Primary source:  
https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf

This is a foundational source for Counterstance.

### What Counterstance should copy from the philosophy

Not the look. The **freedom**.

Counterstance should allow the presentation rig to:

- lengthen an arm during a swing;
- enlarge the hand or weapon toward the camera;
- narrow/stretch the torso during high-speed travel;
- compress the target on impact;
- alter the apparent blade curve for silhouette;
- move hair/scarf beyond physically simulated values;
- hold a pose while the game continues rendering at full speed;
- use pose-dependent lighting that is not physically correct.

These deformations must affect the **render rig only**. Collision, damage, networking and authoritative positions remain stable.

## 4.2 Guilty Gear Strive: forced per-part lighting

Arc System Works later described *Strive* as using systems that can forcibly control shading and lighting on individual parts such as hands, legs and weapons even when the result is physically inaccurate.

Reference:  
https://www.unrealengine.com/developer-interviews/how-guilty-gear--strive--hits-an-ultra-combo-with-groundbreaking-visuals-and-gameplay

That is extremely relevant to Counterstance’s blackouts and key lights.

Instead of thinking:

> “What light in the level would cause this?”

sometimes the correct question is:

> “What needs to be visible in this frame?”

A perfect parry can light exactly the blade edges, hands and face necessary to read the contact, regardless of the physically plausible light solution.

## 4.3 Dragon Ball FighterZ / Granblue Fantasy Versus

These continue Arc System Works’ 3D-anime pipeline. They prove that deliberately stepped, hand-shaped animation can coexist with responsive fighting-game interaction.

Reference discussion:  
https://noisypixel.net/guilty-gear-strive-daisuke-ishiwatari-takeshi-yamanaka-interview/

Use these games as references for:

- 3D poses designed in screen space;
- geometry distortion;
- held poses;
- one-frame transit;
- camera-dependent facial/body correction;
- impact overlays;
- carefully staged supers.

## 4.4 Marvel’s Spider-Man: Miles Morales — selective animation sampling

The **Vibe the Verse** modifier deliberately lowers only Miles’ animation update frequency while the world still renders normally. Insomniac/Nixxes explicitly describes the effect as intentional and matching the film’s animation frequency.

Reference:  
https://support.nixxes.com/hc/en-us/articles/48534761314963-Why-is-my-character-movement-choppy

This is a production proof for a technique Counterstance should use:

> **Keep simulation, input, particles and camera smooth while sampling selected character poses at a lower visual rate.**

This is superior to globally lowering the game frame rate.

## 4.5 Hi-Fi Rush — a 60 fps world with designed animation rhythm

*Hi-Fi Rush* is another useful reference because it is a 60 fps action game whose animation, world and music are intentionally synchronized to rhythm.

A development presentation described key poses being authored around a 120 BPM structure and motion being stretched to different BPM values while retaining the beat relationship.

Reference:  
https://www.gameanim.com/2023/09/08/hi-fi-rush-music-synced-animation/  
https://gdcvault.com/play/1034330/3D-Toon-Rendering-in-Hi

The lesson for Counterstance is not “make everything rhythmic.” It is that **continuous rendering and authored pose timing are separate concerns**.

---

# 5. Smears: what they actually do

A smear solves a perceptual problem.

Suppose a sword arm moves from pose A to pose B so quickly that a physically correct in-between would either:

- be visible too briefly to understand;
- look like a normal intermediate pose and therefore reduce the apparent speed;
- require motion blur so strong that the silhouette disappears.

A smear creates a **symbolic in-between**.

The frame no longer depicts the body literally. It depicts the motion.

## 5.1 Common smear families

### A. Stretch smear

The body or limb is elongated along its travel vector.

Use for:

- dashes;
- fast sword swings;
- lunges;
- high-speed aerial travel.

### B. Multiples

Duplicate hands, faces, weapons or limbs appear along the path.

Use for:

- rapid hand motion;
- repeated strikes;
- vibrating charge states;
- impossible acceleration.

### C. Directional silhouette smear

Instead of preserving internal detail, the moving body becomes one graphic shape.

Use for:

- Thunderclap-class motion;
- Counter travel;
- very fast enemy entries.

### D. Pose-to-pose disappearance

There is almost no transit drawing at all.

`launch pose -> streak / displaced environment -> arrival pose`

This is often better than a conventional smear for truly superhuman speed.

### E. Secondary smear

The character stays readable, but hair, scarf, coat, sword trail or energy extends far beyond plausible motion.

This is useful when gameplay requires the body to remain readable.

## 5.2 The crucial implementation rule

**Never smear the collision body.**

Counterstance should have:

- simulation transform;
- gameplay hit volumes;
- presentation transform / rig;

The presentation rig may stretch between two gameplay poses while the authoritative world state remains exact.

## 5.3 Smear duration

At 60 fps:

- 1 frame = 16.7 ms;
- 2 frames = 33.3 ms;
- 3 frames = 50 ms.

At 120 fps the display has more opportunities to reveal ugly intermediate poses, so the presentation system should intentionally hold/sample states rather than allowing the renderer to interpolate every simulation step.

Typical starting points:

- micro smear: 1 visual frame at 60 Hz;
- readable smear: 2 visual frames;
- huge transit: one smear + immediate arrival;
- repeated ultra-fast sequence: smear only on selected accents, not every leg.

The player should not have enough time to inspect the anatomy. They should have enough time to perceive the direction and energy.

---

# 6. Animation timing: speed is contrast, not short duration

The most important animation concept for Counterstance is **spacing**.

Two attacks can both last 500 ms and feel completely different.

### Uniform motion

`pose A -----> -----> -----> -----> pose B`

Feels smooth. Often feels medium-speed.

### Expressive motion

`HOLD A ----------> [violent spacing] B -- settle`

Feels faster and heavier even if the total duration is the same.

## 6.1 The four-phase action shape

For many Counterstance actions, author timing as:

1. **Anticipation / compression** — readable, often relatively long.
2. **Release / transit** — extremely short.
3. **Contact / punctuation** — held, distorted or graphically abstract.
4. **Recovery / consequence** — longer than the transit.

This is the basis of Zenitsu-style speed.

## 6.2 The “missing middle” is a feature

For high-speed attacks, do not assume every physically intermediate position must be rendered.

The eye can infer motion from:

- anticipation;
- directional trail;
- dust/debris;
- camera lag;
- arrival pose;
- delayed sound;
- target response.

Removing intermediate positions can make motion feel faster **and** cleaner.

## 6.3 Hold frames are stored energy

A held pose can be more powerful than additional animation.

Uses:

- sword still in sheath before iai;
- body fully compressed before dash;
- weapon embedded at contact;
- target standing before delayed cut appears;
- Counter apex;
- boss post-impact tableau.

The hold gives the eye time to understand an important composition.

## 6.4 Recovery sells mass

Imai’s work is particularly useful here: movement dying down matters.

Counterstance should invest more in:

- skids;
- foot correction;
- cloth overshoot;
- sword overshoot;
- shoulder settle;
- camera settle;
- environmental debris continuing after the character has stopped.

If a 30 m/s dash instantly returns to neutral idle, it feels like state-machine teleportation.

If it overshoots, skids, cloth catches up and the camera damps home, the speed gains weight.

---

# 7. Impact frames: why, when and when not

An impact frame is best understood as a **temporary change of representational language**.

Normal rendering says:

> “Here is the world.”

An impact frame says:

> “Here is what this collision *means*.”

That is why it can abandon normal:

- colour;
- perspective;
- material;
- lighting;
- anatomy;
- background detail.

## 7.1 What impact frames can communicate

- force magnitude;
- direction;
- emotional violence;
- perfect timing;
- a threshold event;
- supernatural power;
- finality.

## 7.2 Why not use them everywhere

Riot’s VFX guide makes a related point: visual impact should correspond to gameplay impact. If a weak basic hit is visually as loud as an ultimate, hierarchy collapses.

Reference:  
https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/

Counterstance already likes long ink frames. That preference can work, but the hierarchy must remain.

A useful rule is:

- **flow moves:** no frame break;
- **successful ordinary hit:** contact flash / sparks;
- **heavy hit:** possible brief graphic break;
- **perfect skill event:** signature frame language;
- **Counter / boss / narrative peak:** may replace the entire rendering language.

The player should be able to tell the importance of an event from its visual grammar before reading damage numbers.

---

# 8. The anatomy of a convincing hit

A useful model for Counterstance is not “play effects on collision.”

Instead treat each hit as an event with phases.

## 8.1 Before contact

- target-readable attack pose;
- acceleration cue;
- weapon sound or air displacement;
- potential mix reduction;
- camera preparing along force direction;
- VFX narrowing toward the contact point.

## 8.2 Contact

All systems agree on the same point and vector:

- animation key pose;
- target compression/reaction;
- hit-stop;
- camera impulse;
- brightest VFX value;
- strongest audio transient;
- haptic onset;
- material response.

The exact synchrony matters. Research on “impact feel” in games found hit-stop, sound coherence and camera control among the strongest recurring factors associated with satisfying impact.

Reference:  
https://arxiv.org/abs/2208.06155

There is also a perceptual reason audio timing matters: synchronized sound can shift or sharpen perceived visual timing (“temporal ventriloquism”).

Reference:  
https://pubmed.ncbi.nlm.nih.gov/15161383/

## 8.3 Immediately after contact

Do **not** release everything at once.

Use a cascade:

- weapon continues a little;
- victim remains compressed or held slightly longer;
- body begins displacement;
- cloth/hair react;
- local debris leaves;
- camera overshoots;
- impact tail blooms.

## 8.4 Late consequence

Then:

- target hits wall/floor;
- cracks propagate;
- large debris falls;
- dust expands;
- distant object reacts;
- sub/rumble tail continues;
- camera returns.

This temporal layering is one reason anime impacts feel much larger than generic “particle explosion on hit.”

---

# 9. Monster Hunter: a laboratory for weight

Monster Hunter is one of the best references because Capcom accidentally ran an A/B test at enormous scale.

For *Monster Hunter Wilds*, the team initially reduced hit-stop partly because some *World* feedback considered the old action too heavy. Players then reported that the beta felt too light. Capcom restored stronger hit-stop and added/adjusted impact sounds.

Reference:  
https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers

The useful conclusion is not “more hit-stop is always better.”

It is:

> **Removing only a small temporal interruption and its corresponding audio can materially change perceived weapon mass even when the core animation and damage remain.**

## 9.1 Hideki Hosoi’s sound hierarchy

Monster Hunter Wilds sound director Hideki Hosoi describes a highly relevant priority system:

- the player’s own hit sounds differ in importance from others’;
- major monster warnings outrank minor movement sounds;
- dialogue types have different importance;
- lower-priority sounds are suppressed when the mix becomes crowded;
- ducking behavior varies by sound category instead of using one blunt master duck.

Reference:  
https://www.theesa.com/behind-the-scenes/designing-the-wilds-how-hideki-hosoi-created-the-soundscape-for-monster-hunter/

This should directly inform Counterstance’s proposed HDR mix.

## 9.2 Satisfaction can override simulation

Hosoi also describes changing hit sounds after playtests because a parameter-pure approach (weapon sharpness versus monster hardness) produced dull early-game feedback.

That reinforces the central Counterstance rule:

> **Accuracy is subordinate to player perception.**

---

# 10. Sifu: choreography is interaction, not playback

Sifu is important for Counterstance because it pursues cinematic choreography while retaining direct control.

Sloclap describes balancing credibility and aesthetics, using martial-arts reference and hand-keyed animation, while building a system intended to let the player feel like the protagonist of a martial-arts film.

Reference:  
https://www.unrealengine.com/developer-interviews/old-boy-john-wick-sifu-the-design-of-a-pak-mei-master  
https://blog.playstation.com/2021/11/18/how-sifus-kung-fu-combat-works/

A particularly relevant detail from Benjamin Colussi’s discussion is the idea of **changing rhythm**, compared to jazz, so combat does not become metrically predictable.

Counterstance translation:

- avoid identical wind-up/recovery timing across all enemy attacks;
- avoid “every slash lands on the same subdivision” outside specific musical encounters;
- build rhythm from **phrases** rather than a metronome;
- let players generate choreography from mechanics rather than forcing canned cinematic strings.

This supports the existing Counterstance philosophy that Counters should remain player-driven.

---

# 11. Sekiro: sound is mechanical language

Sekiro’s deflect works because the visual, mechanical and audio meanings are tightly aligned.

A successful deflect is not merely a prettier block. It is a unique state communicated instantly through:

- a specific bright contact;
- a distinctive metallic response;
- posture consequences;
- rhythm;
- enemy reaction.

Counterstance’s current parry design already follows this principle strongly. The key future rule is:

> **Protect the parry’s sonic and visual signature from other systems.**

If every sword hit receives the same bright steel ring, the parry stops being readable.

The audio mix should therefore reserve certain frequency/spectral signatures specifically for skill events.

---

# 12. Final Fantasy VII Remake/Rebirth: weight plus freedom

The FFVII Remake project is valuable for two separate reasons.

## 12.1 The battle system blends immediacy with deliberation

Director Naoki Hamaguchi describes real-time action as a way to provide immediate visceral feedback while retaining menu/ATB strategy.

Reference:  
https://www.nintendo.com/en-gb/News/2026/January/FINAL-FANTASY-VII-REMAKE-INTERGRADE-Interview-Naoki-Hamaguchi-Director-3010151.html

Counterstance already shares this instinct through player-driven Counters and slowed strategic special-move decisions.

## 12.2 Battle animation remains its own discipline

Square Enix’s Rebirth documentary credits a dedicated battle animation director, Hiroyuki Yamaji, alongside battle director Teruki Endo, sound director Makoto Ise and music supervisor Keiji Kawamori.

Reference:  
https://na.finalfantasy.com/news/2516

This is useful structurally: “combat feel” is not one department.

## 12.3 FFVII’s sound/music pipeline is dynamic by design

FFVII Remake sometimes keeps several arrangements running in parallel and crossfades based on gameplay state.

Reference:  
https://www.gamespot.com/articles/final-fantasy-7-remake-team-explains-how-they-rewo/1100-6475833/  
https://sonicwire.com/news/special/interview_ms2_en

Mitsuto Suzuki also describes deliberately using a **dry mix** for rhythm-critical gameplay because realistic hall reverb would blur timing.

That is a perfect example of interaction beating realism.

Counterstance should use the same reasoning:

- combat-critical transients can be dry and forward;
- world ambience can remain wide/reverberant;
- a Counter’s decisive cue may temporarily “step in front of” the space.

---

# 13. Music: sync selectively, not constantly

A common failure mode is to hear “Hi-Fi Rush” or “anime climax” and synchronize everything to the beat.

That destroys surprise.

Music synchronization is strongest when it is a **structural event**.

Use hard sync for:

- a boss phase transition;
- a transformation;
- the final hit of a Counter;
- a scripted narrative strike;
- a club level designed around music;
- a scene where the player’s action is intentionally absorbed into the score.

Do not hard-sync every normal sword contact.

## 13.1 Music should own some moments and surrender others

At any instant, ask:

> Who owns this beat?

Possible owners:

- score;
- weapon impact;
- dialogue;
- movement;
- ambience;
- silence.

If the score owns the beat, reduce competing effects.

If a perfect parry owns the beat, the music can duck or leave a spectral hole.

If narrative dialogue owns the beat, combat music may thin rather than simply turn down.

## 13.2 Adaptive layers for Counterstance

The existing proposed adaptive score is directionally correct. A practical structure is:

- **bed:** low drone / ambience-compatible harmonic identity;
- **pulse:** percussion or rhythmic bass;
- **motion:** ostinato / repeating line;
- **danger:** dissonant/sustained layer;
- **mastery:** melodic / choir / theme layer;
- **Counter layer:** dedicated riser/harmonic state;
- **aftermath:** stripped, long-tail layer.

Transitions should usually quantize to a musically meaningful boundary, but the game should be allowed to perform an emergency cut for a major Counter or death.

DOOM is useful for the philosophy of aggressive adaptive music designed to support the player’s forward momentum.

Reference:  
https://gdcvault.com/play/1024068/-DOOM-Behind-the

---

# 14. Sound design: make the mix describe the action

A powerful hit should not be “one loud sample.”

Think in perceptual layers.

## 14.1 A practical hit stack

### Transient

The first few milliseconds.

Purpose:

- exact timing;
- material identity;
- sharpness.

Examples:

- metal tick;
- crack;
- snap;
- hard noise burst.

### Body

The short mass component.

Purpose:

- weight;
- thickness;
- body of the collision.

Often lower-mid energy.

### Low impact / sub implication

Purpose:

- scale;
- physicality;
- “something huge moved.”

On phones, do not rely on true sub. Use upper harmonics / missing-fundamental design so a small speaker suggests a lower fundamental.

### Tail

Purpose:

- space;
- aftermath;
- duration of perceived power.

### Sweetener / fiction layer

Purpose:

- supernatural identity;
- character identity;
- special-state information.

Examples:

- synthetic electrical chirp;
- glassy tonal sweep;
- reversed breath;
- comb-filtered tear;
- granular energy.

Counterstance’s electronic “magic” direction is especially well suited to this layer.

## 14.2 Frequency ownership

Do not let every important sound become full-spectrum.

Give families their own identity.

For example:

- **parry:** bright inharmonic 1.5–4 kHz ring + compact low body;
- **blade hit:** sharp 2–8 kHz transient + 150–500 Hz body;
- **heavy ground impact:** 40–180 Hz implication + grit in mids;
- **lightning:** crack in highs + sustained electrical mids;
- **Counter charge:** tonal bands, not impact noise;
- **movement speed:** filtered/noisy/comb textures rather than the same hit transient.

This lets the ear separate events in a crowded fight.

## 14.3 Silence versus vacuum

Counterstance currently uses total `hush` effectively, but it should have multiple negative-space tools.

### Total cut

Everything nearly disappears.

Use rarely.

Best for:

- Star apex;
- narrative finality;
- one enormous impact.

### Vacuum

Remove lows and highs while leaving a thin middle band.

Feels like the air has been sucked out without becoming completely dead.

Useful for Fate-like charge/clash moments.

### Music-only cut

SFX/ambience stay.

Useful when you want the player suddenly aware of breathing, cloth and footsteps.

### World-only cut

Music remains, environment disappears.

Useful for highly subjective, focused moments.

### Spectral duck

Instead of lowering everything, carve frequencies around the important event.

This is often better than a master gain duck.

## 14.4 Build an HDR/priority system

Counterstance’s `audio.js` is already sophisticated enough that the next improvement should not be “more sounds.”

Each emitted sound should declare metadata such as:

```text
category: parry | hit | player_move | enemy_warning | world | ambience | music | ui
priority: 0..100
importanceRadius: local / encounter / global
spectralClass: bright | body | sub | tonal | noise
owner: localPlayer | partner | enemy | world
maxVoices: N
canDuck: [...]
canBeDuckedBy: [...]
```

When the mix is crowded:

- keep the local player’s decisive hit;
- keep enemy warning cues;
- keep parry signature;
- suppress duplicate minor impacts;
- reduce distant footsteps;
- thin ambience;
- reduce partner duplicate low-end;
- preserve music only where it is currently narratively important.

That is much closer to Monster Hunter’s described strategy than global compression alone.

---

# 15. Camera: encode force, do not manufacture excitement

Counterstance already uses directional camera response. Keep pushing that direction.

The camera should have jobs:

1. preserve action readability;
2. communicate speed;
3. communicate force direction;
4. communicate scale;
5. create punctuation;
6. return control quickly.

## 15.1 Camera lag is a speed effect

If the character accelerates and the camera tracks perfectly, the body may look stationary while the environment moves.

A very short lag makes the character appear to have outrun the camera.

Use for:

- charged sprint break;
- grapple release;
- Thunderclap launch;
- elite enemy entry.

Recover immediately after the player has understood the speed.

## 15.2 Directional kick beats random shake

An impact from right to left should kick the framing coherently with that force.

Randomized trauma can add texture, but the **primary impulse must encode the event**.

Squirrel Eiserloh’s camera work is a useful technical reference for noise-based decaying camera impulses and smoothed motion.

Reference:  
https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing

## 15.3 Use stable cameras as contrast

Sometimes the heaviest possible presentation is to leave the camera completely still while the world is destroyed inside the frame.

Reserve this for:

- enormous scale;
- a final Counter;
- a distant Star impact;
- boss/environment destruction.

## 15.4 Wide shots communicate scale

When effects become enormous, a close camera can make them feel smaller because the viewer loses reference.

For major Counters:

- establish the player;
- reveal the scale relative to architecture;
- occasionally let the character become tiny.

Fate and Demon Slayer both use this extensively.

---

# 16. VFX: every effect should answer a gameplay question

Riot’s public VFX guide defines clarity, clutter reduction, thematic identity and delight as core goals, and organizes effects around gameplay, value, colour, shape and timing.

Reference:  
https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/

For Counterstance, require every effect to answer at least one of:

- **where did the force come from?**
- **where is it going?**
- **how fast is it?**
- **how strong is it?**
- **what material was involved?**
- **what state changed?**
- **what should I do next?**

If a particle answers none of these, it is probably decoration.

## 16.1 Directional effects beat radial bursts

A horizontal cut should produce effects whose dominant shape follows the cut.

A downward smash should drive:

- dust sideways along the ground;
- cracks outward from the impact;
- debris upward/opposite the force;
- camera compression downward;
- target reaction down then away.

A parry should fan sparks according to the meeting angle of the weapons, not as a generic sphere.

## 16.2 Persistent marks make speed legible

Short-lived particles are easy to miss at high speed.

Persistent information is stronger:

- scorch line;
- crack;
- cut seam;
- lingering sword arc;
- displaced fog;
- illuminated trail;
- bent vegetation / cloth / rain direction;
- dust that arrives after the character.

The environment becomes a memory of the action.

## 16.3 Light is an effect

For Counterstance’s visual target, VFX should influence world lighting whenever practical.

Energy that does not light surrounding surfaces often reads as an overlay.

But physical correctness is optional. Follow Arc System Works / Ufotable logic:

- light what needs to read;
- dark what needs to disappear;
- let the effect become the key light.

---

# 17. Character-specific physics

One of the most powerful ideas from the anime references is that different characters should not merely have different moves.

They should feel as if they obey different physical rules.

Examples:

### Precision character

- short anticipation;
- minimal body motion;
- narrow effects;
- almost no camera noise;
- very sharp transients;
- exact stops.

### Power character

- longer compression;
- slower follow-through;
- huge target deformation;
- long low-frequency tails;
- ground consequence;
- camera remains displaced longer.

### Speed character

- missing intermediate poses;
- camera lag;
- smeared silhouette;
- environment reacts late;
- sharp arrival pose;
- very little “running” at top speed.

### Supernatural/electric character

- body may remain unnaturally still while the world vibrates;
- high-frequency electrical edge;
- rapid single-frame colour events;
- delayed thunder/sub;
- nonlocal light response.

This lets animation language perform characterisation.

---

# 18. A proposed Counterstance intensity ladder

Counterstance already has tiers, but presentation should have a separate **direction intensity** independent of damage.

A move can be mechanically powerful but visually restrained for style.

## P0 — ambient / locomotion

- no hit-stop;
- no graphic frame;
- tiny camera response;
- material/footstep particles only;
- low audio priority.

## P1 — ordinary action

- directional whoosh;
- tiny camera lean;
- minor dust;
- no world-light changes.

## P2 — confirmed hit

- transient;
- target reaction;
- 15–35 ms local hold;
- small directional camera impulse;
- restrained hit spark.

## P3 — heavy / high-skill hit

- 35–70 ms hold;
- target compression;
- stronger camera impulse;
- secondary world reaction;
- music/world micro-duck;
- possibly one graphic accent.

## P4 — perfect parry / launcher / elite break

- signature colour/lighting rule;
- reserved audio identity;
- pose deformation;
- persistent aftermath;
- stronger mix priority.

## P5 — finisher / Counter phase payoff

- rendering rule can break;
- authored shot or major camera composition;
- mix architecture changes;
- delayed consequence;
- longer settle.

## P6 — narrative / top Counter / boss climax

- temporary bespoke visual language;
- world-scale lighting/environment reaction;
- music may become explicitly authored to the beat;
- extended silence/vacuum allowed;
- full aftermath tableau.

Important: **P6 is not “P5 with more particles.”**

Each tier may introduce a qualitatively new grammar.

---

# 19. Proposed architecture: an Action Director

This is the single most important implementation recommendation.

Create a presentation-level system—name it something like:

- `ActionDirector`
- `BeatDirector`
- `PresentationDirector`

It should receive semantic combat/movement events and orchestrate presentation.

## 19.1 Why this is needed

Right now individual move code often directly calls things such as:

- `Time.freeze`
- `Cam.addTrauma`
- `Cam.punchZoom`
- `FX.impactFrame`
- `FX.blackout`
- `Sound.hush`
- specific sound functions

That works while the prototype is small, but it makes global rhythm difficult to control.

An Action Director would let one move describe intent:

```js
ActionDirector.hit({
  kind: 'blade',
  tier: 3,
  source: Player,
  target: enemy,
  point,
  direction,
  timing: 'finisher',
  importance: 0.78,
  material: 'flesh-armour',
  kill: false,
});
```

The director decides:

- hit-stop;
- attacker/victim pose holds;
- camera impulse;
- screen-space distortion;
- impact-frame eligibility;
- world-light treatment;
- SFX layers;
- mix duck;
- haptic;
- delayed debris;
- music cue;
- aftermath duration.

## 19.2 It should be beat-based

Represent an expressive action as timed beats:

```text
prepare
launch
transit
contact
hold
release
reaction
settle
aftermath
```

Not every action needs all of them.

The important part is that animation, sound, camera and VFX can subscribe to the **same beat timestamps**.

## 19.3 Separate simulation time from presentation time

Counterstance already has different treatment in solo/co-op. Formalize it.

Suggested clocks:

- `simTime` — authoritative gameplay;
- `presentationTime` — local visual sequencing;
- `audioTime` — WebAudio clock;
- `musicTime` — bar/beat clock.

A co-op local hit-stop can freeze or hold presentation bodies without freezing remote simulation.

## 19.4 Store force vectors on the event

Every impact event should carry one authoritative direction vector.

Camera, sparks, target recoil, debris and smear should derive from it.

That prevents the common “each system picked its own random direction” problem.

---

# 20. Render rig versus simulation rig

If Counterstance wants true 2D-style deformation in 3D, this separation becomes essential.

## Simulation layer

Owns:

- player position;
- velocity;
- collision;
- hitboxes;
- parry windows;
- damage;
- network state;
- enemy AI.

## Presentation layer

May cheat:

- limb scale;
- torso stretch;
- weapon scale;
- pose hold;
- smear geometry;
- face/heading correction;
- cloth exaggeration;
- local root offset;
- temporary mesh duplicate;
- frame sampling frequency.

The presentation layer returns cleanly to the simulation transform after the expressive beat.

This is the architecture that lets Counterstance use Arc System Works-style exaggeration without destabilizing the game.

---

# 21. Concrete 3D smear implementation options for Counterstance

Counterstance’s current procedural rig is actually a good environment for experiments because many visible body parts are already controlled explicitly.

## 21.1 Bone/part scale smear

Given velocity vector `v` and a short visual phase `u`:

- stretch selected body dimensions along movement;
- compress perpendicular dimensions slightly;
- preserve only approximate volume;
- exaggerate the weapon even more than the body.

Do not simply scale the whole character uniformly.

Example conceptual curve:

```text
0.00 launch pose
0.25 stretch begins
0.45 maximum stretch
0.70 already near destination
1.00 arrival pose
```

The maximum may exist for only one visual sample.

## 21.2 Mesh/rig multiples

Render 2–4 presentation-only copies of:

- hand;
- sword;
- forearm;
- silhouette.

Place them along recent motion history with rapidly declining opacity/value.

Unlike ordinary afterimages, multiples can be nearly opaque and exist only for one designed frame.

## 21.3 Dedicated smear proxy

For the fastest moves, stop trying to display the actual body.

Spawn a temporary mesh shaped like:

- tapered capsule;
- brush slash;
- elongated character-colour silhouette;
- wedge matching the sword arc.

Hide or strongly reduce the normal body for 1–2 visual frames.

Then restore the arrival pose.

This can look more intentionally animated than motion blur.

## 21.4 Pose sampling / “on twos”

Keep the game at 60/120 fps but only update the selected animation pose every:

- 2 render frames;
- or fixed 1/24 / 1/30 / 1/15 intervals depending on the move.

Camera and hit detection remain smooth.

Important: do **not** apply this everywhere.

Use it as a character/move property:

- ordinary locomotion mostly smooth;
- anime wind-up stepped;
- impact pose held;
- Counter gather deliberately lower-frequency;
- strike may return to “ones” for the actual contact.

This creates contrast.

## 21.5 Camera-space exaggeration

For dramatic attacks, scale the hand/weapon based on its screen-space approach to the camera, not only world-space distance.

ArcSys does analogous perspective cheating.

This can make a sword coming toward the viewer become much larger than physically correct, then snap back after the pose.

## 21.6 Render-only root displacement

For a strike pose, move the visible torso/hips slightly farther than the authoritative root while feet/hitbox remain valid.

Use carefully; excessive offset can make the player feel disconnected from collision.

---

# 22. Recipe: ordinary katana hit

Goal: satisfying without consuming the game’s biggest vocabulary.

### Preparation

- blade tear follows actual arc;
- tiny camera anticipation along swing direction.

### Contact

- 25–45 ms local hit-stop;
- target compression for one visual frame;
- narrow contact spark following tangent;
- compact transient + body;
- directional camera kick.

### Release

- player blade proceeds before victim fully moves;
- victim holds 1–2 visual frames longer;
- cut line remains 80–150 ms.

### Settle

- victim recoil;
- cloth follows;
- no impact frame;
- no blackout;
- no giant ground crack.

This leaves space above it.

---

# 23. Recipe: Counterstance perfect parry

The current parry is already one of the best-defined systems. The research suggests protecting and refining it rather than rebuilding it.

### Before

- enemy wind-up readable;
- no generic loud VFX obscuring the contact;
- perhaps a very small audio-space preparation only for heavy attacks.

### Contact

- exact blade intersection becomes the visual focal point;
- world light drops;
- local key light illuminates the blades/hands/faces;
- welding sparks launch according to incoming vector;
- defender presentation rig moves very little;
- attacker pays the recoil visually;
- short hold, capped to protect rhythm;
- bright inharmonic ring reserved for deflect success.

### Chain

Each subsequent answer should become a rhythmic phrase, not simply repeated identical explosions.

Possible progression:

- maintain the same identity;
- vary spark fan according to direction;
- slightly vary ring pitch/spectral centre;
- reduce long tails so contacts remain distinct;
- let the scene stay dark while the barrage itself illuminates the combatants.

This is already close to the repo’s current direction.

---

# 24. Recipe: high-speed dash / Thunderclap-class action

This is where the game should most aggressively stop behaving like normal 3D animation.

### Compression

- body almost still;
- pose samples at low frequency;
- small electric movement around an otherwise stable silhouette;
- world mix narrows;
- glint/charge focal point.

### Launch

- one extremely strong spacing jump;
- camera is briefly late;
- dust/debris ejects opposite travel vector;
- visible body can become a smear proxy for 1–2 frames;
- strong high-frequency tear, not yet the impact boom.

### Transit

- under-described;
- persistent line/trail describes path;
- environment reacts after passage;
- no need to show running legs at impossible speed.

### Arrival

- perfect readable pose;
- held 100–200 ms if the design needs comprehension;
- camera catches up;
- nearby target may not react yet.

### Delayed consequence

- cut seam appears;
- roar/impact arrives;
- target damage resolves visually;
- dust wave propagates.

This delay is a major part of the “too fast to understand until the world catches up” fantasy.

---

# 25. Recipe: grapple spin / Imai movement

### Hook

- bite sound distinct from travel;
- camera knows anchor direction;
- cable tension is visible.

### Swing

- preserve world parallax;
- camera trails tangent rather than simply orbiting character;
- velocity increases world-stream effects, not just particle count;
- character silhouette remains readable.

### Release

- brief weightless top beat;
- camera continues a fraction after release;
- character may reduce visual sampling during the burst.

### Spin cut

- motion ribbon persists;
- sword/body may use controlled smear;
- cuts occur at legible points within rotation;
- target reaction follows the true blade tangent.

### Arrival

- skid;
- cloth and camera settle;
- only heavy arrivals get cracks/ink.

---

# 26. Recipe: the Star

The Star should not simply be “the largest particle effect.”

Its power should come from **duration, contrast, scale and changing visual grammar**.

### Gathering

- slow;
- readable stance;
- the blade itself is the gameplay indicator;
- music/mix makes space;
- motes/energy move *toward* the blade, giving a sense that the world is feeding it;
- lighting becomes increasingly dominated by the blade.

### Apex

- a brief vacuum or silence;
- visually something continues: blade flare, face, rising particles, environment held in contrast.

### Swing

- relatively short;
- extreme arc smear;
- geometry may deform beyond realistic reach for the key composition.

### World strike

- travelling destruction front rather than “everything explodes simultaneously”;
- light reaches surfaces before/with the destructive front;
- debris has direction;
- distant endpoint becomes its own event.

### Distance

If the endpoint is far away, consider a perceptual delay for the biggest low-frequency/boom component. Visual first, distant boom after.

### Aftermath

- burning line remains;
- smoke/debris continue;
- music may not return immediately;
- camera should have time to show the scale.

---

# 27. A production rule for SFX spectrograms

A spectrogram is useful, but it should diagnose a design intent rather than become a goal.

Ask of a hit sound:

### Is the onset visible?

A decisive contact usually has a clear transient.

### Is there spectral separation?

If all layers occupy the same band, they mask one another.

### Does low-frequency energy match event scale?

A tiny action should not carry the same low-end duration as a boss impact.

### Does the tail communicate space or power?

If every sound has a six-second tail, the mix becomes mud.

### Does the spectrum change over time?

Great impacts often evolve:

- bright transient;
- body;
- lows/rumble survive;
- highs decay;
- environmental tail remains.

### Is the negative space visible?

Before a major event, inspect whether the preceding 100–500 ms actually becomes quieter/sparser.

Counterstance should add automated diagnostic renders for representative sounds:

- waveform;
- spectrogram;
- peak;
- RMS/LUFS-style short-term estimate;
- spectral centroid over time;
- low/mid/high energy curves.

This would make Claude’s audio iteration substantially more disciplined.

---

# 28. Testing methodology: stop judging effects only in the full stack

A game with many effects can hide bad decisions because ten systems compensate for one another.

For every important action, create A/B toggles.

Test:

- animation only;
- + target reaction;
- + hit-stop;
- + camera;
- + VFX;
- + audio;
- + music interaction;
- full stack.

If disabling one layer changes nothing, ask why it exists.

If disabling one layer destroys the entire hit, that layer may be doing too much work.

A robust impact should be supported by several coherent signals.

The academic “impact feel” research strongly supports this multi-system view.

Reference:  
https://arxiv.org/abs/2208.06155

---

# 29. Add a frame-step / presentation debugger

For this project, a frame-step tool is more important than another effect.

Recommended debug controls:

- pause presentation;
- advance one render frame;
- advance one animation sample;
- show authoritative root;
- show render root;
- show hitboxes;
- show current pose key;
- show force vector;
- show action phase;
- show hit-stop timers;
- show camera offset/rotation;
- show audio event timestamps;
- show music beat/bar;
- toggle smear proxy;
- toggle particles;
- toggle post;
- toggle secondary motion.

For a project inspired by anime timing, you need to be able to inspect **individual visual frames** the way an animator inspects drawings.

---

# 30. A “motion exposure” property for every major animation

Instead of one global “anime frame rate” toggle, give major actions an explicit visual exposure strategy.

Example schema:

```js
presentation: {
  sampleHzPrepare: 15,
  sampleHzTransit: 60,
  sampleHzImpact: 30,
  sampleHzRecover: 24,
  interpolatePrepare: false,
  interpolateTransit: false,
  smear: 'blade-stretch',
  impactHoldFrames: 2,
}
```

This is closer to real animation direction: timing changes *within* an action.

Do not make Counterstance uniformly choppy.

The contrast between smooth and stepped motion is valuable.

---

# 31. Dynamic lighting should become part of attack authoring

Introduce an attack-level lighting description.

Example:

```text
contact key light: warm white, 1 frame rise, 150 ms decay
world exposure: -1.2 stops during contact
accent: cyan blade edge
background saturation: -60%
character rim: preserve
```

This lets a move declare its shot grammar independent of the level’s physical lights.

Arc System Works and Ufotable both demonstrate the value of intentionally art-directed lighting rather than relying entirely on world lighting.

---

# 32. Environment as speedometer and force meter

One reason anime movement feels huge is that the environment proves what happened.

Counterstance should make environment reactions systematic.

For velocity:

- rain bends;
- puddles streak;
- dust wakes form;
- loose paper lifts;
- light particles trail;
- nearby fog pulls;
- grass/debris reacts after passage.

For force:

- cracks;
- impact dust;
- chips;
- wall seams;
- displaced objects;
- delayed ceiling debris;
- distant glass/window response.

For extreme events, let **the aftermath continue after control returns**.

That makes power feel larger without making the player wait through an unskippable cinematic.

---

# 33. Co-op constraint: never confuse visual freeze with world freeze

Counterstance has an unusual challenge because anime-style timing tricks often depend on time manipulation, but co-op cannot repeatedly stop everyone’s simulation cleanly without damaging responsiveness.

The solution is local presentation manipulation.

## For an attacker’s heavy hit in co-op

Possible local client treatment:

- hold attacker render pose 30 ms;
- hold struck enemy render pose 45 ms if locally authoritative/replicated safely;
- camera kick locally;
- local sound/mix response;
- particles continue;
- remote partner/world continue.

The simulation position can continue, then the presentation rig catches up smoothly or snaps on a designed beat.

This is another argument for simulation/presentation separation.

---

# 34. Readability: speed should remove information selectively

“Fast” does not mean “hard to understand.”

A good fast sequence removes the **middle**, not the cause and result.

Always protect:

- anticipation;
- attack direction;
- important contact;
- final pose;
- target identity;
- player input ownership.

You can aggressively abstract:

- intermediate limb positions;
- exact body trajectory;
- background detail during transit;
- physical acceleration curve;
- physically accurate camera motion.

This is how Counterstance can become extreme without becoming visual noise.

---

# 35. Do not confuse smoothness with quality

This point should be stated directly to any coding agent working on the game:

> **A smoother animation is not automatically a better animation.**

Interpolation is a tool.

It should be disabled when:

- the intermediate pose weakens a silhouette;
- the move should feel instantaneous;
- the visual rhythm depends on a hold;
- a smear should replace the literal middle;
- the character is meant to move beyond normal perception.

It should be kept when:

- locomotion requires continuous control feedback;
- the player is making fine directional adjustments;
- the camera needs stable tracking;
- the action depends on visible trajectory.

---

# 36. What to study in games beyond the current reference list

## Guilty Gear Xrd / Strive

Study frame-by-frame:

- how scale changes on limbs;
- when interpolation is absent;
- face corrections by camera angle;
- 3D model distortions on big attacks;
- shadow/light cheats.

Primary technical source:  
https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf

## Dragon Ball FighterZ

Study:

- high-speed transit;
- “anime camera” supers;
- hit-stop;
- graphic impact overlays;
- sudden perspective changes;
- animation holds in a 60 fps fighting game.

## Granblue Fantasy Versus / Rising

Study:

- ArcSys-style 3D anime animation with less extreme Dragon Ball iconography;
- weapon arcs;
- screen composition;
- controlled silhouette deformation.

## Spider-Man: Miles Morales — Vibe the Verse

Study:

- player animation at a deliberately different visual update frequency from the world;
- how traversal remains controllable despite stepped character animation.

## Hi-Fi Rush

Study:

- animation timing against musical grid;
- maintaining responsive inputs while visually honoring the beat;
- toon rendering and graphic overlays.

## Monster Hunter: World / Wilds

Study:

- different hit-stop values by weapon/move;
- how huge attacks spend time before and after contact;
- body reaction of very large targets;
- sound as weapon mass;
- camera restraint compared with anime fighters.

## Sifu

Study:

- one-versus-many readability;
- cinematic composition without taking control away;
- environmental finishers;
- rhythmic variation;
- clean silhouettes.

## Sekiro

Study:

- strict audiovisual language for deflect versus block versus hit;
- posture as combat rhythm;
- skill feedback that is immediately readable without giant UI.

## Final Fantasy VII Rebirth

Study:

- Cloud’s weapon weight versus movement speed;
- animation commitment versus cancel freedom;
- gap closing;
- air combat;
- how special moves temporarily change camera/presentation while preserving combat flow;
- layered music transitions.

## Final Fantasy XVI

Study:

- character-action cancel logic;
- Eikonic ability differentiation;
- larger-than-life VFX while preserving target readability;
- spectacle that remains player-triggered.

## Devil May Cry 5

Study:

- animation cancels that preserve perceived momentum;
- style hierarchy;
- move identity through timing rather than only effects;
- juggling and air-state readability.

## God of War (2018/Ragnarök)

Study:

- close camera combat readability;
- off-screen threat communication;
- strong weapon recall feedback;
- camera as a participant without constant shake.

GDC reference:  
https://www.gdcvault.com/play/1026423/Evolving-Combat-in-God-of

---

# 37. Named research references worth giving Claude

If another model has time to research individuals directly, use this shortlist.

### Anime / animation

- **Arifumi Imai** — spatial action, speed, camera, stretch/crush.
- **Masayuki Kunihiro** — impossible spacing, pose-to-pose high speed.
- **Nozomu Abe** — effects animation, impact graphics, energy language.
- **Yuichi Terao** — compositing, lighting, 2D/3D integration.
- **Yutaka Nakamura** — choreography, quick/slow, debris, environmental force.
- **Yoshimichi Kameda** — graphic impact frames, intensity over realistic weight.
- **Yoshinori Kanada** — irregular timing, pose emphasis, impact language.
- **Hiroyuki Imaishi** — limited animation, extreme posing, graphic action.

### Games / interactive presentation

- **Junya Motomura / Arc System Works** — Xrd 3D-to-2D animation pipeline.
- **Hidehiko Sakamura / Takashi Yamanaka** — Strive art direction/model lighting.
- **Teruki Endo** — FFVII Remake/Rebirth battle direction.
- **Hiroyuki Yamaji** — Rebirth battle animation direction.
- **Makoto Ise** — FFVII sound direction.
- **Mitsuto Suzuki / Keiji Kawamori** — interactive FFVII music.
- **Hideki Hosoi** — Monster Hunter sound direction and mix priority.
- **Jordan Layani / Kévin Roger / Benjamin Colussi** — Sifu combat/choreography.
- **Squirrel Eiserloh** — mathematical camera juice.
- **Mick Gordon** — interactive aggressive music / synthesis.

---

# 38. Concrete implementation roadmap for the current repo

This is ordered by leverage, not by visual spectacle.

## Phase A — instrumentation and separation

1. Add frame-step / presentation debug mode.
2. Make simulation transform versus render transform explicit.
3. Add per-action presentation metadata.
4. Add central semantic action events.
5. Add force-vector debugging.

Why first: every later visual experiment becomes much faster and safer.

## Phase B — Action Director

6. Add `ActionDirector` / `PresentationDirector`.
7. Move common hit/parry/landing presentation out of individual move functions.
8. Add intensity tiers P0–P6.
9. Add beat phases and scheduling.
10. Add local presentation holds that do not require global time freeze.

## Phase C — 2D timing inside 3D

11. Add per-action pose sampling frequency.
12. Add render-only scale/deformation channels.
13. Build three smear prototypes:
    - sword/arm stretch;
    - silhouette smear proxy;
    - multiples.
14. Test on exactly three moves:
    - dash-slash;
    - Thunderclap leg;
    - grapple spin.
15. Do not apply globally until those three are convincing.

## Phase D — sound hierarchy

16. Add category/priority metadata to sounds.
17. Add voice limits by category.
18. Add category-specific ducking/spectral ducking.
19. Preserve local parry/hit warning priority.
20. Add automated waveform/spectrogram diagnostics.

## Phase E — adaptive score

21. Separate musical layers.
22. Add gameplay heat state.
23. Quantize normal changes to musical boundaries.
24. Allow hard negative-space cuts for Counters.
25. Prototype only one encounter before system-wide rollout.

## Phase F — environment consequence

26. Add reusable directional ground/world response event.
27. Add persistent action scars: cracks/scorch/cut seams.
28. Add delayed secondary debris.
29. Make rain/fog/dust respond to top-speed travel.

---

# 39. Do not build these mistakes

## Do not add a global “anime mode” that simply makes everything 12 fps

Stepped motion is useful because it contrasts with smooth motion.

## Do not put impact frames on every hit

They stop being impact frames.

## Do not use camera shake as a constant energy source

It becomes visual noise and destroys scale hierarchy.

## Do not add more particles to fix weak animation

Fix pose, spacing and target reaction first.

## Do not solve speed with stronger motion blur

At the target style, deliberate smears, missing poses and persistent path information are often better.

## Do not let audio layers fight for loudness

Priority is more powerful than simply compressing the master harder.

## Do not use long automatic cinematic attacks to manufacture spectacle

Counterstance’s strongest design rule is player agency. The player should cause and shape the spectacle.

## Do not force simulation physics onto expressive animation

The simulation should enforce gameplay truth. The presentation rig should be free to lie.

---

# 40. A Claude-ready design contract

The following can be copied directly into an implementation prompt.

> Counterstance’s action direction is based on emotional physics, not physical realism. Preserve gameplay causality, hitboxes, player agency and readability, but allow the rendered character, camera, lighting, VFX and audio to deliberately violate realism whenever it improves perceived speed, weight, force or emotion.
>
> Do not automatically smooth animations. High refresh rate is for input and rendering; character pose timing may intentionally be stepped, held or discontinuous. At superhuman speeds, omit intermediate poses, use 1–2 frame render-only smears or deformation, then land on a crisp readable arrival pose.
>
> Separate simulation from presentation. Never distort the authoritative hitbox/network body to achieve a smear. Build render-only deformation, multiples, smear proxies and pose sampling.
>
> Every major action must be designed as a beat sequence: preparation, launch, transit, contact, hold, release, reaction, settle and aftermath as appropriate. Animation, camera, VFX, sound, music and world reaction should subscribe to the same semantic beats rather than each inventing their own timing.
>
> Every hit has one authoritative contact point and force vector. Target recoil, sparks, debris, camera impulse, sword trail and sound staging should agree with it.
>
> Preserve hierarchy. Ordinary attacks cannot consume the same visual/audio language as perfect parries, finishers and top-tier Counters. More powerful presentation should introduce qualitatively new grammar, not merely more particles.
>
> Silence, impact frames, blackouts, colour inversions, wide cinematic shots and full-screen lighting changes are punctuation. Use them when a moment deserves them and pair silence with a visual event worth watching.
>
> Treat sound as part of the animation. Protect timing transients, reserve spectral identities for key mechanics, implement sound priority/voice limits, and allow important actions to carve space out of music/ambience.
>
> The player should feel that the game can briefly behave like 2D sakuga while remaining a responsive 3D action game.

---

# 41. Reference source index

## Core anime / animation technique

Arifumi Imai interview — stretch/crush, animation philosophy:  
https://exp-d.com/interview/18653/

Yutaka Nakamura interview, part 1:  
https://wavemotioncannon.com/2016/10/05/interview-yutaka-nakamura-web-anime-style-7192003-part-1/

Yutaka Nakamura interview, part 2:  
https://wavemotioncannon.com/2016/11/02/interview-yutaka-nakamura-web-anime-style-7192003-part-2/

Yoshimichi Kameda interview — impact frames / brush work:  
https://fullfrontal.moe/kameda/

Shinsaku Kôzuma interview — Kanada timing and CG conflict:  
https://fullfrontal.moe/shinsaku-kozuma/

Remembering Yoshinori Kanada — irregular timing versus CG interpolation:  
https://animetudes.com/2023/07/21/remembering-yoshinori-kanada/

## Ufotable / Demon Slayer production

Demon Slayer Infinity Castle — Kunihiro and physics-breaking action:  
https://gizmodo.com/demon-slayer-infinity-castle-anime-ufotable-trilogy-akaza-tanjiro-2000703501

Ufotable production discussion — 2D/3D pipeline reversal for Kunihiro:  
https://bangumi.tv/blog/365733

Yuichi Terao / Demon Slayer compositing discussion:  
https://scifijapan.com/articles/demon-slayer-kimestu-no-yaiba-infinity-castle-fan-packed-san-diego-comic-con-panel-on-saturday-july-26th

Crunchyroll interview with Haruo Sotozaki and Yuichi Terao:  
https://www.crunchyroll.com/news/interviews/2025/7/27/demon-slayer-kimetsu-no-yaiba-infinity-castle-staff-interview-climax-and-working-as-one

Nozomu Abe / ufotable effect-production discussion:  
https://note.com/morikai33/n/n887294f062b9?hl=en

## Real-time 3D anime / smear / stepped animation

Guilty Gear Xrd GDC 2015 — the single most important technical reference:  
https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf

Guilty Gear Strive Unreal Engine interview — per-part forced shading/lighting:  
https://www.unrealengine.com/developer-interviews/how-guilty-gear--strive--hits-an-ultra-combo-with-groundbreaking-visuals-and-gameplay

Arc System Works continuation from Xrd to FighterZ/Granblue/Strive:  
https://noisypixel.net/guilty-gear-strive-daisuke-ishiwatari-takeshi-yamanaka-interview/

Spider-Man Miles Morales Vibe the Verse:  
https://support.nixxes.com/hc/en-us/articles/48534761314963-Why-is-my-character-movement-choppy

Hi-Fi Rush music-synced animation:  
https://www.gameanim.com/2023/09/08/hi-fi-rush-music-synced-animation/

Hi-Fi Rush 3D toon rendering GDC:  
https://gdcvault.com/play/1034330/3D-Toon-Rendering-in-Hi

## Combat feel / camera

Impact-feel research:  
https://arxiv.org/abs/2208.06155

Game Feel survey:  
https://doi.org/10.1109/TG.2021.3072241

Squirrel Eiserloh — Juicing Your Cameras With Math:  
https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing

God of War combat design:  
https://www.gdcvault.com/play/1026423/Evolving-Combat-in-God-of

Sifu combat/choreography:  
https://www.unrealengine.com/developer-interviews/old-boy-john-wick-sifu-the-design-of-a-pak-mei-master

## VFX

Riot League of Legends VFX Style Guide:  
https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/

## Monster Hunter sound and weight

Monster Hunter Wilds hit-stop discussion:  
https://mp1st.com/news/monster-hunter-wilds-interview-designing-the-game-to-welcome-newcomers

Hideki Hosoi sound-direction interview:  
https://www.theesa.com/behind-the-scenes/designing-the-wilds-how-hideki-hosoi-created-the-soundscape-for-monster-hunter/

Capcom Monster Hunter Rise sound-team interview:  
https://news.capcomusa.com/2021/03/03/monster-hunter-rise-interview-with-the-sound-team/

## Final Fantasy VII

FFVII Rebirth development documentary / staff disciplines:  
https://na.finalfantasy.com/news/2516

FFVII Rebirth battle director Teruki Endo interview:  
https://www.rpgfan.com/feature/final-fantasy-vii-rebirth-teruki-endo-interview/

FFVII Remake music / interactive transitions:  
https://www.gamespot.com/articles/final-fantasy-7-remake-team-explains-how-they-rewo/1100-6475833/

Mitsuto Suzuki interview — dry timing-critical mixes:  
https://sonicwire.com/news/special/interview_ms2_en

FFVII Remake animation production:  
https://cgworld.jp/feature/202012-ffvll-02.html

## Music / audio

DOOM Behind the Music GDC:  
https://gdcvault.com/play/1024068/-DOOM-Behind-the

Temporal ventriloquism / audiovisual synchrony:  
https://pubmed.ncbi.nlm.nih.gov/15161383/

---

# Final synthesis

Counterstance is already closer to the target than it may feel while playing because the repo contains many of the correct individual techniques.

The next leap is not another collection of isolated effects.

It is to make the game think like an **action director**.

An animator should be able to decide that a sword swing is held for 240 ms, crosses the entire attack distance in one visual frame, becomes a stretched render-only smear for the next frame, freezes at contact for 45 ms, allows the attacker to move again before the target, darkens the world but leaves the blade edge lit, lets a sharp transient define contact while the music vacates the centre of the mix, then sends the target and debris outward on staggered timings while the camera damps home.

None of those choices is individually revolutionary.

The quality comes from all of them describing **the same event, in the same direction, with the same hierarchy and rhythm**.

That is what the best anime references do.

That is what Monster Hunter demonstrates with hit-stop and sound.

That is what Arc System Works proves can exist inside a real-time 3D game.

And that is the path by which Counterstance can stop looking like a 3D game with anime effects added on top and start feeling like an expressive animated action language that happens to be playable.
