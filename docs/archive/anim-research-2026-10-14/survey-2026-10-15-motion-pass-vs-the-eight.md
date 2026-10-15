# Vee's motion pass: survey against the eight improvements (2026-10-15)

Read-only. Repo root: `/Users/sheru/Documents/DEV_Personal/Counterstance/` (paths below are relative to it). Nothing was run: no scenario, no measurement. Numbers are read from code and docs. Line numbers are from the working copy as read; `docs/FEEDBACK.md` was being edited by another session while I read it, so its line numbers drifted. Cite FB numbers, which are stable.

## 0. Short answers

- **Off by default.** `veeMotion` defaults to `off` (`js/variant.js:31-35`). The user only gets it by pausing, opening Try options, and choosing Vee: the motion pass. It is not a dev row, so it shows on the public site too.
- **Most of what the user approved for Vee is inside the pass,** so with the default off, the user plays today's Vee. The approved thrust, the dynamic parry, the spin parry, the back-dash charge, Superman's rise and the sheathed coil only exist with the switch on (section d).
- **Of the eight:** partly exist for 1, 2a, 2b, 4 (held beats only), 5, 7 and 8. Exists in the pass, not the default, for 6. Exists for enemies only for 2c. Exists as a dev A/B, untested, for 3. Missing: a spring layer on the player, and a wind-up before cut 1 or the long thrust. CS-213 (per-hit freeze, READY) and CS-234 (a brace, a supporting foot and force on attacks, Q167 open) overlap items 2, 5 and 7.
- **Two conflicts to settle before building:** item 8 says "torso upright", but the user's sprint references (FB-472) prescribe a torso 30-40 degrees forward. And items 1, 2, 4, 6 and 7 touch things the user has approved in default play (the jump, the basic chain, the Apex slide), so each change needs to be an option (rule 12).

## a. Every feature of the motion pass (`js/veemove.js`, 992 lines; `VeeMove` unless noted)

Gate and frames
- `on(e)` 169: true only for the local `Player` when `veeMotion` is `on`. Nothing below runs on a partner's Vee.
- `st` 170 (per-hero state), `toChest` 174 (world point to the chest frame), `hip` 176 (scabbard mouth on the left hip), `handTo` 188, `mixPose` 189, `armPath` 193 (hand paths round the neck; the arm audit), `wrist` 204 (forward grip keeps the wrist between ~45 and ~118 degrees), `elbowTo` 230.

Shape and constants
- `VM` 27-34: sheathe after 5 s calm; blade back to reverse 1.6 s after a cut; threat range 14 m; idle ladder at 16 / 34 / 52 s of a 75 s cycle; knees give at 5.5 m of fall, "deadly" at 26 m.
- `VA` layers 39-51: `rev` (42), `fwd` (46), `loose` (48), `lean` (50, her idle 2, from the wife's page).
- `VG` 35 and `update` 242-290: three grips (sheathed, reverse, forward), set by a cut, a parry, calm (5 s), or R by hand (`update` 267).

Blade
- `bladeLength` 350-364: the blade grows or shrinks through `bK`: a light bead of gold, a ghost of the lost length, sparks, sounds (`bladeGrow`, `bladeShrink`).
- `transition` 632-664: the draw (hand to hilt, blade slid out along the scabbard line), the sheathe (blade up by her head, then down to the mouth), the flip.
- `render` 965-991: sword and scabbard placement, the blade in flight during throws.
- `ink` 953-964 with `VInk` 141-166 and `VInkTex` 130: black brush strokes with an amber rim (`veeInk`).
- `flick` 787-796: a bullet met edge-on splits the way it came (the flick hook, `vee.js:18`).

Idle
- `pose` 310-344: layers for idle, locomotion and air, each eased in and out; dispatches slide, dash, dive, throw c and the impale coil (323-327).
- `idle` 367-383: sheathed contrapposto, breath, the left hand on the scabbard (`VE_PIN`, 59). Hurt (hp under 30) hands off to `leanOnSword`.
- `leanOnSword` 402-410: her idle 2 (the wife's page); the point on the roof.
- `act` 385-399: the ladder's acts: lean (once per calm), hair (hands to her tie, `armPath`), stretch, goofy (`dance` 414-420, the wife's dance, or a stretch).

Locomotion
- `loco` 424-448: each grip's walk and run arms; the free arm pumps; running, the right hand comes to the hilt (`hiltFwd`).
- `sprint` 453-475: three tops, `veeSprint`: bound (lean 20, long flights), skim (lean 26, low, the blade trailing as a rudder), glide (lean 30, no bob, afterimages).
- Legs are not here: `VEE_MOVES` and `swapVee` in `js/moves.js:42-47` and `111-117` (the `veeGait` row, dev only). It works without the pass.

Air
- `air` 479-519: rise with legs trailing and toes pointed (485-487); a float at the top with knees up (`fRy` top times 0.42); falls by `fallVar` (504-509): arms out wide for balance, blade up reversed, or a brace with knees up; windmill past the knees, from about 17 m of fall (510-516), harder past 26 m; the landing tuck when armed for a slide (518); Superman's rise out of a charged jump (498).
- Air string: `attackDef` 802 and `VAIR` 118-120 (air2, air3, airEnd); `tuck` 112 (knees tucked in `vAirKnife`); `vAirSplit` 114-115; `vAirSend` 116-117; `orbit` 841-855 (each air cut steps round the target); `pin` 856-867 (the plummet pins the enemy to the roof).

Slide
- `slide` 523-558: the knee slide. Drop (538), ride (slope, bank, speed-driven lean, 530-531), the blade's tip dragging sparks and a scrape line (545-557), the sheathed hand on the hilt (540).
- `exitSlide` 560-564: a fast exit pops her up; a slow one rises through a crouch.

Dash, backstep, charge
- `dash` 569-585: one push and a glide (9 frames, "the pose is the whole move"), the backstep lean, the sword arm thrown back.
- `load` 726-741: the standing charge. The backstep becomes the load; `pressure` 752-757 (cracks, grit, sparks, strain).
- `burst` 744-749: the launch (roof cracks, ring, camera punch, first full-length step). `crack` 758. `blocks` 760-768 (the sprint's crouch).

Dive
- `dive` 592-607: `veeDive` variants: `coil` (593-595), `stoop` (596-600, head first, flips in the last third of a second), `kneel` (602-605).
- `heroLand` 771-784: the dive landing (kneel or coil), the blade planted.
- `coil` 611-627: Pitou's coil, a deep squat with both hands on the roof (sheathed or not).

Parry
- `parryFace` 673-678: planted, she turns only part of the way (`pTwist`).
- `parryClip` 679-720: light and medium parries. The blade across the blow's way, the hand 40% up the blade, a recoil (714-715) and a hold (716). Hips down a little, lean +2 or +6 degrees, wider feet and knees give on low blows (690, 709-710). Reverse grip parries on the reversed blade (691, `rev`). Returns null when off, so the default parries play.

Attacks and strings
- `VEE_STRING` 60, `VEE_ENDS` 61; cut builders 63-89: `vKnife` 71 (the knife flurry, `sFl`, 87), `grow` 83 (the thrust and wheel lengthen), `vThrustLong` 84 (`s3L`, 88), `vWheelLong` 85 (`s4L`, 89).
- The pause branch: `vPause` 92, `sPause` 98 (wait a beat after a cut, then press: arms overhead, blade to about 1.8 times, guard-breaking, `power` 2.3, throws).
- The impale: `vImpale` 103, `ATTACKS.vImpale` 109 (four drilling hits, guard-breaking, `power` 0.9); `impalePress` 878 (hold at speed: she runs on, coiled); `stateImpaleCharge` 879-895 (a level every 0.3 s, each after the first costs 2 Weight); `impaleCoil` 897; `startImpale` 902-913; `impaleFx` 915-922.
- String branches: `nextStringKey` 806-819 (pull back then attack: the rising launcher; push forward: the long thrust, or the impale after the wheel; a beat's wait: `sPause`). Called from `vee.js:145`; press routing at `vee.js:123-124` (dash or sprint press becomes the impale).
- Throw a (the wheel's catch): `pose` 339. Throw c (the boomerang): trigger `update` 269, `startThrowC` 923, `stateThrowC` 929-941, `throwPose` 943-947. Throw b is quoted as cut in `veemove.js:869-870`.
- Zanshin, the cut left hanging at a string's end: `zanshin` 823-828, `zanshinTick` 829-835.
- Ground string hook: `vee.js:17` returns the six-cut list when on, else the shared string.

Other Vee code (not in the pass)
- `js/vee.js` 9-31: `defineHero('vee')`; `manner` (12): lean 1, head 0, rate 1.1, depth 0.9, bank 1.15, look 1 (the shared body, `js/anims.js:464`).
- `js/vee.js` 40-99 `VeeFlourish` and `VFL` 40. Always on, not in Try options: a spin after a strain (`watch` 45-51, one in 15 s at 40 percent); chiburi at a kill (`killOne` 44, `onKill` 30); the noto (half-sheathed) at the Wall's end (31). The two rest flourishes (shoulder, scarf) run only when the pass is off (49).
- Shared bodies the pass reads: `procIdle` 330, `procRun` 400, `procRush` 431, `manner` 464, `procAir` 496, `footAt` 378, `gaitAt` 368, `GAITS` 355, `carryAt` 394 (`js/anims.js`); `A.hurt` 279; `A.DIVE` and `PROC_CROUCH` near 505-520; `procIai` 610.
- Freeze: `Time.freeze` `js/time.js:17-22`; the Vee rows in `js/variant.js` 27-51.

## b. The eight improvements

**1. Attacks driven from hips and torso, not arms only: PARTLY, in default and in the pass.**
- Default: `A.slash1` (`js/anims.js:30-35`) already turns the hips 26-36 degrees (`yaw`), counter-turns the chest 22-30 degrees (`cYaw`), leans 14-16 degrees, and steps 0.12-0.14 m (`hz`). The arm still sets the reach (`rR`, `aR`, `yR`).
- Pass: the cut builder `cut()` (`veemove.js:66`) sets `hy` -0.16 to -0.27, `hz` 0.02-0.32, lean 12-26, yaw up to 36 and `cYaw`. `vKnife` (71-81) is a hip-led flurry. `vImpale` drives with `hz` 0.36 and lean 34.
- Gap: nothing measures how much reach is still arms. The check is `dev/tools/pose-read.mjs` and the x-ray (not run).

**2. Bodies that react.**
- a. **A parry that braces: PARTLY.** The pass's `parryClip` (679-720) lowers the hips (709), leans, widens the feet and bends the knees on low blows (710), then recoils and holds (714-716). Default parries (`js/anims.js:210-233`) have no brace. No spring: "Not built: the spring layer" (BOARD CS-207). The word `brace` already names a layer in `js/embodied.js:10` (CS-234, dev row, Q167). A second brace would clash with it.
- b. **Getting hit (head snap, knocked back): PARTLY, and not power-scaled.** `takeHit` (`js/player.js:726-742`) knocks her back at 8 (heavy) or 5 (light) and plays `A.hurt` (`anims.js:279-283`: head back 24 degrees, lean back 24, arms flung, 0.44 s). There is no spring on the player: `hitSpring` is on `Enemy.prototype` only (`js/bodies.js:53`, `193-203`).
- c. **Victims thrown in proportion: EXISTS, for enemies.** `Reactive.throwFor` (`js/bodies.js:41-50`) throws at power 2 and up (speed 2.5 + 3p), at a launch of 6 or more, and on shots, releases, dives and abilities. `hitSpring` (`bodies.js:193`) springs the head, chest or leg by height, with k = 0.7 + 0.45 · min(3, power). Hitstun knock and twist (`js/enemies.js:500-506`): speed 4.5 · power, stun 0.22 + 0.12 · power. Vee's `sPause` (power 2.3) throws; `sFl` (0.35) only shoves.

**3. The freeze on the blade's fastest frame: EXISTS as a dev A/B, first slash only, untested.**
- The row `hitFrame` (`js/variant.js:40-43`, dev, default `key`). `js/player.js:463-465`: when the clip is `A.slash1` and the state is `attack`, the hold moves to `peakT` (`js/rig.js:227-235`, the frame of greatest tip speed before the contact key, scanned at 120 Hz and memoized). Otherwise the contact key plus 0.008 s.
- Gap: the string's other cuts and the impale still freeze at contact. Q163 / FB-787 (2026-10-15) asked for it, and `docs/TO_TEST.md` (lines 14-16) is still unchecked.

**4. Slower wind-ups with a held beat: NO for wind-ups; YES for held beats in branches.**
- Default first cut: `slash1`'s first key is at 0.07 s (`js/anims.js:31`), so the blade is already drawn. BOARD CS-207's backlog lists "wind-ups as fast as the cut" from pose-read.
- Held beats that exist: the pause branch (`veemove.js:92-98`, a beat after a cut, 0.55 s overhead hold); the charged draw (`js/vee.js:132-146` holdInput, `startIaiCharge` 369, `procIai` `anims.js:610`, level-driven); the impale coil while running (`veemove.js:897-901`); the backstep's load (726-741).
- Gap: no held wind-up before cut 1 or before the long thrust. VEE_MOTION §8 says the long thrust "needs its wind-up (2B's held top)": not built.

**5. Freeze length scaled to the blow: PARTLY, in buckets, plus proportional freezes elsewhere.**
- Cuts: `onHitEnemy` (`js/player.js:462-484`): `stop = def.stop ?? (power > 1.5 ? 0.085 : 0.05)`, so two buckets, not continuous. The victim holds `stop` + 0.05 (big or killing) or + 0.03, + 0.04 if punished, all times the hit-stop setting (line 484).
- Vee's authored stops: `sFl` 0.02, `vImpale` 0.03, `sPause` 0.12, `vAirKnife` 0.02. The charged impale adds 0.01 per level, up to 4 (`veemove.js:909`).
- Parries: `js/combat.js:23` PARRY_FREEZE 0.045 light, 0.10 heavy, capped at 0.055 (rule 2). Applied in `js/deflect.js:42-65`. So parry freezes cannot scale past 55 ms.
- Proportional freezes already in the game: landings `min(0.3, 0.05 + 0.002 · v)` (`js/movement.js:1131`); the charge hitch `0.03 + 0.04 · charge` (`movement.js:1387`); a launch by speed (`js/heavy.js:510`); a rung shot (`js/clyde.js:405`); a blade kill 0.09 (`js/enemies.js:549`); a finisher 0.16 (`js/game.js:187`).
- Trial: `freezeCap` (`variant.js:27-30`, not dev) caps every freeze at 55 ms (`js/time.js:18`). Q139 / FB-808: "Make it a trial option", pending in `docs/TO_TEST.md` (lines 32-34).
- Not built: CS-213, "Hit-stop by weight" (READY, FB-121: "variable for each hit to convey the weight and impact properly"; open).

**6. Air shapes (tuck, stretch) in jumps: EXISTS in the pass; the default is a two-pose blend.**
- Default: `procAir` (`js/anims.js:496-500`) blends `AIR_UP` and `AIR_DOWN` by vertical speed (`anims.js:20-21`): knee lift 0.3 rising, 0.04 falling. No tuck, no stretch.
- Pass: `air` (`veemove.js:479-519`): rise stretch, float with knees up, three calm falls, the windmill from about 17 m, the armed-slide tuck (knees 0.48 and 0.44, line 518), Superman's stretch (498), the air string's tuck (112).
- Approved default: "Jump is perfected, I love it" (BOARD §5, 2026-10-05). So any change is an option (rule 12). The approved parts of the pass: the fall (FB-555, "Nice animation on free fall, I like it", 2026-10-10); Superman (BOARD §5, 2026-10-09: "Her super man pose going high up is nice too"). The windmill's 20 m+ rule was built from FB-555. The fall that warns was settled in FB-526 ("yea I like both those ideas").

**7. Feet that step instead of sliding: PARTLY, by construction, plus an option.**
- Default: no skating by design. `footAt` (`js/anims.js:378-392`) runs at `gaitRate`, so "a planted foot moves exactly with the ground" (anims.js:375).
- Pass: the dash has no steps (`veemove.js:569-585`, one push, a glide of about 9 frames). VEE_MOTION §5 warns that "a held pose that glides too long reads as skating". The glide top keeps `footAt` (453-475).
- `veeGait` (`js/moves.js:42-47`, `swapVee` 111-117; dev row, `variant.js:36-39`): the planted foot rolls onto its toes (TOE 0.15), with Clyde's swing and knee drive. It is independent of the pass. Q166 / FB-783 (2026-10-15): "No charged sprint, or Vee's whole locomotion in general. It's sad compared to Clyde." Pending in `docs/TO_TEST.md` (lines 10-12).
- No verdict says her feet slide. The only verdict is "sad compared to Clyde". Check whether sliding is the complaint before building.
- CS-234's supporting foot (`js/embodied.js:63-95`, dev, Q167) anchors a foot during attack clips.

**8. Run not looking seated (hips low, torso upright, feet not reaching forward): PARTLY. Numbers below; not re-measured.**
- The "seated" finding: FB-532 (2026-10-10): "her posing for sprinting, and high speed sprinting leave much to be desired. It still looks bad." The 55-degree lean with legs under the hips was measured on the old top that the pass replaced (`veemove.js:444-446`).
- Default now: `procRush` (`js/anims.js:431-455`): lean 36 degrees plus carry lean, `hy` -0.14 (hips low), head up (`hdP` -0.72 × lean). Sprint row (`anims.js:359`): stance `off` -0.06, amplitude A 0.35, so the front foot lands about 0.29 m ahead of the hips.
- Default run row (`anims.js:358`): touchdown about 0.30 m ahead.
- `veeGait` run row (`moves.js:45`): stance `off` -0.16, A 0.36, so touchdown about 0.20 m ahead. That is the one place the code shortens her forward reach. It is an option, not picked.
- Pass top, `sprint` (`veemove.js:453-475`): bound (lean 20, `hy` -0.08), skim (lean 26, `hy` -0.24), glide (lean 30, `hy` -0.10). FB-557 (2026-10-10): "BE MORE CREATIVE!" built as three options. None picked.
- Conflict: "torso upright" is not what the references say. FB-472 (2026-10-08) was built as "the torso one line from the push-off foot to the head, 30-40 degrees forward". Ask which speed item 8 means.

## c. The user's verdicts (quotes, with FB numbers and dates)

Approved
- The thrust: "I like it more than anything else we made, just need to make it chargable" (FB-707, 2026-10-13; BOARD §5). The charged version is pass-only (`vee.js:123-124`) and waits in `docs/TO_TEST.md` (lines 93-94).
- The basic chain: "Iam quite happy with the basic attack chain" (FB-551, 2026-10-10). Wants variance; the branches were built.
- The sheathed coil: "Charged jump when sword is sheethed is looking great" (FB-546, 2026-10-10). The unsheathed arms were "20 kinds of wrong" and fixed.
- The fall's animation: "Nice animation on free fall, I like it" (FB-555, 2026-10-10).
- The backstep into the charge: "The back dash sprint charge looks and feels awesome" (BOARD §5, 2026-10-09). Load pose: "Back dash charging sprint pose is good" (FB-557, 2026-10-10).
- The dynamic parry: "The dynamic parrying, especially with the dancer looks incredible" (FB-533, 2026-10-10). The crouch that went too low was fixed; keep the look.
- Air combos: "Vee's air combos are awesome" (BOARD §5, 2026-10-12). FB-535: "ridiculously fun, all be it seems a little too OP". FB-622: the ground combo's last cut "rarely ever hits" (open, bug).
- 2026-10-09 (BOARD §5): "I love the spin parry she does if she's holding the sword in reversed grip"; "Her spinning the sword around is fun I like it" (this may mean the default flourish spin or the pass's spin cut); "Her super man pose going high up is nice too"; the air string "ridiculously fun".
- Dive recovery: "Dive recovery is all perfect" (FB-479, 2026-10-09; kept, rule 12).
- The shared jump and landing: "Jump is perfected, I love it. The damage, the fall recovery, its great!" (BOARD §5, 2026-10-05).
- The shared Apex slide (movement.js, default): listed under Movement in BOARD §5 (line 162).
- Vee's final design (body, look): BOARD §5 (2026-10-06). Not a motion verdict.

Rejected (BOARD §6 and the feedback rows)
- The Flash and the speed hits (FB-707, BOARD line 174); `js/speed.js` removed.
- Ink impact frames on flow moves: "only on weighty moments" (BOARD line 190, 2026-09-25). This is the "flow-move frequency is REJECTED" in the FB-598 row (2026-10-12).
- Bounding, the Thunderclap, the sword-arm-back and Naruto sprint tops (FB-472 row; FB-473, 2026-10-09: "none of Vee's new poses are great").
- Throw b, as cut: "it's not very obvious what is happening and feels like a cheap copy of charged basic lvl 3" (quoted at `veemove.js:869-870`, 2026-10-10).
- The ragdoll for thrown bodies (BOARD §6): the one-piece tumble is the approved look.
- Slow motion on a parry or the Wall (BOARD §6).

Waiting on the user
- Q166 / FB-783: Vee's legs (`veeGait`). `docs/TO_TEST.md` 10-12: "Closer to Clyde's, or still sad?"
- Q163 / FB-787: the hit frame (`hitFrame`), an A/B. TO_TEST 14-16.
- Q139 / FB-808: freeze cap (`freezeCap`). TO_TEST 32-34: "Which sells the weight?"
- Q167: CS-234's Body and contact (`embodiedMotion`: Grounded, Elastic). Open, dev row.
- FB-532 (sprint): "still looks bad"; options built, none picked.
- FB-537 (2026-10-10): the dive pose, the charging-up pose and the dive landing are "god awful". Open. Squash and stretch: my recommendation in chat, unanswered.
- FB-558: the idles' sheathe "needs to make sense every frame": fixed; further idle polish open.
- FB-508: every move its own sound: open.
- FB-559: the air string's clarity: open.
- CS-213 / FB-121: hit-stop by weight: READY, open.
- FB-658 (2026-10-13): "Vee's motion pass is work in progress"; the switch stays (BOARD line 27).
- FB-774 (2026-10-14): "We need a massive breakthrough before I attempt yet another animation improvement pass." CS-238 (the loop and tools) comes first.

## d. Default, visibility and what the user plays

| Setting (`js/variant.js`) | Default | Public Try options? | What it gates |
|---|---|---|---|
| `veeMotion` (31-35) | off | yes | the whole pass: `VeeMove.on` (`veemove.js:169`) |
| `veeSprint` (48-49) | bound | yes, but idle without the pass | `sprint` (loco, inside `pose`) |
| `veeDive` (50-51) | coil | yes, but idle without the pass | `dive`, `heroLand` (inside `pose`) |
| `veeInk` (46-47) | off | yes, but idle without the pass | `ink` (`veemove.js:955`) |
| `veeGait` (36-39) | off | dev only (localhost, or `#dev`: `js/util.js:13`) | `swapVee` (`moves.js:111`), independent of the pass |
| `hitFrame` (40-43) | key | dev only | `player.js:463` |
| `rigLimits` (44-45) | off | dev, coop | `RIG.limits` |
| `freezeCap` (27-30) | A (today's) | yes | `time.js:18` |
| `embodiedMotion` (16-17) | A (today's) | dev | `js/embodied.js:12` (CS-234, Q167) |

- Always on, no switch: `VeeFlourish` (vee.js 40-99, except the rest flourishes, which need the pass off), the default `procRush`, `procRun`, `procAir`, the default parries, the default dive pose (`A.DIVE` via `player.js:924`), the default string, and Vee's `manner` (vee.js:12).
- What the user plays by default: today's Vee. Turn the pass on (pause, Try options, Vee: the motion pass) and every approved pass item in section c comes on.
- Co-op: the pass runs only on the local Vee (`veemove.js:169`; `VeeFlourish.start` 43). What the partner sees depends on the pose stream, which I did not check.

## Before building (things to check)

1. Item 8's "torso upright" conflicts with the sprint references (30-40 degrees forward, FB-472). Ask which speed.
2. Items 2, 5 and 7 overlap CS-234's embodied layer (`js/embodied.js`: brace, supporting foot, force, follow-through; Q167, not yet judged) and CS-213 (per-hit freeze, READY). Extend or wait; do not build a second brace or freeze.
3. Item 3 already exists as Q163's A/B, untested. Building another would duplicate it.
4. Items 1, 4, 6 and 7 change behavior the user approved in default play (the jump, the basic chain, the Apex slide). Each change is an option, with the default untouched (rule 12).
5. A player spring does not exist (`hitSpring` is Enemy-only). Adding one is new work, not a tweak.
6. FB-774 asks for the animation loop and tools before another improvement pass (CS-238). Check the sequencing with the user.

## Not checked

- No scenario run, no measurement, no pose-read or x-ray. The numbers above are read from code and will need `dev/tools/moves.js` (`--arg xray=1`) or `dev/tools/pose-read.mjs` before anyone relies on them.
- I did not read all of `docs/VEE_MOTION.md` (734 lines) or all of `docs/FEEDBACK.md`; I read the sections on the eight topics and grepped the rest.
- I did not check how a partner's Vee is sent over the network, or the shared `procIdle`, `procIai` and `A.DIVE` bodies beyond the lines cited.
- The dates on FB rows follow the section headers of `docs/FEEDBACK.md` as it stood when I read it. The file was being edited by another session, so a date may move if sections are reordered.
