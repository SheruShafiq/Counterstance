# Tooling and workflow: the research against what we have

**Written 2026-10-01; merged into `main` the same day** (the user: "looks good merge it"). The user: "There are many research docs saved in the docs folder, documenting all techniques, tricks, tips and information to potentially improve this game's workflow, reviewing tech, animations etc. I want you to go over all of them, compare our current harness, tooling and configuration and the way you have been working ... focus on other things that the research docs list and suggest" (another session is working on recreating animations from video clips, so this page leaves that alone).

**Read for this:** the five reports in `docs/refs/` (the engine report, the motion field manual, the Action Direction bible, the animation/SFX paper, the Nolan study), the older movement docs in `docs/refs/older-iterations/`, and `docs/RESEARCH.md`'s summaries of them. **Compared with:** `dev/` (the harness, the driver, the server, the benchmark, the trailer recorder, `refs-analysis/`), `tools/build.mjs`, `.claude/`, AGENTS.md, BOARD.md and the CHANGELOG.

**Since 2026-10-05 the current list of tools is `docs/guide/testing.md`** (and AGENTS §5); this page is how they came to be. This page is the map for any session doing tooling work. The design side of the same research (the Action Director, smears, the sound hierarchy, the adaptive score) stays on the board as CS-043 to CS-050 and CS-020.

---

## 1. What the research asks for, and where we stand

**Legend:** ✅ we have it · 🆕 built in this pass · 🟡 partly · ⬜ not yet (proposed below) · ✋ animation from clips (§6) · ✗ not for us (the reason given)

### Testing and reproducibility

| The research says | Where it says it | Where we stand |
|---|---|---|
| Automated tests before every deploy | the outside review (CS-052); engine report "Long-term" | 🆕 `node dev/check.mjs`: syntax, the boot list, the build, then the game headless with 12 checks (§2). Not yet wired to block a deploy (§3, item 6) |
| A fake clock, scripted input, captures | motion manual "Claude motion lab" | ✅ `dev/harness.js`, `dev/drive.js` (`__run`, `tap`, `hold`, `__shot`, `__cell`/`__sheet`, `__cam`) |
| Seeded randomness so a run repeats | motion manual "deterministic presentation"; engine report "Record inputs and replay bugs" | 🆕 every check run seeds `Math.random`; the `determinism` check proves two runs give the same fight. 🆕 the `restart` check found what a restart doesn't reset (§2) |
| Input recording and replay of the user's bugs | engine report; motion manual | ⬜ (§3, item 3). Needs the restart leaks fixed first |
| Approval baselines: protect what the user approved | motion manual "approval baselines" | 🆕 `--save-baseline` keeps the checks' numbers in `dev/baseline.json`; a full run lists anything that moved more than 15% |
| Contact sheets and short replay video as evidence | motion manual | ✅ `__sheet`; the trailer recorder (`dev/trailer/capture.mjs`) records any scripted scene frame-locked, with its own sound |
| Parameter sweeps instead of guessing one number | motion manual "parameter sweeps" | 🟡 possible with the harness and the tuning panel (`Tune`), never packaged. Mostly for animation (✋); for feel numbers see §3, item 7 |
| A/B layers: animation only, then + reaction, + hit-stop, + camera, + VFX, + audio, + music | Action Direction §28; CS-046 | 🟡 the global scales exist (`hitstop`, `shake`, `motionFx`, `flashes`, volumes) and the harness can set them. No per-layer switch in the Playground for the user yet (§3, item 5) |
| Frame-step presentation debugger | Action Direction §29; CS-045 | ⬜ / ✋ (its rig half, the IK clamps, contact markers and blade paths, is the motion lab) |

### Performance

| The research says | Where | Where we stand |
|---|---|---|
| Measure first: frame time, draw calls, triangles, `renderer.info` | engine report "Renderer telemetry"; CS-139 step 1 | ✅ the F3 overlay (2026-10-01). 🆕 the `perf` check reads the same numbers headless: 197-208 draw calls, 37-39k triangles, 32 shaders before any Counter (the dojo, five swordsmen; the overlay showed 203 and 39k on the user's machine, so they agree). Counts vary a little between runs (what's loaded when) |
| Performance budgets, authored like content | engine report "Performance should be authored too" | 🆕 a first `BUDGET` in `dev/checks.js` (calls 400, triangles 250k, shaders 80…); over budget is a warning |
| Pre-warm shaders so the first big moment doesn't hitch | engine report "Warmup is part of loading"; CS-139 step 2 | ⬜ **measured now:** the first Counter of a session compiles 2 to 7 new shaders mid-play (the Star in one run, the Release in another: whichever comes first). All are `MeshBasicMaterial` variants; the `perf` check lists their keys in `dev/shots/check.json`. The fix is §3, item 1 (CS-148) |
| Cap the pixel ratio; quality tiers; dynamic resolution | engine report "Dynamic resolution" | ✅ 1.5× desktop, 2× phone, `Touch.dynScale`. Tiers are CS-021, CS-024 |
| Pool and instance what spawns | engine report | ✅ FX is instanced, smears pooled |
| Audio latency is part of combat feel | motion manual "Audio needs its own timeline"; CS-056 | 🆕 the F3 overlay shows the browser's `baseLatency` and `outputLatency` (Bluetooth shows up as a big output figure). Calibration itself is still CS-056 |
| Input-to-photon timing | motion manual | ⬜ low priority: the browser can't measure the screen; the fixed step is 8.3 ms |
| Big time jumps after a hidden tab | engine report "lifecycle" | ✅ `Game.frame` clamps a frame to 50 ms |
| Phone thermals over minutes, not the first ten seconds | engine report | ⬜ nothing records a long session on the phone (§3, item 4) |

### Architecture (named so we stop reinventing it)

| The research says | Where we stand |
|---|---|
| Fixed simulation step | ✅ 120 Hz, 8 catch-up steps |
| Interpolate the render between steps | ⬜ CS-139 step 4 (selective: never for parries, hit-stops, teleports). Touches the rig, so do it with the motion lab |
| An explicit update order | 🟡 it exists in `Game.tick()` but was never written down. 🆕 written in AGENTS §5 |
| A camera director with look-ahead and group framing | ✗ turns the camera by itself (AGENTS rule 5). Offsets, zoom, lag, impulses only |
| A gameplay event vocabulary; the Action Director | ⬜ CS-043 (design work, not tooling) |
| Sim body vs render body | ⬜ CS-044 (✋ shares the rig) |
| Resource ownership and `dispose()` | 🟡 `Enemies.reset` and `FX.reset` dispose; levels don't own scopes yet. Matters when chapters stream in (CS-030) |
| Self-host three.js (no CDN at run time) | ⬜ CS-057. 🆕 the dev tools now serve three from `node_modules` |
| WebGPU / TSL | ✗ for now: "a separate renderer project", after profiling (both reports agree). CS-125 |
| GPU compute particles | ✗ until a count needs it ("do not solve hypothetical scale") |

### Sound

| The research says | Where we stand |
|---|---|
| Diagnostic renders: waveform, spectrogram, peak, RMS, centroid, band energy | ✅ `dev/refs-analysis/` (`render_sounds.mjs`, `sfx_table.py`, `sfx_pairs.py`) and `docs/figures/`. Not run automatically; worth a `--sounds` pass when the sound pass (CS-050) starts |
| Priorities, voice limits, ducking | ⬜ CS-050 (the user unlocked it) |

---

## 2. What was built in this pass

**`node dev/check.mjs`** (and `npm run check`). One command, the same answer on every machine, no browser tab.

1. **Before the game:** `node --check` on every `js/` file; every `js/` file is in `index.html`'s boot list (a forgotten file never loads); the single-file build still builds (into `dev/shots/`, never touching `dist/`).
2. **The game, headless:** Chromium through Playwright, a seeded `Math.random`, three r170 from `node_modules`, Google Fonts and PeerJS stubbed. It runs `dev/drive.js` and then each check in `dev/checks.js`:

| Check | What it proves | First result (2026-10-01) |
|---|---|---|
| `modes` | the Playground, the story and an Arcade run start and run | **failed: the Arcade threw at its first wave** (CS-145, fixed in this pass) |
| `stations` | every Playground station loads and the hero stands on ground | 10 stations |
| `enemies` | every enemy type takes damage from the basic string; a 1-hp swordsman dies | 83 damage each (the flying caster is out of reach on the ground, by design) |
| `parry` | blows read on contact are parried, no damage taken, Weight comes in, the lights go out | 3 parries, 0 hurt, Weight 3, lights down to 0 |
| `counters` | each Counter, played as a player plays it (Weight, hold E, let go), starts, deals damage and ends | Release 1.8 s, Flame Dance 5.2 s, Thunderclap 13.8 s, the Star 1.1 s |
| `abilities` | each ability spends its Weight and doesn't throw | heal, lance, launch, surge (revive and shield need a partner) |
| `movement` | run, jump, dash, slide, grapple reach their states | all reached |
| `bindings` | no key does two things on one device; every action has a label | 18 actions |
| `determinism` | the same seed and inputs give the same fight | repeat runs identical. Getting there found two leaks the motion manual predicted: game code on `setTimeout` (wall clock) and sound sharing the game's random stream; the harness now runs timers on the game clock and gives sound its own stream. The Star's damage still varies ±5% between full runs (not traced) |
| `restart` | a restarted Playground starts clean | **8 values carried over** (below) |
| `perf` (`--perf`) | the cost of a standard fight; shaders compiled mid-play | 197-208 calls, 37-39k triangles; **the first Counter compiles 2-7 shaders mid-play** |
| `shot` (`--shots`), `bench` (`--bench`) | a picture of the dojo fight; the defence benchmark (reading beats every mash) | — |

The logic checks take about 20 seconds in total: they skip the GPU drawing (the rig, the HUD and every update still run; hitboxes never read the art). Only `perf` and `shot` draw, so they're opt-in.

3. **Results** go to `dev/shots/check.json`; the exit code is 1 if anything failed. **Baselines:** `--save-baseline` writes `dev/baseline.json`.

**Also in this pass:**
- **The Arcade crash fixed (CS-145):** `Combat.tokens.melee` became a getter for the tuning panel on 2026-09-29, and `arcade.js` still assigned to it, so every Arcade run threw at its first wave (the card, sounds and ranged tokens were skipped). The wave's extra attackers are now `Combat.tokens.meleeBonus`, added to the tuned number and reset with `Combat`. The trailer's workaround is gone.
- **A cloud session can run the game.** jsDelivr is blocked from the cloud container, so the game never booted there. three r170 is now a dev dependency (`package.json`; `node_modules` is git-ignored and never deployed), and a SessionStart hook (`.claude/hooks/session-start.sh`, cloud only) installs it.
- **The F3 overlay** shows the audio latency the browser reports.
- **The board's duplicate IDs fixed:** CS-139, CS-140 and CS-141 had each been given to two cards. The trailer is now CS-144, the Arcade bug CS-145, the drag-slam bug CS-146.

**Found, not fixed (needs a decision or its own pass):**
- **A restart doesn't reset everything** (`restart` check): `Player.caught`, `Player.backstep`, `Player.runPhase`, `Player.rimT`, and the camera's roll and idle timers carry over from the last fight. Harmless-looking, but `caught` and `backstep` are combat state, and replays need a clean start. A small fix in `Player`'s reset; left for the user's word since it touches the hero (CS-149, QUESTIONS 116).
- **The first Counter of a session can hitch** on a cold shader cache (2-7 compiles). See §3, item 1.

---

## 3. Proposed next, by leverage (none built; the user picks)

1. **Pre-warm (CS-139 step 2, CS-148).** At load, compile every material the game will use, hidden ones included (three's `compile()` skips invisible objects, which is a likely reason the first Counter's shaders are late), then confirm with `node dev/check.mjs --perf` that "compiled mid-play" is empty. Cheap; the win is on phones, where a compile can cost 50-200 ms.
2. **Fix the restart leaks** (CS-149), then make `determinism` strict from the first run.
3. **A "record that" button for bugs (CS-150).** The user plays on an iPhone and reports by feel ("sometimes X"). Record the last 30 s of inputs with the seed and the starting station; one tap copies it; the harness replays it here. The engine report's strongest "unknown unknown": "Then a bug report can become: load scene + seed + input sequence → reproduce."
4. **Phone numbers from the phone (CS-151).** The F3 overlay already measures; add a "copy report" (device, render scale, p95 frame time over the last minute, the worst minute) so the user can paste real iPhone numbers. Headless numbers say nothing about a phone's frame time, only about counts.
5. **A/B layers for the user (CS-046)** in the Playground: switch off hit-stop, camera, VFX, sound and music one at a time on a chosen move, to find which layer sells it. The scales already exist; this is a menu.
6. **Block a bad deploy (CS-152).** ~~A GitHub Action that runs the check on every push~~: **rejected by the user, 2026-10-01: "No, no github checks".** Agents run `node dev/check.mjs` before every push (AGENTS §7), and that's all.
7. **Feel sweeps.** For a feel number the user is unsure of (a hit-stop, a camera kick, a delay), render three or four variants of the same scripted moment with the trailer recorder, side by side, and let the user pick by eye: "it can cheaply automate variants" (motion manual). Good for the sound pass and the Action Director too.
8. **Run the sound diagnostics** (`dev/refs-analysis/`) as part of the check when the sound pass starts (CS-050).

**The user's pick** (QUESTIONS 117, 2026-10-01): "I like all the tools suggestions, all be it i was hoping that the focus would be more things like animation toooling, sfx creation, music creation, cloth sim, particle sfx etc etc etc". So items 1, 3, 4 and 5 stay on the board as wanted, and the creative tooling came first: §5.

**Not proposed:** WebGPU or a renderer migration (its own project, after profiling); a general camera director (rule 5); a custom physics engine, ECS, render graph or node editor (the engine report: "should not be built merely because Claude can build them").

---

## 4. The way of working: what changes

What the review found about how sessions have worked, and what's different now:

| Before | Now |
|---|---|
| Every check was typed into a browser console; nothing said pass or fail | `node dev/check.mjs`; AGENTS §7 runs it before every push |
| A cloud session couldn't boot the game (jsDelivr blocked) and so couldn't test anything | three from `node_modules`, installed by the SessionStart hook |
| Bugs found on the side (the Arcade crash by the trailer recorder) were worked round and left on the board | a check per fixed bug, so it stays fixed ("add a check when a bug is fixed") |
| "Never dull what's approved" depended on memory | baselines flag numbers that moved |
| Card IDs were reused three times | renumbered; the check doesn't cover the board, so keep looking before adding a card |
| Ideas were named from scratch ("make the first Counter smoother") | AGENTS §7 step 1: name the problem first ("first-use shader compile"), then look up the known fix (the engine report's "pre-implementation gate") |

**Cloud sessions and deploys.** AGENTS says a push to `main` is a deploy. A cloud session is given its own branch, so its push is not a deploy until the branch is merged; the session says so in its report.

---

## 5. Creative tooling: the Lab (2026-10-01, second pass)

**Asked:** after §1-4, the user: "I like all the tools suggestions, all be it i was hoping that the focus would be more things like animation toooling, sfx creation, music creation, cloth sim, particle sfx etc etc etc". The research has a lot to say about each; what we had for them was measurement after the fact (`dev/refs-analysis/`: analyse a reference clip, render a sound and chart it in Python) and nothing to *make* things with.

**The Lab** is one page: the game, with a panel of tools on it. Run `python3 dev/serve.py 8767`, open **http://localhost:8767/lab**. It lives in `dev/lab/` and never ships; it wraps the game from outside and never edits its files. Shift+P pauses, Shift+. steps one frame, ` hides the panel.

| Tab | What you do with it | The research behind it |
|---|---|---|
| **Sound** | Pick any of the game's 162 sounds, render it offline through the game's own chain, **see it** (loudness over time, a spectrogram) and **hear exactly that**. Pin one as A and compare. Save a WAV. **Build a new sound** from the same kit `audio.js` uses (crack, tone, noise, ring, sub, chirp, tail, crackle, flange), layer by layer with sliders and start times, with a charge `k` so you can hear it grow at 0.5, 1 and 2. The code it writes pastes into `audio.js`. **Edit a copy** of any existing sound without touching the original (Q44). | "A hit is a stack: transient + material + body + low + tail + sweetener" (the animation/SFX paper; the Action Direction bible §14); "a production rule for SFX spectrograms" (§27): every render prints the checklist (onset, energy by band, does it darken as it fades, do the lows outlast the highs, what a laptop or phone speaker loses); "hits that grow with the charge" (CS-050) |
| **Particles** | Every effect call with every knob (20 of them: sparks, welding beads, the steel clash, rings, impact lines, slash lines, dust, ink, shards, smoke, glows, glints, ground marks, afterimages, ink frames, flashes, the blackout, shafts, shockwave, zoom blur), aimed with a turn and an up angle (drawn on screen). A **composer** stacks them with delays into one effect, saves it, copies it as code. **"On every parry / every hit"** fires your effect in real play, at the contact, along the blow. Live pool meters (6000 + 2500 particle quads, 500 shards, 1400 afterimage pieces, 160 marks). | "Author VFX as vector information" and "directional effects beat radial bursts" (bible §16, CS-047); "delayed secondary reactions: hit → target → debris → dust" (the paper); pools and budgets (the engine report) |
| **Cloth** | The scarf, hair and coat tails tuned live (gravity, drag, flutter, wind, length; 1 = as shipped, "Copy" lists what changed). A **better rope solver** to switch on against the game's: more iterations, a bend link so it can't fold flat, the anchor's jerk carried in, and **collision with the body** (spheres down the torso and thighs, drawn). A **cape**: real cloth (a grid with stretch, shear and bend links, colliding with the body, pinned to the shoulders), every knob live: a prototype for the redesign (CS-006). | "Springs for the scarf, hair, cloth strips, not for every joint" (motion manual); Verlet and "cheap proxies" for collision (engine report); Bruno Simon's antenna (opposite acceleration plus a restoring force) |
| **Motion** | Play any of the 16 attacks on the hero (with a swordsman to hit), **pause and step frame by frame**, slow the view (the Lab only; never the game), **fixed side, front, top and ¾ cameras**, the blade tip's, hands' and feet's **paths drawn** over the game. **Measure a move**: the blade's speed chart against the clip's strike key, the attack's active window and the real hit; its path from the side and above; on-screen speed from the game's camera and a fixed one; every **IK clamp** (where a pose asked for more reach than the arm has). **Lint every clip**: angle jumps over 180°, missing strike keys, strike keys outside the active window. | The motion manual's "Claude motion lab": fixed cameras, paths, "peak → contact offset", screen-space speed from a reference and the final camera, "the silent IK clamp must become observable", the angle-wrap lint, "contact inferred from an easing name"; the bible's frame-step debugger (§29, CS-045) |
| **Music** | **Drop in your own tracks** (Suno stems or sections; they stay in the browser). Set the tempo (or tap it). Give each stem a role: **base** (always in), **layer** (comes in at a heat), **held** (the one voice left while you gather a Counter), **stinger** (on the release). Heat comes from the fight (streak tier, enemies near, Weight, being hurt) or a slider. Layers change **only on a bar line**; gathering pulls back to the held voice **at once** (the player leads); the release plays the stinger **on that frame** and the bars **restart from it**. "Copy the music map" keeps the setup. | CS-020 "the bowstring" (RESEARCH "Music that waits for the player"); the bible §13 (sync selectively, adaptive layers, hard negative-space cuts for Counters); FFVII's state-based arrangements; "build a prototype for audition first (taste risk)" |

**For sessions (no ears, no eyes):** `node dev/lab/report.mjs` runs the Lab headless and writes pictures to `dev/shots/`:
- `sound "Sound.parry({})" 3`: the spectrogram and the checklist of any sound (several with `;;`); `code my_sound.js 1.5`: a sound written against the kit, at a charge;
- `motion s1 s3 s5`: the chart and the numbers of any attack;
- `smoke`: every tab driven once (run it after changing the Lab);
- `boot`: a screenshot and the page errors.

**The game changed in two small, inert ways:** `Sound._render` (render any sound offline; `_measure` now uses it, and the live graph is restored *before* the render runs, so a game sound can't land in the offline render) and `Sound._kit` (read-only access to the building blocks). No sound plays differently.

**First findings** (from the tools, for the people who own each area; nothing was changed because of them):
- **Motion** (for the animation session and CS-044/045): on **s1** the blade is fastest at 0.092 s and **the real hit lands 48 ms before the clip's strike key** (0.140 s), so the hit-stop holds a frame after the blade has slowed; on s3 the hit is 22 ms before it, on s5 15 ms. The motion manual's "contact inferred from an easing name" in practice. **The arms clamp in IK on most attack frames:** 38 clamped solves on s1 (worst 15 cm short of the pose), 91 on s5 (31 cm), and s3's lunge clamps the left leg. Eight clips turn the blade more than 180° in 70-140 ms (slash1, slash2, airSlash ×2, airRise, airSlash2, releaseOut, zenSheath): likely on purpose, worth a look. Several moves snap into their wind-up faster than they cut (s1: 147 m/s at 0.017 s): "the missing middle" the bible calls a feature, or a pop.
- **Sound** (for CS-050, CS-112): the parry ring is 92% mid-band (1-4 kHz), almost no low end, and loses nothing on a phone; the heavy block is 62% low-mid and loses ~1.7 dB on a phone.

**Next, per area (from the research; none built):**
- **Sound:** a sound priority and voice limits, ducking on the big hits (CS-050, unlocked by the user); a "growth" pass on the hits, auditioned in the Lab first.
- **Particles:** the composer's presets as the game's directional parry and landing effects (CS-047), only after the user tries them in play.
- **Cloth:** if the cape or the better rope solver feels right in the Lab, bring it into the hero (the scarf first; the cape with CS-006).
- **Motion:** explicit contact markers instead of the snap key; per-move chain profiles; a check that warns on large IK clamps (all named in the motion manual). For the animation session.
- **Music:** once real stems exist, the same logic in `js/music.js` for the game (CS-020).


---

## 6. Animation from a reference, and the rest of the 2026-10-01 evening pass

**Asked:** "Optimise your workflows, optimise your harnesses, your tools, your configs, your means of testing, verifying, understanding my input and comparing it against your output, the docs ... If I give you a refrence you should be able to animate it 1:1. None of the current comprimises we have like with Victor's level 3 or Thunder clap and flash etc." Then: "a remote session of yours built some already but I can't pull those in, so account for that too" (it was on `origin/main`; the Mac hadn't fetched. Merged, and the two sets of tools now share one base: below).

### Setup, once per machine

`bash dev/tools/setup.sh` (`npm run setup`): three and Playwright from npm, Playwright's Chromium, a Python 3.9-3.12 venv in `dev/.venv` with MediaPipe **0.10.21** (1.0.1 crashed on macOS), OpenCV, and the pose model in `dev/models/`. `--node-only` skips the Python half. Idempotent. Nothing it installs ships (`node_modules`, `dev/.venv`, `dev/models`, `dev/refs` are git-ignored and never served).

### The pipeline: a clip → one of our animations, with the error measured

| Step | Tool | What it gives |
|---|---|---|
| 0. Put the clip somewhere local | `dev/refs/NAME/` (git-ignored: references are never committed or served) | |
| 1. Track | `dev/.venv/bin/python dev/tools/ref_pose.py CLIP --out dev/refs/NAME [--t0 a --t1 b] [--people 2]` | `pose.json` (33 joints per person per frame, in the image and in metres), `frames/`, and `check.png`: every skeleton drawn over its frame. **Look at check.png first**: a wrong detection is obvious there |
| 2. Convert | `node dev/tools/pose-to-clip.mjs dev/refs/NAME --pick t:x,y --t0 a --t1 b --name clipName [--grip 0] [--blade bY,bP] [--air]` | `clip.js` (paste into anims.js), `keys.json`, `report.json`. Retargets by **bone direction** on our proportions (the eye reads angles, not positions), elbows and knees by the `eR/eL/kR/kL` channels, then solves every frame with **the game's own `solveRig`** (in Node: `rig-node.mjs`) and reports the error per bone (degrees) and per joint (cm), frames IK couldn't reach, hand speed (holds and peaks: where the pose is held, where the strike is) |
| 3. Look | `node dev/tools/run.mjs dev/scenarios/compare-ref.js --arg ref=NAME [--arg every=2] [--arg clip=A.name]` | `dev/shots/compare_NAME.png`: each reference frame (cropped to the person) beside our figure posed from it, from the reference camera's side. `clip=A.x` poses an existing clip at the same times instead: "what we have" against the reference |
| 4. Into the game | paste the clip, mark its contact (`markers: { contact: t }`, read by `strikeT` before any `'snap'` key), then the usual harness checks and `node dev/check.mjs` | the `clips` lint catches clamps and wraps |

**Measured on Victor's overhead** (Heat Smash, 2.25-2.65 s, `--pick 2.29:0.38,0.65`): with `--grip 0`, bones 5.2° RMS (worst 17.5°, all in the legs), hands and elbows exact, feet 1.2 cm. With the automatic grip it was 8.4° and the left arm 12-43° off: Victor's hands meet with no sword between them, and our grip pins the left hand to the hilt. Hence `--grip`.

**What it can't do yet (be honest about these in a report):**
- **The sword is a guess.** A tracker sees people, not blades: the blade follows the forearm (or the line between the hands when gripping), or set it with `--blade`. For sword references, check the blade by eye in the comparison.
- **Camera cuts:** a cinematic clip cuts between shots; each shot needs its own `--pick` (and its own conversion when the camera turns).
- **No travel:** poses are around the hips; how far the body moves (a lunge, a blink) is still authored in the attack (`lunge`, the elim blinks).
- **Depth is the weakest axis:** an arm pointing at the camera foreshortens; MediaPipe's depth is an estimate. Where a frame looks wrong but the numbers are good, a second view is the next tool (not built).
- **Holds** are found from hand speed, which is jittery on blurred frames: read them, don't trust them blindly.
- **Motion blur and anime lose the tracker** (2026-10-01): Victor's crouch and air cuts (blur; it jumped to the other fighter) and Zenitsu's folded crouch (drawn, not filmed: only leg fragments) gave nothing usable. Check `check.png` first. Where it fails, pose by eye and compare side-on: **`dev/scenarios/pose-side.js --arg poses=A,B`** renders any poses from the side, for laying next to a reference frame.
- **Reach, per limb** (2026-10-01): the clip lint now names which limb can't reach and by how much (`armR 27.9, legL 14.8`), from `RigDebug.by`. Pulling a hand in along its own direction until it just reaches keeps the posed angle. A clamped arm in an approved move is usually just a straight arm, so leave it.

### One runner, one checker, shared

- **`dev/headless.mjs`** (from the remote pass) is the one way to open the game headless: its server, the seeded `Math.random`, three from `node_modules`. It gained `gpu: true` (Metal through ANGLE on the Mac) for captures that must look like the game; the checks stay on SwiftShader (they don't draw).
- **`dev/tools/run.mjs`** runs one scenario on it (`dev/scenarios/*.js`: harness code that returns a result). 2.7 s for the smoke scenario on the M4.
- **`node dev/check.mjs`** gained: `clips` (the clip lint, a warning while the known findings stand; its counts are in the baseline, so a new clamp shows as drift), `feedback` (the ledger, below), and three game checks for the 10-01 build: `charge3` (level 3 in both modes reaches the combo, deals 82, hands back; its damage is in the baseline), `kills` (the mercy and the brutal finishers run through), `cutscene` (the birth plays to its end and Esc skips). 16 checks, ~7 s.
- **The Lab's Motion tab and `clip-lint.mjs` overlap on purpose:** the Lab is for looking (live, one move); the lint is for every clip at once, in Node, in a second.

### Understanding the user's input: the feedback ledger

**`docs/FEEDBACK.md`**: every line of `TEST_FEEDBACK.md` (and `THINGS_THE_ USER_WAS_WONDERING.md`) with an ID, the user's exact words, and where it went: built (commit, card), approved, open (card), question (#), noted (why). **`node dev/tools/feedback.mjs`** lists any line missing from it (and the check warns). Why: the user overwrites `TEST_FEEDBACK.md` with each batch, so an item never acted on simply vanished. `--history` lists the lines of older batches (49, sorted onto the board at the time) for an audit.

### Also fixed

- **Dates:** sessions on 2026-10-01 had written "2026-10-02" (135 places, from one session's wrong date). Corrected everywhere but the trailer's own files (another session's area).
