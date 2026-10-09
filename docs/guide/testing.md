# Testing and the tools: how to see what you built

Moved here from AGENTS.md §8 on 2026-10-05. AGENTS.md §5 has the short table (a change → the cheapest evidence); this is the
detail. How the tools came to be: docs/archive/TOOLING.md (history, not instructions).

## The perception tools (2026-10-05): look with these, not with the game's look

The game's look (dark silhouettes, bloom, rain) was chosen because it hides flaws ("makes the animations look WAY better than
they are"), so it hides them from you too. Vision models are also weakest exactly where a pose or a swing needs judging (depth,
motion between frames). These show the same things as text and plain pictures. Use the beauty frame last, to confirm.

| What | Command | What you get | Cost |
|---|---|---|---|
| A clip or pose, in words | `node dev/tools/pose-read.mjs slash1` (`--brief`, `--build vee`, `--attacks`, `--list`) | each key in body terms, the motion in 60 fps frames, the blade's speed and path, the craft checks (fastest at contact, wind-up slower than the cut, the swing plane, the hit window against the drawn blade, IK clamps) | 0.05 s, ~1k tokens (~150 brief) |
| A clip, as a picture | `node dev/tools/pose-sheet.mjs slash1` (`--frames 4`; `STANCE,GUARD` for poses) | the x-ray: back/side/top sticks, R red, L blue, blade yellow, the tip's path, IK rings, the hit area → `dev/shots/pose_*.png` | ~1 s, ~1k image tokens |
| Every clip's reach | `node dev/tools/clip-lint.mjs` | IK clamps (on the body that plays each clip), angle wraps, missing contacts | 0.1 s |
| A body | `node dev/tools/run.mjs dev/scenarios/model-sheet.js --arg hero=vee` | four views on a neutral card, silhouette and shaded, plus widths every 10 cm | ~10 s, ~900 image tokens |
| A body edit, before and after | `node dev/tools/run.mjs dev/scenarios/onion.js --arg hero=clyde --arg part=upper`, edit, then the same with `--arg cmp=1` | five sides as silhouettes: black where both are body, red what the edit took away, blue what it added (part: head, upper, full, feet) | ~15 s a run |
| A body from every side, by hand | the game's own model viewer: title → Model viewer (or pause, or `#viewer`); `dev/scenarios/viewer.js` drives it | the real hero posed by the game (turnaround, idle, walk to rush, jump), any angle, slowed or held; a grey sheet with lines a head apart; the silhouette | |
| A hero's basics in play | `node dev/tools/run.mjs dev/scenarios/moves.js --arg hero=clyde [--arg xray=1] [--arg only=run,stop,pivot]` (2026-10-07) | per move (idle, walk, run, strafe, backpedal, start and stop, a turn about, turning on the spot, jump, slide) frames from the side and the play camera, and the numbers (the hips' and head's rise and fall, the hand's travel, a planted foot's slip); `xray=1`: the joints as sticks from the side, the front or above, the gun gold, each foot's trail (a planted foot a dot) → `dev/shots/moves_<hero>_<name>_<move>.png` | ~30 s |
| An effect | `node dev/tools/run.mjs dev/scenarios/fx-booth.js --arg fx=heavy` (or `--arg code="FX.burst(...)"`) | the effect alone on black, every frame in one time-coded image, a 1 m bar; the screen in numbers every 4 frames | ~5 s, ~700 image tokens |
| What a frame shows | `node dev/tools/frame-metrics.mjs dev/shots/x.png` | mean light, % lit, % clipped, % near black, the tint of the darks, the hues of the brights | instant |
| A sound | `node dev/lab/report.mjs sound "Sound.parry({})"` | loudness in LUFS (and on a phone model), the start at 1 ms (click, then build), energy by band, a spectrogram | ~2 s, ~400 tokens |
| The camera | `node dev/tools/run.mjs dev/scenarios/cam-trace.js --swiftshader` | one line per moment of a fight: yaw drift with no input (rule 5), shake, punch, FOV, distance, who covers whom | ~10 s, <1k tokens |
| The phone | `node dev/tools/run.mjs dev/scenarios/phone.js --size 852x393 --screenshot phone` | the whole page as the player sees it, touch buttons included (`__shot` can't see HTML) | ~5 s |
| Safari's engine (the iPhone's) | add `--webkit` to `dev/check.mjs` or any `run.mjs` scenario (once: `npx playwright install webkit`) | the same checks and frames in desktop WebKit, for what Chromium hides; co-op is skipped there (no local link without STUN) | as Chromium |
| A refactor changed nothing | `node dev/tools/run.mjs dev/scenarios/fingerprint.js` before and after | one hash per segment of a fixed script for both heroes | ~10 s |
| Everything works | `node dev/check.mjs` | syntax, the boot list, the build, the clips, code hidden in comments, the feedback ledger, ~35 game checks headless, both co-op scripts over a real link, the baseline | ~30 s |

**The browser pane (2026-10-06):** look at the game there through the local server, never the deployed site (the user: "Test it local my guy"): `preview_start` with `counterstance-node` (`node dev/serve.mjs 8765`, dev/serve.py's twin: no cache, `/shot`, `/lab`). The python3 config can't start from the pane (Xcode's python3 may not read ~/Documents); the first Node launch waits on macOS's Documents prompt. `#viewer` in the address opens the model viewer.

## Testing: the harness

**The quick way: `node dev/check.mjs`** (or `npm run check`). One command, no browser tab, the same answer on every machine, and it works in a cloud session too:
- it checks syntax, the boot list and the build; lints every animation clip through the real solver (`clips`: limbs that can't reach, blade angles that wrap); checks that every line of the user's feedback is in `docs/FEEDBACK.md` (`feedback`); then boots the game headless (Chromium through Playwright, three r170 from `node_modules`) and runs every check in `dev/checks.js`: the modes, the stations, each enemy, the parry, each Counter, each ability, movement, bindings, determinism, restarts, charge level 3 in both modes, the two finisher kills, the cutscene;
- options: `--only a,b` · `--perf` (draw calls, triangles, shaders compiled mid-play; a few minutes) · `--shots` · `--bench` (the defence benchmark) · `--save-baseline`;
- results in `dev/shots/check.json`; exit code 1 on any failure;
- **set up once per machine: `bash dev/tools/setup.sh`** (`npm run setup`): the node tools, Playwright's Chromium, and the Python environment for reference tracking. A cloud session's SessionStart hook installs the node part. The cloud container can't reach jsDelivr, which is why three comes from `node_modules` there.

**One experiment, headless: `node dev/tools/run.mjs dev/scenarios/<name>.js [--arg k=v]`.** A scenario is a file of harness code (the helpers below are in scope; `return` a result); it runs on the machine's real GPU (Metal on the Mac), so captures look like the game. `dev/scenarios/smoke.js` is the example. Use this instead of the preview pane for anything you'd have typed into a console.

**Proving a refactor changes nothing: `node dev/tools/run.mjs dev/scenarios/fingerprint.js`.** It plays a fixed script for both heroes (Vee's string, launcher, charge, level 3, the wheel, parries, a Counter; Clyde's shots, gun-fu, breaker and reload, a form, parries) and folds every frame's body, pose and enemies into a hash per segment. Same code, same hashes, every run (it reseeds per segment, `__reseed`). Run it before and after: any segment that changes changed behaviour. Making a 3D object draws random numbers for its id, so building something earlier or later shifts the sequence (build it before the script starts).

**Animating from a reference** (the user, 2026-10-01: "If I give you a refrence you should be able to animate it 1:1"). Setup once per machine: `bash dev/tools/setup.sh` (`--node-only` skips the Python half: a venv in `dev/.venv` with MediaPipe **0.10.21**, as 1.0.1 crashes on macOS). The clip goes in `dev/refs/NAME/` (git-ignored: references are never committed or served).
1. **Track:** `dev/.venv/bin/python dev/tools/ref_pose.py CLIP --out dev/refs/NAME [--t0 a --t1 b] [--people 2]` → `pose.json`, `frames/`, and `check.png` (every skeleton over its frame: **look at it first**, a wrong detection is obvious there).
2. **Convert:** `node dev/tools/pose-to-clip.mjs dev/refs/NAME --pick t:x,y --t0 a --t1 b --name clipName [--grip 0] [--blade bY,bP] [--air]` → `clip.js` (paste into anims.js), `keys.json`, `report.json`. Retargets by bone direction on our proportions, solves every frame with the game's own `solveRig` (`rig-node.mjs`), reports the error per bone and joint and where the holds and the strike are. `--grip 0` when the reference's hands meet with no sword between them (Victor's overhead: 8.4° → 5.2° RMS).
3. **Look:** `node dev/tools/run.mjs dev/scenarios/compare-ref.js --arg ref=NAME [--arg every=2] [--arg clip=A.name]` → `dev/shots/compare_NAME.png`, each reference frame beside our figure (`clip=` poses an existing clip instead).
4. **Into the game:** paste the clip, mark its contact (`markers: { contact: t }`), then the harness and `node dev/check.mjs` (the `clips` lint).

Its limits (say them in a report): the sword is a guess (it follows the forearm or `--blade`; check it by eye); a camera cut needs its own `--pick`; no travel (lunges and blinks are authored in the attack); depth is the weakest axis; holds come from jittery hand speed; motion blur and anime lose the tracker (then pose by eye with `dev/scenarios/pose-side.js --arg poses=A,B`). Never call a pose done from the numbers alone: look at the comparison sheet.

**The user's feedback:** every line of `TEST_FEEDBACK.md` gets a row in `docs/FEEDBACK.md` (FB-###: their words, then built / approved / open card / question / noted). `node dev/tools/feedback.mjs` lists anything missing. Do this first when a new batch arrives, before building.

What the checks can't judge is feel, a pose or a sound: those still need frames you look at, and the user.

**The Lab** (`dev/lab/`, http://localhost:8767/lab through `dev/serve.py`): creative tools on top of the running game, for the user and for you. Sound (render, see, compare and build sounds from `audio.js`'s own kit), Particles (every FX call, a composer, fire on every parry), Cloth (rope tuning, a better solver, a cape), Motion (pause, step, fixed cameras, paths, a move measured: blade speed vs the strike key and the hit, IK clamps, a clip lint), Music (the user's stems mixed by the fight's heat). **Headless:** `node dev/lab/report.mjs sound "Sound.parry({})"` (a spectrogram and the checklist), `motion s1 s3` (a chart and numbers), `smoke` (every tab; run it after changing the Lab). Use it before changing a sound, an effect or an animation: measure first, then change, then measure again. The research behind each tab: `docs/archive/TOOLING.md` §5.

**By hand, in a page.** The in-app preview pane often doesn't fire `requestAnimationFrame`, and its screenshots time out. So the game is driven on a fake clock:

```
python dev/serve.py 8767          # no-cache server; saves captures to dev/shots/
# open http://localhost:8767, wait for the page to finish loading (Game must exist), then in the page:
await import('/dev/drive.js')     # loads dev/harness.js: stubs rAF, adds __run, __shot, __errs
Game.startPlayground(9)           # the dojo (the Playground's station 0)
__run(1.5)                        # step 1.5 s of game time at 60 steps/s
```

| Helper | What it does |
|---|---|
| `__run(sec, (i) => {...})` | Steps the game. Return `true` from the callback to stop early. Errors go to `__errs`. |
| `place(x, z, camYaw)` | Puts the player on the ground, at full health |
| `tap('Mouse0')`, `tap('Space')` | A one-frame press (bindings are in `Input.binds.kb`: attack Mouse0, parry Mouse2, jump Space, dash ShiftLeft, slide KeyC, grapple KeyX, reload KeyR (Clyde), Counter KeyE, ability KeyQ, use KeyF, lock Mouse1) |
| `hold(code, true/false)` | A held key. **A held mouse button also needs `Input.mouse.b[0] = true`** (or `b[2]`), because `Input.held` reads mouse buttons from there |
| `Enemies.spawn(type, x, z, {})` | Types: `ronin` (swordsman), `brute`, `gunner`, `caster` (flies), `dancer`, `duelist`. Set `e.hp` / `e.maxHp` high to measure damage; `e.guards = () => false` to skip guards; `e.cooldown = 99` to stop it attacking |
| `trace(sec, script)` | Logs state changes with position and speed |
| `__shot(name)` | Saves the current frame to `dev/shots/name.png` |
| `__cam(pos, look)`, `__camSide(dist, h)` | Pins the camera for captures (fixed, or beside the hero); `__cam(null)` releases it. The gameplay camera lags teleports and fast moves |
| `__errs` | Errors, including ones thrown inside a frame (the loop catches those and logs them; the harness mirrors `console.error`) |
| `__cell(label, x, y, z, size)`, `__sheet(name, cols)` | Contact sheets of frames around a point |
| `Sound._measure(fn)` | Offline peak and RMS of a sound (you can't hear it here) |
| `dev/bench-defence.js` | The defence benchmark: `(await import('/dev/bench-defence.js')).run(45, [1,2,3], 'mashBackstep')`. One strategy per call (each 45 s run takes ~3.5 s). **Rerun it after any change to the parry, guard, dodge or healing:** reading must beat every mash |

**Gotchas:**
- After editing JS, reload the page. Then wait until `typeof Game !== 'undefined'` before importing the harness.
- Import `drive.js` with a new query string (`?v=2`) after a reload if the module seems stale.
- Set `Player.jumpCut = true` when you give the player an upward `vy` by hand, or the short-hop rule halves it.
- Camera-relative directions: `const f = Cam.forward(new THREE.Vector3())`, flattened.
- The harness camera lags a teleported body, so pose contact sheets can frame badly. Say so if you couldn't check a pose.
- **Timers run on the game's clock in the harness:** `setTimeout` callbacks fire inside `__run`, at game time (so a run repeats). To really wait in a console script, use `__realTimeout`. Sound and music draw from their own random stream there, for the same reason.
- **Runs repeat exactly** (2026-10-05): the harness clock starts at a fixed time and every `__run` re-syncs `Game.lastT`; the simulation has its own random stream (`Sim`, `Game.seed = 1` in the harness), so sparks, the title screen and 3D objects made for the first time (which draw from `Math.random`) no longer shift the fight. `__reseed(n)` resets both streams. If a run stops repeating, something in game logic is drawing from `Math.random` (use `rand`) or reading the wall clock.
- **Cached sounds render in the background** (CS-183): a sound's first call plays live while its takes render, and the render only finishes between `__run` calls (it's async). To measure the cached path, `await Sound.prebake([...])` first. The bake rolls its own dice, so it never shifts the game's random sequence.
- **A Playground restart doesn't reset everything** (`node dev/check.mjs --only restart` lists it: `Player.backstep`, `parryVar`, `hitTick`...). A repeatable test resets those (`fresh()` in `dev/checks.js` does).
- Phone checks: `resize_window` with the mobile preset emulates touch. `Touch.on`, `R.renderer.getPixelRatio()` and `Touch.dynScale` tell you what the phone gets. Reset to desktop when done.
