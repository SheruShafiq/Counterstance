# The code: the repo, the architecture, performance and settings

Moved here from AGENTS.md §4, §5 and §9 on 2026-10-05 (the docs diet: AGENTS.md is the short core every session loads; this is
read when the work touches the code). To find where a name is defined: `node dev/tools/atlas.mjs <Name>`.

## The repo

```
index.html          the page: menus and settings markup, the import map (three r187 from vendor/), the boot loader (js/webgpu/boot.js first: the renderer, WebGPU or its WebGL 2 backend)
js/*.js             the game, as classic scripts sharing globals (see load order below)
dev/                test harness, scripted driver, dev server, check.mjs + checks.js (the headless check), baseline.json, headless.mjs, lab/ (the Lab),
                    tools/ (setup.sh, run.mjs, clip-lint.mjs, feedback.mjs, the reference pipeline), scenarios/ (headless experiments) (not shipped)
TEST_FEEDBACK.md    the user's feedback (theirs to write); every line is ledgered in docs/FEEDBACK.md
package.json        dev tools only: three r170 for the headless check (the game itself installs nothing)
.claude/            settings.json + hooks/session-start.sh (a cloud session installs three on start)
tools/build.mjs     bundles everything into dist/counterstance.html
dist/               the single-file build (commit it with each pass)
docs/               GDD, STORY, LORE, CHARACTERS, RESEARCH, QUESTIONS, TO_TEST, PROJECT0 (the Project_0 canon), TIMELINE (Counterstance to Project_0), FEEDBACK (every line of the user's feedback and where it went), guide/, refs/ (research reports), archive/ (history: never read for instructions)
Storyboard.md       THE storyboard: one living document, plain prose and script, no status tags (open questions go to docs/QUESTIONS.md)
BOARD.md            the project board (update it every pass)
sw.js, manifest.webmanifest, icons/   the PWA (the service worker keeps no offline copy on purpose)
```

- **Deploy:** GitHub `SheruShafiq/Counterstance`, branch `main`. Vercel auto-deploys `main` to https://counterstance.vercel.app. **A push is a deploy**, and the user plays what you push.
- **No bundler at runtime:** `index.html` loads each file in `js/` in order as a classic `<script>`. **A new JS file must be added to the `files` list in `index.html`'s boot block**, in dependency order.
  (`index.html`'s `files` list is the truth; `node dev/check.mjs` fails if a file in `js/` is missing from it. The order, every file's
  purpose and the shared systems other files call: `node dev/tools/systems.mjs`, printed at session start; the hand-kept list that
  stood here had fallen 33 files behind, 2026-10-14.)

  Top-level `const` singletons are shared globals across scripts (they're *not* on `window`; the harness can still see them). If the harness needs a new global, also add it to the `expose` list in `tools/build.mjs`.
- **Several files extend a singleton defined earlier:**
  - `movement.js` and `vee.js` do `Object.assign(Player, {...})` (movement, and Vee's moveset);
  - `counters.js` and `arcade.js` do `Object.assign(Game, {...})`;
  - `playground.js` does `Object.assign(World, {...})`.

  Search the whole `js/` folder before assuming a method lives in the obvious file.

## The architecture you'll touch

**The main singletons:**

| Singleton | File | What it owns |
|---|---|---|
| `Game` | game.js | The fixed-step loop (`STEP = 1/120`), modes, `onEnemyKilled`, the last-kill full stop |
| `Player` | player.js + movement.js | The hero, below |
| `Enemies`, `Enemy` | enemies.js | Enemy types in `ETYPES`, attacks in `MELEE`, `GUARDS`, `PIERCE_CHANCE` |
| `Combat` | combat.js | Answering rules; `Combat.debt` **is Weight** (the old name stayed in code); the streak and tiers |
| `Threats` | hazards.js | Projectiles and hazards; everything is parryable |
| `Deflect` | deflect.js | The one parry's presentation |
| `Abilities`, `ABILITIES` | abilities.js | Heal, revive, shield, lance, launch, surge; spend `Combat.debt` |
| `R` | render.js | Renderer, scene, the post chain (MSAA scene target → bloom → the ink post shader → output) |
| `Cam` | render.js | The camera: `addTrauma`, `punchZoom`, `snapKick`, `kickDir`, swing lag. **Never write the camera's yaw.** |
| `Lit` | render.js | The lights-out switch: materials share `uLit`; lights register their resting values |
| `FX` | fx.js | The instanced particle engine: `ring`, `burst`, `spark`, `dust`, `slashLine`, `ghost`, `impactFrame`, `text`, `word`, `speedLines` |
| `HUD` | hud.js | The 2D canvas HUD; `HUD.notes.push({ text, t: 0, color })` for a line of text |
| `Sound` | audio.js | Every synthesized sound (an IIFE exposing functions). `Sound._measure(fn)` for offline levels, `Sound._renderTimeline(events)` for a stretch of play. **Frequent sounds are cached** (`HOT`, `Sound.prebake`, CS-183): rendered once in four takes, played as buffers |
| `Music` | music.js | A synth orchestra and sequencer (its songs "Vow" and "The End" were removed 2026-09-29); the base for the adaptive score |
| `Input`, `Settings` | input.js | Bindings; `Input.take(action, buffer)`, `peek`, `held`; **`Settings.DEFAULTS` is where every setting and its default lives** |
| `Time` | time.js | `Time.freeze(sec)` (hit-stop), slow motion (solo only), `Time.coop`, `Time.real` |
| `World`, `Level` | world.js, level.js | Rooftops, collision, `World.groundAt(x, z, y)`, `World.clampInside(x, z, margin)`; the story night (to be replaced) |
| `Net`, `Partner`, `CoopUI` | net.js | Co-op over WebRTC/PeerJS. **Bump `NET_PROTO` when the messages change** |
| `HEROES`, `defineHero` | heroes.js | **The heroes as definitions** (CS-179): what the attack button does, what holding it does, which parry pose, what rides on the pose, what's in the hands, what a Counter becomes, the HUD, entering and leaving. `Player.def` is the one being played, `Player.setHero(id)` switches. Vee's is in vee.js, Clyde's in clyde.js; the partner's puppet reads the same |
| `Gun`, `GUN_LADDER` | clyde.js | Clyde's modular gun: shots, gun-fu, reload, the ladder (a form per band of the streak), his Counters (the Spree, the Dome, the Sun Gun) and his charge; his definition (`defineHero('clyde')`) |
| `HeroFigure`, `DRESS` | dress.js | **The heroes' bodies** (CS-006): shadows in the shapes of their clothes. Continuous surfaces lofted through the solved joints every frame (`Loft`, `Chain`), the shadow material (`makeShadow`; `SHADE` tunes the whole cast), the outfits and builds (`DRESS.vee`, `DRESS.clyde`), cloth on springs, ropes for hair and trailing ends; Vee's scarf and goggles, Clyde's wraps and field rig. No faces. A hero's definition names its `look` and `build`; `Player.useFig(id)` wears it. (The old capsules and their setting went with the cleanup of 2026-10-07.) **The heads from the user's sheets** (`HEAD_SHEET`, `sheetHead`, `headEyePatch`; approved 2026-10-19) and the method for the next models (the bodies, hands and feet, an enemy): `docs/guide/models-from-sheets.md` |
| `Destruct` | breakables.js | Walls and structures that split into blocks and collapse; craters |
| `Breakables` | breakables.js | Props that break (`hitSector`, `blast`, `bodyCheck`), physical rubble that stays, co-op 'brk' |
| `Touch` | touch.js | Phone controls, assists, dynamic resolution |
| `Menu`, `Loading` | menu.js | Menus and the loading veil |
| `PG`, `Dojo` | playground.js | The test range, the dojo, the Tab summon menu |

**The heroes:** one body (player.js: input, the state machine, hits, the parry, the gather, the look; movement.js: every move) and a definition per hero (heroes.js). **Nothing hero-specific goes in the body:** where the heroes differ, the body calls a hook on `Player.def` (`offence`, `hold`, `preUpdate`, `parryClip`, `pose`, `render`, `counter`, `hud`, `blade`; `onStreak` and `onHitLoss` for the streak and the Weight a hit costs; `states` for a hero's own states; `gather`, `gatherPose`, `gatherTint` for its own Counter charge; `manner`, data, for how they carry themselves: run lean, head, breath, banking, stance, read by `manner()` in anims.js), and each hero's file says what it does (heroes.js lists them all). Vee's moveset (the strings, the wheel, the catch cut, the draw-cut, level 3, finishers, the blink) is in vee.js; Clyde's gun in clyde.js. Never write `if (hero === 'clyde')`: add a hook.

**The player** is a string state machine: `Player.state` is `'free'`, `'attack'`, `'dash'`, `'slide'`, `'grapple'`, `'wheel'`, `'wheelCharge'`, `'gather'`, and more.
- `Player.stateT` counts time in the state.
- `update()` reads input, then calls `state<Name>(dt)` through a `switch`. **A new state needs a `case` there**, plus a look in `animate()`.
- `leaveMoveState()` cleans up movement states before an attack takes over.
- **Attacks are data** in `ATTACKS` (player.js):
  - timing: `clip` (a key of `A`), `active: [start, end]`, `cancel`;
  - reach: `range`, `half` (the sector's half-angle in degrees);
  - effect: `dmg`, `power`, `stop` (hit-stop), `cut` (the sound variant), `launch`;
  - motion: `lunge`, `spin: [t0, t1]` (the body turns), `momentum`;
  - special: `guardBreak`, `rehit`, `send`, `hop`, `slam`, `plummet`, `finisher`.
- **The strings:** `GROUND_STRING` (s1-s5), and `AIR_SEQ` (air, air2, air3, airEnd; `plummet` is C).
- **Hits** go through `inSector`, then `e.takeHit({ dmg, dir, power, kind, launch })`, then `onHitEnemy`. Guards are checked with `e.guards(player)` unless `guardBreak` is set.
- **Hitboxes never read the art:** attacks are angular sectors authored in code.

**Animation** (rig.js, anims.js):
- A pose is channels, not bones:
  - the body: `hy`, `lean`, `yaw`, `cYaw`, `hdP`;
  - the right hand around the body: `rR`, `aR`, `yR`;
  - the blade: `bY`, `bP`, `bR`;
  - the left hand: `rL`, `aL`, `yL`, `grip`;
  - the feet in the root frame: `fRx`, `fRz`, `fRy`, `fLx`, `fLz`, `fLy`;
  - and `sq` (squash) and `flip`.
- Author poses with `PD({...})`, which takes **degrees**; code works in radians. `P(overrides, base)` derives a pose.
- A clip is `clip(duration, [K(t, pose, ease, chain), ...])`. The first `'snap'` key is the strike (`strikeT(clip)`); a hit-stop holds the contact frame.
- Two-bone IK solves the limbs. The kinetic chain delays the blade after the body, so the steel always arrives last.
- **The evaluator** (`Animator.evalClip`, 2026-10-07, CS-207): one monotone cubic per channel through the keys (the speed carries through a passing key; a reversal, a hold, a chain delay or the end stops it; the contact key arrives at the cut's pace), the body's speed carried into a new clip at `play()`, the blade's direction and each hand's place as their own tracks (a great circle for a steep cut; the hand straight across the chest where that clears the body). A key's pose is the pose at its time, exactly, so `strikeT`, the hit windows and what a hit-stop holds are unchanged. Kept by the user 2026-10-08 (the old evaluator, each stretch eased from rest to rest, is gone). `node dev/tools/pose-read.mjs <clip>` reads a clip's motion in numbers, `pose-sheet.mjs` in pictures.
- `pose.flip` is visual only (whole-body rotation for spins); it never changes what hits.
- `anim.playOverlay(clip)` plays on the upper body only; `anim.setProc(fn)` switches to procedural animation.
- Keep the body stylised: dramatic leans, clear silhouettes, blade lines that read.

**Enemies:**
- `e.faction` is `'hacked'` (townsfolk, the default) or `'alien'`. A finisher on townsfolk is a mercy kill (`putDown`); aliens get the brutal one; every other kill is unchanged (GDD 3.5).
- An `Enemy` has `cfg` (from `ETYPES`), `state`, `hp`, `onGround`, `cfg.fly`, and `center` (the torso point).
- Presentation hooks: `freezeFor(t)` (hit-stop), `shake(t, amp, air)`, `sqAt` (a 2-frame squash), `twist`, `knockDown()` for flyers, `yanked()` for the grapple.
- **After a hit you may set `e.vx`, `e.vz` or `e.vy` for a push.** In hit-stun they brake at 16 m/s², so a push of `v` travels `v² / 32` metres.

**The update order** (`Game.frame` → `tick` → `draw`, game.js; written down 2026-10-01 because both engine reports call an explicit order "an engine feature", and it was only implicit). A new system goes where its inputs are already up to date:

```
frame(now)   dtReal (capped at 50 ms) → Input.pollPad → tick | Cutscene.tick | idle → Net.tick → Touch.tick → draw
tick         Time.update (hit-stop, slow) → Player.realUpdate → Combat.update → the Counter's update (real time)
             → fixed steps of 1/120 s × Time.scale, at most 8: simulate = World → Player → Enemies → Threats → FX → the mode
             → FX.realTick (flashes, blackout) → HUD, Prompt → Cam.update (real time) → Sound, Music, Arcade
draw         Player.render → Partner → Enemies → Threats → FX.sync → R.render (scene, bloom, ink post) → HUD.draw
```

The simulation runs in fixed steps, the camera and the screen effects in real time, and nothing interpolates between steps (the render shows the last step: CS-139 step 4).

**Randomness (CS-170, 2026-10-05): two streams.** `rand`, `randi`, `pick`, `chance` (util.js) draw from the simulation's own
seeded stream (`Sim`, seeded at every fight's start in `Game.begin`; `Game.seed` fixes it, the harness sets 1): anything that
decides what happens (AI, damage, where a prop breaks). `crand`, `crandi`, `cpick`, `cchance` draw from `Math.random`, for what is
only seen or heard: sparks, rain, the HUD, sound. Rule: **game logic uses `rand`; anything drawn per rendered frame or inside FX
uses `crand`.** `Math.random` is shared with three.js (four draws for every new 3D object's id), so logic on it can't repeat.

**Units:** metres, seconds, m/s. Gravity is `MV.GRAV = 30` with `FALL_MULT 1.3`. Use `this.gravity(dt, mult)` and `this.move(dt)`; `move` sub-steps fast bodies so nothing tunnels. Watch out: `gravity` halves an upward `vy` in `'free'` if jump isn't held (the short-hop rule), unless `jumpCut` is set.

**Co-op:**
- The host owns the world; the guest's enemies are replicas (`e.remote`).
- Effects and sounds are replicated via `Net`.
- Anything that spawns, damages or changes an enemy must work on the host, or be sent to it.
- Before you add a time effect, check `Time.coop`.
- Test the co-op paths with two tabs when you touch them.

## Performance and settings

- **Phones matter:** Dynamic resolution (`Gfx.dynTick`, js/gfx.js) is opt-in and off everywhere ("I hate it when games auto scale me", FB-627); when on, it steps down when frames run long and climbs back while holding the cap.
- Pool what you spawn (FX is instanced; enemy smears are pooled). Don't allocate in per-frame paths.
- **A new effect gets a setting:**
  1. a default in `Settings.DEFAULTS` (input.js);
  2. a row in `index.html`'s settings panel (copy an existing `.set` row, with ids `s-<id>` and `o-<id>`);
  3. wiring in `menu.js` with `range('<id>', '<setting>', fmt)` or `check('<id>', '<setting>')`;
  4. reading it with `Settings.get('<setting>')`.

  The global scales `motionFx`, `flashes`, `shake` and `hitstop` should also scale any new motion, flash, shake or freeze.
- **Built with WebGPU in mind** (the user, 2026-10-13: "all new things should be built with WebGPU in mind so less work for the future"; WebGPU waits until the looks are final, CS-139). For anything new: prefer three.js's own materials (MeshBasic/Lambert/Standard) over a hand-written ShaderMaterial; where custom shading is needed, keep the GLSL small, in one place, with its inputs as plain uniforms (no tricks with three's internal chunks: `onBeforeCompile` patches are the hardest to port); no WebGL-only extensions or `gl.` calls outside render.js; post effects as one pass each with a clear input and output. Then moving to three's WebGPURenderer is a translation to TSL node materials, not a redesign.
- **Worker threads** (`js/jobs.js`, `js/kernels.js`): heavy math that doesn't touch the scene (a simulation, geometry, a bake) can run beside the frame. Write it as a kernel (`KERNELS.name = function name(a) {...}`: only its argument and Math, writes only into the arrays it's given), give it arrays from `Jobs.f32`/`Jobs.i32`, then `const h = Jobs.run('name', args)` early and `Jobs.join(h)` before you need the result (or `await Jobs.async('name', args)` for background work). Without isolation (or with Settings → Graphics → Worker threads off) the same kernel runs inline, so the result never differs; `node dev/check.mjs --only jobs` proves it bit for bit. The cloth is the example (dress.js clothStep/clothFinish).
- Rendering: the scene draws into a 4× MSAA target (WebGL2). `R.render` makes sure the scene lands in that target each frame; keep that if you add passes.
