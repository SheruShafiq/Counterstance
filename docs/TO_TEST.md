# To test

Only what needs your eyes, ears or thumbs, after the agent has checked everything a script can (the user, 2026-10-13: "stop making me test
these things, you are able to test them yourself"). Played sections leave the same day: approved to BOARD.md §5 with your words, the rest
to the board. Everything before 2026-10-13, night: `docs/archive/TO_TEST_to_2026-10-13.md`.
## Vee's hair, four more (2026-10-17; CS-208, FB-940)

You liked Fuller ("I like the little upgrade he did, it looks nice") and asked for options. Fuller and Today's are untouched; four new
ideas sit beside them in pause → **Try options → Vee → Her hair** (localhost), each one idea for "slick, clean, always effortlessly cool",
judged against Combat Gods, where a figure at speed is one line:
- **Whip:** the samurai's high tail. One lock from the crown, bound in a short cuff, leaving near level and streaming back at a sprint
  as one line off her head. No face locks.
- **Swallowtail:** the same high tie, the fall forking into two long blades: a V from behind, two lines streaming at speed.
- **Bound:** tied low at the nape, the tail wrapped in bindings down its length to a short brush; it swings down her spine like a rope.
- **Crop:** short, no tail: swept across from a side part, short points at the nape that stream back when she runs, one long blade
  past her jaw on one side.

Sheets (the play camera, the side and behind, standing, running, sprinting; all six options so you can compare):
dev/refs/vee-hair/2026-10-17_options_A_today.png … _F_crop.png; close-ups of the new four: 2026-10-17_close_C_whip.png … _F_crop.png.
Checked by script: no errors in any of the six. Two things I'd watch: Crop has no tail, so in co-op from a distance she loses the moving
line that tells her apart from Clyde (his cut is short too), and from behind its points read busy. A loose fall and a braid lost to the
ponytail on 2026-10-06 (FB-212, FB-225), so I didn't bring them back; Bound is the nearest, a wrapped tail rather than a plait.
- [ ] **Which one?** When you pick, the others are deleted.

## The fight's music: in, out and the end (2026-10-17; CS-020, FB-933)

You loved the phased music ("a DELIGHT ... I got goosebumps") but "It ends a bit awkwardly, the transitions in and out are not great".
The layers by heat, the parry's cut and the Counter's bowstring are untouched; the three doors are new, all on the music's own bar lines
(124 BPM; you are never put on a beat). **In:** when the first enemy comes within 30 m, the music waits for the next bar line (0.5 to 2.4
s), a short riser and a snare climb lead into it, a crash lands on the one, and devil 1's phrase starts from the top there, hook first.
**Out:** with no one near for 1.5 s, the band leaves on the next even bar line: the lead and the stabs on the last bar's one, the hook
on its three, the drums and the bass on the line itself, where the hook's last E rings over the low E and the bed carries on. If anyone
comes back before that line, the exit is called off and the layers come back on the next bar. **The end:** the last enemy down, the
band stops on the kill's exact frame under E minor on a gong (the old ending sat on the devil's Bb, unresolved), and the bed comes back
two bars later. In the Playground (localhost): any fight from its fights menu (Street fight is a good one). Checked by script
(`dev/scenarios/fight-music.js`: every door on its bar line, the hold, the final chord on the kill's frame, the parry's stab and the
Counter's restart on their frames) and rendered offline (`dev/refs/music/takes/fight-doors.mp3`: that scripted fight with the real stems).
Not checked: by ear in play; against the Combat Gods films' sound.
- [ ] **The way in**: does the first enemy's approach feel like the song starting, not cutting in? Too long a wait for the bar?
- [ ] **The way out**: walk out of the ring mid-fight and come back: no seam? Leave for good: does the band bow out, or still feel cut?
- [ ] **The end**: the last kill's chord: final enough, too big, too long? (A Counter that ends the fight plays both, the chord softer.)

## The sound in a busy fight, on the iPhone (2026-10-16; CS-050, FB-893)

Your wife's wave: "her audio was bugging and lagging so hard ... the fps was just fine, the sfx was just dying". Measured, it wasn't too
many sounds at once (a 4-enemy wave's busiest second takes 6% of the audio thread in Safari's engine); it was a leak. Every finished
hit and shot left part of its sound running for good (Safari never lets a distortion stage or an echo go quiet on its own), so a fight
piled it up until the audio choked: one Clyde wave left 13% of the thread busy, every wave adding. Each sound now lets go once it's
over. It sounds the same (a busy fight renders -7.9 LUFS and -0.8 dB peak before and after). In production, on the iPhone: arcade from
wave 1, a few waves as Clyde (shotgun and reloads are the heaviest), then as Vee. Checked by script (check `soundLeak`: 68 of the
wave's distortion stages and echoes made, 68 cut, 0 left; check `soundBusLife`: 78 sounds through a bus, the last source ending 1.32 s
after its bus is made, the cut at 4 s; `dev/scenarios/wave-audio.js` in Chrome and WebKit). In iOS Safari 27 on the simulator (the
wave's 246 sounds replayed, no game around them): before, each wave left 21 to 200% of the audio thread running; after, 0 (within
±2%, the noise). Each sound alone, before and after: peak and loudness within 0.09 dB (the parry, a cut, a hit, the shotgun, the
shell, the dragon's crash, the Kagura ignition). The one waveform that moved: the shell's click when you reload, its first 50 ms
(the distortion's curve is now even on both sides; the difference sits 29 dB under the click). Not checked: a real iPhone.
- [ ] **Does the sound hold**, however long the run, on both heroes? If it still crackles, say when (which wave, which hero).
- [ ] **The reload's shell click:** the same as before, or crisper?

## The title's opening: once in full, then skippable (2026-10-16; CS-202, FB-745)

Your call: "No all first time visitors must watch the whole intro once, if they try to skip it by clicking around or esc or something then a
small red text should let them know that they can skip next time." A first visit (clear the site's data): after the first second, any
key, Esc, a pad button, a click or a tap shows a small red line over the skip hint, "// the opening plays once · skippable from your next
visit", for 2 s, again on each try; the score isn't touched. The second visit on: the same press cuts to black, the arrival's hit, the menu
at once, Pluto's loop fading in. Settings → Skip the intro still never plays it. Checked by script (check `titleSkip`): a first visit held
with the hint at 2 s (a key, Esc, a tap) and the hint fades; a second visit on the menu within 1 s (a key, a tap); the setting; a press at
0.5 s never skips. The phone size after a first-visit tap: dev/shots/phone.png (`--arg title=1`; `title=2` a second visit).
- [ ] **The red line:** readable, and small enough?

## Vee's hair, fuller (2026-10-16; CS-208, FB-930)

On localhost, pause → **Try options → Vee → Her hair → Fuller** (today's approved blade tail is "Today's"). The same high tie, arc and
length; a fuller root that holds its width before it points, five locks fanning into a brush (from behind a mass, not one spike), the tips
curling softly out off her back, the face locks fuller ribbons to the collarbones. Checked by script: close-ups from every side in clay,
the game's look and silhouette (dev/shots/close_vee_hair_A.png, _B.png), standing, run, sprint, stop and turn (hair_vee_A.png, _B.png), no
errors. One thing to watch: running, the face locks stream back over the side of her head (today's do too, thinner).
- [ ] **Prettier, or busier?** Behind her, beside her, and at a sprint.

## Vee: the animation pass, one switch (2026-10-15; CS-238, FB-829 to FB-833)

On localhost, pause → **Try options → Vee → the animation pass → The pass** (the only Vee row now; the user: "I need it all consolidated
into a singular pass"). Off is today's Vee. On, all of it at once: the sword at her hip and the motion pass's moves (its sprint skim, dive
coil, ink in the air: picked for you, you never chose), legs that plant and push like Clyde's, each wind-up slower with a held beat before
the cut, every freeze on the blade's fastest frame, her hips driving each cut, parries and hits she visibly takes, limbs that never fold past
a body, and trousers that flow without shaking. Checked by script: the pass on through the eye, no errors; off, every changed path gated
on it; the trousers' jolts measured (at a walk 1.9× her leg's today, 1.2× with the pass; a jump from standing 1.7× → 1.0×).
- [ ] **Run, sprint and charged sprint on your drawn line** (2026-10-16, late night): the faster she goes, the lower she drives: at the
      charged sprint (Shift while sprinting, hold, let go) her hips sink, the front foot lands under her chest, the back leg pushes off long
      and straight, her body one line from that foot to her head (59° from upright; your drawing ~65°), both arms and the blade riding
      up behind her. The sprint is the same, less (46°); the run less again (38°). **Watch from the side** (orbit the camera round her) and
      from behind as you play. Pictures: dev/refs/eye/2026-10-16_line_v2.png (side), _line_play.png (the play camera: from behind the lean foreshortens, so judge it in play). Too low, about right, or further still?
- [ ] **The jog, 2B's way** (2026-10-16, late night; a part-tilted stick, the phone or a pad): blade out, the elbows bent near square, the
      hands low by her hips swinging small against the legs, a light lean, her feet onto one line; sheathed, the walk's arms with a light
      lean (your sheet). **Watch from the front and the side.** Pictures: dev/refs/eye/2026-10-16_jog_v1_side.png, _front.png, _jog_play.png (the play camera). On a
      keyboard there's no jog speed: Walk (the walk/jog key) is a 1.8 m/s walk, Run is 7.2. Should that key give a jog with the pass?
- [ ] **Each grip through the speeds** (2026-10-16, late night): reversed (in a fight), forward (just after a cut: its blade now trails
      behind her by the run instead of poking ahead), sheathed (out of a fight: both hands on the hilt at a run, the drawn pose with the
      blade home at the charged sprint). Pictures: dev/refs/eye/2026-10-16_grips_v1.png (side), _grips_play.png (the play camera).
- [ ] **Two hands after a parry** (2026-10-16, FB-890): parry once on the reversed blade, and she spins it into both hands; keep fighting
      and she keeps them; 7 seconds with no cut, parry or hit and she goes back to one hand (5 to 10 was your range: 7 to start).
- [ ] **Walk, jog, jump, sprint**: do the trousers flow without the wiggle ("freak out if am just walking too fast or do a normal jump")?
- [ ] **Her string and parries**: the held wind-ups (about four frames slower a cut: worth it?), the hips into each cut, a parry and a hit
      you can see her take.
- [ ] **The whole of her**: better or worse than today, and what's the first thing that's wrong?

For both heroes, separately: **Body and contact → Driven** (Codex's layer: the hips drive every cut, readable reactions, stepping feet;
Clyde and the enemies too) and **The limbs' limits → Soft and floored** stay their own rows (Q167).

## Embodied combat — developer options on main (2026-10-15, CS-234)

Use the same current main build on both machines (protocol 18; refresh both after updating). On the remote preview, unlock developer mode at `#dev` first (main’s existing gate); localhost already has it. Pause → **Try options → Both**; all three rows start at **Today's**.

- [ ] **Body and contact → Grounded**, then **Elastic**: running into a cut, chaining cuts, taking a hit, parrying, Clyde's shotgun and boot. Do attacks feel more solid and connected, or does the character look stiff and held back? (Q167.) Compare Today's immediately. For Vee, step into range of a ronin and try grounded cuts against its guard and a normal parry: the wrist should close small gaps without dragging the whole body. Larger gaps still exist.
- [ ] **Close sword parries (2026-10-17):** with Body and contact on Grounded, parry a nearby ronin. Both wrists now share a short correction, then release into recoil. Does the contact read better without looking held? Compare Today’s. In co-op, refresh both machines and use the same choice. Scripted ownership, cancellation and transmission are already checked.
- [ ] **Impact composition → Directed:** a parry during several hits and breaking props. Does the direction read better, and can the steel still lead the sound?
- [ ] **Rubble contacts → By material:** break wood, pots, vents, tiles and pillars. Metal should rebound farther; stone should grip; pieces should settle onto faces, bounce off walls and knock other settled pieces loose. With **Directed** enabled too, listen for short scrapes and rolls as the fight quiets. Are they distinct without becoming chatter?
- [ ] **Co-op feel:** the partner’s body/reactions and simultaneous parries. The scripts check transmission, resets and hero switching. **Phone feel:** ordinary play and a busy rubble scene; physical-device smoothness and listening remain unverified.

The scope and measured evidence are in `docs/EMBODIED_COMBAT.md`. This is a playable foundation on main, developer-only and off by default; the larger feature set is unfinished.


## The freeze on a hit, as a trial (2026-10-15; Q139, FB-808)

- [ ] Pause → Try options → **The freeze on a hit**. Today's: a parry holds at most 55 ms, a kill up to ~160 ms, the dive's landing up to
      300 ms. Every freeze 55 ms: those hold no longer than a parry. Play a few kills and a big dive with each (\ swaps them blind). Which sells
      the weight?

## Upright: the way out, and Play upright (2026-10-14; CS-119, FB-745 to FB-749)

Checked by script: the stick survives a lost thumb, a throwing audio and the edge swipes (`stickNeverStuck`); the way out names 12 apps'
browsers from their user agents; Play upright's buttons fit 4 upright sizes (`phoneLayout`). What only a real phone can tell:
- [ ] **In Instagram:** send yourself counterstance.vercel.app in a DM, open it there, upright. Does it say Instagram's browser? Is ⋯ →
      Open in Safari (or Open in browser) where it says (top or bottom right)? Does **Copy link** copy? And sideways, does Instagram's
      browser turn at all? (No source could say.)
- [ ] **Rotation lock on**, in Safari: does the screen say how to turn Portrait Orientation Lock off?
- [ ] **Play upright** (localhost only: `npm run dev`, then `http://Sherus-MacBook-Air.local:8770` on the phone): upright, tap Play upright.
      The stick in the lower left, the buttons in two arcs on the right, the HUD in two columns along the top, the view widened. Worth
      finishing, or is the way out enough?

## The settings and menus, presented (2026-10-14; CS-202, FB-726 to FB-728)

- [ ] Settings (title → settings, or `#settings`): ten sections; is each setting where you'd look for it? Does anything feel misplaced?
- [ ] Change a few, see the dot; "reset this section" puts them back. The screen keeps one size whatever the section.
- [ ] The title: seven rows (continue or new, explore, arcade, playground, hero, co-op, settings). Controls and How it plays are tabs in Settings; How it plays is in pause too.
- [ ] Pause in a fight: your commands first, the tools under ## dev.
- [ ] Pause → Try options → **Settings: the layout**: Panel or Full screen. Pick one.

## The phone, rebuilt on Genshin and PUBG (2026-10-13, night; CS-119, FB-685 to FB-688, FB-708)

On the iPhone, from counterstance.vercel.app. Classic and Modern are gone; each hero has a scheme from the games you named (RESEARCH
"Phone controls"), and Settings → Touch gives either hero either one.
- [ ] **Vee, Genshin's way:** Parry in the corner (the biggest), Attack beside it (tap: the combo, hold: the charge), Dash above (the
      sprint and the dodge), Jump, Crouch (held in the air: the dive), Hook, the Counter (its ring is your Weight; it glows when you can
      afford one), the Ability. Walk into a wall to climb it.
- [ ] **Clyde, PUBG's way:** a big Fire where your aiming thumb sits, a second Fire on the left by the stick, Crouch in the corner (at a
      sprint a slide, held in the air the meteor), Jump on the edge, Reload by the fire, Blast, Kick, the Meathook, the Counter, the Ability.
- [ ] **The swing (Vee):** hold Hook. It picks a rooftop beside your line and swings you past it; let go to fly on; keep holding and it
      bites the next one by itself. Does it feel like Spider-Man?
- [ ] **The sprint lock:** stick to full tilt, keep pushing up onto the lock that appears, lift your thumb: the run keeps going. Touch the
      stick to take it back.
- [ ] **The swap:** in the Playground, the other hero's letter under the radar.
- [ ] **The HUD:** one strip along the top, nothing under your thumbs.

## The settings show themselves (2026-10-14; CS-139, FB-691)

- [ ] Pause in a fight, Settings: point at a row (or move to it with the arrows) and the window to the right of the list films it, live,
      in the game itself: a parry every two seconds for the darkness, the flashes, the ink frames; a cut landing for the damage numbers, the
      hit-stop, the shake; the roof cracking for the marks; the lamp in the rain; the game's own camera for the field of view. Change the
      value and watch the next one. The rows you hear play a parry; the ones that change how it runs say what they do.
- [ ] On the phone: the sections as tabs along the top, rows a thumb can hit, the window beside the list.

## Clyde's weight, his beam, his chain; Vee's charged thrust (2026-10-14; CS-222, CS-207, FB-698 to FB-703, FB-707)

- [ ] **Clyde's shots:** a click at point blank pushes him half as far as before. Shift, a blast jump, a slide blast: each lands with
      weight now (the camera punched and kicked, the lens split, a shockwave on the ground). Hold the click to load two or more shells:
      that shot holds a beat, flashes and takes an ink frame. More oomph, or too much?
- [ ] **Clyde catching a beam:** low and braced into it, the split out in front of his hand, his feet skidding back.
- [ ] **The meathook:** the chain drawn as links and heard rattling in, a clank as it bites; hook one in the air and he arrives up there
      and hangs a beat; click any time in the last ~half second of the reel (the ring gold) and it fires as he arrives: POINT BLANK.
- [ ] **Vee's thrust, charged** (Try options → Vee → the animation pass on): at a sprint or out of a dash, hold Attack: she runs on coiled,
      a level every 0.3 s (the first free, 2 Weight each after); let go. The Flash is gone; a tap is the thrust as it was.

## The phone at launch (2026-10-13, night; CS-119, FB-681 to FB-683)

On the iPhone, from counterstance.vercel.app (the agent can't hear iOS Safari, so this one is yours):
- [ ] **Black from the first frame:** no dark blue while it loads; the page was `#07060a` until the menus' skin loaded, now `#000` from the start.
- [ ] **The title's score after Tap to start:** the opening chord and Earth's beam, not only the rain. (iOS starts sound only when a finger
      lifts; the score's engine started on the finger landing and never asked again. Every audio engine now asks again on the next lift.)
- [ ] **No shader question on the first screen** (FB-749): the phone goes straight to the title, and the shaders prepare behind the intro. Settings → Graphics keeps the row and its warning.
- [ ] **Earth at once:** the title opens on a soft Earth that sharpens a moment later; the next launch shows the sharp one at once.

## The prologue: New Game to the wedding (2026-10-15; CS-030, js/prologue.js, js/descent.js)

On localhost, Settings → **Story prologue** on (off until the first half hour is whole), then New Game, solo. It is watched, not played (FB-681): Esc skips the whole of it.
- [ ] **The descent and the montage:** the title's lens punch, the fall through Pod Row's glass, the mothers as shadows on curtains, then birth to the wedding as one cutscene the length of Juvenile Affection (the wedding on its lift at 0:47). Work in progress: CS-030 says what comes next.
