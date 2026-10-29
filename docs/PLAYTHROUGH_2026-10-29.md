# The first hour, played end to end (2026-10-29)

HQ's first review asked for the seams no single beat's gate sees: places and scenes handing over, saves and restores, dead time, prompts,
a fight against its tutorial, the music and the ambience at each change, the phone's frame per place. This is the game as built on `main`
at c2a78574, played by script from New Game (localhost: the descent and the montage) to as far as Day 2 goes, **without one checkpoint
jump between beats**.

**How:** `dev/playthrough.js` (the beats chained the way the beat scenarios drive them, and a monitor on every frame);
`node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 --arg hero=vee|clyde [--arg phone=1 --size 852x393 --arg time=1]`;
co-op: `node dev/playthrough-coop.mjs` (the host plays it, the guest keeps up, over a real local WebRTC link). Fights are played by a fair
reader: it faces and cuts or shoots the nearest enemy and parries 70% of the blows that reach it. Frames: `dev/refs/playthrough/2026-10-29/`.
Times below are game minutes since New Game in Vee's solo run (it reached 18:00 on Day 2 in 17:37); the clock is the game's.

## The seams, worst first

| # | When (run · clock) | The seam | Evidence | Owner |
|---|---|---|---|---|
| 1 | 17:37 · Day 2, 18:00, the Lower Ring | **The ring's exit throws the story back to New Game and saves over it.** The objective says "Go home."; the exit says "Go to The Outer Works"; taking it lands at Chapel Square, 23:57, Chapter 1, and the save becomes `{chapel, 0, 23:57, oath: false, got: []}`: Day 2, the oath and every unlock gone | `campaign.js` `clean()` refuses `works` outside exploring and falls back to the default save; reproduced alone (`ring.js` probe: save before `ring 5 164400`, after `chapel 0 86220`) | story (day2.js: the ring's exit), HQ (campaign.js's fallback must never overwrite a save) |
| 2 | 4:10 · 00:17, the club (Clyde) | **Clyde's blasts break the dance floor and he falls into a basement under the whole club, with no way out.** Every story place is a 0.6 m slab of breakable town tiles over a solid floor at −6 (`World.floorY = -6` in all 8 places checked); `Campaign.tick` respawns only below −12 or outside the area. In a 20 s tutorial fight his shotgun hit the floor 77 times (`TownStructure.hit` at y 0.2, r 2.2, power 6) and opened 208 m² of holes; he dropped at (22.8, −2) and walked on under the floor at y −6 to stand 1.25 m beneath Vee: "met" needs them within 2 m in height, so the club never goes on. Reproduced three times as Clyde; Vee's runs never broke the floor | `under` events in the timeline; `pit3.js` probe (hits, holes) | impact session (what a hit may break: a walking floor never opens to the void), HQ (campaign.js: respawn anyone below the street, not only below −12) |
| 3 | restore · 00:17, the club's "find" | **Reloading at the club's "find the other" checkpoint leaves a fight with nothing in it.** The save (club, stage 2) restores to "Clyde is across the floor. Fight." (the beat before), no enemies, one left in a queue that never spawns, no other hero, and nothing changes in 15 s | restore table below | story (club.js: rebuild the beat a save names) |
| 4 | restores · the club 1, 3, 4; the ring | **Restores come back without the other hero** at the club's stages 1, 3 and 4 (the breakout says "Together. Through the wall." with no one there) and on the ring at 18:00. Pod Row, home and Day 2's restores have them | restore table | story (club.js, day2.js) |
| 5 | 14:03 · Day 2, 12:17; 17:37 · 18:00 | **Wrong chapter cards on Day 2.** The walk at 12:17 cards "CHAPTER 1 · THE CLUB · THE LONG STREETS" (the place's own chapter: `approach` is THE CLUB's); the ring at 18:00 cards "CHAPTER 2 · MORNING" | `pt_vee_32_walk.png`; the timeline | story (story.js `chapterText`: the day's chapter, not the place's) |
| 6 | the whole hour | **No music after the montage.** From Chapel Square on, nothing plays but the ambience beds: the fight score runs only in the Playground (`fightmusic.js:50`, `Game.mode === 'playground'`), and `Music.play` is called only by the prologue. The club's fights, the police wave and Day 2's square are silent of score | `music` field: only `amb:*` changes after 1:54 | club-music (the club's song), HQ (the fight score in the story) |
| 7 | 4:11–4:52 · the club | **Two tutorial voices.** Beside the implant's lessons (`IMPLANT: CUT · L-Click`, `PARRY · R-Click · AS IT LANDS`, `DASH`), the arcade-era `Prompt` tips fire in the story: "Read the front of it.", "Guarded. They block what they see coming.", "That was one decision." (said of nothing the player did), "BARRAGE — parry only the FIRST shot.", "Deflected. Mashing into a guard gets you thrown off." | `prompt` events; `game.js:139-196` (keyed, once each) | HQ (game.js: no arcade tips in a campaign) |
| 8 | 4:43–5:28 · the police wave | **The police wave is a step past what the club taught.** The tutorial: 4 swordsmen and dancers, 13 s, 0 health lost (Clyde 12). The floor on the way: 6 more, 16 s, 5 lost (Clyde 17). The police: brutes and gunners, never taught by the implant, 45 s, **91 health lost** from 58 (healed on the way); Clyde never reached it after #2. A brute's weight and a gunner's barrage get one arcade tip between them | fights table | story (club.js: the police wave's mix, or one implant line for the brute and the barrage) |
| 9 | 9:42–11:44 · 09:30, the garage | **About a minute of standing in the garage.** Between customers the objective reads "The garage is open." for ~12 s, then "Serve Hal." and ~9 s more before the offer: 21 s each gap, three gaps, with nothing to do or look at | waits: tobias 9 s, hal 20 s, noor 20 s, to the priest 9 s | story (day2.js) |
| 10 | 2:55 · 23:58 → 00:16; 6:20 · 00:19 → 00:19; Day 2 | **Clock jumps with no card, and one walk that takes no time.** The club's door jumps the clock 18 minutes (`travel` sets it to 00:16); walking home from the club through Pod Row takes 0 minutes (00:19 at both ends); Day 2 jumps 06:02 → 06:12 at the morning's end, 06:13 → 06:40 at the yard, 06:42 → 09:30, 09:32 → 11:10, 11:12 → 12:17, 12:20 → 18:00, each shown only by the place card | `clockJump` events | story (a time card where the clock jumps; Pod Row's walk worth a few minutes) |
| 11 | 9:05 · 06:40 | **The yard has two names.** Live it cards "THE PLAYGROUND"; restored from its save it cards "THE SCRAPYARD" (the place's own name). "The Playground" is also the menu's sandbox mode | timeline at the restore of `yard 5` | story (day2.js) |
| 12 | 0:30, 0:59 · the montage | **The memories' own prompts flash for one frame in the watched montage:** "MOVE · DRAW" (steps) and "W · TO HIM" (the proposal) show for 0.1 s and clear, in a montage the player only watches; in co-op the host also gets "Hold Q to choose an ability (heal, revive, shield your partner), tap it to use." at the robot memory | `pro`, `prompt` events | story (prologue.js / descent.js: no prompt while a memory is watched) |
| 15 | co-op · every exit | **"Wait for your partner at the exit." when the partner is on it.** With both on the exit, the host's first press is refused and a second, 2 s later, goes: the host judges the guest by where its link last put them. Two people arriving together will see it at every exit | co-op timeline: chapel, the Long Streets, Pod Row | HQ (campaign.js `travel`: give the partner's arrival a beat, or judge it on the guest's machine) |
| 16 | co-op · 00:17, the club's tutorial | **"IMPLANT: CLEAR" while the floor isn't.** In co-op (two more enemies on the floor) the implant said CLEAR at 4:25 and the stage moved to "find" only at 5:43: one swordsman stayed alive and out of reach of both players' readers for 90 s. Not seen solo | co-op fights: tutorial 90 s, 5 kills, 1 left | story (club.js: CLEAR on the half's own enemies, or the stage on CLEAR) |
| 13 | 5:28 · the breakout | **The wall didn't take my charge** (held 0.9 s at the other's side, facing it, as club-beats.js does); it opened 17 s later by itself. My input may be at fault; worth a look by hand | `wall still shut`, then the action at +17 s | story (club.js) |
| 14 | 14:03 · 12:17, the walk | **The square waits for you to walk into it.** "The square." is all the objective says; nothing starts until you are ~12 m in (the beat scenario sets `Player.z = 79`) | the walk's waits | story (day2.js: a line or a sound from the square) |

**What held:** every place change and every save worked in order; no frame errors in any run (0 in `__errs`); 15 to 19 saves a run, and
every restore landed in its place with its objective (apart from 3, 4 and 11); the death at the club's find (in my first runs, before the
reader parried there) went to the death menu, and Retry put the hero back at the find with its objective; the canvas was never black longer than a
blackout the story meant (the club's 4.6 s at 00:17; the veils are 0.2–4 s: the oath's end 0.4 s, the morning's open 4 s); the ambience
hands over at every place (storm in the square and the streets, the club's bed, Pod Row's, the room's) and not before.

## The timeline (Vee, solo)

| Run | Clock | Where | What happens · the seam |
|---|---|---|---|
| 0:00 | | New Game | the dive (localhost) |
| 0:16 | | the windows | the choice shows 16 s in; picked Vee |
| 0:17–1:54 | | the montage | seven memories watched, 97 s; #12 |
| 1:54 | 23:57 | Chapel Square | card CHAPTER 1 · THE CLUB; ambience storm |
| 2:24 | 23:57 | the Long Streets | the walk's five lines |
| 2:55 | 00:16 | the club | **+18 min at the door** (#10); MOTOR OFF; the cup, parried |
| 3:19 | 00:16 | | "something is wrong"; the swing; MOTOR ON at the bar |
| 3:47 | 00:17 | | 00:17: the body, the 4.6 s blackout, the flicker |
| 3:54–4:11 | 00:17 | | HOLD HIS ARM; torn; the tutorial (13 s) |
| 4:11 | 00:17 | | find the other; **arcade tips** (#7); **Clyde: the floor gives** (#2) |
| 4:30 | 00:17 | | met; HEAL; the other down 2.6 s later; REVIVE in 1.6 s |
| 4:43 | 00:17 | | the police; **91 health lost** (#8); WEIGHT · A COUNTER |
| 5:28 | 00:18 | | the breakout; the wall (#13) |
| 5:53 | 00:19 | Pod Row | Rafe at 6:04, SAY HELLO, his line |
| 6:20 | 00:19 | home | **0 minutes for the walk home** (#10); HOLD HIM, the talk (8 lines), the bench, OATH.SYS |
| 6:48 | 06:02 | home | card CHAPTER 2 · MORNING; the morning (3 talks, the news, the eyes) |
| 7:25 | 06:12 | | +10 min; "The Playground. Test the thing." |
| 9:05 | 06:40 | the yard | +27 min; the pipe, the watchdog, the throw back, sparring; #11 |
| 9:42 | 09:30 | the garage | +2 h 48; three customers; **a minute of standing** (#9) |
| 11:44 | 11:10 | home | the priest, 15 lines; "Still your own." |
| 14:03 | 12:17 | the Long Streets | **card CHAPTER 1 · THE CLUB** (#5); the square (#14); the man; "It's 12:23." |
| 17:14 | 12:20 | | the roofs (my script's teleport: the climb not scripted) |
| 17:37 | 18:00 | the Lower Ring | **card CHAPTER 2 · MORNING** at 18:00 (#5); "Go home." · "Go to The Outer Works" → **New Game's Chapel Square, the save overwritten** (#1) |

Clyde's runs followed the same path to the club's find, where #2 held every one of them.

## Restores (each save reloaded as a fresh start would, then 3 s and 15 s)

| Save | After 3 s | After 15 s |
|---|---|---|
| chapel 0 · approach 0 · club 0 | its objective, nothing missing | the same |
| club 1 (torn) | "Clyde is across the floor. Fight.", 1 enemy, **no other** | the same |
| club 2 (find) | **"…across the floor. Fight.", 0 enemies, 1 queued, no other** | **the same: stuck** (#3) |
| club 3 (police) | the police, 3 then 6 enemies, **no other** | fighting |
| club 4 (breakout) | "Get through the service exit.", **no other at the wall** | the same |
| podrow 0 · home (night) | the other there; HOLD HIM offered | the same |
| home 06:02 · 06:12 · yard · 09:30 · 11:10 | each beat restarts, the other there | the talks start |
| approach 12:17 · 12:20 | "The square.", the beat from its start (a 12:20 save replays 12:17) | the same |
| ring 18:00 | "Go home.", **no other** | the same |

## The phone (852×393, touch, Vee)

The same path to the yard (my script stalled on Vee's mark there with touch on). Each place's frame on arrival, Mac GPU headless at the
phone's size, in turns with `gl.finish` (relative only; the phone's own numbers are CS-139's): the montage 2.8 ms, Chapel Square 3.7,
the Long Streets 3.0, the club 3.5, **Pod Row 7.0** (twice any other place), home at night 5.0, the morning 4.0, the yard 4.1. Pod Row is
the place to measure on the iPhone first. The police wave cleared with 4 health lost on the phone run (the same reader), so #8's 91 is a
range, not a rule.

## Pod Row's frame (HQ's follow-up, 2026-10-29)

"About twice any other place" was two things. **On arrival** (the figure in the table above) every place's first frames are slow
(first entry: 195 ms for Pod Row, 210 for the Long Streets: shaders and textures); that part is shared. **In play** Pod Row costs about
1.2 ms a frame more than the Long Streets at 852×393 (per frame with `gl.finish`, the Mac headless: 2.9–3.4 ms against 1.7):

| Part | Share | How measured |
|---|---|---|
| **The solo stand-in's body** (`Story.scene.mate`, a `Kid` carrying a full approved hero body from dress.js, rebuilt ring by ring on the CPU every frame) | **~1.0 ms CPU** of the 1.2: `Story.tick` 1.04 ms a frame, of which the stand-in's `fig.update` is all but 0.03; Clyde's body as the stand-in 1.66 ms (his 12 ropes 0.5 of it), Vee's own 1.18. The Long Streets has no stand-in. Home at night pays it too (2.45 ms) | `dev/scenarios/podrow-cost.js`, rendering off |
| The extra draw calls (190 against 84: the pods' and lamps' town pieces, the walkers) | ~0.3–0.4 ms GPU | the frame with every material group hidden in turn: no single group is worth more than 0.4 ms |
| The opening asides and the place card on the HUD | ~0.4 ms, the first 2 s only | the HUD off against on |
| Shadows, lights, the pools, the signs, half resolution, bloom | within noise (±0.3 ms) | the same toggles |

The solo partner's second game (the bot) is not in this: it is off on a phone by default and cannot boot in the stepped harness.

**The fix (story session, `js/prologue.js`'s `Kid.update` or `js/story.js`'s tick):** rebuild a stand-in's body only on frames the camera
can see it (its pose still animated and solved every frame, so it is right the moment it comes back into view: no frame skipping, rule
8). On Pod Row's walk the stand-in is off-screen **97%** of frames (6.5 m behind or beside you); at home 26%. Measured in a probe (the
change patched in from outside, nothing committed to the game): the stand-in's cost on the walk **1.08 → 0.54 ms a frame**
(`dev/scenarios/standin-cull.js`; the machine at load 136 then, so the absolute numbers are high and the ratio is the result). The same
helper serves the club's and Day 2's stand-ins. The bigger lever is in dress.js (Codex's): a cheaper body when it is far or small on
screen, for every second hero.

## The first-entry hitch (HQ's follow-up, 2026-10-29)

The ~200 ms first frames on arrival, split (852×393, `dev/scenarios/first-entry.js`):

| Part | Cost | Whose |
|---|---|---|
| **Shaders the launch burn misses.** With the burn (players have it on by default; the harness skips it), the first place still compiles 4 programs in its first frame, **~80 ms** (89 ms against 6 on a warm entry): the four crates `Campaign.enter` drops (`Breakables`' MeshStandardMaterial, 16 meshes), 3 sprites with a map, and 2 ShaderMaterials. The burn builds each district with `World.load`, so nothing `Campaign.enter` or a story scene adds is in it. Without the burn: 33 programs, 209 ms; Pod Row 2 more, 260 ms | HQ (gfx.js). **Fix:** compile at every place's entry: right after `Campaign.enter` builds, `R.renderer.compileAsync(R.scene, R.camera)` into the composer's target before the first frame (off the main thread where KHR_parallel_shader_compile is), so whatever a place or a scene adds is caught without a list to keep; a warm place has nothing new and costs nothing. The smaller fix: a crate in each of the burn's town stages |
| **The audio's start.** The very first campaign build is 113–193 ms, 78 of it `Sound.init` | the harness: in play the audio starts at the title's first press, before New Game. Nothing to fix |
| **The place's own build, every entry.** Warm, Pod Row's `Campaign.start` is ~40 ms and its first frame ~30 ms (103 geometries made and uploaded each time: the town's pieces and the street's figures); home's first frame 26–31 ms; the Long Streets ~50 ms of build and a 6 ms frame; `Breakables.reset` ~11 ms on every entry | story / world-look (town.js). It falls on the place cut, where the picture changes anyway, so it reads as a cut, not a stutter; worth a look only if a sound or the music drops on it |

### The compile at entry, tried and measured (2026-10-29)

HQ asked for fix 1 built in gfx.js. Built: `Campaign.enter` flagged the entry, and the next draw (after the first tick, so the story's
figures existed) compiled the scene into the composer's target. While a program was still linking, it drew black instead of waiting,
for at most 0.5 s. Measured with the burn on, at 852×393 (Mac headless):

| Place (first entry) | Worst first frame, off → on | First drawn, off → on | Programs |
|---|---|---|---|
| the Long Streets | 66.9 → 50.8 ms | 66.9 → 78.2 ms | 4 → 7 |
| Pod Row · the club · home | 29.9 · 10.2 · 15.1 → 32.9 · 12.0 · 19.2 ms | the same | 0 |

It moves the cost and draws the place later, and it compiled 3 programs nothing would have drawn. **Taken back out, not landed.** Why,
from the split (`dev/scenarios/entry-split.js`): creating the missed programs costs **2–3 ms** on the main thread; linking runs off it.
A first entry's frames go to:
- **the build:** 126 ms at the first campaign place, mostly the harness's audio start; 18 ms Pod Row; 2–3 ms the club and home;
- **the first tick, where a story scene makes its figures:** 31 ms the Long Streets, **22 ms Pod Row, 15 ms home**, 6 ms the club;
- **the first drawn frame's uploads:** 17 ms the Long Streets, 11 ms Pod Row, 6–7 ms the club and home.

Extending the burn instead (also compiling for the screen, plus a crate in each town stage) still left 3 programs and the same 61 ms,
at twice the burn's programs (84 against 46); taken back out too. What would remove the entry hitch is building a scene's figures
before its place's first frame: a figure pool, or building them under the place's card. That's the story session's, and it lands on the
cut. The iPhone simulator probe (`dev/entry-probe.html`) is written but not run to its end: held upright, the game stays at its "turn
your phone sideways" gate.

## Co-op

Over a real local WebRTC link (`dev/playthrough-coop.mjs`), the host Vee, the guest Clyde keeping up and fighting its own half with the
same reader. Covered: New Game → the windows (two heroes) → the montage watched together → Chapel Square → the Long Streets → the
club, every beat (motor off, the cup, the turn, the bar, 00:17, torn, the tutorial, find, HEAL, REVIVE, the police, the breakout) →
Pod Row (Rafe's talk) → home → the talk → the oath's bench. 0 frame errors on either machine; the clocks and places matched the
whole way; the police wave took 25–34 s for the pair with no health lost (solo: 45 s, 91 lost). **Not reached: Day 2 in co-op.** The
bench builds the oath only while both hold for 4.2 s together; the host's 5 s hold and the guest's hold, arriving over the link a beat
later, did not overlap long enough. That is the script's timing, not the game's (the bench says "BOTH OF YOU · BUILD IT"). Seams: #12's
tip, #15, #16.

## The re-run on fbc8557f (2026-10-29, after the save fix 404b2d19 and "The ground holds")

Solo as Vee and as Clyde, and co-op (host Vee, guest Clyde), all three to 18:18 on Day 2 with 0 frame errors. The bench's hold is now
held until the oath arms; the co-op guest holds when its screen asks (the bench runs as a cutscene since 404b2d19) and takes its own
offers (the yard's THROW is Clyde's). **Co-op now plays all of Day 2**, the ring and Hal included, with the other hero there on every
restore.

| # | Now | Evidence |
|---|---|---|
| 1 | **fixed** | the ring at 18:00 runs to Hal's end (18:18); nothing sends the story to Chapel Square or saves over it |
| 2 | **fixed** | Clyde's whole run: no frame below the street; his tutorial 8.9 s |
| 3 | **fixed** | club stage 2 restores to "Find Clyde." with its six enemies (Vee; in co-op "Together. Fight.") |
| 4 | **fixed** | the other hero is there on every restore from club 2 on, the ring included; in co-op on every one |
| 5 | **fixed** | 12:17 cards CHAPTER 2 · MORNING · THE LONG STREETS; 18:00 cards DAY 2 · 18:00 · THE LOWER RING |
| 6 | on localhost, not seen here | the fight score now runs in the campaign and on the ring (`FightMusic`, cues in day2.js), but only on `DEV_HOST` and never under webdriver, so these runs hear nothing but the beds |
| 7 | **fixed** | no arcade `Prompt` tips in the story; the only prompt is the cup's "R-Click · A CUP" |
| 8 | better | the police wave: Vee 43 s, 49 lost (was 91); Clyde 12 s, 0 lost; co-op 17 s, 0 lost |
| 9 | open | the garage: "The garage is open." then 13 s to each offer, ~24-37 s a customer standing |
| 10 | open | the club's door still +18 min with no card (23:58 → 00:16); the walk home now 1 min (00:20 → 00:21) |
| 11 | one name | THE PLAYGROUND both live and restored; it still shares the name with the menu's sandbox |
| 12 | open | "MOVE · DRAW" and "W · TO HIM" still on screen for one frame in the watched montage |
| 13 | better | the wall opened 2.5 s after the charge (was 17 s by itself) |
| 14 | open | the square still starts only when walked into: 20 s of "The square." and nothing |
| 15 | open | "Wait for your partner at the exit." still shows with both on it; the second press goes |
| 16 | open | co-op: IMPLANT: CLEAR at 4:23, find only at 5:43 |

**New:** the club tutorial's parry lesson (Vee, the "A GLINT" swordsman) stood 84 s solo and ~80 s in co-op with no blow reaching
her and no parry, then the stage moved on. A probe of the same beat on its own (`dev/scenarios/playthrough-lesson.js`) clears it in
12 s with blows landing, so the full run's state matters (it may be #16's straggler, solo too). Clyde's lesson: 0.2 s.
**The script's own:** the walk out of home stalls ~88 s on the house's pathing every time (the reader's straight line, not a seam).

## The third run, New Game to 21:45 on Day 2 (on 36f4bb65, through slot.mjs)

After HQ's fixes for #9, #10, #12, #14, #15 and #16 and the first hour grown to 21:45 (20:40, the clock). The driver now plays the ring
(the hook, the stop, Hal, the module, home) and the clock (the talk, the plug-in held, the house theirs) and stops at 21:45.

| | New Game → 18:18 | New Game → 21:45 |
|---|---|---|
| solo Vee | 982 s (16:22) | 1101 s (18:21) |
| solo Clyde | 918 s (15:18) | 1003 s (16:43) |
| co-op (host Vee) | 910 s (15:10) | 992 s (16:32) |

(Game seconds the script took, its own straight-line walks and the ~88 s house stalls included; a player's will differ.)

| # | Now | Evidence |
|---|---|---|
| 1-5, 7 | **fixed**, held | the ring runs to its end; no frame below the street; every card right; the only prompt the cup's |
| 8 | better, held | the police wave: Vee 44.5 s, Clyde 12.4 s, co-op 14 s; no deaths anywhere |
| 9 | **fixed** | each customer comes in 4-4.7 s after the last left; the first offer 10 s after the garage's card |
| 10 | **fixed** | the club's card says CHAPTER 1 · THE CLUB · 00:16, the jump carried by the time on it |
| 11 | one name (HQ: keep it) | THE PLAYGROUND |
| 12 | **fixed** | nothing but "R-Click · A CUP" in the whole run |
| 13 | held | the wall opens as soon as the hero reaches it ("Now! Run!"); the 41 s is the script stuck 4.7 m short |
| 14 | **fixed** | the square's man drifts 7 s after the card (was 20 s of nothing) |
| 15 | still shows | co-op: "Wait for your partner at the exit." on the first press at Chapel Square, Pod Row and the Long Streets; the second press, 2.2 s on, goes. The guest follows the host by script, so where it stood at the first press isn't logged |
| 16 | **fixed** | co-op: IMPLANT: CLEAR and the find on the same frame (4:12) |

**New, fixed here:** a reload of the ring's 18:27 save (after Hal; the street entered quiet) threw "reading 'visible'" in
`Day2.conTick` on every frame, solo and in co-op on both machines: the quiet street makes no console. Guarded; the check "the ring
reloads after Hal".
**New, open:** co-op, Hal went down 3.7 s into the street's fight (one parry, one kill; solo Vee 60.5 s, Clyde 28.5 s). The cause is
not read yet.
**The script's own:** co-op, Vee's hook didn't put her on the bridge within 4 s (it did solo) and the module (Clyde's to take, the
guest's) waited 10 s; both moved on. The house's exit stall (~88 s) as before.

## Not checked

Day 2 in co-op (above); Clyde's solo path past the club's find (#2 stops it every time); the yard on the phone (my script stalled on the
mark with touch on).

The title's dive itself (title.js runs on its own frame loop, so New Game was started the way the menu's handler does it); the song's sync
in the montage (`__nosong`: the montage ran on its own clock); anything heard (the audio context ran muted: the beds' and songs' state
were read, not their sound); the climb onto the roofs on Day 2 (teleported); feel, look and sound, which are the user's. Paths the script
walked in straight lines; where it stuck ("stuck" in the raw timeline) it was the script's pathing, not a seam, and it moved the hero on.
