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
- `title_2s_vs_opening_shot.jpg`: the user's capture (left) beside the take at 2.0 s (right).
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
- **The title lane:** at 2.0 s the take frames Earth farther away than the user's capture did (50,307 km against 47,722 km in its own
  readout, with the Sun higher and the rings more scattered). Their capture was taken at 1.0 h/s, and the take reads 8.2 h/s.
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

**Not checked:** how any of it sounds (the user's ears); the look beside its references (HQ's eyes); co-op; the descent in motion (six stills only).
