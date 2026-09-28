# Counterstance: the board

**Last updated:** 2026-09-28, late night (merged to main: the new Flame Dance and Weight from force; the Star's beam, lighting and charge-up praised).

This is the single place that says where everything stands. **Every session updates it before it ends.** It works like a Jira board in one file:
- a card has an ID (`CS-###`), a status column, an area, and links to the docs;
- a card moves between columns; it is never deleted (DONE and REJECTED keep the history).

**Columns:**
- **NEEDS THE USER:** blocked on a decision or an answer.
- **READY:** decided and designed, not built.
- **IN PROGRESS:** being built right now.
- **TO TEST:** built and checked by script, waiting for the user's hands.
- **DONE:** the user played it and approved it.
- **REJECTED:** the user said no; don't bring it back.

---

## 0. How to resume (read this first in a new session or with another model)

**Agents: [AGENTS.md](AGENTS.md) is the detailed working guide** (rules, architecture, the harness, how to make and document a change). This section is the short version.

**The project:** Counterstance, a stylised 3D samurai parry-action game.
- A lone swordsman (in the story, a newlywed pair, Vee and Clyde) on the night rooftops of Love Town, a dead honeymoon colony on Pluto.
- Every threat can be parried; parries store **Weight**, and Weight is spent on **Counters** and **abilities**.
- It's co-op first (two players, online by room name), on every platform (desktop and phone, installable as a PWA).

**Where things are:**

| What | Where |
|---|---|
| The game (the base, the real project) | `D:\code\MeProjects\Counterstance3D_Opus5.5_Test` |
| GitHub | `SheruShafiq/Counterstance` (branch `main`) |
| Live build | **https://counterstance.vercel.app**. Vercel project "counterstance" auto-deploys `main`: **a push is a deploy.** |
| The older 2D build (reference only) | `D:\code\MeProjects\Counterstance_Opus5.5_Test` |
| Tech | Three.js r170 from jsDelivr, classic `<script>` JS files in `js/`, all sound synthesized in code (`js/audio.js`, `js/music.js`), no build step to run it |
| Single-file build | `node tools/build.mjs` writes `dist/counterstance3d.html` (commit it with each pass) |

**Read, in this order:**
1. this board;
2. `docs/GDD.md`, the design and the **source of truth** (sections marked SETTLED / PROPOSED / OPEN);
3. `docs/STORY.md` (v2 is current);
4. `docs/QUESTIONS.md` (what's still undecided);
5. the top of `docs/CHANGELOG.md` (the last 3 passes);
6. `docs/RESEARCH.md` for any reference you touch;
7. `docs/LORE.md` for the settled lore;
8. `docs/TO_TEST.md` for what the user still has to play.

`docs/OVERVIEW.md` walks the game start to finish; `docs/VISION.md` is historical.

**Running and testing:**
- Serve: `python dev/serve.py 8767` (no-cache, and it saves harness captures to `dev/shots/`). Open http://localhost:8767.
- **The harness** (a fake clock; the preview pane often doesn't tick `requestAnimationFrame`), in the page console:
  - `await import('/dev/drive.js')` loads `dev/harness.js`;
  - `Game.startPlayground(9)` opens the dojo;
  - `__run(seconds, eachFrame)` steps the game;
  - `place(x, z, camYaw)` puts the player somewhere;
  - `tap('Mouse0')` or `hold('KeyE', true)` press keys. A *held* mouse button also needs `Input.mouse.b[0] = true`;
  - `Enemies.spawn('ronin' | 'brute' | 'gunner' | 'caster' | 'dancer' | 'duelist', x, z, {})` adds an enemy;
  - `__shot(name)` saves a frame; `__cell` + `__sheet(name)` make contact sheets;
  - `__errs` collects errors;
  - `Sound._measure(fn)` gives offline peak and RMS levels (sound can't be heard here).
- Check syntax with `node --check js/<file>.js`.
- For edits, use Python or bash. PowerShell's `Set-Content` corrupts UTF-8.

**The user's standing rules** (they override defaults; the reasons are in GDD and CHANGELOG):
1. **Document every pass:** CHANGELOG entry, GDD (the design), RESEARCH (any reference), QUESTIONS (anything undecided), TO_TEST (anything new to play), STORY if it touches story, **and this board**.
2. **Research every game, show, film or artist the user names** before designing from it, and log it in RESEARCH.md with sources. Don't design from a vague memory. References are *approaches*, never scripts: "not a one-to-one recreation".
3. **One parry.** Pressed or carried by the Wall, every parry has the same code path, sound, look and freeze. **Never slow motion on a parry.** Freezes are capped at 55 ms. Every parry cuts the world's light (lights out, welding sparks). The sound is Ashina's struck-steel ring.
4. **Slow motion only in solo, never in co-op** (`Time.coop`); co-op gets alternatives.
5. **The camera never turns by itself.** Position offsets, lag and composed shots that glide back are fine.
6. **Everything is player driven.** Counters are *played*, not watched. Never take the controller away; no cutscene Counters; no "whip back to gameplay". The only scripted exception is the finale.
7. **Perceived speed and impact over simulation.** The standard is **Arifumi Imai's Attack on Titan action**, with ufotable (Fate HF II, Demon Slayer) as the visual north star. Poses are stylised samurai katana work, never realistic.
8. **A unique sound for every action.** Sounds follow the profile in memory and RESEARCH (Fire Force and Fate HF recipes). **Right now: don't touch existing sounds** (Q44). The user is happy with them.
9. **Every effect has a setting** (a toggle or a scale). Phones must perform (target 120 fps on an iPhone 15 Pro).
10. **Design everything for co-op from the start.**
11. **No multi-agent workflows or subagent fan-out.** The user's plan hits its session limit; work inline.
12. **Privacy:** Counterstance is set in the universe of the user's story Project_0 (`D:\code\MeProjects\project_0`).
    - Never spoil its central twist (it isn't written anywhere in this repo; keep it that way).
    - Never copy personal details from its README (it holds a home address) or from Report.md.
    - Nothing from Project_0 goes into this repo except the story study notes in `docs/PROJECT0.md`.
13. **Commit and push** at the end of each pass (the user expects the live build to update). End commit messages with the co-author line the session asks for.

---

## 1. NEEDS THE USER (blocked on a decision)

| ID | Card | Area | Where |
|---|---|---|---|
| CS-003 | The grade becomes pitch OLED black, but only once the final visual direction is settled (deferred, 2026-09-28) | Visuals | QUESTIONS 59 |
| CS-005 | Gun combat for Clyde: later ("we'll get to that eventually") | Combat | QUESTIONS 61 |
| CS-006 | The character redesign: schedule its session. **Read docs/CHARACTERS.md first:** the constraints (no modelling or keyframing by the user; sketches as input; the silhouette stays), the sketch-to-game pipeline, a continuous body, clothing, motion and lighting tricks, the technical checklist and the questions for the session | Art | QUESTIONS 62, docs/CHARACTERS.md |
| CS-008 | React to the world-building-in-the-montage proposal and the co-op synergy ideas | Story | STORY v2 |
| CS-009 | The ending music: heard, "nothing like" the references (Q72). Why is now measured (RESEARCH "A second look"): nearly mono, a nasal middle, the same rock beat every bar, flat and loud, the wrong tempo after the drop, silence where the reference sweeps. Pick a route | Music | QUESTIONS 72, 75; CS-111 |
| CS-010 | Sheathing and carrying the sword (a parry as an iai deflect?) | Combat, animation | QUESTIONS (sheathing) |
| CS-011 | How several chargeable Counters relate to tiers and stored Weight | Counters | QUESTIONS 2 |
| CS-012 | Split screen (parked; co-op is online only for now) | Co-op | QUESTIONS 1 |
| CS-109 | **The Star after the second look** (keep its giant beam, lighting and charge-up: the user loves them): its aftermath held on the horizon (the star turning into gun-sight rings, its flare a line across the screen) and colour inversions in its release. The Flame Dance half is built (CS-113). Also still open: the Flame Dance's existing sounds (Q73 h) | Counters | QUESTIONS 73 (f, g, h); RESEARCH "A second look" |
| CS-110 | Fast colour cards against the flash limit (about 3 a second) | Accessibility, Counters | QUESTIONS 74; with CS-055 |
| CS-111 | The finale music's route: fix what code can fix, real instrument recordings, or produced music in layers | Music | QUESTIONS 75; with CS-020 |
| CS-112 | Small speakers: our biggest sounds are about 85% deep bass, about half as loud on a phone speaker | Sound | QUESTIONS 76; with CS-050; TO_TEST |
| CS-013 | Catch cut: the user said "kinda, not really". Keep, fold into the wheel, or retire? (Untested since the invisibility fix.) | Combat | TO_TEST |

## 2. READY (decided, not built), in rough priority order

| ID | Card | Area | Notes and where |
|---|---|---|---|
| CS-020 | **The adaptive score and "the bowstring"** | Music | "VERY important" (Q45). A procedural combat score: layers by heat; a withheld string voice; the Counter gather as a Shepard build; the resolution on the exact release frame; the grid restarts from it. Never quantise a player action. RESEARCH "Music that waits for the player". Build a prototype for audition first (taste risk). |
| CS-021 | **Full graphics settings on every platform** (The Last of Us Part I as the benchmark) | Settings | Presets, render scale, upscaler and sharpness, frame cap, MSAA, bloom, shadows, fog, rain and particle density, FOV, and so on, on phones too (Q49). |
| CS-022 | **Safety net:** a crash, or under 10 fps for a few seconds, resets settings to the recommended ones for the hardware | Settings | Q49. Detect a crash with a "session running" flag in localStorage that a clean exit clears. |
| CS-023 | **FSR 1 upscaler** (EASU + RCAS) for phones | Render | MetalFX isn't reachable from the web. RESEARCH "Upscaling on phones". |
| CS-024 | Phone quality tier (half-res bloom, a lighter sky, FX density) | Render | Q49 yes. |
| CS-025 | Touch layout editor (drag to arrange, CoD Mobile style) | Touch | Q49 yes. |
| CS-026 | Diegetic story HUD (health after damage, Weight on the scarf, streak on the blade, posture as cracks) | HUD | Q48 yes. The scarf may change, or only one hero wears one. |
| CS-027 | **Finishers v2:** the killing blow is the finisher (a kill version of whatever move killed, by context); short and asynchronous, no lockout; named enemies get a verb-specific death | Combat | Q41. RESEARCH "Finishers that don't take the controller away". Depends on CS-004 for the look. |
| CS-028 | One impact-hierarchy table (light, medium, heavy, critical, narrative → hit-stop, camera, deformation, audio priority, **music ducking**) | Feel | GPT paper (RESEARCH). Consolidates values already spread through the code. |
| CS-029 | **Visual pass: the OLED look** (true black, amber and fire highlights, always night) | Visuals | Q47. Blocked on CS-003 for the teal question. The user: "we'll work on them separately". |
| CS-030 | **Story mode rebuild** from scratch (STORY v2): the montage, the club chapter, the chapters after | Story | Sub-cards CS-031 to CS-036. |
| CS-031 | Dialogue system: linear lines, the Hollow Knight approach (short, NPCs changing per visit), plus hold interactions | Story | STORY v2 and v1 §4 |
| CS-032 | Unlock gating: start with walk, sprint, the basic string, a level-1 charge and a tier-1 Counter; everything else unlocked by the story, each with a showcase room | Progression | STORY v2; the user agreed to the system and the order (2026-09-28) |
| CS-033 | The solo partner on autopilot (always together, no switching) | AI | STORY v2 |
| CS-034 | Co-op synergy without time (In Step grown up, handoffs, covering fire, merged Counters) | Co-op | STORY v2 ideas; needs CS-008 |
| CS-035 | The club chapter (Chapter 1): the dance, the music turning, the screams, lights out, glowing eyes, 20-50 slow enemies, a mid-fight unlock | Story | STORY v2 |
| CS-036 | Retire Night One, the Burning Ward and Kagerō when the new story lands | Story | STORY v2 |
| CS-037 | A Counter inspired by the wheel | Counters | The user's idea (GDD 3.4) |
| CS-038 | Near-infinite abilities for a short time, for extended air play | Combat | GDD 3.4 "Later" |
| CS-039 | The finale (the last Counter, "Vow" and "The End") | Story | **Don't build until asked.** LORE.md, memory. |
| CS-043 | **The Action Director:** moves describe intent (kind, tier, point, one force vector, importance, kill), and one layer orchestrates hit-stop, camera, lighting, impact frames, sound, ducking, haptics, delayed debris and music on shared beats; presentation tiers P0-P6 | Architecture | GPT bible (RESEARCH). Absorbs CS-028. A foundation for CS-027 and CS-020. |
| CS-044 | Sim body vs render body: render-only stretch, weapon scale, holds, root offsets; then smears (stretch, multiples, a silhouette proxy) prototyped on the dash-slash, a Thunderclap leg and the grapple spin only | Animation | GPT bible; Guilty Gear Xrd (GDC 2015) |
| CS-045 | A frame-step presentation debugger (step frames; show the sim vs render root, hitboxes, force vector, action phase, hit-stop timers, music beat) | Tools | GPT bible: "more important than another effect" |
| CS-046 | A/B layer toggles per action (animation only → + reaction → + hit-stop → + camera → + VFX → + audio → + music) | Tools | GPT bible |
| CS-047 | Directional VFX (spark fans along the meeting angle, dust along the ground) and persistent marks (scars, seams) | VFX | GPT bible |
| CS-048 | Presentation-only holds in co-op (hold the local render pose, not the shared clock) | Co-op, feel | GPT bible; needs CS-044 |
| CS-049 | The mercy body: fade the hat and accessory rims too, and check every enemy build lies down cleanly | Combat | Found 2026-09-28 |
| CS-050 | **A sound pass** (Q65, the user: yes): a priority system (ranks, voice limits, ducking) and **hits that grow with the charge** ("independent of how much you charge an attack the sfx is roughly always the same") | Sound | The user unlocked touching sounds for this |
| CS-051 | **Heroes as instances:** Player and Combat become per-hero objects with their own parry state, streak and Weight, each driven by a controller (keyboard, pad, touch, AI, network) | Architecture | The review, 1.5. Needed before the autopilot partner (CS-033), Clyde and the duel |
| CS-060 | Co-op security: a private room code instead of the shared "LOVETOWN" | Co-op | The user: "we'll bother with proper security later" |
| CS-052 | **Automated tests before deploy:** a headless Node suite (three from npm) with the review's checks: reading beats mashing, no binding shared on a device, the co-op world never stops, on-screen prompts match their actions. Deploy `main` only when green | Tools | The review, 4 and 5.7 |
| CS-053 | The duel's netcode: both machines judge their own parries, so a player-vs-player duel needs one authority (a host-judged duel with lag compensation, or rollback) | Co-op | The review, 1.3. Decide before the duel chapter |
| CS-054 | The world vs the lore: Pluto has no rain, lightning or open fire. The review's fix: Love Town is domed, and its honeymoon weather engine, hacked, is the hazard system | World, story | The review, 1.6. For the story's world pass |
| CS-055 | Photosensitivity: a boot warning, and rate-limit the ink frames too (only colour frames are limited; the Star fires one every 70 ms) | Accessibility | The review, 4 |
| CS-056 | Audio latency calibration (Bluetooth headphones add more than the 150 ms window) | Settings | The review, 4 |
| CS-057 | Self-host three.js and the fonts (no CDN at runtime) | Tech | The review, 4 |
| CS-058 | Dead code: the old waves (game.js), `updateMend`, `Threats.crescent`, the click flurry, `snapFX` | Code | The review, 2 |
| CS-059 | The finale's hold: survive a focus loss (don't clear held keys or kill the survivor on a notification), and offer the hold-or-toggle option | Story, input | The review, 2 and 4; build with CS-039 |
| CS-040 | README controls table: the rest of it is stale in places (the Counter row predates the Thunderclap map) | Docs | README.md |

## 3. IN PROGRESS

Nothing. (Air combat pass 3 and the wheel were finished 2026-09-28 and moved to TO TEST.)

## 4. TO TEST (built, checked by script, waiting for the user's hands)

The full checklist with steps is `docs/TO_TEST.md`. By batch:

| ID | Batch | Date | Items |
|---|---|---|---|
| CS-114 | **Weight from force** (the user: "Good job on the parries scoring") | 09-28 | A parried blow is worth (damage/12)^1.25 Weight: a beam 5 instead of 20, a brute slam 2.6, One Cut 5.7; the streak counts a beam by force too. Benchmark: perfect reads 70 Weight, mashing ~0 |
| CS-108 | **The dodge and healing** | 09-28 | Backstep-only dodge with the winded penalty (spam 13 → 305 damage in the benchmark); parries don't heal; Arcade waves bring you up to 40% |
| CS-107 | **After the outside review** | 09-28 | Pad use on L3; the Wall no longer carries you mid-charge; the Thunderclap prompt and same-spot clicks; co-op Counters don't freeze the world; signature held poses; the site no longer serves the docs |
| CS-106 | **Light shafts, ink speckle, kills by faction, the Arcade's skippable break** | 09-28 | Shafts on heavy parries and Counter peaks; spatter in the ink frames (both with settings); mercy finishers on townsfolk, brutal ones on aliens (Tab → Alien); attack to start the next Arcade wave |
| CS-100 | **Air combat pass 3 and the wheel as the air game** | 09-28 | The wheel from the ground at a flyer (kick 8 m, drop); in the air at anyone; charged (level 1 free, then 5 Weight a level); with no target (down into the ground); hyperarmor. The air string (rise, turn, split, send-off); the hang by connecting; the send-off earns a wheel; **Enemy Step**. **New poses not checked by eye.** Animate on twos is now a setting, off. |
| CS-101 | The playtest batch | 09-28 | The Thunderclap map (isometric, points per level, 100 flashes at level 10); the Star's damage zones; the grapple letting go on a stall; the dive wave's Weight cap; the invisible-enemy fix; the blade flick, idle glance and low-health hunch; phones (4× MSAA, higher resolution, no grain) |
| CS-102 | The Imai standard | 09-27 | Swing camera, fast-landing skids, 2-frame squash, lingering arcs, elite blink, shake only on the beats, the jump-peak hang, gas bursts, the camera pulling back with speed, the catch cut |
| CS-103 | **The presentation pass** (the biggest unknown: every hit, parry, kill and finisher changed) | 09-27 | The contact-frame hit-stop, the victim hold and tremble, rotational shake and snap kick, ribbons, cut sounds (tear, pitch climb, punish layer, phone exciter), heavy parries sold without longer freezes, the grade and floods, ta-ta… TAAN finishers, kill confirms, the last-kill full stop, boss stills, enemy smears and the parry-only tell, Counter cameras, the heartbeat, wave-intro slams, the touch parry colours and haptics, story verbs ×3, the death beats, menus sliding in |
| CS-104 | Earlier, still unconfirmed | 09-26/27 | The quiet small landing; the phone dive fix (and jump/dash cancelling a charge); abilities pass 2 (hold Q to choose, tap Q to use); the Playground menu (Tab); the loading veil and the Dynamic Island (**never tried on a real iPhone**); casters cut where they float |
| CS-105 | Co-op only | 09-26 | See TO_TEST "Co-op only" |

## 5. DONE (the user played it and approved it)

| Area | What (the user's words where they gave them) |
|---|---|
| The parry | One identical parry, lights out, welding sparks, Ashina's ring; the varied parry animations; ground cracks under a charged jump |
| Counters | The chargeable Counter ("translated sooo well into 3D"); **the letterbox during Counters** ("absolutely phenomenal"); the Star rebuilt as played ("PERFECT"), and again 2026-09-28: "There's something about the star's giant beam, lighting and chargeup that I love so much" (keep all three in any Star rework, CS-109); the Flame Dance, you make every cut; **the new Flame Dance** (2026-09-28: "10/10 the new dragon is FANTASTIC. Love it, love it, love it"): the ribbon dragon with its wound marks, black beat, line of light and the coil round the ones it hit, and its new sounds (the originals stay behind the two settings and N in the Playground) |
| The wheel | "Extremely fun ... our answer to all air combat" (the first version; pass 3 is in TO TEST) |
| The grapple | Pathfinder-style, always fires, misses reel back: "soo good, it's beautiful"; the spin cut during the grapple ("I do love the spinning swords") |
| Big air | "The flight up and down are incredibly impactful, love 'em"; "I love the feeling of diving and high jumps" |
| Combat | Enemies guarding ("ITS SO GOOD"); the One Cut boss ("exactly as fun as I wanted"); the follow-through lunge ("I LOVE IT"); hard lock; damage numbers |
| The HUD | The animated HUD: "I love it, it feels great to work in" |
| Sound | The SFX work overall; the title's blade draw; the 2 km fall ("the build was CRAZY"); the charged-run and superhero-landing sounds; the footsteps |
| Movement | The tap-latched sprint and Iansan charge; the Apex slide; the camera bob with footsteps; horizontal rain in the charged sprint |
| Platform | The PWA ("INCREDIBLY native"); the new title menu; co-op played by the user and their wife on two MacBooks |
| Fixes | The dive wave charging forever on phones; the invisible latched enemy (fixed; untested by hand) |

## 6. REJECTED (don't bring back)

| What | Why / when |
|---|---|
| Slow motion on parries or the Wall; ambient slow-mo | 2026-09-23/24: the parry must never feel slowed |
| The camera turning by itself | Standing rule |
| Cutscene Counters; multi-second cinematics with cuts; a "whip back to gameplay" | 2026-09-25 and Q43: everything is player driven |
| Anime frame rate everywhere (animating on twos) | Q42, 2026-09-28: "frame rate remains standard game" (kept as an optional setting, off) |
| Film grain / white noise over the image | 2026-09-28 (a slider, off by default) |
| Ink impact frames on flow moves (wall kicks) | 2026-09-25: only on weighty moments |
| Recorded samples; retro/8-bit synth; sine "pews" and whistles for physical actions; the first harsh "jet" | Sound profile (memory) |
| The air string: mirrored left-right cuts forever; the slow hover; a hop per cut; forcing a slam at the end | 2026-09-26/28 |
| Knocking a floating caster to the ground on an air cut | 2026-09-26 |
| The hold-and-scroll ability radial | 2026-09-26 (now hold Q to choose, tap Q to use) |
| FF7 Rebirth's time-based synergy system | 2026-09-28: doesn't fit co-op (open to an alternative, CS-034) |
| Dialogue trees; a long world-building cutscene opening; v1's "Yoko Taro dark" tone | STORY v2 |
| The current story content (Night One, the Burning Ward, Kagerō) | STORY v2: a proof of concept to scrap |
| Multi-agent workflows | The plan's session limit |

---

## 7. The code map

| File | Lines | What's in it |
|---|---|---|
| `js/main.js` | 15 | Boot |
| `js/game.js` | 454 | The loop, the modes (story night, Arcade, Playground), kills and the last-kill full stop |
| `js/player.js` | ~1400 | The hero: input, attacks and strings, the charged draw-cut, finishers, **the wheel**, the air string, Enemy Step, hits, small details (chiburi, glance) |
| `js/movement.js` | 1292 | GDD chapter 1: walk, sprint and rush, jump and charged jump, wall-run, climb, slide, dash, the grapple, the dive and dive wave, big air |
| `js/counters.js` | 715 | The Counter ladder: Release, Flame Dance, Thunderclap and Flash (the map), the Star |
| `js/combat.js` | 249 | The rules of answering: parry windows, the Wall, the chain, Weight (`Combat.debt`), the streak |
| `js/deflect.js` | 143 | The one parry's presentation |
| `js/abilities.js` | 260 | Abilities (heal, revive, shield, lance, launch, surge) on Q |
| `js/enemies.js` | 859 | The enemy types (ronin, brute, gunner, caster, dancer, duelist), AI, hits, twist, elites' blink |
| `js/hazards.js` | 515 | Everything else that can hurt you (all parryable) |
| `js/arcade.js` | 196 | Arcade waves (THE co-op mode) |
| `js/level.js` | 221 | The story night (a proof of concept, to be replaced) |
| `js/playground.js` | 211 | The test range: 10 stations, the dojo, the Tab menu |
| `js/world.js` | 501 | The rooftops, collision, `groundAt`, `clampInside` |
| `js/rig.js` | 456 | The procedural rig: IK, the kinetic-chain animator, figures, ropes, smears |
| `js/anims.js` | ~570 | Every pose and clip (`clip`, `K`, `P`, `PD`) |
| `js/render.js` | 485 | Renderer, lights (`Lit`), the ink character shader, the camera (`Cam`), the post chain (MSAA target, bloom, the ink post shader) |
| `js/fx.js` | 412 | The instanced particle engine, rings, slash lines, impact frames, words |
| `js/hud.js` | 398 | The animated HUD on a 2D canvas |
| `js/menu.js` | 293 | Title, pause, death, settings |
| `js/input.js` | 211 | Bindings and **Settings defaults** (`Settings.get`) |
| `js/touch.js` | 433 | Phone controls (Modern and Classic), assists, the dynamic resolution |
| `js/net.js` | 919 | Co-op over WebRTC (PeerJS room names) |
| `js/audio.js` | 1539 | Every sound effect, synthesized |
| `js/music.js` | 340 | A synth orchestra and sequencer ("Vow", "The End"); the base for CS-020 |
| `js/time.js` | 36 | Hit-stop, slow motion (solo only) |
| `js/util.js` | 125 | Shared math |
| `index.html` | | The page, the menus' markup, the settings rows |
| `sw.js`, `manifest.webmanifest`, `icons/` | | The PWA |
| `tools/build.mjs` | | The single-file build |
| `dev/` | | The harness, the scripted driver, the dev server (not shipped) |
| `dev/refs-analysis/` | | Measure reference clips and tracks, and render the game's music and sounds offline to compare (README inside) |
| `docs/figures/` | | Charts from the analyses (the music and sound comparisons) |

## 8. The session log (newest first; the CHANGELOG has the detail)

- **2026-09-28 (late night):** merged to main at the user's word ("go ahead and merge the new dragon and scoring system"). The user on the Star: "something about the star's giant beam, lighting and chargeup that I love so much".
- **2026-09-28 (late night):** Weight comes from the force you parry (CS-114): (damage/12)^1.25 per blow; beams by force; the benchmark still has reading beating every mash.
- **2026-09-28 (late night):** the user on the new Flame Dance: "10/10 the new dragon is FANTASTIC". CS-113 → DONE.
- **2026-09-28 (late night):** the Flame Dance's coil rebuilt: the dragon wrapped round the enemies it hit, climbing to the head over the crash (QUESTIONS 77 b).
- **2026-09-28 (late night):** the user liked the new Flame Dance sound, not the new dragon: the look and the sound have separate settings, N cycles three versions, the coil is shortened to 1.6 s; the shape is QUESTIONS 77.
- **2026-09-28 (late night):** the Flame Dance's new version gets new sounds (`kaguraSun2`, `flameBed`, `dip`, `dragon2`, `dragonCrash2`); the originals stay with the original; an A/B in the Playground (N, B, and menu buttons).
- **2026-09-28 (late night):** the Flame Dance after the second look (CS-113): ribbon dragon, wound marks, the black beat, the line of light, the coil that stays, `dragonCoil`; a setting; NET_PROTO 4. RESEARCH: the sound takeaways.
- **2026-09-28 (late night):** a second look at the user's references (Fate HF II, Excalibur, Hinokami Kagura, "Absolute Rage", Fire Force's sounds), measured from the files without the old notes; our "The End" and 17 sounds rendered and compared. RESEARCH "A second look", `dev/refs-analysis/`, `docs/figures/`; QUESTIONS 73-76; CS-109 to CS-112. Nothing built.
- **2026-09-28 (late night):** docs/CHARACTERS.md: everything to account for in the character redesign (CS-006), from a conversation about the stickman look; GDD 16 points to it. Nothing built.
- **2026-09-28 (late night):** the dodge (backstep only, winded), healing (none from parries; Arcade to at least 40%), the guard all round, `dev/bench-defence.js`; room names kept for now (security later).
- **2026-09-28 (night):** the outside review: privacy fixed (.vercelignore, PROJECT0 trimmed), four bugs fixed, co-op robustness, the GDD reconciled (a truth table), signature held poses; READY cards CS-050 to CS-059; decisions CS-016 to CS-019.
- **2026-09-28 (evening):** light shafts and ink speckle; mercy and brutal kills (factions); the Arcade's skippable break; the second GPT paper (the Action Director and friends, as READY cards); QUESTIONS 64-67.
- **2026-09-28 (last):** AGENTS.md (the detailed guide for any agent) and CLAUDE.md (which imports it).
- **2026-09-28 (late):** the wheel as the air game; air combat pass 3 (research-led); animate on twos off; research (the Odyssey's bow, finishers, air combat, openings, the GPT paper, upscaling); story v2; QUESTIONS 57-63; this board.
- **2026-09-28:** no grain; real 4× MSAA; sharper phones.
- **2026-09-28:** the first playtest batch: the Thunderclap map, the first wheel, the Star AoE, air hops, the grapple stall release, the dive wave cap, the invisible-enemy fix, small details.
- **2026-09-27:** the Imai standard applied; the animated HUD; the spin cut; the story proposal (v1); the presentation pass (six batches).
- **2026-09-26:** big air; air combat pass 2; abilities pass 2; the Playground menu; phone loading and the Dynamic Island; the grapple rework; phone controls; co-op passes 2-3.
- **2026-09-25:** Counters (Release, Flame Dance, Thunderclap, the Star); the combo passes; the movement pass; the sound profile; lore.
- **2026-09-23/24:** the 3D remake; one parry, lights out; the chain.
