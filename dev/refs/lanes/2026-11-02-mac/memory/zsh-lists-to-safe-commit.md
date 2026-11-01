---
name: zsh-lists-to-safe-commit
description: "Passing many paths to safe-commit (or any command) from a zsh variable needs ${=VAR}; unquoted $VAR is one argument"
metadata:
  node_type: memory
  type: project
  originSessionId: 0bc1be7c-abd5-475c-a03b-0633111f4858
  modified: 2026-10-21T23:39:33.881Z
---

The sessions' shell is zsh, which does not word-split an unquoted variable: `node dev/tools/safe-commit.mjs ... $KEYS` with 68 paths in
`$KEYS` sent ONE argument holding all of them joined by newlines, and safe-commit died in git with "fatal: pathspec '...\n...'"
(2026-10-22, landing the Combat Gods stops). `${=KEYS}` splits it; a zsh array (`KEYS=( $(...) )`) works too.

**Why:** safe-commit takes every path on the command line (a named folder would sweep other sessions' untracked files in, so the
files are named one by one: 84 of them that day), and the crash looks like a git bug until you see the newline in the pathspec.

**How to apply:** build the list, `echo $LIST | wc -w` to see it split, then pass `${=LIST}`. Related: [[commit-through-private-index]].
