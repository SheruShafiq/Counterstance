# The first hour's levels, and the parry's punch (2026-11-08)

HQ's targets: the club before 00:17 at -16 LUFS, the fights and the cut at -17, the square and the streets at -28. Captures from the
working tree as the player hears them (`PLAYER=1 DRY=1`, music in); integrated loudness and true peak by ffmpeg's ebur128.

| Take | Before | After | Target |
|---|---|---|---|
| v5_club | -10.3, TP -1.2 (`../2026-11-08_true-peak/`) | -15.8, TP -1.5 | -16 |
| qa_fight | -10.1, TP -1.1 (`../2026-11-08_true-peak/`) | -16.4, TP -1.3 | -17 |
| qa_cut | -10.0, TP -1.5 | -16.1, TP -1.8 | -17 |
| qa_chapel | -30.4 | unchanged | -28 |
| qa_streets | -27.2 | unchanged | -28 |

**The punch** (`python punch.py take.wav take.log`): a light parry's sound through the game's own call every 1.5 s on the club's floor
(`mu_punch_club.js`) and every 3 s in the fight (`mu_punch_fight.js`; QA's fight has no real parries, Vee cuts the wave down first).
The ring's peak in its first 200 ms over the 3 s short-term loudness just before it:

| | Before | After | Gained |
|---|---|---|---|
| The club | 8.3 dB | 11.0 dB | +2.7 dB |
| The fight | 8.1 dB | 12.6 dB | +4.5 dB |

The ring peaks at the ceiling both times; what changed is the music under it. The punch takes' integrated levels count the injected
parries, so read the level from the plain takes above.
