# Embodied combat — CS-234

**2026-10-12 · owner: Codex · branch: `codex/embodied-combat` · in progress.**

The user: “I love all 3, especially 1. I'd say create a branch of your own and go for it”. This explicitly overrides the no-branch rule for this work only. Claude continues on main; do not auto-merge or delete this experimental branch.

## Scope and coordination

1. Animation first: contextual support, bounded contact constraints and force response across actions, preserving authored timing and silhouettes.
2. Shared impact information for directional FX and synthesized sound, with explicit presentation priorities.
3. More expressive environmental responses, beginning with bounded material-aware prop contacts; structural gameplay expansion follows only when proved.

Prefer new `js/embodied.js` with narrow hooks in `rig.js`, `player.js`, `combat.js`, `enemies.js`, `bodies.js`; options in `variant.js`, load order in `index.html`, checks and a dedicated scenario. Avoid deep simultaneous changes in these areas. Existing CS-207, CS-043, CS-224, CS-215 and CS-050 overlap: coordinate through this brief, not duplicate foundations. Claude retains rendering/performance/stutter, story, trailer, UI and encounter-lab work. Nothing here authorizes merging experiments into the live game.

## Acceptance

The existing game remains option A. Experiments must be playable options, off by default. No changed hit windows, input timing, hitboxes, hero velocity, parry freeze, shared co-op clock or automatic camera yaw. Preserve approved body tumbling, Vee's air combos, Clyde's locomotion and all selected sounds. No full ragdoll. New sound must be synthesized and level checked.

Measure an unchanged-default fingerprint before and after; test enabled behavior numerically, resets, options and co-op. Inspect motion in x-ray and ordinary play from multiple sides. Run the full check and build before publishing the branch. Document what is actually built and unverified; taste belongs to the user.
