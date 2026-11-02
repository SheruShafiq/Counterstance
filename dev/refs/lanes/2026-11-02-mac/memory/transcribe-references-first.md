---
name: transcribe-references-first
description: when the user sends music references, separate and transcribe them (Demucs + Basic Pitch → MIDI → read-midi) before composing; averages and loudness curves are not studying
metadata:
  type: feedback
---
When the user sends reference tracks for music, get their actual parts first: split them (Demucs) and transcribe each part to notes (Basic Pitch), then read the notes (dev/music/read-midi.mjs). Only then compose.

**Why:** 2026-10-15, after ~15 rounds of takes measured only by loudness, bands, tempo and pitch estimates in full mixes, the user asked "why didnt you transcribe already, why is it occuring to you now... have I been wasting my time sending you tracks...?". The four MIDI scores they sent early taught more than any measurement (Cornfield Chase's real engine, the coloured chords). Measurements say what a track is like; transcriptions say what it plays.

**How to apply:** for any reference, run the separation and transcription before the first note; report what each part plays (rhythm, register, harmony, voicing), not only averages. Also give the user direct control where their ears decide fast (a stem mixer page) instead of guessing balances render by render. See [[music-from-the-world]], [[question-capping-constraints]].
