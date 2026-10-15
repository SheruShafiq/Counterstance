---
name: dev-workflow-tools
description: "Counterstance dev loop - git fetch first, the digest at session start, node dev/check.mjs (~30 s), the LLM's eyes (pose-read/pose-sheet/model-sheet/fx-booth/cam-trace), Try options, feedback ledger"
metadata:
  node_type: memory
  type: feedback
  originSessionId: fddcd23c-5b97-418d-9330-84907e1e383c
  modified: 2026-10-05T09:40:38.658Z
---

Start of a session: `git fetch` and compare with origin/main (cloud sessions push there). The SessionStart hook prints the digest (`node dev/tools/digest.mjs`): read it instead of all of BOARD.md. AGENTS.md is the short core (12 KB since 2026-10-05); detail in docs/guide/.

Testing: `node dev/check.mjs` (~30 s, includes both co-op scripts; falls back to the installed Chrome if Playwright's Chromium is missing) before every push. Runs repeat exactly since 2026-10-05 (fixed harness clock; game logic uses `rand` = the Sim stream, visuals use `crand`).

Look with the LLM's eyes, not the game's look (it hides flaws): `pose-read.mjs <clip>` (text + craft checks), `pose-sheet.mjs <clip>` (x-ray), `run.mjs dev/scenarios/model-sheet.js`, `fx-booth.js`, `cam-trace.js`, `phone.js --screenshot`, `frame-metrics.mjs`, `dev/lab/report.mjs sound` (LUFS, 1 ms start). `atlas.mjs <Name>` finds code; `doc.mjs GDD <section>` reads one section.

Taste changes go in as options first: `js/variant.js` (pause → Try options; A = approved), proven in the `variants` check; remove the losers once the user picks (docs/guide/working.md "Options to try").

When a new feedback batch arrives, ledger every line in docs/FEEDBACK.md first (`node dev/tools/feedback.mjs`). Animation from a reference: TOOLING.md §6.

**Why:** the user, 2026-10-05: "every session you were complaining that you didn't understand what am saying or can't hear/see"; the sweep (docs/AUDIT_2026-10-05.md) found checks reading intent variables while the screen showed the opposite.
**How to apply:** measure outcomes with these tools before claiming "checked"; check the system clock for dates. See [[catch-stale-state]], [[options-first]], [[plain-short-reports]].

Routes (2026-10-14, js/route.js): #playground/3, #arcade/20/clyde, #town/yard, #story, #continue, #settings go straight into a mode; setting location.hash switches live. The full list of address switches: docs/guide/testing.md, "Which browser".
