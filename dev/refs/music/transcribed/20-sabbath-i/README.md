# Sabbath I (Kensuke Ushio, Devilman Crybaby), read for the club's music (CS-035, 2026-10-28)

Devilman Crybaby's club is the sabbath, so its cue is the reference for Counterstance's club (the storyboard: "The party is already
wild ... the music unbelievably loud"; the user, FB-765: "Devil man cry baby vibe is roughly wht I want for this game"). Source:
`dev/refs/music/devilman/20-sabbath-i.mp3` (4:48; the official "kensuke ushio - Topic" upload, RESEARCH "Devilman Crybaby's score,
measured"). Separated with Demucs (`dev/refs/music/separated/htdemucs/20-sabbath-i/`), transcribed with Basic Pitch (the `.mid` here), read
with `dev/music/read-riff.py --from 20 --to 60` and `dev/music/timeline.py` on the mix and each stem.

What it does (Basic Pitch reads the dark sub synths poorly: the pitch classes come from the stems' chroma over time, which agree):
- **135 BPM, a 16-beat cycle.** The kick gallops: on the beat, the "and" and the "a" (`X.XX` every beat); a clap-like hit and a tick on every
  beat (the snare and hat bands both read `X...`). No backbeat: everything on the quarter, the gallop under it.
- **One pedal, F, squeezed by its semitones.** The bass and the low lead circle F with E, F# and G (and Ab): the cluster round a note RESEARCH
  found across Ushio's score. Chroma bar by bar: F, A and Ab in every bar, the third rubbing major against minor; harmony change rate 0.
- **A big stab every four bars** (the "other" stem: loud on the cycle's first beats, decaying over the four bars, a pickup into the next).
- **Dark and relentless:** 43% of the energy under 60 Hz, 45% at 60–250 Hz, 0.8% over 2 kHz; the level flat within 1 dB for minutes; the
  brightness creeping up from 92 to 200 Hz median over four minutes (a filter opening very slowly).
- **One break**, 1:50–2:20: the sub leaves (sub 53% → 0%), the mids carry it; then everything back, and the stabs now **a semitone above the
  pedal** (F# with C# and Bb over the F): the grind as the climax. At 4:10 it returns to the opening.

How the club's music uses it (`dev/music/club-score.mjs`, on devil 1's grid, 124 in E): the gallop, the E pedal squeezed by F and D#, the
stab every four bars rubbing G against G# (the sabbath's F A Ab a semitone down), nothing bright but devil 1's hook on top; the semitone as
the floor of the horror part (E against F).
