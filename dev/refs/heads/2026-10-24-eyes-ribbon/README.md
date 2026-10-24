# Fixed-size eyes and Vee’s ribbon — 2026-10-24

FB-1025: “they seem to grow depending on camera distance”. The approved close almond keeps its 0.86 mask size at 0.7, 2, 5 and 12 m on both heroes; a small brightness lift carries distance. The serious-beat and expression checks still pass.

FB-1026: “I was very specific about it looking like a ribbon”; “Why can’t it be a cool pattern or fx?” Localhost: one black ribbon, 1.76 cm across at its root, 1.6 mm thick, 68 cm long. A rose-to-white thread travels through a sparse star pattern in the cloth shader. Body marks controls its light; Motion effects at zero stills the pattern. It darkens with the world. Production retains its existing cloth.

Checked: both hq-close sheets at 0.7 m; fixed-size distance sheet; three ribbon phases and pattern off; ordinary idle/run/sprint/rush/jump and an AI hit from side and rear. The rope stayed at 0.6800000000000227 m, one tail, no nonfinite vertices, 416 triangles. Targeted checks cover eye surface/expressions/serious beats and the neck fit, ribbon width and settings. Full suite and build run by safe-commit.

Reproduce:

- `node dev/tools/run.mjs dev/refs/heads/2026-10-24-eyes-ribbon/detail.js`
- `node dev/tools/run.mjs dev/refs/scarf/2026-10-21-rose/play.js`
- `node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee` (also clyde)

Not checked: physical iPhone performance or the user’s taste in the new cloth. Captures use the M4 Metal renderer through the isolated Chromium harness.
