# The sweep's prototypes (2026-10-05)

The scripts the audit agents wrote while measuring the game (docs/AUDIT_2026-10-05.md). **Prototypes, not tools:** nothing loads them and nothing depends on them. Paths inside them may point at the session's scratchpad; fix those when promoting one into `dev/tools` (BOARD CS-193, CS-194, CS-197, CS-200).

The ones worth promoting first:
- `anim/pose-read.mjs`: a text readout of any clip, solved by the game's own rig in Node.
- `anim/stick.py`, `tooling/pose-sheet.mjs`: the x-ray sheet.
- `anim/pose-fit.mjs`: the constraint fitter and clamp repair.
- `anim/overhead-exp.mjs`, `anim/sector-exp.mjs`, `anim/lint-heroes.mjs`: the animation findings.
- `chars/turnaround.js`, `chars/normals.js`: the body turnaround, and the ink-normal A/B.
- `fx/fx-timecode.js`, `fx/lummetrics.mjs`, `fx/fx-attrib.js`: the FX booth and the screen numbers.
- `audio/fit-loop.js`, `audio/glide-lint.js`, `audio/js-dsp-parry.mjs`: the sound fitter, the "cartoony" lint, and DSP without a browser.
- `cam/cam-readout.js`, `cam/pacing.js`: `Cam.trace` and the frame-pacing check.
- `tooling/moment-diff.mjs`, `tooling/rules-monitor.js`, `tooling/use-chrome.mjs`: golden moments, rule monitors, and the Chrome fallback.
- `core/symmap.mjs`, `core/tsconfig.json`, `core/globals2.d.ts`, `core/rng-census.js`, `core/elim-beats.js`: the code atlas, the type check, the random-number census, and level 3's beats.
- `docs/digest.py`, `docs/doclint.py`, `docs/token_bill.py`: the session digest, the docs lint, and the token bill.
