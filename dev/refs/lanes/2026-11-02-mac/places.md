# Places lane (CS-029): handoff, 2026-11-02

## Landed (main, from safe-commit's "committed" lines)
- 3457b418: the arcade rooftop drawn as instances (render CPU 1.08 to 0.39 ms, draws 173 to 78)
- 6a58763a: the dusk rooftop (Variant arena A) removed, HQ's call (FB-1194)
- cf73612a: the rooftop's dusk band a low city glow at 11°
- 2c44d263: the Long Streets' movement line (town.js moveLine: fronts, gantries, fire escapes, bays, awnings), home's back way out, the z -70 pocket closed; the check "the Long Streets' movement line"; scenarios streets-line/moves/seams.js; sheet dev/refs/places/streets-moves-2026-11-01.png

## Unlanded
- Nothing. Every path of mine on disk equals HEAD; unlanded.patch is empty. The rest of ~/.cs-places is scratch (logs, landing copies, edit scripts).

## Next, in order
1. The wall-run lamps at z 222 and -180 wash the whole front flat warm (streets_vee_run, streets_clyde_run), more light than any other piece: a narrower cone that grazes the wall, so the wall is marked and stays black (HQ, 2026-11-02).
2. The Long Streets' own cost: 5–6.5 ms render CPU and ~940k triangles a frame against the arena's 0.4 ms. Measure with dev/scenarios/streets-line.js --arg time=1 (render CPU back to back, draws and triangles; never gl.finish timing: Apple DVFS).
3. The bike stand-in's crash at z 68.6 is the cycle's own barricade at (-3.4,70), on HEAD before this work: the cycle lane's, not places'.
