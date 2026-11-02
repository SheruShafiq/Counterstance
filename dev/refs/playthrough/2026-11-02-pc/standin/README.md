# The solo stand-in's cost (2026-11-02)

HQ: "the solo stand-in partner's cost (3.1 ms of tick on every story place ...). Measure where it goes ... and cut it without changing how
it looks or plays." `probe-standin-cost.mjs` (real time, the GPU, 1280x720, the RTX 4090): the page's frame with the stand-in on and off,
the stand-in's own game (BotBrain.ms), and a CPU profile of the page's one thread each way (the stand-in's scripts have no url, so its share
separates); `analyze-profile.js` / `analyze-under.js` read the callers.

- **Before (the 18:00 street, `before_ring.log`):** the page's frame 7.2 ms alone, 10.9 with it (+3.7); the stand-in's game 2.7 ms on top.
- **On the page:** the partner's dressed body rebuilt every frame (js/dress.js's sheetLimb, headSection, ring: Clyde's suit), about 1.5
  times the player's own Vee (her trousers' cloth runs in the jobs' worker, his sheets on the main thread). A second hero on screen: real
  co-op pays the same. It stays (dress.js is Codex's; HQ routes caching or moving his sheets off the thread to them).
- **In the stand-in's game:** Clyde's meathook target every frame for a HUD it never draws (43 ms/s of raycasts), his gun's long aim ray
  every frame, and the player's body dressed every frame in a game that draws nothing.
- **Cut:** the meathook target skipped under Game.noDraw; the gun's aim lazy there (aim() works it out from the same camera in the same
  frame when anything reads it); the partner's body built only in the camera's view, never in a game that draws nothing.
- **After (`after_ring.log`, `after_approach.log`):** the stand-in's game 1.6 ms (the street), 2.0 (the Long Streets); the page's +3.7
  unchanged in both, the stand-in in view the whole time (it follows 1.5 m from the camera). The gain while it trails out of view on a walk
  wasn't measured. `back_in_view.png`: sent 30 m out of view and walking back, no ghost, no pop (too far to judge its cloth's restart).
