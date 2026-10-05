#!/bin/bash
# Every session: print the digest (where the project stands, ~2k tokens: what's in progress, waiting on the user, approved,
# rejected, the last passes, open questions). It replaced reading all of BOARD.md (33.6k tokens, more than one read returns),
# 2026-10-05. Whatever a SessionStart hook prints reaches the session as context.
# Cloud sessions (Claude Code on the web) first install the dev tools' dependencies (three r170, TypeScript's parser): the
# cloud container can't reach jsDelivr, where the game loads three from, so the headless check needs it from node_modules.
cd "$CLAUDE_PROJECT_DIR" || exit 0
if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ]; then
  npm install --no-audit --no-fund --loglevel=error >/dev/null 2>&1 && echo "(cloud: dev tools installed; node dev/check.mjs runs here)"
fi
node dev/tools/digest.mjs 2>/dev/null || echo "(the digest failed: run node dev/tools/digest.mjs and read BOARD.md's columns)"
exit 0
