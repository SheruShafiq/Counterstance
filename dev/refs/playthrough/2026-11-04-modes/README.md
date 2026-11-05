# QA, everything outside the story, 2026-11-04 (PC, main 751fe0f2)

HQ's card: the title and menus, Settings, the pause menu and Try options, Explore, Arcade 1-10, the Playground, the hero swap, solo and co-op.
Harness: `dev/qa-modes.mjs` (solo, both heroes), `dev/qa-modes-coop.mjs` (two GPU pages over a real local PeerJS link, then six seats),
`dev/qa-helpers.js`. Ran on a `git archive` of HEAD (~/.cs-modes/tree). Logs: `solo/modes_solo.json`, `coop/modes_coop.json`.

## Results
- Solo, 172 steps, 2 failures (the same game fault twice). Arcade waves 1-10 cleared by Vee (142 parries) and Clyde (117), with no hp holds.
  All 12 Explore places reached and walked as Vee (`explore_vee/`) and as Clyde; all 104 Settings rows moved and put back with no errors.
- Co-op, 34 steps, 0 failures: Connect by room name, Arcade 1-10 together, Leave and rejoin mid-wave, a closed tab plus a late join,
  Playground stations per player, Explore together (club, port), the host quitting under a guest, six seats (leave and rejoin).

## Game faults (sent to HQ; HQ had this lane fix 1 to 4 in the same landing, check `modesQaFinds` in dev/checks.js)
1. Playground Tab "Hero · switch" sticks on Clyde: it cycles Object.keys(HEROES), which includes clydeHeavy (`probes/qa-probe-hero.mjs`).
2. The fight report (pause) doesn't take focus: Esc resumes the fight with the report still on screen (`probes/qa-probe-report.mjs`).
3. The Weight gauge's overflow rows have no cap (js/hudimplant.js iWeight rowsUp): at about 965 Weight they cover the whole left edge,
   health included (`solo/092_*`, `solo/194_*`, `clyde_swarm_small.jpg`). Fixed: three rows at most, the surplus as a number
   (`weight_1000_fixed.png`).
4. Small: the title's "new" row still said "Chapters 1 to 3, into 4". It now counts story.js's CHAPTERS.

## Harness faults fixed (in the scripts)
The stubbed requestAnimationFrame (focus and the title never ran), keyboard.press releasing a key before any frame, panels leaking
between steps, and the pointer lock's late "lost" event pausing the next mode. Desync 'silent'/'enemies' alarms and the moment toasts
are real-clock timing under turn-by-turn stepping, not game faults.

## Vision pre-screen (qwen3-vl:4b)
280 frames, 70 flagged. The "HUD over a shot" flags looked at are the Playground's station banners and menus over play (noise).
**Not checked:** the 11 "text cut off" flags were not looked at one by one; whether Counters 2 and 3 fire their own forms
(every power frame shows THE STAR); the hazards' visibility; WebKit; the public profile (?public).
