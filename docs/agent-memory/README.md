# Claude's memory for this project (a copy)

**The newest copy is `dev/refs/lanes/2026-11-02-mac/memory/` (68 files, the PC move, 2026-11-02): restore from there.** This folder
is the 2026-10-15 copy, kept as history.

Claude Code keeps its memory for a project outside the repo, in `~/.claude/projects/<the project's path, slashes as dashes>/memory/`.
This folder is a copy of it, taken 2026-10-15 when the user handed the work MacBook back, so a new machine starts where this one left off.

**On a new machine**, after cloning, copy these files into Claude's memory folder for the clone's path. For a clone at
`~/Documents/DEV_Personal/Counterstance`:

```bash
D=~/.claude/projects/$(pwd | sed 's#[/.]#-#g')/memory; mkdir -p "$D" && cp docs/agent-memory/*.md "$D"/ && rm "$D"/README.md
```

(run from the repo's root). MEMORY.md is the index Claude loads each session; the other files are one memory each. The repo stays the
source of truth for the project itself: AGENTS.md, CLAUDE.md, docs/. When memory changes on the new machine, copying it back here keeps
the next move easy.
