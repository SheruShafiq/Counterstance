# Hair refit, 2026-10-25 (CS-208, FB-1020)

Built the HQ-gated FIT from b409c02 / dev/hair-lab.js into dress.js, on localhost. Both caps and every clump vertex match the lab exactly (maximum position error 0), including Vee’s lock roots and the cap’s fade to the head’s colour. The existing styles, heads and ribbon are retained.

Looked at hq_close_vee.png and hq_close_clyde.png at 0.7 m, plus lab_match_*.png: five clay angles, four game angles, the play camera and sprint. Smooth hairlines down to the sides and nape, no comb of skin teeth, clear eyes, Clyde’s trailing points intact. The lab_match first row is the built result, second row the lab. The old lab reference is ../2026-10-21_refit_*.png. Before sheets retained.

The cap changes from 735 to 2,147 vertices, +2,688 triangles per hero, once at construction; the animated clumps and rope counts stay the same. No extra draws. Concurrent M4 timing is not a phone benchmark.

Not checked: a physical iPhone’s FPS or two human players. Localhost review, not a new user approval. The machine preservation dry run stopped on macOS Photos Library access (EPERM); unrelated untracked references were not swept into this pass.
