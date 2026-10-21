# Jhanzou's Combat Gods: the north star (the user, 2026-10-17)

The user, 2026-10-17, early morning: "I have one of the most valuable set of references to learn from and if our game and look feel and
sound anything like those references, I'll die a happy man ... When we continue I want these references studied endlessly in hopes that
our characters and look, move, feel and sound anything like them."

| file | what | length |
|---|---|---|
| `combat-gods-2019.mp4` | Combat gods (2019, 56 M views), https://www.youtube.com/watch?v=d_qGO4GrbQM | 6:08 |
| `combat-gods-ii-2022.mp4` | Combat gods II (UNCENSORED) (2022, 13.6 M views), https://www.youtube.com/watch?v=axyvgpBNkpg | 14:24 |
| `combat-gods-remake-2026.mp4` | Combat gods REMAKE (2026-10-16), https://www.youtube.com/watch?v=X2Cv8DbygpA | 8:00 |

Kept here the same pass they were named (AGENTS §4: references above all), through Git LFS.

**Studied 2026-10-17, then frame by frame the same evening (part 8 of the section):** `docs/RESEARCH.md`, "Jhanzou's Combat Gods, the north star" (what they are, the six readings, the sixteen
standards). They are hand-drawn 2D (rough pencil, then clean-up), the Remake the 2019 film redrawn; the 2019 description lists the
sakuga cuts the choreography was copied from.

| here | what |
|---|---|
| `descriptions.txt` | the three YouTube descriptions (music, the "copied scenes" and their animators) |
| `sheets/` | every second frame of every fight: 297 sheets of 8 x 6, labelled `m:ss+ff`, named `<film>_<nn>-<sequence>_<start>.jpg` |
| `sheets/overview/` | one frame a second of each whole film, the map |
| `keys/` | full-size key frames named by their timestamp; `*_every-frame.jpg`, every frame of a heavy-blow cycle and a light string, and since 2026-10-22 every moment where a blow is stopped by a body or a blade held still (28 strips, `<film>_<time>_<beat>_every-frame.jpg`, with their key frames; `method/stops.py`; the pitch they were cut for: `docs/PITCH_clyde_parries_2026-10-22.md`); `_bodies-and-runs.jpg`, `_hits-and-light.jpg`, `_credits.jpg` |
| `sound/` | spectrograms with the level and the flash frames under them |
| `frames/<film>/<mm-ss>.jpg` | every frame: one sheet per second, its 24 frames 6 x 4, labelled `m:ss+ff` (1,714 sheets) |
| `tables/` | `frames-<film>.csv` every frame measured; `shots-<film>.csv` and `cuts-corrected-<film>.csv` the shot lists; `exchanges/` every frame of 25 action sequences; `sfx-hits.csv` 53 hits layer by layer |
| `shots/` | every detected shot's first, middle and last frame, 12 shots a sheet |
| `agents/` | the 33 frame readers' notes (one row per frame) and the 3 shot writers' descriptions; `INSTRUCTIONS.md` what they were told |
| `sound/hits/` | per hit, a crop of what rises above the score; one sheet per hit type |
| `stems/<film>/` | Demucs's four stems of each film |
| `music/` | the cue sheets, the score against the picture (`score-map-<film>.png`), the stems per cue, Basic Pitch MIDI |
| `music-sources/` | the tracks the YouTube descriptions name, for the cue sheets |
| `method/` | the scripts that made all of it (run from the repo root with `dev/.venv/bin/python -I`; scratch paths at their tops) |
