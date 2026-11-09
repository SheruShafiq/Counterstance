# The dive's level (2026-11-09, the music lane)

HQ, 2026-11-09, on the user's "Dont wait on any decisions from me, all go ahead! Think each call thoroughly and make a decision!": the
dive from -9.4 to about -13 LUFS, still the first hour's loudest moment, off the limiter that "flattens exactly the Shepard rise and the
fire bursts that should hit"; trimmed at the source (js/introsound.js, `IntroSound.DIVE`), the shape kept.

Takes: `dev/trailer/shots/mu_dive.js` (v5_descent with the dive's events logged), `PLAYER=1 DRY=1 node dev/trailer/capture.mjs`,
14 s from the top of the dive through the glass and the swoop. The take's audio starts at the log's 0 (the events sit 0.07 s after the
logged frame).

| | before (main) | after (DIVE 0.57) |
|---|---|---|
| integrated | -9.0 LUFS | -12.9 LUFS |
| true peak | -1.6 dBTP | -1.7 dBTP |
| LRA | 8.5 LU | 8.9 LU |
| the three bursts over the 0.5 s before them (50 ms RMS, `shape2.py`) | 3.9, 2.2, 3.8 dB | 7.8, 6.1, 7.1 dB |
| the glass over the 0.5 s before it | 22.8 dB | 21.0 dB |
| the rise, momentary at 1, 5, 7, 9, 13 s | -7.7, -8.7, -21.5, -15.5, -8.7 | -11.2, -13.1, -24.4, -19.1, -13.0 |

`dive_before_after.png`: before over after, the spectrogram (log frequency); the ticks at the top mark the bursts (cyan) and the glass
(green). Each burst is the bright low block under its tick.

- The trim is 4.9 dB at the source; the take came down 3.9 LU (the master's compressor gives some back). The bursts gained 3.3 to 3.9 dB
  over the air around them: at -9 the limiter held them down with the air. The glass, after a quiet stretch, was not held, and stays
  about where it was.
- The title's voice (its Shepard flight, title.js on its own context) is not in these takes: the shot starts the prologue directly. In
  play it carries on from the title under the dive, through its own limiter, not the game's.
- The street, the bed, the hearts and the music box are untouched (the landing's arrival is the dive's, and comes down with it).
