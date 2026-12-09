# Uncommitted when the work MacBook was reset (2026-10-15, evening)

`uncommitted-at-reset.patch` holds the three changes found uncommitted in the shared checkout at the very end, kept here instead of
committed into the game, because a push to main deploys:
- **js/defaults.js:** new shared defaults (bodyMarks 1.5, grade 0.2, motionFx 1.5, parryDarkClyde 0.2 → 0.5, parryDarkVee 0.4 → 1,
  parryGlow 2, and sfxSpace removed). Probably the user's own picks from the settings panel. Note AGENTS rule 3: "Clyde's parries keep the
  lights on by default". The user decides whether these become everyone's defaults.
- **.vscode/launch.json, tasks.json:** a task that stops the debug server on 8771 when debugging stops (Shift+F5).
To apply on the new machine: `git apply handoff/2026-10-15/uncommitted-at-reset.patch` (then commit through safe-commit if kept).
(dist/counterstance.html and js/news.js also differed: build output, rebuilt on every commit; not kept.)
