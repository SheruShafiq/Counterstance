# Things that have gone wrong before (don't repeat them)

Moved here from AGENTS.md §11 on 2026-10-05; read it before a big change, and add to it when something goes wrong.

## Things that have gone wrong before (don't repeat them)

- **A private index read before a 14-minute check, committed after it** (2026-10-14, CS-237). `git read-tree HEAD` into the private index, then `check.mjs --snapshot` ran 14 min while other sessions committed four times in the shared checkout; `git commit` put the old tree on the new HEAD and quietly undid their files (a tool, the build, RESEARCH, a reference video). Fixed forward in the next commit. Before `git commit` from a private index: `git diff --cached HEAD --stat` must list only your files; if HEAD moved, `git read-tree HEAD` again and re-add yours (the check result still holds for your files).
- **Four fixes for one problem, each a patch** (2026-10-09 to 10-14, the user: "I have been having an excessive amount of issues with your use of headless browsers ... The mouse hijack, the lag, the audio and now making my dock look insane"). The cursor, the sound in their headphones, thirty browsers at once, the Dock: each got its own flag in `dev/headless.mjs`, and each held only for the runs that went through it; a scratch script with its own `chromium.launch`, a raised `CS_BROWSER_JOBS`, a `--headed` run went round, and the next complaint came. Now one door, enforced: the hook `.claude/hooks/browser-door.mjs` refuses the other ways in, and the door makes every run headless, muted, out of the Dock, one at a time and backstage while the user is at the Mac (testing.md, "Which browser"). When a fix only works for the callers who remember it, enforce it where they can't forget.
- **A pick that didn't finish, a switch nobody wrote down** (2026-10-14, the user: "Why can I still choose different hud styles despite settling on one?", then "Make sure future sessions don't mess up like this again"). The implant HUD was picked on 10-08; the three losing styles stayed in Settings six days, with "Play as Clyde" (a hero pick in Settings) and two experiments off since 09-30. The address switches lived only in code comments. AGENTS §4 already said both; prose didn't hold, so two checks do: 'settings ledger' (every Settings row has its kind and why in `docs/guide/settings.md`; an `ab` row must be on BOARD's "Still to be settled" line) and 'address switches' (every `?x`/`#x` the code reads is in `docs/guide/testing.md`, "Which browser"). When the user picks: the row, the losers, their code and the ledger line, in the same pass.
- **Killed recordings left their browsers running** (2026-10-12, the trailer: "there's 30 something headless browsers, my whole macbook is unusable"). A `timeout` killed `node capture.mjs` but not the headless Chromium it had launched, which kept rendering; parallel recordings piled on. A tool that launches a browser closes it on every exit (signals, crashes, a watchdog) and holds a lock so only one runs (`dev/trailer/capture.mjs`).
- **A shell chain that kept going in the wrong folder** (2026-10-12, the trailer). `cd <scratch>/snap && ... ; git checkout --detach ... && rm -rf dev/trailer`: the scratch folder had been wiped, the `cd` failed, and everything after the `;` ran in the real repo (detached HEAD, `dev/trailer` deleted; the tracked files came back from git, the recordings didn't). Anything that deletes or checks out runs in a script with `set -euo pipefail` that checks `git rev-parse --show-toplevel` first (`dev/trailer/snap.sh`); never `;` after a `cd`.
- **A wait that never looked twice** (2026-10-25, the bowstring's co-op script). Playwright's `waitForFunction` polls on `requestAnimationFrame` by default, and dev/harness.js stubs it, so once `/dev/drive.js` is loaded a wait that isn't already true on its first look times out. Pass `{ polling: 100 }` (dev/bowstring-coop.mjs); the older co-op scripts' waits happen to be true by then.
- **A suspended session resumed on another session's commit** (2026-10-25, CS-020). A session cut off mid-write came back to find its half-written file committed by another session (70258fa, "finishing the 2026-10-24 session's unfinished write"), and edited on as if the disk were its own draft. The digest's `git:` line is from the session's start; on resuming, `git log -3 -- <your files>` first.
- **Rotating a group about the world origin:** `group.rotation.y += twist` every frame made hit enemies vanish. Rotate absolutely and compensate the pivot (see `Enemy.render`).
- **A comment placed on the same line as code** in a replacement swallowed the code after it. Put comments on their own line when splicing.
- **A moved line took the first line of a neighbouring multi-line definition** and broke anims.js. Check the surrounding lines of any block you move.
- **Fixed-length timing windows that didn't match the real duration** (the catch cut assumed 0.7 s; the yank takes about 1 s). Derive windows from the actual motion.
- **Quantising or slowing the player** in any form; overusing ink frames on flow moves; long silences without visuals that sell the anticipation ("long pointless silences don't feel great").
- **Multi-agent runs** died on the session limit and lost the work (before 5x Max; since 2026-10-06 workflows run when the user wants them, and the lead commits).
- **Turning the user's thoughts into orders** (2026-10-06): the session built direction (a) the moment the user picked it, right after they'd asked to be challenged, and kept executing brainstorms; they had to say it three times ("I want you to be my second brain"). Examine first, recommend, then build (AGENTS §2).
- **Screen-wide noise or grain**, and anything else that dirties the black on an OLED screen.
- **Shipping a character checked only by numbers** (2026-10-02, Clyde: "did u test anything before u shipped it"). The script measured damage with enemy guards switched off and looked at still poses; in play his arms were Vee's sword poses, fast clicks were dropped, guards stopped every round and a phantom blade trail swung with him. Before shipping anything the user will *play*, watch it in ordinary play (idle, run, jump, slide, get hit, every new action) on contact sheets from more than one side, with the game's real rules on (guards, AI, cooldowns), and make each bug you find a check.
- **A sound that builds its own chain, forty times a second** (2026-10-02, the akimbo: "as soon as too many audios play, the game lags and then the audio goes mute"). Each new-set sound makes its own compressor and oversampled shaper, fine once, ruinous in a stream: Twin Storm took 35% of the audio thread. Before shipping anything that fires a sound many times a second, measure it (`node dev/tools/run.mjs dev/scenarios/akimbo-audio.js`, `sound-cost.js`) and put it in `HOT` (audio.js) so it's cached. A held sound sends a new target only when its value moves (`glide`).
- **Lighting characters flat and full** (2026-10-03, the heroes dressed: "that looks horror ... the animation flaws are more obvious than every"). The ink silhouette sold the animation because the dark hid every lump, seam and pose flaw. Bright, evenly lit, flat-coloured bodies show them all. Keep figures dark-dominant and let colour be something the light finds (a coloured shadow, a key that rides with the camera, the rim tinted by the material, an ink outline), and judge it on full-size frames from the play camera before shipping. The user expects these art calls to be ours: "take my ideas, but be still smart enough to pull it off in the best way possible". Then they chose shadow shapes (2026-10-03): the heroes are near-black with a crisp rim, colour only in the light, no faces; emotion is body language (`manner`).
- **Copying a spectrogram's lines as clean oscillators** (2026-10-01, found 2026-10-09). The Fire Force study saw "a tone plunging from about 3 kHz to about 40 Hz" and built `chirp`, a clean tone sliding down: the "poom" the user hears as "basic early 2000s nintendo beeps and boops". In a designed sound that line is textured material pitched down (a dive of ~0.1 s into a fluttering sub, under a dense, wide texture). Copy the texture, never a line alone (RESEARCH "Four sound redesigns").
- **A meter nobody checked against the reference** (2026-10-09). The first beep meter (`tones`) scored four professional sound redesigns 52-67%, as "tonal" as the beeps it was meant to catch; tuning sounds against it would have tuned to noise. Calibrate a metric on the references before trusting it (`dev/sound/measure.mjs`'s `clean`, `glide` and `width` are). The next one had its own flaw: a bass rumble's slope at the band's 200 Hz edge read as "a tone" until a tone had to stand above both its sides; look at what a metric flags before believing its total.
- **A study that found what it searched for** (2026-10-09). Hunting attacks above 1.5 kHz "showed" Demon Slayer's effects are bright (3-6 kHz); measured whole, four redesigns centre at 0.4-1.5 kHz with 65-81% of their energy below 200 Hz. Measure the whole signal before concluding anything about its balance.
- **A Python edit that opened the file for writing before reading it** (2026-10-10). `open(p,'w').write(open(p).read())` truncates first, then reads the empty file: js/audio.js went to 0 lines in the shared tree for a minute (restored from HEAD). Read into a variable, change it, write once, after every replacement asserted.
- **Naming a sound by its spectrum before counting the calls** (2026-10-09). The user's "extremely loud screeching sound" was matched by spectrum to the new blade drag, and that led to a real but innocent stuck slide; the cause was the old 'swordFlick' fired ~30 times a second by a grip flip restarting every frame (772 calls in 25 s). For a sound that won't stop, first count every `Sound` call in the state where it happens (wrap them all, run the moment, sort by count); a spectrum only confirms.
- **Answering a question the user didn't ask** with a big unrequested rework. If you have a bigger idea, offer it as a menu of options (the user likes choosing).
- **Pushing from a machine with no git identity** (2026-10-06, evening): three pushes went out as `Masroor Ahmad Shafiq <sheru@masroors-mbp.home>` (git's fallback from the user and host names), and Vercel BLOCKED all three deploys: the author must be the account's (`Sheru Shafiq WORK <humaira.laeeq@gmail.com>`). Nothing says so in the terminal; the site just stays on the old build. On a new machine, `git config user.name` / `user.email` first (set in this repo since), and after a push that matters, check the deploy went READY (the Vercel tools' `list_deployments`, or the live page has the change).

- **Arms judged by eye on thumbnails** (2026-10-09, Vee's motion pass): the review filmed every move from four sides as 300 px x-rays and
  called it done; the user found elbows bending backwards, hands through her head, a two-hand grip round a sheathed blade, the Wall laying
  her on the roof ("you should have been able to see that the directions her arms are twisting and bending, make no godamn sense"). Two of
  the causes were invisible in stills: a 6 s overlay that never ran in a short scene, and a crouch that only added up over many parries.
  Measure joints, every frame, in long scenes too: `dev/scenarios/vee-arms.js` (shoulder twist, elbow crush, inside the body, the wrist
  against the blade, the empty grip), then look at its worst frames big.
- **Thirteen head rounds that never added up, and three passed to the user on partial evidence** (2026-10-18 to 19, CS-208): the heads
  built from the user's own sheets were judged by an outline overlay, then by small clay sheets, then at 2 m, and each time the user
  saw at 0.7 m what the evidence hid ("did you not review them from every angle?", "are those good cool looking characters", "just take
  a couple closeup screenshots"). Each round fixed the one flaw named and added a part (rows, a hull, primitives, a brow, eye panels, a
  cap fitted to the old head); the head that won (Codex, f51614c) was one continuous envelope with shallow features in the same surface,
  the eyes cut from its own triangles, the hair rooted in the same skin, judged complete from twelve angles at 0.7 m. Rules since: the
  judge shoots the character at the user's distance, hair and eyes on, every view, before anything is shown (`dev/scenarios/hq-close.js`);
  a round ends with a verdict and no caveats; a model is one form, never a part at a time (`docs/guide/models-from-sheets.md`).
- **A shared file truncated to empty for a minute** (2026-10-25): a session opened `js/variant.js` for writing before reading it (Python's
  `open(p, 'w')` ahead of the read), so every other session saw an empty file until it was rebuilt from HEAD plus the known edits. Read first
  into a string, assert the match, write last; and never rebuild a shared file from memory of what others had in it: `git show HEAD:<path>`
  plus each session's own lines, then tell those sessions to verify.

## Found by the sweep (2026-10-05, docs/archive/AUDIT_2026-10-05.md)

- **Checking the variable the code set, not what reached the player.** The parry check said "lights down to 0" (it read `FX.lit`)
  while the screen at that moment was up to 78% brighter than the frame before (the blackout raises the bloom); the sound check
  asserted only "peak above -60 dB"; the modes check passed a story mode that threw on its first room. Measure the outcome: the
  pixels (`frame-metrics.mjs`, the FX booth), the loudness (LUFS), the moment actually reached. If you only checked a variable,
  write "not checked" for what the player sees.
- **Judging a pose, a body or an effect through the game's look.** It was chosen because it hides flaws. Use the x-ray
  (`pose-sheet.mjs`), the text (`pose-read.mjs`), the model sheet, the booth; the beauty frame last, to confirm.
- **Code a comment swallowed, again.** `x(); // why  y();` never runs `y()`: level 3 lost two freezes, two camera kicks and its
  downward slam (vee.js:458, :464; its rising cut lasts 9 ms, not the 0.36 s written beside it), and the fingerprint lost the
  switch it was written for. `node dev/check.mjs` now fails on it (`comments`). One statement per line where a comment follows.
- **"Deterministic" without running it twice.** The harness clock started at the real time and the game's logic drew from the same
  `Math.random` as the sparks and three.js: 2 of 5 identical runs differed. Fixed (a fixed clock, the `Sim` stream), and the
  determinism check now passes from the first run, breakables on.
- **Captures saved as JPEG under a .png name** ruined every measurement in the near-black, where this game's look lives. They're PNG.
- **A gate that printed PASS when nothing ran.** Playwright's browser was missing on the Mac, so the game never booted, and the
  baseline line still said "matches". It now fails when its checks didn't run, and the tools fall back to the installed Chrome.
- **Warnings that fire on every run** (the clip lint, determinism) taught everyone to ignore warnings. A warning must mean
  something new: the clip lint now warns only when it gets worse than the baseline.
- **A bulk taste change built from words.** 67 new sounds at once, levelled by numbers nobody heard ("classic + 3 dB"), were
  reverted the same day. What got approved fast came from a measured reference (level 3) or a choice (the Flame Dance A/B, the
  four looks). Taste requests start with options the user switches between; one thing changed at a time; loudness-matched.
- **Hair on a ball over a head that isn't one.** The head is a deformed sphere drawn at a non-uniform scale; the hair was a round cap
  at a uniform scale, so it stood 7% proud at the sides and ended in a visor's edge: the "helmet" the user hated for a day. Fit the
  hair to the head's own surface (`skullAt`) and wear the head's scale.
- **An overnight workflow can stall on a permission prompt** even with bypass permissions on (2026-10-06: it waited all morning).
  The user now prefers focused single-agent passes they can watch; a long unattended run needs a check that nothing is waiting.
- **Measure the reference before reshaping toward it.** "Sleek" sounded like a small head and long thighs; measured (2026-10-06,
  image 20), her head was bigger than Vee's and her thighs and shins the same length: the long legs were her pointed feet. When a
  trace can't follow a drawing, read its widths by eye off a grid (`ref-grid.js`) into a spec (`body-match.js --arg spec=`).
- **Review sheets that switch effects off hide what the player sees.** Every body sheet sets the body blur to 0, so after the suits
  slimmed the bodies, the blur's copies (still sized for the old clothes, and drawn when only the camera moved) stood off both heroes
  as translucent blocks, and the user found it first (2026-10-06). After a body change, look once with the game's own settings, the
  camera moving (the scenario that showed it is gone with motion blur, 16.2).
- **A body matched from the front only fails from every other side** (2026-10-06): Vee's feet were "paper boats", her chin sank into
  her throat, her thighs were thin from the side, all invisible in the front overlay the shapes were tuned against. Every body change
  gets looked at from six sides and in motion (`hero-close.js`, `feet-close.js`, `upper-body.js --arg head=1`, `hair-styles.js`).
- **An option hidden instead of deleted** (2026-10-07): when the user picked a design, the losing rows came off the Try page (`hide: true`,
  "to remove later") and their code stayed, six of them by the evening. The user had assumed the losers were gone ("I assumed when I approve
  a design the other options get deleted, apparently not"). A pick means a deletion in the same pass, code paths included;
  `node dev/check.mjs` warns on every hidden option (tryHidden) until it's gone.
- **A commit that carried an older file back** (2026-10-16): a Mac session edited `dev/check.mjs` while the Windows PC pushed a fix to it
  (86cc33b); resync left the Mac's copy alone as "someone's work", and safe-commit committed it whole (232ca36), reverting the fix unseen.
  resync now merges origin's changes into a file with uncommitted edits (three ways; a clash gets git's markers and safe-commit refuses
  it), and `node dev/check.mjs` replays the case (`dev/hook-tests/resync.mjs`).
- **Two commits in one minute swapped their messages** (2026-10-17): `git commit -F` copies the message into the repository's single
  `.git/COMMIT_EDITMSG` and reads it back, so two sessions committing through safe-commit at the same moment gave 9e12307 the study's
  message (01a1f01 carries the right one). safe-commit now makes the commit with `commit-tree` (the message read straight from the
  session's own file) and lands it with `update-ref` against the HEAD it read (a compare-and-swap); a HEAD that moved sends it round again.
  Anything two processes share through one file in `.git` is a race; the one door must not use it.
- **A revert that resync undid** (2026-10-16): to take `dev/music/devil.mjs` back, a session wrote out an older committed version
  byte for byte; resync's step 3 ("a file whose content is exactly an older committed version is brought up to date") read it as a
  stale copy and put HEAD's back before safe-commit ran, so the "revert" commit (4f6b880) carried nothing. To revert, edit the file
  (any further change makes it new content), or commit the old version through safe-commit without resyncing in between.
- **Shared docs on disk replaced by a day-old copy** (2026-10-26, 17:47): BOARD.md, docs/TO_TEST.md and docs/FEEDBACK.md on disk went
  back to their 2026-10-25 state in one write (the cards HQ had moved since 00:52, four ledger rows and the scars' TO TEST section gone),
  between two commits whose copies had been fresh. Not resync (it only brings an exact older committed version up to HEAD); the writer was
  never found (the impact session was only running the simulator that minute; Codex and the story session were both active). The digest reads these files,
  so a stale copy misleads every session that starts, and a commit of one drops the user's words. HQ found it by comparing the ledger's
  highest id against origin/main's and restored all three with `git show origin/main:<path> > <path>` (no line was lost: the copies
  carried nothing new). The rule: a shared doc is never written from an earlier read; before naming one in safe-commit,
  `git diff origin/main --stat -- <path>`: a shared doc that loses lines against main is a stale copy, not a cleanup. Since 2026-10-26 (evening) safe-commit
  refuses such a copy itself (the ledger's rows, the board's DONE and REJECTED rows, three TO TEST sections at once); a cleanup on
  purpose passes `--allow-drop <path>`.
- **A stale .git/index.lock stops every door** (2026-10-26: 18:58, 20:12, 22:10, each with no git process alive: a git command killed
  mid-write, by a halt's process sweep or two doors resyncing the shared index at the same second). Since that night safe-commit clears one
  itself before it resyncs: older than 60 s with `pgrep -x git` finding nothing, it removes it and says so; younger, it waits up to 30 s.
- **A direct commit from a terminal bypasses the door** (2026-10-26, 20:52): 22f6f076 "quick backup" committed the whole working tree
  with plain git (the hook guards only the sessions' shells): a stale BOARD.md and docs/TO_TEST.md rolled four cards back and dropped two
  TO TEST sections, other sessions' unfinished files went in unchecked, and safe-commit's guard never ran. The impact session put both
  docs back from the last good commit plus its lines. A backup is never a commit of the shared checkout: anything on disk is already a
  session's work in progress, and `git stash` or a copy of the folder keeps it without landing it. The check that catches such a commit
  after the fact (the shared docs never shrink between HEAD~1 and HEAD) is in dev/check.mjs, "docs never shrink" (node-side: the page's checks
  can't read git); keyed as the guard keys them it would have passed 22f6f076 (two TO TEST sections, inside the two it allows; the board's
  damage outside DONE..PARKED), so it also looks for a stale copy's own signs, a board row back to an older text and a TO TEST section from
  the last day gone with its text, and `DOCS_AT=<commit> node dev/check.mjs --only x` judges any commit (22f6f076 fails, b6119c49 passes).
- **Seven lanes on one Mac** (2026-10-28/29, HQ's first review): the landings' full checks ran at once on four performance cores and 16 GB,
  the load passed 40, the co-op scripts timed out and nothing landed for over an hour. Then, with the checks queued, three more things
  cost hours: the queue was a race with an hour's give-up (now first come, first served, six hours), a doc another session committed
  during your check threw your landing away (docs now merge themselves), and a later round re-read the disk and committed another
  session's half-done lines unchecked (the checked paths are now frozen). Real-time co-op scripts waited fixed times and failed under
  load (they wait for values now). The rule under all of it: a shared resource needs one door, and a door must commit exactly what it
  checked.
- **The door read main too early, and the disk fell behind** (2026-10-29, HQ): a queued landing read HEAD when it joined the queue, so
  after an hour in line whatever landed ahead on its paths refused it, after a full check (the hook eleven times); it now reads main when
  its turn comes and merges what landed meanwhile. Copies put lines on main but not on disk unless the session wrote them there too, so
  the shared files drifted behind main for hours (localhost on the CDN, old names, dead code) until HQ caught it gating; the door writes a
  copy's lines to disk now. And HQ ran a co-op test beside a landing's check to try two scripts at once: the heavy three failed under the
  load, and the landing's check ran beside it. The rule: anything that starts browsers for a test is a check, and waits its turn
  (`safe-commit` holds the slot; a test of the check itself waits until the queue is empty).
