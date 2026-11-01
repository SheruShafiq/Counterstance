---
name: commit-through-private-index
description: Counterstance sessions share one checkout and index; commit only through dev/tools/safe-commit.mjs (hook-enforced); land shared-doc edits fast, others sweep them in
metadata:
  node_type: memory
  type: feedback
  originSessionId: e5a4c2a7-19f7-4de3-93ee-ce6ce31faf4f
  modified: 2026-10-19T20:29:44.459Z
---

**The rule (AGENTS §4.7, enforced by `.claude/hooks/git-door.mjs` since 2026-10-15):** `node dev/tools/safe-commit.mjs --msg <file> [--check] --push <paths> [path=file ...]` alone: it resyncs itself, keeping the named paths. A bare `resync.mjs` first restores committed files missing on disk, so it undoes an uncommitted deletion (2026-10-16). The hook blocks add, commit, reset, commit-tree and update-ref from a session's shell, so the manual GIT_INDEX_FILE recipes below are history: they explain why the door exists, never how to commit.

**Still true:** another session's safe-commit sweeps in whatever is on disk in the files it names (2026-10-16: my BOARD.md cleanup went out inside the music session's 80ca786), so land a shared-doc change quickly; re-read a shared doc from disk right before editing it; take the next FB number from the file, never from memory; never truncate a shared file before its new content is built; `git -c core.fsmonitor=false status -s <paths>` before trusting a clean status. Browser slots scale with the hardware (dev/headless.mjs).

**History:** On 2026-10-13 my Graphics commit (20cfa4b) went out with only BOARD.md: between my `git add` and my `git commit`, other sessions' commits took some of my staged files (gfx.js rode in 4afa377) and left others out, and my commit 8d81fd1 carried another session's touch.js/util.js. The live site had half a feature for hours.

**Why:** every Claude session (and Codex) on this machine works in the same checkout, so they share .git/index; `git add` then `git commit` minutes later is a race.

**How to apply:** build the commit in a private index, in one go:
`export GIT_INDEX_FILE=<scratch>/idx; git read-tree HEAD; git add <my whole files>;` for a file mixed with someone else's uncommitted edits, write HEAD + only my edits to a scratch copy and `git update-index --add --cacheinfo 100644,$(git hash-object -w copy),path`; `git write-tree`, `git archive` it to a temp dir (symlink node_modules, a `.git` file pointing at the repo) and run the build and `node dev/check.mjs` there; then commit with that index, `unset GIT_INDEX_FILE`, and `git reset -q -- <my paths>` so the shared index doesn't hold my old versions (someone committing it would revert me). Never `git add js/` or `-A`. Related: [[no-branching]], [[shared-ownership]].

Also (2026-10-13, the tools session): if another session has a file staged that you also changed (BOARD.md, TO_TEST.md), patch your lines into their staged blob too, or their next commit drops them; never `git pull --rebase --autostash` while others have work staged (it unstages it); headless runs queue for two machine-wide browser slots (dev/headless.mjs), so under load use the browser pane for a live test.

Also (2026-10-13, the reconciliation session): **the lost-update failure mode.** Two sessions wrote BOARD/FEEDBACK/TO_TEST/checks.js/dist/news.js in turn; the later writer held stale in-memory copies, so after the first one committed, the working tree sat one commit BEHIND HEAD (git status showed 7 modified files that were just old versions, plus an unrelated dist built from an older HEAD). Diagnose with `git hash-object <file>` against `git rev-parse <c>:<file>` over recent commits; if the tree holds nothing HEAD lacks, `git checkout -- <files>`. After committing with GIT_INDEX_FILE, run `git reset -q` (whole index, when nothing else is staged) or status shows `MM` and `git pull --rebase` refuses with "unstaged changes". Always re-read a shared doc from disk right before editing it, never from memory of an earlier read.

Also (2026-10-13, the descent session): **core.fsmonitor=true goes stale here and hides modified files from `git status`/`git diff`** (js/variant.js showed clean while its hash differed from HEAD). Before trusting a clean status, run `git -c core.fsmonitor=false status -s <paths>`.

Also (2026-10-13, night, the phone session): **HEAD can move between `git read-tree HEAD` and `git commit`.** A private index read from 4ea951c, committed after another session's a635fa1 landed, made 9fc8d5b carry the old js/prologue.js: it reverted their fix, pushed (restored in 2ea58a3). Right before committing: `[ "$(git rev-parse HEAD)" = "$READ_AT" ]`, and if HEAD moved, `git read-tree HEAD` again and re-add your files (the check stays valid only if their commit touched none of your files); then `git diff --stat HEAD@{1} HEAD` after the commit should list only your files. The ledger's FB numbers collide between threads too: take the next number from the file right before writing, never from memory.


Also (2026-10-14, CS-237): **it happened again, to me, and the tool existed.** dacf0cf's private index was read before a 14-min snapshot check; four commits landed; the commit undid them (restored in 0ad8648). **Use `node dev/tools/safe-commit.mjs --msg <file> --check --push <paths> [path=file ...]`**: it re-reads HEAD right before committing and stops if the new commits touched your paths. The manual flow in AGENTS §4.7 is what fails on long checks.

**Never truncate a shared file before its new content is built** (2026-10-14): `open(p, "w").write(f(open(p).read()))` empties p before reading it; when f raised, docs/FEEDBACK.md was left at 0 bytes with other sessions' uncommitted rows in it. Restored from the Time Machine local snapshot (`tmutil listlocalsnapshots /`; mounted under /Volumes/com.apple.TimeMachine.localsnapshots). Build the string first, then write.

**The current rule (2026-10-15, AGENTS §4.7, abd0c73): one door.** `node dev/tools/resync.mjs` (moves local main to origin/main without touching anyone's work in progress, restores committed files missing on disk), then `node dev/tools/safe-commit.mjs` from the shared checkout. Never commit-tree plus a direct push (I did on 2026-10-15 while main was behind; it skips the build of dist/news.js and leaves the checkout stale). If resync stops on a local commit with unpushed changes: note its hash, `git update-ref refs/heads/main origin/main`, `git reset -q`, re-run safe-commit from the working copies. Also: another session's safe-commit sweeps in whatever is on disk in the files it names (2ffd950 took my three Try-option rows in js/variant.js before the code they switch): land a cross-file change quickly, or keep it out of the shared tree until it lands.

Also (2026-10-19, FB-1014): **read every hunk of a path before naming it from disk, and before rebuilding a stale copy.** 627c4bf named docs/RESEARCH.md from disk and carried the music session's uncommitted 46-line section; then, rebuilding a stale BOARD.md onto HEAD keeping only the line I expected (CS-238), I dropped another session's uncommitted CS-020 row (no local snapshots to restore from). How to apply: `git diff HEAD -- <path>` right before safe-commit, and any hunk not yours makes it `<path>=<HEAD + your lines>`; when merging a disk copy, keep every disk line that isn't your own old text, and print the dropped lines in full before writing.

Also (2026-10-15, the Mac's last day): **safe-commit now starts from origin** (it runs `node dev/tools/resync.mjs` first: this Mac's main to origin/main, nobody's work touched), retries on a refused push unless what landed touched your paths, and cleans its temp copy on every exit (063d253). Run `node dev/tools/resync.mjs --dry` whenever the checkout looks stale (local main behind/ahead of origin, committed files missing on disk).

**2026-10-26 addition:** shared docs on disk can be a day-old copy (BOARD.md, docs/TO_TEST.md, docs/FEEDBACK.md went back a day at 17:47,
probably a resumed session writing from its context). Before trusting the digest or committing a shared doc: `git diff origin/main --stat --
<path>`; a shared doc that loses lines against main is stale; restore it with `git show origin/main:<path> > <path>` (allowed by the door).
2026-10-26, 20:52: a "quick backup" commit made with plain git from a terminal (the user's or Codex's) swept the whole working tree in past
the door; a session restored the docs. After any commit not made by safe-commit, check the shared docs' ids against the previous commit.
