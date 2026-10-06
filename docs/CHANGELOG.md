# Changelog

Newest first. Each pass lists what changed, why, and how it was checked. "Checked" means scripted runs and captured frames unless it says played. Audio is measured, never heard.

**Archive:** September 2026 (2026-09-23 to 2026-09-30) is in [changelog/2026-09.md](changelog/2026-09.md). Split 2026-10-05: this file was 2.6 KB from the size the Read tool can open whole.

## 2026-10-06 · Vee final; Clyde's trousers from the references: cargo, plain or none; his wrap ends at the side (CS-220)

- **Asked:** "Vee as of now is perfected ... This is it, this is our final design" and "mark Vee as completed"; Clyde: "his pants just look a little too fluff ... like he looked better naked ... the leftover flying ribbon thingies of his leg wraps seem misplaced and also a little too thin. But yeah give me some suggestions"; then eight references, techwear cargo joggers, "just the pants ... the leg wraps and current feet stay as is". Next, after the designs: "redo anims, and rework Clyde's combat from ground up".
- **Vee:** her final design is simply hers: the blade tail, the longer legs and her clothes are no longer options (the ponytail, the bob, the side sweep and their scalps gone; `veeHair`, `veeBody`, `veeClothes` gone; the Try page shows no Vee heading). Cards: CS-221 (her core reacting to play), CS-222 (Clyde's combat from the ground up), CS-207 (the animations) after the designs.
- **Clyde:** why the balloons failed: his V became a bowling pin, ~32 cm across at each knee, the legs hidden. Try options → Clyde → Trousers: **cargo** (the default, from the references: roomy through the seat and thigh, tapering, two soft stacks above the wraps, a bellows pocket on the outside of each thigh, webbing straps hanging from them and one from his right hip, each ending in a clip that catches the light; the straps anchored on the trousers' own cloth as it moves, kept off his legs, heavy enough to swing rather than stream), **plain** (the same cut), **none**. Wrap ends: **at the side** (knotted on the outside under the knee, twice as wide, a quarter twist so they show from the front and the side) or **none**. The balloons and the slim cut went (neither in the references).
- **Checked:** 54 checks pass (`clothes` covers his three trousers and the ends tucked in; `veeLegs` audits her skin on her own legs); the three trousers from four sides in the game's look and clay, walking, running and sprinting (`clyde-pants.js`, `cloth-walk.js`). A glow in my comparison sheet came from the script's own reopening of the viewer: switching in the viewer, closing and reopening it, are all clean.
- **Not checked:** the straps in a fight (the guns, the wheel); the phone.

## 2026-10-06 · The suits lit (cores, data lines), Clyde's console, Vee's katana; a setting for the cloth (CS-220 stage 2, CS-180)

- **Asked (picked):** "their core at the lower back like we discussed as well and small little data lines, razer thin streaks here and there across the body for a stylish look"; "Vee's katana"; "Clyde's console".
- **Built:** the core: a ring, a dark disc and a bright point on the small of the back, just above the waistband, seated on the skin's own surface each frame (on the torso's shape alone it sank half into his back). The data lines: drawn by the suit's own shader from where each pixel lies on the body (the skin carries `aPar`, `skinParams`), a razor's width at any distance (far off they fade to their share of a pixel instead of flickering), tapered, some in dashes, a packet of light running along each; hers few and off the middle, his in pairs (`SUIT_LINES`); hers a warm white, his a cool one. Both brighten with the Weight, the pulse quickens, and both go out with every parry. Clyde's console: a slim slab on the outside of his left forearm, held by two turns of the wraps, its screen filling with the Weight. Vee's katana (`katanaGeometry`, the heroes only): a curved shinogi blade, dark at the back and polished past a wavy hamon to a bright edge, a kissaki, a bright line along the curved edge, a habaki, an oval tsuba, a tsuka wrapped over pale diamonds, a kashira, a curved saya. Settings → Characters → Cloth that moves (rule 10: 0.24-0.31 ms a frame a hero on the M4 at 60 fps, half that at 120).
- **Checked:** 54 checks pass; the torsos from ten sides, the forearm and the console close, the katana on a card from its own axes and lights out (`katana.js`).
- **Not checked:** the pulse and the Weight's brightening in a real fight (stills only); the phone's cost; the katana in the trail and the afterimages.

## 2026-10-06 · The heroes dressed: her wide trousers and ribbon, his baggy trousers and wraps; her hips toned down (CS-220, stage 1)

- **Asked:** "lets put some clothes and accessories on them, I am sure you can find some notes" (GDD 16.1, agreed this morning); picked: Clyde's wraps "forearms, al the way to wrists, not the hands", Vee's trousers "Floor-length wide"; then, watching: "too flowy ... I can see her whole leg", "her ass is still INSANE ... tone her hip down by like at least 35%", "the pants need to come up a little higher", "waay to reactive when in motion".
- **Built:** `Shell` (a fitted garment laid on the one skin: the body's own surface pushed out, the hollows bridged, moved with it, so it fits in any pose) for the trousers' tops; `skinParams` (where each skin vertex lies: part, along, round); the trouser legs as cloth in the air (`clothStep`: each panel pushed by the air across it, a flap, bending stiffness, damping, rounder knees, hanging from the thigh at rest only). Vee: the trousers, a waistband at the waist dipping a little behind, her ribbon (a band on her neck's measured surface, `neckRadii`; a knot behind her left ear; two loose ends). Clyde: baggy trousers ballooning into wraps wound from the ankle to under the knee (Gogeta's leg bands), his forearms wrapped to the wrist, the ends loose. Try options → "Clothes" for each hero (on, or the bare suit).
- **Changed on the body, at the user's word:** Vee's hips 38 → 31 cm across (her hip joints 2.3 cm in each side, `hipW`; the hips' curve below the waist halved; the thighs' tops narrower from the front), the seat 25 → 21 cm deep; under the trousers her glutes pressed flatter still.
- **Tools:** `cloth-motion.js` (the game's run, sprint, stop, turn, jump, with the hem's own motion in numbers), `cloth-walk.js` (the viewer's walk and run from three sides), `closeup.js` parts legs and arms, `proportions.js` hips and depths with the arms raised. A check: `clothes`.
- **Checked:** 54 checks pass; clay, the game's look and silhouettes from ten sides; in motion from the side and behind; onion of her silhouette before and after.
- **Not checked:** in the user's hands since the last calming; the wheel, the dive and a real fight in the trousers; Clyde's wraps against his guns; the phone's frame time (two cloth legs a hero).

## 2026-10-06 · The blade tail, polished: a sleek scalp, a smooth arc, face locks of hair (night, round 1)

- **Asked:** "her hairstyle is great but needs further imrpovement" (the blade tail, picked tonight).
- **Found (clay, every side; `closeup.js --arg hide=strands|clumps`):** the cap alone is already sleek; the clumps on it were plates 6-12% off the skull with grooves between and a ledge at the hairline: a helmet. The arc a chain of straight 6 cm segments; the face locks 2.4 mm wires.
- **Built:** her scalp for the blade tail: the cap thin and tight (`cap` per style: 1.2% off the skull, 0.8% more behind, where 2% and 4% suited hair hanging down), and on it ten fine comb lines drawn up to the tie, each a leaf pointed at both ends (`leaf` in clumpHair), beginning behind the hairline. The locks with twice the points, half as far apart (the same lengths, the same lift); the face locks flat ribbons 4 mm across. The other styles and Clyde's hair untouched.
- **Tried and dropped:** the plates laid flatter and feathered: they read as ragged bangs.
- **Checked:** 53 checks pass; clay and the game's look from ten sides (dev/shots/close_vee_hair_blade3.png, close_vee_jaw_scalp4.png); standing, running, sprinting (hairstyles.png, viewer.png).
- **Not checked:** in the user's hands; a whole fight (the locks against the sword).

## 2026-10-06 · Clyde's lumps beside the biceps fixed, his pecs a plate; the blade tail Vee's default; a local server for the pane

- **Asked (mid-pass):** "why does clyde have middle boobs"; "from the sides he looks fine but from front and back he has two fat boobs right next to each of his bicep"; "where are Vee's hair that I liked?? Why's she back to a basic pony tail??" (the blade tail, asked and picked); "I meant your browser tab in the Claude harness it keeps opening counterstance's vercel url".
- **Found:** my narrowing an hour before faded in from mid-chest (sstep 0.45 → 0.75), so the lats kept their width, wider than the chest above them: from the front and behind a lump between the torso and each bicep. Looking for "middle boobs" first, his pecs were two mounds centred 18° off the sternum with a cleavage (their lower edge low mid-pec, rising to the sternum). Vee's hair: nothing removed; picks live in the browser, the renders have none.
- **Built:** the narrowing from the lats up (sstep 0.3 → 0.45): his half-width climbs steadily from the waist to the armpit; his pecs a plate (full to the sternum but for a faint line, the lower edge lowest by the sternum, climbing out to the armpit, thinner, a smaller swell). The blade tail her default (variant.js `def`), so every device and render shows it. `dev/serve.mjs`: dev/serve.py in Node, for the pane (`.claude/launch.json` "counterstance-node").
- **Checked:** 53 checks pass; Clyde's upper body from four sides in clay and the game's look (dev/shots/close_clyde_upper_lats.png).
- **Then:** the pane on http://localhost:8765 (the prompt allowed): the `#viewer` route opens the model viewer, Vee in the blade tail, no errors.

## 2026-10-06 · Clyde's frame narrower again, the deltoid pads gone (night, round 1)

- **Asked:** "Clyde's frame remains still too wide, but hsi hands, general shape and feet are looking INSANELY good. Love em." (FB-232, FB-233: his hands, shape and feet approved, BOARD §5.)
- **Found (dev/scenarios/proportions.js, a flat front silhouette):** his shoulders spanned 37.7% of his height; the pair sheet's front view 34%, its back 31.6%. In clay the width was as much the deltoids' caps standing out past the shoulder line, on thick upper arms, as the frame: shoulder pads.
- **Built:** the frame 13% narrower than the approved body at the shoulders all told (the joints, the chest's rows above the waist, the yoke; it was 5%), the deltoids' side bulge cut by a third, the upper arms 5% slimmer: 35.3% of his height. The V from the chest to the waist, the hands and the feet untouched.
- **Checked:** 53 checks pass (his gun play included); the clip lint the same before and after; the onion (dev/shots/onion_clyde_full.png); the upper body in clay and the game's look (dev/shots/close_clyde_upper.png).
- **Not checked:** in the user's hands; his animations on the narrower frame (his arms sit 1.6 cm further in each side; his poses are queued to be redone after the bodies anyway).

## 2026-10-06 · Vee's bust and glutes as round forms; her neck matched to the design sheet (night, round 1)

- **Asked:** "the butt and boobs on Vee are not quite right yet"; while watching: "her neck still feels too tall, the distance between her head and torso vs the provided design sheet, doesn't match".
- **Found:** in clay and against both design sheets' side and back views (new `dev/scenarios/torso-lab.js`): the bust a cone from the side; the glutes a wedge, a bustle: the old glute lobes still ran under the new forms (twice the glutes), and below the hip line the skin is a bridge to the thighs that had 6 rings, three across the glutes' curve. The back dead straight from the side.
- **Built:** `VEE_FORM`: the bust and glutes as shapes (each a pair of domes round the ring, a round lower curve and a long S above, the valley between part-filled; `formAt`), in place of the lobes; the bust's lower curve fuller (a hemisphere from the side); the small of her back hollowed 2.2 cm, so the glutes rise out of it; 32 rings round her torso (20) and 12 across each hip (6). Her neck: measured against the pair sheet (new `dev/scenarios/proportions.js`, landmarks as shares of the height) and her head seated 4.4 cm lower than this morning in all.
- **Checked:** 53 checks pass (the skin audits: closed, nothing folded, with the finer rings); the lab's rounds (torsolab_now, _fixed, _t1, _t2); the game's look from ten sides (dev/shots/close_vee_torso.png). Measured: the bust's apex 0.78 of the way from the crotch to the shoulders (the sheets ~0.75).
- **Not checked:** in the user's hands; in motion (a run, a slide, a Counter's crouch: the forms ride the torso's rings, so they bend with it); the sheets disagree on size (one slender, one curvy): hers sit between.

## 2026-10-06 · The jaws, both heroes; Vee's neck thicker, without its collar block (night, round 1)

- **Asked:** "The jaw needs imrpvoement on both characters"; mid-pass, watching: "the biggest thing missing for her to make her face look right is a slightly thicker neck/throat, It's WAY too thin". (FB-227 to FB-235; 14 new references in dev/refs/alienx.)
- **Found (in clay, the new `closeup.js`):** both jaws were a boot from the side: the underside a flat shelf back to the neck, the chin a hard corner jutting in front of it; Clyde's a sharp V from the front. Vee's neck a 6 cm pole rising out of a block (her torso's skin runs to 1.1 of its length and held its top row's width past it: a turtleneck).
- **Built:** both jaws' rows re-cut (squareJaw): the jawline climbs from the chin at once (Vee ~20° steepening to ~40°, a fine chin under the face; Clyde a broad chin a little square, its underside lifted on an eased curve, a new 7th column, so it rounds under with no notch; his lower face a touch shorter, long 0.07). The head's sphere 48 × 36 (was 40 × 28). Vee's neck 8.8 cm (×1.45), the throat as full as the nape, flaring into the shoulders; her torso read to 1.1 and narrowing into the neck. Her head and neck numbers in one place (`VEE_HEAD`).
- **Tools:** `dev/scenarios/closeup.js` (a part from ten sides in clay, the game's look and silhouette), `dev/scenarios/jaw-lab.js` (both heads under the references' heads, reshaped from arguments), `body-match.js --arg fill=1` (a drawing's white trim counted as body).
- **Checked:** 53 checks pass; the lab before and after (dev/shots/jawlab_before.png, jawlab_after.png); Vee's neck from ten sides.
- **Then (the user, watching):** "Now her neck+body suit is a bit too long, like distance of her head to her torso": her head seated 2 cm lower on its point (`VEE_HEAD.seat` -0.006 → -0.026, the skin's neck and the head both read it; the rig's joints unchanged).
- **And:** "the distance between her head and torso vs the provided design sheet, doesn't match": measured, new `dev/scenarios/proportions.js` (landmarks in heads below the chin, from a flat front silhouette): the sheet's front view 0.21 / 0.41 / 1.07 (the neck widening, the shoulder line, the bust's apex), hers 0.30 / 0.60 / 1.24; the seat to -0.05 → ~0.2 / 0.47 / 1.12. The sheet's head is ~15% bigger against her height (7.3 heads to her 8.55): left, a question.
- **Not checked:** in the user's hands; Clyde's ridge on the new jaw in play (it follows the jaw by construction).

## 2026-10-06 · Deploys unblocked: this machine had no git identity

- **Found:** the live site had none of the evening's three passes. Vercel BLOCKED each deploy: the commits were authored `Masroor Ahmad Shafiq <sheru@masroors-mbp.home>` (git's fallback on this machine, which had no `user.email`), not the account's author.
- **Done:** this repo's git identity set to the one every earlier commit used (`Sheru Shafiq WORK`, the user's email); this commit deploys all three with it. The pushed history left as it is (no force-push). Lesson in docs/guide/lessons.md.

## 2026-10-06 · Vee's hair: three new to try, and hair that sits on her head

- **Asked:** "I like the pony tail the most on her but that's only because it's the one that looks the most normal... I need something cooler for her."
- **Thought:** her hair is black on black, so "cooler" has to be a shape against the rim and the way it moves. Three different shapes, each a reason: the blade tail (the ponytail you liked, made a silhouette: tied high, arcing over, points), the sharp bob (sleek and far-future, the long neck bare, the opposite of long), swept to one side (asymmetric, one long side to move).
- **Built:** pause → Try options → Vee → Hair (and the viewer's row): ponytail (the default now), blade tail, sharp bob, swept to one side; the loose hair and the braid gone (they lost to the ponytail), with their scalp and the braid's bumps. New in the strands: a tie's lift (the root drawn toward a curve leaving the tie and bending down, so a tail arcs over before it falls; pushed straight it hung in a hook), `wrap` (a strand's width round the head where it grows: across the head, side strands stood out as fins), the tie where the style puts it.
- **Fixed on the way:** her hair collided with a ball while her head is drawn 14% narrower (`headS`), so side strands stood 1.7 cm off her temples; the head is now the ellipsoid it's drawn as, and the strands' roots sit on it (the ponytail's moves ~3 mm).
- **Checked:** 53 checks pass; each style from the front, the side, behind and running (dev/shots/hairstyles.png).
- **Not checked:** in the user's hands; the styles through a whole fight (only a stand and a sprint); the face locks against the sword.

## 2026-10-06 · The model viewer

- **Asked:** "I wish there was some kinda model viewer where I could play around and view models from all angles."
- **Built (`js/viewer.js`):** title → Model viewer (08), pause → Model viewer (solo; the fight waits and comes back as it was), and `#viewer` in the address. The real hero where they stand, posed by the game's own code: a turnaround pose (straight, arms down, the weapon away), idle, walk, run, sprint, rush (on the spot, the stride the game's; the figure told its speed, `Player.drift`, so the hair and cloth stream as in play), a standing jump; 1×, ½×, ¼× or held (the cloth and hair slow with the body). The camera: drag round, scroll or pinch in, right-drag or two fingers up and down, double-click to start over, seven views, a turntable, five framings (the whole, head, chest, hips, feet), always framed in the space the controls leave. Backdrops: the night; a grey sheet with a long lens (14°) and lines a head apart with the count ("8.0 heads tall ... the head 22.1 cm"); the silhouette. A picture from the device beside or over the model, see-through, never uploaded. The current hero's body options (Try options' rows) in the bar. Keys: Esc, Space (hold), T, V, 1-7, the arrows, + and −. Not in co-op.
- **Hooks:** game.js (the frame, the weapon hidden after the hero's render, the head lines after the draw), hud.js (no HUD), dress.js (`ent.drift` into the body's speed), menu.js (the buttons, `#viewer`).
- **Checked:** 53 checks pass (`viewer` new: from a paused fight, every pose as the other hero, the three backdrops, closed: the same hero where they stood, paused, the world drawn); `dev/scenarios/viewer.js` from the title; the page at 1280x720 and 852x393 (dev/shots/viewer_page.png, viewer_phone.png).
- **Not checked:** by hand with a mouse and a finger (the local server can't start in ~/Documents; the live site next); a real iPhone; both heroes side by side (not built: one at a time, V switches).

## 2026-10-06 · Clyde's jaw and neck toned down, his ears and ridge settled; Vee's feet: an inside-out foot and a smaller heel

- **Asked:** "the jawline on Clyde still looks a bit too extreme"; "his neck and shoulders are bit too extreme. But Iam happy with his hair and the rest of him. Ears on, ridge on"; "some part of them is a flat line, and is also highlighted which is why from the sides it looks like she's walking with flat feet"; "Her heel is also a little too fat". (FEEDBACK FB-219 to FB-226.)
- **Found:** Clyde's neck was 16 cm wide where his 12 cm jaw met it (the head on a cone) and 15 cm deep. Vee's lit line was a bug: both heroes' right feet were wound inside out (`sockFootGeometry` flipped the winding for the right foot though its rows aren't mirrored), so from the side you saw through the near wall to the inside of the sole, which faces up and caught the suit's wide rim.
- **Built:** the ears and the ridge built in (Try options' two Clyde rows gone); his jaw's angle narrower and rounder, the chin a little less forward; his neck 14 × 13.5 cm, the trapezius at ~26° (was 33°) leaving it lower; one winding for both feet; Vee's own foot (`VEE_SOCK`): the heel 2.4 cm past the Achilles (was 3.6) and narrower, the inner arch 1.6 cm, the outer edge lifted.
- **Tools:** `dev/scenarios/onion.js`: a hero's silhouette before and after an edit as one picture (red taken away, blue added), five sides, `--arg part=head|upper|full|feet`. Check `feetOut`.
- **References:** the user's AI sheets saved to dev/refs/alienx/ai-* (RESEARCH: useful where they agree, the blueprint's numbers invented).
- **Checked:** 52 checks pass (feetOut new: each foot 99-100% of its normals out); the onion sheets for Clyde's head and shoulders and Vee's feet; both heroes' feet from six sides (dev/shots/feet_vee.png, feet_clyde.png).
- **Not checked:** in the user's hands. Found and left alone: the feet never tip (a yaw only, dress.js 'boot'), so they stay level through a stride.

## 2026-10-06 · Clyde: a narrower frame, a man's jaw, and from the sides (stage 3 of the side-view pass)

- **Asked:** "Clyde also looks incredible from the front, his chest/frame feels a little too wide ... Needs hefty reviewing from his sides"; the chin line "highlights how humanly incorrect his chin is".
- **Built:** his suit body's frame 5% narrower (the shoulder joints, the chest's rows above the waist, the yoke to the neck); his face below the cheekbones a man's (wide to the jaw's angle under the ear, the underside rising to it, a square chin rounding into it, the lower face shorter: long 0.2 → 0.1); from the sides: the sock foot (12% bigger than hers) for the reference's wedge, the thighs ~1.43 the calf's depth (were 1.18), the ankles a man's (2.8 cm).
- **Queued:** his animations, redone for this body ("they don't suit his body at all"), once the bodies are settled.
- **Checked:** 51 checks pass; six sides, the head from five, the feet from six (dev/shots/clyde_allround.png, clyde_head.png, feet_clyde.png).
- **Not checked:** in the user's hands; whether the narrower frame keeps what they called "INCREDIBLE".

## 2026-10-06 · Vee from every side: feet in a sock, a jaw, deeper thighs, three hairstyles (stage 2 of the side-view pass)

- **Asked:** "only tried to optimise her feet matching the refrence from one perspective ... little paper boats for feet ... human shaped sleek fleet without toes"; "her chin is all sinked into her throat"; "Her thighs are also very thin, her thigh to calves ratio don't match at all, from the side"; "Vee's hair also aren't great"; "All the issues are from every angle except the front".
- **Built:** `sockFootGeometry`: a human foot in a sock, rows from the heel to the toe (the heel behind the ankle, the instep high at the ankle's front and falling in one curve, the inner arch raised, the ball the widest, the toe box rounding toward the big toe), mirrored left and right. Her face below the cheekbones from squareJaw's rows (`VEE_FACE`: a small chin forward, the jaw's underside rising ~4.5 cm toward the ear) and her neck's front sloping, tucked under the jaw, forward at the base. The thighs deeper in front and behind, the calves leaner (mid-thigh 17.5 cm deep, ~1.45 the calf). Hair: a strand system (`VEE_HAIR`: ropes anchored on her head, each a tube with its own width, taper and flatness; `hairCollide` keeps them off her head, neck, shoulders and back); three styles in Try options → Vee → Hair: long and loose (the default, nine strands), a fuller ponytail (four strands), a braid.
- **Tools:** `feet-close.js` (the feet from six sides and as a side silhouette), `upper-body.js --arg head=1` (round the face's own direction), `hair-styles.js`, `hero-close.js` (the whole figure, six sides).
- **Checked:** 51 checks pass; each change from the front, both sides, behind and running (dev/shots/vee_allround.png).
- **Not checked:** in the user's hands; the hair against her arms and the sword (it collides with the body only).

## 2026-10-06 · The blur removed; Clyde's hair F, flowing; Vee flat-footed (stage 1 of the side-view pass)

- **Asked:** "Whatever that blur implementation is, it's terrible remove it, also Vee has two swords it feels?"; "Her feet flat look better"; of Clyde's hair F: "it looks great from the side too, a bit more physics I think, like if his hair could be just a bit more flowy, the points"; "Chin line looks great best". (The whole message: FEEDBACK FB-208 to FB-218.)
- **Built:** the object and body motion blur removed (fx.js `MotionBlur`, its two settings, its check; GDD 16.2). Vee carries one katana: the "two swords" was most likely the blur's ghost blade. Clyde's hair is F (the cuts B-E, their cap and the Try row removed); its points ride their own looser spring (lagging 1.8x, ±10 cm) with a flutter that grows with speed, each strand out of phase (`fw`, `ph` in clumpHair). The heels removed (the option, the foot, the rig's lift). The chin line lit by default. Check `veeHeels` became `veeLegs`.
- **Checked:** 51 checks pass; Clyde's hair at a stand, a run, a sprint, a stop and a turn (dev/scenarios/hair-motion.js).
- **Not checked:** the hair's flow in the user's hands.

## 2026-10-06 · The translucent blocks when the camera moved (the body blur)

- **Asked:** "What's that weird translucent, white block I keep seeing on both characters everytime I move the camera even the slightest bit...? It's really annoying."
- **Found (dev/scenarios/blur-orbit.js):** the body blur (Settings: "Character and blade blur", on) judged motion relative to the camera, so a hero standing still while the camera orbited at a mouse's pace counted as moving: up to 10 translucent, rim-lit copies of each limb stacked on the spot (50 for Vee, 49 for Clyde in a frame). Its cylinders were still the old clothes' (Vee's shin 24 cm across), so on the slim suits they stood off the body as blocks. Every review sheet turns the blur off, which is why no render showed it.
- **Fixed:** a part is blurred only if it moved in the world too (5 cm a frame; 6 for a blade); in the suits the blur and the afterimages take the suit's girths. Check `blurOrbit`: orbiting draws 0 copies, a double jump's somersault still draws 76 (Vee) and 73 (Clyde).
- **Checked:** 52 checks pass; the orbit, an attack, a somersault, both heroes. **Not checked:** in the user's hands.

## 2026-10-06 · The suits by default; Try options cut down to the bodies; Clyde's body approved

- **Asked:** "I tested Clyde's body in game, and it looks INCREDIBLE compared to everything so far, try options are confusing as hell I have no idea what am turning off or on, and I can't test a thing about Vee's body because all her clothes are still on"; and "forget every existing feature or choice, we have a sharp goal right now, which is to get the bodies right".
- **Why it confused:** eleven lettered rows that depended on each other (the heels did nothing without the suit, the skin row nothing out of it, Clyde's "body A" silently became his suit body) and the suits off by default, so the body to judge was two switches deep.
- **Built:** both heroes in their suits by default, on the one skin (cleaner, and cheaper: 0.09 ms a frame against 0.2-0.32 for the tubes), Vee on her heels and longer legs; the page shows only Vee (feet, legs) and Clyde (hair, ears, chin), in words, the chosen one lit, a line on what it looks like; the old outfits, the skin method, Clyde's old bodies and the two combat options hidden at their defaults (`hide`, `def` in variant.js); the picks saved before reset once (`REV`); the HUD's TRYING line in words; a darker backdrop (the dojo fought the words on the phone). Clyde's suit body approved (BOARD §5).
- **Checked:** 51 checks pass (the options check reads each row's default); the page at 1280x900 and on the phone (852x393, `dev/scenarios/try-page.js`); both heroes boot suited (the model sheet with no arguments).
- **Not checked:** in the user's browser (their saved picks reset on first load); co-op with one machine updated and the other not.

## 2026-10-06 · Vee measured against her reference and reshaped; heels and longer legs as options; Clyde's hair F

- **Asked:** "For Clyde I love his C silhouette the most because of those hair strands sticking out but overall A is his best hair. Vee's figure is starting to come together but still looks no where near as sleek as the original design reference" (with 14 references, 9 new: dev/refs/alienx, gitignored).
- **Found (measured off image 20 by eye on a grid; RESEARCH "The heroes from Alien X"):** her head is not small (13.5% of her height, ours 12%); our hips were a box from 50% to 58% of her height and a quarter too wide with the waist; her long legs are her pointed feet (12.5% of her height below the ankle, ours 5%) and a shorter torso, not longer thighs or shins.
- **Built:** Vee's suit: her own outline from the crotch to the chest (one arc from the hips into a 10% waist), thighs no wider than the hip line tapering to a 4.3 cm knee and a 2.2 cm ankle, a thinner neck, a longer oval head to a pointed chin. Try options → "Vee's feet" B: heels (she stands 9.5 cm up on a thin heel, the instep falling to a pointed toe; `b.heel` in rig.js lifts the ankles and the hips together, so every pose is the same pose); "Vee's body" B: the shins 5 cm longer, the thighs 2, the torso 2 cm shorter. Clyde's hair F: A as it is with C's strands flicking out behind.
- **Tools:** `ref-grid.js` (a reference under a measuring grid), `body-match.js` `--arg spec=` (widths read by eye stand in for a trace) and `--arg pose=out`, `compose.js` (cells from several runs side by side), `--arg v=option:pick` on the sheets. Check `veeHeels`.
- **Checked:** 51 checks pass; the overlay (crotch 49.5% → 54-55% with both options, the reference's 56; hips and waist on its outline); Vee lit from 8 sides, running, sprinting, jumping, striking, sliding on the heels; before/after sheet (dev/shots/vee_compare.png).
- **Not checked:** in the user's hands; the clip lint and the approved moves on the long legs (same poses, longer legs: crouches read shallower); the heel's spike reads as a post from the side; her outfit A on the long legs.

## 2026-10-06 · Clyde's head as options (hair, ears, chin); Vee's shoulders and neck (focused, single-agent)

- **Asked:** "Yeah no genuinely fuck that hair, we desperately need something else"; "We can skip the ears if it helps"; "What if we give the chin some kind outline?"; "start with Vee too"; "lets do focused runs from now on instead of multi agents, that way I can also keep an active eye". Feet: "let me test them and the rest of the model in gameplay quickly" (left alone).
- **Found:** every haircut sat on a round ball over a head 7% narrower and 5% taller, so the cap stood proud at the sides and ended in a visor's edge across the forehead: the "helmet". Vee's suit had the same; her shoulders were a flat shelf at full width (the pads) and her neck short.
- **Built (pause → Try options):** "Clyde's hair" A as now / B close crop / C swept points / D topknot / E shaved, the new cuts fitted to the skull itself (`skullAt`) with the hairline feathered; "Clyde's ears" A / B none; "Clyde's chin" A none / B a razor-thin line of the suits' white along the jaw (`jawLine`: where the head turns from facing out to facing down) / C a dark ridge only the rim finds. Vee's suit: the hair fitted to her skull, the shoulders sloped from the joints into a neck 2 cm longer and a little slimmer, the arm caps rounded under the slope (the one skin only: on the tubes they notch), her tube collar removed.
- **Tools:** `dev/scenarios/head-options.js` (Clyde's cuts side by side, close and at play distance), `dev/scenarios/upper-body.js` (a hero's head, neck and shoulders from five sides, lit and silhouette).
- **Checked:** 50 checks pass; the head sheets for every cut and chin; Vee before/after (dev/shots/vee_upper_before|after.png); the tubes build after her changes.
- **Not checked:** in motion or in play; the lit chin line under the parry's lights-out (it's a plain white line: the suit's lights, step 2, will take it over); Vee's legs and feet; body-match can't measure her (the reference's hair cloak and inner lines break the trace).

## 2026-10-06 · The overnight body pass: one skin for the suits, Clyde three rounds toward Alien X (behind options)

- **Asked:** "itterating endlessly until you can recreate that alien X look one for one ... it's the body shape and design"; "I want the agent to have free hand, and do as perfect of a job as possible". In the morning: "Looking great, great progress, the. face and feet shape need some work".
- **Built (a workflow: an engineer, a critic, a sculptor and three judges a round; the full log is docs/changelog/body-pass-2026-10-06.md):** a continuous skin for the suits (Try options → "The suits' skin", B; the tubes stay A, the default, until the user picks), its critic's three blockers fixed, and its audit as a check (`suitSkin`); Clyde's suit body over three rounds: score 3.31 → 2.23 → 2.30 → 2.24 (body-match, hair hidden), judges 6/6/6 then 7/6/7 (round 3's judges didn't run: the app session ended mid-run); a plate chest, the throat set back under the chin, open long-fingered hands, the glutes and thigh tops, the trapezius flow. Tools: body-match measures to the skull; model-sheet `--arg skin=A|B`; scenarios for the skin's cost, poses, folds and motion.
- **Checked:** 50 checks pass; outfit A and Vee hash-identical (the log); tubes vs skin on the model sheet (nearly identical standing).
- **Not checked:** Vee's rounds (not reached), the hair options and the distilled recipe (not reached); the skin in the user's hands.

## 2026-10-06 · The rulebook: the user's second brain, not an executor; multi-agent when they want it

- **Asked:** "I need you to do better, when I say something, don't just go with it, challenge me ... I want you to be my second brain"; then "Iam not pleased with how many times I have to specify that my messages aren't orders ... you used to be so critical and had such creative ideas"; then "Yes please feel free to rewrite the rule book etc, Iam tired of repeating myself".
- **Changed:** AGENTS.md §2 rewritten: a message is a thought to examine unless it plainly says build; cross-examine before building (what worries you, what they haven't considered, the better version, a recommendation); bring your own ideas; the opposite failure (pestering) named so small fixes still just get done. §1 and §4's first steps say challenge first; rule 13 lifted (multi-agent workflows when the user wants them; agents never commit, push or branch). CLAUDE.md's first line and the session digest's first line say it too. BOARD's REJECTED "Multi-agent workflows" row removed; QUESTIONS 143 answered; a lesson in docs/guide/lessons.md; working.md's step 1.
- **Checked:** AGENTS.md 14.9 KB (limit 16), CLAUDE.md 0.6 KB; the digest prints the new first line; no live references to the old rule 13 (history only).
- **Not checked:** the full check (a workflow's work in progress on the bodies is in the tree; this commit is docs and the digest only).

## 2026-10-06 · The bodies after the Alien X references

- **Asked:** "Vee's thighs are a bit much, and Clyde just looks like a robot... I found some incredible refrences for both of them" (Alien X and a female Celestialsapien, Ben 10: Alien Force; RESEARCH "The heroes from Alien X").
- **Built:** matte suits (the gloss made the mannequin); the references' rim: wide and hard on the lit side, thinning to points on the far side (per-material `uBandLo/uBandHi/uBandSide` in the shadow shader, the suits only; the rest of the cast unchanged); Clyde on a body of his own for the suit (`CLYDE_BODIES.S`: chest and lats over a narrow waist, a longer neck, long arms, a smaller head drawn to a chin); Vee's thighs back to her own girth, the ankles tapering harder; the torso's top rebuilt from the shoulder joints (full width across the collarbones, the trapezius up to the neck).
- **Found:** the "shoulder pads" were the arms' tops hanging beside a torso narrower than the joints: found by hiding the arms, then the torso (`model-sheet.js --arg hide=arms|torso`). Two earlier guesses were wrong.
- **Checked:** the model sheets at each step; 49 checks pass.
- **Not checked:** in motion; the rim in the game's own light (the sheet's card is grey); the neck still steps in a little at the trapezius.

## 2026-10-06 · The heroes' new design, step 1: the suited bodies (behind an option)

- **Asked:** "I don't like any of Clyde's designs ... he needs to look like how he's presented in the story, same for Vee"; then, over several rounds (I pitched four directions from the canon, the user picked (a), then asked to be challenged: "don't just go with it, challenge me"), the agreed design (GDD 16.1): full black latex bodysuits, light only in the suits (a lumbar core, razor-thin streaks, two whites), full-black clothes over them (her trousers, ponytail and a thin neck ribbon; his baggy trousers wrapped high, his wrapped hands).
- **Built:** Try options → "Vee's outfit" / "Clyde's outfit" (A the 10-04 outfit, B the suit, in progress), rebuilt live. `makeSuit` (dress.js): each limb's girth from an anatomy profile (the deltoid, biceps in front and triceps behind, the forearm's swell; the glute, quads, knee, calf behind) in the hero's own girths, her thighs fuller; the suit's own torso (shoulders sloping into the arms, hips that take the thighs in, via `torsoRows`); a latex gloss; gloved hands, the suit up the neck, sleek feet with a lifted heel; her high ponytail. Clyde on the athletic body (C) unless another is picked. The old B-D kits (straps, plates) dropped before shipping: in the dark look they'd read as bumps.
- **Checked:** the model sheet, four views, at each fix (the gloss read as chrome at 1.7; the thigh tops poked out of the hips; square shoulders; flat feet); 49 checks pass.
- **Not checked:** in motion (his clips on body C); Clyde's shoulder line still sits high in front (it's the torso's top; left for the user's eye).

## 2026-10-05 · Every branch brought into main; no branches from now on

- **Asked:** "Clyde's hair in current preview is nothing like what I worked on in the othermacbook, pause!"; "grab other branches in the meanwhile, figure out what's going on, where are we deviating and let's bring all work together. For future, this is the exact reason I hate branching, document it somewhere, NO BRANCHING! If something is experiemntal, feature flag it." The other MacBook: "nothing in work tree, just the branches that need resolution".
- **Found:** two branches "saved before a machine reset" on 2026-10-04 22:06 and never merged: `heroes-models-pass` (the models pass: Clyde's hair slicked back as clumps, the head as a skull, ears, the clothes reworked and slimmer, Vee's scarf gone and her blade glowing with the streak, the gun's rung kept across stations, a harsh review scenario, the 10-04 feedback) and `codex/pose-polish` (Codex's refined crouches and landings and charge sparks at the sword hand, on by default). The two `claude/*` branches were already in main.
- **Built:** `heroes-models-pass` merged (conflicts resolved toward its work; Clyde's body options re-based on its clothes; the co-op protocol to 13, both sides had taken 12; its feedback renumbered FB-174 to 182, main had reused 098-104). `codex/pose-polish` ported by hand onto today's main (74 commits behind) behind Settings → Poses, **off by default** (the landings were approved since); `poseArt` guarded for the offline tools. AGENTS rule 15: no branches; experiments behind a flag.
- **Checked:** Clyde's lineup with the merged hair and clothes; `posePolish` (off by default; off is exactly the approved landing; on changes it); the pose tools; 49 checks pass.
- **Not checked:** the merged models pass in motion beyond the checks; the pose polish by eye.

## 2026-10-05 · Clyde's body: four to pick from

- **Asked:** "lets start with Clyde ... hair's good (ish? it's the least uggly part), he doesn't look great... at all... faar too muscular torso? Bizzarely small and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design."
- **Found:** a 52 cm chest on shoulders 0.79 m wide, a 0.6 m torso (Vee 0.5), ~8.6 heads tall with a jaw barely drawn in; his sleeves and joggers sized in absolute numbers for that frame, so any slimmer body still wore the bulk.
- **Built:** "Clyde's body" in Try options (A as he was, B lean, C athletic, D sturdy; `CLYDE_BODIES`, `applyClydeBody`, dress.js), switched live (the figure rebuilt, yours and your partner's copy of him); `jawShape` takes a `long` (the lower face drawn down); the sleeves, forearms, jogger legs and pockets scale with the body. `dev/scenarios/clyde-bodies.js`: the four in one picture with Vee for scale, heights and shoulder widths.
- **Checked:** the lineup (A 0.79 m shoulders, 8.6 heads; B 0.59, 6.9; C 0.66, 6.8; D 0.61, 6.6); live switching without errors; 48 checks pass.
- **Not checked:** in motion (his clips on the new lengths), the face (no face in the shadow look: only the head's shape), co-op where the two of you pick differently (each sees their own pick).

## 2026-10-05 · The strain held like the dive, a body per move; a perk per streak tier; a hit ends the streak

- **Asked:** "make it more deeper and diverse, you know the kinda sound we have for diving down? ... as full as that"; "Sprint charge should sound different than jump charge"; "be creative man, add more shit, that the player might enjoy and wanna hound after"; "streaks ending is the whole point"; then "they kinda start abruptly and don't feel like they belong, maybe some particle effects from the body itself".
- **Built:** `Sound.strainHold` (a held bed per move, built like the dive's drone, from two levels under the ceiling out of silence, swelling over half a second) and `Sound.strain` per move (a random pick from its own set, eased in over three levels); `strainFX` on the body (the jump in flame, the sprint arcing blue with steam, the wheel's white streaks, the wave's dust and embers; Settings → Strain effects). Seven streak perks and Beyond (GDD 6.1), the HUD showing what you have and what's next on a dark plate; a hit ends the streak (the HALO forgives one), never the Weight; the "A hit and your streak" option removed. Sounds for Static, Void and Halo.
- **Checked:** the beds rendered over a 4 s charge beside the dive's drone (dive -15 → -8.6 dB; the strain -20 → -10.7, the sprint brightest ~190-280 Hz, the jump ~100, the wave ~80); `weightRules` adds the perks (a parry mends 2 at tier 1, charges ×1.25, a halo keeps the streak once then the next hit ends it, Static arcs); the streak HUD on desktop and at 852×393; strain effects on vs off at tier 10; 48 checks pass.
- **Not checked:** heard; the sprint, wheel and wave effects in a frame; Fleet's second air dash and Void's stagger in play.

## 2026-10-05 · Counters cost their price; the streak rewards you; the body strains past the old ceilings

- **Asked:** "more bassy, hefty gnarly sounds, like the body struggling to keep up"; "counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries"; "Streaks should have bonuses, for example more weight per parry, increased damage". And: "it's MAD fun ... loving the limitless charging".
- **Built:** a Counter takes its price (6/12/16/22), not all your Weight (Vee's four and Clyde's), and a broken charge loses the price; the Thunderclap's extra bolts come from the charge's level. The streak: +10% Weight a parry and +5% damage a tier, no ceiling, on the HUD under the streak (in co-op a guest's bonus travels with the hit). An option, "A hit and your streak" (A carries on, B ends it). `Sound.strain`: past the old ceilings the jump, sprint, wheel and wave ticks and launches stop climbing in pitch and a driven growl, creaks, grit and rumble grow instead. `bus()` takes a `to`.
- **Checked:** `weightRules` adds: a Star on 70 leaves 48; a broken charge leaves 48; a 60 streak is tier 6, Weight ×1.6, damage ×1.30. Sounds: a tier-30 tick -19 LUFS and dark (~150 Hz) vs -32.5 at 5; a tier-60 launch -8.0 vs -8.7 at 5, darker. Clyde's checks updated; 48 pass. (A comment swallowed Clyde's `P.state = 'free'` mid-pass: the checks caught it.)
- **Not checked:** played; the strain by ear; Counter damage now follows its price (a 70-Weight Star hit harder before, when it took all 70).

## 2026-10-05 · Weight kept until spent; no ceilings on charges

- **Asked:** "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and jump ... On hit you take damage, that's it"; "let's let the user charge it further using parries" (the spray); "fine if the audio genuinely starts falling apart at ridiclous charge levels"; "you loose 50 parries, not 70 ... interrupted before launch, all 500 gone".
- **Built:** a hit (and a fall off the city) costs health only: no Weight, no streak. No ceilings: the jump's tiers, the sprint's burns, the wheel's levels, the dive wave's. The wheel and the wave now pay per level as they charge (were: at release), so an interruption costs what was put in; the jump and sprint already did. The spray: 4 marks free, 2 Weight each past that (gold diamonds). `softLv` (util.js) keeps reach, camera and particle counts growing ever slower past the old caps; the sounds get the real level, guarded only against negative or runaway frequencies and minutes-long tails. The movement substeps go to 32 a frame (uncapped sprints pass 180 m/s). Clyde's ladder check updated (a hit no longer drops his rungs).
- **Checked:** `weightRules` (a hit keeps 12 Weight and the streak; a jump on 60 Weight reaches tier 8; a wheel hit at level 3 loses its 10, keeps 10; six in the fan on 10 Weight: 6 marked, 6 left); a 300-Weight jump (tier 97, 1.2 km, 303 m/s, landed, no errors); a sprint burning 16 (was 5 max); extreme sounds render (level-60 jump -7.2 LUFS vs -9.4 at 3); 48 checks pass.
- **Not checked:** played; the dive wave's per-level payment by script; the Counter (unchanged, QUESTIONS 148); the streak now never breaks except on death or a new run, so the tier climbs for the whole run (the music pulse, the sky's heat and the Counter bonus follow it).

## 2026-10-05 · Level 2's marks capped at four

- **Asked:** "That works phenomenal, a bit broken, there should be a limit on how many people can be tagged... It works SO well".
- **Built:** the spray marks at most 4 (the nearest first); a new spray replaces your old marks; the Playground's tuning panel has "Marks per spray" (1-8). The chain can now run up to 8 legs, so the cap is the only limit.
- **Checked:** `lightChain` now also sprays six ahead: four marked; 47 checks pass.
- **Not checked:** whether 4 feels right in play.

## 2026-10-05 · Levels 1 and 2 as a pair: a spray of light that marks, a chain through the marked

- **Asked:** "Lvl 2, needs to be utility, 3 is plenty cool, one is a joke ish ... maybe someway 2 compliments 1?"; then "B sounds good, on charge let go at lvl 2 basic attack, she does a quick spray of light or something? Whoever gets hit gets tagged, then if you lvl 1 basic she chains across them at lightning fast speed. Otherwise lvl 1 basic remains the simple dash attack". Also "Lvl 3 is perfect ... Let's call that closed"; "The wheel is also AWESOME!".
- **Built:** level 2 is the spray (`startSpray`: a fan of light needles, 14 m, ±65° and anyone within 3 m in front; 4 damage, a mark for 8 s, a pale diamond on the HUD); level 1 with marks out is the chain (`startChain`: nearest next, 0.05 s a leg, up to 6 within 30 m, untouchable, all cuts land together at the end, 39 each); plain level 1 unchanged; the launcher left the charge (still on hold mid-string). Sounds: `lightSpray` (-23.4 LUFS), `lightTag` (-28.5, later the farther, higher for each), `chainLeg` (-25.9, climbing with each leg); level 1's release is -21.8.
- **Checked:** `lightChain` (3 of 3 ahead tagged, none behind; the chain cuts all three, 39 each; tags spent; ends free; level 1 with no tags is the plain dash); a contact sheet from the play camera (`dev/scenarios/light-chain.js`); 47 checks pass. The fan was ±40° first: she lunges ~4 m in on the first cut, so it missed the flanks; widened.
- **Not checked:** played by a person; in co-op (marks are each player's own); against flyers and on uneven roofs (the chain goes straight through, ignoring walls).

## 2026-10-05 · Level 3's prompt, subtle; the wheel cuts while it winds; level 2 pitched

- **Asked:** "It's perfect, no notes"; the cues "should be stronger, could be a subtle UI thing, and also one to let them know that they could have charged the final hit"; then "the ring is ugly and waay too big, subtle, small, missable!"; "something half decent for lvl 2"; "when charging the wheel ... they dont take any damage from me".
- **Built:** the ring is thin and coin-sized (22 px closing to 6 px on a dot), a glint of sound as each window opens (`Sound.elimCue`, -27.6 LUFS, under the blink's -23.6), HOLD under the last ring, a thin charge arc over her in the hang (gold past the charged mark) or a fading HOLD if you didn't hold; the charge now starts only if attack is still held 80 ms into the hang (a tap was counted as a charge before). A bigger glowing version and an edge-glow option were built and removed the same pass. The wheel's wind-up cuts anyone within ~1.3-1.75 m every 0.07-0.12 s (4-6 damage). Level 2: four ideas in QUESTIONS 147 (CS-218).
- **Checked:** `wheelChargeCuts` (23 damage in 0.35 s to one in reach, none to one 6 m off); screenshots of each prompt moment (`dev/scenarios/elim-cue.js`); 46 checks pass.
- **Not checked:** the prompt on a phone; whether the wind-up's cuts make the wheel too strong.

## 2026-10-05 · Level 3 is the chase: timed presses, an optional charge, its own sounds

- **Asked:** "Pretty much perfect ... a bit too quite between hit 2 and 3 ... build up sound ... a movement sound"; the build-up "too intense"; "she drops the sword before the charge is complete"; "the red rounded streak"; "make the player work for it with just timed input ... like Tifa's Trinity strike"; "the last one's charge is also player optional"; "let it drop".
- **Built:** the chase is level 3 (the in-place route, its two options and the "press each" setting removed); a 0.5 s ring prompt before each continuation (press inside it; early presses don't count; miss and it ends); hold attack at the third beat to charge (up to 0.95 s, blade held up, light gathering, its own build-up; charged: 1.6× damage, 7.5 m reach, 150 ms freeze, a shaft of light); uncharged: the white steel afterimage; no red crescent; enemies drop during the hang; the target driven into the roof 1.5 m out. Sounds: `elimBuild` (-18 LUFS, from the rising cut), `elimRush` (blinks -25, the plunge -20). Two restart leaks fixed (a queued combo press). Jumping and landing and the chase approved (BOARD DONE).
- **Checked:** `chase` (carried 8.5 m, no damage; held: hangs 0.95 s, charged, blade up), `charge3` (pressed: 136 dmg; no press: stops after the first cut), `elimFree`, `elimLast` (1.5 m out, on the roof); a play-camera sheet; sounds measured; 44 checks pass. A test-order leak recorded as CS-217 (the landing and options checks run after determinism).
- **Not checked:** the prompt's timing feel by a person; on a phone (touch: tap inside the ring).

## 2026-10-05 · The chase, heavier and together; landings that stumble instead of hurting

- **Asked:** "considering how strong the hits are, the hit stop would be better and also the sound cuts out a little just before the last hit"; "a bit more particles/fx"; "I'd expect that the'd get draggedd along too"; "fall damage is bad ... falls and stumbles ... if they slide then they retain momentum otherwise hardstop and half second-second long recovery".
- **The chase:** hit-stops 75 ms (wide cut), 65 ms (rise), 110 ms (slam), were 30-55 (taken as rule 2's cap being for parries, QUESTIONS 139); no hush before the slam; a trail on whoever flies and a skid on the roof, a pillar of light on the rise, a ring at the hover; everyone within ~3 m of the target is struck too and goes along: flies, rises, hangs, and comes down with them (three enemies: 5.8, 11 and 8.1 m).
- **Landings** (GDD 1.6): 5.5-26 m: no damage, a hard stop and a stumble (0.5-1 s; `A.stumbleLand`, posed with the x-ray: the free hand on the roof, the blade back); a slide landing keeps the momentum; damage only past ~26 m (parryable); level 3 and the drag slam never hurt the knees.
- **Checked:** a `landing` check (3 m lands; 8 m 0.60 s, 20 m 0.90 s, no damage; 35 m −16; a slide landing slides, no damage); the ground parry check moved to 35 m; the chase with three enemies (no damage taken); 43 checks pass; new baseline (the stumble clip's planted arm is 7 cm short: intentional).
- **Not checked:** played by a person; how the stumble looks in the game's own light; the chase near roof edges.

## 2026-10-05 · The chase reads from the play camera; Codex out, Claude owns everything

- **Asked:** "I refreshed the page, tried it again with preset B, I must be blind, but the enemy still only goes up, never further"; "Codex is also officially no longer involved ... you are in charge of EVERYTHING!"
- **Why it looked that way:** the code worked (the harness measured 6.7 m, with the enemy's AI on too), but the wide cut sent them straight ahead, down the camera's line of sight: on screen, away reads as up and smaller. And there were two level 3 options with near-identical names.
- **Built:** the wide cut sends them across the screen (the blade's way, 85% sideways, 45% on: 8.4 m in the check); the camera pulls back to 8 m during the chase (distance only, never the yaw); the "rising cut's beat" option removed (the user couldn't tell A from B: level 3 stays as approved, the hidden lines deleted for good). AGENTS, BOARD and the working guide say Codex is out.
- **Checked:** the chase from the gameplay camera, with the enemy's AI on (a contact sheet: they fly off to the side, she hangs above them, the slam); 42 checks pass.
- **Not checked:** played by a person; near roof edges.

## 2026-10-05 · Level 3's chase (an option), the parry's darkness as a setting, the sound sleeps in the background

- **Asked:** level 3 is "very limited to the area it started in, my hope was a wide cut to launch the enemy off into distance, than tp behind them to launch them in the air, then tp infront above them ... and overhead slashing them back into the ground. Make it far more mobile, fast and cool"; "I like all the parry effects, why dont we give player the option to choose"; on the iPhone the sound "keeps playing after I exit the app".
- **Built:** Try options → "Level 3: the route" B, the chase (`elimChase`, `elimChaseFall` in vee.js): the wide cut pushes them at 24 m/s (~7 m before she catches them); a blink 1.5 m past them and the rising cut (up 15 m/s, ~3.7 m); a blink in front of them and above (~2 m over them), the overhead raised in the air for 0.26 s while they hang; then down with them at 36 m/s and the slam where they land. A unchanged. Settings → "The parry's darkness" (Swell / Steady / Tight) replaces the option. The audio context suspends when the page is hidden and resumes when it's back.
- **Checked:** the `variants` check plays the chase (the enemy carried > 4 m, she rises > 2 m, ends free on the ground: measured 6.7 m and 4.7 m); a wide contact sheet of the whole chase; 43 checks pass.
- **Not checked:** played by a person; near a roof's edge (an enemy sent 7 m may fall off); with guards and several enemies; the background sleep on a real iPhone.

## 2026-10-05 · Try options: switch, play, pick (CS-199 part 1, four of CS-198)

- **Asked:** "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what we already have".
- **Built:** `js/variant.js`: options registered in one place (A is always what was approved); pause → **Try options** switches them while playing, keeps a verdict per option (love / fine / no) and copies "MY PICKS" as one line for the chat; the HUD's corner says TRYING while one isn't A. Three options:
  - **Level 3: the rising cut's beat**: B runs the lines a comment had hidden since 10-01 (a 0.36 s beat, two 30 ms freezes, two camera kicks, the enemy driven into the roof). A is unchanged (QUESTIONS 142).
  - **The parry's darkness**: A as now (the glow swells in the blackout: 0.92), B no swell (0.70), C a tight glow everywhere (0.35, the closest to pitch black).
  - **Hits freeze on**: A holds the end of the cut (as now: the blade has already slowed), B the blade's fastest frame (`strikePeakT` in rig.js, sampled once per clip and body: slash1's first hit holds 0.124 s instead of 0.165 s).
  - **Overhead cuts' path**: B moves the blade along its cut's plane where the plane is steep and the chest turns less than ~30° (slash3's halfway sideways lean 1.00 → 0.00; the fall cut, the air split and level 3's overhead keep their plane; flat cuts and the twisting rising cut unchanged). `pose-read.mjs --arc`, `pose-sheet.mjs --arc` show it.
- **Checked:** a `variants` check (each option defaults to A and does what it says, with numbers; B's added freezes keep 55 ms); 43 checks pass; the page captured on desktop and at phone size; slash3's back view side by side (A swings out right, B over the top).
- **Not checked:** played by a person; how the options feel; co-op with different picks on the two machines (level 3's B changes the simulation: both should pick the same).

## 2026-10-05 · The sweep's first moves: an honest gate, the LLM's eyes, the docs diet, the bugs (CS-193 to CS-196, CS-170)

- **Asked:** "I love the breakthrough ideas ... every session you were complaining that you didn't understand what am saying or can't hear/see"; "Yes please go ahead, all forces ahead!"; "Yeah optimize the docs absolutely"; "I love the idea of options, the more the merrier"; "with silent mode on iPhone makes no sound".
- **The gate** (CS-193): `check.mjs` runs on the Mac again (the installed Chrome when Playwright's browser is missing) and includes both co-op scripts; comments that swallowed code fail; the clip lint warns only when worse; "baseline" fails when its checks didn't run. 42 checks, ~30 s.
- **Runs repeat exactly** (CS-170): the harness owns its clock; game logic has its own seeded random stream (`rand`), visuals and sound keep `Math.random` (`crand`). Three runs match from the first, breakables on.
- **The LLM's eyes** (CS-194): `pose-read.mjs` (a clip in words, frames and craft checks), `pose-sheet.mjs` (the x-ray), the clip lint on the real bodies and Clyde's clips, `model-sheet.js`, `fx-booth.js`, `cam-trace.js`, `frame-metrics.mjs`, loudness in LUFS and the 1 ms start in the sound report, `run.mjs --screenshot` (the phone's buttons). Table: AGENTS §5, docs/guide/testing.md.
- **The docs diet** (CS-195): AGENTS.md 40 → 12 KB (the detail in `docs/guide/`); the digest printed at session start (~2.5k tokens instead of reading the 110 KB board); BOARD.md 110 → 66 KB (no copied rules, generated code map, session log archived); path-scoped hints in `.claude/rules/`; `atlas.mjs` (where a name is defined), `doc.mjs` (one section of a big doc); the minimum-docs rule; a docs size check. TypeScript added as a dev dependency (the atlas's parser).
- **Bugs** (CS-196): sound on silent (setting to mute with the switch); the Thunder God lands; story mode's first room; enemy rim normals; a Surge carried into the next fight; phone station hints and Counter labels; dead code (the old snapFX, game.js waves).
- **Checked:** `node dev/check.mjs` 42 pass, 0 warnings; the Thunder God check fails on the old code and passes on the new; the phone captured at 852×393 with its buttons; the rim fix captured before/after (1,144 pixels, enemies only); fingerprint identical across runs.
- **Not checked:** nothing played or heard by a person; the silent-switch fix on a real iPhone; the hint files (`.claude/rules/`) and the session-start digest in a fresh session; Codex reading the new AGENTS.md.

## 2026-10-05 · The sweep: every layer, and what's been holding us back

- **Asked:** "Do a complete sweep of this app, analyse every single thing ... every single layer of this game", six questions (the best way, LLMs seeing posing, code/DX/docs efficiency, everything as code, breakthroughs, principles research, how to convey ideas) and "we are limited by something that neither of us have picked up on". Then: "the documentation ... its also getting enormous and a drag to keep up with".
- **Done:**
  - A multi-agent run (the user started it with the workflow skill; they're on 5x Max since today): 8 layer audits that each ran experiments, 4 research tracks, 3 independent diagnoses and a critic.
  - **docs/AUDIT_2026-10-05.md** holds the findings, the defects with file:line, a verdict per layer, the six answers, five breakthrough ideas, a 9-move plan and a briefing guide for the user.
  - RESEARCH "Principles, and how to measure them".
  - Prototypes kept in `dev/audit-2026-10-05/` (not wired in); figures in `docs/figures/audit-2026-10-05/`.
  - Cards CS-193 to CS-201; QUESTIONS 139-146; FEEDBACK FB-098 to FB-101.
  - **CHANGELOG split by month** (September to docs/changelog/2026-09.md; this file was 2.6 KB from the Read tool's limit).
  - BOARD's stale "STORY v4 is the current proposal" fixed.
- **The answer to the gut feeling:**
  - checks read what the code meant (`FX.lit`, a peak in dB), not what the screen and speaker did: the parry frame gets up to 78% brighter while its check says "lights down";
  - I judge poses and effects through the look chosen to hide flaws (a text readout answered ~10 of 10 pose questions, an x-ray sheet ~7.5, the game's look ~1.5, all self-scored);
  - approvals aren't stored where a machine can protect them, and runs don't repeat (2 of 5 drifted; a fixed clock start gave 6 of 6);
  - more asks than one person can judge: 112 unplayed TO_TEST items, 0 of 233 boxes ever ticked.
- **Found, not fixed** (cards CS-196, CS-198):
  - the Thunder God landing throws (counters.js:574);
  - story mode's first room throws (level.js:163);
  - level 3's comment-swallowed beats (vee.js:458, :464);
  - ink normals ~25° off on enemies (render.js:57, :59);
  - all 13 attacks freeze on a blade past its peak speed, and overhead cuts swing round the side;
  - no render interpolation (judder at 90/144 Hz);
  - the touch camera assist turns the camera by itself;
  - `check.mjs` can't boot on the Mac (Playwright's browser missing) and still prints "PASS baseline matches".
- **Checked:** the headline bugs by reading the code (counters.js `gy` out of scope; vee.js:458/464 code after `//`; harness.js:16; no `audioSession` anywhere; the film-grain slider at index.html:398; `~/Library/Caches/ms-playwright` absent). Looked at the beauty and x-ray sheets of slash1 side by side.
- **Not checked:** nothing played or heard; nothing on the iPhone (the 60 fps cap and the silent switch are from sources, QUESTIONS 141); the legibility scores aren't blind; blade speeds from Node (234 m/s) and the game (139 m/s) disagree; `node dev/check.mjs` not run (it can't boot here, and no game file changed). Destruction, the town, the story pipeline, enemy AI and netcode under latency weren't audited in depth.

## 2026-10-04 · Destruction that leaves a battlefield (CS-192; CS-181 first integration)

- **Asked:** "INCREDIBLE work on destruction!"; "need a bit more fx and sfx work to sell the destruction"; "playground like test options to try fights in these environments and bigger abilities"; "I can't seem to wall run across majority buildings and I keep clipping through"; "also upgrade and improve the existing destruction and impact(weapons impact left on the field etc) however well u can."
- **Built:** Explore Tombaugh's Tab menu now summons fights and hazards on surviving clear footing, grants Counter/ability Weight (50/250/1000), adds ten parries to the gun ladder, swaps heroes, restores health, offers practice invulnerability and rebuilds the area. Four fight presets: street, heavy demolition, swarm, duel. The on-screen Fights · powers · rebuild button exposes it on touch.
- **Physical buildings:** wall-running joins adjoining live facade panels into one usable face; tangent motion no longer smashes windows; contact tolerance prevents losing the wall at exact touch. Reachable outer towers now have real breakable walls and floors. Missing walls remain missing.
- **Impact:** distinct glass, metal, stone, collapse and pressure sounds; cached synthesized recipes with separate trims. Material-specific chips, dust and sparks have a bounded emission budget and a Destruction effects scale. Unsupported floors become parryable falling slabs, capable of smashing floors beneath them. Enemy brute impacts and the Lance affect architecture.
- **Scars:** pooled surface-facing bullet chips, blade cuts and hot scorch trails (240 marks, three instanced draws, cool after impact, expire after 15 minutes). They belong to the struck surface and vanish when it breaks. Marks on the world controls them; reset clears them.
- **Shaped damage:** `Destruct.damage({kind,from,to,radius,force,ground})` accepts point, line, sweep and cone; one host-owned query reaches campaign panels and props. The Star cuts a continuous trench, Thunderclap sweeps its path, and the dragon uses a point blast without reducing its reach. Old callers remain compatible. **CS-181 remains partial:** campaign holes still open to the -6 m service bed, not a graded terrain bowl; legacy geometry still uses the older block carving. Clyde integration is handed off in `docs/tasks/CS-192_CLYDE_DESTRUCTION_HANDOFF.md`, respecting the other session's ownership of clyde.js.
- **Co-op:** protocol 12; guest summons include height, clearing propagates, falling slab identity is mirrored, host damage and surface scars replicate. Destruction snapshots restore geometry after reconnect; cosmetic scars are not in reconnect snapshots.
- **Checked:** real facade wall-run 8.54 m and upper-window run 6.16 m; parallel glass survives; collapse produced 11 slabs and 15 secondary broken pieces. A 28 m trench sampled every 2 m had no floor gaps; surface scar normal, destroyed-owner cleanup and reset passed. Metal/M4 captures of the scar and trench reviewed. Desktop and 390×844 menu fit without horizontal overflow. Two local WebRTC clients matched guest-shaped damage, summons, clear and reconnect geometry, without runtime errors. Final offline peaks: glass −18.1, metal −13.6, stone −15.1, collapse −6.7, pressure −10.3 dBFS (old collapse −6.7).
- **Not checked:** physical iPhone frame rate, live audio heard by a person, long co-op play or every facade by hand. Release check: **34 passed, 3 warnings, 0 failed**. Existing clip/determinism warnings remain; Thunder damage measured 531 against baseline 266 (earlier runs of this pass measured 266), so the baseline was not overwritten. Two dev-check setup fixes: force sound scheduling while measuring a suspended browser audio context, and keep the head-turn target stationary instead of letting random AI strafing change its angle.

## 2026-10-04 · The heroes as shadows: their clothes as shapes, what tells them apart, how they carry themselves (CS-006, CS-189)

- **Asked:** after choosing shadow shapes, the user asked: "Are we giving them kinda clothing still? I was under the impression that clothes are nice, cheap and easy to pull off and it'll make our existing shadow shapes even more fluid", "Is shadowy really the best we can do? Will it work with the type of story we are trying to convey?", "What's best for our goals? Will flowy baggy help? not help?" (answered in chat: yes, it fits the story, which is told in gestures and light, and its horror is glowing eyes in a dark crowd; flowy helps, baggy everywhere hides the pose). Then: "Okay, make the best possible call you can on the clothes, I am on board with the shadowy figures, make them look as good as you can in that form and as expressive as possible with their movements, and distinctive atributes that are lore friendly and very obviously separate the two."
- **The shadow look** (`makeShadow`, the shared `SHADE`, dress.js): the ink figure's law (near-black, a crisp rim from the moon and the fires) on the dressed bodies, plus a faint edge on the moon's far side (0.3) so a shape always closes. Colour only in the light: the rim takes the colour of what it lands on (a dark cloth's edge lifted to show its hue); the dark keeps 2% of it (a cream shirt is about 13% warm grey, black trousers nothing); a flash lights its own side in their colours with a hard edge (a flat fill made grey mannequins).
- **Removed** (the losing looks, AGENTS §7): the night cel (the camera key, the coloured shadow), the ink outlines, the faces (`Face`, the expressions, Settings → Characters → Faces), Vee's locks at the ears (FB-088). Draw calls: Vee 67 → 38 meshes, Clyde 98 → 37.
- **The clothes: fitted at the frame, loose at the ends.** The shoulders, chest, waist and sword arm stay readable; what flows is at the ends. **Vee:** the trousers flare and trail more (flare 0.32, the hem swings up to 27 cm), the cuffs bell out and flutter, the shirt billows more; the ponytail to her waist (11 links) and fuller. **Clyde:** the henley oversized below the chest, the shirt-tail hem longer and swinging like a short coat; the hood bounces; baggier joggers; flat soft pockets (they read as boxes).
- **What tells them apart** (lore: "the hardware girl, a salvage cutter" and "the tech man ... salvaged kinetic-field rigs"): **Vee:** her white scarf back, her one bright thing that moves, gold with the Weight again (QUESTIONS 133); her cutter's goggles pushed up on her head (brass rims that catch tiny highlights; they never glow, LORE 26). **Clyde:** his teal wraps' ends brighter, resting behind his heels at a stand (they splayed on the floor like claws) and streaming on the move, gold with the Weight; his field rig on his left forearm, a gunmetal bracer with a small teal screen that fills gold with the Weight. Her bright lines ride high, his low, and his width and hood do the rest.
- **How they carry themselves** (`manner`, anims.js: a layer over every procedural pose, tuned by each hero's definition; the partner receives it in the pose): breath that follows effort (Vee 15 breaths a minute at rest, 31 after a sprint, 20 after 6 s; Clyde 12, 24, 16, and deeper), the chest swelling with it; the head on the nearest threat or the lock (Vee 57°, Clyde 31° to one at their side) and into a turn; the lean into a turn (Vee 8°, Clyde 5° on a run curving at 1.4 rad/s); the lean into a start; the chest carrying on past a hard stop (6.7° forward, then 2.4° back). **Clyde runs tall** (sprint lean 19° against Vee's 38°, head up): the hunch was the shared sprint pose plus his hood on his upper back (CS-189). **His own idle:** at rest with the pistol and nobody near, he brings his left forearm up and reads his rig.
- **Dev:** new `dev/scenarios/heroes-manner.js` (the numbers above, close-ups, each from the play camera), a `manner` check, the movement state reset on a restart; removed the scenarios of the losing looks (`heroes-light.js`, `heroes-tones.js`, `heroes-look.js`, `heroes-looks.js`).
- **Checked:** `node dev/check.mjs`: 34 passed (new: `manner`), the 2 known warnings (clips CS-154, determinism CS-170). Both heroes from every side in every kind of move (`heroes-review.js`), full-size frames (`heroes-hero.js`), the close-ups and measurements (`heroes-manner.js`). Cost on the Mac: about 0.27 ms a hero a frame (as before), about 9,000 triangles. **Not checked:** played by hand; phones; co-op on two machines (the partner wears the same figure; its breath runs on its own clock); the eye close-ups aren't built (CS-190, a mockup first).

## 2026-10-03 · The characters' approach, reconsidered (CS-006: research and a mockup)

- **Asked:** "Vee still looks half decent, save for her weird hair coming around her ears... but Clyde, especially his face and hair look god awful... I don't think expressions are working at all... we need something different, some stylized solution that makes them work... And both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc... forget how I told you to make them look, and how our current implementation works... cuz we need to do alot more characters... Do some reasearch, ask me questions... We need to figure out our approach first."
- **Research** (RESEARCH "Characters: how others make simple figures look alive", with sources): Superhot took its faces off because they "gave too much definition"; Playdead's figures are faceless and alive through animation; Journey's emotion is in the cloth; Ape Out's silhouette took "a lot of time and experimentation"; Hollow Knight's masks; Sable's lines; Ōkami's ink; Guilty Gear Xrd "competing with anime" with a dedicated team; Overgrowth's fluid motion from 13 keyframes; Rain World's paper dolls; McCloud's "amplification through simplification"; the uncanny valley of motion; VRoid and three-vrm.
- **The diagnosis** (CHARACTERS §0): the drawing outran the motion (procedural motion reads on an abstract figure and is judged as human on a human one); faces and hair need an artist or a tool; the poses were made for one body (Clyde's hunch); and whatever we pick has to make a new character cheap.
- **Four options** (CHARACTERS §0): shadow shapes (recommended), masks, anime models from a character creator (VRoid), brush ink; plus what applies to any of them (a posture per hero, CS-189).
- **A mockup, nothing in the game changed:** `dev/scenarios/heroes-looks.js` plays the same moments for both heroes in four looks (now; the old ink; the outfit shapes in shadow; the same with colour only in the edge light). Sheets: `dev/shots/looks_vee.png`, `looks_clyde.png`. The shadow shapes read better than both; the old look's real star was the white scarf; Clyde's hunch is in every look.
- **Checked:** the mockup runs without errors on the Mac (Metal). **Not checked:** masks, eye marks and anime models weren't mocked; nothing was played; phones not measured (nothing shipped).

## 2026-10-03 · The heroes, second pass: back in the dark, drawn, moving (CS-006)

- **Asked:** "I take back everything I said about their figures, please do whatever will look best, that looks horror. Skin tones are good, the clothes also translate very well, all be it the purpose of clothing is to make them look better, and now they look considerably worse... Clyde's hair just look like a bowl, his hood doesn't work, both of their proportions are off and the animation flaws are more obvious than every... Also a bug, Clyde's gun stopped upgrading it seems like... Vee's hair looks good, could be longer. Her pants could be flowy?? Shirt could pull a little at high speeds?" "you made the call yourself to make them fully dark to give the feeling of the animation being as pretty as it ended up being... Still do that, be creative, take my ideas, but be still smart enough to pull it off in the best way possible." Then: "Please review each model from every angle ... I don't care much for realism, but I do care for it looking stylish, fluid and animated".
- **Why the first pass failed:** fully lit, flat-coloured bodies show every lump, seam and pose flaw that the ink silhouette hid. So the dark comes back and the colour becomes something the light finds.
- **The night cel** (`SHADE`, dress.js; compared four settings from the play camera and the front, `dev/scenarios/heroes-light.js`): a coloured shadow (a quarter of the colour, tinted toward night blue, never near-black), a dim hard-edged key that rides with the camera (so a figure reads from any side), the moon catching the tops, and the rim, tinted by what it lands on. **Faces are lit evenly** (an anime face has no half in shadow: the first try put a dark "beard" under every jaw). **Ink outlines:** every part drawn again, its back faces pushed out a few millimetres in near-black, the drawn line round a cel figure.
- **Cloth that moves:** loose rings ride on springs (they lag, swing, and trail behind at speed): Vee's trouser legs (fitted at the hip, then flowing, flaring and rippling as she runs), her shirt (billows on the side away from her motion; the open front pulls back), Clyde's hem and hood (sway and bounce), a little in his jogger legs. Vee's ponytail is longer (to the middle of her back, 9 links) with a lock at each temple; all ropes start where they hang.
- **Shapes:** smaller heads with a jaw (Vee's narrowing to a point, Clyde's square), shorter necks, rounder torsos; Clyde's sleeves sized to his arms (they ballooned past his chest), heavier legs, his hair in swept-back spikes with a few over the forehead (it was a bowl), his hood a thick roll round the neck falling to a point between the shoulder blades (it was a lump); Vee's trousers wide but not a bell (her boots show), her camisole a little higher. The torso's spine follows the pelvis, not world up (it would have knotted in the wheel's flips). The afterimages and the body blur take each hero's dressed shape (they were the ink figure's thin capsules).
- **Clyde's gun "stopped upgrading":** it was climbing (checked with real parries), but a hit cost half your Weight in rungs, and a parry earns one rung but ~1.5 Weight, so one hit took more rungs than the parries had earned and the gun hardly left the pistol. **A hit now costs the same share of the ladder as of your Weight:** half (36 → 18), all of it through a charge.
- **Reviewed from every side** (`dev/scenarios/heroes-review.js`: each moment held and photographed round the hero): standing from eight sides; running, sprinting, the jump's peak, a dash, a slide, strikes (Vee's string, Clyde's gun-fu and a shot), a parry, a hit, a charge, the Spree's spin, from four.
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings (`clydeLadder` now expects the share rule). 0.25 ms a frame per hero on the M4; Vee 67 meshes and Clyde 98 with their outlines.
- **Not checked:** played by hand; the phone; co-op with two tabs; Vee's wheel in the review (the flyer wasn't caught: a scenario problem, not the model); the clips that clamp (the bust and the arms in the tightest stances).

## 2026-10-03 · The heroes dressed: skin, your outfits, faces (CS-006, first pass)

- **Asked:** "For starter they need to be skin colored, not pitch black. Secondly, me and my wife have selected clothing for both of them. So I want to perfect our character models with these cloth designs to the best possible extend you can pull it off." "can we do smiles? Can we do eyes? Like stickman eyes?" Vee's boots "like 2B's from Nier Automata, except not as long, so they terminate at her ankles"; Clyde's shoes as in the reference, "with long ribbons tailing behind them"; "Make vee quite busty, and exxagerated on the hips, and clyde extremely wide in frame, like David after Episode 6 in Cyberpunk edgerunners, big buff guy". (And earlier, FB-070, the soft body: "one full soft body with bones ... and then clothes on top".)
- **A new body** (`js/dress.js`, `HeroFigure`): each limb and the torso is one continuous surface lofted through the joints the rig already solves, every frame (rings along the chain with their own radius and shape; the elbows and knees rounded), so nothing seams at a joint and the rim runs in one line. The torso is a profile from the crotch to the neck (width, front and back depth, a bust and glutes as lobes), twisting from the pelvis to the chest. Clothes are the same kind of surface, shaped as the garment; only the skin that shows is skin. 0.17-0.22 ms a frame per hero on the M4, ~5,300 vertices, 33-36 meshes.
- **Shading:** a cel material: two tones from the moon (the shadow side a cool fraction of the lit colour), the fires' warm edge, the hero's rim on top, patent leather's one hard highlight; lights out, the ink frames and the parry's flash take it like every figure.
- **Vee:** busty, the hips exaggerated, a narrow waist. The cream cropped shirt: a spread collar, open down the front in a deep V to a fitted band with two snaps, the elbow sleeves gathered into wide turned-back cuffs, over a cream camisole with a sweetheart top. Black wide-leg trousers: a high waistband with three buttons, fitted at the hip, front pleats, widening to the floor, the hem hanging level and just off it. Glossy black heeled ankle boots (2B's, cut at the ankle). Long dark hair swept back into her ponytail.
- **Clyde:** a bigger build (shoulders 0.235 m from the neck against 0.18, taller, thicker arms, a cable forearm, a thick neck) with sloping traps and round deltoids. The navy linen hooded henley: the hood down on his back, a three-button placket with skin in its V, drawstrings, the sleeves rolled to the forearm, a curved shirt-tail hem. Black cargo joggers: baggy, flap pockets on the thighs, long ribbed cuffs. Teal cloth wound round his shins over grey slip-on shoes, the wrap's ends trailing behind (ropes: they lie on the ground standing and stream behind him running). A short crop.
- **Faces** (Settings → Characters → Faces): stickman eyes, brows and a mouth drawn on the head, changing with play: neutral, fierce in a fight (brows down, teeth set), a smirk just after a parry, happy on a deep streak, pain when hit, eyes shut charging a Counter, tired at low health, X X when down; a blink every few seconds (on the game's clock: never `Math.random`, CS-170).
- **The old look stays:** Settings → Characters → "Ink silhouettes" (enemies keep it). The scarf and the coat tails aren't part of the outfits, so a dressed hero doesn't wear them; the Weight's gold, which used to stain the scarf, now glows in Clyde's trailing wraps (Vee: QUESTIONS 133). The body blur smears a dressed hero in their own colours.
- **Fixed on the way:** the single-file build (`dist/`) exposed `GUN_FORMS`, removed in the last pass, and would have failed at start; `check.mjs` now fails on any exposed name that no longer exists.
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings. Frames looked at (`dev/scenarios/heroes-look.js`, `heroes-feet.js`, `heroes-tones.js`): both heroes from six sides standing, running, attacking, hit; the faces up close (neutral, fierce, parry, hurt) and every expression drawn flat; the feet, hands and the wraps' ends standing and running; six skin tones each; the ink look still working.
- **Not checked:** played by hand; co-op with two tabs (the partner wears their hero's body: written, not run); the phone; extreme poses (the wheel, the Zenitsu crouch, level 3) for clipping between the bust, the arms and the sleeves; the cutscene test's figures (still ink); the faces at gameplay distance on a small screen.

## 2026-10-03 · Clyde's gun ladder, the Spree and the Dome (CS-178, part 2)

- **Asked:** "gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much"; Shion's ultimate ("I love her ultimate! ... We need something like that!", with footage) and the dome ("goes around in a dome circle really fast and shoots from all directions for like 5 seconds"); "redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like that". Then, mid-pass, the arm idea ("all the ranged weapons are just his arms ... for gigaflare ... a bunch of canons build around both of his arms") with Gigaflare footage, and the answers: the Sun Gun tops the ladder, Gigaflare becomes his biggest Counter, the arm is "a rig he built", the arms come next pass.
- **The ladder** (clyde.js `GUN_LADDER`, `Gun.setLevel`): a rung per parry (the streak's count, through a new hero hook `onStreak` in `Combat.gain`); a hit takes off as many rungs as the Weight it costs (`onHitLoss`, from `Combat.breakStreak` and from a hit that breaks a charge, which costs all of it). Forms: **pistol** 0-9 (as it was), **shotgun** from 10 (6 shells, 9 pellets, 0.62 → 0.36 s a blast and 7 → 11 a pellet across its band), **sniper** from 30 (5 rounds, through everyone in the line and their guards, 80 → 130), **Sun Gun** from 50 (4 charges: a click fires a quick beam, a hold fires the full one, the Counter's beam made smaller; 55 → 95, best at rung 80). Each form has its magazine and reload; the gold reload works in all of them. A change of form is a beat on the move (the gun unfolding, its name, its own sound up; a new `gunFold` down). The rung each form starts at is a slider (Playground → Tuning → Clyde); **N** in the Playground gives ten parries' worth.
- **His Counters** (E, the Weight ladder): **the Spree** (Weight 6-15): three beats, each on a press of attack or dash: a 0.24 s dash of up to 10 m where the crosshair points (into the enemy it's on), a 0.6 s spin with both guns straight out to his sides hitting everyone within 7.5 m as each gun passes (once a pass), a held gun-kata stance, then the next; the last ends in a pillar of light that throws everyone near up into it. **The Dome** (16-21): he springs onto a dome of light round the fight and runs its rim at 17 m/s (twice round in five seconds); push along it to go round (and turn back), in or out to tighten or widen it, jump to hop; hold attack: the right gun fires where the crosshair is, the left at each enemy inside in turn. The camera frames the fight on your own yaw and pitch (a new `Cam.focus` point; it never turns) and glides home. **The Sun Gun** (22+): exactly as it was, until Gigaflare replaces it (CS-188). First person steps out to third for a Counter and back after.
- **His charge** (the gather, a new hero hook `gather`/`gatherPose`/`gatherTint`): no sword stance. Feet planted, the coming Counter's gun out and braced (the twin guns crossed for the Spree and the Dome, the Sun Gun at the hip), turning to the crosshair, and light from the air streaming into the barrels in that Counter's colours (cyan, gold, pale gold).
- **Fixed on the way:**
  - The enemy gunner's rifle aim pose had been Clyde's one-handed pistol pose since 2026-10-02: both were named `A.G_AIM` and clyde.js loads later. Clyde's is now `C_AIM`, and `node dev/check.mjs` fails on any pose, clip or attack defined in two files (a new static check, `names`).
  - Any hit on an enemy whose guard was broken froze the world for 60 ms; a stream of rounds (22 a second in the Dome) held it frozen 60% of the time. A round from a stream (`light`) no longer freezes the world (the double damage stays).
- **Sounds:** eight new, synthesized on the kit and levelled offline against a sound of their kind: `gunFold`, `sunShot`, `spreeIn`, `spreeDash`, `spreeSpin` (one voice for the whole spin, three chains), `spreePillar`, `domeRise`, `domeEnd`.
- **Removed (superseded):** the timed Counter guns (the Scatter, the Long Shot, Twin Storm) and their table `GUN_FORMS`; `dev/scenarios/clyde.js` (it only tested them).
- **Checked:** `node dev/check.mjs`: 33 passed, 2 known warnings (clips; determinism CS-170). New check `clydeLadder` (each rung fires and hurts; the shotgun gets faster through its band; a hit with 10 Weight: 36 → 31; a hit through a charge of 8: → 23); `clyde` now plays the Spree, the Dome and the Sun Gun and checks nothing is left behind (no Counter, no framed camera, no Dome state). `dev/scenarios/clyde-ladder.js`: pistol −45 in 3 shots, shotgun −189 in 3 blasts, the sniper −480 to the one in front and the one behind, the Sun Gun −275 to both; the Spree hit all three targets (−320, −169, −399); the Dome −129/−92/−129 in 3 s; 3 parries → rung 3. Sound load in the Dome with eight enemies: 4.9% of the audio thread (`akimbo-audio.js`). Frames looked at: the ladder forms side-on, the charges, the Spree's beat (dash, spin, stance) and the Dome from the player's camera with the HUD (`clyde-counters-view.js`).
- **Not checked:** played by hand; the Dome's framing on a small or tall screen and on the phone; co-op (a partner sees his form and position, but not the Spree's or the Dome's own body); the Spree and the Dome against a flying enemy; the arms (next pass).

## 2026-10-03 · Tombaugh is physical: break, climb, explore (CS-185)

- **Asked:** "The quality is dogshit, its waay too dark, its not destructible." "I want beautiful environments, that are fully destructible, extremely fun to explore with out movement options and make sense in the context of our existing systems. Study the lore, storyboard, Project_0 deeply and build accordingly! DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!"
- **Problem:** CS-177 drew decorative instanced boxes and separately made permanent collision. None of that architecture was registered with the destruction system. Dark materials hid the routes. The user rejected that pass's environment quality.
- **Built:**
  - `js/town.js`: a shared physical architecture kit for all ten districts. Each visible panel has health, collision and support relationships. Draw calls remain batched by shape/material. Towers have hollow rooms, breakable glazing, floors, roofs, service terraces and roof equipment; they are no longer filled blocks.
  - Sword cuts, ordinary gun rounds, breaker rounds, thrown bodies, enemy projectiles, dives, slams and Counters reach the same architecture. Destruction removes collision as well as the visible panel. Beam/line damage queries its swept path. Pavement and ice open real holes into a **6 m service bed**; the underlying foundation remains the finite floor of the level.
  - Supports carry balconies and upper floors. Removing them cascades through dependent pieces, including attached signs and lights. Some falling pieces use the existing **parryable debris** system. Pressure vessels rupture after **0.38 s**, damage nearby panels, and throw **8 parryable fragments**. They are pressure hardware, not personal reactors.
  - Street → service terrace → roof routes, stairs that carry a run, long wall surfaces, grappling crossings, slide-height service passages and elevated launch points for dives. Glazing can be smashed by movement above **17 m/s**; structural walls remain available for wall-running.
  - Brighter material values, bevelled edges, inset window frames, coping, pipework, equipment, actual lamp/sign light on nearby surfaces, warm/cool local colour, and distant service buildings. All light still obeys the parry blackout. Settings: **Town visibility** and **Town reflected light**, alongside Things that break / Rubble that stays.
  - Distinct spaces from the story: the chapel's warm nave and antenna tower; neon approach; club mezzanines, bar and breakable service wall; garage benches, loft, jar and Stuxnet print; salvage stacks and crane; market canopies; outer shielding's two-metre braces and retired panels; **heart-shaped frozen pools** and linked resort roofs; grounded port lounge; quarantine street barriers. Detailed rationale and routes: `docs/ENVIRONMENTS.md`. No plot or Project_0 canon changed.
  - Co-op **protocol 11**: guest requests damage, host resolves health and support collapse, both apply identical broken-node IDs. Joining/reconnecting receives the current damaged architecture. Retry restores panels, stairs, lights and collision.
  - Found while connecting the gun: `World.raycast` returns `d`, but Clyde read `t`, producing invalid endpoints when a shot hit scenery. Fixed the gun's read.
- **Checked, kept brief at the user's request:** syntax, startup/visual captures, a short input scenario, and one focused two-client architecture check. Actual attack input opened the club wall with both heroes (Vee: 3 panels, Clyde: 1); an impact/crater removed 86 pieces and lowered ground from 0 to -6 m; a vessel emitted 8 fragments. Running up the chapel stairs reached 3.65 m in 1.8 s; destroying a step removed its slope collider. Guest damage matched the host; a reconnect snapshot restored the same damage; no frame errors. Inspected gameplay-height chapel, garage, resort and before/after club frames. These measurements precede the final small dressing/ground-joint corrections where applicable.
- **Not checked:** a full regression sweep, physical iPhone frame rate, prolonged destruction across a full campaign, or co-op on separate machines. No baseline updated. Procedural panel destruction is not arbitrary mesh fracture; rubble is bounded by the existing setting, and the deep foundation is fixed. The final story scenes and AI companion are still separate work. Environment quality awaits the user's play; it is not marked approved.
- **Working preference:** "You are wasting faaar too many tokens in testing, just focus on building systems for now." This pass prioritised construction and used bounded checks, not a broad test campaign.

## 2026-10-03 · Clyde, a free-aim shooter (CS-178, part 1)

- **Asked:** "No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." And first person: "I want both TPP and FPP options".
- **Built:**
  - **The crosshair is the aim.** A small cross in the middle of the screen, always there (wider for the shotgun and the twin guns, warm over an enemy); the rounds and the reload bar sit under it. Each frame the camera's line through it finds the first enemy or wall, and every shot goes from the muzzle to that point. Anything between the camera and Clyde doesn't count; something right in front of him does.
  - **No lock of any kind** for him: no hard lock, no soft lock, no aim assist (his definition: `lock: false`).
  - **He faces his crosshair, his legs go where you push:** the run's stride is turned toward his motion, so he strafes, sidesteps and backpedals with the gun on target, the hips going some way with the legs and the chest staying on the aim. A sprint faces the run.
  - **Over his right shoulder,** a little closer than Vee's camera, with the aiming pitch range.
  - **First person on the middle mouse button** (his has no lock to put there): the view from his eyes, his head out of the way, the gun out at arm's length in the lower right of the view, the same crosshair. The camera never turns by itself.
  - **Gun-fu takes the nearest enemy within arm's length in front of him,** not only one under the crosshair: a strike a step away shouldn't need the crosshair exactly on a body (a shooter's quick melee).
  - The hero hooks grew three seams: `postUpdate` (after the move), `lock`, `cam`.
- **Found while testing:** the crosshair's line started at a fixed distance from the camera, so an enemy right in front of Clyde could be skipped. It now starts just before Clyde himself.
- **Checked:** a new scenario `dev/scenarios/clyde-aim.js`: two swordsmen side by side. Crosshair on A: A −60, B 0; on B: B −60, A 0; between them: nothing; in first person on A: A −45 (3 of 3). No lock after the middle mouse; first and third person frames; a strafe sheet from the side (right, left, backpedal, forward). The `clyde` check now aims through the crosshair (`aimCross`) and passes: shots −45, gun-fu −33, every form hits. 30 checks pass.
- **Not checked:** played; on a pad or a phone (no aim assist there yet either, as asked); first person with every form.

## 2026-10-03 · More sounds again, the old dragon gone, a task for Codex

- **Asked:** "Sounds bug is addressed, but it also doesnt have as many sounds as it used to I feel like"; "there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already, make sure the AGENTS mentions cleanup after feature completion"; "if you can give me or codex directly a task to delegate that way you can both work together in harmony".
- **Sounds (CS-183, a fix to the fix):** the cache folded any repeat of a sound within 12 ms into one louder one. On a 120 Hz screen frames are 8 ms apart, so even the next frame's repeat was lost: two enemies cut back to back, two swings, two chips. Now up to three of one sound play together (25 ms) before the rest fold in. An enemy's tell is never folded (each one is a read). Six takes instead of four, and each play a little louder or softer (±1.2 dB, no resampling, so nothing dulls). Checked: the cached sniper still equals live (29.08 / 29.10); a round costs 8 nodes, not 71.
- **Cleanup:** the original Flame Dance is gone (the new one was approved: "10/10 the new dragon is FANTASTIC"). That's its dragon (~130 lines), its four sounds, the two settings (ribbon dragon, new sounds), N in the Playground and its menu button. **AGENTS §7:** when the user settles one version, the next pass removes the others. **BOARD "Still to be settled":** the switches left (classic damage numbers; Cached sounds). Kept on purpose: Classic sounds and the level 3 press mode, which are choices.
- **Codex:** `docs/tasks/CODEX_CS-181_SHAPED_DESTRUCTION.md` hands it destruction that follows the attack's shape (CS-181, then the katana, CS-180), with the files that are its and the ones that aren't. **AGENTS §12, "Two agents in one repo":** claim the card, brief in `docs/tasks/`, stay in your files, take the next free card number, rebase and re-check before pushing, no stale worktrees.
- **Checked:** 31 checks pass, 2 warnings (clips, determinism).

## 2026-10-02 · Clyde, designed (a proposal: CS-178, CS-184)

- **Asked:** "Why can't I aim the gun? I want both TPP and FPP options", "The animations across the board need to be redone for a gun first character", "We might also need to rethink the counter system for a gun"; then the user's answers: "parry has to be a consistent key"; the gun upgrading "as the parry count goes up ... and then we need counters on top of it ... the character goes around in a dome circle really fast and shoots from all directions for like 5 seconds"; "redo counter charge animation"; "both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series"; and their GPT report on gun-fu.
- **Written, not built (GDD 3.7b):** the parry one key for both, Clyde always aiming (no aim button), first person on T. The gun grows with the streak (shotgun at 10, sniper at 30, twin guns at 50, each getting better through its band; a hit drops it a form). His Counters: the Dome (the user's idea) and the Sun Gun, kept as it is. A gun's own charge. His own animation set from Center Axis Relock and gun kata, shown as sheets first. Both heroes on the field, the one you're not playing fighting modestly, FF7 Remake's way, V to swap. The build order.
- **Research (RESEARCH "Clyde, gun-first"):** the report's claims that matter were checked again (its citations have no links). Verified: FF7 Remake's switching and its slower gauges for the allies, Bullet Climax, Rain Storm, gun kata, Control's modular Service Weapon, Center Axis Relock, Bleszinski on active reload. Said plainly what the design doesn't use.
- **Questions:** Q121-124 answered; Q125-128 open (the aim, the ladder's rule, where the Sun Gun goes, the swap in co-op).

## 2026-10-02 · The audit: nothing fills the lens, a restart is a clean slate (CS-179, part 2)

- **Asked:** "watch everything shipped on 10-01 and 10-02 in real play and fix what I find" (the plan the user agreed).
- **Watched:** a full fight as each hero (`dev/scenarios/audit-fight.js`: six mixed enemies with their own AI, guards and attacks, the whole screen as you see it every fifth of a second, tiled into sheets). Vee: run in, the string, a launcher and the air string, the wheel at a flyer, a brawl, a Counter, level 3. Clyde: shots, running and jumping shots, gun-fu, a breaker, an empty magazine and both reloads, then three forms. Also every feature scenario from both days: blur, body blur, breakables, walls and craters, chips, the empty wheel, level 3 from the side, the ink frames, Clyde's models, the campaign. **No errors anywhere.**
- **Found and fixed:**
  - **A lamp's head beside the camera filled a fifth of the screen** as a flat orange disc. Posts already faded when they stood *between* the camera and you; one right beside the lens, off that line, didn't. Now it fades there too.
  - **A body the camera came to rest beside filled a corner of the screen** (the dead stay now, CS-167). A body at the lens steps out of the picture and comes back when the camera moves on. Only the dead: a live enemy there is a threat you need to see.
  - **A restart carried things over:** the hero's clock and when it last parried, dashed, stepped or mended; the next parry's side and variant; a backstep; the stride's phase; the camera's roll and idle timer. A retry's first parry could play unlike the first run's. A fresh start now resets all of them (`Player.init`, `Game.begin`), and the restart check that warned about seven leftovers reports none.
- **Found, for Clyde's design (CS-178), not patched:** the body's shared moves still assume a sword when you play him. His heavy parries use Vee's two-handed brace, the superhero landing plants a blade, a fight's end plays the blood flick with sparks off a blade he hasn't got, a read dodge gives Vee's draw-cut, and the Counter charges in her pose. They're the checklist his own animation set covers.
- **Found, not fixed (CS-170):** why repeat runs of a test differ. The game draws from the same random numbers as three.js, which takes four for every new 3D object's id, and as the title screen, which draws for however many real frames it gets. So the first fight in a page, which makes things for the first time, shifts every random thing after it. The fix is a random stream of the game's own. The determinism check still warns; its detail now shows both results.
- **Checked:** new check `nearLens` (a body and a lamp at the lens step out, and come back); `restart` passes clean; 30 checks pass, 2 warnings (clips, determinism). The fingerprint is the same run after run (3 of 3; a warm-up nobody records takes the first fight's firsts).
- **Not checked:** played. Live enemies near the lens are left as they are, on purpose.

## 2026-10-02 · Each hero a definition, not patches on Vee (CS-179, part 1)

- **Asked:** "Is the codebase too much of a mess for u to handle? Do you need to do some passes to get shit under control?" Then, agreeing the plan: "Consolidation pass (CS-179). Make each character a proper definition (moves, poses, controls, Counters) instead of patches."
- **What was wrong:** Clyde was wrapped round Vee. clyde.js replaced `Player.update`, `Player.render`, `Player.init` and `Partner.render` with wrappers, and "is this Clyde?" checks sat in six files (the attack button, the charge, the parry pose, the arms, the blade trail, the Counter, the HUD). Every one of his bugs came from that seam, and a second gun-first character, or both heroes on the field (CS-184), had nowhere clean to go.
- **Built (no change in play):**
  - **`js/heroes.js`:** a hero is a definition, and the one body reads it at its seams. They are: what a press of attack does (`offence`), what holding it does (`hold`), what runs first (`preUpdate`, Clyde's gun reading its own presses), which pose catches a blow (`parryClip`), what rides on the pose (`pose`), what's in the hands (`render`), whether a blade leaves a trail (`blade`), what a Counter becomes (`counter`), its own HUD (`hud`), its state at a fresh start (`reset`), and taking it up or putting it down (`enter`, `leave`). `Player.def` is the hero being played; `Player.setHero(id)` switches (it was `Gun.setHero`).
  - **`js/vee.js`:** Vee's definition and her whole moveset, moved out of player.js unchanged. That's the strings and every branch off a press (finisher, wheel, catch cut, air lunge, blink, follow, spin cut, dash and sprint cuts), the charged draw-cut, follow, drag slam, level 3, the beams and the finishers. player.js went from 1,646 lines to ~950: the body both heroes share.
  - **`js/clyde.js`:** his definition replaces the four wrappers. The partner's puppet (net.js) reads the same definitions, so a partner playing Clyde holds his gun and draws no blade trail, through the same code.
  - AGENTS: "Never write `if (hero === 'clyde')`: add a hook." The board's code map lists every file again (campaign, Clyde, breakables and the cutscene were missing).
- **Proved unchanged:** a new fingerprint, `dev/scenarios/fingerprint.js`. It plays a fixed script for both heroes (Vee's string, launcher, charge, level 3, wheel, parries and a Counter; Clyde's shots, gun-fu, breaker and reload, a form and parries) and folds every frame's body, pose and every enemy into a hash per segment. **All 12 segments are identical before and after.** Making it repeatable found two things worth knowing (CS-170):
  - the title screen runs for however many real frames it gets before a script takes over, and every frame draws random numbers (rain, embers), so the playground is built from a different place in the sequence each run. The harness can now start the sequence over (`__reseed`);
  - three.js draws random numbers for every new 3D object's id, so building anything earlier or later (Vee's figure used to build Clyde's five guns on its first frame, unused) shifts every random thing after it.
- **Checked:** 28 checks pass; the partner and the player hold the right weapon for each hero, both ways (pistol, the two SMGs in akimbo, the katana, no trail on Clyde).
- **Not checked:** co-op with two real machines (the partner's path was checked in one page).

## 2026-10-02 · A storm of rounds can't choke the sound (CS-183)

- **Asked:** "Audio is still bugged, akimbo machine gun is the perfect example, as soon as too many audios play, the game lags and then the audio goes mute." (And approved: the Sun Gun, "IT'S LOVELY!", and the quick reload. The rest of the message, Clyde's design and the party, is CS-178 and CS-184.)
- **Measured first** (`dev/scenarios/akimbo-audio.js`: Twin Storm into eight enemies with the live audio running, every call into Sound recorded with its game time, then the same stretch rendered offline to time the audio thread; on the Mac's M4):
  - every round made three sounds (the shot, its impact, the enemy's own hit); a new-set sound builds its own glue chain, a 2x-oversampled shaper and a compressor of its own, ~25-40 audio nodes;
  - **~920 audio nodes a second and 35% of the audio thread** with eight enemies; the shotgun 27.5%, with eighteen sounds starting in the same instant per blast; Vee's busiest sword fight 4.5%. A slower laptop's audio thread can't keep up with that, and the browser then plays silence;
  - `dev/scenarios/sound-cost.js` times every action in both sets: at 20 a second one action alone costs 10-50% of the audio thread.
- **Built:**
  - **Sounds asked for many times a second are cached** (`HOT` in audio.js: the gun's 15, the enemy's hit, death, block and swing, steps, dashes, glints, chips and prop breaks). Each is rendered once, offline, in four takes: the same synthesis through the same chain, each take its own roll of the dice. It then plays as one buffer: a source, a gain and a panner, plus its send to the rooftops. That's ~5 nodes instead of ~25-40. Pan, the Echo setting, the master compressor, the duck and the world's muffle stay live. The first call of each plays live while its takes render. `Sound.prebake` renders the fight's sounds at every start, and Clyde's when you switch to him.
  - **Cached = live:** three things made a take differ, all fixed and measured. The slap off the buildings follows the Echo setting but goes to the dry bus, so it now has its own track. A chain built ahead and left waiting started 1 dB louder, so each take is now built at its own moment of the render. A playback-speed nudge for variety dulled the top through the browser's resampling, so it's gone (the four takes are the variety). After: **the sniper's shot (no dice in it) matches to 0.02 dB dry and at full echo**; over all 27 cached sounds the average difference is 0.04 dB, and the rest is each sound's own randomness over four takes.
  - **The same instant twice plays once,** a little louder (up to 1.6×). Past eight of one sound at once, the oldest fades out.
  - **Held sounds** (wind, the slide, the dive drone, the rush hum, the lift, the winch) sent new targets every physics step, 120 a second and mostly the same zero: ~2000 updates a second. Now they send one only when the value moves.
  - **A watchdog for the two ways Web Audio goes silent for good,** checked once a second: the clock stops while the context says it's running (it's restarted), or a not-a-number sample poisons the master compressor (a fresh compressor and limiter). F3 shows them, with the cache: `sound 28 cached (22 MB) · restores · stalls · heals`.
  - **Settings → Sound → Cached sounds** (on) to compare. "Play as Clyde" moved from Sound to Combat, its text saying R to reload.
- **After:** Twin Storm **35% → 4.3%** of the audio thread, the shotgun **27.5% → 3.9%**; the main thread's time in sound 13.5 → 8 ms a second; per round **71 → 6.6** audio nodes. The cache is ~22-26 MB, rendered in ~2.3 s in the background.
- **Checked:** new check `soundLoad` (nodes per round with the cache off and on; the sniper cached = live, dry and at full echo; no not-a-number samples through a storm); `sfx` (all 102 actions play in both sets). 28 checks pass.
- **Not checked:** heard (audio is measured, never heard here); a slower Mac than the M4; whether "the audio goes mute" had a third cause besides the overload and CS-182's death muffle (the watchdog counts on F3 will say).

## 2026-10-02 · After a Counter, the game is as it was; grapple X, reload R; the mix restored (CS-182)

- **Asked:** "Why do I loose camera control for a gun during counter?", "Why's it X to reload? Make grapple X", "Why am I permanently slowed down after a counter??", "constant audio loss, at extreme moments my audio stops working" (and items 2, 5, 6, the sword and the Star's craters: QUESTIONS 121-124, cards CS-178 to CS-181).
- **Found and fixed:**
  - **Clyde's Counter skipped the clean-up after the gather.** The gather slows the world to 55% and, from the Star's rung, gives the camera to a composed shot. Vee's Counters put both back; Clyde's never did, so after one the whole game ran at 55% for good and, from the top rung, the mouse no longer turned the camera. `Game.settleGather()` now does it. Measured after: full speed, the camera free, at every rung. (His forms' damage in the check doubled: they had been running at 0.55.)
  - **Audio:** dying muffles the world to 260 Hz, and a retry never lifted it (only the title and unpausing did), so after a death the enemies and the weather stayed smothered. Now every start restores the mix (`Sound.restoreMix`). A watchdog restores it if the master duck stays down over 1.5 s or the world stays muffled over 4 s in plain play, and wakes an audio context the browser suspended. Measured too: 40 rebuilt hits at once need ~40% of the audio thread (the originals ~14%), a reason dropouts are likelier with the new set (now off by default). Not found: anything that would silence everything for good.
  - **Keys:** grapple on X, reload on R; anyone's saved keys carried over once.
- **Checked:** `afterCounter` (Clyde at rungs 1 and 4, Vee: full speed, the camera turns, a retry restores the mix). 25 checks pass.
- **Not checked:** a long real play session with sound on (the cause the user hears may also be elsewhere); co-op.
## 2026-10-02 · Tombaugh: the first campaign locations (CS-177)

- **Asked:** "I want you to look at the storyboard and start building the main campaign, locations, areas etc."
- **Problem:** the player-facing story was still the rejected Burning Ward prototype. `Storyboard.md` describes Tombaugh, but none of its locations existed as playable campaign spaces. Read the storyboard, STORY v5, GDD, LORE and the private Project_0 canon before building. No plot decisions changed.
- **Built:**
  - **Ten playable layout blockouts:** chapel square (90 × 120 m), long streets (66 × 210 m), club (62 × 90 m), home/garage (64 × 90 m), scrapyard (104 × 130 m), lower ring (90 × 180 m), outer works (44 × 150 m), honeymoon strip (110 × 190 m), port (90 × 130 m), quarantine line (86 × 220 m).
  - Distinct architecture: chapel nave/pews, the Heart's shielding and radiators, optional street wall-runs and elevated crossings, club balconies and ramps, garage benches/the jar/Stuxnet print, salvage gantries, market stalls, containment braces every 2 m, empty hotels/pools, departure seats/gates, staggered barricades. Buildings are preliminary static geometry; loose crates use the existing breakable system.
  - **New campaign**: square → long streets → club → home. Five walking dialogue lines from the storyboard. At the bar, F/tap **Wait at the bar · 00:17** skips to the outbreak. Two placeholder combat waves: **8 + 6 enemies solo**, **12 + 10 in co-op**, with at most 6/8 alive together. Existing enemy models and combat; blue eye glints. The service exit becomes usable when the fight is over.
  - Entrance/encounter checkpoints, retry and Continue. A separate versioned campaign save; exploration never overwrites it. A colony clock and world clocks; it runs in real time, pauses solo, and is synchronized from the host in co-op. The bar interaction is an explicit prototype time skip, not the final dance.
  - **Explore Tombaugh** on the title and campaign pause menus: visit all ten districts, then walk to their exits to continue the location tour. Later districts are layouts only, clearly labelled in progress. One district loaded at a time; repeated architecture uses instancing, materials/textures disposed on leaving.
  - Co-op from the start: host owns progression/spawns; both players must be alive at the exit; either can request travel/retry. Joining follows the host. `NET_PROTO` **10**. Guest progression stops if the host disconnects, with reconnect/retry guidance.
  - The title backdrop is now chapel square. The old rooftop night remains dev-only for existing harness coverage. Arcade and Playground stay available.
  - Found during phone checks: the performance display called `toFixed` on an uninitialized dynamic scale; it now shows the base scale until the first measurement.
- **Checked:**
  - `node dev/check.mjs`: **25 passed, 4 warnings, 0 failures** in the final run. Three existing warnings: clip IK/contact findings, determinism's first run, restart state carryover. After changing the initial title world, the Thunderclap damage sample moved **266 → 531** (baseline warning); no Counter code or damage values changed. A different shared random state from world construction is the suspected cause, not yet isolated. **The baseline was not changed.** Before the title change, the suite was 26 pass / 3 warnings with the baseline matching.
  - New `campaign` check: all ten spawn/exit points, a ground route with body clearance in every district, 14 enemies through both solo waves, escape/home, saved Continue, retry after combat, exploration preserving the campaign save, pause clock/HUD cleanup, switching modes and phone performance display initialization.
  - `node dev/campaign-coop.mjs`: two real local WebRTC clients; guest joins, host cannot abandon partner, guest-triggered travel, replicated enemies, guest damage applied on host, host and guest retries, clock difference **0.05 s**, no frame errors.
  - `campaign-play.js`: both heroes walked **43.4–43.6 m in 6.1 s** through the street and jumped. Ten seconds of club combat with ordinary inputs, live AI and guards: Vee finished at **62 HP**, Clyde at **100 HP**, one parry each, no errors. Looked at walking/jumping frames and combat contact sheets; this is not a complete player-clear of the chapter.
  - Looked at desktop location captures, the location menu and **852 × 393** landscape touch UI. Six district views measured **44–53 total draw calls**, **1.2k–6.4k triangles**, including post passes, on the Mac GPU. The harness has a fake clock: **these are not measured hardware FPS**.
- **Not built / not checked:** montage, dance/crowd/changing score, separation/reunion/healing scene, breaking the escape wall, Rafe's street scene, the oath scene, solo AI partner, later chapters/bosses/finale, story unlocks, secrets/rewards, chapter records, full destructibility of architecture. The opening is a traversal/combat skeleton, not the finished chapter. Full street art and world geography need the user's playtest. No physical iPhone performance, two-MacBook internet session, gamepad play, audio audition or full chapter clear by a human checked. No new story music/SFX authored. Existing movement/attacks/Counter feel left intact.

## 2026-10-02 · The original sounds back; Clyde's bugs fixed (CS-176)

- **Asked:** "Can u take away the new sfx except charge basic lvl 3? Also jesus did u test anything before u shipped it to me to test!? the Clyde is so buggy"
- **Sounds:**
  - "Classic sounds" is the default again, and a one-time migration flips it for everyone who had the new set.
  - Level 3's four sounds play the same in both.
  - Clyde's gun keeps its own sounds in both (before the new set there were none; the stand-in was a distant enemy's shot).
- **What went wrong:** Clyde was checked by scripts that measured damage and ammo, and by still poses. The checks switched enemy guards off and never watched him move. Watching him in ordinary play (idle, running, jumping, sliding, reloading, attacked, every Counter) found:
  1. **His arms were Vee's sword poses** except for an instant at each shot: the pistol trailed behind him running, and was held two-handed like a katana standing. Now `Gun.pose` gives him his own hold every frame (low ready, aimed and pitched at the target, the kick on top, each form its own carry). It hands over to whips, kicks, parries, hits and the gather.
  2. **Clicks during the cooldown were thrown away** (0.17 s between pistol shots, longer for the forms and right after a transform), so fast clicking dropped shots, and a form's first presses did nothing. Presses are now kept for 0.25 s until the gun can answer. 20 clicks in 2 s now fire 12 shots.
  3. **A standing swordsman's guard stopped every round** (an idle swordsman is always guarding). A guard now halves a plain round and wears down.
  4. **A phantom sword:** Vee's blade trail and blade blur still drew where the hidden katana was. They're off for Clyde, his partner's view included.
  5. Plus: **the reload has an animation** (the gun comes up, the off hand drops for the magazine, seats it, racks the slide); switching to Vee ends a form.
- **Checked, by watching:** side-on and face-on sheets of idle, running, run-and-shoot, jump-and-shoot, landing, the slide, the reload, being attacked and parrying, and each form gathered, unfolding and firing. The `clyde` check now also requires 10+ shots from 20 fast clicks, damage through a real guard, no blade trail, and the first press after a Counter landing.
- **Not checked:** co-op with two tabs; touch (no reload button yet); the story and the Arcade as Clyde; hearing anything.

## 2026-10-02 · Clyde's gun, first playable (CS-005)

- **Asked:** "let's start on our gun play", then the answers: "a modular weapon ... a heavy pistol by default that becomes like a powerful shotgun on counter lvl 1, an ultra powerful sniper on counter lvl 2, akimbo machine guns at 3, and laser canon or sum lvl4"; a magazine with a timed reload; "Any range"; "His forearm".
- **Built (js/clyde.js, GDD 3.7a):**
  - Clyde, playable (V in the Playground, or Settings): a heavy pistol. Hitscan shots at the lock or the enemy in front, with the body squaring to the aim; an upper-body recoil, so you shoot on the move.
  - Gun-fu close in (whip, shot, kick, shot); a held breaker round (pierces two, breaks guards).
  - Twelve rounds; reload on X with a gold sweet spot (fast, plus a breaker chambered) or a jam.
  - **The Counters transform the gun:** shotgun, sniper (through everyone and through walls), akimbo (hold to hose), laser cannon (charge; a 70 m beam with craters). The transformation itself hits. All of it is played.
  - The forearm parry; five gun models in his hand (the pistol, the shotgun, the sniper, two machine guns, the cannon).
  - The HUD: rounds as pips, the reload bar with its gold, the charge ring, the form's time.
  - 23 synthesized sounds, levels set by role.
  - Co-op: the partner's gun and form show (`NET_PROTO` 9); a new reload binding.
- **Checked:**
  - `clyde`: 3 shots −45; a perfect reload chambers a breaker; gun-fu −33; shotgun −71, sniper −153, akimbo −41 in 1.2 s, cannon −264. 102 sounds play in both sets.
  - Frames: shots and gun-fu from the gameplay camera, every form close up in its pose.
- **Not checked:**
  - **Heard:** the gun sounds (levels set by role, not by ear).
  - **Co-op** with two tabs.
  - **The forearm parry in motion.**
  - **Touch controls for the gun** (the attack button works; reload has no touch button yet).
  - **The story and the Arcade as Clyde.**

## 2026-10-02 · Walls come down, enormous craters, less echo (CS-121, CS-172)

- **Asked:** "the new SFX aren't bad but they have too much reverb/echo." "it's a good start but needs plenty work, what I actually meant was being able to break walls, floor and roofs, large counters leaving enormous marks or craters etc etc." "after this, let's start on our gun play".
- **Echo (CS-172):** one amount scales everything the new sounds send to space (the rooftop send, the echoes off the buildings, the old hall): Settings → Audio → **Echo**, default 30% of the first pass. Measured: tails 3-12 dB lower (the glint, the dash, the sheath most). Level 3's sounds (approved) are unchanged.
- **Walls, floors, roofs (CS-121, GDD 16.3):** `Destruct` (js/breakables.js).
  - 39 pieces of the Playground (every wall, block, pillar, platform, plank) and every story wall break into a grid of blocks with their own collision.
  - Blows knock blocks out; anything unsupported falls; a restart restores it all.
  - Rooftops and floors take **craters**: a bowl, a rim of slabs, a scorch that stays, glowing fissures, embers.
  - Wired to level 3, the slams, the dive, the dragon, the god's landing, the Star (a trench of craters and a 10 m one at the end), the Thunderclap's flashes and level 3's beam (cutting walls along a line), explosions, and enemies thrown into walls.
  - New sounds: a wall blown out, a collapse.
  - Co-op messages 'dst', 'dsl', 'crt' (`NET_PROTO` 8).
- **Checked:**
  - `walls`: the 9 m climbing wall, hit at its base, comes all the way down (14 blocks), its space is clear, a crater is made, a restart puts both back.
  - 24 checks pass.
  - Frames: the wall collapsing, a 4 m crater just made and 4 s later.
- **Not checked:** a full Counter tearing through the Playground's structures in motion; the story level; co-op with two tabs; falling through a roof (not possible yet: roofs crater rather than open).

## 2026-10-02 · Things that break, the roof answering, the dead stay, body blur, the dragon lands where you are (CS-121, CS-166 to CS-170)

- **Asked:** "Body can blur too, as long as the world around me doesn't blur. I love the blur in FF7 Rebirth and weapon blur in COD MW2019." "did the guy really just squeeze vertically!? ... just let the body be there." The brutal kill: "great ... still suffers the same 'Squeezing away into nothing problem'". "I really like the stones flying away on the failed wheel, we need more environment FX like that. I have also mentioned destructible environment many time but you never commented on it." "the dragon's final hit is always happening at my point of origin not where I end up being".
- **Things that break (CS-121, GDD 16.3):**
  - 67 props in the Playground, around the arena and beside the story's lanterns: crates, pots, vents, tile stacks, stone pillars.
  - Cuts, flung bodies and every area attack break them, each material its own way and with its own sound.
  - The pieces are physical and stay as rubble; the prop's collision goes with it.
  - Co-op sends each break (`NET_PROTO` 7).
  - Settings: "Things that break", "Rubble that stays".
- **The roof answering (CS-168):** `FX.chips` (stone chips with streaks) at hard landings, wall kicks, dash push-offs, slides, heavy-parry skids, and bodies slammed into the roof.
- **The dead stay (CS-167, GDD 16.4):**
  - The mercy body no longer squashes flat and vanishes; a kill's pieces no longer shrink away.
  - Settings → "Bodies that stay" (12, the farthest cleared first). A settled body costs nothing.
- **Body blur (CS-166, RESEARCH "Body and weapon blur"):**
  - The body's smear copies are shaded like the figure (ink with a rim) and pushed behind it, so the smear shows only outside its outline.
  - Found on the way: the old rim streaks washed the whole body grey during lunges.
  - The blade smear now starts a third of the way up the blade.
  - New slider "Body blur". The world still never blurs.
- **The dragon lands where you are (CS-169):** the crash comes down on the living enemies within 10 m of where you ended up, or on you. It used the Counter's starting point whenever your cuts had already killed everyone.
- **Checked:**
  - `node dev/check.mjs`: 23 checks. New: `dragonLands` (fails on the old code: crash 11.8 m from the hero; now 0), `breakables` (a crate cut twice breaks into 14 pieces, all at rest, its collision gone; a slam breaks one more). `kills` now requires the remains to stay, unshrunk.
  - Frames: a crate breaking, a landing's chips, blur in a combo and a dash (on, off, zoomed).
- **Found, not fixed (CS-170):** with breakables on, a prop broken mid-run makes repeat runs drift about 0.3 m (the cause isn't found; it isn't the sound's random numbers). Play doesn't depend on it (co-op sends breaks), and the determinism check now runs with breakables off. The Flame Dance's damage in the check also wobbles (1340 or 1072 with the same code), the same untraced leak as CS-149.
- **Not checked:**
  - **Heard:** the break sounds (measured, trimmed by ear-less numbers).
  - **Co-op:** breaks over the network (not run with two tabs).
  - **The story level's props** (only the Playground's were looked at).

## 2026-10-02 · Every action its own sound (67, with a Classic toggle), body and blade blur, level 3's last hit fixed (CS-161, CS-163, CS-164)

- **Asked:** "I love the Viktor animations, they are goddamn perfection! So is the sfx work, I love it!" Then: "the enemy character on the last hit for some reason is on top of my sword rather than infront of it"; "why dont we have [motion blur]? I hate world motion blur, but character blur or object blur like on the gun or sword is great!"; "the shared sfx and fx, let's revamp them with the new system, and I want u to continue to improve the sfx system!"; "We can't involve third party sfx ... I rely on you for all content generation. Feel free to rebuild the sfx, and give me a toggle to switch back and forth between the two."
- **Level 3's last hit (CS-163):**
  - Measured side-on: the enemy stood 1.3 m out while the blade's tip came down 1.5 m out (the sword buried under their feet).
  - With no guard to break, the rising cut left them 2.3-2.9 m up for the whole overhead, right above the raised sword.
  - Now: the last blink stops 1.5 m + half their width short; anyone still up is driven to the roof as the overhead begins (down in about 0.15 s); the slam is centred on the tip.
- **Body and blade blur (CS-164, GDD 16.2):**
  - In-between copies of whatever moved fast relative to the camera: dense steel streaks for blades, dark copies with a rim streak for limbs. The world never blurs; a blink doesn't either.
  - A hit-stop freezes the contact frame's smear.
  - New setting: Effects → "Character and blade blur".
- **Sound (CS-161, GDD 17):**
  - **67 actions** now ask for their own sound (`Sound.say`). Each has its old sound as "classic" and a new recipe; Audio → **"Classic sounds"** switches the whole game, level 3 included.
  - What used to be shared, now split:
    - `dashTear` (dash, blink, follow, finisher step, enemy dash, wheel launch);
    - `gasBurst` (air dash, wheel charge, grapple arc, wheel kick, spin cut, catch, the pod);
    - `flip` and `wallKick` (double jump, wall kick-off, vault, climb, wall catch, wall kick, slide jump, wheel spring, enemy step, grapple hop and landing);
    - `slashHit` (the string's hits, the wheel's, the beam's, the Flame Dance's, the dragon's);
    - `cut` and `swing` (each swing, the wheel's whir, plummet, drag, the finisher's swing, chiburi, the flick, the parry round, the shove);
    - `kneeLand`; `sheathClick` (each Counter's end its own); `explosion` (near, far, a wave dropping in, the god's landing); `thunder` (strike, far, god, the charge);
    - the charge ticks (were tuned bells: now steel waking up per charge type); `jumpTier`; `glint` (enemy steel, the sky's static); `iaiRelease`; `delayedCut`; `groundSlam` (slam, plummet, drag).
  - **The kit grew:** materials `cable` and `plate`; `swish` (a blade through air with its edge whistle), `cloth`, `gas`, `scuff`, `vary`; **`roof`**, the rooftops as a space (echoes off walls 19-171 ms, alternating sides, a dark 1.3 s tail); `bus2` (its own glue, the roof send, a level trim).
  - **Levels:** each new sound is trimmed (`TRIM`) to its classic level + 3 dB, measured offline. Untrimmed, they ran 10-15 dB hot: a vault as loud as an explosion.
  - **The Lab:** Sound → "Every action: New against Classic" renders both and plays A then B.
- **Effects (CS-161):**
  - The ink frame has four shapes: burst (the parry's, unchanged), **cut** (lines along the blade's on-screen angle: heavy cuts, the catch), **drop** (lines raining onto a ground line: plummet, drag slam, the wheel on the ground), **ring** (shock bands: finishers, the wheel's last hit).
  - The ground slam has three looks: slam, **column** (plummet), **crater** (drag slam).
  - Left as approved: the parry, level 3's slam, both kill finishers, the Counters.
- **Checked:**
  - `node dev/check.mjs`: 21 checks, 3 known warnings. New: `elimLast` (they stand 1.69 m out, on the roof, at the slam) and `sfx` (67 actions × New and Classic play offline, none silent).
  - `elimFree` was made stable (dummies pinned in place; frozen ones take no hits). 10 runs out of 10 pass.
  - Every new sound rendered and measured against its classic one (peak, loudest 400 ms, bands).
  - Frames looked at: the slam side-on, a combo with blur on, the four ink styles.
- **Not checked:**
  - **Heard:** nothing (measured only).
  - **The trims** are level-matched by numbers, not by ear: some may need a nudge.
  - **Blur on enemies' blades and in co-op (the partner):** coded, not captured.
  - The new slam looks in motion (code only).
  - The Lab's new compare buttons (the smoke test doesn't press them).

## 2026-10-01 · Level 3 free and Victor's, parry the ground, the wheel's stone, Thunderclap's body, punchy sound (CS-155 to CS-159, CS-161)

- **Asked:** "Lets start by building victor fixes, a special problem I notice with the victor move is as that it's locking character into a position, so my final smash can't dmaage everyone in the area if they happen to be nearby. It's not as free flowing as the rest of the game. Also yeah I get the ground parry in, also the emptu wheel, thunder clap and older animation clips, also am noticiing reused sfx and fx again, everything must be unique and impactful. Could you do some research specifically into making better SFX? Your capabilities are too basic and retro, I want more punchy and power sfx." Then: "just added the victor clip to downloads".
- **Level 3 (CS-155, GDD 3.2a):**
  - **Free flowing:** the stick steers each blink to another enemy; the overhead walks (5 m/s) and aims; a dash or jump leaves at any beat.
  - **Area:** each cut cleaves 3.2 m around the target; **the slam takes everyone within 6 m** (36) and 9 m (12).
  - **No guard stops it:** every hit shatters a guard (`breakGuard`, sent to the host in co-op; `NET_PROTO` 6).
  - **Victor's, beat by beat:** four new clips (`elimLow` with a held low draw, `elimDown`, `elimRise`, the tracked `elimOver`). New effects: thick crescents (`FX.crescent`), cyan holographic ghosts, a burning wall on the slam's line, slabs thrown to the edge of the reach. Four new sounds (below).
- **Parry the ground (CS-157, GDD 1.5):** a hard landing is a blow from below, answered by the one parry (`Combat.ground`). A press up to 0.45 s before or within the grace after means no damage and no knees. The Wall carries it. No Weight, no dodging it.
- **The empty wheel's ending (CS-156):** stone chips and grit thrown along the spin, cut lines in the roof. The scorch and the dust puffs that read as "a pile" are gone.
- **Thunderclap's body (CS-158):** the crouch, deep crouch and drawn cuts are re-posed from the user's clip as one low family (lean 74-78° crouched, 56-58° drawn, was 34-38°). Every flash used to stand the hero up about 40 cm and drop him again.
- **Old clips (CS-159):** reviewed. Only new clips were fitted. The 38 remaining clamps are straight arms in approved moves, left alone (rule 12). The 7 big blade sweeps are marked as intended (`spin`, read only by the lint).
- **Sound (CS-161, RESEARCH "Punchy sound, not cartoon sound"):**
  - **Research:** why ours reads "Nintendo": audible pitch slides (`sub` 120→36 Hz, the saw 180→60, `chirp` 2.6 kHz→36 Hz), clean waveforms, and bass-heavy hits that phones drop.
  - **A new kit** (`bus`, `modal`, `thump`, `snap`, `crunch`, `grit`, `air`, `slap`, `roar`) and level 3's four sounds built from it. Phone loss is 4.5-7 dB, against the old finisher's 17.
  - **The old sounds are untouched** (Q44, now QUESTIONS 119-120).
  - **The reuse audit:**
    - `dashTear` is shared by 6 moves (dash, blink, finisher, follow, an enemy's...);
    - `gasBurst` 7 (grapple, spin cut, wheel charge, wheel kick...);
    - `flip` 6;
    - `wallKick` 6 (climb, vault, wall kick, enemy step);
    - `slashHit` 5 (cuts and two Counters);
    - `kneeLand` 4;
    - the gold ink frame and `groundSlam`'s look for every heavy landing.
- **Tools:** the clip lint names the limb that can't reach (`RigDebug.by`). New scenarios: `elim-area.js` (who the slam takes), `wheel-empty.js`, `pose-side.js` (poses side-on, for references the tracker can't read). `dev/tools/setup.sh` run on this Mac (Python 3.11 via Homebrew).
- **Checked:**
  - `node dev/check.mjs`, 18 checks. New: `elimFree` (around the target 72 each, a dash leaves, the stick steers) and `groundParry` (20 m: −41 unanswered, 0 pressed 0.2 s before, 0 pressed 0.03 s after). Baseline moved: `charge3` 82 → 164 (the guard now breaks, so double damage: the change asked for).
  - The defence benchmark (the parry path changed): perfect 0 damage, mashParry 312, mashBackstep 323, mashSideDash 155, guard 249, idle 388. Reading beats every mash.
  - `elimFree` was flaky at first: the dummies wandered while level 3 charged, and the cuts knocked the target 3-4 m from its group. The second is a real fix (juggled enemies stay where they stand until the slam); the first was the check's (now frozen while charging). 10 runs out of 10 pass.
  - Frames looked at: level 3 in a crowd, a crescent close up, the wheel's ending, the Thunderclap poses side-on.
  - Sounds rendered and measured (energy by band, onset, phone loss), and their spectrograms looked at.
- **Not checked:**
  - **Nothing was heard** (audio is measured only).
  - The ground parry's look in motion (only its numbers).
  - The Thunderclap in a full Counter run (the poses only, side-on).
  - Co-op: the guard break forwarded from a guest (the field is sent; not run with two tabs).
  - Phones: the crescents and chips add quads, not measured on an iPhone.
  - The level 3 crowd at higher enemy counts.

## 2026-10-01 · Tools: the reference pipeline, one runner and one check, the feedback ledger

- **Asked:** "Optimise your workflows, optimise your harnesses, your tools, your configs, your means of testing, verifying, understanding my input and comparing it against your output, the docs ... If I give you a refrence you should be able to animate it 1:1." Then: "Yes yes please continue building tools! Also a remote session of yours built some already but I can't pull those in, so account for that too."
- **The remote session's work** (the headless check, the Lab, TOOLING.md) was on `origin/main`; the Mac just hadn't fetched. Merged under the local work (package.json the only conflict).
- **Built (dev only; nothing in the game changes):**
  - **Animation from a reference** (TOOLING §6): `ref_pose.py` (MediaPipe 0.10.21, 33 joints per person) → `pose-to-clip.mjs` (bone-direction retarget, solved by the game's own rig in Node, the error per bone and joint) → `compare-ref.js` (the reference beside our figure). New rig channels `eR/eL/kR/kL` (elbow and knee twist; 0 keeps every old pose; `NET_PROTO` 5), `markers.contact` on clips (read before the snap key), `RigDebug` (IK clamps counted). `--grip 0`: Victor's overhead 8.4° → **5.2° RMS**, arms exact.
  - **One runner:** `dev/tools/run.mjs` on the remote's `dev/headless.mjs` (which gained `gpu: true`, Metal on the Mac). The smoke scenario: 2.7 s.
  - **The check** (`node dev/check.mjs`): + `clips` (35 clamps, 8 wraps, 3 without contact: a warning, counts in the baseline), `feedback`, `charge3` (82 automatic, 82 press each), `kills`, `cutscene` (27 s, Esc skips). 16 passed, 3 warnings (clips, determinism, restart: all known), 0 failed, ~7 s. Baseline saved.
  - **`dev/tools/setup.sh`** (`npm run setup`): everything, once, on a new machine.
  - **The feedback ledger** `docs/FEEDBACK.md` + `dev/tools/feedback.mjs`: every line of TEST_FEEDBACK with where it went. The 10-01 batch (19) and the 3 new lines are in it: level 3 not like Victor's and blocked (CS-155), the wheel's ending a "turd" (CS-156), parrying fall damage (CS-157).
- **Fixed:** 135 dates written as "2026-10-02" on 2026-10-01 (docs, code comments, memory; not the trailer's files).
- **Checked:** the full check (above); the smoke and compare scenarios headless on the GPU; setup.sh run end to end on the Mac; the Victor comparison sheet looked at (2.42 s now matches with both arms up).
- **Found:** in one of ~12 full check runs the Thunderclap dealt 531 instead of 266 (alone it's always 266); with the Star's known ±5% this is the same untraced leak between checks (CS-149). A baseline warning on `counters.thunder` is that, not a regression.
- **Not checked:** setup.sh on a clean machine or in a cloud session (the hook still only installs npm packages); the 2.55 s Victor frame, where our left arm may be foreshortened (needs a second view); any game change (there is none).

## 2026-10-01 · The Lab: tools to make sounds, particles, cloth, motion and music (CS-153)

- **Merged into `main` at the user's word** ("looks good merge it, and make sure u update the docs accordingly"), with the tooling pass below: both are live. What a player sees: the Arcade fix (CS-145) and the F3 overlay's audio line; the rest (the check, the Lab, `dev/`, `.claude/`, `package.json`) never deploys (`.vercelignore`).
- **Asked:** the answers to the tooling pass: "1) No, no github checks 2) What? 3) I like all the tools suggestions, all be it i was hoping that the focus would be more things like animation toooling, sfx creation, music creation, cloth sim, particle sfx etc etc etc".
- **Recorded:** CS-152 (GitHub checks) rejected; QUESTIONS 116 asked again in plain words; all four tool ideas wanted (CS-046, CS-148, CS-150, CS-151).
- **The Lab** (`dev/lab/`, http://localhost:8767/lab through `dev/serve.py`; dev only, never shipped, wraps the game without editing it). The research behind each tab is in `docs/TOOLING.md` §5.
  - **Sound:** the game's 162 sounds, each rendered offline through the game's own chain, drawn (loudness, a spectrogram) and played as drawn; A/B; WAV export; a printed checklist from the bible's spectrogram rule (onset, energy in five bands, darkening, lows vs highs, laptop and phone loss). **A builder** from the kit `audio.js` uses (nine primitives), with start times and a charge `k` (0.5, 1, 2 in a row), writing code that pastes into `audio.js`; **edit a copy** of any game sound.
  - **Particles:** 20 effect calls with every knob, aimed (drawn on screen); a composer with delays, saved presets and code export; "on every parry / on every hit" fires the composed effect in real play; live pool meters.
  - **Cloth:** the scarf, hair and tails tuned live as multipliers (1 = shipped); an alternative rope solver (iterations, a bend link, inertia, collision with body spheres) to compare against the game's; a cape of real cloth (stretch, shear and bend links, body collision, every knob live).
  - **Motion:** any of the 16 attacks, pause and step by frame, a slowed view (the Lab only), fixed side/front/top/¾ cameras, the paths of the blade tip, hands and feet; **Measure** charts blade-tip speed against the strike key, the active window and the real hit, its path from the side and above, on-screen speed from the game's camera and a fixed one, and every IK clamp; a lint over every clip.
  - **Music:** your own files (drag in; they stay in the browser), a tempo (or tap it), roles (base, layer by heat, held, stinger); heat from the fight or a slider; layers move on the bar, the gather pulls back at once, the release plays the stinger on its frame and restarts the bars.
- **For sessions:** `node dev/lab/report.mjs` runs the Lab headless (`sound`, `code`, `motion`, `smoke`, `boot`); `dev/headless.mjs` is the shared headless opener (the check uses it too).
- **In the game, two inert hooks:** `Sound._render` (`_measure` uses it; the live graph is now restored before the offline render runs) and `Sound._kit` (read-only building blocks). No sound changed.
- **Found (CS-154):** the real hit lands before the clip's strike key on s1 (48 ms), s3 (22 ms) and s5 (15 ms); the arms clamp in IK on most attack frames (s1 up to 15 cm, s5 31 cm; s3's lunge clamps a leg); eight clips turn the blade more than 180° in 70-140 ms. For the animation session; nothing changed.
- **Checked:** `node dev/lab/report.mjs smoke` passes every tab with no page errors (a built sound and a copy of `block` rendered; 20 effects and 3 presets fired, 182 particles alive; the cape's 108 points all finite after a second of running with the alternative solver on; the clip lint and a measurement; music heat rising to 1.0, the gather pulling back to the held voice, the bars restarting on the release frame); motion reports for s1, s2, s3, s5 and air2 looked at; spectrograms of the parry and the heavy block looked at; a screenshot of the Particles tab; `node dev/check.mjs` (below).
- **Not checked:** nothing was heard (the sound and music tabs were only measured); the Lab on a real screen with a mouse, and on Safari; drag-and-drop of real audio files (generated buffers were used); the cape and the solver judged by eye in motion (only numbers and one frame); co-op with the Lab open.

## 2026-10-01 · Tooling from the research: a headless check, a cloud that can run the game, the Arcade crash fixed (CS-147)

- **Asked:** "go over all of them [the research docs], compare our current harness, tooling and configuration and the way you have been working ... focus on other things that the research docs list and suggest" (another session takes animation from video clips, so this pass left the rig alone). The review is `docs/TOOLING.md`: every suggestion in the five reports against what we have, what was built, and what to do next.
- **`node dev/check.mjs`** (`npm run check`): syntax, the boot list, the build, then the game headless (Chromium, Playwright) with 12 checks in `dev/checks.js`: modes, stations, enemies, parry, Counters, abilities, movement, bindings, determinism, restart; plus `--perf`, `--shots`, `--bench`. About 20 s: the logic checks skip the GPU drawing (software WebGL drew ~4 frames a second; skipping it made them ~100× faster). Results in `dev/shots/check.json`, exit code 1 on a failure.
- **Approval baselines:** `--save-baseline` keeps the checks' numbers (`dev/baseline.json`, saved at this commit); a full run warns when one moves more than 15%.
- **A cloud session can run the game:** jsDelivr is blocked from the cloud container, so the game never booted there. three r170 is a dev dependency now (`package.json`, `node_modules` git- and Vercel-ignored); the check serves it in place of the CDN; a SessionStart hook (`.claude/`, cloud only) installs it.
- **Repeatable runs:** the check seeds `Math.random`. Two things still made runs differ, both found by measuring the first frame where two runs split: game code scheduled with `setTimeout` (sparks, sounds, prompts) fired on the wall clock, and sound drew from the same random stream on the audio clock. The harness now runs timers on the game's clock (`__realTimeout` for a real wait) and gives sound and music their own random stream. Full runs now repeat exactly, except the Star's damage (±5%, not traced).
- **Fixed, CS-145 (was a second CS-140):** every Arcade run threw at its first wave (`arcade.js` assigned `Combat.tokens.melee`, a getter since the tuning panel, 2026-09-29), skipping the wave card, its sounds and the ranged tokens. The wave's extra attackers are `Combat.tokens.meleeBonus` now, on top of the tuned number, reset with `Combat`. The trailer's workaround is removed.
- **The F3 overlay** shows the audio latency the browser reports (base and output; Bluetooth shows as a big output figure), groundwork for CS-056.
- **AGENTS.md:** name the problem before solving it, measure before optimising; run the check before every push and add a check per fixed bug; the update order written down (§5); cloud sessions push to a branch, which isn't a deploy.
- **The board:** CS-139, CS-140 and CS-141 had each been given to two cards. The trailer is CS-144, the Arcade bug CS-145, the drag-slam bug CS-146 (older CHANGELOG entries keep the old numbers).
- **Found, not fixed:** (1) the first Counter of a session compiles 2-7 shaders mid-play (a likely hitch, worst on phones; CS-148); (2) a Playground restart keeps `Player.backstep`, `parryVar`, `parrySide`, `hitTick`, `runPhase`, `rimT` and the camera's idle timer from the last fight (CS-149).
- **Checked:** the full check twice from scratch with identical numbers, and against the saved baseline; the Arcade starts (wave 1, 5 enemies coming, no error); the headless numbers match the F3 overlay's on the user's machine (197-208 draw calls, 37-39k triangles against 203 and 39k); a captured dojo frame looked at; the SessionStart hook run by hand.
- **Not checked:** the F3 overlay's new line on a real screen, and what Safari reports for `outputLatency`; co-op (the check runs one page; no two-tab test); the Arcade by hand beyond its start; the trailer recorder after its workaround's removal (no shot re-recorded).

## 2026-10-01 · The gameplay showcase: extreme play in long takes (CS-139)

- **Asked:** "all I wanted was a cool looking gameplay showcase ... I do wish u showcased more extreme scenarios too, like a really high jump or a super charged sprint, or 100 parries or a an extended combo chain that then transitions into a counter". Then: "we don't need the whole, available now on so or so platform or the url. All be it I do love the ending, transition of star into drop is BEAUTIFUL! I prefer option 1".
- **Built:** `dev/trailer/out/counterstance_showcase.mp4`, 62.0 s, `edit3.py`, cut to Mechanical Tension (0:00 → the bar at 0:51.223, spliced beat to beat into its outro at 2:42.934). No cards, no captions, no platform or URL; labels lower left; it ends on the Star whiting out into the title.
  - **0:08–0:25, one take (`x_sky`):** onto a launch pad in the Love Town plaza, 250 m up (6 s; the colony drops away under the camera), the dive the whole way down (up to 198 m/s, "748 km/h"), the landing's ink frame on the song's drop (22.38 s), the full wave through a crowd.
  - **0:25–0:32, the Wall (`x_wall`):** four dancers' hundred cuts from every side, swordsmen and a brute between; the streak climbs 0 → 175 on screen (the dancers' reset is cut out, in the dark). The recording reached 200 by 14 s, one unbroken Wall of ×115.
  - **0:32–0:39, the rush (`x_rush`):** the coil through its charge and five Weight burns, the break on the bar, 25 m/s down a new 250 m boulevard, the spin through a crowd.
  - **0:39–0:43:** the Thunderclap at level X (the hundred flashes, the sky falling).
  - **0:43–0:51, one take (`x_chain`):** the string, the held launcher, the air string, the leap after him, the wheel up at a flyer, down, straight into the Star's charge: the beam clears the plaza, white on the splice, the title.
- **Love Town additions:** a launch pad helper and the boulevard; the boulevard's crowd is held where it stands until the hero is close (on a 9 m roof they walked into the drop).
- **Checked:** state logs for every take; every cut's frames; the full sheet; flashes (max 3 in any second); green frames (none; a smoothing filter switched on mid-clip had turned the Star's frames green, fixed by splitting the take there).
- **Not checked:** nothing heard, the splice at 0:51.2 included.

## 2026-10-01 · The trailer, version 2: Love Town, the movement, your track (CS-139)

- **Asked:** "It's a very sick trailer, I like thd irection alot, but I do wish you reviewed the transitions, and the audio a bit more thoroughly. Too many sfx cut into eachother, the air combat isn't presented nearly as smooth as it is, it's all combat too, where's the gorgeous movement system we have... Don't limit yourself to the arcade, make some backgrounds up that match with the lore or whatever. Also I added a new music track in the musics folder for u to use." Then, mid-pass: "Everything looks great, except the non stop random hearts. I do not like the hearts."
- **The music: "Mechanical Tension"** (music/, Suno). Measured: ~100 BPM (a beat 0.6004 s, a bar 2.4015 s), a swell to 1.7 s, quiet to 6.4 s, a build, the drop at 22.384 s, the most intense section from 1:53, an outro hit at 2:42.9. The cut uses 0:00 → 0:48.832, spliced beat to beat (a 25 ms crossfade) into 2:42.934 → the end: 59.65 s that ends on the song's own ending. The splice shows no step in the spectrogram; it was not heard.
- **Love Town** (`dev/trailer/sets.js`, trailer only, from LORE 11 and 21): Pluto's black sky with stars, its blue horizon haze, the Sun as one bright star; Charon huge and mostly in shadow, a dark red cap (Mordor Macula); dead resort towers with a few lit windows; the nitrogen-ice plain far below with its cells; neon tubes, some dead; the hotel's sign "LOVE TOWN · HONEYMOON SUITES" with letters out; a plaza lit by its neon (every light goes out with a parry). A route runs through it: the first roof, a 64 m runway with a sign to slide under, an alley of walls, grapple pillars, gaps, a 46 m dead hotel, the plaza. **The hearts are gone** (the user, mid-pass): neon tubes instead, and the plaza's backdrop is the colony's name with a dead letter.
- **The movement, the whole build (8 s to the drop):** one take of the sprint, the charged rush (Weight poured in), the slide under the sign, the alley's wall-run and two kicks across (7.2 s); the grapple to a pillar, the swing 33 m over the colony, the second pillar, the spin cut (4.8 s); off the hotel, the dive, **the landing on the drop**, then the wave. A trailer chase camera (low, behind, easing; the player's camera rules are untouched in the game) keeps the hero lit against the haze.
- **The air combo is one take** on a steady side camera: two cuts, the held launcher, the leap, the four-cut air string, the send-off.
- **Transitions:** cuts on the bar or on an impact; ink frames carry the Counter section; text sits over the picture (no black cards); the Star whites out into the title; every cut checked from its two frames (`cuts.py`). Two fixes from that review: the cold open reframed (the hero was cut off at the edge), the air take ended before a prop drifted into frame.
- **The sound:** shots recorded without the game's rain and wind bed; each shot's sound rings 0.45 s past its cut and fades instead of stopping; one quiet wind bed runs under everything; the song ducks a little under the big moments. Loudness ~ -13.6 dB RMS in the loud part, peak 0.81.
- **Found (CS-141):** C dragging an enemy down (the drag slam) hurts the hero (−33, fall damage) on landing, in the Arcade and on level roofs; and on a level roof the dragged enemy is put inside the roof and falls through it. Not fixed (no game code changed).
- **Checked:** state logs for every shot (rush, slide, wall-runs and kicks, swing and release, the dive's landing and wave, Counters to level X); contact sheets of every shot and the cut; every cut's frames; flashes (max 3 in any second); the mix per second and at every cut.
- **Not checked:** nothing heard, the splice included. The grapple yank and the gap jumps were recorded and left out (they read small); the finisher cuts on its white ink frame before the green alien blood (CS-132).

## 2026-10-01 · A one-minute trailer (CS-139)

- **Asked:** "Could you record some sections of the game showcasing the mechanical depth and how cool and sick our combat system and movements and visuals and sfx and fx work and create a 1 minute trailer out of it? I want to showcase it on LinkedIn, Twitter and Reddit. A very typical action game trailer, feel free to either create some music or I can provide you with something."
- **Built** (`dev/trailer/`, README inside; the output is `dev/trailer/out/counterstance_trailer.mp4`, git-ignored):
  - **A frame-locked recorder:** the game runs headless at 1920×1080 on the GPU, stepped at 60 fps on a fake clock; its own WebAudio graph renders into an OfflineAudioContext suspended at every frame, so the sound is the game's own mix, sample-aligned to the picture. The fixed HUD is masked (world text, damage numbers, the streak and the letterbox stay); prompts, wave cards and the Arcade tally are off; the streak's drum pulse is muted under the music.
  - **15 shots, all real gameplay from scripted input:** the cold-open parry, the Wall against a dancer's hundred cuts (12 carried), the One Cut's cleave and its quick one (+100 Weight), a brute's slam, string → launcher → air string, the sprint spin, grapple yank + catch cut, the wheel, a crowd, charged jump + dive + wave, an alien's brutal kill, the Flame Dance and its dragon, the Thunderclap at level X (the map, a hundred flashes, the sky falling), the Star, and the title shot.
  - **The music:** written for the game's own synth orchestra (`music_trailer.js`, rendered by patching `js/music.js` in memory only): 120 BPM, D minor; a quiet open (−29 dB), the build, the fight (−14 dB), half-time Counters, the climb, 1.5 s of silence for a lone parry, the title hit.
  - **The cut:** 60.0 s, 34 cuts on the beat grid, impact frames and parry contacts landed on beats; three cards ("Read one blow. Answer them all." / "Every parry stores its weight." / "Then spend it."), mechanic labels lower left, the title and an end card (the URL, solo or co-op, desktop and phone) in the game's fonts. H.264 1080p60 BT.709 TV range, AAC 320k, ~87 MB (fits X, LinkedIn and Reddit).
  - **Flash limit (CS-110):** a 9-flashes-in-2-s montage was cut down to three shots and the Star's whiteout flicker smoothed: max 3 flashes in any second (measured).
- **Found:** starting an Arcade run throws: `arcade.js:83` assigns `Combat.tokens.melee`, a getter since the tuning panel (f0039be, 2026-09-29). Worked round in the recorder only; not fixed in the game (CS-140).
- **Checked:** every shot's state sequence logged (e.g. the Thunderclap reaching level 10 and its storm, the finisher on an opened alien); contact sheets of every shot and of the whole cut; the mix's loudness per second; flashes per second.
- **Not checked:** nothing was heard. The music is synthesised by the same engine whose ending songs were judged "nothing like" the references (CS-009), so it may need replacing with a track of yours; the edit is set up to re-cut to any track. No vertical (9:16) version yet.

## 2026-10-01 · Tools before guns and cutscenes

- **Asked:** "is there anything in your systems, tools, implementation or configuration you'd like to address before we continue?"
- **Fixed now (dev only):** the harness mirrors `console.error` into `__errs` (the game loop catches its own errors, so in-frame errors never reached it); `__cam(pos, look)` and `__camSide(dist, h)` pin the camera for captures (AGENTS §8). AGENTS' stale "STORY v2 is current" pointers now point to `Storyboard.md`, STORY v5, LORE, PROJECT0 and TIMELINE.
- **Found with the new side camera:** level 3's rising cut launched the enemy 3 m up, so during the overhead hold they were far above and got pulled down at the slam. Now a short pop (launch 6): measured, they hang 0.41 m up, 1.32 m in front, through the whole hold; the overhead pose reads from the side.
- **Not found on this Mac:** GPT's gun research (asked the user for it).

## 2026-10-01 · The 10-01 feedback built; level 3 the Victor way; a cutscene test; Clyde's guns designed

- **Asked:** "if we can somehow reference an ancient incident related to Stuxnet somewhere in the background of the game that'd be great"; "frame it as a spreading infection"; "Hal or someone should mention the constant inability of the locals to do one job"; "address the feedback, Victor level 3 and let's also start working on the gun's mechanics. I also want to test making cutscenes, for example the prologue of the game". Mid-turn: "I can make sketches for you, if it helps for cutscenes, or everything really."
- **Story** (`Storyboard.md`): a framed "W32.STUXNET, 2010" over Clyde's bench and his line about a worm that broke centrifuges "almost six thousand years ago" while "everyone blamed the engineers"; Hal's cranes and coils and the report's "Persistent inability of local crews to do one job" ("I don't remember Tuesday, though"); the quarantine says "A NEURAL INFECTION IS SPREADING".
- **Built:**
  - **Charge level 3, the Victor rework** (player.js `elimTarget`, `startElim`, `stateElim`, `elimSlam`; anims.js `A.elimOver`, `A.ELIM_OVER`, `A.ELIM_SLAM`; GDD 3.2a): blink-in low cut (launch) → blink above, cut down → rising cut → blink, overhead held 0.5 s → slam (the one ink frame, a scorch, amber and flame eruption). Guarded → straight to the overhead. Nobody in reach → the beam. Setting: Settings → Combat → "Charge level 3: press each blink".
  - **Mercy kill:** a new body (kneel, bow, fall on the side, rest on the roof, rising motes after ~5 s), hats and accessories dimmed (`Figure.dimAccessories`); new sounds `mercyCut`, `mercyRelease`, `mercyFall`.
  - **Brutal kill:** red blood (`BLOOD`, `BLOOD_HI`, `BLOOD_POOL`; the floods and frames red too); a new tearing sound `brutalTear`.
  - **The empty wheel:** its last turn bites the stone (a 35 ms beat, a gold ring, a spark fountain, dust, a scorch, `Sound.wheelGround`).
  - **Small dive waves:** a new layer `Sound.waveRoll` (a crack, a ring, grit rolling outward), loudest at level 0, gone by the big waves.
  - **The Counter ladder** (hud.js): a line above the Weight count, the four Counters at their costs, the current one lit in its colour, the next one "· N MORE".
  - **Thunderclap pose:** the drawn pose is held through the lull and the landing (it used to stand up and drop again), then a 0.4 s rise after the sheath.
  - **Tuning:** enemy movement speed, parry window, charge speed, ability costs, heal per Weight; summons have no limit.
  - **Performance overlay** (hud.js `Perf`, F3 or Settings → HUD): FPS, average / p95 / worst frame, draw calls and triangles summed over all passes, geometries, textures, shaders, render scale, simulation steps.
  - **Cutscenes** (`js/cutscene.js`, GDD 12a): a shot list on one clock, posed figures, its own game state; the birth test in the Playground menu.
- **Found in the user's files:** a new note in TEST_FEEDBACK ("why can I move forward when charging a jump", QUESTIONS 114) and `THINGS_THE_ USER_WAS_WONDERING.md` (air versions of every Counter, CS-143; destructible environments, CS-121).
- **Designed, not built:** Clyde's guns (GDD 3.7a, QUESTIONS 109-112; RESEARCH "John Wick's gun-fu").
- **Checked** (harness, dojo, `__errs` empty; console errors trapped for the cutscene):
  - level 3: Automatic 82 damage (18 + 14 + 14 + 36), beats at 0 / 0.33 / 0.67 / 1.07 s, slam ~1.57 s, done 2.13 s; Press each with timed presses: the full chain (82); with none: stops after the first cut (18); guarded: straight to the overhead (36). A bug found and fixed: the general attack handler swallowed the presses meant for the combo;
  - the mercy body in contact sheets (kneel, bow, side, rest, motes); the hat glow fixed;
  - the Thunderclap: head height through a whole run (crouch 0.7 → drawn 0.97 held → sheath 0.83 → smooth rise to 1.59 over ~0.35 s);
  - the HUD ladder and the overlay captured (203 draw calls, 39k triangles, 60 FPS in the harness with five swordsmen);
  - the cutscene played through at 1280×720, reframed three times; the baby's view checked with a real screenshot (the CSS grey/upside-down layer doesn't show in canvas captures).
- **Not checked:** level 3's poses by eye (the harness camera lags the blinks); the brutal kill's look; any sound by ear; the new sliders beyond loading; phones; co-op (level 3 and the kills on a guest); the defence benchmark (the parry window is a multiplier at 1 by default, so nothing changes unless you move it).

## 2026-10-01 · Tombaugh; the reveal after the credits; level 3's setting

- **Asked:** "Tombaugh is good"; "how's making everyone go cookoo stopping the gate from being built?"; the reveal as a post-credits scene on the aliens' world ("Hypothesis confirmed; annihilation necessary"); "lets make that a setting" (level 3's chain); "what should we do next?"
- **Done:** the town is Tombaugh across the storyboard, PROJECT0, TIMELINE and Project_0's World.md (7836c62); "LOVE TOWN" stays as the faded sign over the old strip (LORE 45). The reveal written into the title screen: Vee's strike kills the priest; the next Continue warps to the aliens' world (LORE 46); the chapel's overlay flicker removed; investigators no longer find a body (nothing survives ground zero). Level 3 SETTLED with an Automatic / Press each setting (GDD 3.2a). The gate question answered with "the violence is the cover" (STORY v5 round 8; QUESTIONS 108).
- **Not done:** no code changed.

## 2026-10-01 · Storyboard round 7, Victor's level 3, GPT's reports

- **Asked:** a performance and fidelity pass ("I had GPT prepare some research for u, not sure how much of it is worth while"); level 3 as "a teleporting combo like this" (Victor's Heat Smash, a clip); 17 notes on the storyboard; image prompts for GPT; Nolan's research for dialogue.
- **The storyboard** (`Storyboard.md`), revised: no early assumption about their gear; a believable news caption ("31 DEAD. CAUSE UNDER INVESTIGATION."; Clyde: "Thirty-four. The feed's eleven minutes behind."); the priest preachy (the empty house of Matthew 12:43-45; "pray you're still your own"); the street-fight man horrified at himself, not blaming them; the regional key explained in the module scene as a question ladder ending "Every implant we ever sold"; no "hacking"; the tunnels as their shared childhood ("Never through."); the old honeymoon strip replacing the icy plains; Rafe's daughter; the chapel: the tower is the transmitter and the mesh hides it, the priest keeps pretending, Vee says nothing and charges, his face's overlay fails for one flicker.
- **Project_0 changed:** the aliens lie to outsiders and do anything for the whole (World.md, 290682b); PROJECT0.md and LORE 43 updated.
- **Victor's clip,** measured (12 fps contact sheets; fast, fast, hold, fast, hold, slam; a ghost per teleport) and researched (*Élimination Samouraï*); level 3 proposed in GDD 3.2a; CS-124 to READY.
- **GPT's three reports** filed in `docs/refs/` and checked against the code (IK clamps silently, contact inferred from the snap key, no interpolation between steps, no pre-warming: true; resolution cap: already done); RESEARCH sections for all three; the plan is CS-139.
- **`docs/VISUAL_PROMPTS.md`:** a style block and 12 prompts (the town map with a numbered legend, the Heart and chapel, the club, the garage, the Playground, the tunnels, the old strip, the port, the gate, the title, the ending); CS-140.
- **QUESTIONS 104-107:** the town's name, the chapel reveal, level 3's control, the perf pass's order.
- **Checked:** the claims in GPT's reports by reading the code; the clip by eye. **Not done:** no game code changed; level 3 not built.

## 2026-10-01 · One storyboard

- **Asked:** "Remove the whole AGreed, proposed bs, it's impossible to read, the whole reads like a git diff, I also don't like two different storyboard files, there's one that we keep updating end editing until we are satisfied".
- **Done:** `Storyboard.md` rewritten as the one living storyboard, start to finish, with no status tags: a one-paragraph spine, the clock, the people; the title; the montage; Chapter 1 the club (the gate line, Rafe on the street, the oath built); Chapters 2-4 as the timed script (Morning, The Clock, Inside the Heart); Chapter 5 Our Customers; Chapter 6 The Last Dance (Clyde turns at 00:17; the embrace); Chapter 7 The Oath (the untouched chapel, the priest who can't lie, the watchdog, the cut through the live brace); After (the remnants, the recorder, the war). `Storyboard_v2.md` deleted (git keeps draft 1 and draft 2). What I filled in is listed in QUESTIONS 103. AGENTS, BOARD and STORY point to the one file.
- **Memory:** no status tags in creative documents; one living document.
- **Not done:** no code changed.

## 2026-10-01 · The middle as a play-by-play with dialogue

- **Asked:** the gate as one line on the walk ("you reckon we could honeymoon on Mars someday?"); a real in-game clock; "why does this man have keys to begin with?"; "Vee does die in the blast yeah, I like it"; "Release script? What are u talking about?"; "I need a play by play ... Including dialogue?"
- **Written** (`Storyboard_v2.md`): the middle as a timed script, Day 2 06:02 to Day 3 13:00, waves at 17 past every sixth hour: the morning at home; the Playground (the oath tested; "It runs on your reactor, not your heartbeat"); the garage (Old Tobias's lost hour, a valid signature; Hal); the priest's questions; the street fight at 12:17; Hal leading the 18:17 wave; Clyde slotting the module ("If your eyes change colour, I'm hitting you with the pipe"); the signed update, the quarantine, "no anomaly"; Noor's drones through the roof at 00:17, the floor catch, the oath parrying while Vee is out cold; the chapel untouched; the reactor's outer works ("One cut through the wrong brace on the live ring... the whole town goes"); the icy Playground; the mesh ripple to trace the source; Rafe and the export log; the port, two tickets, Rafe turning at 12:17; "I'm fine."
- **Why Rafe had the key:** Pluto is 4-7 light-hours from Earth, so the maker keeps a regional signing key in a hardware module at the Pluto depot, and cheap implants never check revocation; he looked after it.
- **Agreed:** STORY v5 25-29; LORE 41-42 (Vee dies; nobody escapes Pluto); TIMELINE updated. QUESTIONS 97 answered; 101 (the release script, from draft 1) and 102 (the gate's two purposes) opened.
- **Not done:** no code changed.

## 2026-10-01 · The middle, drafted around anxiety

- **Asked:** the middle should feel anxious ("when am I gonna get hit next ... who's doing all this ... where did it all suddenly go so wrong"); Vee gets the reactor's power by A (she cuts it open); "feel free to draft the whole thing, I genuinely don't know what to do."
- **Drafted** (`Storyboard_v2.md`, "The middle, rebuilt", all PROPOSED): an anxiety engine (sleepers who don't know they're taken; waves on a schedule, a cron job; suspects that get worse each chapter: virus → hacker → the maker → a local seller → the aliens; no help coming: quarantine, "no anomaly"). Ch 2 Morning (the town pretends; the garage; the gate in talk; the priest's shelter; the first scheduled wave led by a reactor security officer); Ch 3 The clock (the schedule; Clyde slots the module; the key is real; the drone owner on the roof; the oath shown working); Ch 4 The Heart (hiding in the reactor's outer works where Vee knows the seams; Clyde teaches her to trace the broadcast; the seller sold the key for two tickets off Pluto; the release script; the icy Playground; Clyde's tells). A table of what it sets up for the ending; a seed: no wave ever hits the chapel.
- **Agreed:** STORY v5 22-24; QUESTIONS 98-99 answered, 100 opened; 97 (Vee's death) still open.
- **Not done:** no code changed.

## 2026-10-01 · Story round 6: Vee's death, the middle scrapped, the reactor

- **Asked:** "maybe Vee doesn't reach earth, maybe she dies in the explosion..."; "I more or less wanna do the whole thing from scratch again, I hate all of it"; "Idk how Vee gets a hold of the reactor's entire power supply."
- **Recorded:** STORY v5 round 6; draft 2's middle marked scrapped; QUESTIONS 97-99. Forsmark (Chernobyl's detection in Sweden) checked as a real precedent for the truth getting out without a witness.
- **Not done:** nothing decided; no code changed.

## 2026-10-01 · Storyboard draft 2 and the timeline

- **Asked:** "The pluto sabotage is buying time. B is shit ... feel free to fix inconsistencies like mm and reactor position in Project_0. Then let's try to rewrite the storyboard again with our newly developed plotlines, as well as a general timeline of all the events from counter stance to Project_0."
- **Project_0's repo fixed** (e31fbf5, pushed): "Caribbean"/"carabiean" → Cambrian (4 places, checked word by word); a mountain-mass black hole is far smaller than a nucleus, not millimetre-scale; Pluto's plant as the exception to plants far from people; personal power. PROJECT0.md updated and logged in §10.
- **`Storyboard_v2.md`** (repo root; draft 1 untouched): every section of draft 1, updated with the agreed decisions, each beat tagged AGREED, PROPOSED or OPEN, and a list of what's still open.
- **`docs/TIMELINE.md`:** from Pluto's settling to Project_0's end, each line sourced (agreed, Project_0, proposed, open).
- **Agreed:** STORY v5 19-21. QUESTIONS 93 and 95 answered; 96 opened.
- **Not done:** no code changed.

## 2026-10-01 · Story round 5: power, and the reactor at the heart of Love Town

- **Asked:** why anyone bought the keys, and why an alien who only watched would justify half a planet ("might as well not have alien on the planet"); then "Yeah oke, I am happy with the split, it makes sense. Put the reactor in the center of LoveTown, like Nibelheim's reactor tragedy, it's their big shining heart of the whole planet. Something that's celebrated and looked up upon. It powers everything."
- **Agreed:** the power split (PROJECT0 §2, logged in §10; STORY v5 17; LORE 39) and the reactor in the centre of Love Town (STORY v5 18; LORE 40).
- **Offered:** a chain for the keys and the alien, modelled on Stuxnet (STORY v5 round 5; QUESTIONS 95). **Raised:** Project_0's rule that plants are built far from people (QUESTIONS 93); the reactor's name (94).
- **Not done:** no code changed.

## 2026-10-01 · Story round 4: the user's taste; the ending's energy; an alien who is there

- **Asked:** the user's favourite stories and why (STORY v5 "What the user loves"); "stop tryna copy Isayama into everything"; the hive isn't relatable; Project_0's contradictions to fix; no aliens on Pluto "doesn't work the ending I have in mind"; real engineering lingo between characters; "we frame it as love moving the corpse but the reality is in fact dead man's switch"; the half-planet "isn't sacred ... but it's a sick concept that I'd like to pull off".
- **Agreed:** STORY v5 13-16, LORE 36-38.
- **Worked out:** the energy (Pluto's binding energy ~5.7 × 10²⁷ J; a suit's fusion fuel ~3 × 10¹⁴ J/kg; a Project_0 plant black hole ~9 × 10²⁷ J); Project_0's Ramblings already make a black-hole plant disaster the war's trigger. Offered: the ending as the plant opened with the stolen keys; the alien as "the witness" or "the buyer"; fixes for Project_0's alien contradictions (QUESTIONS 91-92; PROJECT0 §9 items 8-9).
- **Memory:** the user's story taste; references are standards, not templates.
- **Not done:** nothing decided; no code changed.

## 2026-10-01 · Story round 3: challenge everything

- **Asked:** "I like some concepts, a human selling access keys to the aliens is great and very realistic, also I want to use code analogies so that it all makes sense, public keys, private keys, remote connections, all the lingo and concept must make sense." "The whole love outweighs a planet is not me, don't like it. The reason I like Yoko Taro and Hajime Isayama's writing so much is because it's brutally real, no fantasy or arbitrary concept can just override the cruelty of reality." "Not a fan of them targeting our couple either, they are just any other folk on the town, they shouldn't get special attention." "Is the idea of a hive even good? I want you to challenge everything I have written, maybe aliens aren't a good idea to begin with."
- **Agreed** (STORY v5 Agreed 9-12, LORE 32-35): a human sold the keys; real code analogies; individualism against the collective; brutal realism, not "love outweighs a planet"; the couple isn't targeted.
- **Challenged** (STORY v5 round 3): the hive as an enemy; Project_0's aliens' contradictions; the aliens adding nothing on Pluto that humans don't already do; the half-planet ending's physics; "the last one was intended"; the release script; the oath. Three directions for the aliens (QUESTIONS 89) and the ending's scale (90). The hack laid out in real security terms.
- **RESEARCH:** "Brutal realism: how Yoko Taro and Hajime Isayama write".
- **Not done:** nothing decided; no code changed. The PC cleanup prompt was given to the user to run there.

## 2026-10-01 · One project; the songs taken off the live site; the year; round 2 on the alien

- **Asked:** "there's a severe naming problem ... the current repository is the main one and all other versions are stale ... I'd love for u to clean that shit up, across the board and all sessions, have this all under one unified project". Also: the year, the suicide, and why the alien was on Pluto.
- **Found and fixed: the songs were public.** My commits of 2026-10-01 used `git add -A` and swept `music/` (Absolute Rage, I'll Never Stop Loving You, Death Warrant, Love Theme) into git; `.vercelignore` didn't cover it, so counterstance.vercel.app served them. `music/`, `*.mp3` and `*.wav` are now ignored by Vercel; checked: 404 within about 20 s of the push, the game still 200. **Not fixed:** older per-deploy Vercel URLs still hold them (needs the Vercel connector signed in, or the dashboard). The songs are still in the private repo's history. AGENTS §7 now forbids `git add -A`.
- **One name, one project:** README ("Counterstance", not "Counterstance 3D"; the old iterations retired), BOARD ("One project": the repo, the folder name on every machine, what's retired), the page's label, and the build is now `dist/counterstance.html` (was `counterstance3d.html`). June's two movement design docs moved from Downloads into `docs/refs/older-iterations/`; the two old single-file builds and a duplicate of the GPT research went to the Trash. The two Counterstance Code sessions on this Mac are in a sidebar group "Counterstance", titled "Counterstance · story & playtests" and "Counterstance · trailer".
- **Not reachable from here:** the PC's folders, other GitHub repos and Vercel projects (listed for the user to retire).
- **Story:** the year is about 7755 (QUESTIONS 86, LORE 31); the suicide is for the user to look into; round 2 on the alien (STORY v5): A "One body", B "The watcher", C the hive's test.
- **Checked:** `node tools/build.mjs` (1040 KB, 27 scripts); `node --check tools/build.mjs`. No game code changed.

## 2026-10-01 · The 10-01 playtest sorted; story round 1 answered; Project_0's PC drafts read

- **Asked:** "I have further tested the game as much as I could in current circumstances, feedback in the same doc as last time." Then answers to the story questions (below).
- **The playtest, sorted** (`TEST_FEEDBACK.md`):
  - **Approved, to DONE:** Counter kills falling apart in the shot ("beautiful and perfect"), the Star ("I like just nuking the whole battle field"), a blow breaking a Counter mid-charge, the brutal kill, the mercy kill as one cut, the smaller dive wave, the tuning sliders, charge colours, the Dynamic Island layout. The grapple's late stall release is accepted as is.
  - **New cards:** CS-127 UI revamp; CS-128 more tuning and unlimited summons; CS-129 the Counter ladder on the parry bar; CS-130 the Thunderclap pose's ups and downs; CS-131 the mercy body turning 180° and sinking (bug); CS-132 red blood and new kill sounds; CS-133 prettier light shafts; CS-134 an ending for the empty wheel; CS-135 sound for the small dive waves; CS-136 a DMC-style grade instead of Resonance; CS-137 the catch cut like Levi in Imai's S3 cut; CS-138 a lore pass on the samurai language. CS-121 (destruction) is now asked for "really really really badly".
  - TO_TEST keeps only what's left (the spin cut at speed, landings, on-twos, five never-mentioned items, co-op); TESTED.md has the verdicts.
- **The story, round 1 answered** (STORY v5 Agreed 2-7, LORE 26-30): the falls are deliberate; the montage stays on the two of them; picking Vee plays the same montage until they meet; the duel's embrace kill (echoed by Project_0's prologue); Vee's shot starts the war; the aliens' weapon is the truth. Open: why the alien was on Pluto (three ideas), the year (QUESTIONS 86-88).
- **RESEARCH:** "Truth that doesn't care: Chernobyl and Orb, for the priest".
- **Project_0:** the PC's drafts pulled (b108230) and read: combat mode red, hacked blue, private keys; the scripted opening. PROJECT0.md updated; the typo fixed in the canon (Cambrian), logged in its §10; the NieR-style ending direction recorded.
- **Not done:** no code changed; none of the new cards built.

## 2026-10-01 · Project_0 brought in whole

- **Asked:** "let's fully drag Project_0 into this, you have access to it yes? I want you to bring that entire plotline with us, so that we can never contradict it, and if need be modify Project_0 as well, as it's not exactly perfect and much like this story board is also another one of my mind ramblings commited inside Git."
- **Checked first:** both GitHub repos are private (404 to anyone not logged in); the live site never serves `docs/`. The Mac's Project_0 copy matches GitHub (be68aab).
- **docs/PROJECT0.md is now Project_0's canon:** the whole thing in a paragraph; the world (all of World.md); the timeline; the plot (the 7765 opening scene by scene, Acts I-III, the reveal, the twist, the epilogue, and the versions the draft leaves open); the characters; tone and craft; the rules Counterstance must respect (now with plot-level ones); where Counterstance sits and four echoes between the two stories; seven loose ends inside Project_0; and a log for changes we make to it.
- **Left out:** Project_0's README (personal details), PLAN.md (personal plans), the website and the Unity project.
- **Rules changed to match:** AGENTS 14 and board rule 12 (the twist now lives in PROJECT0.md; the game still never shows it; take the file out before the repo is ever made public or shared). The story memory updated.
- **Corrected:** the old notes said combat-mode eyes glow red; Project_0 gives no colour.
- **Not done:** the Project_0 repo itself is untouched.

## 2026-10-01 · The story, together; TO_TEST trimmed

- **Asked:** "Remove items from TO_TEST or maybe put them somewhere else that have been already tested, I don't wanna waste time. Why did u just write proposal on the story, I asked you to help me understand what's going wrong and rewrite with me ... I thought it'd be cool yeah if the girl had the swords and the guy has guns ... rewrite the whole thing with you, one section at a time, back and forth ... it also especially needs to fit into Project_0's rules and boundaries."
- **TO_TEST:** from ~200 lines to 51: the 09-29 fixes and the tuning panel; one line each for the 9 things never mentioned in feedback (CS-126); co-op only; what you parked. Everything played moved to **docs/TESTED.md**, with a table of your verdicts and the old list kept below it. BOARD's TO TEST column matches.
- **Checked by me instead of you:** `counterstance.vercel.app/docs/PROJECT0.md` returns 404; no 斬 left in the code (only a comment saying it's gone).
- **The story:** v4 is set aside (kept as a pile of ideas). **STORY v5** is the co-written version: Agreed (Vee swords, Clyde guns; LORE 25), the eight sections with a status each, and round 1 (the montage) as ideas, not decisions. QUESTIONS 82, 84, 85 withdrawn; 83 answered.
- **Project_0:** its `Docs/World.md` read; **PROJECT0.md "Rules the Counterstance story must respect"** lists the world rules that bind the story (the implant before birth, knowledge by 10, combat mode, only the head is fatal, fusion reactors in suits, warp at the edge, AI government, aliens who can't lie and feel nothing, religion, VR overlays, unplugging). World facts only; Project_0's plot stays out of the repo.
- **Not checked:** nothing played; no code changed.

## 2026-10-01 · Story v4 proposed: the storyboard written through

- **Asked:** "I have written broad-strokes of the main story (Storyboard.md) ... Iam not very happy with the story writing, and need your extensive help in putting together something worth while. Where do we stand right now? Where to next? How are we feeling?"
- **STORY.md v4 (PROPOSED; `Storyboard.md` untouched):**
  - **Four threads already in the draft, made deliberate:** he falls and she catches him (first steps, 18-19, a new catch in the roof fight; at the duel she can't; in the chapel his body catches her); the dance (motor functions off at the club explains why the taking starts there and why putting the suits back on saved them; the club's chorus returns in the duel); the bell (the wedding's chapel bell is the broadcast's rhythm, which is how Vee finds the chapel); what they built (the cheap implants, their drones and what they taught the priest are turned on them; the oath, the one thing never shared, is what beats him: "That one's ours").
  - **The middle as one chain:** the garage teaches the priest that their cheap implants "just trust the broadcast" → the Handler's module is bait → with the console smashed, Clyde plugs it into himself → that ping brings their own drones through the roof → it gives the reveal and the power, and it takes him.
  - **Chapters 0-8 with rough lengths (~4 h), a recurring cast** (the priest, the Courier, the drone man, the old couple, the Handler), the six v3 conflicts each given a suggestion plus a seventh (the "small black hole" vs LORE 22's reactor), a co-op duel where Clyde's player fights the hack from inside with the birth scene's controls, a sample garage scene, and four rules of thumb for the script.
- **QUESTIONS 82-85** (v4 overall, weapons, the co-op duel and the alternate ending, the cast's names). GDD 13 points to v4.
- **Feedback carded:** the two lines added to `TEST_FEEDBACK.md` after the 09-30 pass: CS-124 (charged ground attacks, level 3 as Victor's Heat Rush; waiting on the user's video) and CS-125 (research Bruno Simon, Three.js Journey and WebGPU).
- **Checked:** docs only; no code changed, so no harness run and no rebuild. **Not done:** the Bruno Simon / WebGPU research itself (carded, not started); the Heat Rush research waits for the video.
