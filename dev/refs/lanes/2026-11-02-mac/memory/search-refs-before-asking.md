---
name: search-refs-before-asking
description: Counterstance: before asking the user for any reference (a clip, a sheet, a drawing), run node dev/tools/refs.mjs <words>; the repo already holds a lot
metadata:
  type: feedback
---

On 2026-10-15 I asked the user for a 2B run clip; `docs/refs/2b/` already held the whole 2B moveset broken down frame by frame (NOTES.md and 18 sheets), and `docs/refs/vee/` held the user's own drawn sheets of how Vee should run (`sheet2-jog-run-sprint.jpg`, `sprint-sword-back.jpg`). The user: "Has our codebase really gotten so big that you can't tell whats in it already..."

**Why:** asking for what we already hold costs the user's trust and time; the user and their wife put real work into those sheets.

**How to apply:** before any pose, move or look work, and always before asking for a reference: `node dev/tools/refs.mjs <topic words>` (searches docs/refs, dev/refs, their notes, RESEARCH.md headings, FEEDBACK). Build from the user's own drawings first (docs/refs/vee/sheet*.jpg). Related: [[references-are-standards-not-templates]], [[everything-in-git]].
