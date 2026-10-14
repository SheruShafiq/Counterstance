=== I10-vee-goals
Vee's motion pass (js/veemove.js, behind the veeMotion flag, off by default) places hands, the blade, the scabbard, roof contacts and the body itself with goals. There is no goal object and no solver: about a dozen goal kinds each write channels once per frame from the previous frame's solved joints, with no reach accounting. Measured (game solver via dev/tools/rig-node.mjs, read-only scripts in scratchpad/metrics/i10): 45 percent of the chest-polar hand goals the layer can ask for lie beyond the arm (worst 48 cm); replaying parryClip's geometry through the solver, the blade misses its intended contact by a median 13 cm (90th percentile 44 cm), and 80 percent of blows ask for more reach than the arm has. The chest moves a median 14 cm per 60 Hz frame on Vee clips, which the one-frame-old goals carry. Nothing in the repo measures where the blade meets the blow. The offline tools load a Vee body the game no longer plays (legs and hips only). Co-op: a remote Vee's scabbard drops the running hilt shift. Abstracts of four primary sources (Tolani et al. 2000, Lee and Shin 1999, Grochow et al. 2004, Ho et al. 2010) support a displacement-based goal layer with joint aim and reach solving; round 1 already covered goal space, soft clamps, reach share and motion warping, so those are not repeated.
--
 [0] (high,medium) Vee's goal mechanisms: about a dozen kinds, all writing channels or the body from the last solve
 [1] (high,small) Goals read the previous frame's joints, and the chest moves about 14 cm per 60 Hz frame on the median Vee clip
 [2] (high,medium) The arm cannot reach 45 percent of the chest-polar hand goals the layer can ask for, and nothing counts it
 [3] (high,small) The parry's blade misses its contact by a median 13 cm in the replay, and 80 percent of blows ask for more reach than the arm has
 [4] (high,small) Nothing in the repo measures where the blade meets the blow
 [5] (medium,small) The offline tools load a Vee body the game no longer plays
 [6] (low,small) World-to-channel conversions ignore the entity's scale, and only the prologue's teen fight uses a scale
 [7] (medium,small) Co-op: a remote Vee's scabbard drops the running hilt shift
 [8] (high,medium) Goal layers do not follow one rule for clip ownership
 [9] (medium,small) Two-hand roof goals sample the ground once, at the body's centre
 [10] (high,medium) The parry goal is frozen at the moment the blow arrives
 [11] (medium,small) The wrist search repeats the rig's IK in its own frame
 [12] (high,medium) Four primary sources the round-1 set did not cover, for an intent layer (abstracts only)
 [13] (high,large) What an intent layer for Vee would need (the spec the code implies)
 [14] (medium,small) The goal layers are approved in words but not yet in play
CORR: I2 says 'The keyed clips do not use goals at all'. That is not right while the motion pass is on: the sheathed left hand is pinned to the scabbard goal under clips (js/veemove.js:336), and the wrist search runs over every clip in forward grip (js/veemove.js:343, 204-227). | I2 cites parryClip as veemove.js:679-720. It now spans 679-725 (the low-blow rule is at 690, the hand clamp at 707). | Round-1 E13 and E16 say the rig clamps hard. Confirmed: ik3 clamps at a+b-0.001 (js/rig.js:251-252), with no soft limit. The 41-clip figure in the brief is reproduced by clip-lint default (41 clips with IK_
=== I11-fitter
The fitter is a 51-line audit scratch file (dev/audit-2026-10-05/anim/pose-fit.mjs), not a tool: it runs in about 0.2 s, fits one pose at a time with coordinate descent over seven constraint kinds, and nothing loads it. pose-to-clip.mjs is the working path from reference to clip: it measures channels from tracked landmarks and round-trips them through the game's solveRig, but it has a crash on the heroes' bodies, a default body nobody plays, a tautological hand and elbow error report, and no gate on lost frames. The strongest verified result is that the IK clamp can be removed without changing a single drawn joint: the hand's polar map inverts in closed form, and the arm write-back takes the clamp to 0.00 cm on seven clips with tip, hands and elbows unchanged. Vee's motion pass already contains the same inverse (toChest/handTo, behind a flag). A unified path is feasible: one goal vocabulary, one solver on the real rig, reference goals and intent goals through the same report. Its limits are real: the solver cannot see head yaw, edge roll, foot pitch or toes, the tracker cannot measure a spine curve or a sword, and the fitter's answer depends on its start pose because intent under-determines hip height. None of this improves quality by itself; it makes written numbers match drawn ones and cuts authoring cost.
--
 [0] (high,small) Clamp removal by closed-form write-back: the drawn pose does not change
 [1] (high,small) The fitter prototype exists, runs, and is scratch code with a hard-coded path
 [2] (medium,small) pose-to-clip.mjs runs for the player body but crashes for Vee and Clyde, and defaults to a body nobody plays
 [3] (high,small) The error report is tautological for hands and elbows; only knees and head are real losses
 [4] (medium,small) The emitted clip has no contact, dense keys, a peak finder that drops the last transition, and no gate on lost frames
 [5] (high,medium) The solver cannot see several channels the drawn figure uses, so any goal on them is unchecked
 [6] (high,medium) What trackers can and cannot give, and what the rig can express
 [7] (high,medium) The intent fitter's vocabulary and cost are not yet a usable authoring language
 [8] (high,small) Intent under-determines the body: the same goal set gives a crouch or a stand depending on the start pose
 [9] (medium,small) Vee's motion pass already has the closed-form inverse and the goal helpers; reuse them
 [10] (high,small) Two kinds of clamp need two decisions: write what was drawn, or realise the written intent
 [11] (high,medium) Proposed unified authoring path: one goal vocabulary, one solver, one report
 [12] (medium,small) Honest limits: what the fitter cannot do
 [13] (low,small) Licence and data flags for reference-derived clips
CORR: Round 1 E9 says pose-to-clip reports error in cm against the solver. It does, but the hand and elbow errors compare with the tool's own reconstructed targets (pose-to-clip.mjs:76, :94, :118-122), so 0.0 cm there is by construction. The non-zero joint errors are knees and head only. | Round 1 I2 says goal-based placement works in Vee's motion pass behind a flag. Confirmed (veemove.js:174, :188, variant.js:20). Also confirmed: toChest is the closed-form inverse of the hand polar map, so the authoring path can reuse it instead of re-deriving it.
=== I12-dress-cost
Per suited hero the dress work is about 2.3 ms (Vee) and 4 ms (Clyde) on this Mac (min of five blocks at load 10-14), and the skin is the smaller share. Cost follows vertices, not joints: a skin vertex is about 0.12 us including normals, a lofted limb vertex about 0.8-0.95 us. So a curved spine and extra joints are nearly free; fingers are affordable as skin rings or one mesh per hand, not as per-finger lofts. The I1 bow is confirmed and worse at the top: the upper back overshoots the rig by about twice the lean, and pelvic tilt rolls the whole mesh rigidly. A one-line change makes the spine the rig's straight line at no cost and no rebind. The cheapest real win is tabling the limb girth law (identical output by reasoning, not yet measured). On a phone, a co-op pair is an estimate of 7-8 ms against an 8.3 ms budget at 120 fps; measure before adding body detail.
--
 [0] (high,small) The bow is real, and the upper back overshoots the rig by about twice the lean
 [1] (high,small) A one-line change makes the spine the rig's straight line, free and with no rebind
 [2] (medium,small) Pelvic tilt rolls the whole mesh torso rigidly, where the rig's chest stays level
 [3] (high,small) Per suited hero, dress costs about 2.3 ms (Vee) and 4 ms (Clyde) here; the skin is the small share
 [4] (high,small) The limb girth law is static, so tabling it cuts the lofted limbs with the same output
 [5] (medium,small) The cloth join spins on the main thread for Vee; moving one line overlaps about 1 ms more
 [6] (medium,small) A curved spine costs almost nothing per frame; the expensive part would be any bind change
 [7] (medium,medium) Hands cost nothing today; articulated fingers cost 0.1-0.8 ms per body depending on the approach
 [8] (low,small) More joints are nearly free; rings and vertices are the cost
 [9] (high,small) A co-op pair sits near the 120 fps budget before anything new; the phone figure is an estimate
 [10] (medium,small) Co-op doubles all of it: the partner's puppet is a full HeroFigure
CORR: I1 says pelvisFrame's up is world up in every pose. That holds only without pelvic tilt: pR tilts the right vector and the up with it, so the spine's base rolls by about pR (probe: 9.8 deg at pR 10). I1's bow numbers hold once scaled to the 0.48-0.52 m torso. | I1 gave the bow as displacement only. The larger visible effect is the upper-tangent overshoot: about twice the lean at small angles, 24-30 deg past the rig at leans of 30-60 deg. I1 did not report it.
=== I13-safety
Verdict: today's net is not a pose net. The fingerprint hashes gameplay state and 7 of the 42 channels, presses no movement key, and never sees a joint or a mesh. The pose guards are thresholds, and the one check that reads key values (curves) cannot fail on a frozen channel. So none of the zero-default channels or new layers can be proved safe with what runs today. The fix is one new node tool plus a few hardening steps, not more review passes. Seven of the 26 round-1 tracks gave the fingerprint this proof job, and that repetition is the redundancy the user is pointing at.

Safe procedure, in order (file references are in the findings):
1. Record a baseline on HEAD before any edit: the pose golden (new, below), the fingerprint in both Try states (defaults and the user's own picks), body-hash for both heroes and both looks, and the approved lock run twice to confirm it is deterministic.
2. Land the tooling as its own commit before any rig change: extend the fingerprint to hash every channel and every joint at full precision, add a locomotion segment (W, Space, Shift, C) for each hero, and add the keyArrive and registry checks. Changing the hash input re-baselines every segment, so this comes first.
3. Add the channel at the END of CHANNELS (js/rig.js:13) with a neutral basePose default (js/rig.js:26), a CHAIN entry (js/rig.js:24), an ANGLE_CH decision (js/rig.js:22), an UPPER decision (js/rig.js:23), a flip-list entry if it is a joint (js/rig.js:322-324) and newJoints (js/rig.js:260). Bump NET_PROTO (js/net.js:25; the precedent is the 2026-10-09 append) and tie the channel count to the protocol number in a check.
4. In solveRig (js/rig.js:266), every new term multiplies by its channel, so zero is an identity. Leave the expressions for existing joints untouched. A new jo
--
 [0] (high,small) The fingerprint sees 7 of 42 channels and no joints or mesh
 [1] (high,medium) No locomotion in the fingerprint: no walk, jump, dash, slide or turn
 [2] (high,small) The default runs measure Vee's pre-pass moves: her motion pass is off unless a player picks it
 [3] (high,medium) The approved-look lock covers 3 of 65 approved rows, and none of them plays a clip
 [4] (medium,small) body-hash is the only pose-sensitive golden, and it misses the blade and the gun
 [5] (high,small) The 'every key reached' test passes a channel that never moves
 [6] (medium,small) The contact gate lets through the slowed-blade pattern the orchestrator measured
 [7] (high,small) The co-op pose travels by channel index, so a channel inserted mid-list corrupts the partner
 [8] (high,small) A flag read inside solveRig changes the partner's body by your setting
 [9] (high,small) Five silent failures when a channel is added, and one lint that catches them
 [10] (high,medium) A zero default can be proved bit for bit in node; the browser hashes are rounded on purpose
 [11] (medium,small) The clip baseline is from 10-05 and now makes every default run warn
 [12] (high,small) The docs and seven round-1 tracks name the fingerprint as the proof that approved poses hold
 [13] (medium,medium) Procedural layers and springs cannot be replayed in node, and the fingerprint is good at catching their random draws
CORR: E1 (findings 3 and 4), E2 (finding 0 and question 1), E6 (findings 1, 3, 4), E10 (finding 3), E14 and E16 (findings 0, 1, 13) and E17 (findings 1, 2) each treat dev/scenarios/fingerprint.js as proof that approved poses hold, or that a derivation reproduces approved keys. It hashes gameplay state plus 7 of 42 channels, rounded to 4 decimals, and presses no movement key (fingerprint.js:12, :14, :36-48). It cannot prove a pose change absent. | E16 (finding 0) asks to accept a change only if the fingerprint shows approved clips unchanged within tolerance. The fingerprint has no tolerance mode; it 
=== I8-report-card
Built a posing report card for all 89 keyed clips (80 played, 9 dead) with the repo's own solver (dev/tools/pose-lib.mjs, rig-node.mjs), read-only; all scripts and outputs are in /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/metrics/ (per-clip card: agent-report-card.csv; labels, evidence and separation: agent-final.json). The metrics reproduce most of the brief's aggregates (depth, twinned legs, spread, keys, 41 reach-short clips, 15 of 17 attacks with contact after the blade has slowed). Key results: (1) approved moves are among the weakest by these checks (9 of 10 approved attacks fail the timing check; 11 approved-family clips clamp 10 cm or more), so these are flagged changes, not free fixes; (2) the pose metrics do not separate approved from rejected clips (36 approved vs 9 not approved); (3) 9 clips are never played, including the worst reach offender on paper (heroLand, 50.5 cm); (4) the 'ABA retrace' is a return to the stance, not a strike retrace; (5) the largest unapproved block is Clyde's limb-parry family, which has no verdict.
--
 [0] (high,small) The card reproduces most of the brief's aggregates (calibration)
 [1] (high,small) The 25 weakest played clips, ranked, with approval marks
 [2] (high,medium) Approved moves fail the metrics the orchestrator wants to fix: flag, do not fix in place
 [3] (high,medium) The pose metrics do not separate what the user approved from what they rejected
 [4] (high,medium) Stance-wide tallness: 53 of 80 played clips stand above the reference hip band
 [5] (high,medium) Reach failures in clips the game plays: landHeavy 50 cm, mantle 28 cm, heroDig 21 cm, heroHold 12 cm
 [6] (high,small) fallCut, the open final cut of Vee's string, has a 33 cm reach shortfall that may explain 'rarely ever hits'
 [7] (medium,small) Vee's approved air combo contains the open knife flurry as its second cut
 [8] (medium,small) Nine clips are dead, and the approved blast arm is played by a different pose
 [9] (medium,small) The ABA 'retrace' is the return to the stance: no clip retraces its own strike
 [10] (high,medium) Clyde's limb parries are the largest unapproved block near the bottom of the ranking
CORR: The shared clip table holds 89 keyed clips with 333 keys (mean 3.74), not 85 clips and 318 keys (nine name pools excluded; scratchpad/metrics/agent-list.mjs, agent-neutral.mjs). | 'Recovery retraces the strike' (round-1 finding 11) does not hold: 84 of 89 clips end at the stance, and the 14 key-based ABA hits are all returns to the stance. No clip retraces its own strike at a 0.20 key distance once the stance keys are excluded (agent-neutral.mjs). | The largest reach shortfall on paper, heroLand at 50.5 cm, belongs to a clip the game never plays. The largest live shortfall is landHeavy at 50 c
=== I9-clyde-procedural
Clyde's locomotion is a closed-form procedural system whose core is one identity: the planted foot's body-frame speed equals his speed, so duty = A·ω/(π·v) (moves.js:117), with the phase rate ω taken from a speed table (moves.js:83-90) and the swing's touchdown slope set so the foot arrives at zero world speed (moves.js:131). That is why the feet read as planted, and the same pattern generalises: each contact is a constraint on a few authored anchor poses plus speed, time-to-ground and impact. Two findings change the picture. First, the identity breaks above about 15.5 m/s because the duty is floored at 0.07 (moves.js:117); a replica of the formulas shows 1.3 m/s of slip at 16 m/s and 11 m/s at 26 m/s, and Clyde's charged sprint reaches that speed after 4 Weight (movement.js:19, 26, 267, 700). Second, the praised part is the legs and leaps (BOARD.md:102, 127), while the torso is still called stiff and is structurally one segment (rig.js:275-278). Strikes, jumps, dives, landings and Vee's sprint can take the same form: a key table with a passing contact (moves.js:38-58), a touchdown or contact tangent, an air blend timed by time-to-roof (moves.js:315-331), an impact bus into springs (moves.js:186-197), and per-hero constants with a carry function (heroes.js:23; moves.js:27-35, 175-183). Nothing here was tested in play; the numbers are from code and a read-only replica.
--
 [0] (high,small) What moves.js computes each frame, per body
 [1] (high,small) One identity ties cadence, stride and stance to speed
 [2] (high,small) The touchdown slope makes the paw-back a consequence of the constraint
 [3] (high,small) The planted-foot invariant breaks above about 15.5 m/s (a defect, not reported by the user)
 [4] (high,small) The impact bus: one scalar kicks three springs; the gun lags, the chest counters, the head nods late
 [5] (high,medium) The approved part is the legs and leaps; the torso is the open problem
 [6] (medium,medium) The gait never queries the ground: feet float or sink on steps
 [7] (medium,small) Speed to cadence is a table; a placement law (Hodgins 1995) would derive the stride instead
 [8] (high,small) Jumps: a parametric air pose, anchored and timed by the time to the roof
 [9] (high,medium) Strikes: the swing template, a contact on the fastest point, and a spring that leads
 [10] (medium,medium) Dives and the meteor: follow the velocity, and time the reach to the roof
 [11] (medium,medium) Vee's sprint: keep the cadence she has, swap the posing layer
 [12] (high,small) The plumbing is hero-generic: constants and a carry per hero, the rest shared
CORR: Round-1 I6 finding 1 says procedural transitions are 'ease-out with no velocity carried'. For Clyde's procs that is only partly true: the arm springs carry their velocity within a proc (moves.js:188-193) and reset only on a fresh start, and the gait starts from its phase with no ease (moves.js:102, 120). The clip-to-proc path is a separate question I did not check. | docs/RESEARCH.md 'Clyde's basics' §2 and the comment at js/moves.js:81 say the planted foot never skates, with 'no skating by construction'. That holds only up to about 15.5 m/s; above it the duty floor at 0.07 (moves.js:117) lets
=== N1-laban
Partly yes. EMOTE (Chi, Costa, Zhao, Badler, SIGGRAPH 2000) gives a closed-form map from four signed Effort scalars to a path tension, a per-segment time warp (ti, texp) and wrist/elbow terms (eqs 16-24). The timing and straight/round parts fit our rig, which already has a straight/round hand track and monotone key curves. EMOTE's wind-up and overshoot come to under 1% of a move as printed and break the rig's 'never past a key, never back' rule, and its Weight is nearly unmodeled, so Weight must come from kinetic-energy measures instead. Perception data (Kim, Neff, Lee, ACM TAP 2021) says sudden reads best (82%) and light worst (41%). Verdict: no breakthrough by itself. Best use: an opt-in Effort overlay (bit-identical when off) where the author writes four numbers per move and the evaluator checks measured peak speed, time-to-peak against the contact key, path curvature, and a leakage (diagonality) score against the approved clip. Potential is high as a gate and authoring surface, not as a jump in animation quality.
--
 [0] (high,small) EMOTE's Effort map (eqs 16-24) compiles to a per-segment time warp and a straight/round path
 [1] (high,small) Effort can be measured from joints with published formulas, all on end-effectors
 [2] (medium,small) Perception: sudden reads best, light worst, direct needs a gaze cue, and carefully should not be light
 [3] (medium,small) EMA: peak change carries Time; collective change (amount) is the weak control
 [4] (high,small) LaMoGen: target effort relative to the approved clip, and gate knobs by a diagonality score
 [5] (medium,small) A Laban 'Retreat' Shape Quality, not an Effort change, carried a robot's hesitancy in a 50-person study
 [6] (low,small) EMOTE's wind-up and overshoot are under 1% of a move as printed, and eqs 21 and 24 leave their valid ranges
 [7] (medium,medium) Chao et al. 2006 map Effort to force and inertia: a physics route, read only secondhand
CORR: E1 (posing theory) says the EMOTE PDF was blocked. It is reachable: the 2026 Wayback copy of https://www.cis.upenn.edu/~badler/siggraph00/emote.pdf is the same file as scratchpad/emote-pdf/emote.pdf (byte-compared). The paper's arm parameters are the terms of eqs 16-24 plus the Shape ellipse terms (eqs 1-8). The 16-control list from the CASA slides includes hand shape, squash and limb volume, which are not arm parameters in the paper (squash and stretch appears only in the torso text of sec. 4.2). | E1 says a 2015 Kinect study split Sudden from Sustained by the skewness of acceleration. None o
=== N10-anime-timing
Track N10 (Japanese anime timing vocabulary, mapped to a constant 60 fps). Fourteen findings, none a verified breakthrough on its own; the strongest set is the timing system in findings 1, 3 and 4. In the cel tradition, timing is spacing: how inbetweens are crowded between two keys (ease-in, ease-out, ease-in-out, and a hold made by crowding toward a key). That maps to a per-interval time warp under our keys. Konma et al. (2005) give a tame-then-snap algorithm with one threshold, and Motion Filter (1995) gives a timing curve that can go negative for anticipation and overshoot between existing keys. The 60 fps answer to 'on twos' is not a repeated frame: the Sato (2017) measurement says the look depends on per-frame displacement, so smear should be drawn only where the step is large (findings 5 and 6). Two cheap tests address the brief's measured problem: strike contact should use ease-in so the blade is fast at contact (finding 2), and an impact-sound offset setting can be judged by feel (finding 7). Sword-swing frame counts (anticipation, cut, follow-through) were NOT reached: YouTube transcripts are IP-blocked, the Sakuga Blog host is unreachable, and no text breakdown with frame counts turned up. Primary sources read in full: Motion Filter 1995, Kondo et al. 2008, Konma et al. 2005, Sato 2017, Kuwahara 2019, DiGRA 2025, Kaneko 1996, plus JA and EN Wikipedia pages; arXiv 2610.12316 read in its method sections. The 'nuki' in the brief is a production knock-out mark (ヌキ指示), not a timing term.
--
 [0] (high,small) Timing is spacing: four spacing modes per key interval
 [1] (high,small) Strike contact should land at speed: crowd the windup side into contact
 [2] (high,medium) Tame, burst, stop: an acceleration threshold builds a hold and releases it in one step
 [3] (high,small) Timing curve that can go negative: anticipation and overshoot without extra keys
 [4] (high,medium) Smear is the anime answer to a big step: gate it on per-frame displacement
 [5] (medium,small) A judder number: frame-difference spectrum to compare candidate strikes against approved clips
 [6] (medium,small) Picture leads sound by a few frames: a test with two offsets
 [7] (low,small) Impact frame: a one-frame stylised beat (history not verified)
 [8] (medium,medium) Mocap to cel motion: sparse inbetween poses at trajectory split points (MoNACA 2024)
 [9] (medium,small) Render-side exaggeration for games: inertia lag, cel slide, distance perspective (DiGRA 2025)
 [10] (medium,medium) Exaggeration as one scalar on keyed motion (Autodesk 2026 preprint)
 [11] (low,small) Name the operations by effect, not by Japanese word (3DCG reverses tsume)
 [12] (low,small) Vocabulary check for the brief's terms
 [13] (low,small) Speed-line trails from surface particles, with a back-face outline (2020)
CORR: Round 1 E13 gave shooting rates ('on ones for fast motion, on twos for most') as guidance. The 2017 Sato measurement points at per-frame displacement (frame-difference energy), not the shooting rate, so the rule should be restated in displacement terms before it is used at 60 fps. | Round 1 E5 finding 1 ('step timing per element: body on twos, blade and cloth on ones') conflicts with rule 8 (no on-twos). The same per-element idea is better expressed as a per-element displacement gate for smear (finding 5 here).
=== N11-frame-data
Real frame data is now in hand for Guilty Gear Strive (Sol, Dustloop), Street Fighter 6 (Ryu, SuperCombo via a 2025 Wayback copy), Tekken 8 (Jin, TekkenDocs) and Smash Ultimate hitlag (SmashWiki). Soulcalibur VI frame data was NOT reached. No breakthrough comes from frame data alone. The measurable findings against our clips are: (1) contact timing is almost identical across every attack class (7 to 10 frames at 60 fps for 14 of 15 attacks, against a genre spread of 4 to 12 frames in SF6 and 5 to 20 in Tekken); (2) the hit window opens 1 to 3 frames before the contact pose; (3) our clips carry 14 to 20 frames after the window, where SF6 light normals recover in 7 to 11; (4) the genre's normal-hit freeze is 7 to 15 frames (117 to 250 ms at 60 fps), 2 to 4.5 times our 55 ms parry cap, and genre freeze tiers are paired with slowdown, which rules 2 and 4 forbid for parries. The one precedent that fits under the cap is Smash's perfect-shield rule: the attacker freezes, the defender does not. The likeliest large step in animation quality is Guilty Gear Xrd's per-frame keying (no interpolation, every drawn pose a key), which is costly and needs a hybrid test before any adoption.
--
 [0] (medium,small) Frame accounting: startup includes the first active frame; Total = startup + active + recovery - 1
 [1] (high,small) Genre normals: weight lives in startup and recovery, not in the active window
 [2] (high,small) Our contact timing does not vary with weight class
 [3] (high,small) The hit window opens 1 to 3 frames before the blade reaches its contact pose
 [4] (medium,small) The freeze lands on the pose after the blade has already slowed
 [5] (medium,small) Our clips carry 14 to 20 frames after the hit window; genre light recovery is 7 to 11
 [6] (high,small) Normal-hit freeze is 7 to 15 frames and narrow; the genre's freeze tiers are paired with slowdown
 [7] (high,small) Smash's perfect-shield rule: the attacker freezes, the defender does not; freeze only the damage-dealer's object
 [8] (medium,small) Smash hitlag scales with damage, with a 30-frame cap; the scaling is a formula, not a table
 [9] (high,large) Guilty Gear Xrd: per-frame keying with no interpolation, about 500 bones per character
 [10] (low,small) Tekken 8 frame table (Jin): startups by button, no active or recovery columns
 [11] (medium,small) Impact feel: hit stop is one of three correlates in a 96-game Steam study (weak evidence)
CORR: E13-feel-timing (digest line 90) says no primary fighting-game frame-data source was reachable. That is wrong for this run: the Dustloop glossary and the GGST Sol page load at the ?title= URL form (the bare /Frame_Data path returns 404), the SuperCombo Street Fighter 6 Ryu frame table loads from the 2025 Wayback snapshot when fetched with gzip decoding, and the TekkenDocs Jin table loads directly. | E4-gdc-stylised (digest line 258) lists '2-5 frame hit-stop' as a generic impact timing. Primary numbers contradict it for normal hits: GGST Sol 11 to 15 frames, Guilty Gear Xrd light attacks 7 fra
=== N12-joint-limits
Joint limits can be sourced and checked. The Japanese reference range table (five sources, 2022 revision, p.1200) gives numbers for every joint we rig, and a per-frame readout in Node on pose-lib's solved joints runs over all 89 keyed clips in one call. It finds real defects: the left elbow folds to 163 degrees (hurt), the right knee to 162 (mantle), and blades reverse to 172 degrees from the forearm (vKnife, vAirKnife). The cause is that two-bone IK clamps only the far reach, so nothing stops a fold. No finding is a breakthrough: limits remove impossible poses, but they do not fix the measured proportion and authoring problems (tall hips, mirrored legs, same-size poses). Recommendation: readings first (rule 12, approved moves), then the minimum-reach floor in ik3 behind a flag (rule 15), then a soft cost term for the pose fitter.
--
 [0] (high,small) Japanese reference ROM table (five sources): numeric limits for every joint we rig
 [1] (high,small) Per-frame limit readout in Node on pose-lib's solved joints (the algorithm)
 [2] (high,small) Measured: the current clips already break the table in named places
 [3] (medium,small) The IK clamps only the far reach, so folds have no floor
 [4] (medium,small) SMPLify's pose priors: a one-sided elbow and knee penalty and a sphere-overlap penalty
 [5] (medium,medium) tanh joint-space parametrisation: limits by construction, not by clamp
 [6] (medium,large) Pose-conditioned limits: the elbow's allowed range depends on the shoulder (Akhter and Black 2015)
 [7] (medium,small) PhysX D6 limit shapes: twist as an interval; swing as a symmetric cone or an asymmetric pyramid
 [8] (low,small) Swing-twist in closed form (Dobrowolski 2015, Algorithm 1) for the hand
 [9] (low,small) OpenSim model coordinate ranges: Arm26 and gait2392 (CC BY 3.0)
 [10] (low,large) VPoser: the licence blocks shipping, and a Gaussian prior penalises valid extremes
CORR: Round 1 (E7, I7 and the 'Not checked' lists) left the SMPL-X and VPoser licence unread. The human_body_prior LICENSE, which ships VPoser, limits use to non-commercial research, education and artistic projects: no shipping of VPoser code or weights. | Round 1's Holden soft reach clamp (E16, rig-design) covers only the far end of the reach. ik3 (js/rig.js 249-253) has no near-end limit, so a fold, which is the failure the measured clips show, is not covered by that fix; a second, minimum-distance floor is needed.
=== N13-silhouette-metrics
Silhouette readability can be measured cheaply from the solved joints and a model of the play camera. I built a scratch Node prototype (not in the repo) and ran it on eight clips. No published source gives validated thresholds for pose silhouettes, so thresholds must come from approved and rejected clips. The best quantitative anchor is Secord et al. 2011 (view goodness fitted to a user study): surface visibility, viewpoint entropy, projected area and silhouette length carry the signal, and silhouette curvature carries none. Practitioner sources agree on the gates (black-fill read at distance, four critical frames for an attack, limbs clear of the torso, weapon separated from the body) but give no numbers. The prototype runs 20 to 140 ms per clip including the solve, and its orientation checks pass. The most useful authoring finding: the play camera hides a limb that other views show (slash1 first key: left arm 1.00 covered from behind, 0.81 from the side), so a metric must report the share of views in which a limb reads, because the minimum over views is always zero. Rating: no breakthrough. It is a dev-only comparator with text output for a blind author, medium potential. Nothing in the repo was changed.
--
 [0] (medium,small) Surface visibility, viewpoint entropy and silhouette length carry view goodness; silhouette curvature carries none
 [1] (medium,small) The best linear silhouette model reaches F 0.58; a nearest-neighbour ceiling is 0.77
 [2] (medium,medium) Calibrate weights from pairwise choices with a Bradley-Terry fit, scored by fitness F
 [3] (medium,small) Practitioner gates: black-fill read at distance, four critical frames, limbs clear of the torso
 [4] (medium,small) A Node readout from solved joints and a play-camera model runs in tens of milliseconds per clip
 [5] (medium,small) The play camera hides a limb other views show, so report the share of views, not the minimum
 [6] (low,small) Out-and-back in silhouette space flags return paths, but cannot yet separate a return to stance from a retrace
 [7] (low,small) Pose Metrics' three angle formulas; the legs_spread name is inverted
 [8] (low,small) Raindel 2021: about half of 1,470 static stick figures carry any reading
 [9] (medium,small) Ubisoft's animation director protects the silhouette even when corrections are applied
 [10] (low,small) Rudoy and Zelnik-Manor 2012: view quality from limb visibility of silhouettes (abstract only)
 [11] (medium,small) Design: one readout, four measures, a sweep, and a comparator role
CORR: E1 finding [0] asked to check the legs_spread formula. It is 180 degrees minus the knee angle at the pelvis (Pose Metrics eq. 4), so it measures knee closeness and the name is inverted. | E1 finding [11] credits Secord et al. 2011 with projected area and silhouette length. The paper's strongest single attributes are surface visibility (F 0.38) and viewpoint entropy (0.37); projected area is 0.28, silhouette length 0.20, and silhouette curvature about 0. | E1 gaps call the Secord PDF binary. It reads as text from the Princeton URL (page.py extracts it). | E1 finding [11] lists Rudoy and Zelnik-
=== N14-physics-keyframes
Track N14 (physics-based keyframes). Round 1 had no sources for this track. Four results matter. (1) Our jump is a designed multi-regime arc (peak hang at 0.72x gravity, 1.3x fall, and other regimes), so a single-parabola lint would be wrong and would hide the design. (2) Reitsma, Andrews and Pollard 2008 gives the only measured perceptual tolerances for ballistic error that we found, read in full. (3) Cascadeur's shipped help pages document a ballistic-first authoring tool and an offline physics corrector for keyed poses, which contradicts round 1's claim of no precedent. (4) Centroidal dynamics gives an exact flight invariant for linear and angular momentum. The classic spacetime papers (Witkin and Kass 1988, Popovic and Witkin 1999, Liu and Popovic 2002) could not be read in full: ACM serves a Cloudflare challenge and no open copy was found, so their formulas are unverified. No finding is a breakthrough. The value is cheap offline lints, plus one authoring system (ballistic-first, with the COM snapped to a flight curve) for new clips only.
--
 [0] (high,small) The jump is a designed multi-regime arc, so a single-parabola lint is wrong
 [1] (high,small) Lint the rendered COM, not the physics root: the clip's hip offset adds to the flight
 [2] (high,small) Measured tolerances for ballistic error (Reitsma, Andrews and Pollard 2008)
 [3] (high,medium) Author the flight first: a ballistic curve from an impulse point, with the COM snapped to it
 [4] (medium,medium) Angular momentum in flight: a centroidal invariant to lint, not a feature to tune
 [5] (high,small) Per-frame support states (air, weak, strong) with a red/green/blue verdict
 [6] (medium,small) Balance: a held COM must sit over its support, and a moving COM follows the inverted-pendulum relation
 [7] (medium,small) Landing: the absorb must start on the contact frame and peak within about three frames
 [8] (medium,medium) Cascadeur AutoPhysics is a shipped offline physics corrector for keys, and round 1 said none existed
 [9] (high,medium) The spacetime papers: the formulas we most need are not verified
CORR: Round 1 E6 finding 5 said no precedent exists for an author-keys-plus-offline-solver pipeline. Wrong: Cascadeur AutoPhysics is one (priority-frame weight, fulcrum constraints, ghost preview, snap to apply), documented in full at cascadeur.com/help/tools/physics_tools/autophysics_settings. See finding 9 here. | Round 1 E14 finding 8 ('ballistic and momentum lint for keyed jumps and landings') had no source. It now has primary anchors (Reitsma and Pollard 2008 tolerances; Pucci et al. Eq. 5 flight invariant; Cascadeur landing and fulcrum rules). It also missed that our flight is a three-regime a
=== N15-key-reduction
Key reduction has a solid, primary-sourced toolkit, but none of it is a step change in animation quality. It makes dense mocap editable in 5 to 10 keys while keeping a stated error budget; the stylising still has to be done by the author. Best-supported pipeline: (1) Roberts et al. 2019 dynamic programming over all frames, scored on world points (hands, blade tip, feet, head) with ACL-style off-joint virtual points; (2) per-channel tolerances derived from lever-arm sensitivity (ACL dominance idea); (3) pinned contact and snap keys; (4) a final local polish scored through the real monotone-cubic evaluator with chain delays. Speed-valley keypose extraction (Miura 2014, parameter-free) and MoNACA's arc-length in-between rule (2024, anime-specific, partly decoded) are the candidates for stylised key placement. Both find holds and turning points, not impacts, so contacts must be forced. The current pose-to-clip tool keeps every frame by default (no reduction), and plain stride is the wrong baseline for stylised clips. Full reads: Roberts 2019, Miura 2014, two ACL posts (2016, 2023), ACL error-metric and algorithm docs, Blender decimate source excerpts. Partial: SIDQL, AIS 2026, MoNACA (broken font layer), Koroku 2022 (abstract only), Cascadeur help index. Nothing was run on our clips; the reducer design is untested.
--
 [0] (high,small) Optimal keyframe selection by shortest-path DP over world-space positions (Roberts et al. 2019, Salient Poses)
 [1] (medium,small) Why optimal beats greedy at our key count (Roberts 2019 vs Lim and Thalmann RDP)
 [2] (medium,small) Parameter-free keypose candidates from speed local minima, with multi-scale intensity (Miura et al. 2014)
 [3] (medium,medium) MoNACA (2024) and the 2022 poster: anime-style keypose selection and arc-length in-betweens
 [4] (high,small) Measure error where the skin is: object-space virtual points (Animation Compression Library)
 [5] (high,medium) Dominance-based per-channel tolerance: the lever arm sets the threshold (ACL 2023)
 [6] (high,medium) Score the reduction through the real evaluator, not linear keys (monotone cubic plus chain delays)
 [7] (high,small) Pinned contact keys and the speed-peak problem
 [8] (medium,small) Current baseline: no reduction today, and an error floor from the solver
 [9] (high,medium) Proposed reducer (synthesis of F1, F5 to F8; untested)
 [10] (low,small) Blender's decimate: greedy per-channel removal (reference only; GPL)
 [11] (low,large) SIDQL (2024): spherical bone-length-preserving reconstruction with deep-Q key choice
 [12] (low,small) AIS (SIGGRAPH 2026): production-like key schedules matter, and the schedule is extracted with Miura's method
CORR: E5 says Kanada's compression (few keys, large extremes, irregular spacing) is supported by an animetudes summary. The post I fetched (animetudes.com/2021/06/19/...) discusses Kanada's late-period style and has no key-count or compression content. Treat that claim as unsupported. | E5 gives the Koroku and Fujishiro SIGGRAPH Asia 2022 poster details (speed valleys, in-betweens on threes where slow, dropped frames in fast sections). The poster abstract (doi 10.1145/3550082.3564212) does not say that. It says speed and pose-area time distributions are used to pick viewpoints and effective poses. T
=== N16-trails-smears
No breakthrough from trails alone, but two render-only candidates are worth a test. (1) SMEAR (Basset, Benard, Barla, SIGGRAPH 2024) computes per-part lead and trail offsets and stylises them into elongated in-betweens; only its abstract was readable, because the paper body is blocked everywhere we tried. (2) Velocity Skinning (Rohmer et al., arXiv 2104.04934) gives a real-time squash along joint velocity with no latency; its equations were read from the ar5iv HTML. Both are render-only, so they add no sim time and keep the 120 Hz cadence and standard frame rate. Our blade ribbon is already sub-frame: it is pushed every 120 Hz simulation step (player.js:928, game.js:375), so the cheap gains are arc smoothing and a trail-timing check, not a new sampler. Two corrections to round 1 are listed below. Access limits are real: of the six full primary reads asked for, three were reached in full (two three.js r170 source files, and the Velocity Skinning HTML via a summariser); the rest are abstracts, metadata or summaries. The track's yield is thin, so the orchestrator may want to fold it into another track rather than give it its own agent.
--
 [0] (high,medium) SMEAR: per-part lead and trail offsets as render-only elongation
 [1] (high,small) Velocity Skinning: squash along joint velocity, real time, no latency
 [2] (medium,small) Our blade ribbon already runs at the 120 Hz sim step; its sampling and window are the levers
 [3] (high,small) Trail brightness peaks at the blade's fastest moment: check that against contact frames headlessly
 [4] (medium,medium) three.js AfterimagePass: a whole-frame echo with a 0.1 cut and a frame-rate-bound decay
 [5] (medium,small) Japanese precedent: cartoon blur as lines, afterimages and distortion; colour stretched along the path (IEICE 2015)
 [6] (low,small) Speed lines placed by polygon curvature and switched by motion type (IIEEJ 2009)
 [7] (low,small) Engine default: ribbon points sampled by distance and faded by time (Unity TrailRenderer)
 [8] (medium,small) Stylised motion blur from particles, built over three CG productions (Wheeler, Thiel, Hart, SIGGRAPH 2006 Sketch)
 [9] (medium,medium) Two leads on real-time motion blur: geometric blur of a deforming mesh (Jones and Keyser 2005) and reconstruction-filter blur (McGuire et al. 2012)
 [10] (high,small) GDC talk on Ghost of Tsushima katana combat: the most relevant shipped reference, not yet read
 [11] (medium,small) 2024 poster: 3D-to-2D smear effect after Japanese hand-drawn animation
CORR: SMEAR's paper title is 'SMEAR: Stylized Motion Exaggeration with ARt-direction' (DOI 10.1145/3641519.3657457, Basset, Benard, Barla, Inria Bordeaux). Round 1 called it 'art-directable smear frames'. Its scope, from the abstract: lead and trail offsets per part, elongated in-betweens, multiple in-betweens and motion lines, from key-framed mesh animation. Round 1's 'offset formulas known only from the blog' still holds; the abstract is now read, the body is not. | Round 1 described the blade smear as a '90 ms ribbon'. Correct it: the ribbon is pushed once per 120 Hz simulation step (player.js:92
=== N17-llm-3d-agents
Track N17 (LLM and agent pipelines for 3D animation). No finding is a breakthrough, and no source I read measures an LLM writing raw rig channels or joint angles for character animation, so every item is adjacent evidence to pilot. The measured gains come from tools, not from more agents: a closed pose vocabulary that an LLM edits and a solver realises (CoMo: over 70% preference against text-edit baselines, 54 raters x 20 scenarios); constraints scored and solved, with a render critic (SceneCraft: constraint score 88.9 with the full loop, 26.1 without the inner visual loop); deterministic text read off solved joints (MotionScript: 82% preference over an LLM-caption pipeline, n=1817 responses); best-of-N render tournaments with reversion (BlenderAlchemy: the VLM judge matched human choices 71% of the time). MotionCritic reaches 85% agreement with human pairs (best heuristic 72%), but it needed about 50k annotated pairs and rewards realistic motion, so it fits our look only as an artifact detector. Output-only feedback oscillated (0 of 30 runs met all criteria in Observability Gap), which argues for a readout layer. Blind-author loop (proposal, dev tools only, nothing at runtime): (1) The author writes an intent sheet per move: named keys, closed posecode edits (angle, distance, contact, blade-to-target) and timing words, scoped to the keys and categories it touches (CoMo). (2) A compiler turns each constraint into a [0,1] score and a solveRig target (js/rig.js line 266); the solver sets channels, and the author never writes channel numbers (SceneCraft). (3) A deterministic readout, no LLM, prints MotionScript-style text per key and segment plus the numbers the feel depends on (blade peak vs contact lag, twin deltas, leg mirror %, hip height), with thresholds dithered so 
--
 [0] (high,medium) CoMo: an LLM edits closed pose codes, scoped by frame and category, and beats text-edit baselines
 [1] (high,small) MotionScript: a deterministic text readout of solved joints, with dithered thresholds
 [2] (high,medium) SceneCraft: relation scores, a solver and a render critic, with a library learned from edits
 [3] (medium,medium) BlenderAlchemy: pairwise render tournament, tweak and leap edits, reversion, and a fixed budget
 [4] (medium,huge) MotionCritic: a learned pairwise critic beats hand heuristics for realism, but not for our look
 [5] (medium,small) Observability Gap: output-only feedback oscillates; one code-level constraint restored convergence
 [6] (medium,small) LL3M: keep current code as the edit base, add a verifier that checks each fix, and retrieve API docs
 [7] (low,small) Keyframer: LLM animation element by element, and the gap of confirming an interpretation
 [8] (low,huge) AnimaX: video-pose diffusion with multi-view triangulation and IK (a generator we cannot use as is)
 [9] (low,small) BlenderMCP / MCP for Blender: a 'look' tool and compact scene summaries
 [10] (low,small) Motion-Agent: GPT-4 as planner emitting structured arguments to a motion translator
=== N18-anime-pose-estimation
Anime 2D keypoints can be read, but only by a model trained on illustration data. Off-the-shelf COCO readers (OpenPose, HRNet) fail on silhouette and ink styles: on Human-Art, HRNet scores 15.9 AP on Shadow Play even with ground-truth boxes, against 77.6 on COCO. No source I could reach validates an anime-to-3D lift, and no published method reports 3D error on anime frames. For any 3D lift, our own renders are the only ground truth available, because solveRig gives exact joints. The most useful new idea for the blind-author problem is an inverse solve from joints or contour strokes onto our analytic 42-channel rig: damped least squares, plus a pull toward approved clips to resolve depth ambiguity (Holden et al. 2015; Zhu and Koyama 2026). That is an authoring-tool upgrade, not an animation breakthrough. MediaPipe and DWPose have no published numbers on cel-shaded or ink frames in any source I reached. Licences block the easy paths: OpenPose is non-commercial research only, Human-Art is non-commercial on request, and the CoNR dataset is research-only. Only Apache-2.0 code (MediaPipe, DWPose, MMPose) is a candidate for anything shipped, and its weights are unverified. "Bizarre Pose Estimator" and the JoJo dataset did not resolve in any index I could reach; the closest verified lineage is Khungurn and Chou (2016), which I could not open. Read copies are in /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/track18/ (chen_illus.txt, conr.txt, invrig.txt, rigmapping.txt, toon3d.txt, lowlight.txt, drawingspinup.txt, rtmpose_readme.txt, lic/*.txt). Human-Art full text: /Users/sheru/.claude/projects/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/tool-results/bs54ctfjc.
--
 [0] (medium,medium) Domain-tuned 2D anime readers beat OpenPose by a wide margin
 [1] (medium,small) Style severity: silhouette art is the worst case for COCO-trained readers
 [2] (low,small) RTMPose trained on Human-Art: in-domain numbers only
 [3] (high,medium) Inverse rig from contour strokes (2026): the closest match to our ink-silhouette problem
 [4] (high,small) Holden 2015: damped least squares on joint targets is the solver to put behind pose-to-clip
 [5] (medium,large) CoNR: a landmark code on each body surface gives dense anime correspondence
 [6] (high,small) No anime 3D ground truth exists in any source reached; our renders can supply it
 [7] (low,medium) Toon3D: piecewise-rigid deformation tolerates drawn inconsistency
 [8] (low,small) Dark frames: well-lit readers collapse; legibility must be calibrated on approved clips
 [9] (low,small) A single drawing lifted to 3D fails on occlusion and crossed limbs (user study only)
 [10] (low,small) Licences: which readers and datasets can ship
=== N19-cool-poses
No finding here is a breakthrough. The strongest new lead is a perceptual test of exaggeration (Atkinson et al. 2004: exaggerated body movement raised emotion-recognition accuracy), which fits the measured pose-spread gap (0.07 vs 0.26-0.39). Next are an apex-frame lint (crowd-rated action photos favour the frozen peak), a practitioner-built lexicon of body shapes (FineDiving), and a three-point pose line that gives a line of action without a curved spine. Most of the requested topics (K-pop and anime point dance, tricking/XMA, wushu, capoeira, superhero landings, stage combat, comic speed lines) produced no primary source here. The search helpers mostly failed (403, 429, empty parses, YouTube transcripts IP-blocked), so search availability, not model count, was the limit on this track. About 40 tool calls; six primary papers read in substance, several others abstract-only.
--
 [0] (high,small) Exaggeration raises read accuracy: test three amplitude levels per clip
 [1] (medium,small) The read is judged at the apex: a hover in the air, not the swing
 [2] (high,small) A practitioner-built lexicon of body shapes: pike, tuck, straight, arm positions
 [3] (medium,small) A pose line and pose triangle from three points: a line of action for the one-segment torso
 [4] (low,small) Screen-space composition as a lint: the apex silhouette against the thirds
 [5] (low,small) Power-posing caution: performer-side effects did not replicate
 [6] (medium,medium) Point-light read test: the body reads from motion and dots, with an inversion control
 [7] (low,small) Waist torsion named as a stance: hip-chest counter-rotation is already two channels
 [8] (medium,medium) Per-part exaggeration transfer from one anime key to motion capture
 [9] (low,large) Pose-tweak feedback from judge scores exists, but it needs labels we do not have
=== N2-japanese-aesthetics
Japanese performance sources (Kyogen hakobi, kendo strikes, Noh jo-ha-kyu, kabuki mie, judo maai, Japanese limited animation) give three rules that fit our constraints. (1) A hold should be loaded, not frozen: Kyogen's "still body" keeps the knees bent and the centre of gravity low while force is still pushed into the floor. This is the body-only hold the user asked for, at full frame rate. (2) Tempo is not a clock: performers did not scale durations with the music, and they changed stride length instead. This supports the no-slow-motion rule. (3) Strikes are timed by the foot lift and the upswing, and by an impact-peak definition that the orchestrator's round-1 "contact after the blade slowed" finding fails. Jo-ha-kyu gives a usable step-duration curve, and mie gives a sound-cued freeze. The evidence is small-sample (3 to 20 people, one piece each) and mostly descriptive. No source gives a validated hold duration for a mie or a finisher. Nothing here is a breakthrough alone; the still-body hold and the strike-timing lint are the strongest candidates. Six primary sources were read in full (Morita 2014, Murase 2017, Yoshioka 2012, Gahabka 2019, Lim 2019, Kawai 2021), plus the English abstract and partial body text of Matsunaga 2016. Two leads (Dong et al. 2019/2021) could not be read.
--
 [0] (high,small) Still body: a hold is loaded, not frozen (Kyogen hakobi)
 [1] (high,small) Tempo is not a clock: keep natural timing, change the stride
 [2] (medium,small) Jo-ha-kyu as a step-duration curve (hakobi)
 [3] (high,small) Strike timing: foot lift leads, the upswing separates the players, the downswing does not
 [4] (high,small) Contact at the peak of blade speed, not after it
 [5] (medium,small) Tame: a deliberate delay before the next step, not a slow step
 [6] (medium,small) Maai: engagement distance expressed through the opponent's body
 [7] (low,small) The breath as a tell (weak evidence)
 [8] (medium,small) Japanese limited animation: speed from timing and cut, not from body exaggeration
 [9] (low,small) Kyu: a fast, tense rush or a sharp stop (the sources disagree)
 [10] (medium,small) Mie: a sound-cued freeze with a floor stamp (no duration in any primary source)
 [11] (medium,small) Dong et al.: jo-ha-kyu and squash-and-stretch in computer motion (lead, not read)
 [12] (low,small) Hit-stop as perceived impact in VR (lead, not read)
=== N20-style-guides
One agent, no subagents: about 21 search attempts and 6 primary sources read in full. The main limit was tooling. No published style bible or animation guide from Riot, Naughty Dog, Insomniac, Ubisoft or Blizzard was reachable: YouTube transcripts are IP-blocked (youtube_transcript_api IpBlocked, yt-dlp HTTP 429), GDC Vault is login-gated, OpenAlex returned 429, and the Bing/DDG helpers returned generic pages for specific terms. The strongest new material is Japanese practitioner doctrine (a CEDEC in-game animator talk, and Arifumi Imai's XD Magazine interview), which maps well onto a per-hero bible. No step-change breakthrough is claimed.

PROPOSED BIBLE (per hero, written with the director; the LLM author reads it before any clip):
(1) HERO SHEET. An intent sentence (how she moves and why). Three layers: real basis (what physics she must obey, e.g. centre of mass over the support base); acting (a default expand/contract posture, one off-balance idle that carries her biography, one stance tell); exaggeration budget (which channels may exceed reality, how far, bounded by the spec layer = the AGENTS section 3 numbers: 55 ms freeze cap, one-parry look, lights-out rule, reach and prop limits). Timing signature: phase proportions per move class, per-limb timing offsets (the walk-offset idea), kinetic-chain order. Vocabulary: impact deformation, hand states (the rig has none), line/detail omission patterns, shake and blur placement. References tagged by feeling, never copied.
(2) MOVE CARD (per move; the E-SAKUGA cut-book format): intent sentence (the production comment); element table; keys tagged with the segment that is driving force; phase table (prep/main/follow sizes); contact key marked at the chain peak; reach budget; a 1x-speed check; per-part director feedback box 
--
 [0] (high,small) Three movement phases with balanced sizes and smooth merging (Meinel lineage)
 [1] (high,small) Expand and contract posing axis, read in pairs, checked from a second angle
 [2] (medium,medium) Balance is broken first, then recovered by a support step
 [3] (high,small) Kinetic chain as a force path, with the driving segment named at each key
 [4] (medium,small) Compress the wind-up, keep the main phase, and do not skip the frame at attack start
 [5] (high,small) Element decomposition and forced combination as a generation procedure for the LLM author
 [6] (high,small) Three design layers, with the spec winning over the look
 [7] (medium,small) Per-character timing on the time sheet (walk offsets)
 [8] (medium,medium) Speed read as screen occupancy, shake placed by beat
 [9] (high,medium) Impact squash and stretch in one or two frames; omission patterns in the character sheet
 [10] (medium,medium) Motomura (GDC 2015): limited animation, imperfection per key, scale as a channel, artist intent as the X factor
 [11] (medium,small) Gibson (Overwatch, GDC 2016): biography idles, constraints as style, feel-not-copy references
 [12] (medium,small) Bible unit = the move card (the cut-book format)
 [13] (medium,small) Director feedback per part, and affinity-based assignment
 [14] (medium,small) Lead only: 'ABA vs ABCA' as a named trick for retracing
CORR: E4-gdc-stylised marks the venue of Motomura's Xrd art-style talk as unverified. The Arc System Works talk page (scratchpad/ggblog.txt) confirms GDC 2015, GDC Vault play/1022031, with the handout at ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf. | The 'one to two frames' impact device cited in the repo (player.js:473, via I6 and I7) has a primary now: Imai's XD MAGAZINE interview (Vol.04, 2022; reprinted on exp-d.com/interview/18653), which describes 1-2 frames of extreme squash and stretch on a punch.
=== N21-video-reference-practice
Apple's own Vision 3D request is the best capture path I found. It returns 17 joints per frame in meters, runs offline on video frames from a Mac (macOS 14+), and carries no third-party licence. Its limits: it returns one person per frame (a parry exchange has two), it publishes no accuracy figure, and its height is a 1.8 m reference unless LiDAR is used. A bokken with colored tape bands can be tracked from one camera for blade data (2018 paper, short range only). Slow motion at 1080p 120 or 240 fps is documented on the iPhone 17 and iPhone Air spec pages. Rokoko's free tier is 30 seconds a month and its terms say nothing about output ownership; Move.ai's single-phone terms were unreachable. Creator sources (Sir Wade Neistadt, Ken Fountain, Pixar) were found, but their transcripts were blocked, so their method content is unread. Verdict: no breakthrough in animation quality from capture alone. It gives the rig measured timing, blade and joint data, but the bottleneck stays the rig and the authoring. The step-by-step protocol is finding 13; its lens, distance, height, band and lighting values are proposals to test on one solo pilot. Sources saved under /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/n21/ (Apple doc JSON in vision_*.json and arkit_*.json; WWDC23 transcript in wwdc23_111241.txt; papers in papers/2302.10749.txt, papers/1809.04704.txt, papers/2507.06669.txt; yt metadata in yt/*.json).
--
 [0] (high,small) Vision 3D: 17 metric joints per frame, offline, no ARKit
 [1] (medium,small) Vision 3D returns one person; a parry exchange has two
 [2] (low,small) ARKit body tracking is a live, rear-camera session, one person per anchor
 [3] (medium,small) Scale: Vision assumes 1.8 m unless LiDAR; ARKit assumes 1.66 m
 [4] (high,small) Frame rate: 1080p at 120 or 240 fps slow motion on iPhone 17 and iPhone Air
 [5] (medium,small) Single-phone validation: jump height ICC 0.84 to 0.99; left-right swaps are the failure mode
 [6] (high,small) Bokken tip: colored tape bands tracked from one camera
 [7] (medium,small) Framing: full body in every frame, from a distance
 [8] (medium,medium) Two-phone geometry: a proposal, not validated in this pass
 [9] (medium,small) Accuracy is unpublished: test bone-length steadiness
 [10] (low,small) Rokoko and Move.ai: free tiers too small, output licence unclear
 [11] (medium,small) Practice sources: chapter titles of reference-filming talks (transcripts blocked)
 [12] (high,small) Protocol v0: one solo pilot, then the two-person exchange
CORR: Round 1 called Apple Vision 3D body pose 'metric height'. That is wrong by default: bodyHeight is a 1.8 m reference unless LiDAR depth is used (Apple doc for VNHumanBodyPose3DObservation; WWDC23 111241 at 5:01). | Round 1 said the Vision 3D joint list was not retrieved. It is now: 17 names (centerHead, centerShoulder, leftAnkle, leftElbow, leftHip, leftKnee, leftShoulder, leftWrist, rightAnkle, rightElbow, rightHip, rightKnee, rightShoulder, rightWrist, root, spine, topHead), with no hands, feet or toes. | Round 1 marked Vision 3D as 'possible, unverified'. It is now verified as one most-promi
=== N3-tate-chanbara
No breakthrough. Tate (殺陣, staged sword fighting for film and stage) gives usable craft principles but no frame-level timing. The most usable items for our sword moves are: (1) a zanshin hold after contact, meaning a readied guard and a beat before recovery, not a victory raise (F3); (2) the body's axis leads the blade, so the telegraph is the hip and chest lean, not the sword (F4); (3) a four-axis audit of the sword sell (camera, choreography, impact visuals, kata) that fits rule 1 (F1); (4) Makino's overlapped-shot and unresolved-approach devices for the approach to a blow, never for the parry (F2); (5) a near-miss versus contact A/B for the parry, behind a flag, for the user to judge (F6). Most search endpoints were refused: DuckDuckGo returned 403, Brave 429, Bing returned unrelated pages, OpenAlex 429, and YouTube transcripts were IP-blocked. Coverage is therefore J-STAGE scholarship and Wikipedia, with no interview of a tate-shi (殺陣師) read.
--
 [0] (medium,small) Tate has four interacting axes: camera, choreography, splatter, kata
 [1] (medium,small) Makino's overlapped shots and unresolved approach hold the eye on movement
 [2] (medium,small) Zanshin is a held guard and a beat after the blow, not a victory sell
 [3] (medium,medium) The body's centre leads the blade: aim at the opponent's axis, not the sword
 [4] (low,small) A signature kata is the readable identity of a hero
 [5] (medium,small) Toei's near-miss sell versus Gosha's real contact
 [6] (low,small) Kurosawa's impact revolution is partly a retrospective story
 [7] (low,small) Speed inside a kata: the sell is tempo, not a new pose
 [8] (low,small) One-take tempo change in 1970s JAC fights
 [9] (medium,medium) Tanigaki's choreography as camera-integrated kinetics (critics' accounts)
=== N4-manga-dynamic
Manga and comics practice gives concrete, checkable rules for dynamic poses, but no breakthrough on its own. The strongest for the rig: (1) trail layers with separate roles for path, speed and depth, with effect sizes from the speed-line experiments; (2) a speed-to-lean rule with the pushing foot behind the tipped line (Loomis), checkable in clip-lint; (3) one weight-shift dial coupling pelvis tilt and chest counter-tilt (Hampton); (4) draw order and rim light at overlaps (Hogarth, Hampton). No source gives thresholds for our rig; every number needs tuning on approved clips. Overlap with round 1: findings 2 and 9 touch E1 (balance) and E2 (line of action); I added only what these manga sources contribute. Several source texts were already cached in the scratchpad from an earlier pass; I re-read them and checked bibliographic details against Crossref and PubMed. Cached texts: /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/n4/hampton.txt, .../n4/hogarth.txt, .../n4/loomis.txt, .../n4/whoosh.txt, .../n4-manga/cohn2015_a.txt, .../n4-manga/joc404_a.txt, .../n4-manga/j_inoue2007b.txt.
--
 [0] (high,small) Trails carry three things (path, speed, depth), each with its own shape
 [1] (high,small) Speed sets the tipped line of balance; the pushing foot sits behind it
 [2] (high,small) One weight dial couples pelvis tilt and chest counter-tilt
 [3] (high,medium) Overlap decides depth: rim light breaks at overlaps; the nearer segment overdraws at a bent joint
 [4] (medium,medium) Hogarth's foreshortening rules as a construction method
 [5] (medium,medium) Pinch and stretch at every joint: C on the inside, S on the outside
 [6] (medium,small) A strike's keys: a midpoint route key, a contact key, and an impact star
 [7] (medium,small) The contact frame must answer four questions
 [8] (medium,small) Torso and head proportions: a chest thrust, a head counter-lean, and a lean cross-check
 [9] (medium,small) The wind-up: head over the loaded leg, second foot near the line of gravity, an irregular foot triangle
 [10] (low,small) Exaggerate the skin, not the joints
CORR: Scope refinement, not a contradiction: round 1 E1 tests balance as a centre-of-mass margin on held poses only. Hampton's 'about to' pose and Loomis's tipped line apply balance to moving and wind-up keys, so the balance check should also cover dynamic keys (finding 9). | Support for round 1 I7 (torso has no spine curve): Hampton and Hogarth both treat the spine as a dimensional S, so the rig's single straight hip-to-neck torso is a simplification that the manga sources would not endorse (finding 9).
=== N5-sports-biomech
Sports biomechanics gives measured timings and joint ranges for throwing, serving, punching, sprint starts, lunges, jumps and landings. No finding is a breakthrough for animation quality. Three things matter for us. (1) The measured kinetic chain is a tendency, not the strict hips-first, hand-last order our rig encodes, even in elite athletes. (2) In the throws the distal peak sits at release or just after it, which points at the blade-peak-before-contact defect the round 1 digest measured (blade peaks 12 to 27 ms before contact on 15 of 17 attacks). (3) There are measured millisecond and angle references for arm-lift timing in jumps, sprint contact and flight times, first-contact trunk lean, lunge sequencing, CMJ peak speeds and landing settle times; these can become checks, not targets. No sword-specific (kendo, iaido, katana) timing was found in any reachable source. Search logs and full texts: /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/n5-sports-biomech/ (search/, full/); reused dumps in scratchpad/sports/.
--
 [0] (medium,small) Pelvis-to-thorax peak-rotation separation (about 35 ms) tracks throw speed
 [1] (high,small) The ideal proximal-to-distal order is rare even in elite throwing and serving
 [2] (high,medium) The distal peak lands at release or impact, not before it
 [3] (medium,small) Fast punches start the hand before the hips begin rotating
 [4] (medium,small) Arm lift leads the push by 30 to 75 ms in jumps
 [5] (medium,small) Sprint start: contact times fall from 175 to 136 ms; flight times rise from 44 to 72 ms
 [6] (medium,small) First-contact take-off in the sprint: forward trunk lean and thigh separation
 [7] (medium,small) Fencing lunge: skilled fencers sequence hip, knee, then ankle; novices do not
 [8] (low,small) Landing settle times run 1.3 to 1.6 s on the ground-force definition; the definition changes the number
 [9] (low,small) Landing: a soft-knee threshold and a wide window for peak knee collapse
 [10] (medium,small) Jump reference values: CMJ knee and hip extension speeds, timing and depth
 [11] (medium,small) Sprint coordination: contralateral arm and leg in phase at toe-off, with trunk extension
 [12] (low,small) Jodan-tsuki phases: the return takes about twice the strike (N=1 only)
CORR: Round 1 track E12 (kendo/iaido) says no verified kinetic-chain timing was found. That still holds for sword strikes, but not for the chain in general: this track has millisecond or ordinal timing from pitching, serving, punching, sprint starts, the fencing lunge and jump arm-lift studies (findings 1 to 6). | Round 1 track E12 also says the Wikipedia kinetic-chain pages returned 404 and the hips-to-blade delays are unsourced. Those delays (js/rig.js CHAIN, line 24) are still unsourced for sword cuts; the throw and punch ratios in findings 1 to 4 are the nearest sourced values.
=== N6-martial-kinematics
Nine findings, none a breakthrough. The sample-backed numbers are: an expert kendo strike lands about 43 ms before the front foot plants (n=126); men-uchi runs about 0.82 s from onset to impact and kote about 0.75 s (19 athletes, abstract only); the fencing lunge's skill separator is the ankle's push-off peak, which comes last in a fixed hip-knee-ankle order (n=15); and in karate punches the event order separates fast from average strikes (n=165 strikes, ranks not milliseconds). No peer-reviewed shinai tip speed or katana cut kinematics turned up in J-STAGE, Europe PMC, arXiv or the open-web fallbacks, so blade-speed targets have to come from our own capture. Scaled down per the user's note on redundancy: about 30 queries (the scholarly endpoints rate-limited), six papers read in full (three of them one-page conference supplements), two read in large part, one abstract only.
--
 [0] (medium,small) Kendo: the strike lands about 43 ms before the front foot plants (expert norm)
 [1] (high,small) Men and kote run on different lower-limb timing (19 athletes, within-subject)
 [2] (low,medium) Men-uchi: arm and shinai angular momentum keeps one sign through the cut
 [3] (medium,small) Shinai pivot sets heavy versus sharp: the rotation axis trades vertical weight against horizontal snap and force
 [4] (medium,small) Karate reverse punch: event order separates fast from average strikes (ranks, not milliseconds)
 [5] (medium,small) Fencing lunge: the ankle's push-off peak separates skill, in a fixed order
 [6] (medium,small) Shinai-embedded IMU: sharper strikes show higher, narrower acceleration peaks
 [7] (low,medium) Whole-body spin: stable kicks brake the rotation at the strike; unstable ones step out
 [8] (medium,small) Kendo stillness: the blade is near still before the strike; the body does the moving
CORR: E12-sword-biomech said no verified kinetic-chain timing was found for kendo or iaido. This pass adds sourced kendo timing (strike leads the front-foot plant by 42.7 ms in 126 experts, F1; men-uchi about 0.82 s versus kote about 0.75 s, F2; stillness before the strike, F9) and a sourced fencing-lunge joint order (F6). Blade-tip timing and tip speed remain unsourced. | E12 described the Tameshigiri and Iaido material as secondary (Wikipedia and practitioner pages). This pass found primary Japanese budo-studies papers (J-STAGE) for kendo and iaido, but the iaido PDFs are unreadable here (encrypte
=== N7-disney-robots
Round 1 never opened the Disney or BDX robot papers, so this track is new. I read seven primary sources, mostly in full: the BDX bipedal character (Grandia et al., arXiv 2501.05204), Olaf (Muller et al., arXiv 2512.16705), the Hopkins et al. 2024 stylised-gait paper (Disney PDF), VMP (Serifi et al., Disney PDF), Animated Cassie (arXiv 2009.02846), the 2021 IEEE Spectrum interview on Boston Dynamics' Atlas dance, and the Schulz et al. 2019 review of animation in HRI studies (arXiv 1812.06784). Common pattern: Disney and Boston Dynamics author only the task-space channels a viewer reads (torso, head, feet, hands), and a solver or RL policy fills the rest (legs, horizontal pelvis path, joint detail). The useful transfers for a kinematic rig are (a) a Node-side balance readout, (b) phase-map blending of keyed cycles, (c) window-weighted fitting around the hit, and (d) two-pivot heel-to-toe rollover. Nothing I found is a demonstrated breakthrough in animation quality: none measures perceived quality of a human character, and the BDX and Olaf results are robot deployments with qualitative or tracking-error evidence. The RL machinery itself does not transfer to a kinematic rig; the intent/physics split and the weighting ideas do. Full texts are saved under /private/tmp/claude-501/-Users-sheru-Documents-DEV-Personal-Counterstance/4026734b-8804-4224-a8a8-c3076d9707d1/scratchpad/n7d/ (bdx_2501.05204.txt, olaf_2512.16705.txt, gait_hopkins.txt, vmp.txt, cassie_2009.02846.txt, spectrum_bd_dance.txt, hri_anim_review_1812.06784.txt). Scale note for the orchestrator (relayed user request): this track needed about 26 search calls and 9 document fetches; most search calls returned noise (DuckDuckGo 403, Bing returned consumer pages, OpenAlex 429). Targeted arXiv title queries and Disney 
--
 [0] (medium,small) Balance readout: CoP or CoM inside the support polygon during contact windows
 [1] (high,medium) Phase-map blending of keyed walk and run cycles
 [2] (medium,small) Author only the visible intent; let the solver fill hidden channels, weighted by how much the viewer reads them
 [3] (medium,small) Window-weighted fitting around the hit frame, with keyed weights and handoff weights
 [4] (medium,small) Two-pivot heel-to-toe foot rollover on the existing foot-pitch channel
 [5] (medium,small) Layered playback: fast face against slow body, plus an additive posture layer and open-loop show functions
 [6] (low,small) Gaze cascade: head first, chest when the neck saturates
 [7] (medium,medium) Soft joint limits as velocity-aware barriers, plus calibrated tracking budgets
 [8] (low,small) Impact readout from the change in foot vertical velocity
 [9] (medium,large) Feature-window matching and a per-frame conditioning stream (VMP)
 [10] (medium,small) Choreographer-in-the-loop feasibility words, with simulation
 [11] (low,small) Animation principles in robot evidence, and a test protocol
=== N8-ai-video-reference
AI video models are not a usable source of keys for our rig. The measured failures are the ones our rig must get right: a strike the world does not answer (VideoPhy-2), feet and hands that go missing or duplicate (MagicFight, VBench-2.0 anatomy), and 24 fps output that cannot time a two-frame contact. Veo 3's pipeline also has an LLM prompt rewriter in front of the video model, so runs are not repeatable, and vendor terms matter for uploads. The useful directions run the other way: feed our exact solved joints into an open pose-driven generator as a look or legibility probe (Wan-Animate's design; the pose-transfer study's 20-way naive-viewer test), and treat any generated clip as a previs of timing and arc for the director, never as a key source. The measured benchmarks cover 2024-2025 models (Sora-Turbo, Kling 1.6, Gen-3, Pika 2.0, Wan2.1, Ray2, Hunyuan, CogVideoX). I found no measured human-motion numbers for Veo 3, Kling 2.x/3.x or Wan 2.2. No finding here is a breakthrough. I ran no generator (no access from this session), and no independent martial-arts or sword review of a current model turned up in the search engines I could reach. Verdict for the director's question: a previs and timing-idea tool at best, not a reference source for keys.
--
 [0] (low,small) Veo 3's test pipeline: 720p, 24 fps, 8 s, behind an LLM prompt rewriter
 [1] (low,small) VideoPhy-2: strikes happen and the world does not answer
 [2] (low,small) PhyWorldBench: the human-and-animal-motion column is about one pass in four
 [3] (low,small) VBench-2.0: anatomy scores look high, and its 'fake cutting' test names the sword failure
 [4] (low,small) MagicFight: pose-driven martial-arts generation fails at the feet
 [5] (medium,small) Pose-transfer realism study: a usable 'does it read' probe with a 5% chance floor
 [6] (medium,large) Wan-Animate: pose-driven generation, and our exact joints would reverse the flow
 [7] (low,small) Licences: Gemini API, Runway and OpenAI terms decide what an upload gives away
 [8] (low,large) Wan 2.2 is Apache 2.0: the only clean-licence, runs-offline generator route found
 [9] (low,small) Tracking generated clips to 3D is unmeasured; a one-clip test decides it
=== N9-perception
No breakthrough from perception science alone, but four findings are cheap to act on and bear directly on the blind author and the parry. (1) Causal reads of a blow need the reaction within tens of ms of contact (Scholl and Nakayama 2002: 50 ms context, broken by 200 ms asynchrony), so contact-to-reaction lag becomes a lint in frames. (2) Heaviness reads come mainly from lift velocity, with dwell and extrinsic size as the other cues (Shim and Carlton 1997; Runeson 2013), so weight can be carried by the velocity profile of one parry rather than a deeper freeze. (3) Authoring can use a low-dimensional basis: walking postures are 84% first-component variance (Troje 2002), and caricature extrapolation in such spaces is recognised better than the originals (Hill and Pollick 2000; Pollick et al. 2001). (4) Contrast sets perceived speed (Brooks and Thompson 2016), which bears on the pitch-black look: the moving parts may need the contrast. Sound at contact shifts the decision to call an impact, not visual sensitivity (JoV 2012). Exaggeration tolerance is wide for a ball (Cognition 2024), but magnitudes were paywalled. Round-1 claim that streaks carry perceived speed at 60 fps is not supported (Burr 1980; Tong et al. 2005). Only two sources were read in full text (Brooks and Thompson 2016; Troje 2002, in substantial part); the rest are abstracts from PubMed, Crossref-linked publisher pages, OpenAlex or the ACM abstract page, because the publisher full texts were blocked.
--
 [0] (high,small) Causal reads need contact-to-reaction timing within about 50 ms
 [1] (medium,small) Sound at contact shifts the call to impact, not visual sensitivity; sound also shifts perceived speed
 [2] (high,small) Heaviness reads from lift velocity first, then dwell and extrinsic scale
 [3] (medium,small) Animation carries accurate dynamics only for one dominant dynamic per event
 [4] (medium,small) Exaggeration is tolerated well for a ball, and tolerance narrows when form is specified
 [5] (high,medium) Exaggerate in the space of approved poses: a low-dimensional basis and caricature extrapolation
 [6] (medium,small) Exaggerate relative timing inside a move, not absolute speed
 [7] (medium,small) Contrast sets perceived speed: low-contrast components look slower
 [8] (low,small) Motion smear: no clarity gain needed, but it helps direction reads
 [9] (medium,small) Reduced frame rate hurts temporal reads; a beat can mask it
 [10] (medium,small) Added speed-up is noticed more than slow-down in ballistic motion
 [11] (low,small) Form detail raises sensitivity to motion change; stick figures lose it
 [12] (medium,small) Perceived activation tracks kinematic energy
 [13] (low,small) Representational momentum: memory for a stopping target runs ahead, and instruction reduces it
CORR: E13 finding [3] says motion streaks carry perceived speed at 60 fps. The perception sources read here do not support that. Burr 1980 (Nature 284:164) finds motion smear far below what summation predicts once a target is seen clearly moving, and the one streak-benefit study (Tong, Aydin and Bedell 2005, JoV 5(8):136, VSS abstract) concerns direction discrimination, not speed. Treat a streak as a direction cue to test behind a setting, not a speed cue. | E13 cites Reitsma and Pollard 2003 as an unread gap for ballistic-error perception. It is now read at abstract level (ACM page with references)
