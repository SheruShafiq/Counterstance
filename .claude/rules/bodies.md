---
paths:
  - "js/dress.js"
  - "js/heroes.js"
---

# Working on the heroes' bodies and clothes

- Review a body on a neutral card, not in the scene: `node dev/tools/run.mjs dev/scenarios/model-sheet.js --arg hero=vee`
  (four views, silhouette and shaded, plus widths every 10 cm to compare before and after).
- The look is the user's choice (2026-10-03, "shadow shapes"): near-black bodies, colour only in the light, no faces. Keep figures
  dark-dominant; bright, flat, evenly lit bodies showed every flaw ("that looks horror").
- Nothing hero-specific goes in the body: add a hook on the hero's definition (heroes.js lists them).
