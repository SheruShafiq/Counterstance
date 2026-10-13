# Brief: shooting the latest Counterstance build for the evolution trailer

You are one of four shooting crews recording the LATEST build of the user's game Counterstance (repo
`D:\code\MeProjects\Counterstance`, three.js, the hero **Vee**; Clyde appears ONLY for his Sun Gun). This footage is the
finale of an evolution trailer (~80 s of a 2:35 cut, scored to an orchestral/electronic track at 130 BPM). The user wants the
game "shown off to its full extent": its movement options, combat options, parry variety and Counter variety.

## House rules (non-negotiable)
- Read `AGENTS.md` §3 once (the game's rules; e.g. one parry, every parry cuts the world's light).
- Do NOT edit anything under `js/`, `index.html`, or other shipped files. Do NOT commit, push or branch. Do NOT edit
  `dev/trailer/capture.mjs`, `lib.js` or `sets.js` (another crew uses them); put helpers inside your own shot files.
- Your shot files: `dev/trailer/shots/e_<crew>_<name>.js` (new files only). Look at existing shots for the vocabulary
  (`dev/trailer/shots/*.js`, `dev/trailer/lib.js`, `dev/trailer/sets.js`, `dev/trailer/README.md`).
- Shipped behaviour only: never turn on `Variant` options (e.g. `veeMotion`) — the trailer shows what players get.
- Allowed staging (same as the repo's own trailers): set Weight directly (`Combat.debt = N`), `autoParry(true)` /
  `__readFirst()`, spawn enemies where you want them, composed cameras (`operator`, `chase`, `cam`), scripted aim
  (e.g. `Player.aim = {...}; Player.fireHook()`), `tough(e)` / `blue(e)`. Keep the hero's actions driven by input the way a
  player would press them wherever possible.

## Recording (the dev server is already running on port 8767 — do NOT start or stop it)
```bash
cd /d/code/MeProjects/Counterstance && source dev/trailer/env.sh
node dev/trailer/capture.mjs dev/trailer/shots/e_<crew>_<name>.js    # -> dev/trailer/out/raw/e_<crew>_<name>.mp4 + .wav
```
- ~22 frames/s; a 6 s shot takes ~25-40 s. The machine runs at most two browser recordings at once (other crews share it);
  if a run waits for a slot, that's normal.
- Python helpers that import `soundfile` must NOT use `python -I`.
- Native slow motion: `SHOT.timescale` = number or `(t) => scale` (recording seconds; 0.25 = 4x slower, smoothed). Game audio
  is silenced under slowed frames automatically. Use it ONLY where it flatters: effects-heavy instants (barrier break, dive
  impact, world split, a beam) — never long body-animation close-ups (the user: "too much can be cringe and jarring ...
  ill-used can expose our poor animation quality, so be very careful"). Never slow a parry or the Wall (game rule 2). If you
  make a slow variant, ALSO keep a normal-speed version; name it `..._slow`.

## Review every take before calling it done
```bash
ffmpeg -v error -y -i dev/trailer/out/raw/<shot>.mp4 -vf "fps=6,scale=480:-1,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='%{n}':x=8:y=8:fontsize=40:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=6x5" -frames:v 1 dev/trailer/out/<shot>_sheet.jpg
```
(the drawn number is the sheet index; frame = index × 10 at fps=6). Look at it with the Read tool; zoom into moments with
`-ss <sec>` single frames. Judge like a trailer editor: is the action readable, the hero framed, the effect at its best, the
camera steady, no clipping through walls, no HUD panels covering it, no tutorial text? Iterate (max ~5 takes per shot).
The look of the game: pitch black, tiny very bright amber/flame highlights, always night. Pick places/angles that sell that
(the Tombaugh town places via `town(...)`, or `customSet(...)` when a move needs specific geometry).

## Deliverable (your final message, concise)
For each shot: file, output mp4 path, duration, and a HIGHLIGHT LIST of exact frame ranges at 60 fps
(`start-end: what happens, 1-5 rating, and the single best "impact" frame if there is one`), plus a note of any game audio
moment worth hearing (e.g. the parry ring). Say what you could not get and why.

## ROUND 2 ADDITIONS (the user's review of v2 — read carefully)
- **Never pin enemies in place.** No per-frame position pulls (`E.x += ...`), no `brake()` overrides, no `cooldown = 99` on enemies that are on screen. Pinned enemies play their walk/backpedal animation while standing still and look "goofy" (the user's word). Let enemies fight with their real AI and keep `autoParry(true)` on Vee. If you need an attack at a specific moment, trigger it (`e.startMelee(MELEE.slash)` etc.) without freezing them otherwise.
- **Pacing:** the user found the last cut slow ("you wasted far too much time showing stupid things"). Every shot must have a clear 1-3 s money moment. No long holds, no empty tails, no dark unreadable stretches.
- **Slow motion, used properly:** the user wants visible slow-mo, but tasteful. Make it a SPEED RAMP rendered in-game with `timescale: (t) => ...`: 1.0, eased down to about 0.2 exactly on the impact, held about 0.4-0.6 s of screen time, then eased back to 1.0 (smoothstep the transitions over about 0.15 s). Ramp only on a big effect impact, never on a parry or the Wall, and never in a co-op shot (forbidden there). Name ramped shots `..._ramp`, and also keep the normal-speed take.
- **Camera:** nothing may block the action (the user: the Thunderclap camera "goes behind a building, blocking out half the scene"). Check every sheet for occlusion.
- **HUD mask:** if a Counter banner or other centred world text is clipped at its left edge, add `masks: [[0,0,560,270],[1460,40,1920,225],[0,820,560,1070],[1450,860,1920,1050],[860,470,1060,670]]` to the SHOT (a narrower top-left mask).
- **Clips and frames:** report highlight ranges as exact frame numbers in the mp4 (60 fps), from your own sheet with `select` on the decoded frames (not `-ss` seeking).
