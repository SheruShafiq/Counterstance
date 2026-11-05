# QA playthrough, 2026-11-04: the whole story to Day 4 01:02

HQ's card: play the story end to end as a player would (co-op from New Game, solo as Clyde from Day 3), screen every frame, and
re-check the club's glass wall at 00:18. Run on main exactly (`git archive` of c4a972c3 in ~/.cs-qa/tree, this lane's edits only).

## The runs

- **Co-op from New Game, host Vee and guest Clyde** (`coop_newgame_to_0016.log`, `node dev/playthrough-coop.mjs --shots 1 --cards`): 80 minutes
  of wall time, 1620 game seconds. 0 errors on either machine, 14 rings, 179 waits, all passing up to 00:16. **The club's glass wall at
  00:18 passed** (the police wave in 16.7 s; no stuck walk). The roof's fight left 2 standing after 30 s (the bot, as on 2026-11-02 and 03).
  **It hung at 00:16 for 140 s (the harness's, fixed below)**: no Chapter 6 or 7 in this run.
- **Solo as Clyde from Day 3** (`solo_clyde_day3.log`): the barricade, the wait and the roof pass. **From the 00:52 flight on, a softlock
  (the game's, routed by HQ to the co-op A lane):** the stand-in Vee's bike is pinned on a barricade's corner on the Long Streets (u 0.64)
  and never moves again; 35 of 47 waits fail after it. Reproduced in about a minute by `qa-flight-clyde.js` (`probe_flight_clyde.log`).
  The cause: js/cycle.js botInput's "blocked" scan starts 2 m ahead, but step()'s collision tip is CYC.LEN 0.9 m. The box is
  {x -5.4..-1.4, y 0..1.15, z 69.55..70.45, cycle}, 0.9 m deep and 0.1 m into the bike's nose, so she never backs off.
  `flight-ride.js` (Vee with the same botDrive) also stalls, at u 0.93 (`probe_flight_ride_vee_botdrive.log`). The stuck frame
  `solo_clyde_flight_stuck.png` shows no Vee drawn at the bars. Her boost draws Math.random, so the stall point varies between runs.

## Harness faults, fixed (dev/playthrough.js)

- **00:16 with Chapter 6 on main:** the route walked to the old TO BE CONTINUED card and waited for it. With Chapter 6 there is no card: the
  sit begins as soon as either player reaches the seats (in co-op the guest, sent beside the host, got there first, so the host's walk ran
  inside the cutscene and stuck), and its talk waits on F ("HOLD F · 1/6"). The route now walks to the seats only if the sit hasn't begun,
  presses through the talk, waits for the quiet, then the handoff into Chapter 6.
- **A stuck walk now records the cause:** position and height, state, the best distance it reached, the ground here and 1 m on, enemies
  within 4 m, the partner (co-op) and the game state, plus a frame (`stuck_<label>`).

## The frames (dev/tools/vision-screen.mjs, qwen3-vl:4b-instruct; `vision_*.json`)

Co-op frames are the HUD alone (nothing 3D is drawn in co-op headless), so their blank and missing-body flags are noise. A chip over a card
is still real there.
- **For HQ, still open from 2026-11-03:** a move's chip over place cards. "X · GRAPPLE" over the Long Streets (Day 1 23:57) and the
  Lower Ring (Day 2 18:27); "HOLD L-Shift · SPRINT" over both Tombaugh Spaceport cards (12:14, 13:00). See `coop_chips_over_place_cards.jpg`.
- **For HQ, new:** at 00:17 on the roof the boss's title "NOOR / SAME-NIGHT COURIER" sits right over the place card (DAY 3 · 00:17 · THE
  ROOF), with the hero's reticle and gauge under it (`solo_clyde_0017_roof_card.png`).
- Solo Day 3 frames looked at by eye: the roof, the clip, Noor down, the flight's first legs. Nothing else wrong.

## 2026-11-05: Chapters 6 and 7, co-op and solo

- **Co-op from the 00:17 save** (`coop_ch6_ch7_to_0102.log`, `--from ch6`, on 1224ad5f): 17 waits, none failed, no errors on either
  machine, the 01:02 card on both. Co-op A: resist 321, picks 461, slowed 3, the last hug melted. Four HUD and story faults went to
  the story lane (`coop_ch67_host_hud_sheet.jpg`), which has them queued. The co-op run from the port closed its browser at 00:17
  under load (`coop_port_closed_at_0017.json`) and was not re-run: `--from ch6` covered the chapters.
- **Solo Clyde from the port to 01:02** (`solo_clyde_port_to_0102.log`, on e15c73af; this machine plays Vee from 00:17): 43 waits, 3
  failed, all three the route's (below). **The 01:02 card is real** (`solo_clyde_0102_card.png`): the co-op host's frame that lacked
  it was the frame's timing. Frames: `solo_clyde_ch6_ch7_sheet.jpg`.
- **Grey mannequins at Chapter 7's turn** (`solo_clyde_ch7_turn_grey_figure.png`): not the game. The cast check had left the cast
  option 'A' saved in the slot browser's profile (it restored it only in `finally`). The same beat on a clean profile shows the cast
  ('B', `solo_ch7_turn_cast_B.png`, `solo_ch7_turn_probe.log`). The cast lane fixed the check; the playthrough now ignores stored
  dev-row picks, as the live site does.
- **For the story lane, a seam fault:** Chapter 7 starts in the same frame as Chapter 6's cut when the chorus ends with Vee past the
  line's far end (z -88; `Chapter7.lineTick` waits for neither the lowering nor the card). One run from the sit skipped the whole
  00:21 beat (`solo_sit_0021_skipped.log`: 00:21 saved at 96.23 s, 00:58 at 96.25 s); the next, ending at z -67, played it all.

## Harness faults, fixed 2026-11-05 (dev/playthrough.js, dev/scenarios/playthrough.js)

- **Chapter 6's new open (402caf6f, his rise):** the route reached the beg before it began and fell to its retry. It now waits out
  the rise.
- **Chapter 6's new close:** after she lowers him, only her walking away (the stick let go, then pushed) lets the held shot and the
  00:21 card go. The route stood still and missed the card. It now walks away, and records Vee's place at the cut.
- **A skipped 00:21** (the seam fault above) no longer throws: the route records it and goes on to Chapter 7.
- **The walk to the seats** stops once the sit has begun (the sit starts at 3 m; the walk wanted 1 m and ran on inside the cutscene).
- **`seen(label)`:** rays from the camera name what fills the frame (each owner up the scene, the cast option, the figures near the
  camera); at the turn's shot.
- Checked from the sit (`solo_sit_to_turn_routefix.log`): every wait passed, from the sit through 00:17, the lowering, the 00:21
  card and the walk to Chapter 7's turn.

## Next

The co-op pass again once the story lane's fixes land; solo Clyde from Day 3 past 00:52 once the flight fix lands.
