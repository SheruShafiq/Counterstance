# Vee’s neon ribbon — 2026-10-25

Asked (FB-1032): “Vee's ribbon, the shape as it is now, approved. Give it emission like a neon bar light: a rose glow from inside the cloth with a soft halo, constant, the same at rest and at speed; measure it against the blade's and the eyes' whites so it stays the one bright thing that moves without washing the frame; a setting for its strength.”

The approved geometry is built in for public and localhost: one 68 cm tail, 1.76 cm root width, 1.6 mm thickness and the fitted neck band. The same movement and 416 ribbon triangles. The old two-tail geometry and approximate neck sampler are gone. No head, hair or animation values changed. `shape-gate.mjs` compares the approved geometry in 4782421 with this pass in localhost and public modes, at idle and at 18.8 m/s: zero difference in every ribbon vertex, triangle index and transform (shape-gate.json).

The new material remains on localhost for its visual verdict. Its black matches Vee’s suit; the rose-to-white travelling thread and sparse stars remain. Constant emission has a slightly brighter core across the cloth and uses the existing Bloom halo, with no extra geometry, lights or render passes. It dims with the world’s light. **Settings → The look → Ribbon glow**, 0–150%, default 100%; zero removes emission while leaving the pattern. Lines on the heroes controls the pattern; Motion effects at zero stops its travel.

## Light calibration

`measure.js` takes four views through ordinary inputs. Within each view, geometry and clock are fixed while glow changes through 0%, 75%, 100% and 150%. Each material group is also rendered alone into a linear float target before Bloom. The emission column is the 95th percentile of positive per-pixel on-minus-off luminance, isolating it from the moving thread and surface lighting. The other columns are each group’s total linear luminance at the 95th percentile. Hidden eyes and a sheathed blade are omitted.

| Desktop view, 100% | Ribbon emission | Ribbon total | Eyes | Drawn blade | Frame white area, off → on |
|---|---:|---:|---:|---:|---:|
| Idle rear | 0.9748 | 0.9781 | — | — | 0.5614% → 0.6264% |
| Idle front | 0.9746 | 0.9788 | 0.8191 | — | 0.7618% → 0.8061% |
| Drawn front | 0.9747 | 0.9863 | 0.9036 | 0.4613 | 1.6704% → 1.7062% |
| Rush side, 18.8 m/s | 0.9736 | 0.9964 | 0.4332 | 0.4611 | 1.2936% → 1.3078% |

The ribbon sits near the front-facing eyes and above the ordinary drawn blade; this is not a parry-flash comparison. Eye values change with angle and visibility. The emitted light differs by less than 0.13% between these views from pixel sampling; there is no speed or time multiplier on it. Default emission adds at most **0.065 percentage points** to white area and **1.014/255** to mean frame luminance. At the **852×393 viewport**, the largest white-area increase is **0.041 percentage points**. White area means post-process luminance ≥128/255 and minimum/maximum RGB >0.8. These bounds describe the captured views, not every possible camera or effect.

`desktop.png` and `phone.png` compare all strengths. `idle-rear.png` and `drawn-front.png` preserve full default frames. Both 0.7 m head sheets were reviewed; the rose halo stays below the face. `play.png` covers idle, run, sprint, rush, jump and a real AI hit from side and rear. `play.json`: one tail, 0.6800000000000227 m maximum rope length, no nonfinite vertices, 18.8 m/s rush, 14 damage taken. No browser or shader errors in these runs.

The JSON `cost` field is only a repeated static render-loop diagnostic on the **Apple M4 through ANGLE Metal**, excluding game updates. It is not a complete frame-time or phone-performance measurement. No physical iPhone FPS claim.

## Reproduce

- `node dev/tools/run.mjs dev/refs/ribbon/2026-10-25-neon/measure.js`
- `node dev/tools/run.mjs dev/refs/ribbon/2026-10-25-neon/measure.js --size 852x393 --arg name=neon_phone`
- `node dev/tools/run.mjs dev/refs/scarf/2026-10-21-rose/play.js`
- `node dev/tools/run.mjs dev/scenarios/hq-close.js --arg hero=vee` (also `clyde`)

The regression check in `dev/checks.js` uses ordinary inputs for idle/run/sprint/rush and verifies constant strength, zero, maximum and the actual settings slider. Full check/build through safe-commit. Not checked: physical iPhone performance, two human players on separate machines, or the user’s visual verdict on the new material.
