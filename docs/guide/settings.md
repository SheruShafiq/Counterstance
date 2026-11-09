# Settings: why each one exists

Every row in Settings is here, with its kind and its reason. `node dev/check.mjs` fails ('settings ledger') when a row in the game
has no line here, when a line here has no row in the game, when a kind isn't one of the eight below, when an `ab` row isn't on
BOARD.md's "Still to be settled" line, or when a `flag` names no card.

Why (2026-10-14): the user picked the implant HUD on 2026-10-08 and the three losing styles stayed in Settings for six days, beside
"Play as Clyde" (a hero pick living in Settings) and two experiments off since 09-30 that nobody had picked (the user: "Why can I
still choose different hud styles despite settling on one?"). AGENTS §4 already said "remove the others"; prose alone didn't hold.

**The kinds:**
- `choice`: the player's taste (the camera, the sound mix, what the HUD shows). Stays.
- `comfort`: for a body or a pair of eyes (flashes, shake, motion, sizes, inverted look). Stays.
- `effect`: an effect's own toggle or scale (AGENTS rule 10). Stays.
- `perf`: costs frames or memory; a slower machine turns it down (rule 10). Stays.
- `rule`: changes how a mode plays (Arcade's start, hazards, friendly fire). Stays.
- `dev`: a making or testing aid. Stays, hidden on the public site where it should be (`data-dev`).
- `flag`: work in progress behind a switch, off by default (rule 15). Name its card; it goes when the work ships or is dropped.
- `ab`: versions the user hasn't picked between. Must be on BOARD.md's "Still to be settled" line (by the label below). **When the user
  picks, the row, the losers and their code go in the same pass**, and this line with them.

**Where a row goes** (2026-10-14, the user: "Go on the grouping!"; before, rows sat where they were added: Effects had 21, comfort was in three places): a section is what a player is looking for, not where the code lives. Camera and controls · Comfort (flashes, shake, motion, brightness: for a body or a pair of eyes) · Impact (how a hit feels) · The look (the picture's colour and light) · HUD · Audio · Graphics and performance (anything that costs frames; the graphics block finds it by the name's start, `Graphics`) · Touch · Arcade and co-op · Developer (`data-dev` on the heading and its rows: never on the public site). A row in the wrong section is a bug.

A setting that is really a choice of who or where you play (a hero, a mode) belongs on the title or in a route (`js/route.js`), not here.

| Row | Setting | Kind | Why |
|---|---|---|---|
| `s-sens` | Look sensitivity | choice | the mouse's speed |
| `s-inv` | Invert vertical look | comfort | flight-stick players |
| `s-fov` | Field of view | choice | wide or close |
| `s-camd` | Camera distance | choice | how far behind the hero |
| `s-duel` | Duel view | choice | a lock frames you both from the side, as the films draw a duel, and stays behind you in a crowd (render.js Cam, 2026-11-09); off: behind you, as it was |
| `s-soft` | Soft lock | choice | cuts turn toward the enemy you push at, or go exactly where you face |
| `s-holdpress` | Press instead of hold | comfort | a talk's holds (0.35 s of F a line) as one press, for hands a hold costs (the accessibility lane, 2026-11-04); in a fight the latch rule (Input.down/up, HQ 2026-11-05, XAG 107): a hold past 0.3 s latches when let go, the next press of the same key lets it go, the parry's press passes as always |
| `s-cine` | Cinematic cameras | comfort | the Counters' composed shots, off for players they disorient |
| `s-tellsize` | Tell size | comfort | the enemies' glints before a blow, 75% to 200% (the audit, 2026-11-04: the parry-only slit was a third of the star) |
| `s-tellshape` | Clearer tells | comfort | 0 Classic · 1 Clear (default) · 2 Every shape; the parry-only's colour also its trail's and the teach ring's (tellCol, enemies.js); the heavy's ring only at Every shape (the thinking room, 2026-11-05: it haloed the slam's wind-up); a shape per blow (white star, gold star in a ring, magenta diamond for parry-only), so no red has to be told from Vee's crimson or the gold; on by default since HQ's call (2026-11-04: "Light and heavy glints distinct by shape, parry-only legible without colour or sound"); off is the old red, gold and crimson slit |
| `s-softdark` | Soften the blackout | comfort | the parry's lights-out (rule 3) eased in over 90 ms instead of one frame, the same depth and length; for eyes a hard cut to black hurts (the accessibility lane, 2026-11-04) |
| `s-shake` | Screen shake | comfort | |
| `s-flash` | Flashes | comfort | full-screen flashes, down for anyone they hurt |
| `s-ink` | Ink impact frames | effect | the black-and-white frames on the heaviest moments |
| `s-inkstyle` | Ink frames' look | choice | Cut-in by default (Zenless Zone Zero's order and two-tone redraw, FB-1175, HQ 2026-10-30), Classic kept as the option the user approved |
| `s-shadow` | Ground shadow | effect | the round disc under every body, off by default since 2026-10-16 ("it doesnt even look that good in game"); on, it shows where a jump will land |
| `s-finale` | Finale kills | effect | Clyde's run-ending kill as the duelist's |
| `s-strainfx` | Strain effects | effect | sparks and smoke off a charge past its limit |
| `s-beatfist` | Fist Close | effect | the Combat Gods films' full-charge beat (CS-239, FB-1002): the hand's light; 0 is the old sparks; localhost until approved |
| `s-beatflare` | Flare-up | effect | the films' Counter beat (CS-239): the drop, the pillar, the flame outline; 0 is the old pull; localhost until approved |
| `s-bossfx` | Boss tells | effect | a phase boss's tell ring and phase flash (boss.js, FB-1076); localhost until approved |
| `s-beatcatch` | Catch | effect | the films' afterglow on a heavy parry at 5+ and a big kill (CS-239); localhost until approved |
| `s-comiceyes` | Comic eyes | effect | anime's comic eye shapes for a beat outside the serious fights (CS-190, FB-1021, js/manpu.js); localhost until approved |
| `s-speckle` | Ink speckle | effect | spatter in the ink frames |
| `s-brk` | Things that break | perf | breakable props on the roofs |
| `s-townlight` | Town visibility | comfort | how much of the dark town you can see |
| `s-townglow` | Town reflected light | effect | |
| `s-townnight` | Night look | effect | the town lit only by its own lamps, signs and screens (CS-029; in production since FB-1153) |
| `s-townwet` | Wet ground | effect | puddles mirroring the lamps; costs a few operations per floor pixel, so it scales to 0 on a slow phone |
| `s-townfloor` | Night lift | effect | the lifted night (FB-1216, GDD 16.6): each place's ground its own material at a readable value, the walls and props a notch above black; rule 10's scale, 0 is the old all-black night |
| `s-townedges` | Edge lines | effect | the night look's lit edges on ledges, steps and wall tops (FB-1097); scaled by Town visibility |
| `s-townhaze` | Light in the air | effect | the lamps' and floods' cones and the signs' haze in the night look (CS-029, FB-1168); 0 is none, the look before |
| `s-clublights` | Club lights | effect | the club's light rig (js/clublights.js, the club lane, 2026-11-04): beams, a floor chase, a strobe at the drop; the strobes ask FX.flashOK() and follow Flashes (rule 10); 0 off |
| `s-townshade` | Bodies in the light | effect | the lamp nearest the heroes casts their shadows into its pool and is stopped by walls (CS-029, FB-1168); 0 is none, the look before |
| `s-townmotion` | Townsfolk motion | effect | the places' people turn at a line's end in one movement, sometimes stop, look round and turn on the spot, and shift their weight or look round at a shopfront: MotionBricks clips made offline from our own poses (HQ, 2026-11-01, FB-1180); off is town.js's own turn on the spot and standing still |
| `s-townlife` | Townsfolk react | effect | the places' people look round at a hero passing, step back from a sprint or a swing, put their hands up at a parry or a landing, run from a fight, gather round where it was once it's over, and the small scenes play as you pass (the busker's tune, the charm stall's argument); off, they stand and walk as before (CS-031, 2026-11-04, js/townlife.js) |
| `s-heart` | The Heart | effect | the plant's projected emblem over the town (CS-029); 0 hides it, under 50% drops its lensed stars and second noise octave; the plant itself always draws |
| `s-townfx` | Destruction effects | effect | glass, sparks and dust from breaking things |
| `s-rubble` | Rubble that stays | perf | how many broken pieces are kept |
| `s-bodies` | Bodies that stay | perf | how many of the fallen are kept |
| `s-beamshafts` | Light shafts | effect | cones of light in the world from a heavy parry or a Counter's peak, cut by bodies (Beams, the one look since 2026-10-19, FB-1014: the screen filter and Blades removed) |
| `s-bodymarks` | Lines on the heroes | effect | the suits' traces |
| `s-scars` | Scars | effect | the impact system's scars (CS-239, FB-1036): how long a blow's gouge stays, 100% the fight |
| `s-scarseam` | Scar seam | effect | the dark-red seam a cooled scar keeps (CS-239, HQ's gate 2026-10-25: "the user judges the amount") |
| `s-blood` | Blood | effect | the impact system's stain kind (2026-10-26, FB-852, FB-006): blood where it falls and splashes, ground and walls, lasting the fight; off for the squeamish; localhost until approved (production keeps its pool decals) |
| `s-impactdust` | Impact dust | effect | the impact system's dust off a blow, by its shape and weight (CS-239, FB-1036); localhost until approved |
| `s-bcloud` | Blast cloud | effect | Clyde's blasts' Palm Cloud and its drifting dots (CS-222, the blasts' look, 2026-10-25: "it just looks like he's farting"); 0 leaves the flash and the streaks |
| `s-decals` | Marks on the world | effect | craters and ichor, and how long they stay |
| `s-motion` | Zoom blur and colour split | comfort | motion effects some players can't take |
| `s-pglow` | The parry's darkness | choice | kept on purpose as a choice (Swell, Steady, Tight; BOARD "Still to be settled": "Kept on purpose as choices: the parry's darkness") |
| `s-pdv` | Vee's parry darkness | choice | rule 3: how dark, per hero |
| `s-pdc` | Clyde's parry darkness | choice | rule 3: none by default (2026-10-08) |
| `s-grade` | Colour grade | choice | teal murk to warm dusk; kept as it is (2026-10-14: "ditch 1", the neutral-black grade not wanted) |
| `s-grain` | Film grain | effect | off by default |
| `s-trail` | Trail grows with the streak | effect | the sword trail grows with the parry streak (the user, 2026-10-18: "make the trailer cooler and cooler the more parries you got", FB-975); rule 10 |
| `s-stop` | Hit-stop | effect | how long a hit holds |
| `s-newsl` | What's new at launch | dev | the making tools' panel (localhost and unlocked devices) |
| `s-skipintro` | Skip the intro | dev | testing (2026-10-12: "its quite a hassle waiting for the whole thing") |
| `s-hud` | HUD size | comfort | 75% to 175% (to 140% until 2026-11-04: a 1280x720 window drew the smallest words at 9.5 px) |
| `s-hudback` | HUD backing | comfort | the glass behind the panels, the dialogue and the prompts, 40% (the look) to 95%; at every value the faint words drawn at 75% at the least and every word outlined (HQ: readable by default), past 60% at 90% (the accessibility audit, 2026-11-04: 1.5:1 over the lifted ground) |
| `s-ghosts` | Lens ghosts | comfort | the red and cyan split on every word (the Kiroshi optics); off for anyone it blurs the words for |
| `s-dmg` | Damage numbers | choice | |
| `s-dmgs` | Damage number size | comfort | |
| `s-pnum` | Damage you take | choice | a red number over your hero |
| `s-huddmg` | HUD damage | effect | the implant breaking up under 40% |
| `s-hudbeat` | HUD on the beat | effect | the implant's light keeping the combat pulse |
| `s-hudclear` | Counters clear the HUD | effect | |
| `s-storyhud` | Story HUD | choice | CS-026: in the story the HUD off, the state read off the bodies (On the body, the default) or the arcade's implant HUD (Full); js/diegetic.js |
| `s-uisnd` | UI sounds | choice | the implant's sounds |
| `s-capsize` | Caption size | comfort | the spoken lines and their box, over the HUD size (the audit, 2026-11-04: they had no size of their own) |
| `s-capback` | Caption background | comfort | a solid card behind the spoken lines; the glass alone let them fall to 2:1 where a lamp shows through (2026-11-04) |
| `s-captime` | Caption time | comfort | how long the asides stay up, ×1 to ×2.5 (about 18 characters a second at ×1; 13 to 15 is the usual reading pace) |
| `s-hints` | Control hints | choice | each move taught as it can be done, its first few times (teach.js, CS-202; the user, 2026-10-31: "a teaching by doing system"); the Playground's keys |
| `s-vol` | Volume | choice | |
| `s-audiolag` | Audio delay | comfort | speakers' or headphones' own delay (Bluetooth), added to the parry's late grace; 0 changes nothing (CS-055) |
| `s-audiocal` | Tap to the beat | comfort | measures the audio delay by tapping to a click (CS-055) |
| `s-sspace` | Echo | choice | how much the rooftops ring |
| `s-silent` | Mute with the silent switch | choice | iPhone: obey the silent switch or not |
| `s-muteaway` | Mute when not focused | choice | quiet behind other windows |
| `s-rain` | Rain and wind | choice | the storm's hiss |
| `s-ambience` | Ambience | choice | every place's bed under the fight (audio.js Ambience, 2026-10-26): the club's crowd, Pod Row's night, a room's hum, the storm elsewhere |
| `s-astart` | Start at wave | rule | Arcade |
| `s-acount` | Enemies | rule | Arcade: fewer or more |
| `s-haz` | Hazards | rule | lightning, debris, the sniper |
| `s-one` | One cut | rule | any blow that lands kills you |
| `s-tmode` | Touch controls | choice | auto, on, off |
| `s-tvibe` | Vibration | choice | Android |
| `s-tsize` | Button size | comfort | |
| `s-topa` | Button opacity | choice | |
| `s-tlook` | Look speed (drag) | choice | |
| `s-tvee` | Vee on a phone | choice | Action (Genshin) or Shooter (PUBG) |
| `s-tclyde` | Clyde on a phone | choice | the same for Clyde |
| `s-tedit` | Button layout | choice | where each button sits |
| `s-tstick` | Stick | choice | floating or fixed |
| `s-ttrav` | Climb by walking into walls | choice | Genshin's traversal on a phone |
| `s-gpreset` | Graphics preset | perf | sets the rest of the graphics at once |
| `s-resh` | Resolution | perf | |
| `s-dynres` | Dynamic resolution | perf | off by default; on, it drops while frames run long (the user wanted an auto option, never auto by default) |
| `s-fpscap` | Frame-rate cap | perf | |
| `s-aa` | Antialiasing | perf | |
| `s-bloomq` | Bloom | perf | |
| `s-clothsim` | Cloth that moves | perf | the trousers' physics; off for a slower phone (2026-10-12: kept, moved to Performance) |
| `s-workers` | Worker threads | perf | work beside the frame on other cores |
| `s-burn` | Prepare shaders at launch | perf | compile every shader before the first fight |
| `s-bake` | Cached sounds | ab | the storm of sounds pre-rendered; on until the user confirms it sounds the same as live |
| `s-bow` | The bowstring | ab | a Counter's gather as a rising string in the fight music, landing on the release frame (CS-020); localhost only, on until the user confirms it |
| `s-clubmusic` | The club's music | ab | devil 1 as the club's song: dance, going wrong, the horror at 00:17 with the same chorus (CS-035); localhost only, on until the user confirms it |
| `s-wavescreams` | The town's screams | effect | CS-030: Day 3 at 06:17, the wave heard from the tunnel's mouth (Sound 'wave_scream': the crowd bed and the ripple's rings from the centre of town outward), its level; 0 off (rule 10) |
| `s-mix` | The mix | ab | the Sound layer's priorities (ranks, voice limits, the lowest stolen first), its ducks (music and rain under a parry and a Counter, the enemies under your blow, back in 0.3 s) and the weight that grows with every charge and blow, no ceiling (CS-050); localhost only, on until HQ approves it for production |
| `s-perfhud` | Performance overlay | dev | F3 |
| `s-ff` | Friendly fire | rule | co-op: your basic attacks can hit your partner |
| `s-partner` | Partner (solo campaign) | rule | the other hero fights beside you in a solo campaign, the game's own second player over a link inside the page (bot.js); production since 2026-10-26, on by default at a desk and off on a phone (a coarse pointer) until the user has tried it there (HQ) |
| `s-arcade6` | Arcade for six | flag | CS-227: the host seats up to four more players beside its partner by the room's name (seats.js), V switches hero in place with three or more, the waves grow past two; localhost until the user has played it |
| `s-synergy` | Co-op synergy | choice | CS-034, on by default (HQ, 2026-10-30): handoffs and their catch, covering fire, the In Step chain, both Counters on one enemy as one (synergy.js); the host's; off for a pair who'd rather fight apart |
| `s-oath` | The oath | rule | a downed hero's body, out cold, parries the blows at the other standing beside it (oath.js, the storyboard's Chapters 3 and 7); co-op and the story's scenes; localhost until approved |
| `s-pvol` | Partner's sounds | choice | how loud your partner's moves are on your machine |
| `s-prologue` | Story prologue | flag | CS-030: the montage before the campaign (the two windows, birth to the wedding, into Chapel Square); on by default since 2026-10-31 (the user: New "just teleported me into the chappel square"), off skips it; Continue never replays it |
| `s-storyclock` | Story clock | flag | CS-030: when the story looks at the time (Clyde's "We'll have that." at 05:30 on the old strip), the time large and low in the frame in his lens's colour, the next seventeen past under it; on by default, off leaves the heading's clock alone (rule 10) |
| `s-pencil` | Pencil | flag | CS-030: the montage drawn in pencil, 0 to 100, 0 is today's look; localhost only (js/pencil.js) |
