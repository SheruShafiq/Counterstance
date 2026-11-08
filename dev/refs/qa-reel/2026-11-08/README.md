# The first hour's reel, week 1 re-taken as the player sees it (2026-11-08): before c162f919, after 1f3bc3bb

Week 1's reel (`../2026-11-07/`) took only the WebGL canvas, under the harness: the birth was grey mannequins (no pencil, no flood), the
title was black, and the club and the fight had no music. So before and after looked alike. The fix is in the recorder, not the game:
`PLAYER=1 node dev/trailer/capture.mjs <shot>` (the QA reel always sets it) grabs the whole page every frame (the composer's output with the
pencil, the title's own canvas, the HTML over them). Once the game has booted it also unsets `navigator.webdriver`, as the music lane's
`mu_*` shots do, so what the harness skips plays: the descent's montage and its pencil, and the title's, the club's and the fight's music.

The after was re-taken from main (1f3bc3bb) in a clean `git archive`. The before was **not** re-taken (HQ: it stays c162f919's week-1
takes, with the same flaw), so this week's stack mostly shows the recorder's fix and not a week of the game. From next week both sides
are player-view takes.

- **Route order, 110.0 s:** the title (`qa_title`, new: the boot's press made the way a first-time visitor makes it, so Earth, the
  stamp and the title's score are in; the old `title.js` never pressed and stayed silent on the boot prompt), the birth (`p_birth`), the
  descent (`v5_descent`), Chapel Square (`qa_chapel`, new: the art lane's play-camera view from `look/2026-11-07-chapel-square/square.mjs`,
  walking from (0, 32) toward the exit; its before is `v5_chapel`), the Long Streets, the club, the cut at 00:17, and the first fight.
  Each before is trimmed or padded to its after's length.
- `before.mp4`, `after.mp4`: each with its own sound. `stack.mp4`: before above, after below, with the after's sound, through a true-peak limiter at -1 dBTP (HQ's gate: it clipped at +1.5); the takes themselves are unlimited. `stack_sheet.jpg`:
  a frame every 6 s.
- `birth_before_after.jpg`: the birth at 3, 8 and 13 s (top: week 1, mannequins; bottom: the pencil, the mother's flood, first steps
  in crayon). The montage now runs on its song's clock, so at 13 s it is already in the next memory, as it is in play.
- `title_2s_vs_opening_shot.jpg`: the user's capture (left) beside the take at the title's own T = 2.0 s (right: the take's frame 117,
  from its log's T = 0.05 + k/60; was the recorder's 2.0 s, T = 2.05). `title_T2.0_full.png` is that frame at 1920x1080: read numbers
  there, or from the game's state, never from a scaled JPEG. `qa_title` now logs that frame itself from the title's own readout
  (`T2.0 frame 117 T=2.000 earth=49,139 km scale=0.2 h/s` on aa9f06a8; the reel's take read 49,896 off its frame: the pull moves fast there).
- `sound/<take>_sheet.jpg`: a frame every second above that take's spectrogram, on the same time axis. `tools/`: the scripts that made all
  of this (tree-run, reel, reelcut2, measure).

**Sound, measured (ffmpeg ebur128: integrated LUFS, true peak in dBFS):**

| Take | After | Week 1 | |
|---|---|---|---|
| qa_title | -17.5, TP -3.4 | silent | the title's sound and score, new |
| p_birth | -20.0, TP -7.2 | -17.9 | the descent's montage on its song's clock |
| v5_descent | -9.4, TP -0.5 | -9.5 | |
| qa_chapel | -36.5, TP -0.8 | (v5_chapel -37.1) | footsteps over a quiet bed |
| qa_streets | -29.9, TP -1.0 | -29.9 | |
| v5_club | **-10.6**, TP **+0.7** | -20.4 | the club's music, now in (a beat grid and pitched bands in its spectrogram) |
| qa_cut | **-10.4**, TP -0.4 | -17.0 | the club's music, 00:17's drop at 5.55 s, about 1.0 s of dead air (momentary -37.1), the horror at 7.50 s |
| qa_fight | **-10.3**, TP **+1.6** | -17.0 | the fight's music, now in |
| the stack | -11.8, LRA 21.0 LU, TP -1.0 (limited; -11.6 and +1.5 before the limiter) | | |

**Findings (for their lanes):**
- **The music lane:** with the music in, the club and the fight still go over full scale (+0.7 and +1.6 dBFS true peak). The descent
  (-9.4) and the club, the cut and the fight (about -10.5) are now each around 26 LU louder than the chapel (-36.5) between them.
- **The title lane: withdrawn (corrected the same day, the prologue lane's trace via HQ).** The first version said the take frames Earth
  farther away (50,307 km against 47,722 km) at 8.2 h/s. The title isn't drifting: the rate is 0.2 h/s (the scaled JPEG made the 0 an
  8; the full frame reads 0.2), and the distance is where the press lands on the pull's steep part (47,722 km at T≈1.85 s, 50,307 at
  T≈2.1 s; at T = 2.0 s the full frame reads 49,896 km). The higher Sun and the scattered rings are approved changes since the user's
  capture (d8291876, FB-1047's realistic orbit).
- **QA itself (corrected the same day):** the first version of this README said `qa_cut`'s window ends before 00:17's drop. It doesn't:
  the take holds it, and the 3 s short-term loudness simply cannot see a 2 s silence. Measured at 50 ms (`sound/qa_cut_drop_sheet.jpg`:
  4.5-8.5 s, a frame every 0.25 s above its spectrogram and waveform): the music stops dead under the body landing at 5.55 s, the
  landing's hit and its ring fill the next 0.9 s, then there is dead air at about -36 dBFS RMS (a low room tone, momentary down to -37.1
  LUFS) from 6.45 to 7.45 s, and the horror comes in at 7.50 s with the lights out. Landing to horror is 1.95 s: the one bar of devil 1
  at 124 BPM that `Club.LIGHTS` asks for (1.94 s). So the silence is silent, but only about 1.0 s of it is empty; the other half is the
  landing. Whether that's long enough is the user's ears (TO TEST: "Its length"). `tools/measure.sh` now also prints the momentary
  minimum and the longest stretch under -30 LUFS, so a short silence can't hide again.

**The dive beside the title recording (2026-11-08, the route's beat 2):** `dive_vs_title_recording_27-32s.jpg`: top, the user's own
capture of the title (`dev/refs/title/title-run-2026-10-07.mov`) at 27-32 s, a frame a second; bottom, the descent's first 6 s from this
week's after (`v5_descent`, main at 1f3bc3bb; js/descent.js and js/prologue.js unchanged on main since). The verdict (2026-11-06) wants
the dive to start where the title ends: Pluto backlit, the Sun in frame.
- **The recording:** Pluto as a thin crescent from its night side, a fine blue limb, the Sun a small orange star with a soft glow, deep
  black with fine stars, mean luma 17 (23 once the menu is up).
- **The dive:** it opens 38.6 km up on a grey-blue horizon arc, with no crescent, no Sun and no stars (speed streaks instead), and the labels
  (THE GATE, THE HEART, POD ROW) already on. From 1 s it's a murky blue-grey ground in an orange-brown vignette, mean luma 11-13, then
  20 once the reactor's glow column arrives at 4 s. It isn't brighter than the title, but it's murkier: large dim surfaces in place of
  black with a few bright points. The composition doesn't carry over: the cut from the title to the dive is a jump, not a continuation.
- **For the prologue lane (CS-030, FB-1213):** open the dive on the title's own frame (the crescent, the Sun at the right, the same
  stars) and descend from it, so the haze and the ground arrive after the shot the user approved. Judged by the eye on six frames; no
  pixel match was attempted, since the recording is 2606x1438 with the title's UI over it.

**Co-op, the first hour on two real browsers (2026-11-08, HQ: "both screens, player view ... Include Clyde as host through the club's
airlock ... Log every frame over 100 ms on both screens"):** `coop/`. `node dev/playthrough-coop.mjs --hero <host> --render --player
--upto firsthour` on a clean tree of main (aa9f06a8): two Chromiums on the PC's GPU at 1920x1080, each drawing every frame, `navigator.
webdriver` unset after boot (the montage, its pencil, the music's gates as in play; localhost's What's new kept shut, as the public site
has none), each frame's step and draw timed with `gl.finish`, a WebRTC link between them. Both runs went from New Game through the
montage, Chapel Square, the Long Streets and the club's airlock to 20 s into the separation's fight; neither machine threw, and the guest
never lost the host's body.
- `clyde-host_both-screens.jpg`, `vee-host_both-screens.jpg`: host (left) and guest (right) at each place each arrived at.
  `*_frames.json`: every frame over 100 ms on both screens, with where, when, and what it built (programs, geometries, looks).
- **The airlock (163e90c6), Clyde hosting and Vee hosting:** opens with both inside, both arrive in the club at 00:16 (the guest 3 s after
  the host, over the link), and **no frame over 100 ms on either screen at the swap**. No airlock bug found.
- **Frames over 100 ms** (host / guest; Clyde hosting, then Vee): 12 / 7 and 13 / 9, out of about 23,000 a screen (mean 5.4-6.2 ms).
  The same spikes in both runs: the montage's first frames (200-523 ms: 63-64 programs compiled on the host at t 0.03, then a 343-523 ms
  frame with nothing built), the windows to the birth (157-340 ms at t 18.6), the birth's first drawn frames (279-297 ms, 2 programs and
  4 looks), the memories' changes (100-190 ms, hundreds of geometries made and dropped), **the arrival at Chapel Square** (host 410-484
  ms, nothing built; guest 101-114 ms), **00:17's drop** (229-235 ms on both screens, one program compiled on the landing's frame) and
  the separation (138-144 ms, 8 looks built). For the seamless lane: the chapel's arrival and 00:17's program.
- **The harness, fixed in this pass (`dev/playthrough.js`, `dev/playthrough-coop.mjs`):** the route walked to the Long Streets' old exit,
  which since the seam is only the vestibule's mouth (0.8 m along): no one passed the landmark, and a co-op run stood there 700 s. It now
  walks the seam's own way, the guest a step behind. In the club it walks the vestibule's zigzag round the coat check before the floor
  (a straight W hold met its wall). And the guest took the left window, Clyde's, whatever `--hero` said: every co-op run before this one
  was Vee hosting.
- **Still stale in the harness:** four club beats time out in both runs (the floor offer, the cup, the bar offer, "HOLD THE ARM", the
  last removed by 43d8658a); the club runs on its own clock to 00:17, so the route still ends where it should. The next card.

**Not checked:** how any of it sounds (the user's ears); the look beside its references (HQ's eyes); co-op in real time (the runs step both machines on a fixed clock, so a frame's time is its own cost, not what the other screen costs it); the descent in motion (six stills only).
