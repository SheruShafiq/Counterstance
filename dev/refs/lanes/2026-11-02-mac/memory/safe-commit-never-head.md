---
name: safe-commit-never-head
description: "Never pipe safe-commit.mjs into head (or anything that closes early): SIGPIPE kills it mid-check and nothing lands; log to a file and grep the file"
metadata:
  node_type: memory
  type: feedback
  originSessionId: aa7385cf-b1ce-449c-87c8-4fac4c7c7cac
  modified: 2026-10-29T04:19:12.870Z
---

Run `node dev/tools/safe-commit.mjs ... > <scratch>/x.log 2>&1` and then grep the log (`grep -E "committed|FAIL|refus|older" x.log`). Never `| grep ... | head`: once head has its lines it closes the pipe, and safe-commit dies of SIGPIPE on its next write, mid-check, silently, exit 0 from the pipeline.

**Why:** 2026-10-29 the floor fix's landing printed ten PASS lines and vanished; nothing was committed, and the drones' landing queued behind it had the same pipe. An hour of queue lost.

**How to apply:** every landing, foreground or background. Also: give every changed file as a `path=copy` when the landing waits in the queue, since a second round re-reads plain paths from disk ([[commit-through-private-index]]), and take the hash from the log ([[report-hash-from-output]]).
