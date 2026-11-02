# Work in flight at the PC move (2026-11-02, FB-1196)

`uncommitted-at-move.patch`: everything uncommitted in the Mac's shared checkout at the move that wasn't ready to go live, against
the commit that added it (2c44d263 plus that commit's docs; it applies clean there: `patch -p1 --dry-run < handoff/2026-11-02/uncommitted-at-move.patch`, then without `--dry-run`).
Apply it first on the PC, before any work, so each owner finds their lines on disk; then each owner lands its own paths through
safe-commit with its own evidence, and drops the rest. Nothing here is live. The built files (dist/counterstance.html, js/news.js) are
left out: safe-commit rebuilds them.

| Owner | Files | State |
|---|---|---|
| Codex, Vee's pose pass (FB-1189, CS-207/238) | js/moves.js, js/veemove.js, js/dress.js, dev/golden/poses.json, docs/VEE_MOTION.md, docs/GDD.md, CLAUDE.md's current-work line, BOARD.md's CS-207/238 rows, FEEDBACK.md's FB-1189 section, its part of dev/checks.js; dev/scenarios/vee-combat-poses.js, vee-pose-pass.js, vee-settle.js, vee-traversal-poses.js | held at HQ's gate: the sprint squats against the approved skim (5f61609); FINISH.md's Codex paste 0 asks for side-by-sides first. Its sheets are committed: dev/refs/animation/2026-10-31-vee-settle/ |
| The story lane, D: 06:17, the wave (CS-030) | js/chapter4.js, js/audio.js (waveScream), docs/guide/settings.md, docs/TO_TEST.md, its part of dev/checks.js and BOARD.md, dev/scenarios/bcast-run.js, dev/strip-coop.mjs; dev/lab/wave_scream.js, dev/scenarios/wave-run.js, wave-scream-render.js | the co-op run failed two steps (22 screams on each machine instead of 11; the guest gets no 08:00 card); dev/refs/lanes/2026-11-02-mac/story-day3.md |
| The story lane, F: the first hour's seams | js/club.js, js/day2.js, js/story.js, its part of dev/checks.js | its check passed on the Mac; held for the PC |
| Unclaimed | js/defaults.js (`trailStreak: 0.8`) | no lane named it; ask Codex first |

**Apply this one only, not `wip.patch` beside it:** `wip.patch` is another session's take on the same idea, written at 01:02
before the Long Streets (2c44d263) and the playthrough's fix (f805e4ae) landed, so it carries both again and would clash; it rode in
with f805e4ae. Its other files match this patch's.

The lanes' own patches (each lane's lines only) are in dev/refs/lanes/2026-11-02-mac/cs-<lane>.tar.gz with the scripts that land them.
