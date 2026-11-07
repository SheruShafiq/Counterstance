# The first-hour QA lane: the route, its frames, the weekly reel (brief, 2026-11-06)

HQ, 2026-11-06: "the fixed route New Game → the intro → the walk → the club through the cut, played the way the user plays (desktop,
solo, then co-op), judged against the bar ... and each week a two-minute before/after reel with sound for the user." The bar: AGENTS §5;
the verdict: `2026-11-06-hq-think-reset-verdict.md` (D1, D5). Nothing runs while the user is on the PC (AGENTS §4.4): every step below
waits for HQ's go.

## The route, and what each beat is judged against

One route, the same every week, played by `dev/playthrough.js` (New Game, `--upto` the end below), 1920x1080, the live site's defaults
(no stored dev picks). **Solo as Vee, then solo as Clyde, then co-op (host Vee, guest Clyde)**, each from New Game.

| # | Beat | Frames (the existing shot name, or new) | Beside |
|---|---|---|---|
| 1 | The title's held Earth | `title` (new): HEAD's boot frame at 2.0 s | **The opening shot** (`dev/refs/title/2026-10-07_opening-shot_2.0s_user-capture.png`) |
| 2 | The dive's first seconds (FB-1213, FB-1225) | `00_start` + `dive_1/2/3` (new, 1 s apart) | The same recording at 27-32 s (Pluto backlit, the Sun in frame) |
| 3 | The windows (the hero pick) | `01_windows` | The opening shot (restraint: near-black, few bright highlights) |
| 4 | The birth and the pencil look (FB-1214) | `birth_1/2` (new, from the montage) | The opening shot, and `refs.mjs pencil` |
| 5 | Chapel Square, the people (FB-1214) | `02_chapel` + `chapel_people` (new, at the crowd) | The opening shot, `refs.mjs chapel` |
| 6 | The seam: chapel → square → the Long Streets (FB-1170, 1217) | `03_approach` + `seam_1` (the frame either side of the change) | No black, no hold F, no hitch: the frame-time log across the seam |
| 7 | The Long Streets (FB-1215/1216, FB-1172) | `streets_1/2` (new, halfway and at the club's vestibule) | `refs.mjs streets`, real imagery where a place is real |
| 8 | The club's door and vestibule (the seam) | `04_club_door` | As 6 |
| 9 | The dance as play (FB-1224) | `05_floor_offer`, `06_dance`, `dance_heat` (new, at the dance's height) | The club refs (`refs.mjs club`); the light rig answering the stems |
| 10 | The cup and the swing, parried | the parry's frame (`lum.py` spike) | **A Combat Gods still and clip** |
| 11 | The wrongness (6a) | `07_wrong`, `08_bar` | The club page's step 6 |
| 12 | 00:17, the cut (6b): drop, silence, the rig's death | `09_midnight` + `cut_1/2/3` (new: before, at, after the drop) | The silence measured, not heard (below) |
| 13 | The lights back, torn apart, the first fight (6c) | `10_lights`, `11_torn`, `fight_1` (new, a Counter) | **Combat Gods**; the parry's darkness per hero (Clyde's lights on) |

The route ends 20 s into the separation's fight. Every gate also runs `node dev/tools/approved.mjs` (the heads, the parry locks).

## What I check, and how (the evidence, cheapest first)

- **It plays:** every wait passes, no stall, no softlock, no console error, solo and co-op (the playthrough's own log). Soft-locks go to
  the owning lane the same day; harness faults I fix and land.
- **It looks:** a contact sheet per run (`dev/trailer/kit/sheet.py`) beside the reference above, at the play camera; HQ's eyes and mine,
  never a model's "looks fine". A frame worse than last week's is a finding, with both frames.
- **It sounds, by measurement** (no model here hears): the cues and stems that play when (the music's own log), integrated and
  short-term LUFS per beat, a spectrogram strip under the frame strip. The claims: the intro has music and effects (FB-1225); the club's
  choir enters only with the dying (FB-794); 00:17's silence is silence (below -50 LUFS short-term for its length); no tiled loops (FB-1233).
- **It's fast:** frame times across each seam and the club's height (p95, worst), on the PC, logged with the run.
- **Co-op:** both screens' sheets side by side; the arm, the separation and the reunion from each player's side.

## The weekly reel (two minutes, with sound)

- **Captured with `dev/trailer/capture.mjs`** (frame-locked at 60 fps, the game's own mix rendered into an OfflineAudioContext per frame),
  one shot file per beat, the HUD as the player sees it (no mask). Each week's takes are kept in `dev/refs/qa-reel/<date>/` (LFS) so the
  next week has its "before" without re-rendering.
- **Cut with the kit** (`dev/trailer/kit/cut.py`): only the beats that changed that week, about 15 s each, **before then after**,
  the after's own sound under each; a one-word card per beat ("the intro", "the cut"), no other text. The order is the route's. If
  nothing changed on a beat, it's not in the reel.
- **Checked before it goes:** a contact sheet of the whole cut, the cut points looked at frame by frame, and every claim in the message
  (length, what's on screen, what changed) checked against the file (FB-1233). The audio's LUFS and spectrogram beside it.
- **Sent to HQ** with a short note: what changed, what to listen for, and one question at most. HQ sends it on to the user.

## Order of work, after HQ's go

1. A harness pass, no game changes: `--upto` the separation, the new frame names, the frame-time and LUFS logs, the capture shot files.
2. Week 0, the baseline: the three runs and the "before" takes, landed.
3. Each week: the three runs, the findings to their lanes, the reel.

**Not covered:** iPhone (desktop first), the Arcade, everything after the separation (onward chapter by chapter, later), and the ears:
only the user can judge the sound.

## Next card, on waking (HQ, 2026-11-07)

Resting since 2026-11-07 (the user: "rest em, we want to be careful with our usage"). The first thing on waking, from HQ:
**the capture records the composited page, not the 3D canvas.** Week 1's reel (0682e367) took only the WebGL canvas: no composer pencil
pass, no overlay canvases. So the birth showed grey mannequins with no pencil and no flood, the title was black, and before matched
after. The fix:
1. Make `dev/trailer/capture.mjs` (or the QA shots) record what the player sees: the composer's output plus the overlay canvases. Prove
   it with two stills: the birth in pencil, and the title's Earth.
2. Re-take the "after" only, from main. The week-1 "before" takes (`~/.cs-qa/reel-before`) have the same flaw, so they stay as they are
   until HQ says otherwise.
3. Chapel Square in route framings (the play camera on the route), not `v5_chapel`'s trailer framing.
4. The music too: clubmusic.js and fightmusic.js skip under `navigator.webdriver`, so every Playwright capture (the reel's club -20.4
   and fight -17 LUFS included) is crowd and effects only. Unset it the way the music lane's `mu_*` shots do (music lane, 2026-11-07).
The sound findings from week 1 stand and went to music: the club +0.8 and the fight +1.6 dBFS true peak, and the descent to the chapel
dropping 27.6 LU.
