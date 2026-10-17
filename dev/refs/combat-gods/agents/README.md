# Frame readers' notes (2026-10-17)

Each folder is one Haiku reader's pass over one stretch of an action sequence: it looked at every per-second sheet in
`frames/<film>/` for its stretch (24 frames each, labelled `m:ss+ff`) beside the machine's table for the sequence
(`tables/exchanges/<sequence>.csv`) and wrote `notes.csv`, one row per frame: `frame,time,cut_seen,camera,shinji,jun,fx`.
Shinji is the yellow fighter (cyan eyes), Jun the dark red one. The words are the reader's; the numbers that the standards in
`docs/RESEARCH.md` rest on come from the machine's tables and were checked by the lead session, not from these notes.
