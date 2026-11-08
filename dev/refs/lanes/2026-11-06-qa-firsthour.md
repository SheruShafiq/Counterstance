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

## Next card (2026-11-08)

Done 2026-11-08: the recorder takes what the player sees (`PLAYER=1 node dev/trailer/capture.mjs`: the whole page every frame,
`navigator.webdriver` unset after boot, so the pencil, the title and the music are in). The after was re-taken from main, with the title
(`qa_title`) and Chapel Square at the play camera (`qa_chapel`); the reel, measurements and findings are in `dev/refs/qa-reel/2026-11-08/`.
Next: week 2, with both sides as player-view takes (the before from the 2026-11-08 after); then the co-op takes. The descent beside the 27-32 s recording: done 2026-11-08 (the reel's README: the dive opens on a horizon, not the title's crescent and Sun).
00:17's silence is measured (2026-11-08): `qa_cut`'s window held the drop all along, the short-term window hid it; landing to horror is
the bar the code asks for, about 1.0 s of it dead air (the reel's README; `tools/measure.sh` now prints momentary loudness).
Co-op done 2026-11-08: both hosts on two real GPU browsers through the airlock to the separation (`playthrough-coop.mjs --render --player`;
the reel's README, `coop/`); the frame log went to the seamless lane. Next: the four stale club beats in `dev/playthrough.js` (the floor
offer, the cup, the bar offer, HOLD THE ARM), then week 2's reel with both sides as player-view takes.
