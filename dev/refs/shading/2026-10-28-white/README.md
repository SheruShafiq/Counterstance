# White shading — completed evidence, 2026-10-28

HQ passed this shader at 0.7 m (FB-1054) and asked that it land unchanged with a fight sheet. The implementation was swept into `22f6f076` (the user's quick backup) before its report/evidence pass was complete. The default pass on 2026-10-29 changes no shader values: HQ passed the fight sheet (FB-1072). The user's later all-live instruction (FB-1159, dc042d3e) supersedes the earlier host split: B defaults everywhere, A remains the Try alternative. No host gate is added. default.json checks both heroes' actual materials with the old host flag both on and off, including saved choices.

The source and shader research is preserved in `dev/refs/shading/2026-10-25-white/RESEARCH.md` and its Khronos specification. The reference is each hero's `dev/refs/heads/2026-10-18_user_*_face_sheet.jpg`; those sheets are included beside the renders.

`white_*_final_desktop.png` and `white_*_final_phone.png` compare A/B on identical geometry, camera and clock: front, quarter, profile and back quarter at 0.7 m, then whole/clothed play views. `hq_close_*_white_final.png` reruns the required close gate, complete hair/eyes/ribbon on, approved body A. Clyde's neck and cheek now have the narrow contour rather than the broad white plate; the complete face reads as the approved face. The thin white band, black interior, sparse round stars and dimmer existing data lines are the same shader HQ reviewed. No new geometry, textures or draws.

`white_fight_{clyde,vee}.png`: three real arcade frames each, A beside B at 2, 5 and 10 m. Every pair has the same pose, clock, camera direction/FOV and world; only the two shaders change. Camera distances with an intervening wall are skipped. Guards, AI, damage, cooldowns and ordinary inputs run normally. Clyde's two attacks and jump, Vee's two cuts and airborne hit are recorded in `fight_*.json`. At 10 m the narrow contour is faint, but the torso/limb separation and travel direction remain visible; the weapon, ribbon and circuit cues keep their role. HQ reviewed this sheet and chose B as the localhost default (FB-1072).

The final desktop/852×393 viewport measurements are in `metrics_*.json`. Near-white pixels (every RGB channel >230) never increase in any compared view. Clyde's front at 0.7 m: 0.8202% → 0.0310% of the desktop frame; Vee 0.8204% → 0.2233% (her bright ribbon stays). This measures frame coverage, not resemblance or subjective readability.

The permanent `white shading: render and restore` check compiles actual frames, verifies that Body marks controls the stars, the parry's blackout emits zero light, and body/eye geometry plus A's shader restore exactly. Previous isolated A/B/B/A timings of this final shader are in `../2026-10-25-white/cost_phone_*.json`: M4 at the phone viewport, not an iPhone; median delta Clyde −0.085 ms (noise), Vee +0.330 ms. No physical-phone performance claim.

Not checked: physical iPhone/OLED appearance or GPU cost; two devices by hand. No redesign was made after HQ's close pre-gate.

`hq_close_*_white_default29.png`: fresh 0.7 m gates after the all-host default, approved A bodies and no explicit shading selection.
