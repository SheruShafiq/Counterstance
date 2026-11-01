---
name: allow-drop-on-rewrites
description: "A landing that rewrites or drops a TO_TEST section (or a BOARD DONE row) says \"allow-drop\" in its commit message, or every later check fails"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 33fe27cc-10f3-41b3-8a52-122aa46c90d0
  modified: 2026-10-31T00:02:03.007Z
---

When a landing rewrites a `docs/TO_TEST.md` section in place, or drops one, or drops a BOARD §5 DONE row on purpose, put **allow-drop** in its commit message.

**Why:** dev/check.mjs's "docs never shrink" guard reads a rewritten section as a section from the last day gone with its text. On 2026-10-31, d5865cf1 (the Start here route rewritten, docs only, landed without --check) made every other lane's landing fail its check until HQ's 97ee3505 moved past it.

**How to apply:** before landing any docs edit that replaces or removes a TO_TEST section or a DONE row, add "allow-drop" to the message body. A docs-only landing without --check isn't checked itself, but the next landing's check reads it. See [[commit-through-private-index]].
