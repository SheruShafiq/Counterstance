# Handoff: unfinished work from the work MacBook, 2026-10-15

When the user handed the work MacBook back, several sessions still had uncommitted edits in the shared checkout. Their files had
been edited from older versions of `main`, so committing them in place would have wiped work others had already pushed (Codex's
CS-234 merge among it). They are kept here instead, each at its original path under this folder, exactly as they were on disk.

**To finish one:** diff it against the live file (`git diff --no-index <path> handoff/2026-10-15/<path>`), bring over the lines
that are new, and delete the copy. When the folder is empty, delete it. The same tree is also on `refs/backup/macbook-2026-10-15`.
Nothing here is served (`.vercelignore`) or loaded by the game.
