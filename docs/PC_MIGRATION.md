# Moving Counterstance work to the PC

Decision, 2026-11-02 (FB-1196): "I have decided to move all work, Claude, Claude Work and Codex to my PC." HQ is already handling the move. This is the Codex handoff; setup remains pending until verified on the PC.

## First hour on the PC (start here)

The user, 2026-11-02: "I can pull the codebase in my PC and the Claude instance there can take care of it all?" Yes, in this order.
The Claude session on the PC does every step it can; sign-ins are the user's (Claude never types a password or token). Run it in
Claude Work: HQ runs there and its week has room (the Claude account's lanes rest until 2026-11-04, 15:00).

1. **The user, before Claude can start:** Git for Windows (it brings Git Bash, which Claude Code on Windows uses, and Git LFS), then
   `git lfs install`; Node (the Mac ran v26); the Claude desktop app, signed in to Claude Work and Claude; Codex; VS Code with Settings
   Sync (personal GitHub, profile "main").
2. **The checkout:** if the PC still holds the clone it worked in during October (lessons.md, 2026-10-16), `git status` there first
   and save anything uncommitted (`node dev/tools/preserve.mjs`, or a patch into `handoff/`) before `git pull`; otherwise clone
   `SheruShafiq/Counterstance` into a folder named `Counterstance`, outside OneDrive. Then `git lfs pull`. Every text file is LF by
   `.gitattributes` (Git for Windows' autocrlf once turned 1002 files CRLF, and bash refused the scripts).
3. **The git identity, before the first commit:** the same author as the Mac's commits (`git log -1 --format='%an <%ae>'`), set with
   `git config user.name` and `user.email` in the checkout. Vercel silently blocks deploys of commits by anyone else (2026-10-06), and
   the live site is the user's test site now (FB-1197). Push access: `gh auth login`, the user signing in.
4. **Tools:** `bash dev/tools/setup.sh` in Git Bash (npm dependencies, Chromium for the headless browser door, the reference venv).
   Music's setup (`dev/music/setup.sh`) has no Windows path: settle it when a music pass needs it.
5. **Claude's memory, for each account:** copy `dev/refs/lanes/2026-11-02-mac/memory/*.md` (68 files, the newest copy;
   `docs/agent-memory/` is 2026-10-15's) into the memory folder the session's system prompt names.
6. **The work in flight, before any other work:** `patch -p1 --dry-run < handoff/2026-11-02/uncommitted-at-move.patch`, then without
   `--dry-run` (the git door refuses `git apply`). Its README says whose lines are whose; none of it is live.
7. **Prove the machine:** the session-start digest prints (if it doesn't, the hooks aren't running on Windows: `.claude/settings.json`
   calls `session-start.sh` and the `node` hooks through `$CLAUDE_PROJECT_DIR`; fix that first, the git door and the Haiku rule live
   there); `npm run dev` serves the game; `node dev/tools/run.mjs dev/scenarios/smoke.js` runs headless; `node dev/check.mjs --only
   docs` passes; the first safe-commit from the PC (a docs line) reaches READY on Vercel. What only ever ran on the Mac breaks here
   first (`dev/headless.mjs`'s scheduling, `/tmp` paths, the lanes' `~/.cs-<lane>` scripts): fix it in the same pass.
8. **Then the lanes:** FINISH.md, "Pastes for Claude Work", with its "On the PC" note; Codex from FINISH.md's Codex paste 0, which waits
   on the user forwarding it.

## The PC, set up (2026-11-02)

The user: "Set up this PC: follow docs/PC_MIGRATION.md, 'First hour on the PC'." Done by a Claude session on the PC, steps 1 to 7:

- **The checkout** is `D:\code\MeProjects\Counterstance` (outside OneDrive), `main` level with `origin/main`, clean, autocrlf off. LFS
  pulled. Three files were committed as LFS pointer text, not their content (`dev/refs/anim-refs/README.md`,
  `dev/refs/music/scores/README.md`, `free_midi_no_paywalls_catalog.md` beside it: committed in 763ef68f while `.md` was still LFS);
  restored from LFS in this pass.
- **Installed:** Git 2.55 with LFS 3.7, Node v24.14 (the Mac ran v26: see the poses below), gh signed in as SheruShafiq, VS Code, Python
  3.14 plus the py launcher. **Codex is not on the PATH** (an app install may not add one; unchecked).
- **Git identity:** the checkout's local config is `Sheru Shafiq WORK <humaira.laeeq@gmail.com>`, the Mac's author (the global one
  says `SheruShafiq`, the same email).
- **Tools:** `bash dev/tools/setup.sh` ran clean (npm, Chromium, `dev/.venv` with mediapipe 0.10.21, the pose model; clip-lint: 223
  poses and clips, 3 findings, as on the Mac).
- **Memory:** the Mac's 68 files are in `C:\Users\Sheru\.claude\projects\D--code-MeProjects-Counterstance\memory\`; the PC's 15 older
  ones are kept in `dev/refs/lanes/2026-11-02-pc/` (two of them stay in use: its README).
- **The work in flight was already live:** `uncommitted-at-move.patch` reverse-applies cleanly, because a commit titled "leftovers"
  (26d91fcb, 2026-11-02 01:56, after the patch was written) put the whole of it on `main`, so it deployed: Codex's Vee pose pass (held at
  HQ's gate), the story lane's wave (its co-op run failed two steps), F's seams, `trailStreak: 0.8`. Kept live by the user (FB-1198: "Yes, keep
  it live"); the wave's co-op fault is fixed forward. Step 6 is moot.
- **Proved:** the session-start digest prints (the hooks run on Windows; the git door refused a `git add -A`); `dev/serve.mjs` serves
  the title menu with no console errors; `node dev/tools/run.mjs dev/scenarios/smoke.js` runs headless on the RTX 4090 (ANGLE D3D11)
  in 10 s, no errors; `node dev/check.mjs --only docs` passes (16 pass, 2 warn: AGENTS.md at 16 KB; poses). **Poses warn on this PC:**
  105 of 265 clips hash differently from `dev/golden/poses.json`, at the commit before "leftovers" too, so it is the machine, not that
  commit (the golden hashes each double's bytes; most likely Node v24 against the Mac's v26). **Resolved 2026-11-02:** Node 26.13 installed
  (the user's yes); the warning stayed, so it was the chips (arm64 against x64), not Node: pose-golden now hashes values rounded to 1e-7, and the golden was rewritten once on the PC.
- **Not checked:** Claude Work's sign-in (this session can't tell which account it runs in); Codex; music (no Windows path); the
  lanes' `~/.cs-<lane>` scripts (`dev/tools/phone-touch.mjs` still has a `/tmp` path; phones are paused); the whole check.

## Ownership and starting point

- HQ coordinates installation, account setup and resuming the existing lanes; since 2026-11-02 00:50 that is Claude Work's HQ (the other account's HQ stopped and handed the move over). Claude Work is set up on the PC since 2026-11-02 (below, "Claude Work on the PC, set up"). Codex records this notification; it has not inspected or installed anything on the PC.
- Use `SheruShafiq/Counterstance`, branch `main`, in a folder named `Counterstance`. The PC's current path is unknown; the retired `Counterstance3D_Opus5.5_Test` prototype is not the working repo.
- Read AGENTS.md, the digest, systems map and `docs/FINISH.md` on the PC. Keep the current ownership of files and cards; this move does not reopen approved design decisions or create a new card.
- Preserve the source Mac and its checkout until the pending work and references below have landed and the PC can fetch them. A clone carries committed files, not local changes, ignored environments or account sessions.

## Setup to verify with HQ

| Area | Existing entry point | Status on the PC |
|---|---|---|
| Claude, Claude Work and Codex | HQ coordinates the apps/accounts, project access and local instructions | Claude Work signed in as a second instance ("Claude Work on the PC, set up"); Codex unverified |
| Git, Git LFS, Git Bash, Node/npm and Python | `.gitattributes`, `package.json`, `dev/tools/setup.sh` | Unverified, including GitHub authentication and LFS access |
| Game and browser tooling | `bash dev/tools/setup.sh` in Git Bash; installs npm dependencies, Chromium and the reference-tracking venv | Script has a Windows path; not run on the PC in this pass |
| Python reference/research tools | The same setup script selects Python 3.9–3.12 and uses faster-whisper outside macOS | Environments and downloaded pose model must be recreated; unverified |
| Music and media | `docs/guide/music.md`, `dev/music/setup.sh`, instrument banks, plug-ins, ffmpeg, FluidSynth, sfizz | Unverified; music setup has macOS and apt paths, no native Windows install path. HQ must settle the environment before running it |
| Extra local tools | Any lane-specific environment, including the MotionBricks environment named in `docs/FINISH.md` | Unverified; machine-local environments are not restored by git |
| Deployment access | Existing safe-commit workflow; `main` auto-deploys | PC GitHub/Vercel access and ignored local configuration unverified; recreate sign-ins/secrets locally, keep them out of git |

## Transfer work still pending on the Mac

At this notification the shared checkout contains uncommitted game work and references. This docs commit does not certify or land those passes. Their owners must use safe-commit with their own paths and evidence before relying on the PC clone.

- Codex's Vee pose pass: `js/dress.js`, `js/moves.js`, `js/veemove.js`; `dev/scenarios/vee-*.js`; `dev/refs/animation/2026-10-31-vee-settle/`; the related check/golden-pose and documentation edits. HQ's ownership table points to this pass, but its uncommitted state must be resolved before transfer.
- Other lanes have local story, places, audio, playthrough and reference edits too. Have each owner land its pass; do not sweep the shared checkout into this notification commit. Use `git status --short` for the current list.
- **References preserved from Terminal, 2026-11-02:** after the user enabled access and ran preservation, `f2de8d86` saved 163 files and `c2e4618b` saved one more. Both successful runs scanned 92 transcripts and found the 112 pasted images already present or repeated. These commits are on `origin/main`. Codex's own follow-up dry run still stopped at the Photos-library `EPERM` (`dev/tools/preserve.mjs:131`), but before that reported zero unique untracked files in its preservation roots and 33 content duplicates. Terminal's successful scan resolves the earlier preservation failure for those runs; this is not confirmation that the pending code or PC environments have transferred.

## Claude Work (its HQ, 2026-11-02)

Claude Work wound down on the Mac at about 01:00 on 2026-11-02: its three crons stopped (session-only; they don't travel), the story,
places and playthrough lanes landed what finished clean and stopped, the MotionBricks lane was already closed. Its week stood at 42%
(it resets 2026-11-07, 04:00 UTC).

- **What it held off git is in `dev/refs/lanes/2026-11-02-mac/`** (README.md there lists it): each lane's `~/.cs-<lane>` folder as a
  tarball (landing scripts, logs, sheets, any unlanded patch), each active lane's HANDOFF.md as `<lane>.md` (where it stopped, what's
  next, how to run its tools), Claude Work's side-session notes, and a copy of this project's Claude memory (`memory/`, 68 files).
- **Set it up on the PC**, after the shared setup above: install the Claude desktop app and sign in with the Work account; in the Code
  tab open the `Counterstance` folder; put `memory/`'s files in the PC's `~/.claude/projects/<this checkout's path, encoded>/memory/`
  (Claude Code makes the folder on its first session there; on the Mac both accounts read the same one); then paste FINISH.md's "HQ in
  Claude Work" brief with its "On the PC" note. HQ recreates the crons: the daily review (22:47), the tech watch (09:07), the quota
  watch (half-hourly while lanes work, three-hourly at rest).
- **Unlanded at the move:** each lane's `<lane>.md` says what and where; an unlanded patch applies with `patch -p1` from the checkout
  (the git door refuses `git apply` from a session) and lands through safe-commit like any other.
- **Machine-local environments:** `~/.venvs/motionbricks` (about 0.5 GB, plus NVIDIA's download in `~/.cache/motionbricks-dl`) is not
  rebuilt unless a new clip is wanted (the recipe: docs/RESEARCH.md, "The MotionBricks spike"; its rules stand: a venv outside the
  repo, downloads in their own empty directory, Python with `-I`, weights as data only). `~/.venvs/motion` is the reference-tracking
  venv that `dev/tools/setup.sh` makes as `dev/.venv`.
- **Not checked:** anything on the PC; Claude Work's sign-in there; whether `~` in Git Bash is where the lanes' `~/.cs-<lane>` scripts
  expect it.

### Claude Work on the PC, set up (2026-11-02, about 02:30)

The user: "Create secondary Claude instance for me, for me to login with my work account". Signed in.

- **Two accounts, one app:** the PC's Claude is the Microsoft Store (MSIX) build, so there is one install. Claude Work is the same
  `Claude.exe` started with `--user-data-dir` pointing at `%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Roaming\Claude-Work`, absolute; its own sign-in, chats and settings, beside the main one. **Not `%APPDATA%\Claude-Work`:** the sign-in was written inside the package's redirected AppData, and a shortcut run from Explorer (outside the package) read the real `%APPDATA%` and opened an empty, logged-out profile (2026-11-02 23:45; fixed by HQ, the real profile untouched). Open it
  with the Desktop shortcut "Claude Work" (pin it to Start or the taskbar from there). Since 2026-11-04 it starts the app's own
  launcher, `%LOCALAPPDATA%\Microsoft\WindowsApps\claude-desktop.exe`, which never moves: the old shortcut aimed at the versioned exe
  folder, and the update of 2026-11-03 23:36 (4.4212 to 4.16336) moved that folder away, so both apps looked uninstalled (nothing was;
  the logs show only the update). If the shortcut is ever missing, run `C:\Users\Sheru\ClaudeWork\fix-shortcuts.ps1`.
- **Signing in again:** Google sign-in ends on a `claude://` link that Windows always hands to the main profile (the package owns the
  protocol; a registry change doesn't move it), and only the window that started the sign-in accepts it (a nonce). So: start it in Claude
  Work, open the browser's console (F12) before Google, let "Open Claude" fire, copy the console line naming `claude://`, then run
  `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Sheru\ClaudeWork\finish-signin.ps1"` (it reads the clipboard).
- **A trap for sessions:** a Code-tab session's shell runs inside the MSIX package, and Windows redirects what it writes under
  `%APPDATA%`/`%LOCALAPPDATA%` (files and HKCU) into `%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc\LocalCache\`, invisible to the user
  and to other programs. Put anything the user must run or see outside AppData (the checkout, `C:\Users\Sheru\...`).
- **Not checked:** which account each Code tab runs as from inside a session; the crons and memory steps above (HQ's).


## Ready to resume

HQ verifies a current `main` checkout with LFS assets, account access and the required environments. Start the local game with `npm run dev`; confirm it loads and a browser scenario can run (for example `node dev/tools/run.mjs dev/scenarios/smoke.js`). Follow AGENTS.md for targeted checks and the one full check at a code landing. Resume the existing lane only after its pending Mac edits have been accounted for.

Not checked in this pass: any PC installation, PC filesystem or account access, Windows game/browser execution, music rendering, or transfer completeness. No game behavior changed.
