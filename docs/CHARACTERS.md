# Counterstance: the character redesign (notes for the design session)

**Status (2026-10-04):** decided and built: **shadow shapes** (§0; GDD 16.1). The heroes are near-black figures in the shapes of their clothes, colour only in the light, no faces; clothes fitted at the frame and loose at the ends; Vee's scarf and goggles, Clyde's trailing wraps and field rig; emotion by body language (`manner`, anims.js). The eye close-ups (CS-190) and the rest of the cast (CS-191) are next.

**Status (2026-10-03, later):** the approach was reconsidered after two dressed passes (§0, QUESTIONS 135-136).

**Status (2026-10-03):** the first pass is built for the heroes (CS-006, `js/dress.js`): skin, the outfits the user and their wife chose, continuous bodies through the joints (§4), faces. The user changed two of the constraints below: the heroes are no longer dark silhouettes ("they need to be skin colored, not pitch black"), and faces are being tried ("can we do smiles? Can we do eyes? Like stickman eyes?"). What's below is the original plan, kept for what's left (sketches, cloth that moves, enemies).

**Status before:** PROPOSED. Nothing here is built.

---

## 0. The approach, reconsidered (2026-10-03, after two dressed passes)

**The user:** "Vee still looks half decent, save for her weird hair coming around her ears... but Clyde, especially his face and hair look god awful... I don't think expressions are working at all... both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc... forget how I told you to make them look, and how our current implementation works... we need to do alot more characters... We need to figure out our approach first."

**Why it went wrong (the diagnosis):**
- **The drawing outran the motion.** Our animation is procedural: a few key poses per move, IK, a kinetic chain, springs. That's Overgrowth's and Rain World's level, and it reads beautifully on an abstract figure. Skin, anatomy and faces ask the eye to judge the motion as human, and it isn't, so the flaws became the subject (the uncanny valley of motion: RESEARCH "Characters: how others make simple figures look alive").
- **Faces and hair need an artist's hand or a tool.** A face drawn from code onto a smooth head is an emoji on a ball; procedural hair is a helmet or a pincushion. Everyone who made simple figures work either left the face out (Superhot, Inside, Journey) or designed something to stand in for it (Hollow Knight's masks).
- **The poses belong to one body.** Every move was authored for Vee's build; on Clyde's bigger, taller body the same lean reads as a hunch. Whatever the look, each hero needs their own posture (a layer over the shared moves).
- **It has to scale.** More heroes, six enemy types, the townsfolk, the priest, the Courier, the bosses: the approach has to make a new character cheap.

**What the current pipeline is good at:** silhouettes (any shape lofted through the joints), cloth and hair that move (ropes, springs), the light (rim, lights out, the parry's flash), and fluid, readable motion from a handful of poses. What it's bad at: faces, hair, anatomy up close.

**The options:**
1. **Living shadows** (recommended): back to the ink figure the user loved (black, a hard bright rim), but each character's design becomes its *shape*: Vee's flowing trousers, cropped collar and long ponytail; Clyde's hood, spikes and trailing wraps; plus a breath of their colours in the edge light. All the life goes into cloth, hair and pose (Journey's lesson). Faces: none, or two small marks of light for eyes that narrow, shut and widen. A new character is a silhouette, a colour and its cloth. (Inside, Limbo, Superhot, Ape Out, Journey.)
2. **Masks:** the same stylised bodies, each character wearing a designed mask or visor that carries who they are and their few expressions (Hollow Knight, Tunic, Sable). It changes the heroes' look (a cutter's visor for Vee, a tech visor for Clyde?).
3. **Real anime models from a character creator:** the user (or their wife) designs each character in VRoid Studio (free, sliders, no modelling); the game loads them (VRM, three.js) and our animation drives their skeletons. Real anime faces with expressions, hair and outfits. Costs: rebuilding how characters are drawn and animated; detailed humanoids make the motion's flaws *more* visible, so the animation work rises a lot; big files and heavier on phones; enemies would still need a cheaper style.
4. **Brush ink (experimental):** characters painted as brush strokes over the joints, like animated sumi-e (Ōkami), not as 3D bodies. The most hand-drawn feel; untried at this scale.

**The mockup** (`dev/scenarios/heroes-looks.js`, removed once the look was built: it's in git at 03f6e3d; the sheets were `dev/shots/looks_vee.png`, `looks_clyde.png`): the same moments (idle from the front and three-quarters, the play camera, a run, a sprint, a strike) in four looks: now; the old ink figure; the outfit shapes in shadow (the dressed bodies, ink-shaded in the hero's rim colour, no face); and the same with the outfits' colours only in the edge light. What it showed:
- **The shadow shapes read better than both.** No joints showing, a continuous edge of light, and the outfits survive as shapes: Vee's flared trousers, cropped shirt and ponytail, Clyde's width, hood and spikes. Clyde's face and hair stop being a problem the moment they're a silhouette.
- **The old look's real star was the white scarf:** one bright thing that moves, against a dark body (Journey's lesson again). The shadow shapes lose it, so each character needs a bright signature of their own (a scarf, a ribbon, their wraps).
- **Clyde's sprint hunch is in every look:** it's the pose, not the drawing (CS-189).
- **Colour only in the light** is subtle at play distance; it would show most in the parry's flash and by the fires.
- Not mocked: masks, eye marks, anime models. (The ink shader lights cloth seen from inside as if it were an edge; the mockup patches that, and a real pass would too.)

**Whatever is chosen:** a posture layer per character (Clyde's sprint stops hunching), animation polished by the principles that make stick figures fluid (arcs, overlap, follow-through, smears), and a review of every character from every side in every move before shipping (`dev/scenarios/heroes-review.js`). These are the things to account for and consider when the heroes (and enemies) are designed properly (BOARD CS-006, QUESTIONS 62, STORY v2: "the heroes' looks get redesigned in a pass of their own"). Written 2026-09-28 from a conversation with the user.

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
