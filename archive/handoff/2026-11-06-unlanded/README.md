# Unlanded on-disk edits, saved 2026-11-06 (HQ's reset)

Before lanes rest (FINISH.md, "The order"; the thinking room: "Land each lane's work, or save it as a patch in git, before resting it"),
HQ saved the diffs against HEAD c162f919 of the files no queued landing names. The disk is untouched; these are copies. Apply one with
`patch -p1 < <file>.patch` (git apply is blocked by the git-door hook). The owner of each is the lane that last landed that file.
