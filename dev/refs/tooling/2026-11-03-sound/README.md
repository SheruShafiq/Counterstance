# CLAP likeness and EBU R128 loudness on our rendered sounds (spike, 2026-11-03, CS-050)

HQ's ask (the playthrough lane): "CLAP similarity and FFmpeg ebur128 loudness on the offline renders of our synthesized sounds ... a dev/tools
script that rates a new sound against approved ones; report how it ranks a few known good and bad takes" (RESEARCH.md, "Tooling for the PC").
The tool: `dev/tools/sound-rate.mjs` (render, rate) with `dev/tools/clap-embed.py`.

**Set up on the PC:** a venv at `~/.venvs/clap` (uv, Python 3.12; torch 2.11 cu128, transformers 5.22, librosa, soundfile), LAION's
`laion/larger_clap_general` on the 4090 (downloaded on first use into the Hugging Face cache). FFmpeg 8.1 was already on PATH.

**The known good and bad:** the user's own verdict. On 2026-10-12, "I want all the old sounds back", and 2026-10-13, "SFX pass is rejected"
(BOARD.md §6): the New set is the rejected take, Classic the approved one, for the same actions. Both rendered from 4ea951c0 (the last tree
with both sets, exported, nothing checked out), each `Sound.say(name, {})` through the game's whole chain at 48 kHz, 2 s: 161 New, 151
Classic (ten Classic sounds want a tier or level and throw on `{}`: skipped and named, not fatal).

## How it ranks them

- **Likeness to the sound it replaces** (CLAP cosine, 1 the same): from 0.16 (break_metal) to 1.0; median 0.92. Below 0.95 (82 of 161) the
  New take really is a different sound; above, it's Classic's with a level or a send changed.
- **Family** (the mean likeness to its 3 nearest approved sounds, itself and the one it replaces left out): on the 82 that differ, the
  approved Classic take scores higher than the rejected New one in **71 (87%)**, by a median 0.086. Worst New takes against the family:
  swordFlick 0.73 (Classic 0.99), dragonDive 0.73 (0.99), podHiss 0.74 (0.98), plummetStart 0.71 (0.94), break_metal 0.73 (0.95),
  doubleJump 0.78 (0.99). New beats Classic on four: break_stone, blastFar, pFlick, pChop.
- **Loudness** (ebur128): the momentary max and true peak per sound, and the trim to match the sound replaced (rule 9's level trim): the
  rejected takes were mostly quieter (25 of 82 louder; median +1.8 dB to match), some far: swing +23.6 dB, parryRound +12.5, dragonDive +11.1.
  Classic's own dash, lightning and blast reach a true peak of 0.0 to +0.3 dBTP.

`pair.cjs` here reproduces the numbers from `rate_new.json` and `rate_classic.json`.

## What it means, and what it doesn't

The family score is partly circular: Classic was built as one kit, so "like the approved family" partly means "made the way Classic was
made". It agreeing with the user 87% of the time says it can tell a sound that left the family; it can't say a new sound is better, and
a deliberately new sound (a new hero's kit) should score low and be fine. The likeness and the trim are the useful numbers: a replacement
below about 0.5 is a different sound (worth hearing beside the old one), and the trim is the level correction to start from.
Short sounds' integrated LUFS is gated; the momentary max is the steadier figure for a hit.

Usage: `node dev/tools/sound-rate.mjs render "parryRound;;hit" --out dir`, then
`node dev/tools/sound-rate.mjs rate dir/parryRound.wav --approved <approved dir> [--replaces old.wav]`.
