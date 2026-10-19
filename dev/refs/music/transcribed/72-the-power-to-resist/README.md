# "The Power to Resist": the first 22 seconds, read note by note (2026-10-19, FB-1015, CS-020)

The user, 2026-10-19: "another music track i found for the game to take inspiration from, only uptill the 0:22 mark though".
The file came without tags (a YouTube rip, 141 s); its source is not known yet, so none is guessed here.

- Audio: `dev/refs/music/72-the-power-to-resist.mp3` (whole, as sent), `72-the-power-to-resist_0-22.mp3` (the excerpt the user
  means), `72-the-power-to-resist.json` (`analyze-audio.py`, the whole track).
- Stems (Demucs htdemucs, the excerpt): `dev/refs/music/separated/htdemucs/72-the-power-to-resist_0-22/`.
- Notes (Basic Pitch): `bass_basic_pitch.mid`, `other_basic_pitch.mid`, `vocals_basic_pitch.mid` here.
- Spectrograms, the 6-beat cycles drawn in white and the beats in cyan: `spectrogram_0-12s.png`, `spectrogram_12-32s.png` (the second
  runs to 0:32 to show what comes after the cut; that part was separated in a scratch copy, not kept: the whole track is here).
- The readout below comes from `dev/music/read-riff.py` (written for this track), then checked by hand against the spectrograms.
  How much to trust it: everything is measured, nothing heard. Pitches in a distorted guitar are approximate (distortion makes
  harmonics of its own); the drum map comes from bands of one stem, so the kick's click and the guitars leak into the snare's band.

## The facts

- **Tempo 104.3 BPM**, a sixteenth 144 ms. The beat tracker's other candidate (136) is the dotted-eighth syncopation, not the tempo.
- **The riff is 6 beats long** (3.45 s): bass and guitars repeat after 6 and 12 beats (level 0.72 and 0.49, pitches 0.62 and
  0.74), not after 4 or 8. The snare lands on beats 2, 4 and 6, so it is heard as rock in 4 with half a bar too many: the riff
  comes round early. The first downbeat is at 0:00.44, and the full riff's at 0:07.34.
- **Key: a C pedal in C Phrygian** (C Db Eb F G Ab Bb: F minor's notes with C as the centre). Held time in the guitars: C 16.5 s,
  Db 4.5, Ab 3.8, G 3.3, F 2.1, Eb 2.1, Bb 1.8. So the first 22 s sit on F minor's dominant, and the track resolves to F minor at
  0:22.8, just after the cut.
- **The devil's interval is there, as a neighbour.** In the intro the guitar circles C with every semitone neighbour of the power
  chord's notes: B–C–Db, Eb–E–F, F#–G–Ab (pitch-tracked, approximate). F# against C is the tritone; it always moves to G. In the
  riff the colour is the Phrygian semitone C–Db, the same rub as devil 1's E–F.

## The 22 s, in order

| When | What |
|---|---|
| 0:00.00–0:00.44 | silence |
| 0:00.44–0:07.34 | **one guitar alone, in mono** (side/mid 0.06), ringing chords, not muted, through two 6-beat cycles. It stops dead three times: from −20 dB to digital silence in 60–80 ms, with no tail (at 1.2–1.5, 3.0–3.8 and 4.7–5.0 s). Each phrase plays the riff's shape (1.5 beats, a sixteenth's rest, 2.75 beats, then 1.25 beats of nothing) |
| 0:05.9–0:07.3 | a tom fill; the bass's first notes (Ab, Db) as a pickup at 6.0–6.4; the guitar silent from 6.5 |
| **0:07.34** | **everything at once:** kick, snare, distorted bass, and the guitars doubled and panned hard left and right (side/mid 0.06 → 0.74, L/R correlation 0.99 → 0.29). The drop is width, not loudness: the mix rises only 3 dB |
| 0:07.34–0:21.14 | the riff four times, identical, flat within about 2 dB; nothing joins after 0:07.34 |
| 0:21.14 | the fifth cycle breaks after a beat: a **tom roll down the kit in sixteenth-note sextuplets** (97 ms per hit, high to low), guitars and bass silent, 1.7 s. **The user's 0:22 falls inside this roll** |
| 0:22.84 (after the cut) | F minor arrives (below) |

## The riff, on a 6-beat grid (24 sixteenths from each downbeat; `|` marks the beats)

**Guitars** (power chords, palm-muted sixteenths, the low C at C2: drop-C tuning or a down-tuned seven-string):

    guitars  C  C  C  C |C  C  C  C |C  C  Db C |C  C  Eb C |Ab -  Db Db|-  -  Eb -    (Eb in cycles 1 and 3, F in 2 and 4)
    on top   C6 .  .  . |C6 .  .  . |C6 .  .  . |C6 .  .  . |C6 .  .  . |C6 .  F4 .

Four beats of C with a Db stab on the "and" of beat 3 and an Eb stab on the "and" of 4; then Ab on beat 5, Db on its "and",
and Eb (cycles 1 and 3) or F (cycles 2 and 4) on the "and" of 6, with Bb above; back to C on the downbeat. Roots C, Ab, Db,
Eb/F: i, bVI, bII, bIII/iv in C Phrygian. Every move away from C lands on an off-beat.

**A high C on every beat over all of it** (C6, the strongest pitch at steps 0, 4, 8, 12, 16, 20; alone at 16 and 20, over the Ab
and Db chords, so it is its own voice, not a harmonic): an inverted pedal. Against the Db chord it is a major seventh, the
semitone again, two octaves apart.

**The bass** (distorted, mono, 6 dB under the guitars) doubles only the C: steps 0–17, a rest at step 6, then **silent through
the turnaround** (steps 18–23). It comes back on the downbeat, so every return to C lands with the bass.

    bass level per sixteenth (# loud, + present, blank silent), downbeats 7.34, 10.79, 14.24, 17.69:
    +###|#+ +|##++|+##+|#+  |   .
    +###|#.  |.#+#|+#++|++  |
    +###|#+ .|##++|+##+|##  |   .
    +###|++  |+++#|#+++|##. |

**The drums** (folded over the four cycles: X in 3 or 4 of them, x in 2):

    kick   X..X|...x|...X|....|..xX|..x.
    snare  X..X|X...|....|X..X|....|X...
    hat    X...|X...|X...|X..X|x.x.|X.X.

Firm in every cycle: the snare on beats 2, 4 and 6; the kick on 1 and on the last sixteenth of beat 1 and of beat 3; a hat or
cymbal on every beat. The kick in beats 5–6 changes every cycle (it doubles the guitars' turnaround). The snare row's X on
1 and on the last sixteenth of 1 is the kick's click leaking into the band. Per cycle:

    7.34   kick x..X|...o|x..X|....|..X.|..x.  snare x..x|X..o|o..o|x..X|..o.|X.o.
    10.79  kick x..X|....|..Xx|....|..xx|..X.  snare X..x|X..X|...o|X..X|..oo|X.o.
    14.24  kick x..X|...x|o..X|....|x..X|....  snare x..x|X..o|o..o|Xo.x|oX.o|X.XX
    17.69  kick x..X|...x|o..X|....|...x|o...  snare X..X|X..o|ox..|X...|x..o|X...

## Levels and sound (the excerpt)

- **Loudness:** the mix −12.7 LUFS (range 6.5 LU, peak −0.1 dBFS: a loud modern master); guitars −16.1, drums −17.1, bass −23.0;
  the "vocals" stem −30.4 holds only two short accents (9.3 s and 11.0–11.7 s, a squeal or an effect); **no voice**. The guitars
  and drums lead together, the bass sits 6–7 dB under (in Buddy, Ryo the drums and bass are level and lead).
- **Bands:** 3.5% under 60 Hz, 62% at 60–250, 26% at 250–2k, 7.4% at 2–6k, 0.9% above; brightness median 2.3 kHz. The weight is
  the guitars' and bass's body, not a sub (Ushio's tracks put about a third under 60 Hz).
- **Sound design:** modern metal (metalcore or djent): down-tuned distorted guitars, double-tracked and wide; a distorted bass;
  a tight, close kit with toms for the fills. **Bone dry and hard-gated:** no reverb tail at any stop. No orchestra, choir, pad or
  synth lead shows in the first 22 s; the high C may be a synth or a guitar, which the separation can't tell apart.

## What comes after 0:22 (only to say why the user cut there)

From 0:22.84 the guitars stop chugging and ring **held chords under an F held on top**: F, Ab, Bb, Db, C, F (i–III–iv–VI–V–i in F
minor), a chord every two beats, the snare on every beat. Louder (guitars +6 dB, bass +5) and brighter (the guitars' centre of
brightness 1.4 → 2.5 kHz). The dominant pedal resolves and the riff turns into a chord progression with a melody note over it:
the anthem. The cut keeps the riff and the tension and leaves the arrival. That is a reading of where the cut falls, not the
user's words.
