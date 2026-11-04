# The approved locks' drift, bisected (2026-11-04)

The three approved looks (`dev/approved/`: vee-sheet, clyde-sheet, clyde-parry, locked 2026-10-13 in 4afa377e) drew 8 to 14% of pixels
off their locks on HEAD. `draw.sh <commit>` draws a commit's game files (git archive) with today's harness (approved.mjs, SwiftShader,
seed 1) in its own tree; `batch.sh` runs several at once. At the lock commit itself the shots draw 0.4 to 0.6% off (the harness and the
machine since then: the floor). `results.txt`: each commit drawn, % of pixels moved against the lock.

What moved them (the share each added):
- **9e123074** (2026-10-17): vee-sheet +10.3, clyde-parry +5. Its subject is the Combat Gods vocabulary, but it carried another
  session's change: Vee's embodied pass built in (veePass removed, embodiedMotion D, embodiedImpact B, the limbs' limits on her body;
  CS-234, "no options left"). Her pose.
- **70467098** (2026-10-16): clyde-parry +2.2. Clyde's parries keep the lights on (rule 3: "no darkness on Clyde parrying").
- **the sheet heads** (2026-10-19, f51614c, approved "The sheet"): clyde-sheet +0.8, vee-sheet about +0.2.
- **84967716** (2026-10-30, the user's "q commit"): clyde-sheet +4.1, clyde-parry +1.1, vee-sheet +0.15. The Alien X white shading made
  the default (sheetShade def B, FB-1054/FB-1071), Vee's sheet hips (FB-1071) and bust volume (FB-1089).
- **bbcf6f97** (2026-10-31): clyde-sheet +2.6, clyde-parry +1.5, vee-sheet +0.5. Both heroes' refined bodies (CS-208, FB-1189).

HQ's call (rule 12, 2026-11-04): every cause approved or ruled; re-locked to HEAD. `*_before-after.png`: each cause, the commit before | the commit.
