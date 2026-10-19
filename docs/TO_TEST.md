# To test

Only what needs your eyes, ears or thumbs, after the agent has checked everything a script can (the user, 2026-10-13: "stop making me test
these things, you are able to test them yourself"). Played sections leave the same day: approved to BOARD.md §5 with your words, the rest
to the board. Everything before 2026-10-13, night: `docs/archive/TO_TEST_to_2026-10-13.md`.

## The heads, from your sheets (2026-10-18; CS-208, FB-976, FB-978)

You: "I asked an image gen model to create a reference sheet for both Vee and Clyde's face shape that I want", then of the first build:
"Those heads look godawful. My god, did you not review them from every angle?" You were right: I had matched outlines, not the head; in
clay Clyde's was a slab with a flat front and Vee's a wedge. Rebuilt from the sections: at every height an oval, as your detail sheets' top
and bottom views draw it; then as the hull of your sheets' silhouettes (right outlines, no planes inside); now sculpted the way such a
head is made, from a dozen primitives joined smoothly and tuned to your face sheet's three views (it governs the shape; the detail sheet
the features): a skull, a face, a brow over the eyes, the eyes' sockets, the cheek planes converging to the chin (Vee's a fine point,
Clyde's squared), the jaw's underside climbing from the chin, the nape narrowing into the neck, the whole head set back over the neck. Pause → **Try options → Vee → Her head** and **Clyde → His head**
(localhost): Today's (the default, untouched) or **The sheet**. The horns are a separate option, not built yet.
In the game at 2 m from the game's camera, the eyes on, with the hair, without and with the horns, front, 3/4, profile and back beside the
play camera: the top rows of the two eight-view sheets below (2026-10-18, after your 2 m photos: the grid four times finer, Vee's skull drawn
in behind and her beak softened, Clyde's face one plane from brow to chin, the horns round cones).
Your detail sheet's eight views with the game's head outlined over each, then the game's head in clay and as a silhouette, the same views:
**dev/refs/heads/2026-10-18_vee_head_eight_views.png**, **2026-10-18_clyde_head_eight_views.png**.
- [ ] **The sheet or today's, for each?** Also from the play camera and with the hair on.

## The heads, rebuilt: a third option (2026-10-19; CS-208, FB-984, FB-985)

You, of the sheet heads: Vee "slightly better, but it still doesn't look great ... the eyes not sitting right or some parts being too pointy
or too slim"; Clyde "just godawful. It doesn't feel like you account for the hair and eyes at all... or the overall look ... honestly decide
is this a character good looking enough for us to ship". So a third head, built the other way round: the envelope first, read off your
face sheets' own outlines row by row (at every height the half-width from the front, the face's front and the skull's back from the
profile, each row's front and back with their own squareness: a round skull, a jaw with corners), then the features sculpted onto it and
judged with the hair and the eyes on, at 0.7 m, in every view: a brow over the eyes, the eyes set in shallow sockets and turned up at the
outer corner as your eye panels draw them, cheekbones under their outer corners, Vee's nose and soft chin, Clyde's heavy brow, median
crease, square jaw and short lower face; Clyde's slicked-back cut refitted to it with the hairline buried (every lock rising out of the
scalp, the lift coming on over the crown). Pause → **Try options → Vee → Her head → Rebuilt** and **Clyde → His head → Rebuilt** (localhost).
My own verdict, as you asked: I would ship both. The three heads side by side at 0.7 m, hair and eyes on: **dev/refs/heads/2026-10-19_rebuilt_hq_close_vee.png**,
**_clyde.png**; at 2 m and from the play camera: 2026-10-19_rebuilt_2m_*.png.
- [ ] **Rebuilt, the sheet or today's, for each?** Up close, from the play camera, and in a fight (the eyes' expressions are the same system).

## Combat Gods hits (2026-10-17; CS-050, CS-222, RESEARCH "Jhanzou's Combat Gods" part 8)

On localhost, pause → **Try options → Both → Combat Gods hits** (Classic is A and unchanged; nothing is default; the parry is untouched).
B is the films' recipe: weight as the sub's length and the snap's height (a light cut ~70 ms of lows, the launcher 250, the finisher's
crack then a low tone held ~0.7 s), no ring on any hit (Classic's heavy cuts ring for a second), a heavy cut's whoosh rising into the
contact with the music and the world dipping under it from the moment it starts (−7 dB; −21 before a finisher), everything on the contact.
As loud as Classic, cut by cut (within 1.5 LU: the films' hits rise 0 to 2 LU over their score; weight is shape, not level). Checked by
script: A never runs the new path; B plays each hit, dips and leads the launcher before its blade lands (the check "Combat Gods hits").
**Not checked:** in a real fight beside the music; on the phone; co-op (the lead follows your hero, and your partner's if their attack is
known here); a light cut's sound still lands with its flash, not the films' 12 ms ahead (the flash is fx.js's).
- [ ] **A string into the launcher, then the finisher:** heavier as it goes, by its body and not its volume?
- [ ] **The whoosh and the dip** before a launcher or a finisher: do you feel it coming, or is the music dropping out a distraction?
- [ ] **Guarded cuts and your own guard** (a short bright clash, no clank): still telling you they're counting (it rises each block)?

## The phone, after her iPhone session (2026-10-17; CS-119, CS-222, FB-943 to FB-954)

Live on the site (fixes to what she found, no flag), on the iPhone held sideways. Checked by script: the layout check at seven phone sizes
both ways round, both schemes, both heroes; the four shared buttons pinned to one place; Summon opens on the enemies and pause says it second;
the other hero ready a second into the Playground (a first swap 130 ms → 65 ms on an M4, the rest ~25 ms: the frames themselves); the swap's
camera settles in 0.37 s (was 1.0); the radar 1.5×; the reload hint three times only (dev/scenarios/swap-time.js; the check phoneFindable).
Pictures: dev/shots/cs119-*.png. Not checked: a real iPhone (the swap's time there), and how bright 65% looks on an OLED.
- [ ] **The buttons at 65%** (Settings → Touch → Button opacity still moves them, now the real opacity): glass like the HUD's, or still too bright?
- [ ] **One layout for both:** parry, attack, jump and crouch where Vee has them, as Clyde too (his Blast where her Dash is; his second Fire, Reload, Kick, Meathook, Counter where they were). Easier to swap between?
- [ ] **The swap** (top right, the Playground): near instant? The camera now moves in under half a second; it still comes closer for Clyde, by design (asked).
- [ ] **The radar** half as big again: big enough, or in the way?
- [ ] **Summon:** the Summon button top left in the Playground opens the enemies; pause says "Summon enemies · go to a station" second. Found without being told?
- [ ] **Clyde's reload:** empty the gun: the bar under the crosshair is big, a line runs through it; tap Reload while it's in the gold. The hint under it shows three times, then stops.
## The eyes, a mockup (2026-10-17; CS-190, FB-967, RESEARCH "Jhanzou's Combat Gods" standard 12)

On localhost, pause → **Try options → Both → Eyes** (None is A, as approved; nothing is default). Two lit shapes on each shadow head in the
hero's white and nothing else on the face, the expression from what the body already does: **calm** at rest, **focus** in a fight (the lids
slant in), **strain** on a charge (a trembling slit), **hurt** for a moment after a blow (the inner corners lift, a flicker), **rage** on the
Counter (a bright glare), and a blink every few seconds. In a fight a thin level streak runs through each eye, as the films draw a glint in
profile and far off (Remake 0:39, II 2:01). **Combat mode** (C) turns them the canon's red in a fight after a beat dark, white again when calm.
Checked by script: none made on A, both heads on B, calm at rest, hurt on a blow, red on C (the check "the eyes"); sheets
dev/refs/eye/2026-10-17_eyes_close.png (every expression, both heroes), _eyes_play.png (the play camera turned 0° to 180°, and 10 m off),
_eyes_vs_film.png. **Not checked:** the phone's frame time; in a real fight (the sheets force each expression); a parry's dark (they dim to
35%, not out: QUESTIONS 175).
- [ ] **Do they say anything?** Turn to face the camera in the Playground, summon a few, charge, take a hit, Counter. Which expressions read?
- [ ] **The streak** in a fight: the films' glint, or a line too many? It is what finds a head from the play camera; the shapes alone are a few pixels.
- [ ] **White or Combat mode red?**
- [ ] **Anime's four** (2026-10-18, bigger eyes too; sheet dev/refs/eye/2026-10-18_eyes_anime_four.png): the eyes **lead the look** (they slide to the
  nearest enemy, or into a turn, before the head; idle, a glance now and then); **light trails** behind them at speed in a fight; a **star glint**
  the moment the Counter starts; **shock** (two trembling pinpoints) when a hit breaks your Counter's charge or takes a big bite; **dark** (all
  but out) while you charge the Counter, then the glint and the glare. Which of the four earn their place?
- [ ] **The talk test** (2026-10-18; pause in the Playground → **Talk test**, localhost; Esc skips): Vee and Clyde, 25 seconds after sparring,
  each beat's feeling in the eyes and the body under the line (sheet dev/refs/eye/2026-10-18_talk_test.png). The lines are a test script,
  not the story. Do the eyes and the body carry it? Which beats land, which don't?

## The sword trail, growing with the streak (2026-10-18; CS-239, FB-975)

Live everywhere: the white trail you liked is every hero's trail now. Chain parries in a fight and keep cutting: from about 8 parries a
ghost arc trails past the tip a few frames behind; by 20 the trail holds 143 ms of the swing instead of 90, a little brighter, its inner
fill in the streak tier's colour. Take a hit: back to plain white at once. Settings → Impact → **Trail grows with the streak** (0 keeps it
plain). Enemy trails keep their colours (red on a parry-only blow, gold on a heavy one). Pictures at 0, 5 and 20 parries from the play
camera and from the side: dev/refs/combat-gods/ours/2026-10-18_trail-streak_play.jpg, _side.jpg.
- [ ] **Cooler and cooler, or busier?** The ghost from 8 parries, the colour by 20; the finisher at 20 is the brightest moment.

## Combat Gods: the clash, kills, the jolt (2026-10-17; CS-239, RESEARCH "Jhanzou's Combat Gods", standards 6, 7, 11; its smear built in 2026-10-18, above)

On localhost, pause → **Try options → Both → Combat Gods: the clash, kills, the jolt → The films'** (Today's is A, unchanged). Four things, each timed
in the films' frames (24 a second). **Reworked the same evening** (the user, with B on: "I kinda don't notice a thing...?"): every cut's
smear, the one on screen all fight (rig.js), now fills the blade's whole arc from the hilt in solid white for 2 to 3 film frames
(today's is a thin band at the tip), and a clash lifts the whole frame (a parry's frame from the play camera: 31 to 66 of 255).
What a player sees differ in the first second, from the play camera (dev/refs/combat-gods/ours/2026-10-17_play-camera_A.png and _B.png):
the parry washes white for a frame, a ring and floating dots follow it, each cut leaves a white crescent the size of the swing, and the
kill drops the picture to 28% for 42 ms (2 frames at 60 Hz, 5 on a 120 Hz phone). Also: Vee's chase crescent becomes a solid white fan
from the hilt, there for 2 film frames, then gone (today's hangs about 7, red-rimmed); a clash adds a soft white bloom over the figures for under 2 frames, a thin ring for under 3, and spark dots
that drift and hang 6 to 10 (the welding sparks and the parry's lights-out stay); every kill gets one dark frame, the whole picture at 24%
(never a parry); a heavy blow jolts the frame about 1% for 3 to 4 frames and then the camera is still, instead of the shake (the parry's
snap stays; light blows get nothing). Checked by script: each event rendered a film frame at a time, A above B
(dev/refs/combat-gods/ours/), the frame counts held by a check, today's play identical with A. Not checked: by hand.
- [ ] **The smear:** a white fan for a tenth of a second. Too bright on our black, or the films' punch?
- [ ] **A kill's dark frame:** felt, or a flicker? In a crowd, many in a row?
- [ ] **The jolt instead of the shake:** heavy blows, landings, Clyde's blasts. Does anything feel weaker without the rattle?

## Vee's legs and bob, against the film; charges hold still (2026-10-17, night; CS-238, FB-956 to FB-959)

The bob is back at the film's measure (Combat Gods' sprint rises 3.8% of the runner's height a cycle: hers now 6, 7 and 8 cm at a run, a
sprint and the charged sprint, where the stilling had left 2 to 3), the hands still. Her legs have their own swing, after the film's cycle:
the heel kicks up behind, the foot comes through low and plants under her, no high knee parked out front; the posture you liked unchanged.
Any charge held keeps her hips still; a charge begun standing (a charged jump, the back dash into a charged sprint) holds her in place until
you let go; begun while sprinting, she keeps running. Picture: dev/refs/eye/2026-10-17_legs_vs_film.png (the film's cycle above hers).
- [ ] **Run, sprint, charged sprint, from the side and behind**: alive now, or still too smooth, or bouncing again?
- [ ] **Her run on the films' (FB-974)**: in a fight (the blade out), run, sprint and charge a sprint: the sword arm and blade one line straight back, the off fist up before her face, as Combat Gods' runners hold it (dev/refs/eye/2026-10-18_run_films_c.png). Out of a fight (sheathed) her hands keep the hilt as before: should that run take the films' arms too?
- [ ] **The trousers at speed (localhost, FB-973)**: from a run up they wrap your legs (up to 60% narrower at a full sprint), standing and walking as approved: do the legs read now, and do the trousers still feel like hers? Picture: dev/refs/eye/2026-10-18_trousers_after_hotfix.png.
- [ ] **The legs**: less goofy? (The floor-length trousers still make the folded stride a block where the film's legs are lines.)
- [ ] **Charge a jump standing, then hold Shift after a step back**: does staying put feel right?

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

## The freeze on a hit, as a trial (2026-10-15; Q139, FB-808)

- [ ] Pause → Try options → **The freeze on a hit**. Today's: a parry holds at most 55 ms, a kill up to ~160 ms, the dive's landing up to
      300 ms. Every freeze 55 ms: those hold no longer than a parry. Play a few kills and a big dive with each. Which sells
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

### 2026-10-19: Codex head refinement (CS-208, FB-983)

On localhost, pause → Try options → Vee → **Her head** / Clyde → **His head** → **The sheet**; Both → **Eyes** → the films' eyes.
Smoother brow transitions, Clyde's wider lower jaw and eyes fitted onto the face. The original head remains “Today's”.
Before/after and eight-angle clay sheets: `dev/refs/heads/2026-10-19-codex/README.md`.
Script-checked: the eyes stay on the skin at near/far distances; expressions, ordinary idle/run/jump, and real AI hits on both heroes.
- [ ] Does Clyde's face now read closer to the sheet, with his hair on? Does Vee keep the improvement you liked?
Unfinished: Clyde's hairline and rear jaw/neck contour still differ from the sheet. Physical iPhone performance not measured.
