# AGENTS.md: how to work on Counterstance

This guides any AI agent (Claude Code, Codex, Cursor, another model) working in this repo. **Read it all before your first edit.** Then read [BOARD.md](BOARD.md): it says what's done, what's next, and what's blocked on the user.

The user has rebuilt this game about five times with different models. This build is the first that "feels and looks right". The fastest way to lose their trust is to regress something they approved, or to "improve" something they didn't ask about. When in doubt, ask; when you act, document.

---

## 1. Start of every session

1. **Read BOARD.md.** Find the card you're working on (`CS-###`), or the user's request.
2. **Read the GDD section** for the system you'll touch (`docs/GDD.md`, the source of truth). Sections are marked SETTLED / PROPOSED / OPEN, and **a SETTLED rule is the user's decision.** Don't change it without asking.
3. **Check REJECTED on the board** so you don't propose something the user already killed.
4. **Skim the top 2-3 entries of `docs/CHANGELOG.md`** to see what just changed and what's still unverified.
5. If the user names a game, film, anime or artist, **research it first** (§6).

## 2. Who you're working for

- The user is the designer and director. They play every build on desktop and on an iPhone (installed as a PWA from https://counterstance.vercel.app), and co-op with their wife on two MacBooks.
- **They judge by feel:** perceived speed, impact, weight, sound. Numbers only matter as far as they change the feel.
- **They reference things constantly** (Demon Slayer, Attack on Titan, Fate HF, Apex, Genshin, Sifu, DMC, Nolan's *The Odyssey*...). A reference is an **approach, never a script**: "that doesn't mean recreate the scene one to one."
- **They give feedback in batches, often long and informal.** Address every item. Quote their words in the docs.
- **When they ask what you think, they want your opinion, not a change** (2026-10-03: "I didn't ask to do it, I asked your opinion brother"). Answer with what helps, what doesn't, and a recommendation; when they pick a direction in a question, ask before building unless they've said go.
- **They answer questions well when the questions are plain and few.** If they reply "What?" or "not sure what you're asking", your question was too jargon-heavy: re-ask it in plain words with a concrete example (see QUESTIONS 57-58).
- **They want everything documented** so any session can pick up the work.
- **Don't cut obvious features for time.** When they asked "why??" about a scoped-out feature, the lesson was: build the obvious parts.

## 3. The rules that override everything

The user set each of these explicitly. They're not style preferences.

| # | Rule | Why / notes |
|---|---|---|
| 1 | **One parry.** A pressed parry and one carried by the Wall (auto-parry) share one code path, sound, look, freeze and animation family. | "Just another parry, happening right after the other" (Rengoku vs Akaza). Texture comes from the blow's weight, never from pressed vs carried. |
| 2 | **No slow motion on a parry or the Wall, ever.** Every freeze is capped at **55 ms**. | Heavy parries are sold by a deeper blackout, light and camera, not by time. |
| 3 | **Every parry cuts the world's light** (lights out, welding sparks), and the sound is Ashina's struck-steel ring. | The signature of the game. |
| 4 | **Slow motion only in solo.** In co-op (`Time.coop`) use alternatives. | Two players can't share a slowed clock. |
| 5 | **The camera never turns by itself.** Offsets, lag, zoom, shake and composed shots that glide back are fine; changing the player's yaw is not. | The shake code never touches yaw for this reason. |
| 6 | **Everything is player driven.** No cutscene Counters, no taking the controller away, no "whip back to gameplay", no quantising a player action to a beat. | "The whole game's philosophy is that all actions are player driven." The finale is the only scripted exception, and it isn't built yet. |
| 7 | **Perceived speed and impact over simulation.** The standard is **Arifumi Imai's Attack on Titan action**; the visual north star is ufotable (Fate HF II, Demon Slayer). Poses are stylised samurai katana work. | "A lot of our feel is sold by perceived speed, impact, weight." |
| 8 | **Standard frame rate.** No anime "on twos" by default (it's an optional setting, off). | Q42: "We aren't trying to make an anime here." |
| 9 | **A unique sound for every action**, never shared between actions. A call site asks for its action (`Sound.say('blink')`), and the registry `SFX` in audio.js holds `[classic, new]` per action; Settings → Audio → "Classic sounds" switches the whole game. **Every sound is synthesized here**, on the kit (`snap`, `modal`, `thump`, `crunch`, `grit`, `air`, `swish`, `gas`...): no third-party or recorded sounds. A new sound gets a level trim (`TRIM`) measured against what it replaces (RESEARCH "Punchy sound, not cartoon sound"). | The user, 2026-10-02: "let's revamp them with the new system ... give me a toggle"; "We can't involve third party sfx ... I rely on you for all content generation." (Q44's "don't change existing sounds" is lifted.) |
| 10 | **Every effect gets a setting** (a toggle or a scale), and **phones must perform** (target 120 fps on an iPhone 15 Pro). | See §9. |
| 11 | **Co-op first.** Design every system for two players from the start. | "My wife will kill me if it isn't." |
| 12 | **Never remove or dull something the user approved** (BOARD.md → DONE). | Regressions cost the most trust. |
| 13 | **No multi-agent workflows or subagent fan-out.** Work inline. | The user's plan hits its session limit. |
| 14 | **Project_0 is canon, and private.** Counterstance is set in the universe of the user's private story Project_0. **`docs/PROJECT0.md` holds all of it, its twist included** (the user, 2026-10-01: bring that entire plotline with us, so that we can never contradict it, and if need be modify Project_0 as well"). Read it before any story work and never contradict it; a change to Project_0 is fine when the user agrees, logged in its §10. **In the game,** never show or state the twist (LORE 4: only the subtlest clues). Never copy personal details from Project_0's README (a home address), `Docs/PLAN.md` or Report.md. The repo is private and the site never serves `docs/`; **if the repo is ever made public or shared, take PROJECT0.md out first.** | The user's call, 2026-10-01 (it replaced "the twist isn't written anywhere in this repo"). |

**The visual direction now:** pitch black, with tiny, very bright amber and flame highlights; always night; made for OLED. The current teal "murk" grade may be dropped (QUESTIONS 59).

**Music:** it must end up exceedingly dynamic and synced to play, without ever costing agency. See RESEARCH.md "Music that waits for the player" and board card CS-020.

## 4. The repo

```
index.html          the page: menus and settings markup, the import map (three r170 from jsDelivr), the boot loader
js/*.js             the game, as classic scripts sharing globals (see load order below)
dev/                test harness, scripted driver, dev server, check.mjs + checks.js (the headless check), baseline.json, headless.mjs, lab/ (the Lab),
                    tools/ (setup.sh, run.mjs, clip-lint.mjs, feedback.mjs, the reference pipeline), scenarios/ (headless experiments) (not shipped)
TEST_FEEDBACK.md    the user's feedback (theirs to write); every line is ledgered in docs/FEEDBACK.md
package.json        dev tools only: three r170 for the headless check (the game itself installs nothing)
.claude/            settings.json + hooks/session-start.sh (a cloud session installs three on start)
tools/build.mjs     bundles everything into dist/counterstance.html
dist/               the single-file build (commit it with each pass)
docs/               GDD, STORY, LORE, CHARACTERS, RESEARCH, QUESTIONS, TO_TEST, TESTED, CHANGELOG, OVERVIEW, VISION, PROJECT0 (the Project_0 canon), TIMELINE (Counterstance to Project_0), TOOLING (the tooling against the research), FEEDBACK (every line of the user's feedback and where it went)
Storyboard.md       THE storyboard: one living document, plain prose and script, no status tags (open questions go to docs/QUESTIONS.md)
BOARD.md            the project board (update it every pass)
sw.js, manifest.webmanifest, icons/   the PWA (the service worker keeps no offline copy on purpose)
```

- **Deploy:** GitHub `SheruShafiq/Counterstance`, branch `main`. Vercel auto-deploys `main` to https://counterstance.vercel.app. **A push is a deploy**, and the user plays what you push.
- **No bundler at runtime:** `index.html` loads each file in `js/` in order as a classic `<script>`. **A new JS file must be added to the `files` list in `index.html`'s boot block**, in dependency order:

  ```
  util, audio, music, input, time, render, fx, rig, dress, anims, world, level, playground, combat,
  player, movement, heroes, vee, deflect, enemies, hazards, breakables, hud, menu, game, counters, arcade, net, abilities, clyde, cutscene, touch, main
  ```

  Top-level `const` singletons are shared globals across scripts (they're *not* on `window`; the harness can still see them). If the harness needs a new global, also add it to the `expose` list in `tools/build.mjs`.
- **Several files extend a singleton defined earlier:**
  - `movement.js` and `vee.js` do `Object.assign(Player, {...})` (movement, and Vee's moveset);
  - `counters.js` and `arcade.js` do `Object.assign(Game, {...})`;
  - `playground.js` does `Object.assign(World, {...})`.

  Search the whole `js/` folder before assuming a method lives in the obvious file.

## 5. The architecture you'll touch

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
| `Music` | music.js | A synth orchestra and sequencer ("Vow", "The End"); the base for the adaptive score |
| `Input`, `Settings` | input.js | Bindings; `Input.take(action, buffer)`, `peek`, `held`; **`Settings.DEFAULTS` is where every setting and its default lives** |
| `Time` | time.js | `Time.freeze(sec)` (hit-stop), slow motion (solo only), `Time.coop`, `Time.real` |
| `World`, `Level` | world.js, level.js | Rooftops, collision, `World.groundAt(x, z, y)`, `World.clampInside(x, z, margin)`; the story night (to be replaced) |
| `Net`, `Partner`, `CoopUI` | net.js | Co-op over WebRTC/PeerJS. **Bump `NET_PROTO` when the messages change** |
| `HEROES`, `defineHero` | heroes.js | **The heroes as definitions** (CS-179): what the attack button does, what holding it does, which parry pose, what rides on the pose, what's in the hands, what a Counter becomes, the HUD, entering and leaving. `Player.def` is the one being played, `Player.setHero(id)` switches. Vee's is in vee.js, Clyde's in clyde.js; the partner's puppet reads the same |
| `Gun`, `GUN_LADDER` | clyde.js | Clyde's modular gun: shots, gun-fu, reload, the ladder (a form per band of the streak), his Counters (the Spree, the Dome, the Sun Gun) and his charge; his definition (`defineHero('clyde')`) |
| `HeroFigure`, `DRESS` | dress.js | **The heroes' bodies** (CS-006): shadows in the shapes of their clothes. Continuous surfaces lofted through the solved joints every frame (`Loft`, `Chain`), the shadow material (`makeShadow`; `SHADE` tunes the whole cast), the outfits and builds (`DRESS.vee`, `DRESS.clyde`), cloth on springs, ropes for hair and trailing ends; Vee's scarf and goggles, Clyde's wraps and field rig. No faces. A hero's definition names its `look` and `build`; `Player.useFig(id)` wears it. Settings → Characters → Ink silhouettes (the old capsules) |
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

**Units:** metres, seconds, m/s. Gravity is `MV.GRAV = 30` with `FALL_MULT 1.3`. Use `this.gravity(dt, mult)` and `this.move(dt)`; `move` sub-steps fast bodies so nothing tunnels. Watch out: `gravity` halves an upward `vy` in `'free'` if jump isn't held (the short-hop rule), unless `jumpCut` is set.

**Co-op:**
- The host owns the world; the guest's enemies are replicas (`e.remote`).
- Effects and sounds are replicated via `Net`.
- Anything that spawns, damages or changes an enemy must work on the host, or be sent to it.
- Before you add a time effect, check `Time.coop`.
- Test the co-op paths with two tabs when you touch them.

## 6. Research before you design

When the user names a game, show, film or artist:
1. Search the web; fetch the primary sources (developer interviews, wikis, GDC talks, credible analyses).
2. Write a section in **docs/RESEARCH.md**, newest first. Start with what the user asked (quoted), then what the reference actually does, then what it means for Counterstance, then **sources as links**.
3. Separate verified facts from your own analysis, and say when you couldn't verify something.
4. **Cite it** in the GDD and the changelog.
5. **When the user sends clips or tracks, measure them** with `dev/refs-analysis/` (frame-by-frame colour and timing, loudness, spectrum, width, rhythm), and compare against the game's own audio rendered offline. Say what was measured and what was only guessed (see RESEARCH "A second look").

The user shares research from other models too (the "Bible", the GPT paper). Treat it as a lead: verify it, keep what's useful, and say what you dropped and why.

## 7. How to make a change

1. **Scope it** against the GDD and BOARD. If it touches a SETTLED rule or something in DONE, ask first.
   - **Name the problem before solving it** (the engine report's "pre-implementation gate"): "the first Counter hitches" is *first-use shader compilation*; "the camera feels jittery" may be *missing render interpolation*; "a sometimes bug" needs *a seed and a replay*. Then look up the known fix (`docs/refs/GPT_THREEJS_WEBGPU_ENGINE_RESEARCH.md` has a table of them) before inventing one. **Measure before optimising** (the F3 overlay, `node dev/check.mjs --perf`).
2. **Implement it in the style of the file around it:**
   - dense lines with a short comment that says *why*, often quoting the user with a date (`// the user, 2026-09-28: "..."`);
   - `'use strict'`;
   - reuse the temp vectors (`_v1`, `_v2`) instead of allocating every frame.
3. **Edit safely:**
   - Use exact string replacement that asserts a single match. The team's habit is a small Python script with `assert s.count(old) == 1`.
   - **Never use PowerShell `Set-Content` / `Get-Content -Raw`:** they corrupt UTF-8 (the code has `·`, `→`, `—` and kanji).
   - For long patches, write the script to a file, then run it; bash heredocs with nested quotes break.
   - Git's LF→CRLF warnings are harmless.
4. **Check syntax:** `node --check js/<file>.js` for every file you touched.
5. **Test in the harness** (§8) with numbers: damage dealt, distances, heights over time, state sequences, `__errs` empty. For visual changes, capture frames and look at them.
   - **Then run `node dev/check.mjs`** (about 7 s on the Mac, headless, §8). It must pass before a push. A `baseline` warning means a number the checks track has moved more than 15%: say so in the report, and if the user approves the change, save a new baseline (`--save-baseline`).
   - **When you fix a bug, add a check for it** in `dev/checks.js`, so it stays fixed.
6. **Document it** (§10), including **what you did not check**.
   - **Clean up once the user settles** (the user, 2026-10-03: "there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already"). When the user approves one version of something, the next pass removes the others: the losing code paths, their A/B toggles and settings rows, their sounds, their debug keys, and the "try both" lines in the docs. Settings the user wants as choices stay (Classic sounds, the level 3 press mode); test scaffolding goes. Say in the CHANGELOG what was removed. BOARD.md's "Still to be settled" line lists every A/B switch left in the game.
7. **Build, commit, push:**

   ```
   node tools/build.mjs
   git add <the files you changed> dist/counterstance.html
   git commit -m "..."
   git push origin main
   ```

   **Never `git add -A`.** Other sessions (the trailer, other devices) work in the same folder, and `-A` sweeps their files into your commit. On 2026-10-01 it committed the `music/` songs, which the live site then served publicly until `.vercelignore` blocked them. Anything that isn't the game must also be in `.vercelignore`.

   Use a descriptive message; end it with your co-author line if your harness asks for one. Then check the Vercel deployment reaches READY.

   **Cloud sessions** (Claude Code on the web) are given their own branch to push to. That push is not a deploy: say in the report that the user has to merge it into `main` before it's live.
8. **Report to the user:** what changed, how to try it (keys, the Playground station, the Tab menu), what was measured, what wasn't checked, and any question. Keep questions plain.

## 8. Testing: the harness

**The quick way: `node dev/check.mjs`** (or `npm run check`). One command, no browser tab, the same answer on every machine, and it works in a cloud session too:
- it checks syntax, the boot list and the build; lints every animation clip through the real solver (`clips`: limbs that can't reach, blade angles that wrap); checks that every line of the user's feedback is in `docs/FEEDBACK.md` (`feedback`); then boots the game headless (Chromium through Playwright, three r170 from `node_modules`) and runs every check in `dev/checks.js`: the modes, the stations, each enemy, the parry, each Counter, each ability, movement, bindings, determinism, restarts, charge level 3 in both modes, the two finisher kills, the cutscene;
- options: `--only a,b` · `--perf` (draw calls, triangles, shaders compiled mid-play; a few minutes) · `--shots` · `--bench` (the defence benchmark) · `--save-baseline`;
- results in `dev/shots/check.json`; exit code 1 on any failure;
- **set up once per machine: `bash dev/tools/setup.sh`** (`npm run setup`): the node tools, Playwright's Chromium, and the Python environment for reference tracking. A cloud session's SessionStart hook installs the node part. The cloud container can't reach jsDelivr, which is why three comes from `node_modules` there.

**One experiment, headless: `node dev/tools/run.mjs dev/scenarios/<name>.js [--arg k=v]`.** A scenario is a file of harness code (the helpers below are in scope; `return` a result); it runs on the machine's real GPU (Metal on the Mac), so captures look like the game. `dev/scenarios/smoke.js` is the example. Use this instead of the preview pane for anything you'd have typed into a console.

**Proving a refactor changes nothing: `node dev/tools/run.mjs dev/scenarios/fingerprint.js`.** It plays a fixed script for both heroes (Vee's string, launcher, charge, level 3, the wheel, parries, a Counter; Clyde's shots, gun-fu, breaker and reload, a form, parries) and folds every frame's body, pose and enemies into a hash per segment. Same code, same hashes, every run (it reseeds per segment, `__reseed`). Run it before and after: any segment that changes changed behaviour. Making a 3D object draws random numbers for its id, so building something earlier or later shifts the sequence (build it before the script starts).

**Animating from a reference** (the user, 2026-10-01: "If I give you a refrence you should be able to animate it 1:1"): `docs/TOOLING.md` §6. Track the clip (`dev/tools/ref_pose.py`), convert it to a clip with its error measured through our own solver (`dev/tools/pose-to-clip.mjs`), then look at it beside the reference (`dev/scenarios/compare-ref.js`). Never call a pose done from the numbers alone: look at the comparison sheet.

**The user's feedback:** every line of `TEST_FEEDBACK.md` gets a row in `docs/FEEDBACK.md` (FB-###: their words, then built / approved / open card / question / noted). `node dev/tools/feedback.mjs` lists anything missing. Do this first when a new batch arrives, before building.

What the checks can't judge is feel, a pose or a sound: those still need frames you look at, and the user. `docs/TOOLING.md` maps the tooling against the research.

**The Lab** (`dev/lab/`, http://localhost:8767/lab through `dev/serve.py`): creative tools on top of the running game, for the user and for you. Sound (render, see, compare and build sounds from `audio.js`'s own kit), Particles (every FX call, a composer, fire on every parry), Cloth (rope tuning, a better solver, a cape), Motion (pause, step, fixed cameras, paths, a move measured: blade speed vs the strike key and the hit, IK clamps, a clip lint), Music (the user's stems mixed by the fight's heat). **Headless:** `node dev/lab/report.mjs sound "Sound.parry({})"` (a spectrogram and the checklist), `motion s1 s3` (a chart and numbers), `smoke` (every tab; run it after changing the Lab). Use it before changing a sound, an effect or an animation: measure first, then change, then measure again. Details: `docs/TOOLING.md` §5.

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
- **The game shares `Math.random` with three.js** (CS-170): every new 3D object takes four random numbers for its id, and the title screen draws for however many real frames it gets. Anything made for the first time (or earlier, or later) shifts every random thing after it. A script that must repeat calls `__reseed(n)` where it starts and makes what it needs before it measures (`dev/scenarios/fingerprint.js`).
- **Cached sounds render in the background** (CS-183): a sound's first call plays live while its takes render, and the render only finishes between `__run` calls (it's async). To measure the cached path, `await Sound.prebake([...])` first. The bake rolls its own dice, so it never shifts the game's random sequence.
- **A Playground restart doesn't reset everything** (`node dev/check.mjs --only restart` lists it: `Player.backstep`, `parryVar`, `hitTick`...). A repeatable test resets those (`fresh()` in `dev/checks.js` does).
- Phone checks: `resize_window` with the mobile preset emulates touch. `Touch.on`, `R.renderer.getPixelRatio()` and `Touch.dynScale` tell you what the phone gets. Reset to desktop when done.

## 9. Performance and settings

- **Phones matter:** the auto resolution (`Touch.dynScale`) steps down when frames run long, and climbs back while holding 60.
- Pool what you spawn (FX is instanced; enemy smears are pooled). Don't allocate in per-frame paths.
- **A new effect gets a setting:**
  1. a default in `Settings.DEFAULTS` (input.js);
  2. a row in `index.html`'s settings panel (copy an existing `.set` row, with ids `s-<id>` and `o-<id>`);
  3. wiring in `menu.js` with `range('<id>', '<setting>', fmt)` or `check('<id>', '<setting>')`;
  4. reading it with `Settings.get('<setting>')`.

  The global scales `motionFx`, `flashes`, `shake` and `hitstop` should also scale any new motion, flash, shake or freeze.
- Rendering: the scene draws into a 4× MSAA target (WebGL2). `R.render` makes sure the scene lands in that target each frame; keep that if you add passes.

## 10. Documentation rules

Every pass updates these (skip one only if it truly doesn't apply):

| File | What to write |
|---|---|
| `docs/FEEDBACK.md` | A row per line of a new `TEST_FEEDBACK.md` batch (their words, then where it went); update the status when it's built |
| `docs/CHANGELOG.md` | A new entry at the top: `## YYYY-MM-DD · Title`. Then **Asked** (the user's words, quoted), what was built (bullets, with numbers), and **Checked** (what the harness measured, and explicitly what was **not** checked). |
| `docs/GDD.md` | Update the system's section to match what's built. Keep a short "History (superseded)" line when you replace a design. |
| `docs/RESEARCH.md` | Any reference researched (§6) |
| `docs/QUESTIONS.md` | Anything undecided, numbered, in plain words. Move answered ones to an "Answered" list with the answer. |
| `docs/TO_TEST.md` | A checklist block for the user with concrete steps ("Tab → Caster, press attack on the ground...") |
| `docs/STORY.md` | Anything story-related: decisions go in v5's "Agreed" list; the story itself lives in `Storyboard.md` |
| `BOARD.md` | Move cards between columns, add new cards (`CS-###`, never reuse an ID), add a line to the session log, and update "Last updated" |

Style for docs: plain, specific English. Absolute dates (2026-09-28, never "yesterday"). The user's words in quotes. Numbers where they exist. Headers and short bullets rather than walls of text.

## 11. Things that have gone wrong before (don't repeat them)

- **Rotating a group about the world origin:** `group.rotation.y += twist` every frame made hit enemies vanish. Rotate absolutely and compensate the pivot (see `Enemy.render`).
- **A comment placed on the same line as code** in a replacement swallowed the code after it. Put comments on their own line when splicing.
- **A moved line took the first line of a neighbouring multi-line definition** and broke anims.js. Check the surrounding lines of any block you move.
- **Fixed-length timing windows that didn't match the real duration** (the catch cut assumed 0.7 s; the yank takes about 1 s). Derive windows from the actual motion.
- **Quantising or slowing the player** in any form; overusing ink frames on flow moves; long silences without visuals that sell the anticipation ("long pointless silences don't feel great").
- **Multi-agent runs** died on the session limit and lost the work.
- **Screen-wide noise or grain**, and anything else that dirties the black on an OLED screen.
- **Shipping a character checked only by numbers** (2026-10-02, Clyde: "did u test anything before u shipped it"). The script measured damage with enemy guards switched off and looked at still poses; in play his arms were Vee's sword poses, fast clicks were dropped, guards stopped every round and a phantom blade trail swung with him. Before shipping anything the user will *play*, watch it in ordinary play (idle, run, jump, slide, get hit, every new action) on contact sheets from more than one side, with the game's real rules on (guards, AI, cooldowns), and make each bug you find a check.
- **A sound that builds its own chain, forty times a second** (2026-10-02, the akimbo: "as soon as too many audios play, the game lags and then the audio goes mute"). Each new-set sound makes its own compressor and oversampled shaper, fine once, ruinous in a stream: Twin Storm took 35% of the audio thread. Before shipping anything that fires a sound many times a second, measure it (`node dev/tools/run.mjs dev/scenarios/akimbo-audio.js`, `sound-cost.js`) and put it in `HOT` (audio.js) so it's cached. A held sound sends a new target only when its value moves (`glide`).
- **Lighting characters flat and full** (2026-10-03, the heroes dressed: "that looks horror ... the animation flaws are more obvious than every"). The ink silhouette sold the animation because the dark hid every lump, seam and pose flaw. Bright, evenly lit, flat-coloured bodies show them all. Keep figures dark-dominant and let colour be something the light finds (a coloured shadow, a key that rides with the camera, the rim tinted by the material, an ink outline), and judge it on full-size frames from the play camera before shipping. The user expects these art calls to be ours: "take my ideas, but be still smart enough to pull it off in the best way possible". Then they chose shadow shapes (2026-10-03): the heroes are near-black with a crisp rim, colour only in the light, no faces; emotion is body language (`manner`).
- **Answering a question the user didn't ask** with a big unrequested rework. If you have a bigger idea, offer it as a menu of options (the user likes choosing).

## 12. Two agents in one repo

The user runs more than one agent on Counterstance (Claude Code and Codex, 2026-10-03: "if you can give me or codex directly a task to delegate that way you can both work together in harmony").
- **Claim your card** on the board (IN PROGRESS, with your name) before you start, and pull first.
- **Handing work over:** write a brief in `docs/tasks/` (the user's words, what to build, which files are yours and which aren't, what "done" means; `docs/tasks/CODEX_CS-181_SHAPED_DESTRUCTION.md` is the model). The user passes it on.
- **Stay in your files.** When you need a change in the other agent's files, write the exact lines in your report and let them apply it.
- **Card numbers:** pull, then take the next free number on `main` (two sessions both took CS-177 on 2026-10-02).
- **Pushing:** `git pull --rebase` onto `main`, run `node dev/check.mjs` again, then push. Never `git add -A`, never force-push `main`.
- **Worktrees:** don't leave one with uncommitted work behind (`pose-polish`, from 09-30, can no longer merge cleanly). Commit it to a branch, or discard it and say so.

## 13. Where to find more

- `BOARD.md`: status, priorities, blocked items, the code map, the session log
- `docs/GDD.md`: every system's design
- `docs/OVERVIEW.md`: the game start to finish
- `Storyboard.md`: the story itself (one living document); `docs/STORY.md` (v5: what's agreed, and each round's discussion), `docs/LORE.md` (settled lore), `docs/PROJECT0.md` (the Project_0 canon), `docs/TIMELINE.md`
- `docs/CHARACTERS.md`: what to account for in the character redesign (CS-006): the user draws, the LLM builds; the silhouette stays
- `docs/RESEARCH.md`: every reference, with sources
- `docs/QUESTIONS.md`: what's undecided
- `docs/TO_TEST.md`: what the user still has to play
- `dev/refs-analysis/` and `docs/figures/`: tools to measure the user's reference clips and tracks and compare the game's music and sounds, and the charts they made
- `docs/refs/`: research the user shared from other models (two GPT papers). They're leads, summarised and checked in RESEARCH.md; verify before relying on a claim.
- `README.md`: running it, and the controls
