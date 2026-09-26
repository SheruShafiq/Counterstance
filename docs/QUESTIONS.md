# Counterstance: open questions

Everything not yet decided, after the answers of 2026-09-25. Answered questions have moved into `GDD.md`. Numbering restarts here.

## Still to decide
1. **Split screen:** parked. Co-op is online only for now.
2. **The Counter list:** how several chargeable Counters relate to the tiers and to stored parries (its own session, after lore).

## Progression (its own session)
8. What unlocks over the game: which movement, which systems, in what order?
9. The currency or system that unlocks things: collectibles, secrets, challenges, records?
10. Stats: which ones, and how do they grow without becoming a gear treadmill?
11. What secret rooms give ("bonuses or powers").

## Lore session (parked until then)
12. Tone: grounded revenge like Sifu, or an anime shōnen epic?
13. Setting and era (katanas, rifles and fire magic in a burning city right now).
14. Who the two heroes are to each other; which one is ranged and which is melee.
15. Their names, looks and colours.
16. The villain.
17. Why the city is trying to kill them.
18. Magic: whether it exists, and its rules.
19. The word for stored parries (replacing "debt" and "answer").
20. The Counter tier names and the ladder.
21. Enemy identities: human, supernatural or both, and new types.
22. Bosses, including whether Kagerō stays.
23. The levels: how many, and where. The club is settled.
24. Whether Night One is in the game.
25. How the story is told: short in-engine scenes, text only.
26. The ending and the credits.

## The last Counter and its songs (raised by the user, 2026-09-25; LORE.md)
27. **Answered 2026-09-25:** there are no rights to the two songs, so they are references only. Two original pieces with the same shape are in `js/music.js`: **Vow** (for "I'll never stop loving you") and **The End** (for "Absolute Rage").
28. **Answered 2026-09-25** (LORE 22–24): the finale is semi-scripted (auto-parried barrage, then a hard prompt, then a hold for the length of "Absolute Rage"). Every suit runs on a mini black hole. The wife survives canonically, though either works. The credits show the flight to Earth.
32. **Answered 2026-09-25:** letting go while the hold is still prompting overloads the reactor, and the survivor dies.
33. **The exact timings** (when the strike lands against the song) will be worked out later (the user).

## Co-op (raised in the pass 3 review, 2026-09-26)
34. **Should both of you going down end an Arcade run?** Now it restarts the wave with the score kept (like the solo "Retry wave"), so a run never ends. A run that ends would make the best score mean more.
35. **Should friendly fire hit harder, or stay a sting?** Now it's half damage and a shove, with no streak or Weight lost.

## Settled in the GDD, but held back from building (2026-09-26)
36. **No glints (GDD 4.2).** The game still flashes a glint before every blow (and the Arcade's BLACKOUT wave is built on reading them). Taking them out changes how every fight reads, so it waits for you. It's a one-line switch once enemies' wind-ups and sounds carry the read. Parry-only blows already work without a glint.
37. **Enemies guard basic attacks (GDD 8).** Mashing gets deflected and countered. This reshapes the combo you have notes on, so it waits for those notes.
38. **The ability menu (GDD 6.3).** Its shape is settled but the list is OPEN, and E is the Counter in the build while GDD 7 lists Q (Q is the co-op mend now).

## Found in testing (no decision needed now)
- Enemies per room, bosses per level, the total number of abilities, the game's length.

## Sheathing and carrying the sword (raised by the user, 2026-09-25)

- **The idea:** sheathe the sword out of combat (or hang it on the back) and draw it to fight.
- **Why it's interesting:** every fight could open with a draw-cut (iai), which suits Counterstance and Demon Slayer, and walking and running sheathed frees both arms for more stylised running.
- **What it touches:**
  - Can you parry while sheathed? One answer: the parry *is* a draw, a sheathed parry is an iai deflect, and it would look spectacular.
  - When does it re-sheathe: on a timer after the last threat, or on a button?
  - Does the Wall carry you while sheathed?
- **Waiting on:** the user's call, and the Demon Slayer reference clips.
