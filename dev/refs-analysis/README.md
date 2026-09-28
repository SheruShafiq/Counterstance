# Reference analysis tools (not shipped)

These tools measure the user's reference clips and tracks from the raw files, and render the game's own music and sounds offline so the two can be compared. They were first used on 2026-09-28 for "A second look at the user's references" (docs/RESEARCH.md); the charts it produced are in `docs/figures/`.

The reference files themselves are the user's uploads. They are **not stored in the repo** (no rights). Ask the user for them.

## Setup

Python 3.11 with `numpy scipy librosa soundfile pyloudnorm matplotlib pillow`, plus an ffmpeg. `imageio-ffmpeg` ships a static ffmpeg if the machine has none. Point `FFMPEG` at it:

```
python3 -m venv av && av/bin/pip install numpy scipy librosa soundfile pyloudnorm matplotlib pillow imageio-ffmpeg
export FFMPEG=$(av/bin/python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")
```

The two `.mjs` renderers need Playwright's Chromium (it's preinstalled in the cloud sessions; set `PLAYWRIGHT_DIR` to the folder holding `node_modules/playwright` if Node can't find it).

## Video

| Script | What it does |
|---|---|
| `video_stats.py clip.mp4 <fps>` | Every frame at 192×108. It records mean brightness, the 95th-percentile brightness, the near-black and near-white shares, the share of saturated visible colour (`vis`) and its dominant hue, and the frame-to-frame change. It also counts cuts (change above 0.09 and 3× the local median) and flashes (brightness up 0.2 within 2 frames). Writes `clip.mp4.stats.json` and `.cuts.json`. |
| `video_timeline.py clip.mp4 [t0 t1]` | One chart with brightness and cuts, a strip of the mean colour, the sound's loudness and a spectrogram. It extracts the sound itself (22.05 kHz mono, `clip.mp4.wav`). Run `video_stats.py` first. |
| `video_sheet.py clip.mp4 out.png a:b:step [cols] [width]` | A contact sheet of labelled frames (or give a list of times: `t1,t2,...`). 1 fps for an overview, 6 fps around a peak. |

## Music

1. Decode the reference: `ffmpeg -i track.mp3 -ar 44100 -ac 2 -c:a pcm_f32le rage.wav`.
2. Render the game's song exactly as `Music.render` does, in 12 s chunks with a 5 s pre-roll (a whole-song render in one piece takes over 15 minutes): `node render_song.mjs theEnd theEnd.f32`, then `python music_f32_to_wav.py theEnd.f32 theEnd.wav`.
3. `python music_analyse.py rage.wav rage` measures:
   - loudness (ITU BS.1770 via pyloudnorm: integrated, short-term, momentary, loudness range);
   - true peak and crest factor;
   - band shares and mid/side width per band;
   - the harmonic/percussive split, tempo candidates, beats and the groove;
   - the key, and chords per bar;
   - the section boundaries and dropouts.

   It writes `rage.json` and `rage_curves.npz`.
4. Charts:
   - `music_overview.py rage` draws loudness, a spectrogram, brightness, width, percussion and chords;
   - `music_zoom.py rage t0 t1 [mono|side]` draws a note-by-note spectrogram of a stretch;
   - `music_partials.py rage t0 t1 f0 f1` gives a 2.7 Hz-resolution view of sustained notes (for vibrato and ensemble smear);
   - `music_compare.py` compares `rage` and `theEnd` side by side: spectrum, loudness, width, notes, and rhythm maps (every bar by 16th step).

## Sounds

- `node render_sounds.mjs sounds.json` renders each listed game sound offline, through the game's own sound chain. Each entry is `[name, code, seconds]`, for example `["dragonCrash", "Sound.dragonCrash(1)", 7]`.
  - It patches a copy of `js/audio.js` in memory with a `_render` hook beside `_measure`. The repo file is never changed.
  - If `audio.js` changes shape, the script stops and says so.
- `python sfx_table.py fireforce.wav sounds.json` prints a table for each clip: loudness, peak, length, band shares, width, the brightness at the start and the end, and noisiness.
- `python sfx_pairs.py fireforce.wav sounds.json` draws the reference and game pairs side by side. It also prints the loudness each sound loses through a crude small-speaker model: a 4th-order high-pass at 90 Hz for a laptop and 200 Hz for a phone.

Edit the excerpt times inside those two scripts for other references.

## Limits

- Nothing here listens. Tempo comes from a beat tracker, chords from template matching, and instruments are guessed from spectrograms. Confirm anything surprising by ear (docs/TO_TEST.md).
- The cut count depends on the threshold. Treat it as a rate ("1 to 2 cuts a second"), not an exact number.
