# Working in detail: research, a change step by step, the docs, two agents

Moved here from AGENTS.md §6, §7, §10 and §12 on 2026-10-05. AGENTS.md §4 and §6 have the short version.

## The project's places

Moved from BOARD.md §0 on 2026-10-05.

**Where things are:**

| What                                  | Where                                                                                                                                                    |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The game (**the one project**)        | GitHub `SheruShafiq/Counterstance`. **PC is the work machine from 2026-11-02** (Claude, Claude Work and Codex; HQ owns setup, see [the PC handoff](../PC_MIGRATION.md)). Its current checkout path is unverified; clone it as `Counterstance`. Former Mac checkout: `~/Documents/CODE/Counterstance` (the old `D:\code\MeProjects\Counterstance3D_Opus5.5_Test` folder is retired; see "One project" below)                                                                                                        |
| GitHub                                | `SheruShafiq/Counterstance` (branch `main`)                                                                                                              |
| Live build                            | **https://counterstance.vercel.app**. Vercel project "counterstance" auto-deploys `main`: **a push is a deploy.**                                        |
| The older 2D build (retired)          | `D:\code\MeProjects\Counterstance_Opus5.5_Test` on the PC: reference only, never worked in                                                                                                          |
| Tech                                  | Three.js r187 (vendor/), its WebGPU renderer with node materials (WebGL 2 backend where there's no WebGPU; r170's WebGL renderer retired 2026-11-26), classic `<script>` JS files in `js/` and the renderer's modules in `js/webgpu/`, all sound synthesized in code (`js/audio.js`, `js/music.js`), no build step to run it |
| Single-file build                     | `node tools/build.mjs` writes `dist/counterstance.html` (commit it with each pass)                                                                     |

**One project (2026-10-01).** The user: "I have had many iterations of Counterstance across all devices with multiple names, however the current repository is the main one and all other versions are stale ... have this all under one unified project that I can access from everywhere without confusing names or threads."

- **The name is Counterstance**, everywhere: the repo, the folder on every machine, the Vercel project, the build (`dist/counterstance.html`), the Code sidebar group. Not "3D", not "Opus5.5_Test", not "CounterStance".
- **One repo:** GitHub `SheruShafiq/Counterstance`. Every machine clones it as a folder called `Counterstance` and pulls before working. Nothing lives only on one machine.
- **Retired:** `Counterstance3D_Opus5.5_Test` (the PC's prototype of this iteration), `Counterstance_Opus5.5_Test` (the 2D build), the old single-file builds in Downloads, and June's movement design docs (in `docs/archive/older-iterations/`).
- **Code sessions** use the sidebar group "Counterstance". From 2026-11-02 all work moves to the PC; the Mac is the source for anything not yet transferred.

**Project_0** (the canon, private; AGENTS rule 14): GitHub `SheruShafiq/project_0` (private); not cloned on the new Mac (2026-10-16; its canon is `docs/PROJECT0.md`), on the PC `D:\code\MeProjects\project_0`. Its whole story is in `docs/PROJECT0.md`.

## Research before you design

When the user names a game, show, film or artist:
1. Search the web; fetch the primary sources (developer interviews, wikis, GDC talks, credible analyses).
2. Write a section in **docs/RESEARCH.md**, newest first. Start with what the user asked (quoted), then what the reference actually does, then what it means for Counterstance, then **sources as links**.
3. Separate verified facts from your own analysis, and say when you couldn't verify something.
4. **Cite it** in the GDD and the changelog.
5. **When the user sends clips or tracks, measure them** with `dev/refs-analysis/` (frame-by-frame colour and timing, loudness, spectrum, width, rhythm), and compare against the game's own audio rendered offline. Say what was measured and what was only guessed (see RESEARCH "A second look").

6. **Read the talk, not a summary of it.** `dev/tools/research/` (websearch.py, papers.py, page.py for pages and PDFs, transcript.py
   for GDC talks on YouTube) works when the session's WebSearch budget is gone. A fleet of agents spends that budget (200 a turn) in
   minutes and then gets this machine rate-limited by YouTube, DuckDuckGo and OpenAlex for hours; read the key sources first, one at a
   time, and never route round a block or a bot check. A clip or still the user owns is often the only way to a reference's pose: ask.
7. **At scale, check only what the plan rests on.** Haiku skeptics answered "partly" to all 69 blanket checks (2026-10-14: no signal);
   one careful check each on the 17 load-bearing claims gave precise corrections. Tell research agents to write only in their own
   folder: one deleted the lead's scratch files.

The user shares research from other models too (the "Bible", the GPT paper). Treat it as a lead: verify it, keep what's useful, and say what you dropped and why.

## How to make a change

1. **Challenge it, then scope it** (AGENTS §2: is it the right thing, the best way, what does it break, what's the better version?) against the GDD and BOARD. If it touches a SETTLED rule or something in DONE, ask first.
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
5. **Test in the harness** (`docs/guide/testing.md`) with numbers: damage dealt, distances, heights over time, state sequences, `__errs` empty. For visual changes, capture frames and look at them.
   - **Then run `node dev/check.mjs`** (about 30 s on the Mac, headless, docs/guide/testing.md). It must pass before a push. A `baseline` warning means a number the checks track has moved more than 15%: say so in the report, and if the user approves the change, save a new baseline (`--save-baseline`).
   - **When you fix a bug, add a check for it** in `dev/checks.js`, so it stays fixed.
6. **Document it** (AGENTS §6), including **what you did not check**.
   - **Clean up once the user settles** (the user, 2026-10-03: "there's alot of testing logic still in the game, like switching versions of the dragon etc when we have clealry settled on one already"). When the user approves one version of something, the next pass removes the others: the losing code paths, their A/B toggles and settings rows, their sounds, their debug keys, and the "try both" lines in the docs. Settings the user wants as choices stay (Classic sounds, the level 3 press mode); test scaffolding goes. Say in the commit message what was removed. BOARD.md's "Still to be settled" line lists every A/B switch left in the game.
7. **Build, commit, push:**

   ```
   node dev/tools/safe-commit.mjs --msg <file> --check --push <paths>
   ```

   **Read `git status` before you stage** (2026-10-06, the user: "my work is your work, your work is my work": their notes and songs get committed too; ask only when something looks unfinished or private). The history: other sessions once worked in the same folder, and `-A` swept their files into a commit. On 2026-10-01 it committed the `music/` songs, which the live site then served publicly until `.vercelignore` blocked them. Anything that isn't the game must also be in `.vercelignore`.

   Use a descriptive message; end it with your co-author line if your harness asks for one. Then check the Vercel deployment reaches READY.

   **No branches, no flags (AGENTS rule 15; 2026-10-05: "NO BRANCHING!"; 2026-11-02: "No more feature flagging. Between production and dev.").** What lands on `main` is live on the site the user tests on, so only finished, checked work lands; unfinished work is kept as a patch in git (`handoff/`, or a lane's folder under `dev/refs/lanes/`) or dropped and said so, never parked on a branch or behind a flag. Before touching a system, `git fetch` and `git branch -r --sort=-committerdate`: any branch with commits `main` lacks is merged first. **Cloud sessions** that can only push their own branch: that push is not a deploy; merge it into `main` the same day (or ask the user to) and delete the branch.
8. **Report to the user:** what changed, how to try it (keys, the Playground station, the Tab menu), what was measured, what wasn't checked, and any question. Keep questions plain.

## Options to try: how a taste change starts (CS-199, 2026-10-05)

The user: "I love the idea of options, the more the merrier". A look, sound or feel change is built as options the user switches
between while playing (pause → **Try options**), gives a verdict on (love / fine / no), and copies as one line into the chat.

1. Add the option to `Variant.defs` in `js/variant.js`: a plain name, a `short` name for the HUD's corner, **where** to see it,
   and the options as `[key, label, what it does]`. **A is always what the user approved** (or what ships now): nothing changes
   until they pick. `coop: true` if it changes the simulation (both players should pick the same).
2. In the code: `if (Variant.is('myId', 'B')) { ... }` (or `Variant.get('myId')` for three or more).
3. Prove each option does what it says: add it to the `variants` check in `dev/checks.js` (numbers, not "it ran").
4. Measure it with the right eyes (AGENTS §5) and put a line in `docs/TO_TEST.md`: where to look, what differs.
5. **When the user picks:** build the winner in as the plain behaviour, delete the option (its def, its `Variant.is` branches, its
   check lines), and say so in the commit message. Options are scaffolding, not settings (Settings are for choices the user keeps).
Never offer something REJECTED (BOARD.md §6) as an option.

## Documentation rules (the diet, 2026-10-05)

The user: "while useful, its also getting enormous and a drag to keep up with". Docs had grown to the size of the code (~500k
tokens), a code commit carried ~4k tokens of prose across ~7 files, and the first file every session read no longer fit in one
read. Now: **write the minimum that the next session needs, and generate everything else.**

**Every pass:**

| File | What to write |
|---|---|
| The commit message | The subject: what was built, with the card (`Clyde (CS-222): ...`). The body: **Asked:** the user's words; **Checked:** what you ran and looked at, with numbers; **Not checked:** what you didn't (played by hand, the phone, co-op...). A few lines. The digest shows the last three. (Until 2026-10-07 this was `docs/CHANGELOG.md`, retired because it repeated the commits; it's in `docs/archive/changelog/`.) |
| `BOARD.md` | Move the card (or add one: `CS-###`, the next free number, never reused). No session log, no "previous" chain: git is the history |

**Only when it applies:**

| File | When |
|---|---|
| `docs/FEEDBACK.md` | New feedback (from `TEST_FEEDBACK.md` or chat): a row per line, their words, where it went |
| `docs/GDD.md` | The design changed. Keep a one-line "History (superseded)" when you replace a design |
| `docs/QUESTIONS.md` | A new decision for the user (numbered, plain words, one example), or an answer (move it to Answered) |
| `docs/RESEARCH.md` | A reference was researched (sources as links) |
| `docs/TO_TEST.md` | Something new to play: a short block at the top with concrete steps |
| `docs/STORY.md`, `Storyboard.md` | Story work (see the story memory: co-written section by section) |

**Never write by hand what a tool generates:** code maps and line counts (`node dev/tools/atlas.mjs`), the state of the board
(`node dev/tools/digest.mjs`), check results (`dev/shots/check.json`).

Style: plain, specific English. Absolute dates (2026-09-28, never "yesterday"). The user's words in quotes. Numbers where they
exist. Headers and short bullets rather than walls of text. Reports to the user: short and plain, in this order: what happened,
where we are, what they can try, what you need from them.

## Two agents in one repo

**Claude Code owns Counterstance; Codex also continues CS-234 on main with the user’s explicit 2026-10-15 authorization** (the user: "Codex is also officially no longer involved in the project in any capacity ... you are in charge of EVERYTHING!"). Several Claude sessions can still share the folder, so these still hold. Before that, the user ran two agents (Claude Code and Codex, 2026-10-03: "if you can give me or codex directly a task to delegate that way you can both work together in harmony").
- **Claim your card** on the board (IN PROGRESS, with your name) before you start, and pull first.
- **HQ and Codex messages (2026-11-02, FB-1199):** use [the shared inbox](../../handoff/mailbox/README.md). One writer per file; replies name the message ID. Check at startup, between passes, before a shared-file edit and before reporting. No automatic wake-up or polling.
- **Handing work over:** write the brief on the card in BOARD.md (the user's words, what to build, which files are yours and which aren't, what "done" means). The old Codex briefs are in `docs/archive/tasks/`.
- **Stay in your files.** When you need a change in the other agent's files, write the exact lines in your report and let them apply it.
- **Card numbers:** pull, then take the next free number on `main` (two sessions both took CS-177 on 2026-10-02).
- **Pushing:** only through `node dev/tools/safe-commit.mjs`, which resyncs first and keeps the paths you name (AGENTS §4.7; the git door blocks the rest). A bare `resync.mjs` restores any committed file missing on disk, so it undoes a deletion you haven't committed yet. Never `git add -A`, never force-push `main`.
- **One full check at a time, first come, first served:** safe-commit's `--check` takes a ticket in a machine-wide queue and waits for the
  slot (a directory in the temp folder with its owner's pid; a dead owner's slot is taken over; six hours' wait gives up), and holds it
  through its push. Since 2026-10-28: seven lanes' checks at once on a Mac with four performance cores timed out together and nothing
  landed. A queued landing prints "waiting for the check slot". **It reads main only when its turn comes** (2026-10-29: landings that read
  main when they joined the queue were refused after an hour in line, the hook eleven times): a `<path>=<file>` copy is tested for
  staleness before the wait, and when a landing ahead changes that path meanwhile, their lines are merged into your copy (git merge-file)
  before your check runs, so the check sees the merge; colliding lines stop it, except a line holding a list of quoted names (index.html's
  files, the check's co-op scripts), which merges as a list: two lanes each adding a file no longer collide (2026-10-29). After a landing
  the door also writes a copy's committed lines into the file on disk, beside everyone's work in progress.
- **Trains:** the landing that takes the check slot checks one tree with up to two landings right behind it whose files touch neither
  its own nor each other's (each landing names them in a manifest beside its ticket). Green, each of them later commits without a
  second check if its tree is what the train checked (less the train's landings still behind it, the build's two files, docs it doesn't
  carry); anything else, it checks itself. Red, the owner checks again alone. Each landing commits itself. `--no-train` opts out.
- **A heavy job takes the slot too:** `node dev/tools/slot.mjs -- <command>` runs it between checks, never beside one: the iPhone
  simulator, a whole playthrough, a measurement, several browsers at once. Beside a check they overload the Mac, the check's co-op
  scripts time out, and a measurement taken at that load is worth nothing (2026-10-29, 13:01: the simulator, load 35-41). One
  scenario or a pose sheet doesn't need it.
- **What the check saw is what lands:** after `--check` passes, safe-commit freezes the plain paths as the check saw them; a later round
  (someone landed meanwhile) reuses those blobs instead of re-reading the disk, where another session may have written since (2026-10-29: a
  third session's uncommitted lines in js/town.js went to main unchecked that way and turned it red for an hour).
- **A docs-only clash merges itself:** when another session commits a `.md` you also commit while your check runs, safe-commit merges
  their lines into your copy (git merge-file) and goes on without re-running the check; colliding lines, or any code path, still stop it.
- **A shared doc never goes backwards:** safe-commit refuses a copy of `docs/FEEDBACK.md` that loses a row HEAD has, of `BOARD.md`
  that loses a DONE or REJECTED row, or of `docs/TO_TEST.md` that loses three sections at once (2026-10-26: three docs on disk went back a
  day in one write). Build the copy from `git show origin/main:<path>` plus your lines; a cleanup on purpose passes `--allow-drop <path>`.
- **Worktrees and machines:** don't leave uncommitted work behind, and don't park it on a branch: land it finished, keep it as a patch in git (the PC move did: `handoff/2026-11-02/`), or discard it and say so. (2026-10-05: `pose-polish` and `heroes-models-pass`, both "saved before a machine reset" on 10-04, sat unmerged; the user found Clyde's new hair missing from the game.)

## Moved from AGENTS.md (the docs diet, 2026-10-30)

AGENTS.md keeps every rule and every quote of the user's; the detail and history it carried are here, word for word where it mattered.

**Who loads what:** Claude Code loads AGENTS.md through CLAUDE.md; any other agent reads AGENTS.md directly.

**CS-234, updated 2026-10-15:** the user explicitly requested "merge it with main" for the machine move, then continue building. The
former branch-only exception is retired. Codex's embodied-combat work is on `main`, built in since 2026-10-17 (Q167, its options gone).

**Preserving a machine (AGENTS §1.6), as it stood:**

   6. **Every machine, once, and the work MacBook before it goes back: `node dev/tools/preserve.mjs --dry`, then for real.** What this
   machine holds that the repo doesn't (references and notes left on disk, every image and link the user pasted into its chats) is
   committed, deduplicated by content; a shared doc it lists as modified is merged by hand (§4.7). The digest says when there is
   something. From 2026-10-15 on, what is pasted in a chat is kept at the end of that very turn (`.claude/hooks/capture-paste.mjs`);
   preserve.mjs is for what a machine holds from before. (2026-10-15: "there's probably also work like this references, research docs that they didn't commit ... preserve all our
   hardwork".)

**The rules' history and enforcement (AGENTS §3):**
- Rule 2: a kill's or a landing's hold is longer than a parry's 55 ms: FB-1014, 2026-10-19.
- Rule 5: the touch "Camera follows you" assist: Q140, closed undecided (docs/archive/QUESTIONS_to_2026-10-13.md).
- Rule 10: the target, 120 fps on an iPhone 15 Pro: the user saw 120 in Safari on 2026-10-05 (Q141).
- Rule 13: enforced by `.claude/settings.json` (Opus the model, Haiku the subagent default) and the hook
  `.claude/hooks/subagent-model.mjs`, which blocks forks and any other model. Workflow agents never commit, push or branch: the lead
  reviews and commits.
- Rule 15: two branches once sat unmerged a day, and a day's work was built on old hair (2026-10-05). Since 2026-11-02 no
  flags either: the user tests on the live site, so work in progress stays off `main` until it's finished (FB-1197). Since 2026-10-15
  `.claude/hooks/git-door.mjs` stops a session's shell from pushing, committing, staging, restoring, branching or making a worktree in
  the shared checkout.

**How to make a change (AGENTS §4), the detail:**
- Build the system, not the piece: every surface climbable, every hit an impact the world answers.
- Randomness: `docs/guide/architecture.md`, "Randomness". The safe edit is the team's habit: a small Python script with
  `assert s.count(old) == 1`; never PowerShell `Set-Content` or `Get-Content -Raw`.
- `node dev/check.mjs` takes about 30 s and must pass before a push (a landing's `--check` runs it).
- TO TEST is only for feel, look and sound, and a pass closes what it finished there, in QUESTIONS and on the board the same day
  (2026-10-13: "random things open in tickets").
- Everything in git: every reference the user sends or a session gathers (video, audio, images, papers, talks, transcripts), media
  under `dev/refs/` (Git LFS, `.gitattributes`; never served).

**The one door (AGENTS §4.7), as it stood:**

7. **Build, commit, push, through one door: `node dev/tools/safe-commit.mjs --msg <file> [--check] --push <paths>`.** Sessions share
   one checkout and one index, so it builds the commit in a private index (HEAD plus only the paths named), runs the check and the build
   on that tree, refuses if another session committed one of your paths meanwhile, and pushes. It runs `resync.mjs` itself, keeping the paths
   you name; never run a bare resync before it (it restores committed files missing on disk, so it undoes an uncommitted deletion). **Never `commit-tree` plus a direct push, never a push from a scratch or app worktree, never
   `git add -A` or `js/`** (2026-10-15: pushes past the checkout left local `main` behind origin three times in a morning, every later
   commit was refused, and a day's phone fix sat on disk while eight sessions worked around it; since that day the hook
   `.claude/hooks/git-door.mjs` refuses those commands from a session's shell). **Commit the same pass:** work left on
   disk overnight is what every other session has to work around. A shared doc another session has uncommitted lines in: `<path>=<file>`,
   HEAD's version plus only your lines. The user's files are yours too ("my work is your work") unless they look unfinished or private;
   keep what isn't the game in `.vercelignore`. **A push to `main` is a deploy** to the site the user tests on: only finished, checked work lands (rule 15).

**Documentation (AGENTS §6):** the commit body's Asked / Checked / Not checked is a few lines; the maps and summaries come from
`node dev/tools/atlas.mjs`, `node dev/tools/digest.mjs` and git.

**Where things are (AGENTS §7), the longer descriptions:** music: scores in code, sampled and synthesized; models from sheets: the
method behind the approved heads, the judging loop at 0.7 m.
