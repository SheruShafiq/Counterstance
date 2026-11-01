---
name: ios-simulator
description: An iPhone 15 Pro simulator (iOS 27) exists for phone checks in real mobile Safari; how to open the game on it
metadata:
  node_type: memory
  type: reference
  originSessionId: 670c0ff1-3396-4043-829c-579371392b7a
  modified: 2026-10-24T22:22:22.819Z
---

Set up 2026-10-09 (the user's target phone, rule 10). Device "iPhone 15 Pro", UDID 07B6C9BB-B289-4EF1-838C-BB237D3B3CAC, runtime iOS 27.0.
Boot headless with `xcrun simctl boot <udid>` (no Simulator.app window, so no focus taken), open the game with
`xcrun simctl openurl <udid> http://localhost:8765/` (the counterstance-node server, [[browser-pane-local-only]]), and take a screenshot with
`xcrun simctl io <udid> screenshot <file>`. Landscape and taps go through the simulator panel, which needs the user's
"Let Claude use it" grant.
**It is not muted:** headless still plays the game's sound out loud on the user's Mac (2026-10-25: "Some session is constantly playing the ambience"; a perf session had left it booted with the game open). Mute the game first (master volume 0) and `xcrun simctl shutdown <udid>` the moment the measure ends; never leave it booted. For Safari's engine without the simulator: `--webkit` on dev/check.mjs or run.mjs.
