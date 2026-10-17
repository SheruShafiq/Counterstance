# Embodied combat — CS-234

**2026-10-15 · CS-234 · owner: Codex, coordinated with Claude · main · in progress.** **Since 2026-10-17 (Q167, FB-939): Driven, Directed and By material are the defaults; Claude owns the rest (Codex is out of usage). Where this file says default-off, that is history.** The leak that held two of them back was the game loop's step accumulator, not this layer (BOARD CS-234; check `stepDust`; `dev/scenarios/embodied-leak.js` traces any two runs frame by frame and names the first value that parts).

The user explicitly requested: “document your question and the things I need to test that you built properly, merge it with main ... and afterwards continue building the things on you list.” This supersedes the earlier branch-only instruction. It authorizes integration and continued development, **not approval of an unplayed option**. All three experiments stay default-off and require developer mode. The original branch history remains in Git; a normal clone of main contains the work.

## Resume on another machine

Read AGENTS.md, run `node dev/tools/digest.mjs` and `node dev/tools/systems.mjs`, then read this document and BOARD’s CS-238/239. No Codex cache, old worktree path, private Git index, browser profile or session transcript is required. The rest of this file records historical evidence, with dates; these instructions are current.

From a normal clone of `SheruShafiq/Counterstance`, on `main`:

```sh
git pull --ff-only
npm run setup -- --node-only
npm run dev
```

Open `http://localhost:8770/#playground/9`. Node/npm are prerequisites; setup installs the pinned project dependencies and Chromium. Full `npm run setup` is only needed for reference-tracking tools. Read `docs/guide/testing.md` for other platforms and browser settings. Developer mode is automatic on localhost; on the hosted game use `#dev` and the existing developer password. Do not disable Vercel protection or commit credentials.

**State that does not travel:** option picks and votes are browser-local; select them again. Generated screenshots, raw check logs and recordings in ignored `dev/shots/` are not Git evidence; the scripts below regenerate them. Historic `node_modules` symlinks and temporary indices must not be copied. The feature code, scenarios, tests, measured summaries and remaining decisions are tracked. Other sessions’ unfinished files are preserved separately under `handoff/2026-10-15/` by main’s machine-move pass; compare those held copies against current main and merge only their new lines. Never copy an old whole file over the integrated code. References now live in `dev/refs/` via Git LFS; see its README for fetching the large files.

## Review checklist and the question, in plain English

Pause → **Try options → Both**. Begin with all three on **Today’s**; change one row at a time. Run the same action again, then switch back immediately. No option has the user’s approval yet.

| What to try | Action | What you are judging |
|---|---|---|
| Body and contact: Grounded | With Vee, run into grounded cuts; attack a guarding ronin; parry. Compare Today’s, then Elastic. | **Do attacks feel more solid and connected, or does the character look stiff and held back?** This is Q167. Look for reduced foot slide and smaller blade gaps. Elastic makes the body reaction stronger. Speed, hit windows and damage do not change. |
| Body and contact: Grounded | With Clyde, run, jump, land, fire, kick and take a hit. | Does recoil/body response improve the weight while preserving the movement you approved? Clyde does not use Vee’s blade-target correction. |
| Impact composition: Directed | Parry during a busy exchange; hit and break props from different directions. | Can you read where the hit landed, and does the parry still stand out? The primary flash, accent and sound placement share a contact. |
| Rubble contacts: By material | Break wood, pots, metal vents, tiles and stone. Watch pieces against walls and other fragments. | Metal skips, stone grips, wood slides; pieces settle and knock neighbours loose. With Directed too, are aftermath scrapes/rolls distinct without becoming chatter? |
| Co-op and phone feel | Same current build on both machines; both heroes, simultaneous parries and a busy rubble scene. | Does the partner look right, does play remain smooth, and are the quiet sounds useful? Local scripted co-op is covered; physical-phone/WAN/two-human feel is not. |

Use **Copy my picks**, plus a short example: “Vee, Grounded: cuts feel solid, but the recovery looks stiff.” A recording saved through the existing Replay/Theatre can show the exact moment. No need to diagnose code. Reset each row to Today’s to disable it.

**Known limits:** support/contact is bounded, so some sliding and blade gaps remain; close grounded sword parries now have a bounded two-wrist pilot; guarded attacks still use the one-sided correction. No new moveset or full ragdoll. Rubble transfer is cosmetic, local per client, and budgeted; it is not intact-prop damage, exact oriented-box collision or reliable stacking. Quiet grains can be masked during combat. Historic pose fingerprints quantize data and cover one script; they are not the full-precision pose golden planned in CS-238.

## Reproduce the technical evidence

From the repo root after setup (the shared checkout; worktrees per session are rejected):

```sh
node dev/check.mjs
node dev/embodied-verify.mjs
node dev/embodied-coop.mjs
node dev/tools/run.mjs dev/scenarios/embodied.js --arg hero=vee --arg shots=1
node dev/tools/run.mjs dev/scenarios/embodied-targets.js
node dev/tools/run.mjs dev/scenarios/embodied-rubble.js
```

The full check includes the embodied co-op script; the standalone command is useful after a networking change. `embodied-verify` compares against its documented pre-integration main reference; fetch full history if that revision is missing in a shallow clone. Override with `CS_EMBODIED_BASE=<commit>` only when intentionally choosing a new baseline. It must not compare the branch to itself. Results and sheets go in `dev/shots/`; inspect both ordinary play and the diagnostic skeletons. Do not use a fixed fingerprint alone to claim every pose is unchanged. Browser runs use the shared queue; no permanent queue bypass is required on the new machine.

## Remaining work, in order

1. **Make the current motion observable in play (first pass built 2026-10-15; see Motion evidence below).** Extend the existing harness/Replay evidence with full-precision authored/gameplay/rendered pose capture, phase and frame spacing, feet and weapon paths, and target context. This complements CS-238’s pose golden and reference/body viewer; do not build another viewer or a second authored-clip solver. Prove one cut, a parry and a Clyde transition first.
2. **Paired contact (first close-parry pilot built 2026-10-17, below).** Within the existing bounded visual layer, extend the reviewed pilot to guards only when its evidence and feel justify it. Preserve attack identity, cancellation, air ownership and hit rules; prove host/guest receive exactly one correction. Do not extend support to every clip before the user reviews Grounded versus Elastic.
3. **Primary impact coordination.** Build on the shared contact and existing parry priority; join CS-239’s one event/table design rather than create a second impact bus. Preserve the approved ring, darkness and freeze cap. New voices need level and masking checks.
4. **Environment beyond fragments.** Join CS-239/Props/Breakables for intact-prop transfer and synchronized mechanisms, with the host authoritative. Keep this separate from cosmetic rubble; preserve approved tumbling and throws. The proposal needs its gameplay scope settled before turning on damage chains.

Check both committed main and active work before each step. As of 2026-10-15, main’s CS-238 plan includes full-precision pose goldens, drawn-body/reference comparisons, intent authoring, Vee locomotion/charged-sprint pilot and later rig/feel layers. Those are shared work, not a new competing feature set here. Rendering/stutter and encounter-lab work remain with their existing session.

## Scope and coordination

1. Animation first: contextual support, bounded contact constraints and force response across actions, preserving authored timing and silhouettes.
2. Shared impact information for directional FX and synthesized sound, with explicit presentation priorities.
3. More expressive environmental responses, beginning with bounded material-aware prop contacts; structural gameplay expansion follows only when proved.

Prefer new `js/embodied.js` with narrow hooks in `rig.js`, `player.js`, `combat.js`, `enemies.js`, `bodies.js`; options in `variant.js`, load order in `index.html`, checks and a dedicated scenario. Main owns these systems. Existing CS-207, CS-043, CS-224, CS-215 and CS-050 overlap: inspect current main before extending this experiment and reuse its foundations. Claude retains rendering/performance/stutter, story, trailer, UI and encounter-lab work. The 2026-10-15 instruction authorizes merging the code into main, while the experiments remain developer-only and default-off.

## Acceptance

The existing game remains option A. Experiments must be playable options, off by default. No changed hit windows, input timing, hitboxes, hero velocity, parry freeze, shared co-op clock or automatic camera yaw. Preserve approved body tumbling, Vee's air combos, Clyde's locomotion and all selected sounds. No full ragdoll. New sound must be synthesized and level checked.

Measure an unchanged-default fingerprint before and after; test enabled behavior numerically, resets, options and co-op. Inspect motion in x-ray and ordinary play from multiple sides. Run the full check and build before landing it on main (safe-commit). Document what is actually built and unverified; taste belongs to the user.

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

The runtime capture portion is implemented below (2026-10-15); the broader authoring/viewer work remains a proposal. Main now tracks **CS-238**, the posing tools before animation polish; extend that work rather than create another lab. Its mannequin/reference/silhouette comparison, measured craft checks and intent posing are complementary to this proposed runtime evidence:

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

On a remote preview, main’s developer gate hides Try options until developer mode is unlocked using `#dev`. The same options are available directly on localhost. Use the same main build on both co-op machines. Physical-phone performance, listening and the user’s judgment of feel remain unverified.

Verification of the combined build: **94 passed, 3 warnings, 0 failures** (145.7 s); all four local WebRTC scripts pass. Warnings: existing clip reach findings (41 clamps, worst 50.5 cm), documentation size and sound-count baseline 115→170. The 2,322-frame/12-segment comparisons against `6000881` and `81ade25` have no default-pose or gameplay drift; enabling all B options also leaves gameplay poses and state unchanged in this script. Fresh target/parry x-rays and ordinary play from two angles were viewed, plus material and chain-transfer sheets; no scenario errors. The controlled foot-slip and contact-gap results above are reproduced. All 170 registered actions render. The snapshot runner now resolves a worktree’s actual Git directory, so its generated build identifier passes the existing check. The user explicitly authorized this verification alongside main’s occupied browser slot; no permanent queue policy changed. Physical-device/remote-preview runtime, WAN play and feel remain unverified.

Final sync note: main’s `81ade25..153a528` changes contain music tools, documentation and generated news/bundle only. After regeneration, packaged build and build-label verification passes: 12 passed, 2 existing warnings, 0 failures (11.4 s). The full game checks above cover the unchanged runtime source.

## Main migration verification — 2026-10-15

Combined staged tree through main `0f6f4d2`: **95 passed, 3 warnings, 0 failures** (293.3 s), including all four real local WebRTC scripts and packaged startup. The new `embodiedGate` check proves saved non-default choices cannot enable these experiments in public mode and remain available in developer mode. Warnings are the existing clip reach, documentation size and sound-count baseline. Main’s following `8464e97` adds transcription tooling/setup and regenerated news only; no game logic changed. Physical-phone/Safari, WAN and feel remain unverified.

## Motion evidence, first continuation after the merge — 2026-10-15

`dev/tools/motion-capture.mjs` wraps any existing harness scenario at the actual draw boundary. It writes full-precision JSON plus a readable Markdown index: evaluated authored pose, gameplay joints, visual pose/joints, source keys for observed clips, clip/overlay clocks, attack windows, support/contact state and target IDs, camera and figure transform. Frames have stable indices and optional segment labels; the report lists transitions, changed channels and weapon/foot spacing. It does not evaluate a second rig or change a live move.

```sh
node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --arg mode=A --out dev/shots/motion_review_A
node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --arg mode=B --out dev/shots/motion_review_B
```

Read the `.md` first, then the exact frames in `.json` and the matching `motion_review_vee_A/B.png` and `motion_review_clyde_A/B.png` sheets. The sample uses normal inputs, guards/AI/cooldowns, Vee’s cut and three ordinary parry answers, then Clyde’s idle/run/jump/landing/fire transitions. Alternate cameras are set only for zero-time review draws and restored before play. Any existing scenario can be captured; `markMotion()` from `dev/motion-capture.js` gives sections names. Default bounds are 1,800 frames and four actors (the local player plus nearest enemies); `--max-frames`/`--max-actors` adjust them. Omitted observations, dropped frames and capture errors are explicit. A failed scenario still saves its partial report and exits with failure; hooks are restored in `finally`.

This is evidence for CS-238, **not its full-precision regression golden or body/reference viewer**. The visual joints are the figure’s inputs, not the final curved mesh; figure transforms are recorded separately. Partner puppets, cloth vertices, audio waveforms and GPU output are not captured. Contact markers are authored timing, not proof of collision. Feet moving in world space can mean walking, not slipping. Fixed harness frame spacing is not phone performance. Persistent gameplay changes, paired contact and the other remaining work above are still open.

Motion capture verification: the A and B runs each record **714 draw calls**, no dropped frames/actors and no errors. A records **zero** changed visual-pose frames; B records **488**, maximum wrist displacement **6.094 cm**, and 15 observed clip definitions with source keys. Both produce the same final health, ammo, state and position; the same B script without recording produces the same final result. Three ordinary parries answer. Viewed the real-body sheets from two genuinely different cameras; the camera returns to its original pose before play. The report indexes the layer differences; it is not an approval of the poses. The focused check also proves 1e-9 channel changes survive capture, snapshots do not alias live state, the recorder does not mutate gameplay, bounds are enforced, and normal/error cleanup restores the draw hook.

Full suite after the motion tooling: **96 passed, 3 existing warnings, 0 failures** (153.6 s), including packaged startup and all four local co-op scripts. No runtime animation clip or game rule changed in this continuation.

## New-machine continuation — 2026-10-16

The next paired-contact pass exposed a lifetime bug in the existing one-sided parry bind: a later non-melee answer could leave the prior wrist correction alive. The bind now records its actual opponent and starting roots. A new answer clears the old bind; cancellation, death/fallen ownership, movement beyond 60 cm, expiry and switching the motion option off release it. Only visual pose state changes; hit rules, authored clips and the approved parry presentation are unchanged. The shared Deflect path still handles pressed and carried answers.

Motion capture now prioritizes the actual bound/contact opponent over nearer bystanders within its existing actor budget. JSON records the parry opponent ID; the report measures gameplay and visual blade separation and the opponent's wrist displacement. Missing actors produce unknown gaps, never zero. These are finite blade-segment distances, not collision or animation-quality verdicts: a cut aimed at a torso need not meet the victim's blade. The report shows the first 20 parry observations; all observations remain in JSON.

This is preparation for paired wrists, **not a completed two-body solver**. Broader paired correction and host-authoritative coordination remain next; CS-238's authoring work and CS-239's impact system keep their ownership. Q167 remains open, all experiments default-off.

Verification: focused checks **19 passed, 1 existing documentation warning, 0 failures**; syntax, snapshot segment-geometry probes and all 223 authored pose goldens pass. Default and Grounded motion-review runs each capture **714 frames**, zero errors/drops, three ordinary parries and identical final health/ammo/state/position. Default has zero corrected frames; Grounded has 488, maximum wrist displacement 6.094 cm. Viewed both heroes' ordinary-play sheets from both cameras. These three parries did **not** acquire reachable blade binds, so this scenario proves ordinary-play invariants, not paired contact. The controlled contact check and capture fixture cover reachable contact and opponent retention. Evidence sheets and reports are retained in `dev/refs/embodied/2026-10-16/`. Full snapshot suite: **105 passed, 2 existing warnings, 0 failures** (675.5 s), including packaged startup and all four local WebRTC scripts. Warnings: AGENTS size and the historical sound-count baseline. Safe-commit stopped after verification because another session corrected historical branch/worktree wording in this document; those corrections are retained. The intervening commits change documentation/memory and generated build/news only, not runtime sources. Physical-phone/Safari, WAN, listening and feel are not checked. The preservation scan (`--dry` and real) stops at macOS Photos access denial for an older named reference; it reports no unique untracked checkout references before stopping. No permission or browser budget was bypassed.

The targeted contact scenario also passed: **1,556 frames**, no errors/drops, **64 contact observations**, five ordinary parries of which two acquired reachable binds. Viewed its controlled cut x-rays and ordinary parries in x-ray and normal presentation. `dev/refs/embodied/2026-10-16-contact/` preserves the sheets, report, numerical summary and all 64 contact frames with full-precision poses/source clips. The first observed reachable parry has a 46.38 cm gameplay blade gap and 47.70 cm visual gap, then the enemy recoils away: the current one-sided layer does not guarantee touching blades. Recommendation for the next paired pass: coordinate the contact instant, then release into the approved recoil; do not continuously drag both wrists together through recovery. The scenario's 32.70 cm maximum total wrist displacement includes body/support motion and is distinct from the contact layer's 22 cm correction bound.

## Paired parry wrists — 2026-10-17

Close grounded sword parries can now move both wrists toward one meeting point, in the existing Body and contact option (Grounded/Elastic/Driven), still developer-only and default-off. The current finite blade segments must be within 44 cm; each wrist's requested translation is at most 22 cm. The normal rig preserves bone lengths and can clamp an unreachable hand, so exact contact is not guaranteed. The correction begins on the answer, holds when simulation time is frozen, then fades quadratically over 120 ms of simulation time. It never follows the opponent through recoil. Cancellation by either clip/overlay, departure, death, air/fallen ownership, resets and option-off release it. Existing one-sided binding remains the fallback for other eligible sword parries. No authored clips, hit rules, hero velocity, camera yaw, freeze duration or sound recipes changed.

**Co-op, protocol 18:** refresh both machines. The guest corrects only its hero and includes a bounded enemy offset in the existing parry reply. The host accepts it only for that pending melee strike, applies it to its enemy's visual pose and sends the finished pose through the existing slot. Duplicate replies cannot reapply it; malformed/oversized offsets are ignored. Replicas never solve a second correction. Use the same Body and contact choice on both machines. Network latency and pose interpolation mean the two views are not frame-synchronous; WAN feel is unverified.

**Evidence:** focused pair/lifetime/gating tests pass, as do all 223 authored pose goldens and the expanded 13-step local WebRTC test (host pair, guest pair, duplicate reply, malformed offset, gameplay pose separation, no event echo). A controlled 12 cm gap closes to floating-point zero with both arms retaining their lengths. In ordinary play with AI/guards/cooldowns intact, the targeted capture records five parries, two paired exchanges (26 paired draw observations); one held gap shrinks from 42.19 cm to 5.55 cm, then 0.25 cm on release before the approved recoil separates them. The latest capture has 1,555 draw observations, 76 contact observations and zero capture errors/drops. Asynchronous sheet captures can include an extra draw; draw counts are observations, not timing or gameplay invariance proofs. The default/Grounded motion-review runs have identical final health/ammo/state/position and three parries; default has zero corrected poses. Normal-play and both-body x-ray sheets were viewed from two angles. The ancestor comparison against pre-pass `fd81efb` covers **5,120 frames and 30 segments**: no default drift, no enabled gameplay drift, and all 30 full-precision gameplay-pose hashes identical both off and on. Full checks run on the isolated tree through safe-commit before publication.

Evidence lives in `dev/refs/embodied/2026-10-17-paired/`, including exact paired frames and source clips. Still unverified: physical iPhone/Safari performance, WAN/two-human feel and taste. Guarded-attack pairing, larger contacts and broader impact/environment work remain separate continuations. This pilot is not approval to widen corrections or make an experiment the default. The machine preservation scan remains blocked by macOS Photos access denial on an older named reference.
