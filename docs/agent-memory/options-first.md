---
name: options-first
description: "For any look, sound or feel request, build several options the user switches between and picks from; \"the more the merrier\" (2026-10-05)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: fddcd23c-5b97-418d-9330-84907e1e383c
  modified: 2026-10-05T08:54:29.572Z
---

The user, 2026-10-05: "I love the idea of options, the more the merrier, that way we can hopefully always get better out of what we already have". They also loved the perception ideas: "every session you were complaining that you didn't understand what am saying or can't hear/see, so if you can, that would be INCREDIBLE".

**Why:** their approvals came from choices and measured references (level 3, Flame Dance A/B, the four-looks mockup); bulk builds from verbal briefs got rejected.

**How to apply:** taste requests start with 3+ variants the user can switch live (the Variant system once built, CS-199) or see side by side; build the winner after the pick, then remove the losers (AGENTS cleanup rule). Never offer REJECTED things as variants. Related: [[plain-short-reports]].

**But keep the menu legible (2026-10-06):** "try options are confusing as hell I have no idea what am turning off or on". Eleven lettered rows that depended on each other (heels did nothing without the suit; the suit was off by default) hid the very thing they wanted to test. Now: the defaults are the current best version, the page shows only the rows that serve the current goal, grouped by hero, in words, each saying what's on; switches that don't serve the goal are hidden at their defaults (`hide` in js/variant.js). Never make the user enable one option to see another.
