---
paths:
  - "js/audio.js"
  - "js/music.js"
  - "dev/lab/sound.js"
---

# Working on sound and music

- You can't hear it: measure it. `node dev/lab/report.mjs sound "Sound.parry({})"` gives loudness in LUFS (and on a phone
  model), the start at 1 ms (a click, then the build), energy by band and a spectrogram. Compare before and after.
- Alone isn't enough: whether it reads in a fight and on a phone is `node dev/lab/report.mjs mask "hit;;parry"` (its margin over a
  busy fight, per band) and `... sheet` (every sound, classic beside new). docs/guide/testing.md, "Can you hear it".
- A unique sound per action (`Sound.say(action)`, the `SFX` registry `[classic, new]`), all synthesized, no recordings (rule 9).
- A sound that fires many times a second goes in `HOT` (cached), or it chokes the audio thread (CS-183).
- Change one thing at a time and offer options: 67 sounds changed at once were reverted the same day.
