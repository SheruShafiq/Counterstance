# Counterstance: open questions

Only what waits on the user, newest first. The numbers keep counting (the next is 167). An answered question leaves the same day: the answer
goes where it applies (the GDD, BOARD.md, the commit), the question to the archive. Everything before 2026-10-13, night (161 questions, all
closed in the sweep of FB-718): `docs/archive/QUESTIONS_to_2026-10-13.md`.

## Open

162. **Clyde's lift and throw: keep it or take it out?** (2026-10-14) Since 2026-10-07 Clyde picks up a crate or a pot near him (a
     held melee) and a click throws it (js/heavy.js, CS-222). You answered Q151 "No it's moot for now, maybe he can pick up or do something
     with debris later" (FB-711), which reads as either "not now" or "it's fine for now". Keep it as it is, or take it out until the debris
     comes with the impact system (CS-239)? My pick: keep it; it's small, it works, and the debris idea grows from it.
139. **Should the 55 ms cap on a parry's freeze cover kills and the dive's landing too?** (2026-10-13, asked again plainly 2026-10-14
     after "What? What freeze cap what are we talking about?", FB-709) When a blow lands, the game holds the picture for a split second
     to sell it (hit-stop). Rule 2 caps a parry's hold at 55 ms, and since 4ea951c the Hit-stop slider can't stretch it past that. Other
     holds aren't capped: a kill holds up to about 160 ms, the dive's landing up to 300 ms. Cap those at 55 ms too, or keep the longer
     holds there? My pick: keep them; rule 2 is about the parry, and a kill or a landing is where the longer hold sells the weight. (Found
     on the way: some holds get the Hit-stop slider twice, 2.25 times at your 1.5; the impact system's one table fixes that, CS-239.)

## For other threads (not waiting on the user now)

- The prologue's grown-ups as real bodies (was 155): the prologue's thread (CS-030).
- The outside reviews' story notes (was 159): the next story session (CS-123).
