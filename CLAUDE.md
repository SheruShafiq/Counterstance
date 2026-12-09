# Counterstance

One game, one page. Every agent (Claude, Codex, Antigravity/Gemini) reads this first (`AGENTS.md` points here).
Folder: `D:\code\MeProjects\Counterstance` · Live: https://counterstance.vercel.app · Updated **2026-12-08**.

## Current Focus & Order of Perfection

Work directly in the native **Playground Lab (`/#playground/1`, no query flags)**: one character and one mechanic at a time,
each brought to 10/10 before the next. Active order:

1. **Pure upgraded procedural Vee (`js/dress.js` and its parts `dress-heads.js`, `dress-builds.js`, `dress-suits.js`, `dress-vee.js`, `dress-figure.js`, 2026-12-09)**: rebuild proportions, silhouette and outfit (monochrome jet-black and charcoal battle look;
   no white sash, removed 2026-11-30), multi-strand Verlet hair, flowing cloth physics, expressive animated eyes, and a sleek **katana + hip saya**.
   The 3 m Long Cutter is dropped; keep Vee's fast katana stances, iai draw-cuts and flourishes (`js/vee.js`, `js/veemove.js`;
   since 2026-12-09 its parts: `vee-gait.js` gait, `vee-air.js` air and launches, `vee-combat.js` blade, `fx-cues.js` the cue runner).
2. **Vee locomotion**: walk, run, sprint, starts/stops, turns, dashes, slides, jumps, climbs (Station 2 Runway + other stations).
3. **Vee basic katana attacks & flourishes**: ground/air strings, hitstop, smears, chiburi/noto flourishes.
4. **Vee parry, flurry & specials**: universal `RMB` parry, uncapped Weight, Counters.
5. **Clyde** (heavy industrial silhouette + Blast-Door Bulkhead), then **Switch / Hold-Through**, then **the Taken & the
   Sky-Dome Club Fight** (`Storyboard.md` Part 1).

## Visual & World Law

- One unified stylized dark graphic look on WebGPU (`three r187`): crisp white Fresnel rims, selective bloom. No photoreal grit,
  no second renderer.
- Unified faceless-shade cast: pitch-black pressure-skinsuits, glowing eyes, white Weight circuit seams, white cloth only
  where a character's design has it (Vee has none). Locals: slate-charcoal wraps, amber eyes. **The Taken:** electric-blue eyes and overload veins.
- Real Pluto: Year 7755, Tombaugh dome on the shore of Sputnik Planitia. Story and world live in `Storyboard.md`.

## Canonical URLs & Flags

The ones to use. The code still reads older flags (the full list is `flags` in `dev/tools/repo-rules.json`); the pre-commit hook
refuses a new one. A new option is a Setting or a `Variant.defs` entry, not a flag.

- `#playground/1..10`: native Playground Lab (Station 1 Square, Station 2 100 m Runway, … Station 10 Dojo)
- `#viewer`: character / animation inspection viewer
- `#story`, `#town/<id>`, `#arcade/<n>`: campaign, district explore, arcade routes
- `?room=<name>`: co-op room invite
- `?gl=1`: WebGL 2 fallback · `?nosw`: clear the service-worker cache
- `?slice=club`: legacy Club Fight prototype sandbox, quarantined until the perfected Vee & Clyde fold back in
- **Paused (`?fall=2`):** that work is parked on branch `wip/fall2-paused` (commit 405e469a); `main` holds none of it.

## How We Work

- **Role split (the director, 2026-12-06):** the hub session plans, briefs and reviews. Gemini 4 Neon checks each plan before it is
  briefed (Copilot) and watches and listens to clips (Antigravity); only Neon can judge video and sound. Claude accounts
  (`claude-opus-5-5`, medium) implement cleanly scoped, non-overlapping tracks.
- **Systems, not hacks:** inspect what exists (`node dev/tools/systems.mjs`, `dev/tools/`, `dev/motion/`) before building new.
- **Real GPU visual proof, always:** test on the real RTX 4090 via `dev/headless.mjs` (never SwiftShader). Judge models and
  motion from multi-angle stills and MP4 videos, never from adjectives or a single still.
- **Clean git hygiene:** everyone works on `main` in this folder (no extra branches or worktrees). Commit ONLY your own changes (never `git add -A` / `commit -a`): where a file also holds another session's lines, stage your own
  hunks (`git apply --cached`) and commit the index. Fetch before pushing; push only on top of `origin/main`. Never revert or stash other
  sessions' dirty files.
- **Proof fits the change (the director, 2026-12-08):** "I made so and so change, I should test so and so things." Before a push run
  `node dev/check.mjs --only boot`; beyond that, prove only what this change could have broken, and say what you tested. The full
  check suite and scheduled builds are off until the focus changes.
- **Tools live in git:** a script used a second time moves to `dev/tools/` (or `dev/sound/`) and is committed with the work;
  `scratch/` holds outputs only. Vee's capture and gate: `dev/tools/vee-capture.mjs`, `vee-audit-capture.mjs`, `vee-cmp.mjs`, `vee-cuecmp.mjs`.
- **`scratch/` is ignored by git** (captures, strips, videos), so search tools skip it: open files there by exact path.
- **No doc piles:** `BOARD.md`, `FEEDBACK.md`, `TO_TEST.md`, `RESEARCH.md` are retired for good. Report in a few plain lines.
- **One session, one job:** finish your track, verify on the RTX 4090, commit your files, report briefly, stop.

## Hard Limits

- `D:\code\UnrealGameJam` is read-only; nothing from it ships here.
- Paid external APIs (e.g. fal) need the user's explicit permission each time. Free official tools/libraries: install & report.
- `docs/PROJECT0.md` is private: the twist is never shown or stated in-game.
- Never ship unlicensed samples (replace TidalCycles `Dirt-Samples` in `music/club/`).
