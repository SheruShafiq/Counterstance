# Judgement (Kensuke Ushio, Devilman Crybaby), read for Hal's fight (CS-020, 2026-10-29)

Read for how Ushio builds, before scoring Hal's four phases (Day 2, 18:17). Source `dev/refs/music/devilman/21-judgement.mp3` (1:45);
separated with Demucs (`dev/refs/music/separated/htdemucs/21-judgement/`), transcribed with Basic Pitch (the `.mid` here), read with
`read-riff.py` and `timeline.py` on the mix and each stem. Night Hawk (`31-night-hawk.mp3`) measured beside it with `timeline.py`.

- **130 BPM, B minor; a 2-beat ostinato** (the "other" stem: an 8th-note arpeggio on B, D, F#, 8.3 onsets a second) held for 40 s,
  rising about 7 dB and slightly brighter, with **no new notes**: the build is the same figure, louder.
- **At the top (0:40) the ostinato stops** (8.3 onsets/s to 1.1) into held chords, the brightness doubles (336 to 1031 Hz) and the
  2-6 kHz band goes from 1% to 14%: **the step up is the top opening, not more notes.**
- **The new voice at the top sits a semitone off the harmony:** F, Bb and C against the B-minor triad (the vocals stem, +40 dB at 0:40).
- **The bass rocks the fifth against its semitone** (F# and G) under the B the whole way. At 1:30 the ostinato returns, at 1:40 a cut.
- **Night Hawk** steps up by **the sub arriving**: 0% of the energy under 60 Hz to 70% between 0:00 and 0:30, under a pedal on A
  against Bb (and its tritone, Eb).

Used in `dev/music/hal-score.mjs`: phase 2 the sub arriving (the 808 rocking B against C under the E), phase 3 the top opening (the hook's
arp an octave up, the violins on F6 and C6 against the E minor), phase 4 the wall (doom in half time, the tremolo celli on E F B C).
