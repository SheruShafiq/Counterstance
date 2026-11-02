# Story lane (CS-030), handoff to the PC, 2026-11-02

**Landed:** A 68d3d1a7 (the roof's Continue, retries, the works' seam). C 3bed49ce (every movement ability from the start, CS-032, FB-1193). B 0e14a843 (05:30, the broadcast). E 3fa261ba (the roof's way through: the pair cut, the clip always comes, the strays).

**Unlanded:** `~/.cs-story3/unlanded.patch` holds my lines only, diffed against HEAD 911052db (`patch -p1 --dry-run` applies clean). Media: `~/.cs-story3/refs/` holds the scream takes 4 and 5, the spectrum, and the 05:30 and 06:17 sheets; they go to dev/refs/sound and dev/refs/eye.
- **D (06:17, the wave):** chapter4.js, audio.js (waveScream), settings.md (s-wavescreams), checks.js 'the strip at 06:17', TO_TEST, BOARD, dev/lab/wave_scream.js, wave-run.js, wave-scream-render.js, and the bcast-run.js and strip-coop.mjs edits. The scripts are wave.py, audio.py, settings2.py, ck_wave.py, totest2.py, board.py and bcastD.py/coopD.py; the landing is `landD.sh`, the message `msgD.txt`.
- **F (the first-hour seams):** club.js, day2.js (day2b.py), story.js, and checks.js 'Continue in the first hour and the cards'. The scripts are club.py, day2b.py, story.py and ck_fh.py; the landing is `landF.sh`, the message `msgF.txt`. Its --only check passed on the Mac. It is not landed because HQ put the first-hour seams on hold until the PC.

**Why D didn't land:** the co-op run `node dev/strip-coop.mjs` (log `coop617.log`, 2026-11-02 00:46) failed two steps. Every step through 05:30 and the hide passed.
- `ringsEach`: each machine played 22 screams, not 11. Look at why `scream()`/`waveTick` fires twice in co-op, maybe the host's 'pro' events replaying rings on top of the local clock.
- `cardEach`: the guest never shows "DAY 3 · 08:00". Its `endCard` waits on no live taken within 25 m, or the guest's 'after' phase doesn't drive it.
- The by-keys run from 21:45 (`night-run.js`, log `nightrun.log`) passed.

**Next, in order:**
1. Fix D's two co-op steps, re-run strip-coop.mjs, then land D. landD.sh rebuilds from HEAD plus the scripts; on the PC, apply the patch first so its disk comparison holds.
2. The first-hour seams (F), re-checked on the PC:
   - the 00:18 save is dead within 15 s (club.js: full HP on restore, iframes, cooldowns);
   - the 11:10 save shows no objective (day2.js: "Someone's at the door.");
   - the card rule at 18:00/18:27 (story.js `Story.over`);
   - the 42 s at the club's glass (club.js: the straggler rule).
3. Re-test seam 7 (the co-op retry hang) now that A is in; if it survives A, it's the story lane's.
