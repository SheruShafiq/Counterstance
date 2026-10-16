---
name: browser-pane-local-only
description: "Look at Counterstance in the browser pane through the local server (counterstance-node, localhost:8765), never the Vercel URL"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 088cd03f-9968-43a3-a95c-ab051f5bbc85
  modified: 2026-10-06T17:18:17.451Z
---

When looking at the game in the built-in browser pane, open it from the local server, never https://counterstance.vercel.app.

**Why:** the user, 2026-10-06: "why do you keep testing things in the vercel deployment? Test it local my guy" / "I meant your browser tab in the Claude harness it keeps opening counterstance's vercel url". The deploy lags the working tree and is what the user plays; poking at it from the pane looks like testing in production.

**How to apply:** `preview_start` with `counterstance-node` (.claude/launch.json: `node dev/serve.mjs 8765`, no-cache, the same as dev/serve.py). The python3 config fails from the pane (Xcode's python3 can't read ~/Documents); the first Node launch waited on macOS's Documents prompt until the user allowed it. Checking a deploy went live is a job for the Vercel tools (`list_deployments`) or curl, not the pane. Scenario renders (dev/tools/run.mjs) are already local. Related: [[deploy-needs-git-identity]].
