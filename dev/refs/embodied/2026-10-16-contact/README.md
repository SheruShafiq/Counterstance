# CS-234 contact capture, 2026-10-16

Run: `node dev/tools/motion-capture.mjs dev/scenarios/embodied-targets.js --out dev/shots/motion_resume_contacts --max-frames 3600`.

1,556 frames, no drops/errors; 64 contact observations. Five ordinary parries, two acquired a reachable bind. X-rays and normal parry sheets inspected. `summary.json` retains the numeric contact observations. `contact-frames.json` retains all 64 contact frames with full-precision poses and source clips; the complete run regenerates in dev/shots.

The current one-sided bind does not guarantee touching blades: the first captured reachable parry has a 46.38 cm gameplay blade gap and 47.70 cm rendered gap, then the enemy recoils out of reach. The torso/spring pose can move the wrist in addition to the bounded contact correction. The reported maximum total wrist displacement (32.70 cm) must not be confused with the contact layer's 22 cm bound. This is evidence for the next paired-contact design, not approval of animation or a claim that paired wrists are implemented.
