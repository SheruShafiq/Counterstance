---
name: no-multi-agent-workflows
description: "The user's plan can't sustain multi-agent workflows (they hit the session limit twice); do big passes inline, single-agent"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-27T14:36:25.121Z
---

On 2026-09-27 two presentation-pass workflows (22 and 14 subagents) both hit the account's session limit ("You've hit your session limit · resets …"). The user then said: "Clearly my plan doesn't allow for multi agent, so let's just do it normally."

**Why:** subagent fan-out burns millions of tokens in minutes and trips the plan's limit, losing the work.
**How to apply:** do research, audits and implementation inline in the main conversation (no Workflow, no Agent fan-out) even when ultracode is on or a task is large, unless the user explicitly asks for agents again. Keep tool output lean (targeted reads, grep) to conserve the budget. Related: [[counterstance-project-vision]]
