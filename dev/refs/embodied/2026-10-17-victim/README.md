# CS-234 victim response, 2026-10-17 to 2026-10-18

Combat Gods reference: `docs/RESEARCH.md`, sections 2 and 7; `dev/refs/combat-gods/keys/remake-2026_4m36s06_heavy-blow-cycle_every-frame.jpg` and `_hits-and-light.jpg`. Film: heavy every 14/24 s, held lower body for 8/24 s; a kill's body flies through spray. The implementation uses continuous 60/120 Hz poses, not the film's frame clock.

`before-motion.json.gz` and `before-side-front.png` are the initial shared-working-tree baseline before the cleanup landed. Later clothing/head changes mean this image is not a strict visual A/B.

`final-motion.json.gz` and `control-motion.json.gz` are the same current tree, 595 frames each. The control overrides only `Reactive.victimScale` in the test page; other effects and their cosmetic random stream stay identical. `comparison.json`: zero differences in full-precision gameplay pose/joints, state, health, root, velocity and animation timing. Throw and ordinary-play results also match. The Motion effects slider at zero was checked separately; turning the whole slider off changes other effects and cosmetic random draws, so that is not used as a pose-invariance proof.

`held-levels.png`: a controlled heavy-brace probe from side/front, three blows 14/24 s apart. 16/32/48 cm target dip, 50 ms settle, held until 650 ms, recovery by 900 ms; already-low poses clamp at hy=-0.5. No forced kneeling or flat-on-floor clip. `hit-opposite-sides.png`: actual input-driven cuts on an ordinary gunner, AI and ordinary rules intact, frames 23/32/40 from opposite sides. `shot-play-side.png`: Clyde's actual shot, body flight and spray, then landing. Eye target health is 400 so repeated hits can be watched; the separate motion scenario uses normal enemy health in ordinary play.

`eye-takes.json.gz` keeps scripts, options, events and frame data for replay. Eye's victim trace records gameplay joints; use the motion JSON's visual joints to measure this presentation layer. Screenshots show the drawn body. Phone performance, WAN co-op and subjective approval remain unverified. Full local checks, including local WebRTC, run through safe-commit.
