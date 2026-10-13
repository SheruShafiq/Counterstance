# To test

## Everything open to play and review (2026-10-13; the user: "give me a full list of everything that needs testing and review")

Tonight's order, by what has never been played. Every section below this one is the detail; the ones dated before 2026-10-06
belong to cards the board closed as "played without a note" (§5) and are kept only as history.

**A. On the iPhone, from counterstance.vercel.app** (all live since 13:45 today)
- [ ] **The phone pass** (CS-119): the controls' look beside the HUD; climbing by the stick at THE CLIMB (station 5) and THE HURDLES; Settings → Touch → Edit layout (drag, size, fixed or floating stick; cancel and reset); Assisted damage; Clyde's Kick; the prologue's skip button; Tap to start.
- [ ] **The performance pass** (CS-139): the "Prepare shaders at launch?" question, once; no first-use hitch in the Playground and each Explore district; Settings → Graphics (preset, resolution, frame cap, antialiasing, bloom, worker threads); the A/B wipe while paused in a fight; the cloth looking exactly as before. **The number I need:** F3's p95 and stall count over a few waves as each hero.
- [ ] **The making tools** (CS-232; unlock once: tap the build id 7 times, then the password): Pause → Save this moment (the share sheet, AirDrop to the Mac); Watch the last 10 seconds; any Try row's "…, blind"; the stutters line in F3; This fight's report; the Sound mixer; the Co-op stand-in.
- [ ] **The reviews' fixes** (CS-233): What's New closes on Got it (localhost only now); the build id on the title's foot; F3's honest frame line.
- [ ] **The settings cleanup** (2026-10-12): the title's `hero` row (Enter switches); the implant the only HUD; Settings → Performance; the skip instant.

**B. On the Mac, as both heroes**
- [ ] **The ink phrase** (CS-231): Try options → Ink phrase: Crackle, Crackle + ring, The whole phrase. On a Release of 12+ Weight, a level 3+ Kagura, Thunderclap or Star, a dive from real height, Clyde's meteor, a sprint or jump held past the ceiling. Pick one, or none.
- [ ] **The montage** (CS-030): Settings → Story prologue on, New Game: the windows, the birth, first steps, the vending machine and the run, the robot and the first parry, the walk home, the proposal and the wedding, the melody. Then **the descent previs** (orbit to Pod Row's two windows, the year rolling back).
- [ ] **Clyde's meathook, point blank made forgiving** (FB-570): a click just early waits for the gold. Easier, or still fiddly?
- [ ] **Clyde's basics, the parts never played** (CS-207): stopping at a run, turning on the spot, the slide, the wall run; the meteor leaves 1 HP.
- [ ] **The small animation batches of 10-07 and 10-08:** Vee's flourishes (the blood flick, the half-sheathe at the Wall's end, the spin after a heavy parry, the rest pose); Clyde's (the neck crack, the gun spun after a kill, the flip-cock, the gun on his shoulder out of the crater, his rest); his parries by limb and facing the blow; the brute's kick; the livelier chops; the varied blasts; the drum's shake. The one question for all of them: too often, too rare, any to cut?
- [ ] **The parry's darkness per hero:** approved, default undecided ("I havent decided what's default tough"). Play Vee at 50% and Clyde at none: is that the default?
- [ ] **Settings → Sound → Cached sounds** (on): does it sound the same as off in the same fight?

**C. With your wife (co-op, two MacBooks)**
- [ ] The desync alarm (both machines say when they stop agreeing) against the Co-op stand-in; the ink phrase's partner view (only the line and the echo on your screen: right?); the phone's Assisted damage beside a keyboard; the performance pass's cloth in co-op.

**D. To watch and read, not play**
- [ ] **Trailer v4, the rough cut** (`dev/trailer/out/v4_rough.mp4`, 107 s; `_phone.mp4` for the phone) and the eight draft lines in `dev/trailer/text5.json`: approve or rewrite them; a word on why v3 was rejected steers v4.
- [ ] **The story since 10-12:** Storyboard.md; Tombaugh section 3 (the town to move and fight in, a card per district); "Born the same night" (7735-09-14, across one street).
- [ ] **Decisions, docs/QUESTIONS.md:** 155 the prologue's grown-ups, proper bodies?; 156 Clyde at fourteen with his shotgun?; 158 which of the reviews' ideas go on the board; 159 the reviews' six story notes; 151 two settled rules lifted for Clyde (pickups and throws); 139 the 55 ms cap, parries only or every freeze?; 140 the phone's "Camera follows you" assist (it turns the camera by itself: keep, opt-in, remove?).

**Not for now:** Vee's motion pass and its three rows (work in progress, your word); the Sounds and Fight bed rows (the SFX pass is rejected, they come out next); Codex's branch (untouched, your word).

## The phone: Modern does the hard parts, the layout is yours, it looks like the game (2026-10-13; CS-119, js/touch.js)
<!-- go: playground 5 vee -->

**Live on counterstance.vercel.app since 2026-10-13 13:45: play it on the iPhone from there, as you asked.**

- [ ] **The look:** every button, the stick and the ability wheel are the implant's cut-cornered glass in the hero's colours (Vee red with a cyan parry, Clyde cyan with a pink one); a press flashes the lens's red and cyan split. Does it read as one game with the HUD?
- [ ] **Climbing by the stick:** in Modern, push the stick into THE CLIMB's wall (station 5) and keep pushing: up and over, no jump. THE HURDLES: push into them, over each. Does it ever grab a wall you only brushed?
- [ ] **Your layout:** Settings → Touch → Edit layout: drag a button, size − / +, stick: fixed or floating, done. Play: is it where you put it? Cancel and reset do what they say.
- [ ] **Assisted damage:** the auto combo's own cuts hit at 85% (Settings → Touch → Assisted damage). Feel the difference in co-op beside a keyboard?
- [ ] **New buttons:** Clyde's Kick (a tap kicks, beside a prop a hold lifts it); a skip button top right during the prologue's memories; the title says Tap to start.
- [ ] **What's New** is gone from counterstance.vercel.app (and its pause row and setting); on localhost it's as before.

## The performance pass: shaders at launch, Settings → Graphics, A/B, worker threads (2026-10-13; CS-139, js/gfx.js, js/jobs.js)
<!-- go: settings -->

**Live on the deployment too (2026-10-13). The phone's numbers are what CS-139 wants: F3's p95 and stall count over a few waves as each hero.**

- [ ] **The question, once:** on the first launch the title asks "Prepare shaders at launch?" with what each answer costs. Yes: at every launch, behind the title, every shader the dojo, the town's ten districts, both heroes and every enemy need is compiled (0.3-0.8 s on the M4; never before a fight). No: the row in Settings → Graphics reads "⚠ off: hitches the first time things appear".
- [ ] **No first-use freezes:** with it on, start the Playground and every Explore district: nothing should hitch the first time (measured: 0 new shaders entering a district, 1 in the dojo).
- [ ] **Settings → Graphics:** a preset (Low/Medium/High/Ultra; moving any knob makes it Custom), Resolution (540p-2160p or Native: 1440p is what the laptop drew before; on the 5K it now draws 2560×1440, not 3840×2160), Dynamic resolution (off), a Frame-rate cap, Antialiasing, Bloom, Worker threads. The first launch picked High and 1440p on the M4; the iPhone draws 720p fixed (no more automatic resolution).
- [ ] **A and B:** pause in a fight, Settings → Graphics, change Resolution, Antialiasing, Bloom, Cloth or the preset: the top shows the paused frame before and after, zoomed on your hero; move the mouse across it to wipe. Each side's frame time is under it ("about the same" inside the noise); **Measure every option** writes every choice's cost under its row.
- [ ] **Worker threads:** the heroes' trousers' cloth is worked out on other cores now (on by default). It must look and move exactly as before (checked: the same vertices, bit for bit); in co-op too.

## The reviews' fixes: What's New closes, an honest F3, a build id (2026-10-12)

- [ ] **What's New:** Got it closes it. It used to stay over the game until a reload. (Localhost only since 2026-10-13, FB-638.)
- [ ] **F3:** the frame line is the real interval between frames now, and stalls over 50 ms are counted. On the phone (Settings → HUD → performance overlay) play a few waves as each hero and read the p95 and the stall count: that is the number CS-139 wants.
- [ ] **The build:** the title's foot and the F3 overlay show an id like `r404 9990042` (the commit before the one you're playing); a saved moment carries it, so an old moment says which code it came from.

## The settings cleaned up, the skip made instant (2026-10-12)

- [ ] **Hero:** the title has a `hero` row (Enter switches Vee ↔ Clyde, remembered); Settings → Play as Clyde is gone. Arcade, Explore, the Playground start as the one picked (V in the Playground still switches).
- [ ] **The HUD:** only the implant now (readouts, status line and classic deleted). Fight a few waves as each hero: nothing should look different.
- [ ] **Settings → Performance:** Cloth that moves, Render resolution, Cached sounds, the performance overlay, together. The Poses rows are gone.
- [ ] **Skip the intro** (or any key on a later visit): the menu is there the moment the cut ends, no typing.







## Save a moment, and what's new (2026-10-12; CS-232, js/replay.js, js/whatsnew.js)

**Live on the deployment (2026-10-13). On the iPhone unlock once: tap the title's build id 7 times (or open the address with #dev), then the developer password.**
<!-- go: playground 10 -->

Any fight: press **`** (the key left of 1) or Pause → **Save this moment**, say what happened, Enter. The fight so far is saved as a file (Downloads; on the iPhone, the share sheet: AirDrop it to the Mac), and I replay it exactly.
- [ ] **Mid-fight, something feels wrong:** press `, type a line, Enter. Did it get in your way? Is ` easy to reach, or should it be another key?
- [ ] **On the iPhone:** Pause → Save this moment: does the share sheet come up, and does AirDrop to the Mac work?
- [ ] **Watch it again:** Pause → **Watch the last 10 seconds** (or Watch a moment file). Space plays, `,` `.` step a frame, `[` `]` the speed, C a free camera (drag, wheel), H the HUD, R records a clip, Esc goes back into your fight exactly where you left it. Does stepping through a parry show you what you wanted to see?
- [ ] **Blind A/B:** Pause → Try options → any row's **…, blind**: the versions shuffled and called Version 1, 2, 3. Play; `\` swaps to the next (or in Watch the last 10 seconds, "next version, again" replays the same seconds in it). Pick the one that feels better: the names come back and Copy my picks says it was blind. Useful for close calls, or too slow?
- [ ] **Stutters:** F3 now has a line `stutters N · shaders 3× (120 ms) · …`: every long frame, put down to what caused it. When the game hitches (on the iPhone above all), press ` (or Pause → Save this moment) and say so: the moment carries the log and I can rank the causes.
- [ ] **Co-op alone:** Pause → Co-op stand-in: a second player (the other hero) joins in about 10 s over the real co-op link and fights beside you; pick it again to send it away. Does co-op feel like co-op with it there (no slow motion, the partner's HUD)?
- [ ] **Out of step:** in co-op, if the two machines stop agreeing (no word from the partner, different modes, an enemy stuck far from where the host has it) for 2 s, a line says so and the moment saves itself on that machine. Tell me when you see one.
- [ ] **This fight's report:** after a fight, Pause → This fight's report: your parries' timing against the window as a chart (white early, gold caught in the grace, red outside), every hit and why (no press, a press just too late, one too early). Does the picture match how the timing feels? Is the window right?
- [ ] **The sound mixer:** Pause → Sound mixer, then play with it open: M mutes a kind of sound, S plays only that kind, and the bottom lists the last sounds by name (tell me a sound by its name). Does it help say what's buried?
- [ ] **On the iPhone and the other MacBook:** the making tools are hidden on the public site; unlock each device once (tap the title's build id 7 times, or open the address with #dev, and give the developer password; the installed iPhone app needs it once inside the app).
- [ ] **This panel:** it opens the first time a new build loads, with what to try and a button straight there. Useful, or noise? (Settings → What's new at launch turns it off.)

## Clyde's meteor: upright, then over (2026-10-13; CS-222, FB-669)

Pause → **Try options → Clyde: the meteor's pose → Upright, then over**. As Clyde, in the air, hold C.
- [ ] **While the blasts come:** upright, knees tucked, the gun straight up over him. Does it read as shooting himself down?
- [ ] **A breath after the last blast:** he pitches over head first. Does the turn read, or does it look like a glitch?

## The ink phrase on extreme moments (2026-10-12; CS-231, FX.phrase)
<!-- go: try -->

Pause → **Try options → Ink phrase**: try Crackle, Crackle + ring and The whole phrase (Off is today's game).
- [ ] **A Counter's biggest hit:** a Release that collects 12+ Weight, or the Kagura, Thunderclap or Star charged to level 3+. Three frames break into black and colour, then the bright things ring through the Counter's colours. An event, or noise on top of what's already there?
- [ ] **A dive from real height** (high enough to cost health), and Clyde's meteor the same. Does the break land with the ground?
- [ ] **A jump or a sprint held past the ceiling** (her legs smoke / the rig arcs): no break, just the ring, the echo of you left behind and (sprint) dry-brush streaks. Can you still see where you're going?
- [ ] **In co-op:** your partner's big moments show only the line and the echo on your screen. Right, or should their Counter break your screen too?

## The montage: New Game to the chapel doors (2026-10-10; CS-030, js/prologue.js)

Settings → **Story prologue** on (off by default until the whole first half hour is in), then New Game. Esc skips a memory. Play it once as each, and once in co-op.
- [ ] **The windows:** the fall over Tombaugh to one street; left and right pick a window, click goes in. Does choosing a window feel like choosing who you main?
- [ ] **Birth:** the room and the pod (any key skips to your part), then you are the baby: grey, upside down, shaking, the boot log typing (one line says PLUTO REGIONAL). Find her face and hold it: does it right itself in a satisfying way? Too long, too short?
- [ ] **First steps:** as Clyde, walk to her (too fast or too sharp and you sit down) and fall just short; as Vee, draw on the wall while he comes. Funny?
- [ ] **6-8:** walk to your half of the machine and hold F; it dumps; a drone; run. The first run.
- [ ] **14-15:** the robot in the scrapyard: the first parry. Does it land as a moment (the lights out, the laugh after)?
- [ ] **18-19:** walking home: the hands; he trips, she catches him (as Vee, press F); back to back, the sky.
- [ ] **The proposal and the wedding:** she kneels under LOVE TOWN (as Vee, F), he lifts and spins her (as Clyde, F); the aisle, "I do" (F), out of the doors, and Chapel Square at 23:57.
- [ ] **The melody:** a music box, then piano, then strings, the same tune. A guide until your own tracks.
- [ ] **What's missing on purpose:** the parents and the priest are stand-in bodies (QUESTIONS 155); the street, home and the oath come next.

## The implant's life, and its sounds (2026-10-10; CS-202)
<!-- go: playground 10 -->

The implant HUD (since 2026-10-12 the only one). Each part has its own switch in Settings (HUD damage, HUD on the beat, Counters clear the HUD, UI sounds).
- [ ] **Damage:** drop under 40% health: the frames break, labels corrupt, the radar drops to NO SIGNAL now and then; your numbers stay readable. Heal: a scan repairs it.
- [ ] **On the beat:** in a fight, the panel edges, the radar's sweep and the Weight cells keep the pulse's time. Subtle enough? Too much?
- [ ] **A Counter:** the HUD slides off, its name types out; get hit during one and your health comes straight back; after, the panels return one by one.
- [ ] **Death (solo or arcade):** the flatline, SIGNAL LOST, the log; retry reboots the HUD panel by panel.
- [ ] **Co-op with your wife:** her panel under yours; stand close and the two heartbeats fall into step (LINKED); parry together for the pulse down the cable; when one of you is down, the other's HUD gets the static.
- [ ] **The sounds:** menu moves and clicks (the old beep is gone); a Counter ready, a streak lost (Vee's steel, Clyde's gun), the flatline, the reboot. Too quiet, too loud, too much?
- [ ] **Also redone:** the arcade's wave tally and boss bar, the control hints.

## Vee's motion pass: everything you settled in the info dump (2026-10-09; CS-207, docs/VEE_MOTION.md)

**Work in progress again (2026-10-13, the user: "Vee's motion pass is work in progress"): don't judge it yet; the list below is what it was when it was last played.**

Turn it on: pause → Try options → Vee → **The motion pass** (off is today's). Play as Vee; the Playground's dojo is the easiest place.
- [ ] **New (2026-10-10):** the impale (dash or sprint, then attack); the string's branches (after the second cut: push forward + attack, pull back + attack, or wait a beat + attack); the reverse-grip flurry; zanshin at the string's end; the Flash only from the charged sprint. **Pick in Try options:** the dive (coil, stoop, kneel; each lands differently) and the sprint (bound, skim, glide); and the launch out of the backstep's blocks. Falls under ~20 m no longer windmill.
- [ ] **Fixed after your first play (2026-10-09, night):** stand a minute sheathed: the hair (hands behind her head, elbows out), the stretch (arms up out at her sides), never a two-hand hold round nothing; run sheathed (the hilt comes to her belly, both hands on it); the dancer's Wall with a few dancers (no more sinking to the roof; low blows met with the blade hung down); cut, then stand (the blade held low and forward until it flips back). **The blade's length:** the string's knife and the long thrust and wheel: gold light running out as it grows, a pale ghost as it shrinks. Obvious enough? The chart of everything she does: https://claude.ai/artifact/AmLAtcF6iComHf7fPpothG
- [ ] **The sword at her hip:** standing alone she sheathes after ~5 calm seconds (the blade up by her head a beat, then home with a click); an enemy near and it comes out reversed along her forearm (your wife's walk); cut and it's forward, then back along the forearm 1.6 s later. **R** puts it away or takes it out by hand. Does the reversed blade read from behind?
- [ ] **Stand still for a minute, sheathed:** contrapposto and breath, then (16 s) leaning on the sword, (34 s) her hair, (52 s) a stretch, or once in ten her dance (your wife's). Hurt (under 30 HP) she leans on the sword and breathes hard.
- [ ] **Walk and run in each grip:** a hand on the scabbard; running sheathed, both hands on the hilt; faster, she leans more and the arms reach back.
- [ ] **The parry:** her blade meets each blow ACROSS the attacker's blade where it arrives, planted, turning only part of the way; it stays near where it met instead of resetting. From reverse grip she takes it on the reversed blade, then spins it into two hands; from the scabbard the draw is the parry. Try the dancer's Wall. Does it look like Tanjiro?
- [ ] **The split:** a gunner's bullet met edge-on splits in two past her.
- [ ] **The six-cut string:** draw, return, the knife flurry (the blade shrinks), the long thrust (it grows: 5.6 m), the long wheel (grows; at the end she lets it go and catches it), the fall.
- [ ] **Throw b:** lock on (middle mouse) someone 8-16 m off and attack: she throws the blade into them, dashes to it, swings round them and kicks off. **Throw c:** press attack again during the last cut (the fall) and hold: the blade spins out 12 m and comes home.
- [ ] **The air:** a long rise, a float, falling with the arms up; jump off something high (6 m+): her arms windmill (the warning; tap C to land sliding: she tucks). The air string after a launch: each cut steps her round them; C plunges and pins them.
- [ ] **The slide:** a knee slide that drops in, lowers with speed, rises as it slows; the blade's tip drags sparks with its own sound.
- [ ] **The dash:** a sprinter's drive and a glide; standing, tap Shift: the backstep; **hold Shift standing**: she sinks into the blocks, the roof cracks, let go and she bursts into the charged sprint.
- [ ] **The charged jump:** Pitou's coil (a hand on the roof, the blade planted), the roof cracking; out of it, straight up like Superman.
- [ ] **The dive's landing:** your wife's pose (a knee down, a fist on the roof, the blade upright beside her). (The flash may hide it: say if it does.)
- [ ] **Also in today's game, a fix:** the plummet (C in the air string) had ended in the knees' stumble since 10-05, so its ground pop never ran; it lands as itself again.

## Clyde, only the shotgun now (2026-10-09; FB-480)

- [ ] **Play Clyde as you did the shotgun build:** nothing should be different, except Try options is empty and the old gun kit can't be chosen.
- [ ] **Run dry and press R:** the reload no longer jams on its own (it did every time); press again in the gold for the breaker shell.
## Vee's charged sprint (2026-10-09; CS-207, FB-473)

- [ ] The one rush now (the sprinter's form). You said none of the new poses are great: from the play camera, with the references beside it, what's off: the push-off leg's reach, the arm swing's size, the lean, the head, the blade? One line per thing.

## The parry's darkness per hero, the brute's kick, livelier chops (2026-10-08; FB-468 to FB-471)

- [ ] **Settings → Vee's / Clyde's parry darkness:** Clyde none, Vee 50% to start. Can you read his parries now? Where do you want Vee's?
- [ ] **The brute's sweep:** Clyde meets it with a big push-kick and shoves him back; the slam from above still takes the arm.
- [ ] **A dancer's flurry:** his body in each chop now (the sink, the turn, the arm whipping past and springing back). Cooler?
## Vee's flourishes (2026-10-08; CS-207, FB-458)

- [ ] **A kill:** the blood flicked off the blade in one snap; the next kill, the blade flipped to a reverse grip along her forearm and back. Alternating.
- [ ] **The end of a Wall:** half sheathed at her left hip, a click, drawn again (in place of the old flick).
- [ ] **A heavy parry, now and then:** the katana spun once round her hand at her side.
- [ ] **At rest after a fight** (6 s still, nobody near): the blade on her shoulder; the next time, her hand to her scarf.
- [ ] Any press cuts one; moving doesn't. Too often, too rare?
## The parry's darkness, Clyde's hands, his twirl (2026-10-08; FB-455 to FB-459)

- [ ] **Try options → Both → Parry darkness:** half as long is on now; also try "not as deep" (the world stays a third lit) and "as it was". Can you read Clyde's parries in one of them? Which for Vee?
- [ ] **His hands:** loosely curled at rest, closed running, flat for a chop, a fist behind a forearm block, round the pump to rack.
- [ ] **After a kill:** the gun twirled flat at his side, twice round, then racked. Different enough from the gold reload's flip?
## Clyde: parries facing the blow, the wave's kick, the neck rarer (2026-10-07; FB-452 to FB-454)

- [ ] **A blow from his side or behind:** he turns to it for the parry, then back to the crosshair.
- [ ] **A brute's ground wave:** the kick through it and the stomp after. Aggressive enough now?
- [ ] **Heavy parries:** the neck crack only now and then.
## Clyde's blasts, varied (2026-10-07; FB-438)

- [ ] **Blast behind him a few times running** (Shift moving): the gun goes round a different way each time (low along his side, over his shoulder, out wide, tucked under his arm), the free arm and the kick different too; the push the same every time. Varied enough? Any look you'd cut?
- [ ] **Under him** (jumps in the air): beside his leg, between his feet, out wide.
## Clyde's facing, the parry camera beat, Vee's rush (2026-10-07, late; CS-222, CS-207, FB-417, FB-418, FB-437)

- [ ] **Clyde's facing:** run without shooting: he faces where he goes; shoot, aim, blast or parry: he turns to the crosshair and holds it 1.5 s. Is 1.5 s the right length?
- [ ] **His facing, again** (the jitter fixed): blast around with Shift and jumps (he faces where he goes, never flips), then shoot on the run and sprinting (one turn to the crosshair, held 1.5 s after the last shot). Natural now?
- [ ] **Vee's charged sprint:** bounding and upright now (5.5 steps a second at 17 m/s, was 10). Better than "ducked down and taking 100s of small steps"?

## Clyde's flourishes and the drum (2026-10-07; CS-222, FB-402, FB-404, FB-405)

- [ ] **After a heavy parry** (one that drives him back): his left hand to the back of his neck, the head cracked right, then left (a pop each), chin up, the pump racked.
- [ ] **A kill:** the gun spun a full turn round his hand, caught and racked (it waits until you stop aiming; any shot cuts it).
- [ ] **The gold reload:** the flip-cock, the gun flung up and over backwards, caught low, racked by it.
- [ ] **Up out of the meteor's crater:** the gun swung onto his shoulder. **A new gun on the ladder:** brought up in front of his face and looked over.
- [ ] **At rest after a fight** (6 s still, nobody near): the shoulders rolled and the neck round, the barrel tapped twice on his palm; the next time, the gun on his shoulder.
- [ ] Too often? Too rare? Any you'd cut or want more of?
- [ ] **The drum flying up:** still shaking? (The first shot kicks, the rest he's braced.)

## Clyde's parries by limb, rebuilt (2026-10-07; CS-222, FB-374, FB-375, FB-380)

- [ ] **The dancer's flurry:** every cut met by his left hand, a knife-hand chop four different ways round, afterimages of the arm, a crack each. Fast enough? Obvious enough from the play camera?
- [ ] **The brute:** his whole arm and shoulder, leaning in on a braced back leg, then the shove that rocks the brute back.
- [ ] **Kagerō and the big ones:** the knee raised across a blow at his middle, the elbow from above, the sole at his shins; a ronin's thrust on the forearm; a low cut kicked away.
- [ ] **Projectiles and beams:** a fireball slapped off to the side (it bursts out there), bullets flicked too fast to see, a beam split on his open palm, lightning caught on it and run down through him.
- [ ] **The sound:** the shared ring stays; under it his own (a skin crack, a bone knock, a boot). No sword left in it (no shing, no scrape)? Each limb distinct?
- [ ] **The Wall's end:** he racks the pump (no sword flick).

## The HUD, the intro skip, the menus by mouse, the ring (2026-10-07; CS-202)

- [ ] **The skip:** press a key on the title, then any key while it flies: a cut to black, the arrival. Settings → Skip the intro: the first key goes straight to Pluto.
- [ ] **Menus by mouse:** pause (click a command), settings (click a switch, ‹ › on a value, a key's name to rebind), close.
- [ ] **The ring:** Settings → Earth's ring on the equator, reload: the real orbital ring with its elevators, Earth's tilt showing. Better than the station? Does the opening's sweep still land?
- [ ] **The icon and the loading veil** (add to the home screen again to see the new icon on the iPhone).

## Clyde: leaps, his left hand, his parries, the chain (2026-10-07; CS-207, CS-222)

- [ ] **Leaps:** blast along the roof and keep running: past ~9 m/s he leaps, and every landing chips and scorches the roof.
- [ ] **His left hand:** watch it rack the pump after a shot, thumb shells in as you hold to load, and reload a shell at a time from his belt.
- [ ] **The meathook as a chain:** steer with the movement keys while you're reeled in; it swings and sags.

## Clyde: the meteor, the crater, the point blank, the blasts' arms (2026-10-07; CS-222)

- [ ] **The meteor** (hold C high up): the dive's sounds and fire, him pitched over head first, swinging his feet under him at the end; **the crater**: a hole in the roof, the ink, the cracks glowing, him down on a knee in it. Worth it now? Too bright?
- [ ] **Shells per kill:** 2 a swordsman, 3 a brute. Enough?
- [ ] **The blasts:** hold Shift or jump a moment and watch the gun swing round first (behind: along his right side; under: beside his leg); is it still a fart?
- [ ] **The meathook's point blank:** a ring closes on them as you're reeled in; when it meets the gold one (a ting), fire: the gun kicks up, spins round his hand and racks.
- [ ] **Standing and running:** looser up top? Too wobbly?

## Clyde's basics: what's still to play (2026-10-07; CS-207)

- [ ] Played: low ready picked, the legs approved. Now his always (no row). Still to try: **stopping** at a run (he brakes, carries on over his feet, settles), **turning the camera standing still** (his feet stay put and step round), **the slide** (C at a run), **a wall run**, **left alone** a few seconds (a neck roll).
- [ ] **The meteor** no longer kills you: from any height it leaves at least 1 HP (it costs what a dive does).

## Clyde, every move a blast (2026-10-07; CS-222, GDD 3.7d)

- [ ] Pause → Try options → Clyde → Kit → **the shotgun (new)**; V swaps heroes in the Playground, Tab summons a group. Best with Both heroes → Reactive everything on.
- [ ] **Only the gun moves you now:** no double jump, no dash. Shift fires a blast behind you (standing still: in front of you, and it kicks you back; spam it); a jump in the air fires one under you (beside an enemy, down into them; on a wall, into it). Running, the jump off the ground, the slide, wall-running and climbing are still your legs.
- [ ] **Hold to load:** hold attack, jump or Shift and the shells click in (the count above your shells); let go and they all go at once: higher, faster, harder (three or more go through a guard). On the ground, hold jump for the launch.
- [ ] **Out of shells:** keep holding and Weight buys them (4 each: the gold ones); a tap does nothing. The reload starts by itself and it's long (3.6 s; the gold still saves you). Kills put shells back (1 a swordsman, 2 a brute, more for bosses), even past the magazine (the gold pips).
- [ ] **The meathook:** X at whoever has the gold brackets (near the crosshair): the chain from your barrel, and you're reeled in; jump to let go and fly past, Shift to blast out; 2 s to recharge.
- [ ] **No finisher:** Z on one lying down punts them.
- [ ] **The blasts' look:** the gun now points where each blast goes (a placeholder until the animation pass). Still a fart?
- [ ] Too stingy, too generous? The Playground's tuning panel, Clyde: Weight per shell, Shotgun reload.
- [ ] **Each gun moves you its own way:** the double barrel kicks twice as hard (two shells a blast); the drum, hold Shift or jump: a jetpack; the howitzer: every blast explodes (a rocket jump that throws whoever's near).
- [ ] **The meteor:** high up, hold C: the gun up, you're blasted down (keep holding: faster), and you crater where you land.
- [ ] **The meathook:** the bite gives you a shell; fire as you arrive (the gold ring): POINT BLANK, twice the shot.
- [ ] **The run:** chain kills (in the air, a different move each time, the big ones) and watch RUN n / 8 under your shells; the kill that reaches 8 is the finale. Does it feel earned? (Settings → Finale kills)
- [ ] Not in it yet: his Counters (the Sun Gun as the Gigaflare), his own animations, the phone's melee button.

## Reactive everything: the one piece again, the hits' rock, a cleaner get-up (2026-10-07; CS-224, GDD 8.1)

- [ ] Pause → Try options → Both heroes → Reactive everything → **reactive (new)**; fight with either hero (the Playground's Tab summons; ronin and a brute are good, a few crates around).
- [ ] **The ragdoll is gone** ("ragdolling a bit too much"): a thrown body tumbles whole again, as the one you loved.
- [ ] **The get-up** (on or off): they spring back up, a small hop, upright in the air, landing crouched, then back on guard. Cleaner?
- [ ] **Light hits rock them where they land:** a cut or a round to the head snaps it back; to the chest, the chest rocks; to the legs, a knee gives.
- [ ] **Vee too:** her heavy hits throw bodies (her blade's kills still come apart, harder). Her string, level 3 and her finisher keep them where they are.
- [ ] The clutter (approved) is as it was.
- [ ] Not yet: your co-op partner sees the bodies move but not turn; Vee's speed hits throw their own way.

## Vee's speed hits: the Flash (2026-10-07, rebuilt; CS-225)

**In one line: at speed, hold attack to draw, let go to flash; let go when the ring turns gold and it's free.**

- [ ] Pause → Try options → Vee → Speed hits → **speed hits (prototype)**; summon a few ronin (Tab) in the Playground; parry a few times first (each flash costs 2 Weight).
- [ ] **Sprint at them and hold attack:** she keeps running with her hand on the hilt; a white ring sits on the one ahead, shrinking as you close in.
- [ ] **Let go:** the flash, a streak through everyone on the line (guards don't stop it); she stops dead past them; the sheath clicks and they all go at once, thrown harder the faster you came (the rush: much harder).
- [ ] **Let go when the ring turns gold** (a tick, her hand burns gold): JUST, free and harder. Too early and the flash falls short; too late (grey) it's a normal one.
- [ ] **Chain:** press attack again as the cuts land: she flashes to the next one at once (2 Weight each; out of Weight, the chain ends).
- [ ] The air is exactly as it was. Placeholders: the poses (borrowed), the sounds (borrowed).

## The heroes dressed, lit and armed (2026-10-06, night; CS-220, CS-180)

- [ ] Both heroes in the model viewer (title → Model viewer) and in play: Vee's wide trousers and Clyde's baggy ones at rest, walking, running, sprinting, stopping, jumping, in the wheel and the dive. Calm enough now, or still too much? Too little anywhere?
- [x] Clyde's trousers (Try options → Clyde → Trousers, or the viewer's row): cargo (from your references, the default), plain, none; and his Wrap ends (at the side, or none). Which is him? (Answered 2026-10-06, night: cargo, "don't bother with pockets", a strap fewer, the knots at the ankles; then "SO are his pants!")
- [x] Clyde's console: deck, bracer, holo. Which is his? (Answered 2026-10-07: the deck, "a little bigger and more obvious to see": done, 11 cm now, the screen a panel of light, turned a little toward the camera behind him)
- [ ] Clyde's wrap knots: over each ankle bone and on the outside of each wrist, two ends each. They should hang clear of the floor at a stand and trail on the move.
- [x] Clyde's lines: a circuit's traces from his neck into his chest, up his spine from the core. (Answered: "ITS SO GOOD!")
- [ ] Vee's ribbon at her neck (a band, a knot behind her left ear, two loose ends); Clyde's wraps on his calves and forearms, their ends.
- [ ] The cores (the small of the back, just above the waistband) and the data lines: they brighten as your Weight grows and go out with every parry. Too few, too many, too bright, too faint? Watch from the play camera: the core is what you see most.
- [ ] Vee's katana up close (the viewer, the Side view) and in a fight: the curve, the bright edge line, the guard, the wrapped grip.
- [ ] On the iPhone: the frame rate with both heroes dressed (Settings → Characters → Cloth that moves, off, if it drops).

## Vee's hair, three new (2026-10-06, evening)

- [ ] Pause → Try options → Vee → Hair (or the model viewer's Hair row): ponytail (yours so far, the default), blade tail, sharp bob, swept to one side. Look from the side and running. Which is her, or what to mix?

## The model viewer (2026-10-06, evening)

- [ ] Title → Model viewer (the last entry), or pause → Model viewer (your game waits), or https://counterstance.vercel.app/#viewer. Drag to go round, scroll or pinch to come closer, right-drag or two fingers to move up and down, double-click to start over, Esc to leave. Try "Grey sheet" with the ¾ or Side view against a reference, and "From this device…" to put one of your pictures beside the model (or "Over the model").
- [ ] On the iPhone: the controls are one row you swipe sideways; "Hide controls" clears the view.

## Clyde's jaw and neck, Vee's feet (2026-10-06, evening)

- [ ] Clyde: the softer jaw (with the ridge, now built in, and his ears), the slimmer neck and the lower trapezius, from the front and the 3/4. Still "extreme", or now too soft?
- [ ] Vee's feet from the side, standing and running: no lit line under them, the shorter, slimmer heel. (The line was her right foot drawn inside out; Clyde's right foot had the same and is fixed too.)

## Vee from every side (2026-10-06)

- [x] Vee's feet (a foot in a sock), her chin and throat from the side, her thighs from the side: walk round her (and run, jump, land). (Answered 2026-10-06: "her feet are much better", the lit flat line and the heel: fixed above)
- [x] Her hair: pause → Try options → Vee → Hair: long and loose (default), ponytail, braid. Which one? (Answered: the ponytail, "only because it's the one that looks the most normal... I need something cooler for her")
- [x] Clyde's hair: the points flowing on their own in a run, a stop and a turn. (Answered: "happy with his hair")

## Vee, sleeker; Clyde's hair F (2026-10-06)

- [ ] Vee's body (2026-10-06: both heroes now start in their suits; nothing to switch on): run, jump, land, slide, a Counter. Then pause → Try options → Vee → Feet "flat" and Legs "as before" to compare. Does she move as well? Do the approved moves still feel the same?
- [ ] Clyde's hair F: A with C's strands.

## Clyde's head, Vee's shoulders (2026-10-06)

- [x] Pause → Try options → "Clyde's hair" (B crop, C swept points, D topknot, E shaved), "Clyde's ears" (B none), "Clyde's chin" (B a lit line, C a ridge). (Settled: hair F, "Ears on, ridge on") Clyde in the suit (his outfit B). Pick one of each; the losers go.
- [ ] Vee in the suit (her outfit B), best with "The suits' skin" on B: sloped shoulders, a longer neck, her hair without the visor edge. Then the feet on both, in play: what stands out most?

## The new design, step 1: the bodies (2026-10-06, GDD 16.1)

- [ ] Pause → Try options → "Vee's outfit" and "Clyde's outfit" → B: the black latex suits on the reshaped bodies, nothing else yet (the lights and the clothes come next). Do the bodies work before anything goes on them?

## Merged from the 10-04 branches (2026-10-05)

- [ ] Your 10-04 models pass is now in the game: Clyde's slicked-back hair, the head and ears, the slimmer clothes, no blue on his shins, Vee without the scarf and her blade warming gold with the streak, Clyde's gun keeping its rung when you change station.

## The strain, the streak's perks (2026-10-05, GDD 6.1)

- [ ] Charge past an old limit (jump, sprint, wheel, dive wave): the strain grows in from quiet, each move its own sound and its own sparks/arcs/smoke on the body (Settings → Strain effects to turn them off).
- [ ] The streak: each tier a perk (Second Wind, Quickened, Fleet, Static, Generous, Halo, Void, Beyond). Under the number: what you have, and what the next tier gives. A hit ends it (Halo saves it once); your Weight stays.

## Counters, the streak, the strain (2026-10-05, GDD 6.1)

- [ ] A Counter takes only its price (Release 6, Flame Dance 12, Thunderclap 16, Star 22); the rest stays. Hold it longer: bigger, free, but you can be hit.
- [ ] The streak: under the number, what it gives (+10% Weight, +5% damage a tier). Pause → Try options → "A hit and your streak": A carries on, B ends it.
- [ ] Charge something absurd: past the old ceiling the sound goes low and gnarly instead of higher.

## Weight kept until spent, no ceilings (2026-10-05, GDD 6.1)

- [ ] Get hit: health only, your Weight and streak stay.
- [ ] Hold the jump, the sprint, the wheel or the dive wave as long as your Weight lasts: no ceiling. Interrupt one: only what you'd put in is gone.
- [ ] Level 2 with more than 4 in the fan: the extras cost 2 Weight each (gold diamonds).
- [ ] A ridiculous charge (100+ Weight into a jump): the sound strains, on purpose.

## Level 2's cap (2026-10-05)

- [ ] At most 4 marks per spray, the nearest first (Playground → tuning → "Marks per spray", 1-8, to try other numbers).

## Level 3's prompt, and the wheel's wind-up (2026-10-05)

- [ ] **The prompt:** a small thin ring closing to a dot on the target, with a faint glint of sound when the window opens. The last one has a small HOLD under it.
- [ ] **The charge cue:** in the hang, a thin arc over her fills while you hold (gold past the charged mark); if you didn't hold, a small HOLD fades as she drops.
- [ ] **The wheel:** while you wind it up in the air (hold attack), the spinning blades now cut anyone they touch.

## Level 3, the chase, reworked from your notes (2026-10-05, GDD 3.2a)

- [ ] **Timed presses:** after each cut a ring closes on the target for half a second: press inside it to go on; miss it and the combo stops there.
- [ ] **The charge:** at the third press, keep holding attack: she hangs with the blade raised (it no longer drops early), light gathering, up to about a second; let go to strike. Not holding: a quick slam.
- [ ] **The slam:** charged, a shaft of light down her path, heavier and wider; uncharged, the white steel afterimage. No red crescent on the floor. The enemies drop while she hangs.
- [ ] **Sound:** the build-up from the rising cut, toned under the slam; a rush of air on each blink; a howl down the plunge.

## Try options (2026-10-05, CS-199)

Pause → **Try options**. A is always what you approved. Switch, play, give each a ♥ / ✓ / ✗, then **Copy my picks** and paste the line to me. While an option other than A is on, the top-right corner says TRYING.
- [ ] **Level 3: the rising cut's beat.** Playground, Vee, charge level 3 at an enemy. A: as you approved it (the rising cut moves straight on). B: as it was first written (a 0.36 s beat on the rising cut, a small freeze and camera kick on the down and rising cuts, the enemy driven into the roof). Those lines had been hidden by a comment since 10-01.
- [ ] **Landings** (new): drop from a low roof (lands), from 8-20 m (the knees give: a stumble, 0.5-1 s, no damage), the same with a tap of C just before the roof (you slide out with your speed), and from very high (that one still hurts, and a parry on landing still saves you).
- [ ] **The chase, heavier**: longer freezes on its hits, no sound dip before the slam, more light and trails, and two or three enemies standing together all go along with it.
- [ ] **Settings → The parry's darkness** (it's a setting now, not an option): Swell / Steady / Tight.
- [ ] **Leave the app mid-fight on the iPhone**: the sound should stop, and come back when you return.
- [ ] **Hits freeze on.** Any cut that lands (the string on a big enemy). A: the end of the cut, as now (the blade has already slowed when the hit-stop holds it). B: the blade at full speed, mid-swing, its trail at its longest. You'll feel it more than see it: every hit's freeze is ~45 ms.
- [ ] **Overhead cuts' path.** The string's overhead and the fall cut (and level 3's overhead). A: as now (the blade swings round her right side halfway). B: the blade stays in its cut's plane, over the top.

## The sweep's fixes (2026-10-05, CS-196)

- [ ] **iPhone, silent switch on:** parry once in the installed app: the ring should play now. Settings → Audio → "Mute with the silent switch" on: the switch mutes it again (and your own music can play under the game).
- [ ] **The Thunder God:** Playground, Weight enough for Thunderclap (not the Star), hold E to level 10, click through the flurry, click to fall: the landing should crack the ground (a crater), blast props and roll thunder. It threw an error at every landing since 10-02.
- [ ] **On the phone:** the dojo's hint should read "PAUSE → summon anything" (not TAB); the Counter names under the Weight bar shouldn't overlap.
- [ ] **A restart after a Surge** (Q → Surge, then restart the station): the gold "SURGE ×2" shouldn't carry into the new fight.
- [ ] **Enemies' rim light** should hug their outline (it ran across the brute's chest before). Subtle.

## Five minutes on the iPhone (2026-10-05, the sweep; QUESTIONS 140, 141)

- [ ] Open the installed app, press F3 (or the overlay toggle) and note the frame time. Then Settings → Apps → Safari → Advanced → Feature Flags → turn off "Prefer Page Rendering Updates near 60fps", and compare the same in a Safari tab and in the installed app. Is either above 60?
- [ ] On the phone, hold the stick sideways near an enemy: does the camera keep turning by itself (QUESTIONS 140)?

## Destruction playground (2026-10-04, CS-192)

- [ ] Explore Tombaugh → The Club → **Tab / Fights · powers · rebuild**. Try Heavy demolition, then Swarm. Summon upstairs and beside a destroyed floor: enemies should arrive on intact clear ground.
- [ ] Choose 250 or 1000 Weight; hold Counter or use the ability wheel. Try the Star down the dance floor, Thunderclap across it and Lance through walls.
- [ ] **+10 parries** advances the streak/gun ladder; swap heroes from the menu. Try practice invulnerability, clear enemies, then rebuild.
- [ ] Cut/shoot a wall: scars face the wall, then disappear with its destruction. Break the balcony supports: falling slabs can break what they land on and can be parried.
- [ ] Long streets: wall-run along side walls and upper windows, across their seams. Run parallel to glass, then dash through it. Try the formerly non-solid outer towers.
- [ ] Co-op: guest summons a fight and carves a trench; both see the same damage. Try on the phone; judge sound weight and frame rate. Settings → Destruction effects reduces dust/shards; Marks on the world controls scars.


Play at **https://counterstance.vercel.app**. Only what you haven't played yet is here. What you've approved is on BOARD.md §5; older verdicts are in [archive/TESTED.md](archive/TESTED.md). Anything a script could check, I checked myself (e.g. the docs are a 404 on the live site, and no kanji is left).

## 0. The heroes as shadows (2026-10-04, CS-006, CS-189)

- [ ] **The look:** both heroes are dark figures with a bright edge, in the shapes of their clothes; the outfits' colours show only at the edges and in a parry's flash. Turn the camera all the way round them, run, jump, fight, get hit.
- [ ] **Apart at a glance:** from the play camera, Vee is the slim one with the white scarf and the long ponytail streaming; Clyde the wide one with the hood, the spikes and the teal ribbons trailing at his feet. Up close: Vee's goggles on her head, the screen on Clyde's left forearm.
- [ ] **The Weight:** parry a few times: Vee's scarf, Clyde's ribbons and the screen on his rig turn gold.
- [ ] **Flow:** sprint and stop. Vee's trousers flare and trail, her cuffs flutter; Clyde's hem swings like a short coat and his hood bounces.
- [ ] **How they move:** stand still (a slow breath); sprint four seconds and stop (the chest carries on and rocks back, the breath comes fast and deep, then settles); run in circles (they lean into the turn); stand with an enemy off to one side (the head turns to it).
- [ ] **Clyde:** sprint (he runs tall, head up: no hunch); with the pistol, stand still with nobody near for six seconds (he brings up his forearm and reads his rig).
- [ ] Settings → Characters → **Ink silhouettes** brings back the old capsule heroes, to compare.

## 0b. Clyde's ladder, the Spree and the Dome (2026-10-03, CS-178)

- [ ] Playground → V for Clyde. Shoot a swordsman: the pistol as before. Under the crosshair: **PISTOL · 0** and a hairline to the next form.
- [ ] Press **N** (ten parries' worth): the gun unfolds into the **shotgun** (its name, a ring, a sound) without stopping you. Click: a wide blast. N twice more (30): the **sniper**, through two in a line. N twice more (50): **the Sun Gun**: a click fires a quick beam, holding fires the full one. Parries climb it one rung each (the hairline fills).
- [ ] Get hit while holding Weight (G first): the gun drops as many rungs as the Weight you lost (a grey name and a clatter when it folds back a form). Get hit while charging a Counter: it drops by all of it.
- [ ] **The Spree:** G, hold E (twin guns out, cyan light pouring in), let go. Click (or dash) three times: each is a dash where the crosshair points, a spin with both guns out to the sides, a stance. The third ends in a pillar of light. Does it feel like Shion's?
- [ ] **The Dome:** G twice, hold E (gold), let go: he springs onto a dome of light round them. Hold click: both guns fire inward. Push A or D to go round the other way, W or S to tighten or widen, Space to hop. Can you follow him and aim? Is it big enough?
- [ ] **The Sun Gun Counter:** G three times, hold E (the cannon at his hip), as before.
- [ ] First person (middle mouse): a Counter steps out to third person and comes back after.
- [ ] Tuning (Playground menu → Tuning → Clyde): where each form starts.

## 0c. Breakable Tombaugh (2026-10-03, CS-185)

The previous location art was rejected. This is the rebuilt version; later story scenes remain unfinished.

- [ ] **Explore Tombaugh → The Club:** cut/shoot the rear service wall. Go upstairs and destroy balcony supports. Dive into the floor. Geometry and collision should disappear together; falling debris can be parried.
- [ ] **The Long Streets:** run up a stairway, chain the service terraces, wall-run along the long walls, grapple a crossing with **X**, then dive back to the street with **C**. Slide through the low service passages. Try breaking a window to enter a room.
- [ ] **The Old Honeymoon Strip:** cross the roofs and break the heart-shaped ice pools. Use the height and the open promenade for Counters.
- [ ] **Scrapyard / Outer Works:** hit an amber-banded pressure vessel. It ruptures after a short beat; parry the fragments. Check the crane, braces, panels and nearby objects react.
- [ ] **Readability:** compare the chapel, club, workshop and port in ordinary play. Settings → Town visibility / Town reflected light adjusts them. A parry must still put the lights out.
- [ ] **Co-op:** damage structures on either machine, reconnect, then retry. You should see matching destruction, with the retry restoring the area.

## 0. Clyde, a free-aim shooter (2026-10-03, CS-178)

- [ ] **Become Clyde** (V in the Playground). A crosshair in the middle of the screen, always. Shoot at a swordsman: only what's under it is hit.
- [ ] **Move while aiming:** strafe left and right, walk backward, with the crosshair on someone. His legs go where you push, his chest stays on them. Does the backpedal read?
- [ ] **First person:** the middle mouse button. His gun in the lower right, the same crosshair. Again to come back out.
- [ ] **Gun-fu:** walk up to one and press attack: a whip, a shot, a kick, a shot.

## 0. Nothing fills the lens, a clean restart (2026-10-02, CS-179)

- [ ] **Lamps:** fight near the lamp posts and let the camera swing past one. Its head shouldn't fill the screen as an orange disc any more (it fades at the lens).
- [ ] **Bodies:** fight until bodies lie around, then let the camera come to rest beside one. It steps out of the picture, then comes back when the camera moves on. Does the popping in and out bother you?
- [ ] **Nothing else should feel different:** Vee's moves and Clyde's gun were moved into files of their own, and a script proved them unchanged. If anything plays differently, it's a bug.

## 0. The sound under a storm of rounds (2026-10-02, CS-183)

- [ ] **Twin Storm into a crowd:** Playground, V for Clyde, Tab → summon a dozen swordsmen, G for Weight to 17+, hold E, then hold attack on them for the whole form. The sound should stay whole (no crackle, no dropout, no lag), and the game smooth.
- [ ] **The shotgun into a crowd** (9+ Weight): each blast used to start eighteen sounds at once; it should sound as full as before, without the stutter.
- [ ] **Compare:** Settings → Sound → **Cached sounds** off and on, in the same fight. Cached should sound the same, but cheaper. If anything sounds different with it on, which sound?
- [ ] **F3:** the last line shows `sound N cached (MB) · restores · stalls · heals`. If the sound ever drops out again, note what F3 says (stalls or heals above 0 means the watchdog caught something).

## 0. Tombaugh campaign systems (2026-10-02, CS-177)

The environment part of this batch was rejected and replaced by CS-185 above. These remaining steps concern the opening combat skeleton, checkpoints and travel, not finished story scenes.

- [ ] **New campaign:** start in chapel square. Walk toward the amber exit sign; **F** (Use) or tap its button. Follow the long street to the club. Try street level and the ramp/upper crossing.
- [ ] **Club:** go around the raised platform to the bar; **F / Wait at the bar · 00:17** starts the outbreak. Fight the taken, then the arriving security wave. Reach the far service exit after clearing them; continue home. Does the space support your movement and Counters?
- [ ] **Retry and Continue:** die in either wave and retry; quit to title and Continue. You should resume the saved encounter, with the wave restored.
- [ ] **Explore Tombaugh:** visit all ten districts from the title or campaign pause menu. Especially the reactor tunnel's close quarters, the scrapyard's vertical space, and the old resorts' grapple distances. Walk to an exit to continue the tour. Your campaign save should remain intact.
- [ ] **Two players:** connect with F2, then New campaign. Both meet at an exit; either can press Use. One Vee and one Clyde can be chosen through each player's Settings. Try a guest-triggered retry. Solo currently has no AI companion.
- [ ] **Phone:** landscape, travel using the visible button. Check readability, heat and smoothness in the club fight. The physical iPhone has not been benchmarked.


## 0. Clyde's gun (2026-10-02, CS-005)

- [ ] **Become Clyde:** Playground, press **V** (again for Vee). The blade becomes a heavy pistol.
- [ ] **Shoot:** tap attack at a swordsman (lock on with the middle mouse button, or not). Tracers, flash, brass, sparks on walls. Shoot while running, sliding, wall-running.
- [ ] **Gun-fu:** get close and keep pressing: a whip, a shot, a kick that sends them, a shot.
- [ ] **Breaker:** hold attack until the ring closes, let go: it goes through two and through a guard.
- [ ] **Reload:** empty it (or press R): press R again while the line is in the gold for a fast reload and a gold breaker round; outside it, it jams.
- [ ] **The Counters** (hold E with Weight; G adds Weight): 9+ the Scatter (shotgun: tap), 13+ the Long Shot (sniper: through everyone and the wall), 17+ Twin Storm (hold to hose), 24+ the Sun Gun (hold to charge, let go). Each lasts a while, then folds back.
- [ ] **Parry as Clyde:** his forearm takes it.
- [ ] **Co-op:** one Vee, one Clyde: you should see each other's weapon.

## 0. Walls come down, craters, less echo (2026-10-02, third pass)

- [ ] **Walls:** Playground station 5 (the climb) or 4 (the alley): level 3 next to a wall, a dive onto a platform, knock an enemy into a wall hard. Blocks blow out, and what's above a hole comes down.
- [ ] **Counters:** the Star through the alley walls (a trench and a huge crater at the end), the dragon's crash, the Thunderclap's flashes through walls, the god's landing.
- [ ] **Craters:** big ones from Counters, smaller from level 3, slams, plummets and fast dives. They stay; a restart clears everything.
- [ ] **Echo:** the new sounds should be drier. Settings → Audio → Echo to taste (0 is fully dry).

## 0. Things that break, chips, the dead stay, body blur, the dragon (2026-10-02, second pass)

- [ ] **Things that break:** Playground, any station: crates, pots, vents, tile stacks and stone pillars stand around. Cut them (a crate takes two, a pillar four), slam near them, knock an enemy into one, dive onto them. The pieces should fly, tumble and stay.
- [ ] **The roof answering:** a hard landing, a wall kick, a dash, a slide: stone chips fly.
- [ ] **The dead stay:** a mercy kill (a finisher on a townsperson) lies there; a brutal kill's pieces stay where they land. Settings → "Bodies that stay".
- [ ] **Body blur:** dash, spin, combo: the body smears at its edges (FF7's kind), the world never. Settings → Effects → "Body blur".
- [ ] **The dragon:** Flame Dance, chase them down far from where you started: the crash should come down where you are.

## 0. Every action's own sound, blur, level 3's last hit (2026-10-02, CS-161, CS-163, CS-164)

- [ ] **The new sounds everywhere:** just play: dash, double jump, wall kicks, vault, grapple, the wheel, cuts, the plummet (C in the air), the drag slam, finishers, Counters' ends, hazards (lightning, artillery). Anything too loud, too quiet, or wrong?
- [ ] **The toggle:** Settings → Audio → **Classic sounds** on, play the same things, then off again. Which do you prefer, move by move? (The Lab, Sound → "Every action: New against Classic", does one at a time.)
- [ ] **Level 3's last hit:** they should now stand in front of the blade when it comes down, on their feet, not over your sword. Try it with a swordsman whose guard breaks, and with one that doesn't (a gunner).
- [ ] **Blur:** swing through a combo, spin, dash: the blade and fast limbs smear; the world never blurs. A hit-stop holds the smear on contact. Settings → Effects → "Character and blade blur" to scale it.
- [ ] **New ink frames:** a heavy cut (lines along the cut), the plummet and the drag slam (lines raining down), a finisher (rings). The parry's is unchanged.

## 0. Level 3, the ground parry, the wheel, Thunderclap, new sounds (2026-10-01 night, CS-155 to CS-158)

- [ ] **Level 3 in a crowd:** Tab → Swordsman ×5, stand close, hold attack to level 3, let go. Everyone near the slam should go down hard (within about 6 m), and a raised guard should shatter (OPEN) instead of stopping it.
- [ ] **Free flowing:** during the combo, push the stick toward another enemy: the next blink goes to them. In the overhead hold, walk it around and aim. Press dash or jump mid-combo: you're out at once.
- [ ] **Victor's look:** the held low draw before the first cut; the crescents hanging in the air (white on the first cut, red after); the cyan ghosts where you were; the red crescent standing on the slam with sparks streaming up.
- [ ] **Level 3's new sounds** (built the new way, no pitch slides): the blink, the cuts, the raise, the slam. Punchier, or not yet? Compare with any old big hit. This is the sample for QUESTIONS 119.
- [ ] **Parry the ground:** jump off something tall (or the launch pad), and press parry just before you land. No damage, the roof cracks, "GROUNDED". A press a hair after landing also works. Without a press it hurts as before.
- [ ] **The empty wheel:** in the air with nobody around, hold attack. The ending should throw stone chips, not leave a pile.
- [ ] **Thunderclap's body:** charge it (16+ Weight) and run a map. The crouch should be flatter, like Zenitsu's, and he should stay low through every flash (no more popping up and down).

## 0. The Lab (2026-10-01, CS-153): creative tools, on your Mac (pull `main` first: `git pull`)

Open a terminal in the repo: `python3 dev/serve.py 8767`, then **http://localhost:8767/lab** in the browser. The game starts in the dojo with a panel on the right. ` (backquote) hides the panel; **Shift+P** pauses, **Shift+.** steps one frame.

- [ ] **Sound:** type "parry" in the filter, click it, **Render + show**, then **▶ Play**. Click **Pin as A**, pick "block", put `{ heavy: true }` in arguments, render it: **A then B**. Is hearing a sound on its own useful?
- [ ] **Build a sound:** under "Build a sound", **Render the code** (the research's hit stack), then **k = 0.5, 1, 2 in a row**: the same hit at three charges. Move a slider, render again. Does making sounds this way work for you?
- [ ] **Edit a copy:** pick any game sound, **Edit a copy**, change a number in the code, **Render the code**. (The game's own sound doesn't change.)
- [ ] **Particles:** pick "weld", **Fire**; turn the aim; **Repeat every 1 s** while you change knobs. Composer → "a heavy landing, in order" → **Load** → **Fire it**. Tick **on every parry**, summon swordsmen (Tab) and parry: your effect plays at every contact.
- [ ] **Cloth:** sprint and dash with "show the points" on. Tick **use the Lab's solver** and **collide with the body**: does the scarf look better? Tick **wear the cape** and run around: is real cloth worth having on Vee or Clyde?
- [ ] **Motion:** pick an attack, **▶ Play, paused at the start**, then **+1 frame** through it with the side camera. **Measure** shows the blade's speed against the hit.
- [ ] **Music:** drop two or three Suno stems (and a short hit as a stinger) into the box, set the tempo, give each stem a role and a heat, **▶ Play**, then fight in the dojo. Gather a Counter (hold E): the music should pull back to the held voice; let go: the stinger lands and the bars restart. Does this feel like the bowstring you wanted (CS-020)?

## 0. The tooling pass (2026-10-01, CS-145, CS-147; live since the merge)

- [ ] **Arcade:** start a run. The wave card and its drums show at wave 1 (they were skipped since 2026-09-29: the run threw at every wave's start, CS-145). Play a few waves: anything else odd?
- [ ] **F3:** the performance overlay has a new last line, the audio latency. Try it with AirPods or other Bluetooth headphones: the output figure should jump. (Safari may say "output not reported".)

## 0. The trailer (2026-10-01, CS-144)

- [ ] Watch **the showcase**: `dev/trailer/out/counterstance_showcase.mp4` (62 s). The splice into the song's outro at 0:51.2: does it sound right?
- [ ] Watch **v2**: `dev/trailer/out/counterstance_trailer_v2.mp4` (59.6 s, with sound). The splice into the song's outro at 0:48.8: does it sound right? (I couldn't hear it.)
- [ ] Love Town as a look (black sky, Charon, dead neon, the plaza lit by its sign): worth bringing into the game itself?
- [ ] The end card says "Play free in your browser" and gives counterstance.vercel.app: OK to show publicly?

## 0. New: the 10-01 feedback, level 3, the cutscene test (2026-10-01)

- [ ] **Level 3, Victor's way:** Playground, summon a swordsman, hold attack until the third level (about 1.2 s), let go near them. A blink in and a low cut that launches them, a blink above and a cut down into the roof, a rising cut, one more blink, the overhead held, the slam. Does the rhythm read (fast, fast, hold, slam)? Does the overhead pose look right? (The harness camera couldn't frame it.)
- [ ] **Level 3 with nobody near:** the beam fires as before. **Against a guard** (Tab → summon, let it guard): the first cut is blocked and it goes straight to the overhead.
- [ ] **Press each:** Settings → Combat → "Charge level 3: press each blink". Each blink now waits for your attack press; miss one and it stops.
- [ ] **Mercy kill:** break a guard and finish a swordsman. They kneel, bow, fall on their side, stay on the roof, and leave as pale motes. Hat dims too. New quiet sounds.
- [ ] **Brutal kill:** Tab → tick Alien, finish one. Blood is red now. A new tearing sound when they come apart.
- [ ] **The wheel with nobody:** jump high, hold attack, let go over empty ground. The last turn bites the stone: sparks, a ring, a scorched mark, a heavy stop. Does it feel finished?
- [ ] **Small dive waves:** dive and let C go at once (level 0-2). A new crack, ring and rolling grit.
- [ ] **The Counter ladder:** with some Weight, under-centre: a line with RELEASE · FLAME DANCE · THUNDERCLAP · THE STAR, the current one lit in its colour, the next one saying how much more.
- [ ] **Thunderclap's pose:** no more standing up in the pause after the flashes and dropping again; one low drawn pose through to the sheath, then a smooth rise.
- [ ] **Tuning:** new sliders (enemy movement speed, parry window, charge speed, ability costs, heal per Weight). Summons have no limit.
- [ ] **Performance overlay:** F3 (or Settings → HUD). Frame time, draw calls, triangles, render scale. Try it on the iPhone too.
- [ ] **The cutscene test:** Playground → Tab → Cutscene test. ~27 s; Esc or a tap skips.

## 1. Left from the 2026-09-29 fixes

The rest of this batch you played on 2026-10-01 (archive/TESTED.md).

- [ ] **Spin cut at speed:** dash or sprint at 2+ enemies and press attack: you spin into them.
- [ ] **Landings:** a normal landing takes it in the knees with a ring of dust; a big fall goes all the way down and holds a beat.
- [ ] **Animate on twos is gone** (and "Held poses on signature moves" with it). Tell me if a held pose you liked went with it.

## 2. Never mentioned in your feedback (only if you happen to notice)

One line each; skip freely.

- [ ] **Parry-only blows:** a low breath and a deeper wind-up; guarding one says GUARD PIERCED.
- [ ] **Arcade:** the sniper (from wave 6), burning shingles (from wave 8), the results card when the run ends, and healing to at least 40% after a wave.
- [ ] **Death:** the world greys and closes in before the menu.
- [ ] **Lamp posts** between you and the camera fade out.
- [ ] **iPhone:** the loading veil at start.
- [ ] **Phone speaker:** a Flame Dance crash or the Star on the speaker, then on headphones. Does the speaker lose most of the weight? (QUESTIONS 76)

## 3. Co-op only (next time you're both on)

- [ ] A Counter doesn't freeze your partner's world; the Thunderclap map closes after 6 s.
- [ ] IN STEP (parry right after your partner), Cover (guard beside them), merged Counters (let go within 1.5 s of each other).
- [ ] Heal, Revive (from 40 m) and Shield on your partner.
- [ ] Both down ends the run; either of you starts the next one.
- [ ] Your partner sees your Flame Dance's ribbon and coil.

## Parked by you

- **The controller:** a pass near the end of production.
- **The music:** your Suno tracks, later (the generated songs are gone, so the old listening checks are retired).
- **The colour grade** (teal or pitch black): a decision, not a test (CS-003).
