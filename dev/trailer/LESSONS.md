# The next trailer: what the user taught us (read before the first take)

Trailer v5 (CS-144) took six passes to reach "Awesome work! 10/10! I love it!" (2026-11-07, 5e3adb87). Every pass after the first
answered feedback that this list would have prevented. The next trailer starts here: each line is a rule with the user's words and
the FEEDBACK row it came from; the method behind them is `v5/REVIEW.md` and `v5/NOTES.md`.

## What a trailer is

1. **A hype trailer of everything, made like the first one** (FB-1230: "a sick hype trailer showing all functionalities and aspects
   of the game every single time ... every trailer should be made like it's the first one"). Not tailored to what changed.
2. **The whole kit, from the code, before a take is shot** (FB-1236: "our gameplay system is very extensive ... does best when
   combining both"). List every move per hero from `js/` (Clyde: each shotgun type, the hook, the parries by limb, the slide, the high
   jump, the meteor, the Gigaflare; Vee: the strings and their variations, the wall run, the grapple, the slide, air counters, the
   sheathed draw, each charge level, each Counter) and tick each one off against the cut. Traversal chained into combat beats either
   alone.
3. **Every move shown whole, the way a player presses it** (FB-1241: "I still dont see Vee's level 3 charged attack"; the take let go
   and never pressed again, so the four-beat chase MISSED after its first cut). A move with timed presses gets each press on the game's
   own cue (`shots/v8_vee_chase.js` reads `Player.elm`), and the take's log must show it reached its end before it's cut in. Each
   level of a charge is its own move, shown as such (FB-1237).
4. **Nothing three times, nothing out of context** (FB-1238: "Clyde dives like 6 times"; FB-1234: the club's dance read as "Vee
   swinging her sword by herself"). Count each move across the whole cut; a take that only makes sense in its room stays out.
5. **Fast combat cuts, and slow long takes for movement** (FB-1239: "I like the speed at which the combat is cut ... but we can also
   take a slow moment, slow as in a longer cut"). Traversal (wall runs, the charged sprint, the grapple, the hook) gets 3 to 5 s takes
   in a non-story place (the Playground, its signs relabelled: `sets.js` `playset`), over the music's quiet bars so the game's sound
   carries them.
6. **No words that explain effects** (FB-1232: "What game trailer has ever described their fx work in their marketing"). The heroes'
   names only; the end card's line says where to play (desktop since FB-747, until the mobile pass) and nothing is invented: every
   number from `git log`.

## The ending

7. **The last shot flows into the card** (FB-1240: "the star doesn't transition as well to the ending as I'd like"; the evolution
   trailer's "transition of star into drop is BEAUTIFUL!"). No dead hold after the climax, no hero standing still, no card from
   nowhere. v5's answer: the Star's white, the wide reveal with the debris in the air, the lights going out (`edit.py` `lights_out`,
   down to video black, 16, the card's own black), the cursor alone for a beat, the wordmark on the music's last hit.

## Checking it (before the user sees it)

8. **Frame by frame, the base footage and the final** (FB-1233: "not sped forward in places nearly as much as you thought it did. You
   need to review the base footage and gameplay much more critically, frame by frame"). A sheet of every take (`v5/sheet.py`) before
   it's cut in; the final's stills scanned (160x90 luma under 3 for 0.3 s or more: only the cards may hold); every claim in a report
   checked against the file.
9. **Sound by measurement** (FB-1235: "Audio cuts out during mass parry"). A sped take keeps its sound (`edit.py`: atempo, the pitch
   kept); -14 LUFS, true peak under -1 dBTP (`ebur128=peak=true`; the limiter at -1.5 dBFS); a spectrogram under the frame strip at
   the climax and the ending; the user's ears judge the rest.
10. **Record only from main, at 4K, one take at a time** (`snap.mjs`, `v5/record.mjs`); re-record a weak take, never cover it in the
    edit; a dry run (`drybatch.mjs`) before every new take.
