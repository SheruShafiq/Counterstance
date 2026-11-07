# The trailer (dev only, not shipped)

**Before the next trailer, read `LESSONS.md`** (2026-11-07: v5 approved, "10/10! ... Make sure you learn from this experience so that
we don't have to repeat the same feedback again on the next trailer"): every rule v5's six passes taught, with the user's words.

**Version 5 (2026-11-06, approved 2026-11-07 at 5e3adb87; the plan, the review and the music in `v5/NOTES.md`):** recorded on any machine against a snapshot
of origin/main (`node snap.mjs`: a `git archive` in `~/.cs-trailer/snap` served on :8767; `snap.sh` was the Mac's and made a worktree,
which the git door refuses; `snap.mjs --tools` re-copies lib.js and sets.js after an edit). The recorder now plays the live site's own
defaults (`?shared`: js/defaults.js, the town's light, the parry's glow, the fov), keeps its clean profile (hints, rain and the stand-in
off: the `_m5` mark), and `SHOT.notes: false` keeps the HUD but not its passing notes; `told` marks the once-a-session lines as said.
**Dry runs anywhere:** `node drybatch.mjs [--every 15] shot1 shot2 ...` (a sheet each, `out/dry/<shot>.jpg`, one line per take with its
errors; `drysheet.py` makes the sheet). **The cut:** `v5/score.py` builds the music from the game's own files on devil 1's grid
(`v5/score.json`, bars), `v5/cards.mjs` draws the labels and the end card in the game's fonts (`v5/words.json`: every word), `v5/keys.py`
types its keys, `v5/edit.py` cuts `v5/cut.json` (shots on bars, impact frames on bars, each take's own sound under the music, -14 LUFS).
**Learned:** never a one-letter global in a take (`R` is the renderer, `A` the animations; `P`, `Q`, `E`, `K` are the game's too: a take
that named an enemy `R` drew black frames); Love Town's pads no longer fire and `Level` is gone, so v5 shoots in the real places
(`town(place, ...)`), the Arcade's rooftop (`arena()`) and the story's own starts (`Campaign.start`).
**At 4K (2026-11-06, the p(doom) video's lesson: `v5/NOTES.md` §7):** `SCALE=2 node capture.mjs ...` records a true 3840×2160 frame
through the game's own settings (the Ultra preset at its 2160p resolution on a 2× page; the HUD drawn at 2×; the layout still
1920×1080; nvenc at 160 Mbit/s) and logs the frame's real size (`frame {...}`); `node v5/record.mjs [takes]` records the cut's takes
one after another at 4K into `out/v5/raw`; `v5/cards.mjs` draws at 2× too; `v5/edit.py` cuts a 4K master and a 1080p copy scaled from
it (lanczos, supersampled) for the feeds, x264 with aq-mode 3 for the dark frames. A take's blow must be in reach (a ronin's slash
fell short at 2.6 m; 1.9 m lands) and, in co-op, its attackers held on their marks through the link's 3 s pre-roll (`v5_coop`).

**Version 3 (2026-10-12, rejected: unfinished story footage, a made-up clock):** `edit4.py` → `out/counterstance_trailer_v3.mp4`, cut to `music/A disgusting look.mp3` (decode it to `out/adl.wav`; its grid and the last section are in `out/adl_grid.json`; that file's `mute` is v3's own invention: the song has no silence at 59.2 s, only a one-bar drum drop, 59.19-61.47). The cut is `cut4.json` (timeline seconds; `B(t)` is a time in the song's last section), the words `text4.json`; every shot is in today's Tombaugh with the classic sounds. Record against a snapshot of `origin/main` with `snap.sh` (so another session's half-done work never lands in a recording), one shot at a time with `batch.sh` (the recorder refuses a second run, and its browser never outlives it). Co-op shots (`SHOT.coop`) link a second page through the game's own Net and step it in lockstep. Note: the page's `requestAnimationFrame` is the recorder's queue, so Playwright's `waitForFunction` (which polls on it) never re-checks: poll from Node instead.

**The gameplay showcase (2026-10-02):** `edit3.py` → `out/counterstance_showcase.mp4`: extreme play in long takes (the `x_*` shots: `x_sky` the 250 m launch and dive, `x_wall` the streak past 100, `x_rush` five burns and the spin, `x_chain` one chain into the Star), no cards, cut to Mechanical Tension.

**Version 2 (2026-10-02):** `edit2.py` → `out/counterstance_trailer_v2.mp4`, cut to the user's track `music/Mechanical Tension.mp3` (decode it first: `ffmpeg -i "music/Mechanical Tension.mp3" -map 0:a -ar 48000 -ac 2 -c:a pcm_f32le dev/trailer/out/mt.wav`). Every shot is in **Love Town** (`sets.js`: Pluto, Charon, dead neon, no hearts), recorded by the `lt_*`, `run`, `swing`, `dive` and `air` shot files. Helpers for movement shots in `lib.js`: `steer(x, z)` (hold a world direction whatever the camera does), `chase({...})` (a trailer camera behind a moving hero), `operator([bodies], {...})` (a steady camera framing a fight). `cuts.py` reviews every cut from its frames. Version 1 (`edit.py`, the Arcade, synth music from `music_trailer.js`) still builds.

A 60-second gameplay trailer for LinkedIn, X and Reddit, cut from footage recorded straight out of the game. First made 2026-10-02 (board card CS-144; it was a second CS-139 until 2026-10-01).

**Everything in it is real gameplay**, driven by scripted input the way a player would press it: the parries, the Wall, the strings, the Counters. The only help is the harness's auto-parry (every blow read on time), a few composed camera angles (the cold open), and the Thunderclap's map points placed by script instead of by mouse.

**The evolution trailer (2026-10-13):** every iteration of Counterstance, Unity to now; approved 2026-10-13 ("Good work"), published to social media that night (FB-715); its tools and notes are in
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

## Version 4's tools (2026-10-13, Claude's session; the cut went unused, the evolution trailer was picked)

`edit5.py` + `cut5.json` + `text5.json` → `out/counterstance_trailer_v4.mp4` (a rough cut exists, words never added). Ten takes, `shots/v4_*.js`,
all on the game's own camera with the HUD on (the user, 2026-10-13: "I prefer having shots from the actual gameplay camera").

- **A trailer-only set, `night()` / `nightAt(x, z, yaw, hero)`** (`sets.js`): Love Town's solid roofs (nothing crumbles under a fight; v3's
  spaceport and strip did), no words on any sign, a 180 m wall along the boulevard for wall runs, the roof across the alley 20 m longer, and
  the implant HUD's PLAYGROUND / THE SQUARE label reading PLUTO / NIGHT. `shots/v4_scout.js` takes stills of every station from where a take
  would be filmed: look at a set before writing takes for it.
- **Dry runs: `bash dry.sh <shot> [every]`** runs a take without recording it (`DRY=1`: no video, the log, a still every N frames) and makes
  one contact sheet, `out/dry/<shot>.jpg`; `python drylog.py <shot> [nth]` prints its log. About 10 s for a solo take: tune a script here,
  record once. (`STILLS=n` also works on a real recording.)
- **`SHOT.rate(t)`**: the recorder's clock slowed per recorded frame, on both co-op pages at once (the guest gets the host's rate); `sm01(x)`
  is a smoothstep for ramps; `window.__gt` is game seconds. It can judder below ~0.5 (a 120 Hz step every other frame): for solo shots prefer
  the evolution session's `timescale`, which fixes that; `rate` is the one that works in co-op.
- **`look(target, k, dy)`**: the player's mouse, turning the game's camera (yaw and pitch) onto a point or an enemy a share `k` a frame.
- **`check5.py <mp4>`**: flashes (a frame >20% brighter that falls back within 0.5 s; at most 3 in any second) and LUFS, true peak, LRA.
- **The song, `A disgusting look`**: beats at 2.043 + 0.5714 n s, the downbeat every 4th (phase checked per section by the kick's energy).
  v4's cut: the song to the downbeat at 79.757 (the end of an 8-bar phrase), then from its 2-bar build at 162.043 to the end (v3's join cut
  beat 2 into a downbeat). The biggest hit is 180.33, the last chord 182.6 (the loudest moment), gone by ~188.6: an end card has to sit on
  the chord, not after it.

**Learned the hard way (each cost a re-run):**
- Clyde aims along the render camera (`Gun.aimRay`, `Heavy.hookTarget`): under a composed `Cam.cine` his shots and the meathook go where
  that camera looks. On the game camera, aim him with `look()`; it takes effect the frame after (the camera updates in the tick).
- Vee: an attack in the air at an enemy in the air 3 m or more away is the wheel, not the next air cut (keep the launched one close; no
  dancers nearby, they leap). A charged jump is cancelled while she's guarding, so in a crowd it rarely charges.
- Clyde needs shells to move in the air (an empty gun is a grounded man): top up `Player.gun.ammo` before a climb.
- The game camera's easing and the ink frames run on the slowed clock: raise `k` for a camera that must keep up in slow motion, and start a
  slowdown after an impact's ink frames, or the white holds.
- On a wall run along a wall to his right, Clyde's camera is squeezed against the wall: swing the mouse to the open side.
- ffmpeg speed-ups: put `-t <source span>` before `-i` and `-t <part length>` after it (edit4 had only the one after: a sped part ran long).
- In a shot file, a `//` comment swallowed the `},` after it (AGENTS' "never put code after a //" bites here too): `node --check` the shot.

