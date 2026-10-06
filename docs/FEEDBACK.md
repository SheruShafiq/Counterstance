# Feedback ledger

Every line the user writes in `TEST_FEEDBACK.md` (and `THINGS_THE_ USER_WAS_WONDERING.md`) lands here with where it went, so nothing is silently dropped (AGENTS §2: "Address every item"). `node dev/tools/feedback.mjs` lists any line of `TEST_FEEDBACK.md` that isn't here yet (and `node dev/check.mjs` warns about it). Newest batch first. The user's words are quoted exactly; a status is one of **built** (and where), **approved** (nothing to do), **open** (the card), **question** (QUESTIONS #), **noted** (no action, and why).

Batches before the 10-01 playtest were sorted straight onto the board at the time (BOARD session log, 2026-09-30 and 2026-10-01); `node dev/tools/feedback.mjs --history` lists their lines for an audit.

## 2026-10-07 (in chat): the designs done; Clyde from scratch

| # | The user | Status |
|---|---|---|
| FB-261 | "I like the display on Clyde's arm alot, the console, just wish it was a little bigger and more obvious to see, other than that." | **built** the deck is his (the bracer and holo went): 11 cm long and 5 across its top (it was 8 and 3.7), the glass lit between the marks so far off it reads as a panel of light, the marks bolder, turned a little back toward the play camera |
| FB-262 | "That would be it for our design pass I think." | **approved** Clyde's final design (BOARD §5); both designs done: CS-208 and CS-220 closed; the old switches the pass left (the old outfits, the tube suits, Clyde's old bodies) to be removed |
| FB-263 | "Now I want to begin on animations... Clyde needs to be redone on pretty much all levels, but should we figure out a gameplay loop for him first? I wanna rethink him from scratch, get all his mechanics figured out from scratch." | **discussing** CS-222: yes, the loop first (animated before it, his moves would be cut or retimed); then a greybox played, then his animations; meanwhile CS-207 starts on the movement and Vee. Directions and questions put to the user |

## 2026-10-06, night (in chat): the clothes

| # | The user | Status |
|---|---|---|
| FB-253 | "His arm console doesn't look great, neither" | **options** CS-220: why (a flat card stood off the arm, a grey screen); Try options → Clyde → Console: deck (the default: a wrist computer curved to the forearm, a live screen, the ring filling with the Weight, his log scrolling), bracer (a slim plate, one slit of light), holo (an emitter on the wrist, a panel of light over the forearm) |
| FB-254 | "his straps on pants are great but maybe one too many, don't bother with pockets" | **built** CS-220: the pockets gone; the long strap from his right hip gone (two a leg, each out from under a small tab now there's no pocket to hang from); the Trousers row settled (cargo is his; plain and none went) |
| FB-255 | "also his leg wraps knot shot be at the bottom end of his straps, like next to his ankles" | **built** CS-220: a knot over each outer ankle bone, 12 cm up, two wide ends, short (10 and 7.5 cm) so they hang clear of the floor (at the very bottom they splayed on it behind the heel); the Wrap ends row settled |
| FB-256 | "and I need something similar on his arms as well, as arm wraps." | **built** CS-220: a knot on the outside of each wrist, two ends (15 and 11 cm), in place of the thin single ends |
| FB-257 | "And also if possible like current lines in in neck going into his chest or something, and not like shaky rounded lines, like tech patterns, you know what I mean?" | **built** CS-220: why they wavered (each drawn round the body by its angle, so over the chest's curve it bent); his now drawn flat on his bind pose: a circuit's traces down the neck, 45° over the collarbones into the chest, ending in pads; up the spine from the core; the light runs from the core round to the chest. Two options (circuit, seams) until FB-260. Vee's lines untouched (final) |
| FB-258 | "(small note for future, Iam playing overwatch and I love Sojourns boosted slide in air and on ground, I really want it badly in my actual gameplay for Clyde too)" | **noted** CS-222 (his combat, after the designs); researched (RESEARCH.md): a ground slide on a cooldown that jumps out into a leap, two charges since June 2026 with the jump going long; his own move beside the approved Apex slide, not in place of it |
| FB-259 | "Also side note, if some future LLM release is giga smart to pull it off, I wish Vee looked exactly like Overwatch's Shion and Clyde looked like Hanzo. I love their designs for these two characters." | **noted** CS-223 (parked, a future model); researched (RESEARCH.md). Challenged: exactly is Blizzard's characters in a public game, and Vee is final; take what makes them work (Shion's light through her mechanical seams, Hanzo's asymmetry and one signature piece), not the designs |
| FB-260 | "WOW I just saw Clyde's pattern popup in my viewer, ITS SO GOOD! SO are his pants! GREAT WORK!" | **approved** his circuit lines and his trousers (BOARD §5); the seams option removed |
| FB-248 | "I am happy to announce that Vee as of now is perfected, and hopefully won't need huge reworks in the future. This is it, this is our final design." · "And mark Vee as completed for now." | **approved** her final design (BOARD §5); her Try options removed (the other hair styles, the old legs, her clothes switch) |
| FB-249 | "I want smol things in the future like her core dynamically lighting or reacting based off of attacks or weight count etc, but as base design, this is perfect." | **open** CS-221, after the designs |
| FB-250 | "Clyde is pretty good too, his pants just look a little too fluff, like too much, and or like too wide I don't know, I don't know how to describe it, but it doesnt look as stylish as I was hoping for, like he looked better naked... I like his leg wraps alot, all be it the stray straps, like the leftover flying ribbon thingies of his leg wraps seem misplaced and also a little too thin. But yeah give me some suggestions what to do with him..." | **options** CS-220: why (the balloons made his V a bowling pin, as wide at the knees as the shoulders; the ends hung edge-on behind the calf); Try options → Clyde → Trousers and Wrap ends |
| FB-251 | "I think the next big jobs after this is to redo anims, and rework Clyde's combat from ground up. But that's after we have the designs completed." | **noted** CS-207 (the animations), CS-222 (his combat), after the designs |
| FB-252 | (eight references: techwear cargo joggers) "Here's some pants inspirations I had in mind, just the pants though not the socks or the shoes, the leg wraps and current feet stay as is" | **built** Trousers → cargo, the default: roomy seat and thigh, tapering, stacked over the wraps, bellows pockets on the thighs, webbing straps with clips (one from his right hip); in the dark only shapes read, so no zips, mesh or lettering |
| FB-241 | "Alright I think the models are officially good enough, lets put some clothes and accessories on them, I am sure you can find some notes with regards to the ideas I have." | **building** CS-220 from GDD 16.1 (agreed 10-06): challenged first (the wraps would cover his approved hands; black cloth on the black suit needs its own edge; her old waistband sat where the core goes; the 10-04 trousers never flowed in motion); ideas from the story offered (his console, the implants behind the ear, her katana) |
| FB-242 | (picked) Clyde's hand wraps: "forearms, al the way to wrists, not the hands" | **built** wraps from below the elbow to the wrist, the hands untouched, an end loose at each wrist |
| FB-243 | (picked) Vee's trousers: "Floor-length wide" | **built** her wide trousers to the floor on the new body (one cut, no options) |
| FB-244 | (picked) "their core at the lower back like we discussed as well and small little data lines, razer thin streaks here and there across the body for a stylish look." · "Vee's katana" · "Clyde's console" | **built** CS-220 stage 2: the cores just above the waistbands, the data lines drawn into the suits (two whites, brighter with the Weight, out with every parry), his console on his left forearm, her katana (CS-180); the implants behind the ear not picked |
| FB-245 | "Her trousers are too flowy I think, everytime she walks they bounce around so much I can see her whole leg, also I think her butt is too exxagerated? Unlike a human's butt that gets like flattened a little by their pants and more defined and attractive since it's so soft, our Vee's 3D butt is hard and when the pants go over it, from the side prespective especially it looks even more bizzare." (mid-pass) | **done** found: the leg hung straight from the thigh at a walk, so the shin swung out through it, and the cloth could go 34 cm off its shape; now it follows the leg from a walk, held closer. Her glutes pressed flatter under the trousers (VEE_DRESSED), the fabric bridging between them |
| FB-246 | "okay yeah much better, they don't flow like crazy but her ass is still INSANE, it needs to match the rest of her physicuqe, tone her hip down by like at least 35%. also the pants need to come up a little higher, they feel like they are hanging to her buttcrack..." (mid-pass) | **done** on the body itself (the bare suit too): measured, her hips 38 cm across on an 18 cm waist (2.1 times, image 20's extreme); now 31 cm (the curve over the waist 37% less: the hip joints 2.3 cm in each side, the thighs' tops narrower, the hips' rows), the seat 25 → 21 cm deep from the side; the trousers' rise 7 cm higher, a shallow dip behind |
| FB-247 | "Clyde's trousers are also looking great, but once again are waay to reactive when in motion, when idle they look so good, so did Vee's but in motion its too much." (mid-pass) | **done** the cloth loses its swing fast now (damping, cloth.damp), less air and flap, held closer, both heroes; the idle untouched |

## 2026-10-06, night (in chat, after the viewer and the hair)

| # | The user | Status |
|---|---|---|
| FB-227 | "I love it, the models are looking so good, I also love Vee's hair, awesome work! We can still do better though, I believe in you!" | **approved** the direction; which hair "Vee's hair" means: asked (the blade tail assumed) |
| FB-228 | "You are allowed to use the design sheets or the original images, endlessly for however long you need." (20 images, 14 new: Alien X's official art and the show, the female Celestialsapien from the show, fan art) | **noted** saved in dev/refs/alienx (`official-*`, `show-*`, `fan-*`, `ai-*`) |
| FB-229 | "The jaw needs imrpvoement on both characters" | **done, round 1** in clay both were a boot from the side (a flat shelf under the jaw, the chin a corner); now the jawline climbs from a rounded chin (Clyde: broad, a little square; Vee: fine) (dev/scenarios/jaw-lab.js) |
| FB-230 | "the butt and boobs on Vee are not quite right yet" | **done, round 1** found: the bust a cone, the glutes a wedge (a bustle) from the side: the old glute lobes ran under the new ones, twice the glutes, and the hip had 6 rings to draw them; now round forms (VEE_FORM), the small of the back hollowed, 12 rings across each hip; compared against both design sheets (dev/scenarios/torso-lab.js) |
| FB-231 | "her hairstyle is great but needs further imrpovement." | **done, round 1** (the blade tail, FB-239): the scalp a sleek thin cap with fine comb lines to the tie (it was plates, grooves and a ledge at the hairline: a helmet in clay); the arc one smooth curve (twice the points along each lock); the face locks flat ribbons, not wires; the shape and the lift kept |
| FB-232 | "Clyde's frame remains still too wide" | **done, round 1** measured: shoulders 37.7% of his height (the pair sheet's front view 34%, its back 31.6%); now 35.3%: the frame 13% narrower than the approved body at the shoulders all told, the deltoids' caps slimmer at the side, the upper arms 5% slimmer (they read as pads) |
| FB-233 | "but hsi hands, general shape and feet are looking INSANELY good. Love em." | **approved** Clyde's hands, general shape and feet (BOARD §5) |
| FB-234 | "Keep itterating, keep reviewing, every angle as zoomed in as possible, be the judge, be critical, be creative!" | **noted** the way of working for this pass |
| FB-235 | "Iam looking at the model as you are working, Vee's and I think the biggest thing missing for her to make her face look right is a slightly thicker neck/throat, It's WAY too thin." (mid-pass) | **done** 6 → 8.8 cm, the throat as full as the nape; the turtleneck block under it gone |
| FB-236 | "Now her neck+body suit is a bit too long, like distance of her head to her torso" (mid-pass) | **done** her head seated 2 cm lower on the neck (the rig unchanged, so every pose is the same pose) |
| FB-237 | "All good, also her neck still feels too tall, the distance between her head and torso vs the provided design sheet, doesn't match" (mid-pass) | **done** measured against the pair sheet's front view (dev/scenarios/proportions.js) and matched: her head 4.4 cm lower than this morning in all; the sheet's head is also ~15% bigger against her height (7.3 heads, hers 8.55): asked, not changed |
| FB-238 | "why does clyde have middle boobs" / "from the sides he looks fine but from front and back he has two fat boobs right next to each of his bicep" (mid-pass) | **fixed** tonight's narrowing faded in from mid-chest up, so the lats kept their width, wider than the chest above: a lump beside each bicep; now narrowed from the lats up, a steady V (and his pecs a plate, not two mounds, while looking) |
| FB-239 | "also where are Vee's hair that I liked?? Why's she back to a basic pony tail??" (mid-pass) | **answered** nothing was removed: a pick is saved in the browser, my renders run with none, so they showed the default ponytail; the user picked the blade tail, now her default everywhere |
| FB-240 | "Also why do you keep testing things in the vercel deployment? Test it local my guy" / "I meant your browser tab in the Claude harness it keeps opening counterstance's vercel url" (mid-pass) | **done** the pane's local server couldn't start (Xcode's python3 can't read ~/Documents); `dev/serve.mjs` (Node) and the launch config `counterstance-node`; the pane on http://localhost:8765 since (the Documents prompt allowed); memory and docs/guide/testing.md |

## 2026-10-06, evening (in chat, after the side-view pass)

| # | The user | Status |
|---|---|---|
| FB-219 | "Okay we are getting very close to perfection, the jawline on Clyde still looks a bit too extreme, but the model itself is great." | **done** the jaw's angle narrower and rounder, the chin a little less forward (dev/shots/onion_clyde_head.png) |
| FB-220 | "I think Clyde is more or less perfect, his neck and shoulders are bit too extreme. But Iam happy with his hair and the rest of him." | **done** the neck 14 cm wide (was 16, wider than his 12 cm jaw: the head sat on a cone) and 13.5 deep (was 15), the trapezius ~26° (was 33°) leaving it lower; his 5%-narrower frame kept (it answers the handoff's question) |
| FB-221 | "Ears on, ridge on." | **done** settled: the ears and the ridge built in, both rows gone from Try options |
| FB-222 | "I wish there was some kinda model viewer where I could play around and view models from all angles." | **built** title → Model viewer (also pause, and counterstance.vercel.app/#viewer): the real hero posed by the game, drag round, pinch or scroll in, turnaround / idle / walk / run / sprint / rush / jump, slowed or held, a grey sheet with lines a head apart, the silhouette, a picture from the device beside or over the model, the body options; check `viewer` |
| FB-223 | "As for Vee her feet are much better, but for some reason, some part of them is a flat line, and is also highlighted which is why from the sides it looks like she's walking with flat feet." | **fixed** a bug: her right foot (and Clyde's) was drawn inside out, so from the side you saw the inside of its sole, lit; check `feetOut`. Also found: the feet never tip (they stay level all through a stride): flagged, not changed |
| FB-224 | "Her heel is also a little too fat, I think it's called Calcaneus??? That's too fat." | **done** the heel 1.2 cm shorter behind the Achilles (3.6 → 2.4 cm past it) and narrower; the arch higher, the outer edge lifted (`VEE_SOCK`) |
| FB-225 | "I like the pony tail the most on her but that's only because it's the one that looks the most normal... I need something cooler for her." | **built** the ponytail the default; the loose hair and the braid gone; three new to try (pause → Try options → Vee → Hair, or the model viewer): a blade tail (tied high, arcing over, staggered points, two face locks), a sharp bob (to the jaw, the neck bare, two long front locks), swept to one side (one side short, the other long over the shoulder). Fixed on the way: hair stood 1.7 cm off her temples (it collided with a ball, her head is 14% narrower) |
| FB-226 | "I asked multiple AI models to help you understand the design better, and have more angles to compare against. I don't know how useful it is, but I figured it might help looking at the design from multiple angles to compare against." (six images; two are the same) | **noted** saved in dev/refs/alienx (`ai-*`); what they're good for and not: RESEARCH "The heroes from Alien X" |

## 2026-10-06 (in chat, the heroes' designs)

| # | The user | Status |
|---|---|---|
| FB-183 | "I don't like any of Clyde's designs, we need to do something new, he needs to look like how he's presented in the story, same for Vee to be honest... neither of their attires, look and feel match whatever Humanity is upto in the Seven thousandth era." | **pitched** directions from the canon (QUESTIONS 150, CS-208) |
| FB-184 | "Lets go with (a), we are not gonna divulge into VR aspects just yet, maybe a stray piece of dialogue somewhere, I don't think we have the kinda horse power to pull off two layered world, with a normal top layer and a broken under layer..." | **paused** challenged before building (chat, 2026-10-06) |
| FB-185 | "I need you to do better, when I say something, don't just go with it, challenge me, cross examine my choices. You are not some ultra powerful coding slave, I want you to be my second brain, who's also way better than me at coding." | **noted** a working rule (memory: challenge-the-user) |
| FB-186 | "body suit, sleek bodies, very obviously, attractive male and female sleek designs, with than some kinda stylish pieces of clothing on top to retain the flowiness, cuz current Vee's clothes REALLY sell the animation ... random little lights on the body suit ... a very obvious reactor like core in their chest or back ... little implants" (brainstorm) | **agreed** after review (GDD 16.1) |
| FB-187 | "glowing streaks, like cable linnig but like razer thin lines ... core at the back? What makes more scientific and biological sense? ... two different shades of white ... Her trousers can survive ... her current goggles ... make no fucking sense ... give Clyde big baggy pants ... long cloth ribbons ... bandaged hands ... Vee could have long beautiful hair, and a very thing piece of little clothe wrapped around her neck with two stray ends" | **agreed** (GDD 16.1): the core at the lumbar spine; the hair a high ponytail (it would hide the core) |
| FB-188 | "Limit the current to their body suits, they both wear full latex like body suits ... I am fine with you with going type c for Clyde's body type, but what's in the image looks god awful, we are gonna need to do a much finer design job ... we are not putting her scarf back, more like a thin ribbbon ... full black ... Gogetas very high leg wraps, nothing else" | **building** the bodies first (GDD 16.1) |
| FB-189 | "Vee's thighs are a bit much, and Clyde just looks like a robot... I found some incredible refrences for both of them for you" (six images: Ben 10's Alien X and the female Celestialsapien) | **building** (RESEARCH, "The heroes from Alien X"; GDD 16.1) |
| FB-190 | "Much better, but I also deeply hate Clyde's hair... I want you to pretty much itterating endlessly until you can recreate that alien X look one for one, and no that doesnt mean those white outlines, it's the body shape and design." | **building** a measured loop (`body-match.js`) with judges; hair as options |
| FB-191 | "Juvenile affection plays during the opening cutscene." (THINGS_THE_ USER_WAS_WONDERING.md; the song is in music/, never committed or served) | **noted** for the opening montage (CS-030) |
| FB-192 | "Once and if we manage to nail the model... I really hope we can learn some way we can re use that formula or way of working, to hopefully not burn this many tokens and effort next time." | **planned** in chat: references first, a number before eyes, the body as data, the recipe as a project skill |
| FB-193 | "No for now the most expansive (not expensive), is the idea, I want the agent to have free hand, and do as perfect of a job as possible ... once we have it figured out, then we do a efficiency pass, learn from the process and make it as efficient as possible. And then attempt a third character with the new approach" | **built** the relaunched loop (free hand on the technique, a round log, a distilled recipe); the third character: the priest suggested |
| FB-194 | "Iam not pleased with how many times I have to specify that my messages aren't orders. If I say anything to you, I expect you to question me or help me reach an idea ... you used to be so critical and had such creative ideas, the deeper we are getting into the project the more it's lacking for me..." | **noted** (memory); rewriting AGENTS §2's framing asked, not done |
| FB-195 | "Looking great, great progress, the. face and feet shape need some work but otherwise loooking great!" (Clyde after the overnight rounds) | **approved** the direction; face and feet next (chat, 2026-10-06) |
| FB-196 | "Yeah no genuinely fuck that hair, we desperately need something else" | **built** four new cuts as options (Try options → "Clyde's hair") (chat, 2026-10-06) |
| FB-197 | "We can skip the ears if it helps" | **built** as an option ("Clyde's ears" B) |
| FB-198 | "What if we give the chin some kind outline?" | **built** two versions as options ("Clyde's chin": a lit line, a rim-only ridge); flagged: a lit line is close to the reference's white outlines the user ruled out, and light outside the suit |
| FB-199 | "For the feet, let me test them and the rest of the model in gameplay quickly, then lets see what stands out the most" | **waiting** on the user's play |
| FB-200 | "start with Vee too, I noticed that the run was hanging waiting on me for some basic permissions this morning despite me having enabled bypass permission ... lets do focused runs from now on instead of multi agents, that way I can also keep an active eye on what you are upto" | **done** Vee's shoulders, neck and hair; focused single-agent passes from now (memory, lessons) |
| FB-201 | "For Clyde I love his C silhouette the most because of those hair strands sticking out but overall A is his best hair." | **built** F: A with C's strands (Try options → "Clyde's hair"); questioned: A was "genuinely fuck that hair" this morning (chat, 2026-10-06) |
| FB-202 | "Vee's figure is starting to come together but still looks no where near as sleek as the original design reference. I'll get you more reference to compare from multiple angles and perspectives...." (14 images) | **built** measured against image 20 and reshaped; heels and longer legs as options |
| FB-203 | "Heels are fully optional man, none of my old requests really matter until we get the bodies right, and we'll come up with something new as we go, forget every existing feature or choice, we have a sharp goal right now, which is to get the bodies right, nothing else matters." | **noted** the phase's rule (GDD 16.1, memory); heels on by default (chat, 2026-10-06) |
| FB-204 | "I tested Clyde's body in game, and it looks INCREDIBLE compared to everything so far" | **approved** his suit body (BOARD §5) |
| FB-205 | "try options are confusing as hell I have no idea what am turning off or on" | **fixed** the page cut to the body parts, by hero, in words, each row saying what's on; picks reset once |
| FB-206 | "I can't test a thing about Vee's body because all her clothes are still on." | **fixed** the suits are the default for both heroes |
| FB-207 | "What's that weird translucent, white block I keep seeing on both characters everytime I move the camera even the slightest bit...? It's really annoying." | **fixed** the body blur drew copies when only the camera moved, sized for the old clothes; check `blurOrbit` (chat, 2026-10-06) |
| FB-208 | "Whatever that blur implementation is, it's terrible remove it" | **done** the body and blade blur removed, its settings too (GDD 16.2) (chat, 2026-10-06) |
| FB-209 | "also Vee has two swords it feels?" | **fixed, most likely** the blur's ghost copy of the blade; gone with it (she carries one katana; the scabbard shows only in the iai stances) |
| FB-210 | "Vee's body looks soo good! Some small polishes are needed of course but her body looks AWESOME! We are so close to perfection!" | **approved** (BOARD §5) |
| FB-211 | "Her feet flat look better, but I can tell that you only tried to optimise her feet matching the refrence from one perspective ... it's like little paper boats for feet ... the Alien X female designs essentially just have human shaped sleek fleet without toes. Like how beautiful feet would look in perfect socks or latex" | **done** the heels removed; human feet in a sock, checked from six sides (`sockFootGeometry`) |
| FB-212 | "Vee's hair also aren't great... it's just not good, I don't like the style" | **built** three styles to try (long and loose, the default; a fuller ponytail; a braid), on strands that lie on her body |
| FB-213 | "Her face looks perfect from front but looks very wrong from the side, her chin is all sinked into her throat..." | **done** a jaw of her own (the chin 7 cm forward at its lowest), the throat set back and sloping |
| FB-214 | "Her thighs are also very thin, her thigh to calves ratio don't match at all, from the side." | **done** the thighs deeper (quadriceps, hamstrings), the calves leaner: ~1.45 to 1 |
| FB-215 | "All the issues are from every angle except the front, which makes sense whatever your desing method is, only accounts for front." | **agreed** the measuring was front-only; side and 3/4 views from now (lessons) |
| FB-216 | "Clyde also looks incredible from the front, his chest/frame feels a little too wide, but in general he's the best he's ever looked in a long time. Needs hefty reviewing from his sides, all his animations especially need to be redone, they don't suit his body at all" | **done** the frame 5% narrower; from the sides: feet in a sock, thighs deeper, a man's ankles; **queued** his animations, after the bodies |
| FB-217 | "Nevermind on Clyde's hair I just tried the last variant, the one with points, it looks great from the side too, a bit more physics I think, like if his hair could be just a bit more flowy, the points, it'll be perfect I bet." | **done** F is his hair (the other cuts removed); the points on their own looser spring with a flutter |
| FB-218 | "Chin line looks great best, except it also highlights how humanly incorrect his chin is.... It doesn't look bad, but it does look very inaccurate..." | **done** the lit line by default; a man's jaw (wide to its angle, a square chin, the lower face shorter) |

## 2026-10-05 (in chat, after the subtle prompt)

| # | The user | Status |
|---|---|---|
| FB-153 | "Lvl 3 is perfect, I don't think we can do a better job. Let's call that closed." | **approved, closed** (BOARD DONE) |
| FB-154 | "The wheel is also AWESOME! Great work." (the wind-up cutting) | **approved** (BOARD DONE) |
| FB-168 | "Great job on audio, it sounds good on extreme charging, it's lacking complexity, make it more deeper and diverse, you know the kinda sound we have for diving down? ... a sound that starts getting as full as that. (I must mention, the dive sound is one of my favourites, that and level one counter, love em)" | **built** held strain beds like the dive's drone; **approved** the dive sound and the level 1 Counter (BOARD DONE) |
| FB-169 | "Sprint charge should sound different than jump charge though, I see you reusing again." | **built** a body per move (jump, sprint, wheel, wave) |
| FB-170 | "Why are the streak rewards exactly what I said, be creative man, add more shit, that the player might enjoy and wanna hound after." | **built** a perk per tier (GDD 6.1) |
| FB-171 | "Yeah no streaks ending is the whole point, you dont loose the weight you have built up, but you still have a streak to defend!" | **built** a hit ends the streak, never the Weight (option removed) |
| FB-172 | "Once all this is addressed, Iam plenty satsified with our girly's combat for now... lets start with Clyde ... hair's good (ish? it's the least uggly part), he doesn't look great... at all... faar too muscular torso? Bizzarely small and rounded face... everything about him so oblong. I hate it. We can't do anything until we fix his design." | **started** CS-208 |
| FB-173 | "the sound effects are much more in the direction of what I like, could do a better job still they kinda start abruptly and don't feel like they belong, maybe some particle effects from the body itself might look good? Like little sparks or electric streaks or smoke? Idk you be the boss" | **built** the bed grows in from silence two levels early, the ticks ease in; `strainFX` per move (Settings → Strain effects) |
| FB-164 | "Sounds at extreme charges just keep getting higher pitched, I was hoping for more bassy, hefty gnarly sounds, like the body struggling to keep up." | **built** `Sound.strain` past the old ceilings; the pitches stop rising |
| FB-165 | "And it's MAD fun, I am testing as I go and am loving the limitless charging." | **approved** no ceilings (BOARD DONE) |
| FB-166 | "No no counter doesnt spend all parries, only however many it costs. Counter charging further doesnt cost parries, that's just you taking the risk to get hit traded in for more damage/impact/range etc etc" | **built** the price only; interrupted, the price is gone (QUESTIONS 148) |
| FB-167 | "Streaks should have bonuses, for example more weight per parry, increased damage or something? Streaks should defietely reward you." | **built** +10% Weight, +5% damage a tier; whether a hit ends it: an option (`streakHit`) |
| FB-159 | "okay wow, perfect, much like everything else, let's let the user charge it further using parries." | **approved** the cap; **built** 4 marks free, then 2 Weight a mark (GDD 3.2) |
| FB-160 | "Parries will no longer be lost on hit. And we are removing charge caps on things like sprint and jump. Parries stack infinitely until spent. On hit you take damage, that's it." | **built** (GDD 6.1; check `weightRules`) |
| FB-161 | "Iam perfectly fine if the audio genuinely starts falling apart at ridiclous charge levels, it kinda conveys how much stress the body is going through" | **built** the sounds take the real level (guards only against breaking) |
| FB-162 | "u begin charging star, and you spend 50 out of your 70 parries, and get interrupted, you loose 50 parries, not 70 ... 500 parries into worlds highest jump ... interrupted before launch, all 500 gone" | **built** for the jump, sprint, wheel, dive wave (paid as they charge); the Counter: QUESTIONS 148 |
| FB-163 | "We'll rework Clyde extenisvely after this too" | **noted** (CS-208); his gun keeps its rungs on a hit now |
| FB-158 | "That works phenomenal, a bit broken, there should be a limit on how many people can be tagged... It works SO well" | **approved** the pair (BOARD DONE); **built** at most 4 marks, nearest first, a new spray replaces the old (Playground slider "Marks per spray", 1-8) |
| FB-156 | "B sounds good, on charge let go at lvl 2 basic attack, she does a quick spray of light or something? Whoever gets hit gets tagged, then if you lvl 1 basic she chains across them at lightning fast speed. Otherwise lvl 1 basic remains the simple dash attack it is currently." | **built** CS-218 (GDD 3.2) |
| FB-157 | "I have much flashier ideas too but they are too crazy for basic attacks." | **noted** worth hearing later (for Counters or abilities) |
| FB-155 | "Lvl 2, needs to be utility, 3 is plenty cool, one is a joke ish (need to come up with something), maybe someway 2 compliments 1?" | **pitched** level 1 and 2 as pairs (QUESTIONS 147, CS-218) |

## 2026-10-05 (in chat, after the chase's timed presses)

| # | The user | Status |
|---|---|---|
| FB-147 | "It's perfect, no notes. It's genuinely perfect. I love all of it" (level 3, the chase) | **approved** (BOARD DONE) |
| FB-148 | "the visual cues, to let the player know that they are supposed to input something should be stronger, could be a subtle UI thing, and also one to let them know that they could have charged the final hit" | **built** a glint of sound when the window opens, HOLD under the last ring, a thin charge arc (or HOLD fading) in the hang |
| FB-149 | "the ring is ugly and waay too big, subtle, small, missable!" | **built** a thin coin-sized ring closing to a dot; the glow, the flash and the edge-glow option removed |
| FB-150 | "We need to also now come up with something half decent for lvl 2, I am not a fan of it just being a vertical launcher." | **pitched** CS-218, QUESTIONS 147 |
| FB-151 | "when charging the wheel, am spinning already, yet if there are enemies in physical range they dont take any damage from me while am charging" | **built** the winding wheel cuts whoever it touches (check `wheelChargeCuts`) |
| FB-152 | "Are u the one who keeps hijacking my pointer? ... my mouse keeps teleporting" | **answered** not Claude (headless runs); a Codex Computer Use service was running on the Mac |

## 2026-10-05 (in chat, the sweep)

| # | The user | Status |
|---|---|---|
| FB-140 | "Pretty much perfect on the lvl 3 charge, it's a bit too quite between hit 2 and 3, could use maybe some kind of a build up sound? Maybe give the character a movement sound too considering how rapid the movements are?" | **approved** the chase; **built** the build-up (rising cut to slam) and a rush on every blink and the plunge |
| FB-141 | "Jump is perfected, I love it. The damage, the fall recovery, its great!" | **approved** (BOARD DONE) |
| FB-142 | "The build up is now too intense compared to the rest of the sounds of the attack, either to match the audio, make our girly stay in the air and prolonge the build up a little, make her charge further with the audio in the air for a second, so it truly delivers on heavy, incoming overhead strike... or somehow, retain the build up and tone it down a bit." | **built** the build-up levelled under the slam (-18 LUFS); the long hang became the player's charge (below) |
| FB-143 | "Iam testing it as you are building" | **noted** |
| FB-144 | "The charge looks much better, but she drops the sword before the charge is complete and then the rest of her comes down with it... And at the floor for some reason the visual fx plays, the red rounded streak of her striking the blade down?????? For the last one maybe it should a vertical light shaft, that comes alongside her charged glowing blade, otherwise just the standard white steelish afterimage we have." | **built** the blade held up for the whole hang; no red crescent; a charged slam's shaft of light, else the white steel afterimage |
| FB-145 | "I like the charged one alot, but it's a bit too good. Let's make the player work for it with just timed input, so they get half a second prompt on screen, like Tifa's Trinity strike from FF7 Rebirth, if you fail the timing then yeah, no further continuation, the last one's charge is also player optional, if they forget to charge then no charge." | **built** timed presses with a 0.5 s ring prompt (miss it and it ends); hold attack at the third beat to charge (GDD 3.2a) |
| FB-146 | "Also don't make the enemies body wait in the air floating for the last hit, let it drop, the player is gonna come down for the slam anyway." | **built** they drop while she hangs |
| FB-133 | "Oke, that is MUCH more inline with what I had in mind, instead of sending the guy forward, he's sent more diagonally" | **approved** the chase's direction |
| FB-134 | "also I wish considering how strong the hits are, the hit stop would be better" | **built** the chase's hit-stops 65-110 ms (were 30-55): taken as rule 2's 55 ms being for parries (QUESTIONS 139) |
| FB-135 | "and also the sound cuts out a little just before the last hit..." | **built** no hush before the chase's slam |
| FB-136 | "Overall good job! We are getting there! Could do with a bit more particles/fx work too." | **built** a trail on whoever flies, a skid where they touch the roof, a pillar of light on the rise, a ring at the hover, a heavier slam |
| FB-137 | "It doesnt work great with having multiple enemies struck, I'd expect that the'd get draggedd along too..." | **built** everyone by the target goes with them: flies, rises, hangs and comes down together |
| FB-138 | "there's a general rigidness towards how enemies are treated, they feel too much like a block that can't be juggled around, like ragdoll? Ragdoll would be nice?" | **open** CS-216 |
| FB-139 | "Also fall damage is bad... I am taking fall damage for the last strike alot... Make it so that for a certain height, the character just falls and stumbles, its not high enough to trigger a dive, but also not small enough to land without breaking momentum, the only work around being slide, if they slide then they retain momentum otherwise hardstop and half second-second long recovery with animation to go with it to sell the impact on the poor knees." | **built** GDD 1.6: the stumble (5.5-26 m, no damage, 0.5-1 s), slide keeps momentum, damage only past ~26 m, the chase never hurts |
| FB-131 | "I refreshed the page, tried it again with preset B, I must be blind, but the enemy still only goes up, never further..." | **built** the wide cut now sends them across the screen (sent straight ahead they flew down the camera's line of sight and seemed only to go up); the camera pulls back for the chase; the confusing second level 3 option removed |
| FB-132 | "Codex is also officially no longer involved in the project in any capacity (hence the max plan now), so you are in charge of EVERYTHING!" | **noted** AGENTS.md, BOARD.md, docs/guide/working.md; memory |
| FB-123 | "Level 3 Rising cut, I can't tell the difference between A and B really... The problem I have wit it in general is that all of it very limited to the area it started in, my hope was a wide cut to launch the enemy off into distance, than tp behind them to launch them in the air, then tp infront above them, accounting for roughly where the enemy's juggling ragdoll would end up and overhead slashing them back into the ground. Make it far more mobile, fast and cool I think. I also think that's why the last pose especially doesnt work, cuz it looks like she's charging mid air about to slash down... but she's static on the ground so it looks off." | **built** as an option: Try options → "Level 3: the route" B, the chase (CS-212) |
| FB-124 | "I like the sfx and particle work alot though." | **approved** level 3's sound and particles (kept in the chase) |
| FB-125 | "we desperately need to expand our destruction system, its the same two or three broken rock effects  and a shitty looking crater used for everything... It all needs to be unique to each attack..." | **open** CS-215 |
| FB-126 | "I like all the parry effects, why dont we give player the option to choose, whatever they like from settings." | **built** Settings → The parry's darkness (Swell / Steady / Tight); the option removed |
| FB-127 | "Thunder god has always worked for me so Iam not sure what was breaking for you..." | **noted** answered in chat: only the landing's last line threw (the crater, prop blast and closing thunder); the rest played |
| FB-128 | "The audio on iPhone works, despite closing the app, which is great, but also it keeps playing after I exit the app too lmao." | **built** the sound sleeps when the app is hidden and wakes when it's back |
| FB-129 | "It also seems 120FPS now, with the safari 60 cap disabled, it's SO smooth." | **answered** QUESTIONS 141: 120 fps works on the iPhone with Safari's flag off; for players, the shell (CS-204) |
| FB-130 | "If I understand your comment on WebGPU correctly... that means that our game is running fully CPU? That can't be great, especially if we want hordes of enemies or crazy particle effects...?" | **answered** in chat: it draws on the GPU (WebGL2); some per-frame work (particles, the heroes' bodies) is computed on the CPU and can move to the GPU (CS-205) |
| FB-108 | "lovely work! (Side note, we need a UI rework, this is awful to read, problem for later I guess)" | **open** CS-202 (with the design language) |
| FB-109 | "you see the Safari problem? These kinda little defaults that the player would be a drag to go switchup, is exactly I want my own little web engine to resolve all these small things, perfected for our own game..." | **open** CS-204 (a native shell first) |
| FB-110 | "it'd be nice to be able to cap framerate like any other game yourself to whatever you want in settings, I want all the standard AAA settings, benchmark being the level of customisation The Last of us allows u to do, with realtime preview of what tweaking each setting does" | **open** CS-203 (with CS-021) |
| FB-111 | "we have tech like WebGPU, web workers, Service workers etc etc, is that anything our game could benefit from?" | **answered** in chat (2026-10-05); CS-205 |
| FB-112 | "Eventually for Counterstance and for general devs too, I want to make a platform that makes it ultra easy to ship. web games under native wrappers like IOS, Android and Windows etc... Like a unity builder" | **open** CS-204 |
| FB-113 | "if maybe, writing out a more concrete version of Project_0 would help us tighten our writing for Counterstance...?" | **question** CS-206 (answered in chat: yes, as a bible written together) |
| FB-114 | "I am very curious as well all the existing animations we can improve now with our new and improved systems and breakthroughs..." | **open** CS-207 |
| FB-115 | "I also want to improve Clyde's game play and model design... still not happy with it him at all." | **open** CS-208 |
| FB-116 | "Need to figure out a good way to do custscenes, and story telling" | **open** CS-209 |
| FB-117 | "Need to do the UI and design language again, you know since it isn't a samurai story" | **open** CS-202 |
| FB-118 | "Need to also map the world out, like an actual physical location and general lay of the land for the location where our story takes place for further writing and gameplay consistency." | **open** CS-210 |
| FB-119 | "airial versions for all our counters" | **open** CS-211 |
| FB-120 | "level 3 charge attack for Vee being too spatially limited compared to Viktor's inspiration, I in general have a much better idea for it I think" | **question** CS-212 (the user's idea first) |
| FB-121 | "We could also leverage hitstop better, by making it variable for each hit to convey the weight and impact properly" | **open** CS-213 (as an option; QUESTIONS 139) |
| FB-122 | "I also want a dynamic sfx system that procedurally scales based off of charge, so there's no cieling to the audio... It can keep sounding crazier and more and more ridiculous" | **open** CS-214 (as an option) |
| FB-098 | "Do a complete sweep of this app, analyse every single thing ... every single layer of this game" (six points: the best way, LLMs seeing posing, code/DX/docs efficiency, everything as code, breakthroughs, principles research, how to convey ideas) | **built** docs/AUDIT_2026-10-05.md; cards CS-193 to CS-201; QUESTIONS 139-146 |
| FB-099 | "I have a gut feeling, that we can do SOO much better than we currently are, and we are limited by something that neither of us have picked up on" | **built** AUDIT §1 (the answer: checks read intent, not the screen; my view is the one that hides flaws; approvals aren't machine-protected; runs don't repeat; more asks than one person can judge) |
| FB-100 | "session limit was in fact a problem, but as of today, I am officially on the 5X max plan, so hopefully it should help" | **question** QUESTIONS 143 (reword rule 13) |
| FB-102 | "Wow wow wow Iam very confused from that report... Also where are the breakthroughs? What do u need me to do exactly...? What happened, where are we?" | **noted** reports are short and plain now (AGENTS §2; memory "plain, short reports"); the plain version was given in chat |
| FB-103 | "I love the breakthrough ideas, I feel like that is what we were lacking the most, every session you were complaining that you didn't understand what am saying or can't hear/see, so if you can, that would be INCREDIBLE" | **built** CS-194, the LLM's eyes (pose-read, pose-sheet, model-sheet, fx-booth, cam-trace, frame-metrics, sound loudness); the rest of the plan is CS-197 to CS-200 |
| FB-104 | "Yes please go ahead, all forces ahead! Do you need to turn on Ultra code? Can u do it yourself? Is it not needed?" | **built** CS-193, CS-196, CS-170 in the same pass; **noted** not needed (building is one line of work: the pieces share files) |
| FB-105 | "Yeah optimize the docs absolutely" | **built** CS-195 (QUESTIONS 146) |
| FB-106 | "Yeah I love the idea of options, the more the merrier, that way we can hopefully always get better out of what we already have..." | **built** AGENTS §2 "Options first" (QUESTIONS 145); the in-game switcher is CS-199 |
| FB-107 | "And no, with silent mode on iPhone makes no sound." | **built** CS-196: the game plays on silent; Settings → Audio → "Mute with the silent switch" (QUESTIONS 141, partly) |
| FB-101 | "the documentation, yeah I agree, while useful, its also getting enormous and a drag to keep up with and we need some way to make it more efficient" | **question** QUESTIONS 146 (the docs diet); the urgent part done: CHANGELOG split by month |

## 2026-10-04 (in chat, after the heroes as shadows; logged as FB-098 to 104 on the branch heroes-models-pass, merged 2026-10-05 and renumbered FB-174 to 180)

| # | The user | Status |
|---|---|---|
| FB-174 | "Yeah I think shadow figures is the way to go, Iam still not happy with the model quality though." | **open** the models pass (CS-192) |
| FB-175 | "Clyde's pants/legs exceed his body, his hair's a spiky mess (just make it flowy heavy volume slick back, or maybe u have a creativer idea instead that'll look better?), he also feels a little too bulky and wide," | **open** the models pass (CS-192) |
| FB-176 | "Vee's pants on the other hand only animate and flow when she comes to a still stand and are more or less static for the most part during motion." | **open** the models pass (CS-192) |
| FB-177 | "Also why does she still have a scarf, her sword's glow should represent her parry streak not her scarf, I don't like a scarf on her to begin with," | **open** the models pass (CS-192) |
| FB-178 | "similarly why are Clyde's shoe straps blue still..." | **open** the models pass (CS-192) |
| FB-179 | "also the bug still persists, no matter how many parries I have, I always have a handgun..." | **open** the models pass (CS-192) |
| FB-180 | "I want you to spend an entire pass, focusing on nothing but creating THE BEST models you can create, absolutely best work you can pull off. We can tweak animations and what not after. Just get the models right, do all the research in the world, do as big of a pass you need, just get that shit right. Get us the best looking models you can pull off, review harshly every single angle you can." | **open** the models pass (CS-192) |
| FB-181 | "DESTRUCTABLE ENVOIRNMENTS (WIP)" (THINGS_THE_ USER_WAS_WONDERING.md, marked work in progress) | **open** CS-215, CS-181 |
| FB-182 | "Clyde should have alot of his maneuvers with his shotgun, charge his shotgun downwards for a high jump, charge his shotgun aimed at his back for charged sprint, use his shotgun for both offensive and mobility purposes." | **open** CS-208 (his rework, after his look) |

## 2026-10-03/04 (in chat, the approach)

| # | The user | Status |
|---|---|---|
| FB-093 | "Are we giving them kinda clothing still? I was under the impression that clothes are nice, cheap and easy to pull off and it'll make our existing shadow shapes even more fluid. Giving them like flowy, baggy clothes to imply even more motion" | **answered** in chat (yes: flowing ends, a fitted frame); **built** 2026-10-04 |
| FB-094 | "Wow wow that's not what I meant, what do u mean confirmed? I didn't ask to do it, I asked your opinion brother." | **noted** (AGENTS §2: an opinion question is not a go-ahead; the half-built start went into a stash until they said go) |
| FB-095 | "1) Is shadowy really the best we can do? Will it work with the type of story we are trying to convey?" | **answered** in chat: the best we can make well; the story is told in gestures and light, its horror is glowing eyes in a dark crowd; the face beats need close-ups (CS-190) |
| FB-096 | "2) What's best for our goals? Will flowy baggy help? not help?" | **answered** in chat (flowy yes, baggy everywhere hides the pose: fitted at the frame, loose at the ends); **built** 2026-10-04 |
| FB-097 | "Okay, make the best possible call you can on the clothes, I am on board with the shadowy figures, make them look as good as you can in that form and as expressive as possible with their movements, and distinctive atributes that are lore friendly and very obviously separate the two." | **built** CS-006, CS-189 (2026-10-04; TO_TEST "The heroes as shadows") |

## 2026-10-03 (in chat, after the heroes' second pass)

| # | The user | Status |
|---|---|---|
| FB-088 | "Vee still looks half decent, save for her weird hair coming around her ears..." | **built** 2026-10-04: the locks at her temples are gone |
| FB-089 | "but Clyde, especially his face and hair look god awful..." | **built** 2026-10-04: shadow shapes (QUESTIONS 135); his face and hair are a silhouette now |
| FB-090 | "I don't think expressions are working at all... we need something different, some stylized solution that makes them work..." | **built** body language (`manner`, 2026-10-04); **open** the eye close-ups, CS-190 (QUESTIONS 136, 137) |
| FB-091 | "And both their animations continue to look much worse now that they are much more humanoid... Clyde hunches too much when sprinting etc..." | **built** CS-189 (2026-10-04): Clyde runs tall (sprint lean 19° against Vee's 38°); the shadow look hides what the humanoid bodies showed |
| FB-092 | "I want you to take a good minute, forget how I told you to make them look, and how our current implementation works. Just take a moment and lets figure out what is the best way to go about this... cuz we need to do alot more characters... Do some reasearch, ask me questions, take a good long look at how we do characters or how others have pulled it off... We need to figure out our approach first." | **built** the research (RESEARCH "Characters: how others make simple figures look alive"), the diagnosis and the options (CHARACTERS §0), a mockup of four looks (`dev/scenarios/heroes-looks.js`); **question** QUESTIONS 135-136 |

## 2026-10-03 (in chat, after Clyde's proposal)

| # | The user | Status |
|---|---|---|
| FB-064 | "we need to change some commons like dive and parry ideas for clyde, maybe Vee has some kinda ability to help her launch very high to get crazy Dives and Clyde can be the grapple hooks guy?" Then: "Vee is high jump dive girly, Clyde is essentially Spiderman Vee's spin cut can be a thing when she's charged sprinting into enemies or just dashing into enemies in general, with the hold attack letting her do continous spins, speeding up based off of how many parries she got." | **open** CS-186: each hero their own traversal (Vee: a launch and the dives; Clyde: the grapple, Spider-Man's way); Vee's spin cut off a charged sprint or a dash into enemies, held for continuous spins faster with her parries |
| FB-065 | "I like the always aiming idea, but I also deeply love the aiming in idea, you know hipfire vs aimed down sigthts? We need to figure out some perfect middle ground." Then: "No no, the lock on mechanics are completely different for clyde. No lock on actually Just a straight up free aim shooter, no soft lock, no hard lock. Constant crosshairs. A very shooter as shooter." | **answered** QUESTIONS 125: free aim, the crosshair always there, no lock of any kind (CS-178) |
| FB-066 | "Yeah gun's level should follow the streak, and however much weight you loose on hit, it drops u by that much" | **answered** QUESTIONS 126 (CS-178) |
| FB-067 | "Yeah in CO OP, you stick to who u chose." | **answered** QUESTIONS 128 (CS-184) |
| FB-068 | "Sounds bug is addressed, but it also doesnt have as many sounds as it used to I feel like." | **built** (2026-10-03): the cache folded every repeat of a sound inside 12 ms into one (on a 120 Hz screen, even the next frame's); now up to three play together and an enemy's tell is never folded; six takes instead of four; each play a little louder or softer |
| FB-069 | "Other than that, go for the next pass." | **noted** |
| FB-070 | "I also want you test the new soft body thing that the research docs mention." Then: "by Soft bodies I mean there was an idea somewhere in our research about not having bodies divides in capsules like we have currently but one full soft body with bones or something to improve our visualsiation and then clothes on top to further improve visual and fidelity I think" | **open** CS-187: a test of one continuous body with bones and clothes on it, against the capsules (CHARACTERS.md, CS-006) |
| FB-071 | "Also I understand that CODEX working alongside is not great, if you can give me or codex directly a task to delegate that way you can both work together in harmony." | **built** `docs/tasks/CODEX_CS-181_SHAPED_DESTRUCTION.md` (CS-181, then CS-180); AGENTS §12 "Two agents in one repo" |
| FB-072 | "Also there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already, make sure the AGENTS mentions cleanup after feature completion." | **built** (2026-10-03): the original Flame Dance removed (its dragon, its sounds, two settings, N in the Playground); AGENTS §7: clean up once the user settles; BOARD "Still to be settled" |
| FB-073 | "speaking of I just realised I DO HAVE SOME INSPIRATION OF ONE OF CLYDE'S MOVES! Shion! The new overwatch character! I love her ultimate! It's so good! We need something like that! ANd reaper oh my god! We can draw SO MUCH inspiration for cool gun ideas from Overwatch!!!" | **open** CS-178: researched (RESEARCH "Overwatch for Clyde") |
| FB-074 | "I also have some inspiration for Clyde's version of the star. All be it, for this requires a new idea I have been having where all the ranged weapons are just his arms, upgrading and modifying as we go ... for gigaflare for example, a bunch of canons build around both of his arms etc... do u see the vision? Do u like what am talking about?" (with Bahamut Arisen's Gigaflare) | **agreed** (QUESTIONS 127 and the gun-arm answers): CS-188, next pass; RESEARCH "Gigaflare, and guns that are arms" |
| FB-075 | "Iam not too too happy with Clyde's counters, but for now I quickly wanna shift focus to character design." | **question** QUESTIONS 129; the focus moves to CS-006 |
| FB-076 | "For starter they need to be skin colored, not pitch black." | **built** CS-006 first pass (TO_TEST "The heroes dressed") (supersedes GDD 16.1's ink silhouette for the heroes) |
| FB-077 | "me and my wife have selected clothing for both of them. So I want to perfect our character models with these cloth designs to the best possible extend you can pull it off." (Vee: the cream cropped shirt and the black wide-leg trousers; Clyde: the navy linen hooded henley and the black cargo joggers) | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-078 | "I also need to understand how far can we push the body models... can we do smiles? Can we do eyes? Like stickman eyes? They'd go really far in conveying alot of emotions..." | **built** CS-006 first pass (TO_TEST "The heroes dressed") (faces behind a setting, to judge in play) |
| FB-079 | "I have also attatched refrence image for Vee's boots, I want them like 2B's from Nier Automata, except not as long, so they terminate at her ankles, no further." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-080 | "I have also attatched shoes for Clyde ... with long ribbons tailing behind them, like whatever strap he used to tie them up with tailing behind a little to add a bit more flowiness." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-081 | "Make vee quite busty, and exxagerated on the hips, and clyde extremely wide in frame, like David after Episode 6 in Cyberpunk edgerunners, big buff guy." | **built** CS-006 first pass (TO_TEST "The heroes dressed") |
| FB-082 | "I take back everything I said about their figures, please do whatever will look best, that looks horror. Skin tones are good, the clothes also translate very well, all be it the purpose of clothing is to make them look better, and now they look considerably worse..." | **built** CS-006 second pass (the night cel, outlines, shapes) |
| FB-083 | "Clyde's hair just look like a bowl, his hood doesn't work, both of their proportions are off and the animation flaws are more obvious than every..." | **built** CS-006 second pass (spikes; the hood as a roll and a fall; heads, necks, sleeves, legs; the dark hides the flaws again) |
| FB-084 | "Also a bug, Clyde's gun stopped upgrading it seems like..." | **fixed** CS-178: a hit costs the same share of the ladder as of the Weight (it was costing more rungs than parries earn) |
| FB-085 | "Vee's hair looks good, could be longer. Her pants could be flowy?? Shirt could pull a little at high speeds?" | **built** CS-006 second pass (a longer ponytail and temple locks; trousers on springs; the shirt billows and pulls) |
| FB-086 | "Come on man, we discussed this, the reason we are trying this new technique is to improve our visual fidelity... it's your job to pull them off in the most impressive way possible... you made the call yourself to make them fully dark ... Still do that, be creative, take my ideas, but be still smart enough to pull it off in the best way possible. And if your approach for some reason doesn't land, I'll let you know and we try something different..." | **noted** (AGENTS §11: the art calls are ours to make; colour the light finds) |
| FB-087 | "Please review each model from every angle, and make sure that the model look good from all angles and their animations continue to make sense and look good. I don't care much for realism, but I do care for it looking stylish, fluid and animated (not animated as in anime, but animated the word itself)." | **built** `dev/scenarios/heroes-review.js` (every side, every kind of move), and the fixes it found |

## 2026-10-02 (in chat, after CS-182)

| # | The user | Status |
|---|---|---|
| FB-055 | "I gotta say, idk how u always get the star counter so good. I love the sfx, I love the way the laser beam looks, charges and shoots. IT'S LOVELY! Awesome work!" | **approved** Clyde's Sun Gun (the laser cannon, his top rung): its sounds, the beam's look, its charge and its shot (BOARD DONE) |
| FB-056 | "We do need to obviously also redo counter charge animation, cuz it doesnt make any sense for the gun to be charged like that." | **open** CS-178: his own Counter charge, in the design proposal (it borrows Vee's sword gather today) |
| FB-057 | "And both players need to be on field at at all times, and then on V you just swap the character like FF7 remake series." | **open** CS-184: both heroes on the field, V swaps who you play (FF7 Remake); needs heroes as instances (CS-179, CS-051); replaces CS-033's "no switching" |
| FB-058 | "I also like the ability to reload quickly" | **approved** the reload in the gold (BOARD DONE) |
| FB-059 | "Audio is still bugged, akimbo machine gun is the perfect example, as soon as too many audios play, the game lags and then the audio goes mute." | **built** CS-183: measured, Twin Storm took 35% of an M4's audio thread (~920 audio nodes a second); sounds that come many times a second are now cached (4.3%), held sounds stop flooding the audio thread with updates, and a watchdog restarts a stalled clock or rebuilds a poisoned compressor |
| FB-060 | "And I agree on all things u said should be done next; Consolidation pass (CS-179) ... Clyde, designed properly (CS-178) ... Destruction that follows the attack's shape (CS-181) ... Vee's katana (CS-180)" | **noted** the order agreed (BOARD) |
| FB-061 | "Aiming in third person: ... no button to aim in, he's aiming at all times? Oh wait there's also first person... damnit, should we make parry a different button then? I dont want two different buttons for each character, parry has to be a consistent key" | **answered** QUESTIONS 121: the parry stays one key for both heroes; the aim and the first-person view are designed in CS-178's proposal |
| FB-062 | "I don't have refrence clips for u this time, unfortunately, but I did have GPT research my favourite titles for gunfu (see attachted)." | **noted** the report is in `docs/refs/GPT_RANGED_ACTION_RESEARCH.md`; its claims checked in RESEARCH (CS-178) |
| FB-063 | "I was thinking, as the parry count goes up the gun automatically upgrades ... 10 parries gives u a shotgun, the 10 to 20 the shotgun keeps improving, better firerate, more dmaage and then at 30 it auto upgrades to next level... and then we need counters on top of it, like a big, cinematic really sick attack. Like the character goes around in a dome circle really fast and shoots from all directions for like 5 seconds." | **answered** QUESTIONS 123; designed in CS-178's proposal |

## 2026-10-02 (in chat, after Clyde's fixes)

| # | The user | Status |
|---|---|---|
| FB-045 | "1) Why do I loose camera control for a gun during counter?" | **built** CS-182: Clyde's Counter skipped the clean-up after the gather; from the Star's rung its composed camera never let go. `Game.settleGather` |
| FB-046 | "2) Why can't I aim the gun? I want both TPP and FPP options" | **open** CS-178: a design pass first (aim, camera, controls): QUESTIONS 121 |
| FB-047 | "3) Why's it X to reload? Make grapple X" | **built** CS-182: grapple X, reload R (saved keys carried over) |
| FB-048 | "4) Why am I permanently slowed down after a counter??" | **built** CS-182: the gather's 55% clock was never put back after Clyde's Counter |
| FB-049 | "5) The animations across the board need to be redone for a gun first character" | **open** CS-178: QUESTIONS 122 |
| FB-050 | "6) We might also need to rethink the counter system for a gun..." | **open** CS-178: QUESTIONS 123 |
| FB-051 | "Your output quality is degrading over time ... Why are the features you are building feeling less and less thought out?" | **noted**: answered in chat; a consolidation pass proposed (CS-179) |
| FB-052 | "Also another bug is constant audio loss, at extreme moments my audio stops working" | **built** CS-182: a death's muffle was never lifted on a retry; the mix restored on every start, and a watchdog. Not found: a cause for a total, lasting silence (no stuck hush) |
| FB-053 | "also why's Vee's sword a fucking stick?" | **open** CS-180: it's the original placeholder (a flat grey blade, no curve, no edge line, a guard too dark to see). QUESTIONS 124 |
| FB-054 | "Also why's the star... a linear attack, leaving patches of circular creators in it's way? Is it a hardcoded effect? Shouldnt a system as versatile as environmental destruction be procedural?" | **open** CS-181: yes, it was hardcoded (a circle every 9 m); destruction to be rebuilt as shaped damage (a line carves a trench) |

## 2026-10-02 (in chat, after Clyde's first build)

| # | The user | Status |
|---|---|---|
| FB-043 | "Can u take away the new sfx except charge basic lvl 3?" | **built** (2026-10-02): the original sounds are back by default (a migration flips everyone's setting once); level 3's four sounds stay; Clyde's gun keeps its own (it had none before) |
| FB-044 | "Also jesus did u test anything before u shipped it to me to test!? the Clyde is so buggy" | **built** CS-176: four bugs found by watching him play (not just numbers) and fixed, each now a check; AGENTS §11 lesson |

## 2026-10-02 (in chat, after the second 10-02 build)

| # | The user | Status |
|---|---|---|
| FB-040 | "the new SFX aren't bad but they have too much reverb/echo." | **built** CS-172 (2026-10-02): Settings → Audio → Echo, 30% by default |
| FB-041 | "As for the environmental brekage, it's a good start but needs plenty work, what I actually meant was being able to break walls, floor and roofs, large counters leaving enormous marks or craters etc etc" | **built** CS-121, second step (2026-10-02): walls and structures break and collapse; floors and roofs take enormous craters (GDD 16.3) |
| FB-042 | "Also after this, let's start on our gun play" | **built** CS-005, first playable (2026-10-02): the modular gun (GDD 3.7a); Q109-112 answered |

## 2026-10-02 (in chat, after the 10-02 build)

| # | The user | Status |
|---|---|---|
| FB-034 | "Body can blur too, as long as the world around me doesn't blur. I love the blur in FF7 Rebirth and weapon blur in COD MW2019." | **built** CS-166 (2026-10-02): researched; the body's smear shaded like the body, its own slider |
| FB-035 | "Also I just saw the mercy kill death animation... did the guy really just squeeze vertically!? For mercy kill, the falling animation is (fine ish) but the actual fading away from the world, don't bother... just let the body be there." | **built** CS-167 (2026-10-02): the mercy body stays |
| FB-036 | "Brutal kill is great though love, it, still suffers the same "Squeezing away into nothing problem" but great otherwise." | **approved** the brutal kill; **built** CS-167: its pieces stay |
| FB-037 | "Also I really like the stones flying away on the failed wheel, we need more environment FX like that." | **approved** CS-156's stones; **built** CS-168: chips at landings, wall kicks, dashes, slides, skids, slammed bodies |
| FB-038 | "I have also mentioned destructible environment many time but you never commented on it." | **built** CS-121, first step (2026-10-02): props that break, rubble that stays (GDD 16.3); the roofs themselves are next |
| FB-039 | "Also a small bug I notice is that the dragon's final hit is always happening at my point of origin not where I end up being after chasing the enemies down." | **built** CS-169 (2026-10-02): it comes down where you ended up |

## 2026-10-02 (in chat, after the 10-01 night build)

| # | The user | Status |
|---|---|---|
| FB-028 | "I love the Viktor animations, they are goddamn perfection! So is the sfx work, I love it!, great work!" | **approved** CS-155's clips and level 3's four new sounds (DONE) |
| FB-029 | "Only problem is that the enemy character on the last hit for some reason is on top of my sword rather than infront of it." | **built** CS-163 (2026-10-02): the last blink stops short of the tip, and a popped enemy is driven down before the overhead |
| FB-030 | "Also speaking of motion blur, why dont we have it? I hate world motion blur, but character blur or object blur like on the gun or sword is great!" | **built** CS-164 (2026-10-02): bodies and blades blur, the world never; a setting (GDD 16.2) |
| FB-031 | "As for the shared sfx and fx, let's revamp them with the new system, and I want u to continue to improve the sfx system!" | **built** CS-161 (2026-10-02): 67 actions with their own sounds; the kit grew (roof space, swish, gas, cloth, scuff, cable, plate); shared effects split (ink frame and slam styles) |
| FB-032 | "We can't involve third party sfx, unless u can avail them yourself somehow. I rely on you for all content generation. Feel free to rebuild the sfx, and give me a toggle to switch to switch back and forth between the two." | **built** Settings → Audio → Classic sounds; everything synthesized (Q119-120 answered) |
| FB-033 | "Also I don't know who said I am having fx issue or sfx issue on iphone, I don't know why u keep hammering on to it." | **noted**: no phone caveats in reports unless something measured shows a problem |

## 2026-10-01 night (in chat)

| # | The user | Status |
|---|---|---|
| FB-023 | "Lets start by building victor fixes, a special problem I notice with the victor move is as that it's locking character into a position, so my final smash can't dmaage everyone in the area if they happen to be nearby. It's not as free flowing as the rest of the game." | **built** CS-155: the stick steers each blink, the overhead walks, a dash or jump leaves at any beat, the slam takes everyone within 6 m (GDD 3.2a) |
| FB-024 | "Also yeah I get the ground parry in, also the emptu wheel, thunder clap and older animation clips" | **built** CS-157 (ground parry), CS-156 (the wheel's stone), CS-158 (Thunderclap's poses); CS-159 reviewed (the remaining clamps are straight arms in approved moves: left alone, rule 12) |
| FB-025 | "also am noticiing reused sfx and fx again, everything must be unique and impactful." | **open** CS-161: the audit (CHANGELOG 2026-10-01 night); level 3's sounds and effects are now its own; the rest waits on QUESTIONS 119-120 |
| FB-026 | "Could you do some research specifically into making better SFX? Your capabilities are too basic and retro, I want more punchy and power sfx. Dont misunderstand the current sfx is good, but it's still too old timey nintendo cartooney gamey." | **built** the research (RESEARCH "Punchy sound, not cartoon sound") and the new kit in audio.js; **question** QUESTIONS 119 (which route) |
| FB-027 | "just added the victor clip to downloads" | **built** tracked into `dev/refs/victor` (CS-155) |

## THINGS_THE_ USER_WAS_WONDERING.md

| # | The user | Status |
|---|---|---|
| FB-W01 | "All counters need an air variant, with distinct poses more matched for air use, star for example needs an air freindly pose, thunder clap and flash needs to be Z axis to begin with, same for dragon as well, release too." | **open** CS-143 |
| FB-W02 | "DESTRUCTABLE ENVOIRNMENTS." | **open** CS-121 |

## 2026-10-01 evening (after the 10-01 build)

| # | The user | Status |
|---|---|---|
| FB-020 | "The level 3 charged attack isn't nearly as visually impactful, cool or fun as victors... Also it keeps getting blocked, I think level 3 shouldnt be blocked, it should break enemies gaurd." | **built** CS-155 (2026-10-01 night): every beat its own clip from the clip, crescents, cyan ghosts, the burning wall, new sounds; every hit breaks a guard |
| FB-021 | "The wheel's ending on nothing is good, it does look like a bunch a turd on the ground though, should be more like stone particles flyin about" | **built** CS-156 (2026-10-01 night): stone chips and grit thrown along the spin, cut lines instead of the stain |
| FB-022 | "Also why can't I parry fall damage??" | **built** CS-157 (2026-10-01 night): the ground is a blow from below; the one parry answers it (GDD 1.5) |

## 2026-10-01 playtest (built in 8ce61b9, CS-142)

| # | The user | Status |
|---|---|---|
| FB-001 | "Counter kills are beautiful and perfect" | **approved** (BOARD DONE) |
| FB-002 | "I like the sliders for tuning alot, but our UI in general needs a revamp, all be it that's a much bigger pass, also not enough sliders, give me even more tuning options." | **built** more sliders (CS-142); **open** the UI revamp, CS-127 |
| FB-003 | "The colors improved on counters are nice, but I wish that the parry bars also represented which counter am I on right now, with some kinda rough indicator how long until the next one, previous one, etc." | **built** the Counter ladder on the HUD (CS-142) |
| FB-004 | "Thunderclap pose is indeed improved but at some points it still doesn't quite add up, he's randomly up and then back down again without a clear transition or intent." | **built** the pose held (CS-142); **built** CS-158 (2026-10-01 night): one low family matched to the clip; no more rising 40 cm per flash |
| FB-005 | "Mercy kill does look alot better, the death animation is just a bit sad though, the character in the crouching pose just turned 180 degrees, clipped through the ground and disapeared." | **built** the body laid on its side, motes (CS-142) |
| FB-006 | "The brutal kill is great, keep the blood red not green and the SFX for both mercy kill and brutal are not great" | **built** red blood, new sounds (CS-142) |
| FB-007 | "I see the lightshafts indeed, all be it, I have a feeling they can look much prettier than they currently do, they don't look great yet" | **open** CS-133 |
| FB-008 | "Even though there's no impact frame with the wheel when nobody's there, it now feels a bit unstisfying, as if it never ended... which isn't great, it does need a conclusionary feeling without feeling like it acc hit something." | **built** the wheel bites the stone (CS-142); its look followed up in FB-021 |
| FB-009 | "The wave is much much more sane now, it does however now lacks some sfx at the smaller levels" | **built** `Sound.waveRoll` (CS-142) |
| FB-010 | "We need FAR more marks in the world, I really really really badly want a physics based, destructive envoirnment, where every little player's move leaves a visible impact on the environment, maybe something even more needed now to look into Bruno Simon's guidance." | **open** CS-121 (louder), CS-125 |
| FB-011 | "Let's do resonance in a different way, maybe DMC style combo grade system?" | **open** CS-136 (research first) |
| FB-012 | "I like that I can summon 60 dudes, make it unlimited though." | **built** (CS-142) |
| FB-013 | "Catch cut works now, all be it, it isn't exactly great. Visually I mean, I was thinking more in the lines of Levi Ackerman, in S3, in the Arfumi Imai cut, he grapples a guy from a distance, launches himself into the guy and uses his blade with his iconic grip style to cut through the guy." | **open** CS-137 (a reference-pipeline candidate) |
| FB-014 | "Damage numbers are still alright, it's okay though, we have too much samurai, japan katana lingo and feel already going on, we'll eventually fix it all when we do a lore pass." | **open** CS-138 (later, with the lore pass) |
| FB-015 | "Yeah the counter failing on a single hit is good if being mid charge, idk how the wall could have protected you inside it to begin with" | **approved** |
| FB-016 | "Star is great too, I like just nuking the whole battle field." | **approved** |
| FB-017 | "Grapple is still not letting go in time, but it's oke, this is fine, I let go and time myself using the jump button to cancel out of it" | **noted** the user is fine with it; no change |
| FB-018 | "I havent tested the iPhone audio but the UI and game palcement accoutning for dynamic island is indeed much nicer" | **approved** the layout; the phone audio still in TO_TEST |
| FB-019 | "ALso why can I move forward when charging a jump" | **question** QUESTIONS 114 |
