# The trailer (dev only, not shipped)

**Version 3 (2026-10-12, the latest):** `edit4.py` → `out/counterstance_trailer_v3.mp4`, cut to `music/A disgusting look.mp3` (decode it to `out/adl.wav`; its grid, the silence at 59.2 s and the last section are in `out/adl_grid.json`). The cut is `cut4.json` (timeline seconds; `B(t)` is a time in the song's last section), the words `text4.json`; every shot is in today's Tombaugh with the classic sounds. Record against a snapshot of `origin/main` with `snap.sh` (so another session's half-done work never lands in a recording), one shot at a time with `batch.sh` (the recorder refuses a second run, and its browser never outlives it). Co-op shots (`SHOT.coop`) link a second page through the game's own Net and step it in lockstep. Note: the page's `requestAnimationFrame` is the recorder's queue, so Playwright's `waitForFunction` (which polls on it) never re-checks: poll from Node instead.

**The gameplay showcase (2026-10-02):** `edit3.py` → `out/counterstance_showcase.mp4`: extreme play in long takes (the `x_*` shots: `x_sky` the 250 m launch and dive, `x_wall` the streak past 100, `x_rush` five burns and the spin, `x_chain` one chain into the Star), no cards, cut to Mechanical Tension.

**Version 2 (2026-10-02, the current one):** `edit2.py` → `out/counterstance_trailer_v2.mp4`, cut to the user's track `music/Mechanical Tension.mp3` (decode it first: `ffmpeg -i "music/Mechanical Tension.mp3" -map 0:a -ar 48000 -ac 2 -c:a pcm_f32le dev/trailer/out/mt.wav`). Every shot is in **Love Town** (`sets.js`: Pluto, Charon, dead neon, no hearts), recorded by the `lt_*`, `run`, `swing`, `dive` and `air` shot files. Helpers for movement shots in `lib.js`: `steer(x, z)` (hold a world direction whatever the camera does), `chase({...})` (a trailer camera behind a moving hero), `operator([bodies], {...})` (a steady camera framing a fight). `cuts.py` reviews every cut from its frames. Version 1 (`edit.py`, the Arcade, synth music from `music_trailer.js`) still builds.

A 60-second gameplay trailer for LinkedIn, X and Reddit, cut from footage recorded straight out of the game. First made 2026-10-02 (board card CS-144; it was a second CS-139 until 2026-10-01).

**Everything in it is real gameplay**, driven by scripted input the way a player would press it: the parries, the Wall, the strings, the Counters. The only help is the harness's auto-parry (every blow read on time), a few composed camera angles (the cold open), and the Thunderclap's map points placed by script instead of by mouse.

**The evolution trailer (2026-10-13):** every iteration of Counterstance, Unity to now; its tools and notes are in
`evolution/` (README there), its shots of this game are `shots/e_*.js`.

**New in the recorder (2026-10-13), all opt-in:** `timescale` (native slow motion, a number or `(t) => scale`; each slowed frame runs one
sim step so it doesn't judder; the WAV is silenced under slowed frames; not in co-op), `masks` (replace the default HUD mask rectangles,
e.g. a narrower top-left one so a long Counter banner like FLAME DANCE isn't clipped), and `customSet(layout)` in `sets.js` (a bespoke
stage in World's own layout format). On Windows: `env.sh` sets `PLAYWRIGHT_DIR`, `FFMPEG`, `CHROME` (an executablePath) and `S`;
`capture.mjs` picks `h264_nvenc` and ANGLE `d3d11` there (`ENC`, `ANGLE` override); `snap.sh` and `run.sh` are still Mac-only.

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
- The recorder used to work round CS-145 (an Arcade run threw at its first wave); the game is fixed (2026-10-01, `Combat.tokens.meleeBonus`), so the workaround is gone.
