# Clyde's parries, drawn from the Combat Gods films: three shapes (PITCH, 2026-10-22; CS-222, FB-1029)

The user, 2026-10-22: "his parrying animations are much better but need more work to look cool, for now they look fine. Maybe Combat
Gods has some scene to draw inspiration from?" This is the answer: nothing built. Every moment in the three films where a blow is
stopped by a body or a blade held still was found and cut frame by frame (28 moments, every frame, in
`dev/refs/combat-gods/keys/*_every-frame.jpg`; the list at the end), then three parry shapes for Clyde, one per blow class, each as the
film's frames, the beat in the vocabulary's words, Clyde's version as an x-ray stick sheet beside today's clip, the rules, and the cost.

## What the films do when a blow is stopped (what the 28 moments agree on)

1. **The defender is the still one.** Through six exchanges of the Trap (R 1:21+09 to 1:23+02) the torso and the head hold one line; the
   forearm turns and the open palm do the work; the counter is a straight arm from a square shoulder. The same in 2019 (0:33, 1:25) and
   II (3:14, 7:34). The most extreme: II 4:01+11, a straight punch stopped dead on a straight arm, the defender upright and unmoved,
   held 7 seconds under the name card.
2. **A block is marked by a thin ring at the contact and the picture dimming for 3 frames** (the Ring Block, R 1:20+04 to +07), and in
   a trade it happens every 4 frames: the last punches (R 4:50+19 to 4:52+19) are twelve blocks in two seconds, a ring and a dim on
   each, dust at the feet; then close inserts of a fist stopped on a vertical forearm (R 4:53+02, 4:53+14). A kick is checked the same
   way, on the shin or the raised arm (R 4:48+10, 4:48+18, 4:49+18; the kick on the forearm with one dark frame, R 1:49+07).
3. **Weight is the defender's body sinking, never the clock.** Against five heavy blows (R 4:36+05 to 4:38+13, one every 13 to 15
   frames) the defender's blade stays level and nearly still while he drops a level per blow: a crouch, one knee, both knees with the
   point on the ground, flat. The attacker holds his Recoil Cock 8 frames between blows. 2019 (3:43+05 to 3:46+05) is the same ladder.
4. **The big one is caught and held, and the hold moves.** The Catch (R 4:44+00 to 4:46+07): the wide, 14 frames running along the
   blade, the legs, the eyes, a gold flare, one White-Out, two frames of contact, two of bloom, then 14 frames of hold with the body
   glowing, sparks drifting and the enemy's blade dead still; then the counter, the Palm Burst, a flat white cloud and the enemy
   thrown. The Lock (R 2:31+11 to 2:33+02; 2019 1:40+18) holds 38 to 40 frames with a tremor and is broken by a White-Out and a burst.
5. **No hit-stop anywhere.** The stop is the drawing holding (redrawn, breathing) while the effects keep moving; the strike itself is
   never shown, only the pose before, the light, and the pose after.

## Where Clyde stands (today's clips, `node dev/tools/pose-read.mjs`)

Every clip of his meets the blow on its first key at 30 to 40 ms (a snap) and goes on through it: batted away, not held. What differs
from the films, in numbers: the light chop turns his chest 38° and his head 24° in the follow-through and holds the after-pose 40 ms;
the fist drops him 22 cm and leans him 20°; the heavy checks hold 260 ms (the strain) and then shove at 0.43 s, which the films'
14-frame cycle matches almost exactly, but during the strain he is driven back at 7 m/s and skates 50 to 63 cm, where the films'
defender holds his ground and sinks; a boss's blow is met like a heavy (the knee, the elbow, the whole arm), never caught.

## Shape 1, light: the Trap (the Ring Block in the hand)

![the film, today's chop, the sketch](../dev/refs/combat-gods/ours/2026-10-22_pitch_light_trap.png)

- **The film:** the Trap (`keys/remake-2026_1m21s09_trap_every-frame.jpg`), the Ring Block (`keys/remake-2026_1m20s00_ring-block_every-frame.jpg`),
  the trade of blocks (`keys/remake-2026_4m50s19_ring-block-trade_every-frame.jpg`), the forearm inserts (`keys/remake-2026_4m52s20_forearm-block-inserts_every-frame.jpg`).
- **The beat:** before, the guard (the open hand up, the body square); hidden in light, the contact (a ring and a 3-frame dim; today's
  flash and 45 ms freeze already do this); after, the forearm or the palm turned out at arm's length, the torso and the head exactly
  where they were, held 4 to 6 frames, then the guard. No hold beyond that: in the Trap the next blow comes every 4 to 6 frames. Sound:
  the Tick, snap +9 dB over the score and a sub of 38 ms, no ring.
- **Clyde's version** (`ours/2026-10-22_clyde_parry_sketchTrap.png`, the keys in the appendix): today's chop with the body taken out of
  it: the chest turn 38° → 6°, the roll 7° → 0, the head turn 24° → 0, the sink 19 → 10 cm; the hand still crosses to full arm's length
  where the play camera sees it (FB-418), and the after-pose holds 190 ms instead of 40. Four clips (cChopOut/In/Down/Up) get the same
  treatment; the elbow-down and the fist (option B's) keep their drop, they are blows, not blocks.
- **Rules:** the freeze stays 45 ms; player driven; lights on. The one thing to decide: the films' 3-frame dim on a block (a 20% dip
  for ~100 ms) is a dark cue on Clyde, whose parries keep the lights on by the user's word (2026-10-08); it is far from rule 3's half
  second, but it is theirs to allow.
- **Cost:** numbers in four clips, no rig change; the ring exists (`FX.ring`), the dim is one `FX.blackout` call behind the parry-dark
  setting; sound unchanged (the ring stays under by rule 3; the films' no-ring Tick is noted, not pitched).

## Shape 2, heavy: the Sink

![the film, today's knee check, the sketch and its second level](../dev/refs/combat-gods/ours/2026-10-22_pitch_heavy_sink.png)

- **The film:** the Sink (`keys/remake-2026_4m36s00_heavy-sink_every-frame.jpg`; 2019 `keys/2019_3m43s00_heavy-sink_every-frame.jpg`), the
  Lock (`keys/remake-2026_2m31s09_lock_every-frame.jpg`), the Stop (`keys/ii-2022_4m01s06_stop_every-frame.jpg`, 2019 `keys/2019_3m54s13_stop_every-frame.jpg`).
- **The beat:** before, the check (today's knee, elbow or arm, met at 40 ms); hidden in light, the heavy's White-Out (today's colour frame,
  wash and shafts); after, the same check held with the body one level lower, on the spot: the standing leg bends, the hips drop
  20 cm, the feet do not move, the limb stays on the blow; held the strain's 260 ms with sparks drifting, then the shove at 0.43 s
  stamps through it and brings him back up. A second heavy inside ~1.2 s sinks him from the crouch to the left knee near the ground (the
  ladder's second rung); the shove still brings him up. The attacker's side is already right: a parried enemy staggers 0.85 s (their
  Recoil Cock is 8 frames). Sound: the heavy clash, snap +16 dB, sub ~130 ms, with the Inhale (a 6 to 10 dB dip 150 to 300 ms before)
  and the Rise-in (a tone climbing into the hit).
- **Clyde's version** (`ours/2026-10-22_clyde_parry_sketchSink.png`, `_sketchSink2.png`): the hold key of cCheckKnee at −24 cm instead
  of −8 (the sheets show the drop with the knee still up), the second rung at −46 cm with the left knee driven low; the same for the
  elbow, the sole and the arm. What the sketch cannot show: the strain's push, today 4 to 7 m/s back, goes to 0 for him (his
  `def.strain` hook is where); the sink counter lives in Limbs.heavy (reset 1.2 s after the last heavy).
- **What worries me:** in the films the sinking man is losing; in the game a parry is a win. It reads right only if the shove always
  brings him up and the knee is reached on the third heavy in a row, never the first; the brute's string is the test.
- **Rules:** the freeze stays capped at 55 ms; lights on; player driven (the strain's 0.6 s exists today). The Inhale cannot be the
  player's (nobody knows a heavy is coming) but it can be the enemy's: the dip rides the brute's wind-up, which is telegraphed.
- **Cost:** five clips' hold key and a second-rung key each; the push to 0 in his strain hook; a counter; a sound cue on the enemy's
  wind-up (the Inhale) and `air()` made a tone (the Rise-in, standard 19), both optional. A true kneel (the knee on the roof) is a rig
  question: the leg solver places feet, not knees; the sketch's second rung is a deep crouch with the knee 5 cm off the ground.

## Shape 3, boss: the Catch

![the film, today's arm check, the sketch](../dev/refs/combat-gods/ours/2026-10-22_pitch_boss_catch.png)

- **The film:** the Catch (`keys/remake-2026_4m44s00_catch_every-frame.jpg`), the Palm Burst after it (same strip, 4:46+06 on), and the
  only blade stopped on a held thing in II, the sheath block (`keys/ii-2022_9m21s14_sheath-block_every-frame.jpg`, 3 frames and a "!").
- **The beat:** before, the guard and the boss's telegraphed blow; hidden in light, the White-Out (today's heavy frame); after, the
  catch: the boss's weapon stopped between the open left hand and the shotgun's barrel, crossed in front of his face, the body low and
  still, the limb lit (his lit limb already is the films' "body glowing": Limbs.frame), sparks drifting 6 to 10 frames, the boss's
  weapon dead still; held 14 frames (580 ms, the strain's length) with a tremor; then the counter at the shove: the left palm driven
  into the boss, a flat white cloud sideways, the boss thrown (the brute is already rocked by the arm's shove). Sound: the Inhale on the
  wind-up, then the heavy's snap and a long low thump, the highs emptied (the Boom's shape, not its 850 ms).
- **Clyde's version** (`ours/2026-10-22_clyde_parry_sketchCatch.png`): one new clip, the crossed catch with the gun up as the second
  hand, the hold, the palm. Bosses only (duelist, herald, Kagerō: `cfg.boss`), the brute keeps the whole-arm check.
- **Rules:** the freeze stays 55 ms (the hold is the clip and the boss, not the clock); lights on; player driven: the catch plays on the
  same press and lasts as today's strain. Not pitched: the films' camera running along the blade (an insert); rule 5 allows a composed
  shot that glides back, but it would hold the view for 0.6 s on every boss parry, and the catch should read from the play camera first.
- **Cost:** a new clip; a boss branch in Limbs.heavy; on the enemy's side one line, a parried boss holds its pose instead of staggering
  back (`freezeFor(0.58)`, push 0); the Palm Burst's cloud (a flat white `FX.dust` sideways) and the throw (the brute's rock, reused);
  a tremor (procedural, as the beam's palm hold trembles); a sound: the shove's thump lengthened.

## His sound, one line

On production the user heard A: Ashina's ring and its mass (the shing and the scrape left out for a body) with the limb's own knock
after it, Vee's ring on Clyde. B (localhost only, unheard by them: FB-1028 says they saw no Try options) puts the limb's impact first
and the ring under it at 0.62× the pitch, 0.6× the length, 0.8× the level, which is the films' order: the weight in the sub's length
and the snap's height, the ring never the loudest thing. "Not great at all" was said of A.

## Recommendation, and what the user decides

Build all three as one pass, as a third row under Try options → Clyde → His parries ("C, from the films", beside Today's and Varied),
in the order Trap, Sink, Catch: the Trap changes the parry they see most (the knife-hand took 46 of 52 parries in wave 5) for the
least, the Sink is the weight, the Catch is the showpiece. The user decides: (1) GO, and whether all three or the Trap first; (2) the
3-frame dim on Clyde's blocks, yes or no; (3) whether a winning parry may ever put him on a knee (the Sink's third rung), or stop at the
crouch.

## Appendix

**The sketch keys** (on his body, `PD` degrees, the same channels as clyde.js; the rendered sheets are the ones above; nothing in the game):

```
sketchTrap  0.36 s: K 0.030 snap  {hy -0.09, lean 2, cYaw 0, hdP -4, hdY 0, rL 0.36, aL 14, yL 0.06, eL 40}
                    K 0.075 outCubic {hy -0.10, lean 2, cYaw -6, roll 0, hdP -2, hdY 0, rL 0.56, aL -100, yL 0.12, eL 0}
                    K 0.260 inOutSine (held) {… rL 0.54, aL -96, yL 0.10}   K 0.360 C_GUARD
sketchSink  0.80 s: K 0.040 = cCheckKnee's K1 · K 0.300 {hy -0.24, hz -0.02, lean -4, the knee as K1, fLy 0.44, sq 0.93} · K 0.430 = cCheckKnee's shove · K 0.80 C_GUARD
sketchSink2 0.80 s: K 0.040 = sketchSink's K2 · K 0.300 {hy -0.46, hz -0.06, lean 2, yaw -14, cYaw 10, fLx -0.2, fLz -0.34, fLy 0, kL -20, sq 0.9} · the shove · C_GUARD
sketchCatch 0.90 s: K 0.040 snap {hy -0.16, lean -6, yaw 6, cYaw 10, hdP 10, hdY -14, rR 0.42, aR 24, yR 0.3, bY -50, bP 70, bR 90, rL 0.42, aL -26, yL 0.32, eL 30, fRz -0.22, fLz 0.3}
                    K 0.560 (the hold, hy -0.18) · K 0.640 snap the palm {hz 0.16, lean 14, rL 0.6, aL 0, yL 0, eL 10, the gun at the hip} · K 0.90 C_GUARD
```

**Every stopped blow in the three films** (`dev/refs/combat-gods/keys/`, every frame at 24 fps, labelled as `frames/` labels them; the
full-size key frames beside each; made by `method/stops.py`). R the Remake, II Combat Gods II, 19 the 2019 film.

| beat | where | frames | what is stopped, and how |
|---|---|---|---|
| Ring Block | R 1:20+00 | 13 | a punch on the forearm: a ring, the picture dims 3 frames |
| Trap | R 1:21+09 · 19 0:33+06 · 19 1:25+00 · II 3:13+18 · II 7:34+08 | 42 · 23 · 45 · 45 · 39 | close trades: straight punches on forearm turns, the open palm, the guard; the defender's torso and head still |
| Trap, 1 v 4 | R 1:52+00 | 32 | the same against four, the forearm up over the head, a fist stopped on the palm |
| Ring Block, a kick | R 1:49+00 | 16 | a kick on the raised forearm: a ring, a light line, one dark frame |
| Disarm | R 2:10+10 | 34 | inside the knife, the arm caught, held 14 frames in a warm glow |
| Lock | R 2:31+09 · 19 1:40+12 | 52 · 54 | forearms pressed, 38 to 40 frames with a tremor, broken by a White-Out and a burst |
| Ring Block flurry | R 2:34+00 · 19 1:43+10 | 36 · 76 | a trade inside the dust dome, a pale ring on every met blow, every 2 to 3 frames |
| White-Out trade, the opening | R 4:11+00 · 19 3:18+00 | 38 · 38 | blade on blade: no hold; the bind lasts 1 to 3 frames and is hidden in the bloom |
| Heavy, the Sink | R 4:36+00 · 19 3:43+00 | 88 · 89 | five heavy blows on a level blade; the defender sinks a level each: crouch, one knee, both knees, flat |
| Catch | R 4:44+00 | 56 | a blade caught in the crossed hands, held 14 frames, then the Palm Burst |
| Kick checks | R 4:48+00 | 67 | a flying kick, low kicks and a body kick checked on the shin and the forearms, wide |
| Ring Block trade | R 4:50+19 | 49 | twelve blocks in two seconds, a ring and a dim on each, dust at the feet |
| Forearm inserts | R 4:52+20 | 50 | close: a fist stopped on a vertical forearm, a wrist caught in the hand |
| Stop | II 4:01+06 · 19 3:54+13 | 30 · 21 | a straight punch stopped dead on a straight arm, the defender unmoved: 7.3 s under the name card; 10 frames in 2019 |
| Kunai Tink | II 4:21+06 | 25 | thrown blades flicked away, each a white star (Clyde's bullet flick) |
| Kick caught | II 7:58+14 | 11 | a kick caught in both hands, then the throw |
| Block trade | II 8:20+12 | 12 | straight punches stopped on the forearm |
| Sheath block | II 9:21+14 | 20 | a katana stopped on a held sheath, 3 frames, sparks, a "!" |
| Block trade, the finale | 19 3:56+17 | 52 | the 2019 last punches: a white bloom on every block, every 4 frames |

**Not checked:** nothing played, nothing built (a pitch); the sketches are x-ray sheets of clips that exist only in a scratch file (the
keys above), judged on the sticks, not in the game's look; II 8:12 to 9:30 and 11:11 to 11:50 and both hordes were read on the 1 fps
map and the readers' notes, so a held block the readers described in other words would be missed there; the Remake's duel between
4:12 and 4:35 was read on the sheets and holds no stop but the Sink; the strips' frame numbers match `frames/` (one decode, no seek),
spot-checked on four strips.
