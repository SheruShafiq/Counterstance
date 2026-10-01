# The trailer (dev only, not shipped)

A 60-second gameplay trailer for LinkedIn, X and Reddit, cut from footage recorded straight out of the game. First made 2026-10-02 (board card CS-139).

**Everything in it is real gameplay**, driven by scripted input the way a player would press it: the parries, the Wall, the strings, the Counters. The only help is the harness's auto-parry (every blow read on time), a few composed camera angles (the cold open), and the Thunderclap's map points placed by script instead of by mouse.

## How it works

1. **Record** a shot: `node capture.mjs shots/<shot>.js` → `out/raw/<shot>.mp4` + `.wav`.
   - The game runs headless in Chromium at 1920×1080 on the GPU, stepped on a fake clock at 60 fps (`lib.js`), so every frame is perfect however long it takes to draw.
   - Its own WebAudio graph renders into an `OfflineAudioContext` that is suspended at every frame, so each frame's sounds land exactly on that frame (the parry ring, the rain, the duck, everything as the game mixes it). The streak's drum pulse is switched off so it doesn't fight the music.
   - The fixed HUD (health, score, Weight, ability) is masked; world text, damage numbers, the parry streak and the letterbox stay. Tutorial prompts, wave cards and the Arcade's tally are off.
   - A shot file sets `pre` (seconds simulated before recording), `dur`, `setup()` and `each(k, t)` (inputs by recording time; `timeline([[t, 'tap'|'down'|'up'|fn, code]])`).
2. **Music:** `node render_music.mjs` renders `music_trailer.js` through the game's synth orchestra (`js/music.js`, patched in memory only) → `out/music.wav`. 120 BPM in D minor; the structure is in the file's header.
3. **Cut:** `python edit.py` → `out/counterstance_trailer.mp4`. The cut list is at the top of `edit.py`, in timeline seconds on the music's beat grid; cards and labels use the game's fonts (in `fonts/`, OFL, from Google Fonts: Shippori Mincho B1 ExtraBold, Anton, Chivo Mono).

Helpers: `run.sh shot1 shot2 ...` records several and makes contact sheets; `sheet.py clip.mp4 out.jpg t0 t1 step` makes a contact sheet; `lum.py clip.mp4` lists impact frames (for cutting on them).

## Setup (one machine)

- The dev server: `python3 dev/serve.py 8767` from the repo root.
- Playwright (Node) with its Chromium; point `PLAYWRIGHT_DIR` at the `node_modules` holding it.
- A full ffmpeg (`FFMPEG`); `pip install imageio-ffmpeg` ships one. Python with `numpy soundfile pillow`.
- `env.sh` (git-ignored) sets these on the machine where it was made.

## Notes

- Recording runs at about 25 frames a second; the whole set of 15 shots records in about 3 minutes, the cut renders in about 4.
- `out/` (recordings and renders, ~1 GB) and `fonts/` are git-ignored; `dev/` never deploys (`.vercelignore`).
- The recorder works round one game bug without fixing it: `Combat.tokens.melee` is a getter since the tuning panel (2026-09-29), and `arcade.js:83` assigns to it, which throws when an Arcade run starts (CS-140).
