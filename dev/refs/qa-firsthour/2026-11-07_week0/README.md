# The first hour, week 0 (2026-11-07): the "before"

The baseline HQ pinned to **c162f919** (the reset), played from a clean `git archive` of that tree with the harness of 8f65c717 laid
over it (`dev/playthrough.js`, `dev/scenarios/playthrough.js`; the same at both commits but for the first-hour lines). `cd903e61-vee` is
the same route on main the day the harness landed. The brief is `dev/refs/lanes/2026-11-06-qa-firsthour.md`.

Each run: `node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1920x1080 --arg hero=<h> --arg upto=firsthour --arg every=5`
(co-op: `node dev/playthrough-coop.mjs --hero vee --upto firsthour`), New Game to 20 s into the club's separation fight.
`*_beats_sheet.jpg` has the named beats (00_start to 12_fight), `*_timed_sheet.jpg` a frame every 5 s of play; each run's folder has
every frame.

| Run | Play time | Waits | Stalls, console errors | The first 20 s of the fight (kills, parries, HP lost) | Frame work p95 ms (prologue, chapel, streets, club); worst |
|---|---|---|---|---|---|
| c162f919 Vee | 306.8 s | 22 of 22 | 0, 0 | 5, 1, 19 | 7.5, 10.3, 7.4, 7.2; 2016 in the prologue |
| c162f919 Clyde | 312.6 s | 22 of 22 | 0, 0 | 10, 13, 7 | 6.8, 9.5, 8.5, 7.2; 2160 in the prologue |
| c162f919 co-op (host Vee) | 310.6 s (guest 315.3) | all passed | 0, 0 | host: 12, 0, 0 | not kept in co-op |
| cd903e61 Vee (main) | 306.8 s | 22 of 22 | 0, 0 | 5, 1, 19 | 6.3, 9.2, 5.4, 5.6; 2269 in the prologue |

Places reached (Vee): the montage at 16.7 s, Chapel Square 115.2 s (23:57), the Long Streets 131.5 s (23:59), the club 223.8 s
(00:16), the end 306.8 s (00:17).

**Findings:**
- One frame of 2.0 to 2.3 s in the prologue on every run: a first-use stall to pin to its beat next run (FB-1170's "no hitch" claim).
- The chapel is the costliest place to draw (p95 9 to 10 ms in the harness, wall clock, not the user's frame rate).
- **The co-op frames were the HUD alone:** co-op runs skip drawing for speed, so they showed nothing of the world (dropped from here).
  Fixed in the harness the same day (a real frame before each named shot, checked on a run to the montage); the co-op "before" frames
  are to be shot again from c162f919.

**Not here:** sound (the reel's `capture.mjs` takes carry it, a later pass), the reel itself, and any judgement of the look beside
the opening shot (HQ's eyes, with these sheets).
