---
name: plan-and-multi-agent
description: "Multi-agent: Opus 5.5 orchestrates, subagents ALWAYS Haiku (hard rule + hook, 2026-10-13); allowed (rule 13) but the user prefers focused single-agent runs they can watch"
metadata:
  node_type: memory
  type: user
  originSessionId: fddcd23c-5b97-418d-9330-84907e1e383c
  modified: 2026-10-13T08:52:02.461Z
---

As of 2026-10-05 the user is on the 5x Max plan. The old "no multi-agent" rule existed only because the old plan hit its session limit; lifted 2026-10-06 (AGENTS rule 13: multi-agent when the user wants it; small passes single-agent; workflow agents never commit, push or branch).

**Then, 2026-10-06:** "lets do focused runs from now on instead of multi agents, that way I can also keep an active eye on what you are upto."

**Hard rule, 2026-10-13:** Opus 5.5 orchestrates, every subagent (Agent calls, Workflow agents) runs on Haiku. "Iam sick and and tired of mentioning to Claude that if he's gonna be multi agent, always use Haiku models as sub agents and Opus 5.5 as orchestrator". Enforced in Counterstance by `.claude/settings.json` (CLAUDE_CODE_SUBAGENT_MODEL=claude-haiku-5-5) and the PreToolUse hook `.claude/hooks/subagent-model.mjs` (blocks forks and non-Haiku models).

**How to apply:** default to focused single-agent passes the user can watch; offer a workflow only when they ask. When subagents run, they're Haiku, never forks; don't make the user repeat this. If one runs unattended, make sure nothing waits on a prompt. Related: [[dev-workflow-tools]], [[reusable-recipes]].
