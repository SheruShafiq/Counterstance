---
paths:
  - "js/anims.js"
  - "js/rig.js"
  - "js/vee.js"
  - "js/clyde.js"
  - "js/player.js"
  - "js/movement.js"
---

# Working on poses, clips and attacks

- Don't judge a pose from the game's look (it hides flaws). Before and after an edit: `node dev/tools/pose-read.mjs <clip>`
  (`--brief` for the checks only), and look at `node dev/tools/pose-sheet.mjs <clip>` (the x-ray). `--attacks` lists every attack.
- Signs: `yaw`/`cYaw` + turns the body to its LEFT; `aR`/`bY`/`hdY` + is the body's RIGHT. `PD` takes degrees, `P` radians.
- A hit's moment is the clip's contact (`markers.contact`, else the first `'snap'` key); `ATTACKS.active` is the hit window, kept
  by hand in step with it (pose-read's `sector` and `peak` checks show where they disagree).
- Approved moves (level 3, the wheel, the strings...) change only as options the user picks (rule 12).
- The architecture: `docs/guide/architecture.md` (the player, animation).
