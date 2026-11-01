# Claude Work's Mac, at the PC move (2026-11-02, FB-1196)

What Claude Work held on the Mac outside git, so the PC has it (docs/PC_MIGRATION.md, "Claude Work"). Nothing here is loaded by the game.

- `story-day3.md`, `places.md`, `playthrough.md`: each active lane's HANDOFF.md at the move: what landed, what's unlanded and where,
  what's next, how to run its tools.
- `cs-<lane>.tar.gz`: each `~/.cs-<lane>` folder (landing scripts, commit messages, logs, sheets, unlanded patches). Unpack into the
  PC's home (`tar -xzf cs-story3.tar.gz -C ~`) only for a lane that needs its scripts; most of it is history. story3 is the Day 3
  story lane, story the earlier story lane, c4 Chapter 4, teach the tutorial prompts, world the world-look notes, guestexit the late join
  (landed in 6cf727db), motionbricks the spike's scripts (the build's recipe is in docs/RESEARCH.md), hq this HQ's scripts and reviews.
- `claude-work-side-session-notes.tar.gz`: Claude Work's side-session notes folder (sheets and reports the lanes sent HQ).
- `memory/`: this project's Claude memory (MEMORY.md is the index). Copy into the PC's `~/.claude/projects/<encoded checkout path>/memory/`.
