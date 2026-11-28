# Counterstance

One game, and this one page. Every agent (Claude, Codex, Antigravity/Gemini) loads this first (`AGENTS.md` points here).
Updated **2026-11-28** after our full project reset: keep **Iteration 6**'s codebase in this folder and carve it clean (no Iteration 7
restart). Live at https://counterstance.vercel.app.

## Current Focus & Scope (2026-11-28)

- **Shippable scope:** Part 1 of `Storyboard.md` (Title → Home & The Oath).
- **The ONLY active target right now:** **30 seconds of the Club Fight (Beat `00:17`, behind `?slice=club`)**. Everything else waits
  until those 30 seconds look and play 10/10.
- **Paused until `?slice=club` sings:**
  - `?fall=2` planet/opening camera work (do **NOT** touch, revert, or stash its 15 dirty files in the working tree).
  - `engine/` native shell work (frozen until the Club Fight vertical slice is proven).
- **Active workflow:** Claude accounts implement cleanly scoped, non-overlapping tracks; Antigravity (Gemini) and the user direct and
  review every build side-by-side against `dev/targets/` and motion strips.

## Locked Visual & World Law (2026-11-28)

- **Binding visual targets (match these — no guessing from adjectives):**
  - Wide gameplay frame: `dev/targets/club_fight_wide.jpg`
  - Close parry/clash frame: `dev/targets/club_fight_close.jpg`
  - Hero weapons: `dev/refs/models-2026-11-26/weapons/vee_long_cutter_concept.png` and `clyde_bulkhead_concept.jpg`
  - Source hero/weapon models: `dev/refs/models-2026-11-26/` (all Nov 26 Meshy battle/wedding GLBs + weapon GLBs + T-poses)
- **One Unified Stylized Graphic Look (NO photoreal concrete grit, NO second photoreal PBR renderer):** Clean stylized dark
  architectural planes (disable `surface.js` photometric concrete noise under `?slice=club`), lifted scuffed reflective dark-metal
  floor catching warm amber & white reflections so pitch-black heroes silhouette sharply, crisp white Fresnel hero rims, AA on,
  selective bloom unlocked.
- **Unified Faceless-Shade Cast:** Every human on Pluto uses the *exact same* sleek stylized faceless-shade language (smooth
  featureless dark-matte pressure-suit heads with glowing eyes; zero realistic faces/skin/modern suits):
  - **Clyde & Vee:** Pitch-black matte skinsuits + pure-white eyes, flowing pure-white Weight circuit seams, stark white sashes.
  - **Normal locals / wedding guests:** Slate-charcoal draped working-class Pluto wraps + warm **amber** eyes and ear-light.
  - **The Taken (`00:17`):** Eyes & behind-the-ear implant ring snap to **electric blue**, with jagged crackling **electric-blue**
    overload veins as their bodies overdrive past human limits.
- **Reclaimed Sky-Dome Club (Year 7755 Tombaugh, Pluto):** Replaces the old rectangular `MOTOR / OFF` crawler depot under
  `?slice=club` (no tacky wall signs). Once an Earth-tourist observation lounge, now patched and jury-rigged by broke locals: soaring
  patched geodesic pressure-glass dome looking straight out at Pluto's icy ridge, pitch-black starry sky, the glowing **Solar Gate**
  ring, and the **Heart** spire; sunken circular scuffed metal dancefloor with inlaid amber seams; worn curved amber bar; scaffold DJ
  rig; half-dead concentric amber overhead light-rings. *(Save the Sub-Ice Megastructure concept for Beat 28, "The Works".)*
- **Weapons:**
  - **Vee — The Long Cutter:** 3 m industrial salvage katana (circular glowing guard core, 3 diagonal white vents, white-hot edge).
  - **Clyde — The Bulkhead:** ~0.95 m blast-door-wide industrial breach slab-cannon (3 stacked inline front bores, heavy wrapped
    greatsword hilt + bolted tubular side-rail brace handles for ramming/herding & absorbing recoil, glowing guard core & white rails).
- **Real Pluto (Attack on Titan bar — everything has a reason):** One ~2.8 km dome on Sputnik Planitia's shore; 1g inside is tied to
  the Heart's containment field (0.06g outside); 40 AU cold twilight/black sky outside, warm amber indoors; colonists live in sealed
  pressure-skinsuits under draped wraps (explaining mendable bodies, head-only real kills, and visible ear-implant LEDs).
- **Childhood montage (later):** 2.5D parallax illustrated plates (not 3D pencil capsules).

## Locked Combat & Animation Law (2026-11-28)

- **5-Verb Core (all controls remappable in `js/input.js`; drop Q ability wheel & 8-tier streak perks):**
  1. **Parry (`RMB`):** Universal answer to everything; rapid taps for flurries; builds uncapped **Weight** visible in suit seams.
  2. **Move / Traverse:** Vee = dash, wall-run, vault, aerial dive; Clyde = `Mass × Speed` sprint, low power-slide, aerial meteor.
  3. **Attack (`LMB` + remappable Clyde `Blast [E]` & `Meathook [F]`):** Vee = Long Cutter strings/hold-charge/super-dive; Clyde =
     tap `LMB` door-wide cleave, sprint/hold `LMB` Bulldozer Ram (herds crowds), `E` Triple-Bore Breach Blast (point-blank shred or
     recoil mobility), `F` Meathook reel/air-launch.
  4. **Counter (`Q`):** Vents built Weight in one directional nuke scaled by seam brightness.
  5. **Switch + Hold-Through (`V`):** Instant snap to an **in-process AI partner** (no hidden `<iframe>` second engine for
     `?slice=club`). Holding a charge/setup and tapping `V` lets the left-behind hero hold/execute synergies (e.g., hold Vee's dive →
     `V` to Clyde → Bulldozer-herd Taken patrons → dive impact).
- **Taken knockdown feel:** Fast, decisive arcade knockdowns/ragdolls first for the 30s slice (story mending/mercy rules & swappable
  Implant Tuning mods layer on *after* the base 30 seconds sings).
- **Break the 15-point puppet ceiling:** Drive `THREE.SkinnedMesh` 60-bone rigs (`dev/tools/blender/rig-model.py` CSR2 format) directly
  from real baked skeletal quaternion clips (`dev/motion/motionbricks/` / CMU / Cascadeur) and export the 15 gameplay `J` points
  *out* of the live skeleton so hitboxes, ragdolls, and co-op stay wired.

## How We Work

1. **Systems, not hacks.** Inspect what exists (`node dev/tools/systems.mjs`, `dev/tools/`, `dev/motion/`) before building anything
   new. Build reusable systems, never one-off patches.
2. **Judged against targets & motion.** Never judge animation or shaders on adjectives or a single still. Capture side-by-side shots
   against `dev/targets/club_fight_{wide,close}.jpg` plus dense motion strips / MP4s on the real **RTX 4090** via `dev/headless.mjs`
   (never SwiftShader on this PC).
3. **No piles.** Do not read or write `BOARD.md`, `docs/FEEDBACK.md`, `docs/TO_TEST.md`, `docs/RESEARCH.md`, or `docs/guide/`.
4. **Everyone works on `main` in `D:\code\MeProjects\Counterstance`.** No extra branches or worktrees. Commit ONLY your own edited
   files by explicit path (never `git add -A` or `commit -a`), never revert/stash other sessions' dirty files, and `git pull --rebase`
   before pushing if `main` advanced. Unplayed work stays behind a switch (`?slice=club`).
5. **One session, one job.** Finish your scoped track, verify on RTX 4090, commit & push your files, write a short plain report, stop.

## Hard Limits

- `D:\code\UnrealGameJam` is read-only; nothing from it ships in Counterstance.
- Spending money (e.g., fal) requires the user's explicit word each time. Official free tools/libraries do not — install & report.
- Private: `docs/PROJECT0.md` (twist never shown or stated in-game) and third-party reference films/music.
- Never ship unlicensed samples (replace TidalCycles `Dirt-Samples` in `music/club/`).
