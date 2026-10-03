# Counterstance: the character redesign (notes for the design session)

**Status (2026-10-03):** the first pass is built for the heroes (CS-006, `js/dress.js`): skin, the outfits the user and their wife chose, continuous bodies through the joints (§4), faces. The user changed two of the constraints below: the heroes are no longer dark silhouettes ("they need to be skin colored, not pitch black"), and faces are being tried ("can we do smiles? Can we do eyes? Like stickman eyes?"). What's below is the original plan, kept for what's left (sketches, cloth that moves, enemies).

**Status before:** PROPOSED. Nothing here is built. These are the things to account for and consider when the heroes (and enemies) are designed properly (BOARD CS-006, QUESTIONS 62, STORY v2: "the heroes' looks get redesigned in a pass of their own"). Written 2026-09-28 from a conversation with the user.

---

## 1. The constraints (the user's, 2026-09-28)

- **No 3D modelling and no keyframing by the user.** "I tried animation and modelling for quite some time, but as a solo dev it was taking simply far too much time and resources." The LLM builds and animates everything, in code.
- **The user's input is hand-drawn sketches** (and their references). Claude reads them and visualises them in the game.
- **The dark silhouette stays.** "It makes the animations look WAY better than they are."
- **Keep using tricks like that:** clothing and similar, "to give an impression of a far better done animation and art direction than there actually is".
- Standing rules that apply: no faces (GDD 16), standard frame rate (AGENTS rule 8; the only held poses are the three signature holds), every effect gets a setting and phones must perform (rule 10), co-op first (rule 11), never dull something approved (rule 12).

## 2. Where the characters are today

- A figure (`Figure`, `js/rig.js`) is **rigid primitives placed between solved joints**: a lathe-shaped torso, sphere head and hands, capsule limbs, box feet. No skinned mesh, no skeleton.
- The **ink shader** paints it near-black with a crisp rim lit by the moon, the fires and the parry flash (`InkShader`, `js/render.js`).
- **Secondary motion** is already procedural: the scarf, hair and hip tails are rope simulations drawn as ribbons.
- The **pose system** (pose channels, two-bone IK, the kinetic chain that lets the blade arrive last) is the valuable part, and it's independent of what the body looks like.

### Why the silhouette works
- Rigid segments can't deform badly in extreme poses (the Zenitsu crouch, the Star raise, the wheel). They just overlap, and the black hides the overlap.
- With no faces or surface detail, you read the line of action, which the procedural poses do well.
- It needs no art pipeline, and it's cheap enough for a 20-50 enemy fight on a phone.
- The OLED direction (pitch black, tiny bright amber highlights) makes the shape matter even more: surface detail disappears in the dark.

### Where the primitives limit it
- **Silhouette identity:** capsules read as a mannequin however good the pose. Demon Slayer's pose language comes from hakama flares, sleeves, the scarf line and proportions, not from anatomy. Today the heroes differ only by rim colour and scarf.
- **The rim light breaks at every joint:** a fresnel rim is only as smooth as the surface under it. Capsules and spheres give seams and lumps where a continuous surface would give one clean line (the ufotable look).
- **Proportions are stuck** at "tubes of a given radius": no taper, no drawn anatomy.

## 3. The sketch-to-game pipeline

The loop: **the user draws, Claude writes it as code, the user checks a render against the drawing.**

- **Pose sketches → pose data.**
  - Rough is enough: the line of action, where the hips and shoulders point, where the hands are, the blade as an arrow, the ground line.
  - A simple template helps: **one front view and one side view per pose**.
  - Claude writes it as a pose in `anims.js` (`PD({...})`), renders it from the drawing's angle in the dojo (`__cell` / `__sheet` contact sheets), puts the two side by side and corrects it.
- **Costume and silhouette sketches → shape data.** A drawn outline of a hakama, sleeve or coat becomes a profile curve and a few numbers (panel count, length, stiffness), the way the torso is already a lathe profile.
- **Phone videos of the user acting a move → poses.** Frames are pulled into sheets (as with the Iansan and Zenitsu clips) and the key moments become poses. The user never opens an animation tool.
- **A pose library:** named key poses the user has approved, reused and blended. It grows with every pass.

## 4. The body: one continuous shape, still all code

- **A smooth surface generated through the solved joints every frame** (a lofted tube: shoulder → elbow → wrist, hip → knee → ankle, pelvis → chest → neck), with a **thickness profile per limb** shaped from the character sketches.
- What it gives: one unbroken rim line, limbs that taper like drawn anatomy, nothing clipping at the joints.
- **No modelling or rigging:** the skeleton is the one the pose system already solves, so poses, co-op sync (pose channels are what's sent) and the kill split all keep working.
- **Proportions become design choices,** per character: long legs, a narrow waist, broader shoulders for Clyde, a leaner build for Vee (to be decided from the sketches).
- **Keep the current figure as a fallback** behind a setting, and prototype the two side by side in the dojo.

## 5. Clothing: the best "looks better than it is" trick

Cloth that moves after the body makes simple animation read as expensive: the eye credits the motion with weight and follow-through.

- **Hakama or long-coat panels:** a few strips hanging from the hips, pushed out by the legs, swinging on their own. They flare on spins and the wheel, trail on dashes and the rush, settle after landings, and hide the legs' mechanics.
- **Sleeves and a haori:** panels off the arms that snap behind each cut, which roughly doubles how big a swing looks.
- **Hair and tails:** the existing ropes, with more strands and thicker ends.
- **Identity by outline:** Vee and Clyde recognisable from their shapes alone, which suits the no-faces rule. The scarf may move to one hero only (QUESTIONS 48, CS-026).
- **Springs, not physics:** a few strips on the existing rope system is all this look needs. Keep it light for 50 enemies (enemies can have fewer, stiffer panels).

## 6. Stylising the motion (shape tricks, not frame-rate tricks)

- **Stretch fast limbs and the blade** along their motion on the fastest frames (the anime smear-frame trick), as geometry, so the frame rate stays standard.
- **Multiples:** two or three ghost copies of the blade or arm across one fast frame (Demon Slayer's sword arcs). The afterimage system (`FX.ghost`) is a start.
- **Hold poses, move fast between them:** strong key poses (from the sketches), near-instant transitions, a small overshoot. A snap into a held pose reads as intent.
- **Small life touches:** breathing, weight shifting between feet, the head turning to track threats, hands tensing before a parry. Cheap, and they make a standing figure feel animated.

## 7. Lighting and staging: let the dark do the work

- **Backlighting** is the strongest silhouette trick: neon signs, fire and the parry light behind characters from the camera, so the figure reads as a hard black cut-out with a glowing edge. Levels can place these lights deliberately.
- **Wet-ground reflections** of the neon and sparks (the Blade Runner trick): tiny bright shapes doubled in the floor make a nearly black scene feel rich, and they're cheap to fake.
- **Light only where the action is:** the blade, sparks and flashes light the figure; the rest stays black (the OLED direction, CS-029).
- **Light shafts** from heavy parries and Counters are built (2026-09-28, Settings → Light shafts); they fit this look.

## 8. Where not to spend effort

- Detailed textures, faces or surface detail: the dark swallows them.
- Realistic cloth physics: springs are enough.
- More particles for their own sake: the screen is already busy. Shape and light pay back more now.

## 9. Technical things to account for

- **Afterimages** (`FX.ghost`) copy the figure's segments (`fig.segs`). A continuous body needs its own afterimage path, or ghosts that stay segment-based.
- **The kill split** cuts the figure with clipping planes (`Enemies.corpse`). Clothing and a lofted body must take the same planes, or halves will keep whole coats.
- **The enemy smear, twist, squash and tremble** act on the figure's group; check each with the new body.
- **Co-op:** clothing is cosmetic and simulated on each machine from the synced pose. Nothing new goes over the network.
- **Performance:** budget for 20-50 enemies (the club chapter) on an iPhone. Enemies can use a cheaper body and fewer panels than the heroes, with a level of detail by distance.
- **Settings:** clothing and the new body each get a setting (rule 10), with the current figure as the fallback.
- **Mercy and brutal kills** (factions, built 2026-09-28): the new body must support both presentations (the hack severing and the body lowered, and the alien's split).

## 10. For the design session: questions to answer

1. Silhouettes: sketch Vee, Clyde, a hacked townsperson and an alien side by side. Is each recognisable in pure black?
2. Proportions: how stylised (heads per body, leg length, waist)?
3. Costume: what flares, what trails, what snaps (hakama, coat, sleeves, hair, scarf)? Who wears the scarf?
4. Colour: which rim colour and which one accent per character, within pitch black and amber?
5. Clyde as the ranged hero: how does his silhouette say "tech man" without a face (a rig on the back, a long coat, the rifle's shape)?
6. Enemies: how do hacked townsfolk read as people you knew (club clothes, workers) while staying cheap enough in numbers?
7. Which signature poses to sketch first (the pose library's first entries)?

## 11. Suggested order

1. **The sketch pipeline:** one pose sketch, rendered next to the drawing, to agree the loop works.
2. **Hakama and sleeves on the current figure,** behind a setting, tested in the dojo and on the phone (the biggest visible win for the least risk).
3. **The continuous body,** side by side with the current figure, once the character sketches set the proportions.
4. **Backlighting and reflections** in the visual pass (CS-029), when the OLED direction is settled.
