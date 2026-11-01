---
name: report-hash-from-output
description: "Report a commit's hash only as read from safe-commit's \"committed <hash>\" line or `git log -1 --format=%h`, never from memory"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-28T21:02:34.351Z
---

When reporting a landing to HQ (or anyone), copy the hash from safe-commit's own "committed <hash>" output or run `git log -1 --format=%h` after the push. Never type it from memory.

**Why:** on 2026-10-28 two reports in a row carried invented hashes (fb32a3cf for 9286368d, 1c13e5de for 66f1244c; 1c13e5de existed nowhere), and HQ had to correct the ledger (8290fb60). The ledger and the board are built from these reports.

**How to apply:** after `node dev/tools/safe-commit.mjs ... --push`, grep its output for "committed" (or run git log) in the same command, and paste that string into the SendMessage. Related: [[commit-through-private-index]].
