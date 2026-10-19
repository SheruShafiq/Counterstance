# Heads and faces — 2026-10-19 (CS-208, FB-983)

Asked: “Claude is struggling alot with getting the characters head and faces right, can you maybe give it a shot.”

Source: the user's [Clyde](../2026-10-18_user_clyde_face_sheet.jpg) and [Vee](../2026-10-18_user_vee_face_sheet.jpg) face sheets, viewed directly. The horns were rejected; their silhouettes were not reinstated. Baseline is bf9520c.

What I read in the sheets: continuous forehead/cheek surfaces, no separate brow shelf; Clyde's front jaw ends in a short, broad chin, Vee's is finer; the eyes sit on the head's surface and turn away with it. The profile and front in these generated sheets are not perfectly consistent, so the overlay is a visual comparison, not a claim of exact reconstruction.

Built in the existing localhost “The sheet” head option (js/dress.js):
- Both brows blend into the forehead instead of projecting as a narrow shelf. Vee retains her previous head size, chin and hair.
- Clyde's cheek/chin masses merge into a broader, rounded-square lower jaw; removed the isolated cheek/nose lumps. His original approved hairstyle is unchanged, fitted by the existing skull sampler.
- Eyes reuse indexed patches of the face's triangles, offset 0.2 mm in head-local units, instead of flat panels offset by 8.5–9.5 mm. Perspective reveals a light on the surface rather than a floating lens. The distance readability adjustment grows the light in shader coordinates, never the geometry. Expressions, gaze, blink, trails and glints remain the existing system.
- Production/Today's heads retain their original geometry and eye positioning.

Evidence: before/after 0.7 m captures have the sheet head in the top row, Today's in the bottom row. Eight-view sheets show the head without hair in clay and silhouette. The Clyde overlay places the bald silhouette over the supplied face sheet at equal crown-to-chin height. Motion sheets show ordinary idle/run/jump, including front/back and the play camera. Expressions sheet includes 0.7 m, 2 m and an actual ronin hit (12 hp on each hero), ordinary AI and damage rules on.

Checks: syntax; 223 authored poses unchanged; new `sheet eye surface (CS-208)` regression samples both eye meshes against the source head (within 0.21 mm), verifies distance scaling keeps the surface fixed and expressions still switch. Existing eye check passes. Full safe-commit check result is in the commit message. Added eye triangles: 8,678 for Vee, 8,737 for Clyde, indexed and built once, same draw-call count; this is not a phone frame-time measurement.

Still off: Clyde's tall pompadour/hairline and rear jaw-to-neck contour differ from the reference. Vee's pointed chin remains the previous version's. The near-camera rim and rage/shock bloom are bright. This is a refinement to review, not an art approval or an exact match. No physical iPhone or two-human co-op visual review. The machine-preservation dry run was blocked by macOS denying an old referenced Photos-library file; no private-library access was forced.

Try: localhost → pause → Try options → Vee/Clyde → Her/His head → The sheet; Both → Eyes → the films' eyes.
