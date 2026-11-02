---
name: silent-agent-browsers
description: One browser door: every browser an agent opens goes through dev/headless.mjs (hook-enforced), headless, muted, no Dock, one at a time, backstage while the user is at the Mac
metadata:
  type: feedback
---

The user's Mac is where they play and work; agents' browser runs kept intruding: the cursor taken (Chrome app, 10-09), the game's rain in their headphones (10-12, 10-13), 30 browsers grinding the Mac (10-12), a Dock full of Claude icons (10-14), lag. 2026-10-14: "I have been having an excessive amount of issues with your use of headless browsers". Also: "make sure none of it comes at the cost of your output's quality".

**Why:** each symptom got its own patch and agents kept going round them; now one door, enforced by .claude/hooks/browser-door.mjs.

**How to apply:** launch browsers only through dev/headless.mjs (open() or playwright()); never --headed, `open <url>`, HEAR=1, CS_BROWSER_JOBS, or a script importing Playwright itself, unless the user asked in chat (CS_USER_ASKED="their words"). Runs wait for a slot (the budget scales with the machine: browserBudget, a slot per 3 performance cores and 12 GB, fewer while busy; 1 on the Air; the user: "I dont want sessions to be stuck waiting if I am on ... a much more capable machine") and for the user's quiet switch (node dev/tools/quiet.mjs) and sit on the efficiency cores while the user is active; that changes speed, never results (fixed clock). Timing tools (profile, stutter, ui/prof) run in front. Browser pane only for looking at pages, close the tab after. The Chrome DevTools MCP was removed 2026-10-14. Detail: docs/guide/testing.md "Which browser". Related: [[dev-workflow-tools]], [[measure-perf-on-quiet-mac]].
