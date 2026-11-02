---
name: testing-canvas-games-in-preview-pane
description: How to test/screenshot the Counterstance canvas game when the browser pane throttles rAF and timers
metadata:
  node_type: memory
  type: reference
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-23T14:59:49.068Z
---

In this environment the in-app Browser pane often doesn't fire `requestAnimationFrame` and heavily throttles `setTimeout`/`setInterval` (the window gets occluded). Its screenshots also time out or come back stale. It can report a 0×0 window at load.

What worked for Counterstance (vanilla JS canvas, `index.html` + `js/*.js`):
- Drive the game synchronously from `javascript_exec` with a fake clock: stub `requestAnimationFrame`, then loop `Game.frame(t += 16.67)`. The run is deterministic, and nothing waits on timers.
- Capture frames with `canvas.toDataURL()` and POST them to a small no-cache Python dev server that writes PNGs to the scratchpad. Then Read the files. Build contact sheets (cropped cells around the player) to review animation.
- Force-enable audio with `Sound._force(true)` to catch exceptions. Use `Sound._measure(fn)` (OfflineAudioContext) to get peak/RMS levels, since audio can't actually be heard here.
- PowerShell 5.1 `Get-Content -Raw | Set-Content` corrupts UTF-8 (mojibake). Use Python or bash for in-place edits.
