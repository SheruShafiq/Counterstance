# The first hour's reel, week 1 (2026-11-07): before c162f919, after 0bc36316

The QA lane's weekly before/after (brief: `dev/refs/lanes/2026-11-06-qa-firsthour.md`). Each take is `dev/trailer/capture.mjs`, frame-locked
60 fps with the game's own sound, from a clean `git archive` of the tree, in route order: the birth (`p_birth`), the descent
(`v5_descent`), Chapel Square (`v5_chapel`), the Long Streets (`qa_streets`), the club (`v5_club`), the cut at 00:17 (`qa_cut`), the
first fight (`qa_fight`). 92.5 s each.

- `before.mp4`, `after.mp4`: the takes joined, each with its own sound; the corner names the tree and the shot.
- `stack.mp4`: before above, after below, the after's sound.
- `stack_sheet.jpg`: a frame every 6 s of the stack (made with the title take, dropped since).

**Sound, measured (ffmpeg ebur128, integrated LUFS / true peak dBFS), the same in both trees to 0.1 LU:**

| Take | LUFS | Peak |
|---|---|---|
| p_birth | -17.9 | -1.1 |
| v5_descent | -9.5 | -0.4 |
| v5_chapel | -37.1 | -0.8 |
| qa_streets | -29.9 | -1.0 |
| v5_club | -20.4 | +0.8 |
| qa_cut | -17.0 | -1.0 |
| qa_fight | -17.0 | +1.6 |
| the reel (after) | -14.7, LRA 20.3 LU | +1.6 |

**Findings:**
- Before and after are frame for frame alike at these beats: the week's first-hour landings so far don't show in these shots
  (the 00:17 negative frame lands later than `qa_cut`'s window).
- The descent is 27.6 LU louder than the chapel that follows it; the club and the fight peak over full scale (+0.8, +1.6 dBFS).
- `title.js` records pure black in both trees (only the canvas is recorded; nothing is drawn there), so it was left out.

**Not checked:** how any of it sounds (the user's ears), the look beside the opening shot (HQ's eyes), co-op.
