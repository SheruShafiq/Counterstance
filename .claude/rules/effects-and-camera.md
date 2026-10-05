---
paths:
  - "js/fx.js"
  - "js/render.js"
  - "js/deflect.js"
  - "js/counters.js"
  - "js/touch.js"
---

# Working on effects, light and the camera

- Look at an effect alone: `node dev/tools/run.mjs dev/scenarios/fx-booth.js --arg fx=heavy` (or `--arg code="FX.burst(...)"`),
  and measure frames with `node dev/tools/frame-metrics.mjs`. A check that reads `FX.lit` is not the screen: measure pixels.
- The direction: pitch black, tiny very bright amber highlights, made for OLED. Every effect gets a setting (rule 10).
- Every parry cuts the light (rule 3) with one freeze capped at 55 ms (rule 2), and never slow motion.
- The camera never turns by itself (rule 5): `node dev/tools/run.mjs dev/scenarios/cam-trace.js --swiftshader` shows yaw drift.
