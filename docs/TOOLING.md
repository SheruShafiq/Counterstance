# Tooling and workflow: the research against what we have

**Written 2026-10-01.** The user: "There are many research docs saved in the docs folder, documenting all techniques, tricks, tips and information to potentially improve this game's workflow, reviewing tech, animations etc. I want you to go over all of them, compare our current harness, tooling and configuration and the way you have been working ... focus on other things that the research docs list and suggest" (another session is working on recreating animations from video clips, so this page leaves that alone).

**Read for this:** the five reports in `docs/refs/` (the engine report, the motion field manual, the Action Direction bible, the animation/SFX paper, the Nolan study), the older movement docs in `docs/refs/older-iterations/`, and `docs/RESEARCH.md`'s summaries of them. **Compared with:** `dev/` (the harness, the driver, the server, the benchmark, the trailer recorder, `refs-analysis/`), `tools/build.mjs`, `.claude/`, AGENTS.md, BOARD.md and the CHANGELOG.

This page is the map for any session doing tooling work. The design side of the same research (the Action Director, smears, the sound hierarchy, the adaptive score) stays on the board as CS-043 to CS-050 and CS-020.

---

## 1. What the research asks for, and where we stand

**Legend:** ✅ we have it · 🆕 built in this pass · 🟡 partly · ⬜ not yet (proposed below) · ✋ the other session's area (animation from clips) · ✗ not for us (the reason given)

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
| Measure first: frame time, draw calls, triangles, `renderer.info` | engine report "Renderer telemetry"; CS-139 step 1 | ✅ the F3 overlay (2026-10-02). 🆕 the `perf` check reads the same numbers headless: 197-208 draw calls, 37-39k triangles, 32 shaders before any Counter (the dojo, five swordsmen; the overlay showed 203 and 39k on the user's machine, so they agree). Counts vary a little between runs (what's loaded when) |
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
6. **Block a bad deploy (CS-152).** A push to `main` deploys. Options: (a) agents run `node dev/check.mjs` before every push (now in AGENTS §7; costs nothing); (b) a GitHub Action runs it on every push, and Vercel waits for it (uses the repo's Actions minutes; QUESTIONS 115).
7. **Feel sweeps.** For a feel number the user is unsure of (a hit-stop, a camera kick, a delay), render three or four variants of the same scripted moment with the trailer recorder, side by side, and let the user pick by eye: "it can cheaply automate variants" (motion manual). Good for the sound pass and the Action Director too.
8. **Run the sound diagnostics** (`dev/refs-analysis/`) as part of the check when the sound pass starts (CS-050).

**The user's pick:** QUESTIONS 117.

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
