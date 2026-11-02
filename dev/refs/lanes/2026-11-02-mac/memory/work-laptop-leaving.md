---
name: work-laptop-leaving
description: The work MacBook was returned 2026-10-15; this is the new machine; personal setup travels by Settings Sync and the repo
metadata:
  node_type: memory
  type: user
  originSessionId: ad921bf1-1970-4f14-b8a1-06dc994e8552
  modified: 2026-10-12T14:01:52.616Z
---

The user is leaving their job (said 2026-10-12) and this Mac is the **work laptop, to be returned**.

**Done 2026-10-15:** the work MacBook was handed back; this Mac (`/Users/sheru`) is the new machine, set up 2026-10-15 (git-lfs, python@3.12, dev/.venv, the music banks). Copy memory back to docs/agent-memory/ before any future move.

VS Code Settings Sync runs on their **personal** GitHub (SheruShafiq), so it survives the hand-back; it also feeds a Windows work PC, which is fine by them. Their VS Code setup is the profile "main" (new windows open in it via `window.newWindowProfile`), with the global profile matching. **Settings Sync is the portability: no dotfiles repo** (the user, 2026-10-12: "why are we making a whole repo to save a profile ... via sync it should work everywhere no?").

**Why:** anything configured only on this machine is lost at hand-back; Sync on the personal account already covers VS Code.
**How to apply:** change VS Code through its own settings, never through a side repo. Before they leave, check that Counterstance is pushed to their personal account; flag it unprompted (see [[catch-stale-state]]).
