---
name: catch-stale-state
description: The user loves it when I spot stale or out-of-sync state (unpushed commits on another machine, docs that disagree, outdated notes) and say so unprompted
metadata:
  type: feedback
---

Point out inconsistencies and stale state I notice, even off-task: drafts that may not be pushed, notes contradicting each other, a source newer than our copy, a doc out of date with the code.

**Why:** 2026-10-01, after I flagged that the Windows PC's Project_0 drafts were noted as unpushed: "I can't beleive you picked up on that Windows PC had an unpushed commit, DAMN. GOOD EYE! More of this in the future please!"

**Missed once (2026-10-05):** I built Clyde's bodies on main while origin/heroes-models-pass (b1b8a52, 2026-10-04, the hair as anime clumps and a dress rework, "saved before a machine reset") sat unmerged; the user saw the old hair and stopped me. Before touching a system, run `git branch -r --sort=-committerdate` and check for unmerged work on it.

**How to apply:** when reading docs or repos, compare dates, commit hashes and claims; mention mismatches in a short line with what to do about them. Related: [[story-cowrite-section-by-section]].
