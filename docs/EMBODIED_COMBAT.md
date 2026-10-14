# Embodied combat — CS-234

**2026-10-12 · owner: Codex · branch: `codex/embodied-combat` · in progress.**

The user: “I love all 3, especially 1. I'd say create a branch of your own and go for it”. This explicitly overrides the no-branch rule for this work only. Claude continues on main; do not auto-merge or delete this experimental branch.

## Scope and coordination

1. Animation first: contextual support, bounded contact constraints and force response across actions, preserving authored timing and silhouettes.
2. Shared impact information for directional FX and synthesized sound, with explicit presentation priorities.
3. More expressive environmental responses, beginning with bounded material-aware prop contacts; structural gameplay expansion follows only when proved.

Prefer new `js/embodied.js` with narrow hooks in `rig.js`, `player.js`, `combat.js`, `enemies.js`, `bodies.js`; options in `variant.js`, load order in `index.html`, checks and a dedicated scenario. Main owns these systems. Existing CS-207, CS-043, CS-224, CS-215 and CS-050 overlap: inspect current main before extending this experiment and reuse its foundations. Claude retains rendering/performance/stutter, story, trailer, UI and encounter-lab work. Nothing here authorizes merging experiments into the live game.

## Acceptance

The existing game remains option A. Experiments must be playable options, off by default. No changed hit windows, input timing, hitboxes, hero velocity, parry freeze, shared co-op clock or automatic camera yaw. Preserve approved body tumbling, Vee's air combos, Clyde's locomotion and all selected sounds. No full ragdoll. New sound must be synthesized and level checked.

Measure an unchanged-default fingerprint before and after; test enabled behavior numerically, resets, options and co-op. Inspect motion in x-ray and ordinary play from multiple sides. Run the full check and build before publishing the branch. Document what is actually built and unverified; taste belongs to the user.

## First playable branch pass — 2026-10-13

**The larger feature set is still in progress.** This pass establishes three optional systems; it is not a replacement physics engine or a finished rewrite of every animation and sound.

Pause → **Try options → Both**:

- **Body and contact:** A Today's; B Grounded; C Elastic. Selected grounded hero and enemy attacks keep a support foot in world space, load the torso from incoming movement, and compensate the weapon hand near authored contact. Hits, parries and shotgun recoil drive bounded pose springs. Reactions begin from the interrupted posture. The approved airborne movement and fallen-body animation keep ownership.
- **Impact composition:** A Today's; B Directed. A pool of 24 contacts selects up to four accents each frame, merges nearby pellet/chip events, puts parries first and reserves 140 ms before secondary material sounds. Original parry/attack tells and sounds remain. Existing trimmed, synthesized material voices are reused, at most one per 90 ms. The new accents have a separate synchronous cosmetic random stream: extra particles must not change the gun's existing random flourish or its muzzle direction.
- **Rubble contacts:** A Today's; B By material. Wood, clay, metal, tile and stone have different bounce, grip and angular damping. Oriented fragments sweep against wall faces and settle onto a face; removed walls stop colliding. These are cosmetic fragments, not damage-dealing projectiles. Existing prop throws, structural support/destruction and host authority remain the gameplay systems.

Integration is concentrated in `js/embodied.js`. `solveRig` accepts an optional pose and reusable scratch space; only rendering sees the corrected joints. Authored pose, gameplay joints, root, velocity and clocks remain separate. The host sends the finished visual pose through the existing pose slot; the guest does not solve it again. Protocol 17 identifies this experimental branch. Directed impact messages are replayed locally without echo. Material fragments remain local cosmetic simulations, as existing rubble was; their transforms are not network-synchronized.

### Evidence and limits

- `node dev/embodied-verify.mjs`: exports ancestor `43cd409` into a temporary directory, then compares the ancestor, current A and all B options. All 12 combat segments match, including pose hashes and gameplay fields across 2,322 frames. This is the fixed script's coverage, not proof of every possible fight.
- `node dev/embodied-coop.mjs`: two Chromium clients over real local WebRTC; transmitted visual pose, separate gameplay pose, no duplicate correction/event echo, unchanged co-op clock.
- Focused checks: bones retain their lengths; a held frame does not accumulate corrections; a transition does not double a hit; option-off and teleports reset; cosmetic RNG/network scopes restore even after an effect error. Thin-wall sweeps tested at 12 and 240 m/s; removed wall stops blocking.
- Controlled moving Vee slash: authored support-foot travel 35.9 cm versus 8.5 cm with the layer; near-contact hand error at most 1.95 cm in that probe. Some foot slip remains where the fixed bone lengths cannot reach the anchor. No claim of perfect foot locking.
- Same initial drop: metal's first rebound 3.77 m/s versus stone's 1.31 m/s; travel 1.89 m versus 1.03 m. All five material probes settle.
- Viewed side-by-side authored/visual skeletons, ordinary fights from two angles (guards/AI/cooldowns active), both heroes receiving real enemy hits, Clyde's idle/run/jump/landing, and fragments from all five prop materials. Captures and machine-readable results are in `dev/shots/embodied*` and `dev/shots/moves_clyde_embodied*` (generated, not committed).
- Full check: **77 passed, 3 warnings, 0 failures** (90.0 s), including campaign, town, prologue and embodied co-op. Warnings are the existing clip reach baseline, documentation size and sound-count baseline drift. The single-file build boots and its three options work. Its smoke check caught two existing packaging omissions: the document body and renderer globals used by the title. Both are fixed, with packaged-page startup now part of the full check. Audio lab: reused material voices measured −29.3 to −31.4 LUFS, versus the parry at −10.2 LUFS (default sound selection); no new trim or voice. This does not establish audibility in a full fight on a physical phone. The branch adopts main's committed browser queue (`6069a2c`) for development runs so sessions share the machine; it does not change game performance systems.
- **Not checked:** physical iPhone, sustained mobile cost, Safari, WAN co-op, two-human play, or the user's judgment of weight/readability. No new audio voice was authored. Frame sheets are not a verdict on animation feel.

## Target contact pass — 2026-10-14

Grounded/Elastic now make small wrist corrections toward a reachable target during selected grounded blade attacks. A guard aims at the opposing steel; an unguarded cut aims at the torso. The target stays selected through the cut, corrections fade when it leaves reach, and airborne/special moves retain their approved ownership. Reach is bounded to 22 cm of hand offset; parries can turn the blade by up to 0.22 radians. Bones, gameplay joints, sectors, damage and timing stay unchanged. This reduces small gaps; it does not promise complete blade contact or move the opponent's wrist.

Directed now shares that reachable contact between the primary flash, its accent and sound pan, including the existing pressed/carried parry path. The visual blade trail follows the corrected hand. Co-op sends the finished pose once.

Evidence: the controlled thrust's gap falls from **19.35 cm to 4.82 cm**, with a maximum **16.02 cm** wrist adjustment. Checks cover target departure, cancellation, no switching to a bystander, unreachable targets, fixed bone lengths and frozen frames. Ordinary play with guards/AI/cooldowns active records eight corrected Vee attack frames (maximum **7.14 cm**), real damage both ways, and five normal parry answers, two eligible for aiming (maximum **10.71 cm**). Viewed the thrust and parry x-rays and ordinary fight sheets from two angles. Some parries remain visibly separated; paired correction is unfinished. The local two-client WebRTC check now has eight steps, including actual contact-pose transmission. Full check: **78 passed, 3 existing warnings, 0 failures** (91.0 s). The ancestor/default/enabled replay still covers 2,322 frames across 12 segments.

Not checked: every blade clip, physical iPhone/Safari, WAN/two-human play or animation feel. Clyde and approved airborne combos do not use this new target correction. No new sound recipe in this pass.

## Rubble transfer and contact sound — 2026-10-14

By material now lets cosmetic fragments transfer force to each other and wake settled pieces. Relative swept box contacts use the fragments' oriented extents and material density; a small spatial hash bounds candidate work to 8,192 bucket/piece visits per update, with at most eight substeps. A crowded scene can skip additional pairs when that budget is exhausted. This is a conservative fragment solver, not exact oriented-box contact, stable stack simulation or gameplay prop damage. Intact prop-to-prop transfer and synchronized environmental mechanisms remain separate unfinished work. Rubble transforms and sounds stay cosmetic and local on each co-op client.

With Directed also enabled, moving ground contacts produce brief material-specific scrape or roll grains. Wood, clay, metal, tile and stone each have their own synthesized recipes, registered and cached through the existing sound system. Grain starts share the chip sound budget (at least 140 ms apart for motion grains) and the parry's 140 ms reservation; no permanent loop. These sounds are additive details, not replacements for approved action sounds. Motion FX and the existing rubble option control the effects; switch Directed off to remove the optional contact sound layer.

Evidence: the swept test at 240 m/s transfers velocity to a resting piece without crossing it, conserves linear momentum and loses linear kinetic energy; the three-piece test wakes both recipients and moves the last from 0.23 m to 0.706 m. Checks include a near miss, frozen frames, bounded work with 1,200 pieces, sound priority and no rubble impact messages. Viewed real fragments from all five prop materials and a controlled transfer sheet; all tested prop pieces settle. Ten sound renders, trimmed individually against existing chip impacts (−29.3 to −31.2 LUFS), measure **−34.5 to −34.8 LUFS**, with **0–0.5 LU** loss in the simulated phone filter. This is measurement, not a listening verdict.

Busy-fight masking: wood and stone scrapes clear the lab threshold; clay/metal/tile scrapes and several rolls are masked during combat, especially on the simulated phone. They are quiet aftermath detail, not combat tells. Variations across takes in the masking run measure roughly −34 to −38 LUFS. The real prop scenario actually emits wood/metal/tile scrapes and a metal roll; the remaining recipes were checked in isolation. The 2,322-frame ancestor/default/enabled replay has no pose or gameplay drift.

Full suite: **79 passed, 3 warnings, 0 failures** (367.1 s including the browser queue), including the campaign, town and eight-step embodied co-op checks and packaged startup. Warnings: the existing clip reach and documentation size baselines, and sound count now 171 versus the old 115 baseline. The strengthened connected-peer grain/no-echo check also passes.

Not checked: physical iPhone cost or listening, stable rubble stacks, WAN/two-human play.

### Next work in this feature set

Expand support/contact contracts only after playing Grounded versus Elastic. Broader paired contact, stronger primary voice/effect coordination, intact prop-to-prop impulse transfer and synchronized environmental mechanisms remain unfinished. Before extending these, check main: CS-239 now owns the broader procedural impact system, and CS-238 owns posing tools. Reuse their foundations; this branch does not reserve main’s systems. Do not replace the approved tumble with a full ragdoll.

## Posing tooling proposal retained — 2026-10-14

Proposal only, not implemented here. Main now tracks **CS-238**, the posing tools before animation polish; extend that work rather than create another lab. Its mannequin/reference/silhouette comparison, measured craft checks and intent posing are complementary to this proposed runtime evidence:

- Capture authored, gameplay and final rendered poses together, with the opponent, feet, weapon paths and play camera. Show which layer caused a difference; auto-frame the subjects.
- Label intent: support foot, hips/chest/blade lead, free-hand clearance and silhouette. A bounded solver should export ordinary editable keys and explain conflicting goals.
- Show anticipation, commitment, contact, follow-through, recovery and cancel timing; equal-time spacing of hips, chest, hand and blade; damage, FX, sound and freeze on separate clip-time and real-time tracks.
- Reuse Replay/Theatre for transitions from sprint, interrupted recovery and parry; early/late cancellation, miss, guard and distance variations. Attach discontinuity warnings to visible frames.
- Compare a few controlled variants on identical recorded input, with normal-speed playback, mannequin/x-ray views, measurements and the exact patch.
- Extend approved-image examples to motion sequences with the user's reason for approval and known failure examples. Only the user approves feel.

No single animation-quality score and no automatic correction of intentional stylization. Recommendation: shared live capture and timing evidence first, prove one blade cut, parry and Clyde transition, then controlled variants. Claude owns main's tooling; check CS-238 and the animation guide again before implementing any of this.

## Review after integrating main — 2026-10-14

Main through `153a528` is integrated; its latest additions are music-authoring tools and their documentation and generated build/news, with no game-logic changes since the tested `6000881`. Its current controls, menus, Classic-only sound, chargeable thrust, removed Flash, replay, shared defaults and browser tools are retained. Claude’s uncommitted work is read for overlap but never copied mid-edit or modified here. Check origin/main again before publication. CS-238 owns posing tooling; CS-239 (seen in main’s working board) owns the broader procedural world-impact proposal. Further work here must extend those rather than duplicate them.

**What to look for:** the current authored moves with better support and local reactions, not a new moveset. Start with all three rows on Today's. In Playground, run into Vee’s grounded cuts, hit a guarding ronin and parry; switch only Body and contact to Grounded. Look at the supporting foot and torso, and whether small gaps between blade and target shrink. Elastic exaggerates the body response for comparison. Large gaps and some foot slip remain. Clyde gets force/recoil response; the target-aware blade correction is Vee’s.

Then enable Directed: the primary flash, directional accent and sound pan share a reachable contact, and extra material sounds leave room for the parry. Judge whether the exchange reads clearly. Finally enable By material and break varied props: metal skips, stone grips, fragments settle and knock neighbours loose. With Directed on, scrape/roll grains should be quiet aftermath details. This affects cosmetic fragments, not intact-prop gameplay or damage. Disable each row to compare immediately.

On a remote preview, main’s developer gate hides Try options until developer mode is unlocked using `#dev`. The same options are available directly on localhost. Use the same branch build on both co-op machines. Physical-phone performance, listening and the user’s judgment of feel remain unverified.

Verification of the combined build: **94 passed, 3 warnings, 0 failures** (145.7 s); all four local WebRTC scripts pass. Warnings: existing clip reach findings (41 clamps, worst 50.5 cm), documentation size and sound-count baseline 115→170. The 2,322-frame/12-segment comparisons against `6000881` and `81ade25` have no default-pose or gameplay drift; enabling all B options also leaves gameplay poses and state unchanged in this script. Fresh target/parry x-rays and ordinary play from two angles were viewed, plus material and chain-transfer sheets; no scenario errors. The controlled foot-slip and contact-gap results above are reproduced. All 170 registered actions render. The snapshot runner now resolves a worktree’s actual Git directory, so its generated build identifier passes the existing check. The user explicitly authorized this verification alongside main’s occupied browser slot; no permanent queue policy changed. Physical-device/remote-preview runtime, WAN play and feel remain unverified.

Final sync note: main’s `81ade25..153a528` changes contain music tools, documentation and generated news/bundle only. After regeneration, packaged build and build-label verification passes: 12 passed, 2 existing warnings, 0 failures (11.4 s). The full game checks above cover the unchanged runtime source.
