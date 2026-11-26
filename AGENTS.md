# Counterstance: read CLAUDE.md

Every agent (Claude, Codex, any other) works from one page: `CLAUDE.md` in this folder. Read it before anything else. It is short.

This file used to hold an older way of working: a board, a feedback ledger, a digest printed at the start of a session. The user
ended it on 2026-11-21 ("the countless documentation and my likings and dislikings constantly crippling the AI's creativity and
intelligence"), and until 2026-11-26 this file still told whoever read it to keep it going. So:

- Do not read or write `BOARD.md`, `docs/FEEDBACK.md`, `docs/TO_TEST.md`, `docs/RESEARCH.md` or `docs/guide/`. No cards, no FB or
  CS numbers, no ledgers. A verdict changes the game, and that is its record.
- How to test what you built goes to the user in your own report, in a few plain lines. Not into a file.
- Commit your own work by path, in small working steps, and push `main` when a step works. What the user hasn't played stays
  behind a switch. Don't leave finished work uncommitted in the shared folder: other sessions work in it.
- When unsure, ask the user.

The old text is in git: `git log -p -- AGENTS.md`.
