# Generated sound layers: the first test (2026-11-09; the program, dev/refs/lanes/2026-11-09-fable-program.md)

Rule 9 since 2026-11-09: a sound may be built on layers we generate or get under a free licence, shaped in code (FB-1252). This folder
is the first try at the pipeline, nothing of it in the game.

**The route that works from a Claude session:** the ElevenLabs connector's sound-effects node (`eleven_text_to_sound_v2`, 0.5 to 30 s),
priced before it runs (`estimate_only`: four takes of one second, 200 credits, about 2 US cents), the take fetched from the URL its run
status returns, then ffmpeg and numpy here. Its guide: one clear sound a prompt, short and concrete, a layer a node.

`el/blade-into-flesh_take1.mp3`: "Sword blade slicing through flesh, sharp wet cut, close-mic, dry, short". Measured:

| | |
|---|---|
| length, format | 1.00 s, MP3 44.1 kHz stereo, -12.2 LUFS, true peak -1.3 dBFS |
| where the cut is | a quiet lead from 71 ms (-32 dBFS), the cut itself at about 0.66 s (-16 dBFS over 400 to 900 ms) |
| what it is made of | nothing under 1 kHz; 38% of its energy from 1 to 4 kHz, 61% from 4 to 12 kHz; centroid 5.1 kHz |

**Read:** a bright, wet slice with no weight and a long lead: as a layer it wants trimming to the cut and our own low end under it (the
hit's thump and sub are already ours). That split is the plan: the material from a generator, the weight, the envelope and the timing
from the game.

**Two things stand in the way of shipping from this route:**
- **The account is on the free plan.** Three of four takes did not start ("Free generations are busy right now"), and the free plan's
  output is not licensed for release without a paid plan (to confirm on the account's own terms before anything ships). The user's call:
  a paid plan, or a local model.
- **A local model on the PC's RTX 4090** (Stable Audio Open and others) would have no queue; its licence is to read before use
  (RESEARCH, "Tooling for the PC", had ruled it out on the old rule 9 alone).

**Not checked:** by ear (sent to the user in chat); more than one take; any other layer; a licence text.
