#!/usr/bin/env bash
# Proof A6: put the test page where it can be played from another machine.
#
#   bash tools/deploy_remote.sh [a folder to stage the copy in]
#
# The user, 2026-11-19: "I can't test further overmoonlight, deploy it somewhere for me to test remotely".
#
# A copy of only what the page loads (no tools, no test harness, no body the page does not use) goes to the Vercel project
# "a6-play", on the account this PC's Vercel tool is signed in to. It is not the live site and shares nothing with it.
# - The link it prints is new every time. Give the user the new one after each change.
# - The link asks for that account's sign-in (Vercel Authentication). Nothing is attached to a public domain, and the pages
#   ask not to be indexed. The jam's bodies are in the page for testing only and must stay behind that sign-in.
# - Each deployment is a "production" one made with --skip-domain: Vercel's name for a deployment that is given no public
#   address. A "preview" one is just as private but has Vercel's comment toolbar written into the page, and a game that uses
#   the keyboard does not want that.
set -e
HERE="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-${TMPDIR:-/tmp}/a6-play}"
rm -rf "$OUT"
mkdir -p "$OUT/models"
cd "$HERE/play"
cp index.html main.js fx.js sound.js realclip.js hands.js soft.js life.js vee.glb "$OUT/"
cp -r lib clips sfx "$OUT/"
cp models/clyde.glb models/judge.glb models/npc_casual.glb models/npc_ponytail.glb models/npc_suitm.glb models/npc_suitw.glb "$OUT/models/"
printf '{\n  "headers": [\n    { "source": "/(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex, nofollow" }] }\n  ]\n}\n' > "$OUT/vercel.json"
cd "$OUT"
vercel deploy --yes --project a6-play --prod --skip-domain
