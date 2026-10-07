# Tested: what you've already played, and your verdict

Moved out of TO_TEST.md on 2026-10-01 ("I don't wanna waste time"). Your verdicts come from `TEST_FEEDBACK.md` (2026-09-29) and earlier playtests; BOARD.md → DONE has the approved list. Kept as history: nothing here needs playing again.

| Block | Your verdict | What happened after |
|---|---|---|
| **Clyde, all shotgun** (2026-10-07, CS-222) | "This is incredible, so much fun, especially him having seemingly infinite jumps, dashes and slide boosts thanks to his shotgun back shots (need to do a better job eventually animating it ... now it just looks like he's farting), BUT THIS IS GREAT!" | Approved; next (proposed): the meathook as Doom's in place of the grapple, every move a blast |
| **Reactive everything: the ragdoll** (2026-10-07, CS-224) | "The ragdoll is ragdolling a bit too much, it doesnt look as clean as it did before and getting back up animation for enemies is even worse...."; "Props reacting is nice, it's funny, I like it alot." | The ragdoll removed (rejected), the get-up redone as a spring to the feet, the props approved; the rest in TO_TEST |
| **Clyde, the heavy: a first playable** (2026-10-07, CS-222) | "Oh my god, I love the enemies tumbling SO much!"; the shotgun "the most fun weapon he has"; "Clyde's kit as a whole is still nowhere near fun" | The bodies approved (CS-224); Clyde rebuilt all shotgun: the ladder, the blasts, the meathook (in TO_TEST) |
| **Tombaugh destruction, CS-185** | "INCREDIBLE work on destruction! It's soo good!"; "need a bit more fx and sfx work"; asks for sandbox fights, bigger abilities, more destruction; reports wall-running/clipping | Approved destruction preserved. CS-192 adds the requested sandbox, impact/scars and facade fixes; new work awaits playtesting. |
| **The heroes dressed** (2026-10-03, both passes: skin, the outfits, faces) | "that looks horror"; then "Vee still looks half decent, save for her weird hair coming around her ears... but Clyde, especially his face and hair look god awful... I don't think expressions are working at all... both their animations continue to look much worse" | The approach reconsidered (CHARACTERS §0); you chose shadow shapes; built 2026-10-04 (TO_TEST "The heroes as shadows") |
| **2026-10-01 playtest:** the 09-29 fixes and the tuning panel | Counter kills "beautiful and perfect"; charge colours "nice" (want the parry bar to show the ladder too); the Thunderclap crouch "improved" but "randomly up and then back down"; the mercy kill "a lot better", but the body turns 180°, clips into the ground and vanishes; the brutal kill "great" (red blood, not green; both kills' sounds "not great"); light shafts seen, "they don't look great yet"; the empty wheel "feels like it never ended"; the dive wave "much much more sane", small levels lack sound; marks: "FAR more"; the streak: "DMC style combo grade?"; summons: "make it unlimited"; the catch cut "works now", visually not yet (Levi); damage numbers "alright", too much samurai lingo; tuning: liked, more sliders, the UI needs a revamp | Cards CS-127 to CS-138; CS-121 louder |
| **2026-10-01 playtest:** the never-mentioned list | The charge broken by a blow: "good"; the Star: "great too"; the grapple's stall release: still late, "it's oke, this is fine"; the Dynamic Island: "indeed much nicer"; iPhone audio not tried | DONE |
| Weight from force | "Brute's attacks do in fact count as heavier"; overall Weight "feels lower than what I should be earning, it's fair still" | The tuning panel (CS-116) lets you set it |
| The Flame Dance (all three blocks) | "The new flame dragon is essentially perfect ... 10/10" | DONE; the charge's colour fixed (in TO_TEST) |
| Listening checks ("Absolute Rage", "The End") | Retired: "Ignore the music entirely for now" | The generated songs were removed 2026-09-29 |
| The dodge | "Dodge is also perfect" | DONE |
| After the outside review | The Thunderclap at level 10: "PERFECTION"; the controller parked; held poses removed with on-twos; the docs 404 checked by me | |
| Light shafts, ink, kills, the Arcade's break | Shafts "I don't see"; ink "cool, I barely see it"; the mercy kill "should be one hit"; the brutal kill "fun"; the wave transition "INCREDIBLE" | Shafts redrawn, mercy one cut, brutal harder (in TO_TEST) |
| The wheel, the air string, Enemy Step | "THE WHEEL IS SO GOOD ... the drop, the switching to next target"; "Across the board am very satisfied with air combat" | DONE; the empty wheel's ink frame removed (in TO_TEST) |
| From your 09-28 playtest | Phone: "Much better image"; the Thunderclap map loved; the dive wave "works correctly now" but "too OP"; the idle "nice" | Smaller dive wave (in TO_TEST) |
| The Imai standard | The grapple's Imai camera: "I don't notice"; elites "fun"; big air "10/10"; landings "don't look great" | Landings and the catch cut rebuilt (in TO_TEST) |
| The HUD, the spin cut | The HUD "I love it"; the spin cut "nice", wanted at speed too | Spin cut at speed (in TO_TEST) |
| The presentation pass | Parry weight "improved quite a bit"; finishers "aren't very impressive"; abilities "much nicer"; falls "great"; the grapple camera "great"; the Playground menu used (the summon slider asked for) | Finishers are CS-027; the slider built |
| Combat | Guarding "so much harder, without feeling bs"; damage numbers "too arcady"; the streak "a bit confusing" | Numbers as data, the streak explained (in TO_TEST) |
| Abilities, movement, enemies, title, phone | Abilities and the lance work; the grapple "soo good"; the One Cut "exactly as fun"; the title approved; the PWA "INCREDIBLY native"; the phone grapple "a nightmare" to aim | The phone grapple is CS-119 |

## The old checklist, as it was on 2026-09-30

Play at **https://counterstance.vercel.app**. Every push to `main` redeploys it. This covers everything from co-op pass 3 onward (CHANGELOG.md has the details). It was checked with scripts, and with two linked tabs for co-op; none of it has been played by hand. The co-op-only items are at the end.

## Newest: the fixes from your 2026-09-29 feedback, and the tuning panel

Your `TEST_FEEDBACK.md` answered most of the blocks below this one (CHANGELOG 2026-09-30 sorts every item). These are the fixes made from it.

- [ ] **Tuning:** Playground → Tab → **Tuning**. Move a slider (enemy health, Weight per blow, Counter costs, aggression...), summon, and feel it. **Reset to defaults** puts it back. Enemy health only changes enemies summoned after the change.
- [ ] **Counter kills in the shot:** Tab → Swordsman ×5, G twice, hold E and let go on them. The dead should come apart while the Counter plays, not pop in when it ends. In the Thunderclap, the last click is framed over your shoulder with them beyond you.
- [ ] **Charge colours:** charge to the Flame Dance (12+ Weight): the charge is red. To the Thunderclap (16+): pale blue, with bolts cracking in at each level.
- [ ] **Thunderclap's crouch on the map:** it should hold the crouch while you draw the points, the sheath shaking harder at higher levels.
- [ ] **Mercy kill:** open a swordsman (break the guard) and finish it: one breath, one cut.
- [ ] **Brutal kill:** Tab → tick **Alien**, summon, open it and finish it: two cuts, four pieces, green ichor sprayed and pooling on the roof. No kanji anywhere.
- [ ] **Light shafts:** a brute's heavy parry, and a Counter at its peak. You should now see beams from the impact.
- [ ] **The wheel with nobody there:** no ink frame.
- [ ] **Smaller dive wave:** a full charge off a big dive reaches ~15 m (was ~40 m). Too small now, or right?
- [ ] **Marks on the world:** a dive leaves a scorched crater; an alien's ichor stays on the roof. Settings → Marks on the world sets how long (0 is off).
- [ ] **Spin cut at speed:** dash or sprint at 2+ enemies and press attack: you spin into them.
- [ ] **Catch cut:** grapple a swordsman (R on it), and press attack while it flies at you: you plant and swing, and it flies ~12 m back.
- [ ] **Landings:** a normal landing takes it in the knees with a ring of dust; a big fall goes all the way down and holds a beat.
- [ ] **Damage numbers:** they should read like data (monospaced, decoding in, a red/cyan split, a small code: CTR, RET, FIN...). Settings → Classic damage numbers brings the old ones back.
- [ ] **Resonance:** once a session, a line says the streak isn't spent. Less confusing?
- [ ] **Summon slider:** 1-20 at once, up to 60 alive.
- [ ] **Animate on twos is gone** (and "Held poses on signature moves" with it). Tell me if a held pose you liked went with it.

## Weight from force (2026-09-28): "Brute's attacks do in fact count as heavier ... good job"
- [ ] **A caster's beam:** hold the parry through it. It should pay about 5 Weight, not 20.
- [ ] **A brute's slam** (Tab → Brute): each one read should pay 2-3 marks at once.
- [ ] **Swordsmen:** a little over 1 each.
- [ ] Does the Weight you build now match how hard the fight felt?

## The Flame Dance in three versions (2026-09-28): approved ("10/10")
- [ ] Playground: **N** cycles ORIGINAL → NEW → ORIGINAL DRAGON, NEW SOUND (the note says which). **B** sets you up. Is "original dragon, new sound" the best of both?
- [ ] NEW: the coil now hangs 1.6 s (it was 4.35 s). Better?

## The Flame Dance, original against new, side by side (2026-09-28)
- [ ] **Set up:** Playground. Press **B**, or Tab → "Flame Dance ready": 14 Weight and three swordsmen. Hold E, let go, attack for each cut.
- [ ] **Switch:** press **N** (or Tab → "Flame Dance: new/original"), then B again, and do it again. A note at the start says NEW or ORIGINAL.
- [ ] **The new version's sounds:**
  - a sweeping ignition;
  - a low fire under the whole Counter;
  - the breaths dip instead of going dead silent, with a tenth of a second of real silence just before the dive;
  - a roar that climbs as the dragon flies;
  - a crash that rumbles and darkens for seconds;
  - the coil's hum.
- [ ] **Try both on the iPhone speaker and on headphones.** The new one should keep its weight on the speaker; on headphones the original has more of the deepest sub.
- [ ] **Which do you prefer:** the look, the sound, or a mix?

## The Flame Dance after the second look (2026-09-28)
- [ ] **Get there:** Playground. Reach **12-15 Weight**: +10 WEIGHT (G, or the button in the Playground menu), then parry a blow or two. At 16 or more you get the Thunderclap instead. Hold E, let go, then attack for each cut.
- [ ] **Wound marks:** each cut leaves a glowing red mark on them. It should stay lit until the dragon burns through it.
- [ ] **The dragon:** a ribbon of flat fire (crimson edges, a white-pink core in pieces, ragged tongues) led by a golden head. No legs, jaws or whiskers. Does it read like the clip?
- [ ] **The dive:** one black beat with a red line across it, then a line of light across the whole screen through the crash, for about a second.
- [ ] **The coil:** after the crash, three loops hang over the fight for about 4 s while you're already playing again.
  - Too big, too long, or in the way?
  - Is its low rumble audible on the iPhone speaker?
- [ ] **Compare:** Settings → Flame Dance: ribbon dragon. Off gives the old dragon.
- [ ] **Co-op:** your partner should see the ribbon and the coil, but not the black beat or the line; those are yours alone, like the other flashes.

## Listening checks from the second look at your references (2026-09-28)
Nothing new to play. These confirm by ear what was only measured (RESEARCH.md, "A second look").
- [ ] **"Absolute Rage", 1:55 to 2:05:**
  - Does it get faster after the big moment at about 2:01? The measurement says about 139 BPM before, 152 after.
  - At about 2:00.6, is it a quick sweep (a "suck-back") rather than silence?
- [ ] **Our "The End" against it** (Playground, press J twice for "The End"):
  - Does ours sound narrow, like it comes from one point in the middle, next to the reference's width? Headphones make this obvious.
  - At about 1:59, ours goes fully silent. Which do you prefer?
- [ ] **Phone speaker against headphones:**
  - In the Playground, get to **12-15 Weight**: the +10 WEIGHT button in the Playground menu (G on a keyboard), then parry a blow or two. At 16 or more you get the Thunderclap instead.
  - Use the Counter and cut until the dragon crashes.
  - Do it on the iPhone's speaker, then with headphones. Does the crash lose most of its weight on the speaker?
  - Then the Star (+10 Weight three times, then the Counter).

## The dodge, healing (2026-09-28, night)
- [ ] **The backstep:** standing still, Shift on a blow: it still dodges, with the slow beat and the riposte.
- [ ] **Spam it:** backstep at nothing and you're winded (the rust flash); backsteps for the next 1.2 s are a stumble with no dodge. Does it feel fair, or too harsh?
- [ ] **Dashing into a blow** now takes it.
- [ ] **Arcade:** after a wave you're brought up to at least 40%. Parries don't heal any more.

## After the outside review (2026-09-28)
- [ ] **Gamepad:** attacking no longer spends Weight. Abilities: hold LB to choose, tap LB to use, L3 to use and hold to pour.
- [ ] **Charging a Counter under attack:** the Wall no longer saves you mid-charge. A blow costs the charge (that's the risk).
- [ ] **Thunderclap level 10:** the charge says "10 POINTS · A HUNDRED". On the map, clicking the same spot twice does nothing: spread the points out.
- [ ] **Co-op:** a Counter no longer freezes your partner's world, and the map closes after 6 s. Do Counters still feel good with the world moving?
- [ ] **Held poses:** the Thunderclap crouch, the charged draw's coil, the finisher's draw. Settings → Held poses on signature moves.
- [ ] **The live site:** counterstance.vercel.app/docs/PROJECT0.md should now be a 404.

## Light shafts, ink speckle, kills by faction, the Arcade's break (2026-09-28, evening)
- [ ] **Light shafts:** take a heavy blow on your parry (a brute), or bring any Counter to its peak (the Release, the dragon's apex and crash, the Star's apex and strike, Thunderclap's fall). Beams through the rain from the contact? Settings → Effects → Light shafts scales them.
- [ ] **Ink speckle:** any black-and-white impact frame should now carry a few ink spatters flung from the blow. Settings → Effects → Ink speckle.
- [ ] **Mercy kills:** in the dojo, break a swordsman's guard and finish it. Quiet cut; the glow leaves them; the body is laid down, not split.
- [ ] **Brutal kills:** Tab → tick **Alien** → Swordsman, then finish it. Green ichor, a harder, longer kill.
- [ ] **Arcade:** clear a wave. After a beat, "ATTACK · NEXT WAVE NOW": attack and the next one comes at once (either player, in co-op).

- [ ] **The wheel from the ground:** Tab → Caster. With it as your target, press attack on the ground. Wheel up, a storm of cuts, a kick that sends it ~8 m, and you drop back down.
- [ ] **The wheel in the air, charged:** jump high (or grapple), look at a group below, and **hold** attack. The body turns over faster each level; level 1 is free, levels 2-4 cost 5 Weight each. Let go. More hits, faster, wider on landing?
- [ ] **The wheel with nobody:** jump high, hold attack, let go. It goes down into the ground in front of you.
- [ ] **The air string:** launch a swordsman, follow, and cut 4 times: rising cut, turn, split, send-off. No left-right tumbling? The fourth sends them off; press attack again to wheel after them.
- [ ] **Hang by connecting:** cuts that land keep you nearly still; whiffs fall. Better than the old bob?
- [ ] **Enemy Step:** in the air beside an enemy, press jump. You kick off them, higher, with your double jump and the wheel back.
- [ ] **New poses:** the air string's four poses and the wheel's kick weren't checked by eye (the harness camera framed them badly). Do they look right?
- [ ] **Settings → Effects → Animate on twos** is off by default now (your Q42). Enemy wind-ups should look smooth.

## From your playtest (2026-09-28; still to test, your list)
- [ ] **Phone:** edges should be much cleaner and the grain gone. Do frames still hold? If not, Settings → Render resolution.
- [ ] **Thunderclap map:** charge Thunderclap (16+ Weight), let go. Move the cursor, click points, and press E or place the last one. Try level 10.
- [ ] **The Star:** does the whole crowd around the line go down now?
- [ ] **Grapple:** does it let go when it should now?
- [ ] **Dive wave:** it stops at what you can pay for, and a level-0 wave is small.
- [ ] **Details:** the blade flick after a fight, the idle glance, the hunch at low health.

## Newest: the Imai standard, applied
- [ ] **Swing camera:** grapple and swing sideways. Does the city swing past around you?
- [ ] **Landings:** come down fast from a sprint jump or a grapple (a skid, spray, a settle).
- [ ] **Hits:** big hits and finishers squash the body for two frames; the blade's arc hangs in the air.
- [ ] **Elites:** Tab → Elite on → Swordsman ×3, and back off. They blink in instead of walking. Still readable?
- [ ] **Catch cut:** hook a gunner or swordsman and cut it as it flies in.
- [ ] **Big air:** the rumble is gone; the sonic boom and cloud layers jolt instead. Better?

## Newest: the HUD, the spin cut, story mode
- [ ] **The HUD:** take a hit (the bar jolts and cracks, ink at the edges), earn Weight (marks slash in), reach 6 (READY), spend it (the marks fly off), reach a new streak tier (the burst).
- [ ] **The spin cut:** grapple toward a group and press attack mid-swing (or right after letting go). Two turns through them, keeping your speed.
- [ ] **The hang and the gas:** let go of a swing (a floaty beat at the top), jump mid-swing and air-dash (the hiss and puff).
- [ ] **Story mode:** read docs/STORY.md and answer its six questions.

## The presentation pass
- [ ] **Hits:** cut a swordsman in the dojo. The frozen frame should show the blade through them, with them trembling and holding a beat longer than you. Does the shake feel like a struck lens?
- [ ] **Finisher:** break a guard (parry until OPEN), then attack. Ta-ta, a held draw in the dark and silence, the kill, and they stand until the sheath clicks. Satisfying now?
- [ ] **Kills:** the last enemy of an arcade wave (a full stop and a swell), and a boss (the still with letterbox bars and 斬).
- [ ] **The grade:** Settings → Effects → Colour grade. 50% is the new default and 0% is the old look. Which do you want?
- [ ] **Parries:** still identical pressed and carried? Heavy ones now stop for 55 ms and hit harder in the dark and the sound. Is the weight still there?
- [ ] **Enemies:** blade smears (gold heavy, crimson parry-only), the crimson slit glint, and wind-ups on twos.
- [ ] **Phone:** the parry button colours, vibration (Android), heavier hits through the speaker, readable HUD text.
- [ ] **Death:** the world greys and closes in before the menu arrives.
- [ ] **Big air:** The Drops (station 8), the 120 m and 250 m pads. The climb should feel like G (tunnel vision, the rumble, clouds punched through, the altimeter), the top should go quiet, and the dive should last while still feeling fast. Too long, too short, or too much blur?
- [ ] **Air combat:** mash at a caster (Tab → Caster). You should come down after a few seconds, and the caster stays up while you cut it; chase it when it drifts.
- [ ] **Abilities:** tap Q to use the ready one (bottom right). Hold Q, point with the mouse, scroll for the target, let go. F still works, and holding F pours more.
- [ ] **The playground's menu:** Tab (or pause → Go to · summon on the phone). Summon the sniper and the shingles; T repeats; H clears.
- [ ] **iPhone:** the loading veil at start and between stations, and nothing hidden behind the Dynamic Island (health bar, labels, menus).
- [ ] **The landing sound:** small hops and drops should be two soft footfalls, with no boom.
- [ ] **The grapple always fires:** aim at the sky or something too far and press. The hook flies out, sparks and reels back. You get two hooks per trip through the air (the dots over the crosshair); with none left it coughs and drops out and back.
- [ ] **The dive wave:** dive and let C go straight away for a small ring. Hold C longer (with Weight) and it grows level by level, back to the full spectacle at level 6.
- [ ] **Landings:** drop off a 2–4 m ledge without diving. It should be just a puff of dust now, with no cracks or blur.
- [ ] **Falls that hurt:** drop from about 6 m or more. You take damage (about 9 HP at 8 m, 21 at 12 m), there's a knee-crunch sound, and for up to 1.4 s you limp: no sprint, and your speed builds from a crawl back to a run. Land already sliding (tap C in the air) and you take the damage but skip the limp.
- [ ] **The grapple aiming camera:** stand at the foot of a tall wall and hold R. You can now look almost straight up (about 80°); the camera comes in over the shoulder and zooms slightly. Aim at the lip and let go. On a phone this is the Classic scheme's Hook (held); Modern's one-tap Hook picks for you.

## Combat
- [ ] **Enemies guard** your basic cuts. Mash into a guarding swordsman and you're DEFLECTED and counter-attacked (parry it). Ways in: parry them first, hit from the side, or use a guard breaker (the charged launcher, C from the air, or the slide cut).
- [ ] **Parry-only blows:** a very quiet low breath, and a wind-up that sinks lower and coils further. Guarding it gives GUARD PIERCED; parry it instead.
- [ ] **Finishers:** attack beside a posture-broken enemy. There are three beats, then the kill. A dash, jump or parry cancels it, and what landed stays. Bosses lose about a quarter instead.
- [ ] **The hard lock:** middle mouse. The camera frames you both, a flick moves the lock, and it moves on when the target falls. Parried hazards go to the locked enemy.
- [ ] **Air combat:** attack at the floating caster, from the ground or the air. You blink up and knock it onto the roof for about 3 s. Air strings keep going as long as you keep cutting, with no auto-slam; C slams.
- [ ] **Damage numbers:** bigger and punchier, on every hit (cuts white, Counters gold, returns cyan, abilities violet, ×2 on opened enemies), and a red number over you when you're hit.
- [ ] **PARRY STREAK** (was "Resonance"): parries in a row without being hit.

## Abilities (hold Q)
- [ ] The wheel: move the mouse to pick an ability and its target; F or a click uses it, and holding pours more in.
- [ ] Solo: **Heal**, **Lance**, **Launch** (an enemy, or yourself 8–9 m up), **Surge** (doubles the Weight you gain for a while). Revive and Shield need a partner.

## Movement and grapple
- [ ] **Grapple pass 2:** the new sounds (launch, bite, the winch whining with speed, the snap), the trembling cable, the wider view in flight. Hook high on a wall and you're pulled over the top.
- [ ] **The grapple on enemies:** a light enemy is yanked to you; a heavy one (brute, boss, caster) pulls you to it, and a cut on arrival is the dash-slash. The crosshair tints by what it's on.

## Enemies and the Arcade
- [ ] **The One Cut** (Arcade wave 20's boss, or K in the dojo): every blow kills. It has slow, obvious cleaves and a random very quick thrust; parrying the thrust is worth 100 Weight.
- [ ] **New hazards:** a **sniper** you read by ear (the bolt working, then a far crack; Arcade from wave 6) and **burning shingles** you can cut back (from wave 8).
- [ ] **Hazards are calmer:** the default is CALM, and a parry a bit early or late now counts (Settings → Arcade → Hazards: off, calm, normal or wild).
- [ ] **The run ends** when you die: a results card (score, wave, best streak). A new run starts from Settings → Arcade → Start at wave.

## Title, menus, settings
- [ ] **The title:** the live roof shot, the logo sliced by a red cut, "Press any key" with a blade-draw sound, the numbered menu, and **How it plays**.
- [ ] **Settings, regrouped.** New ones:
  - camera: field of view, camera distance, soft lock, cinematic cameras;
  - effects: flashes, ink frames, blur, hit-stop;
  - HUD: HUD size, number size, damage you take, hints;
  - Arcade: start wave, enemies, hazards.
- [ ] **Things between you and the camera** (lamp posts) fade out.
- [ ] **Sounds:** each has its own now: the lock and lock switch, the yank, the finisher beats and kill, a boss felled, the jackpot, the sniper, the embers, the guard's block, deflected, the guard counter, the six abilities, the air lunge, a flyer downed, and the title's cut. Does anything still sound borrowed?

## On the phone
- [ ] **Install:** iPhone: Share → **Add to Home Screen**, then open it from the icon (true full screen). Android: the first tap goes full screen. Held upright, the game asks you to turn the phone.
- [ ] **The scheme chooser** on the first run: **Modern** or **Classic** (you can switch later in Settings → Touch).
  - **Modern:** seven buttons. Hold Attack beside an enemy for the **auto combo** (it waits while they guard). The **context button** becomes Finish, Revive, Dive, Slide or Hook. A tap on Counter gathers for you.
  - **Classic:** nine buttons and no help.
- [ ] **Both schemes:**
  - The Parry button **flashes red** when a blow is coming.
  - Tap an enemy to lock on; tap empty ground to let go.
  - The stick floats and turns gold at sprint speed.
- [ ] **The assists** (Settings → Touch; each has its own switch): parry (wider, or automatic), camera follow, lock on attack, sprint at full tilt, one-tap Hook, tap-to-use abilities.
- [ ] **The look:** the icons, the glass buttons, a press that responds instantly, and the meter rings. Settings → Touch has size, opacity and look speed.
- [ ] **Frame rate:** the resolution drops by itself when frames run long. Settings → Touch → Render resolution if it still stutters.

## Co-op only (for when you're both on)
- **Connecting:** Connect (the same room, LOVETOWN by default), Invite links, the name field, the version check, and reconnecting by itself, including after switching apps on an iPhone. The gold status line says why a join failed.
- **Friendly fire** is off by default; the host decides (co-op panel, F2).
- **IN STEP:** your partner parries, a pink ring appears on you, and you parry then. **Cover:** guard beside your partner (a COVERING arc). **Merged Counters:** let go within 1.5 s of each other for ×1.5 each.
- **Abilities on your partner:** Heal from across the roof, Revive from 40 m, Shield (flash to their side).
- **Both down ends the run.** The results card appears for both, and either of you can start the new run.
- **The partner's sounds** (a setting, 60%), and the notes when they go down, get back up, arrive or leave.
- **The Playground:** stations are your own, and the guest's dojo keys ask the host.
- **Hazards and shots aimed at either of you** show on both screens. No slow motion in co-op; hit-stop is local.

## Still open (QUESTIONS.md)
- More abilities for the wheel (the list is open).
- The co-op-only Counter tiers (GDD 6.2).
