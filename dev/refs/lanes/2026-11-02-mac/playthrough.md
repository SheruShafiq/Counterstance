# Playthrough lane, hand-off (2026-11-02)

Landed (hashes from safe-commit's output): cd11ac17 (the Day 3 route, from=day3, co-op --from day3), 2120ca0a (the roof never cut down;
the bot fights on its own level; window.__ptTrace), 4cf18d7b (the forced roof beat labelled "forced"/"wall", the gap jump, the flight's
thumb on the leg's line, the bike logged every 2 s).
Unlanded: unlanded.patch (dev/playthrough.js, dev/scenarios/playthrough.js): `--arg to=day2` stops the first hour at 21:45 (upto=day2
prefix-matches the "day2 morning" mark and stops at 06:02). The landing failed on a Node error in safe-commit (land-5.log); apply with
`git apply ~/.cs-playthrough/unlanded.patch` and land through safe-commit.
Run (each through dev/tools/slot.mjs; whole runs only when load is low):
- First hour, solo: node dev/tools/run.mjs dev/scenarios/playthrough.js --size 1280x720 --arg to=day2 (about 21 game minutes)
- Day 3, solo: ... --arg from=day3 [--arg hero=clyde]; co-op: node dev/playthrough-coop.mjs --from day3 [--shots 0]
- A run that never returns: ~/.cs-playthrough/trace-run.mjs (prints every event live); summarise a log with sum.js.
Findings, all sent to HQ: the notes folder's playthrough-day3.md and playthrough-firsthour.md (sheets beside them).
Next: re-run Day 3 co-op against 3fa261ba (the roof's fix for the soft-lock and the early give-way), then the first hour in co-op.
Harness limits: solo runs can't boot Partner.local (no stand-in Clyde for solo Vee's roof, no solo Clyde flight); use the co-op runner.
