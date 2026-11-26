# Counterstance

One game, and this one page. It is all a session loads, Claude, Codex or any other agent (`AGENTS.md` points here). Written
2026-11-21 at the user's word, after they called the fresh start off: "I should simply continue refining that rather than beginning
yet another refact...". The game in this folder (they call it **iteration 6**) is the game again. It is live at
https://counterstance.vercel.app.

## What it is, in the user's words (2026-11-21)

- "our story is realistic, our action is bullshit insane fun".
- The look: "A Sifu level of fidelity, I don't want GTA 6 or Cyberpunk 2077 level of detail".
- "I do want GTA 6 level of animation and physics work, that's what I do care about".
- No motion capture: "for that I need you, the LLMs to either figure out a good way to handkey it, or some othrer pipeline we need
  to develop to good looking LLM made animations."
- What they love here: "fantastic musical work, incredible depth of combat ... an exceedingly strong base of combat, the intro
  section is so good". What they hate: "the lighting is godawful, performance is also not so great, creating that story mode has
  been abysmal." And "tacky text everywhere, like very on the nose things, anything but subtle".
- Real Pluto (they had traded its realism and lighting away before): "recreate the Pluto environment and feel as close as possible
  to reality and science, wherever possible our lore, setting and environments and combat should be be as close as possible to
  reality." Combat keeps Earth's gravity (their word: "Gravity being earth like is fine? We established the dome already"): a dome
  holds air and warmth, not gravity, so that is the one invented rule.
- Real is the world, not the rendering. What is there and why is real: one dome, the Sun where it is, every light with a source.
  How it is drawn is a style, chosen in pictures: "We want our picture to look good and for our world to make sense." (The WebGPU
  move copied reality in lux, blackbody sparks and millimetre grit, and they said, 2026-11-23: "we lost our artstyle, everything
  looks so bizzarely photoreal in a very not photoreal game".)
- Vee (a blade) and Clyde (a gun), newlyweds, one night on Pluto. The story at beat level is `Storyboard.md`.

## How we work

1. **They direct and play; Claude owns the how.** A thought from them is not an order. When unsure, ask them; do not dig through
   old notes for an answer. And own it: "you own the code as much as I, you dont need permissions for things like this, work like
   you own it" (said of downloading tools, 2026-11-21). Decide the engineering, get what the work needs, say what was done.
2. **Systems, not hacks.** "everytime I'd describe a feature or functionality, I'd get a hacky solution rather than a reusable
   system that can be employed throughout the whole game." Build a thing once, so every place, hero and enemy can use it. And see
   what exists before building one: `node dev/tools/systems.mjs` prints the systems from the code (a name after it gives one
   system); the tools are in `dev/tools/` and `dev/motion/`. In one week sessions that hadn't looked wrote a second ragdoll beside
   the engine's and tuned a run pose by pose beside a motion generator (2026-11-25).
3. **Judged by play, after a second eye.** One finished minute at a time, beside its target picture: a real screenshot of that
   moment repainted in the look they chose, approved by them before the minute is built (`dev/targets/`; the screenshots they were
   made from are in `dev/targets/base/`, and `dev/opening-shots.mjs` takes the game's still of the same second). Before a hand-over, a fresh agent that
   sees only the target and the render lists what is wrong, worst first; fix that, then show them the two side by side with a
   short clip. The builder is not the judge (they, six times in one week: "look at it yourself frame by frame"). A minute is done
   when it holds up beside its target, they play it through without a note, and it meets its frame time on their PC and their Mac.
4. **No piles.** "the countless documentation and my likings and dislikings constantly crippling the AI's creativity and
   intelligence". No board, no ledger, no plans. A verdict changes the game, and that is its record. A like is taste, not a rule.
5. Never slow the PC while they play. Reports are plain and short. Headless runs draw on the real GPU (the RTX 4090), never on
   SwiftShader, the CPU's software GPU: three SwiftShader runs took every core on 2026-11-25. `dev/headless.mjs` enforces it for every
   launch, `gpu: false` included; launch browsers only through it, and use SwiftShader only on CI.
6. **One session, one job.** A session does one deliverable and ends; the next job starts in a fresh session with a short brief.
   A long session carries its whole history into every turn: two had passed 800,000 tokens by 2026-11-26, and the week's usage
   ran at twice its pace. Finish, commit your own files so nothing hangs in the shared folder, say where it stands, stop.

## Where things are

- **Everyone works on `main`** (the user, 2026-11-22: "everyone should work in main", so that no session holds work the others
  can't see). Every session, on either Claude account, works in `D:\code\MeProjects\Counterstance` on `main`: no other branches,
  no worktrees, no other checkouts. Sessions share that one folder, so commit your own files by path (never `git add -A` or
  `commit -a`) in small, working steps, and never revert or stash files another session is editing. `webgpu`, `engine`,
  `places-approach` and `subtle-text` are retired once merged.
- **The game:** `index.html`, `js/`, `audio/`, `music/`, `img/`, `vendor/`. It draws with three.js r187 on WebGPU (its WebGL 2
  backend on `?gl=1` and where a browser has no WebGPU; the old WebGL renderer was retired 2026-11-26), and its looks are in
  `js/webgpu/`. What is pushed to `main` is served to players, so work they haven't played stays behind a switch (like `?crig=1`)
  rather than on a branch. Ship straight to production and test there (the user, 2026-11-23: "stop with the random vercel links,
  deploy stuff straight to prod and test there, if something is a bit iffy put it under feature flag"): push `main` when a step
  works, no preview deploys.
- **Now: the opening, in story order, one minute at a time** (the user, 2026-11-26: "We are happy up until the main menu, as soon
  as the story begins is where our quality starts dipping, our way to Tombaugh, the life flash leading upto the Club scene, it's all
  god awful"). First New Game to the window (`Storyboard.md` beats 2 and 3: the world's look, the camera and the sound, no heroes);
  then the life flash, Chapel Square, the Long Streets, the club, the fight. Each minute adds one thing, so a verdict can be read.
  The club fight is one of the first target pictures, so the look is chosen with a fight in it, and new hero models and motion are
  played in the playground as they arrive. What the minute in hand doesn't need waits.
- **The places are designed before they are built** (they, 2026-11-22: the old ones "aren't thought through or planned at all").
  The fall to the club, approved 2026-11-22 ("Yes, all four as drawn"): https://claude.ai/artifact/3Wjpcfc8QBxXm26V5HYjXc (read it with
  the Artifact tool). Tombaugh stands on the water-ice uplands at Sputnik Planitia's western shore, so Charon never rises; the whole town is
  under one great dome, ~2.8 km across, held down by its cable net anchored in the bedrock (the user, 2026-11-22: "It's one big
  dome"; the sheet's many small domes are wrong there); the chapel is the founders' first pressure hall with its antennas; MOTOR / OFF
  is the old crawler depot; outside, the wedding night is in Pluto's daylight (Claude's pick of the two; they can still change it).
  Each place is a plan in metres that one builder turns into geometry, collision and lights.
- **`engine/`:** the shell and the engine ("the same project to me, both are means to a far superior build"). It is another Claude
  account's work, from `engine/BRIEF.md`, on `main` in this folder like everything else (its old branch `engine` and checkout
  `D:\code\MeProjects\Counterstance-engine` are retired once merged). Game sessions leave `engine/` to it; it leaves the game's
  files to them. Neither holds the other up. Physics is the engine's in both builds (Rapier in `engine/core`, native and
  WebAssembly; `engine/core/js/physics.js`): ask it for what a minute needs before writing another solver in `js/`.
- **`CounterstanceGame/proofs/a6-play`:** the workbench, for getting one move right before it goes into the game.
- **The past** (`BOARD.md`, `docs/`, `dev/refs/lanes/`, `handoff/`, `CounterstanceGame/research/`): not instructions, and not to
  be read or written unless the user asks a question about it. It is being moved out of the way.

## Hard limits

- `D:\code\UnrealGameJam` is read-only, and nothing from the jam ships in Counterstance.
- Spending money (fal) needs the user's word each time. Tools and libraries from their official sources do not: get them, and say
  what was got.
- Private: `docs/PROJECT0.md` (the canon: the game never shows or states its twist), and other studios' films and music kept as
  references.
