---
name: shared-ownership
description: "Only the user and Claude work on Counterstance: the user's files are Claude's to commit; ask only when unsure (2026-10-06)"
metadata:
  type: feedback
---

The user, 2026-10-06, after I left their notes, .gitignore and a song uncommitted as "someone else's work": "you are the boss. Me and you are the only ones who work on this, if you have any doubts ask me, but in general, my work is your work, your work is my work".

**Why:** leaving their files out made a machine handoff incomplete. Several sessions still share the checkout: commit only through safe-commit ([[commit-through-private-index]]), and leave another session's work in progress to it ([[stay-in-scope]]).

**How to apply:** commit everything in the tree that belongs to the project (their notes, music); read git status first; keep non-game files in .vercelignore; ask only if something looks unfinished or private. Now in AGENTS §4 step 7. Related: [[no-branching]].
