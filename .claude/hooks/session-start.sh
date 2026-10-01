#!/bin/bash
# Cloud sessions only (Claude Code on the web): install the dev tools' one dependency, three r170, so the headless
# check (node dev/check.mjs) can boot the game. The cloud container can't reach jsDelivr, where the game loads three from.
# Local machines don't need it: there the browser reaches the CDN. Idempotent; npm install reuses the cached container.
set -euo pipefail
if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then exit 0; fi
cd "$CLAUDE_PROJECT_DIR"
npm install --no-audit --no-fund --loglevel=error
echo "Counterstance: three installed for dev/check.mjs. Run 'node dev/check.mjs' before pushing (AGENTS §7)."
