#!/bin/bash
# Dev-only: the recording snapshot: a detached worktree of origin/main in a cache folder (never the repo itself), served on :8767,
# with this dev/trailer linked in. Stops at the first failure (2026-10-12: a wiped scratch folder let a later step run in the real repo).
set -euo pipefail
REPO=$(cd "$(dirname "$0")/../.." && pwd); CACHE="$HOME/Library/Caches/counterstance-trailer"; SNAP="$CACHE/snap"
mkdir -p "$CACHE"; cd "$REPO"; git fetch -q origin
if [ -d "$SNAP/.git" ] || [ -f "$SNAP/.git" ]; then
  cd "$SNAP"; [ "$(git rev-parse --show-toplevel)" = "$SNAP" ] || { echo "not the snapshot: $(pwd)"; exit 1; }
  [ -L dev/trailer ] && rm dev/trailer; git ls-files -z dev/trailer | xargs -0 git update-index --no-skip-worktree; git checkout -q -- dev/trailer; git checkout -q --detach origin/main
else
  git worktree prune; git worktree add -q --detach "$SNAP" origin/main; cd "$SNAP"
fi
[ "$(git rev-parse --show-toplevel)" = "$SNAP" ] || { echo "not the snapshot"; exit 1; }
# The link below would read as 80 deletions and an untracked path in this worktree (the user, 2026-10-13: "an obnoxious amount of changes"):
# the tracked files are marked skip-worktree and the link is excluded by a file this worktree alone reads (never the repo's own exclude)
git -C "$REPO" config extensions.worktreeConfig true; git config --worktree core.excludesFile "$SNAP.exclude"; printf '/dev/trailer\n' > "$SNAP.exclude"
git ls-files -z dev/trailer | xargs -0 git update-index --skip-worktree
rm -rf "$SNAP/dev/trailer"; ln -s "$REPO/dev/trailer" "$SNAP/dev/trailer"
echo "snapshot at $(git log --oneline -1 | cut -c1-70)"
if ! lsof -ti :8767 >/dev/null; then (python3 "$SNAP/dev/serve.py" 8767 "$SNAP" > /dev/null 2>&1 &); echo "serving $SNAP on :8767"; fi
