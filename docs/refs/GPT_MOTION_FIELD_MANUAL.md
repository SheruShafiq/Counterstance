# Counterstance Motion Field Manual for Claude

## Executive summary

This manual targets Counterstance at commit `e06307b`. Its purpose is not to turn Counterstance into a conventional animation-engine project. It is to teach Claude enough established animation, game-feel, real-time graphics, browser, and debugging practice that it **stops solving mature problems from first principles**.

Counterstance already has an unusually favorable architecture for stylized action. Its art rig is explicitly non-authoritative: poses are authored semantically around the body, two-bone IK solves the limbs, a kinetic-chain delay pushes motion from body to hand to blade, while gameplay hitboxes are independent of the visual joints. The project explicitly prioritizes perceived speed and impact over physical simulation, forbids automated camera yaw, treats co-op as a first-class constraint, and targets 120 fps on an iPhone-class device. fileciteturn20file0L2-L2 fileciteturn2file0L2-L2

That means the correct long-term model is:

> **Simulation decides what happened. Presentation decides how the player should perceive what happened.**

The renderer is not obligated to be a literal visualization of simulation. It is allowed to stretch a sword, hold a pose, lag a limb, offset the rendered root, show impossible silhouettes, delay an enemy's visual reaction, draw a smear where no physical body ever existed, and let the camera fail to keep up with the hero—provided the result does not falsify gameplay-critical information.

This is not merely philosophical. The existing roadmap already points there: CS-043 proposes an Action Director, CS-044 a simulation-body/render-body split, CS-045 a frame-step debugger, CS-046 per-layer A/B testing, and CS-048 local presentation holds that do not freeze the shared co-op world. fileciteturn18file0L2-L2 fileciteturn19file0L2-L2

The most important conclusion of this research is that **Counterstance does not currently need more animation technology nearly as much as it needs animation observability**.

There are three concrete hidden assumptions in the current code that illustrate why.

First, `ik3()` silently clamps an unreachable hand target to the arm's maximum extension. The authored pose and the solved pose can therefore differ without Claude being told that they differ. fileciteturn8file0L2-L13

Second, `strikeT()` identifies contact by looking for the first animation key whose easing mode is called `snap`. That means a semantic event—**the sword lands here**—is currently inferred from an interpolation choice—**transition into this key discontinuously**. fileciteturn20file0L2-L2

Third, Counterstance correctly retains its fixed-timestep accumulator, but the current `drawScene()` path directly renders the latest object state; there is no explicit `alpha = accumulator / STEP` interpolation stage in that render handoff. Meanwhile, the camera and some FX advance in real-frame time rather than fixed simulation time. fileciteturn15file0L2-L2 fileciteturn16file0L2-L2

None of those three things is necessarily a bug. They are **unobserved assumptions**. That distinction matters.

The recommended order is therefore:

| Priority | Build or teach | Why it comes first |
|---|---|---|
| **Immediate** | Explicit action phases and semantic markers | Stop encoding “contact” in an easing string. |
| **Immediate** | Solved-rig diagnostics | Claude must know when IK changed what it asked for. |
| **Immediate** | Motion Probe: trajectories, velocity and screen-space metrics | Replace “this looks weak” guesswork with inspectable evidence. |
| **Immediate** | Deterministic replay + contact-sheet baselines | Give every animation edit a reproducible before/after test. |
| **Next** | Formal sim → presentation → render state | Creates a safe home for interpolation, smears, holds, warping and render cheats. |
| **Next** | Selective interpolation and presentation-time remapping | Smooth ordinary motion without destroying intentional snaps. |
| **Next** | Inertialization / deliberate spring layers | Fix velocity discontinuity and settling instead of adding more arbitrary easing. |
| **Next** | Distance matching and constrained motion warping where appropriate | Solve grounding, landing, target-contact and traversal alignment with known techniques. |
| **Later** | Continuous skinned character driven by the current procedural rig | Improve body quality without throwing away Counterstance's animation language. |
| **Later** | WebGPU compute / large-scale animation optimization | Only after profiling proves CPU/GPU skinning or particle scale is a real bottleneck. |

The field manual's first commandment should therefore be:

> **Claude: before changing an animation because it “looks wrong,” identify which measurable property of the motion is wrong. Do not begin by changing an easing curve.**

A pose can be good while its trajectory is bad. A trajectory can be good while contact timing is bad. Contact can be good while camera compensation destroys perceived speed. All of those can look like “bad animation” to the player, but they require different fixes.

## The Counterstance contract

Counterstance's present animation model is already closer to **task-space procedural animation** than conventional clip playback. The pose vocabulary specifies things such as body lean, chest rotation, hand radius/angle/height, blade orientation and foot positions; `solveRig()` then resolves those intentions into joint positions. The current animator can play authored clips, procedural functions, and upper-body overlays. Its `CHAIN` data applies progressively larger delays from root/body channels toward the hand and blade. fileciteturn20file0L2-L2

That architecture should be preserved.

Do **not** respond to the upcoming continuous-character redesign by replacing this system with:

```text
AnimationMixer
    ↓
idle.glb
run.glb
slash_01.glb
slash_02.glb
slash_03.glb
```

A skinned mesh can—and probably should eventually—replace the disconnected capsule/mannequin visual body, but the procedural pose language should remain the director of that skeleton.

The preferable future is:

```text
Counterstance semantic pose
        ↓
task-space goals
(hand, blade, feet, chest...)
        ↓
procedural solve / IK
        ↓
Bone transforms
        ↓
SkinnedMesh
        ↓
presentation-only deformation
        ↓
final silhouette
```

Three.js already supports the latter half of this path. `SkinnedMesh` works from skin indices/weights and a `Skeleton`; the skeleton exposes both bone matrices and an optional bone texture used by the skinning shader. Three.js also provides `SkeletonHelper` specifically for visualizing skeletons. citeturn18search2turn18search1turn18search8

**The animation body is therefore allowed to become conventional at the GPU level without becoming conventional at the authoring level.**

That is a crucial distinction.

Counterstance also already has a good temporal foundation. The game accumulates scaled time and simulates at `STEP = 1/120`, with at most eight catch-up steps in one rendered frame. `Input.pollPad()` happens near the beginning of the animation frame, simulation advances in fixed steps, while camera updates and some presentation effects advance once per rendered frame in real time. fileciteturn14file0L2-L2 fileciteturn15file0L2-L2

This is not something to replace. It is something to **formalize**.

Bruno Simon's current open-source portfolio offers a useful parallel. Its documented game loop deliberately separates pre-physics input/player work, physics, post-physics player work, view updates, the physical vehicle, the visual vehicle, audio, rendering and monitoring. His public portfolio source also explicitly separates `PhysicalVehicle` and `VisualVehicle`, rather than treating the rendered vehicle as synonymous with physics state. citeturn13view0turn11search1

That is a much more important Bruno Simon lesson for Counterstance than copying a shader from his portfolio:

> **Do not let subsystem update order emerge accidentally. Make the flow explicit.**

The Counterstance version should evolve toward:

```mermaid
flowchart LR
    I["Input<br/>keyboard · touch · pad · network"]
    S["Fixed simulation<br/>120 Hz"]
    E["Authoritative events<br/>hit · parry · land · grapple"]
    P["Presentation state<br/>phase · warp · holds · render offsets"]
    A["Procedural animation<br/>pose · IK · constraints"]
    C["Camera / Action Director<br/>real-frame update"]
    V["Visual solve<br/>smear · stretch · trails · FX"]
    R["Renderer<br/>Three.js"]
    H["HUD / audio / haptics"]

    I --> S
    S --> E
    S --> P
    E --> P
    P --> A
    E --> C
    A --> V
    C --> V
    V --> R
    E --> H
    P --> H
```

The crucial rule is that arrows mostly travel **out of simulation**.

A sword trail may depend on a blade trajectory. A gameplay hit should not begin depending on whether the trail touched something.

A visual hand may be warped onto an opponent's blade after a successful parry. The parry success itself should still come from the authoritative combat rules.

A rendered root can lag behind the simulation root. Network authority should still transmit the gameplay root.

This can be framed as a **truth budget**:

| Information | Presentation freedom |
|---|---|
| Enemy attack direction, threat range, parry timing | **Very low.** The player must be able to trust it. |
| Actual gameplay contact event | **Authoritative.** Presentation aligns to it, not vice versa. |
| Hero hand/blade pose at the instant after contact | Moderate to high. |
| Hero render-root during a rush | High, within readability limits. |
| Follow-through | High. |
| Smears, silhouettes, afterimages | Very high. |
| Scarf, hair, cloth, sparks, debris | Almost unrestricted. |
| Counter spectacle after gameplay commitment | Highest freedom, while preserving player agency and co-op truth. |

This matters especially in Counterstance because **co-op removes many temporal cheats available to single-player games**. The shared simulation cannot arbitrarily stop because one local player landed something spectacular. CS-048's plan—holding local presentation instead of shared world time—is therefore the correct conceptual direction. fileciteturn19file0L2-L2

Arc System Works provides a useful artistic precedent for treating rendered 3D as designed imagery rather than inviolable geometry. Its GDC presentation on *Guilty Gear Xrd* described the deliberate reconstruction of a traditional 2D fighting-game aesthetic in 3D; later official Unreal interviews describe forcibly controlling shading and body-part lighting when physically correct lighting would not give the intended drawing, and deliberately authoring limited motion/silhouettes rather than letting conventional physics dictate every intermediate frame. citeturn22search2turn22search9turn22search1

Counterstance should adopt the **principle**, not the exact technique. Your own project has explicitly rejected globally animating “on twos”; therefore frame omission should be an occasional presentation weapon, not the default animation cadence. fileciteturn20file0L2-L2

## Motion systems Claude should learn

The most useful way to avoid reinvention is to separate techniques that are often incorrectly lumped together as “procedural animation.”

| Technique | What it actually changes | Best Counterstance use | Typical cost | Biggest failure mode |
|---|---|---|---|---|
| **Authored pose/clip** | Desired body shape over phase | Signature attacks and silhouettes | Low | Beautiful poses connected by ugly motion |
| **IK** | Joint configuration needed to satisfy an endpoint | Hands, feet, blade alignment, grapple contact | Low–moderate | Overextension, pops, bad pole directions |
| **Distance matching** | Animation phase/playback from traveled/remaining distance | Landings, stops, wall-runs, slide cadence | Low | Non-monotonic curves, phase jumps |
| **Pose/stride warping** | Limb/body pose to match movement direction/stride | Procedural locomotion coverage | Low–moderate | Rubber legs / excessive correction |
| **Motion warping** | Root or action trajectory within a window | Dash contact, finisher alignment, grapple catches | Low–moderate | Visibly magnetic characters |
| **Presentation-time remapping** | Relationship between simulation phase and visual phase | Anime timing without slowing game | Very low | Telegraph dishonesty / double easing |
| **Inertialization** | Transition offset/velocity decay | Mode changes, overlay exits, procedural transitions | Low | Softening deliberate snaps |
| **Springs** | Stateful secondary response | scarf, weapon settling, recoil, camera, subtle torso follow | Low | Rubber-body syndrome |
| **Motion matching** | Selects best frame from large motion database based on pose/trajectory query | Borrow its diagnostics vocabulary; **not a priority runtime system** | High content + runtime complexity | Solving a problem Counterstance does not currently have |

Epic describes distance matching as selecting animation poses from a distance curve rather than simply advancing them linearly through time; its examples include landing, stopping and advancing cycles according to distance traveled. Epic also cautions that play rates commonly need clamping and that stride warping can compensate for the remaining difference. citeturn23search0turn23search4turn23search12

**Distance matching.** This is particularly appropriate for Counterstance because many actions already have authoritative movement independent of the visual rig.

A landing should not merely say:

```js
landingClip.time += dt;
```

It can say:

```js
const groundDistance = Player.y - World.groundAt(Player.x, Player.z, Player.y);
const visualPhase = landingCurve.phaseForDistance(groundDistance);
```

The leg extension/contact pose then arrives when the ground arrives.

Likewise:

```text
wall-run gait phase ← metres travelled along wall
slide phase         ← distance travelled / expected slide distance
stop pose           ← distance remaining until simulation reaches stop
grapple catch       ← distance remaining to anchor/catch location
```

This is exactly the kind of problem distance matching was developed to solve: gameplay movement changes while animation needs to preserve meaningful contact. citeturn23search0turn23search1

Claude should **not** distance-match everything.

A sword attack's anticipation/contact/recovery often has intentional authored timing and gameplay readability. Driving the whole slash from distance-to-enemy could make anticipation vanish when the enemy is close or stretch indefinitely when the enemy moves away. For such actions, motion warping is usually the better concept.

**Motion warping.** Epic defines motion warping as dynamically modifying a window of an animation to meet a target or movement condition; the technique has also been described by The Coalition's *Gears of War 4* animation team as a way to adapt base motion to spatial constraints rather than requiring a bespoke asset for every geometric variant. citeturn23search7turn21search15

Counterstance should implement a lighter, presentation-only form.

Suppose simulation has already decided:

```text
dash slash succeeded
contact point = P
contact frame = F
```

The render body can compute the difference between the sword's normal solved contact point and `P`, then distribute an aesthetically bounded correction over the final approach window.

```js
function warp01(t, start, end) {
  if (t <= start) return 0;
  if (t >= end) return 1;
  const u = (t - start) / (end - start);
  return u * u * (3 - 2 * u);
}

const k = warp01(actionPhase, 0.42, action.contactPhase);

renderRoot.addScaledVector(rootCorrection, k);
renderHand.addScaledVector(handCorrection, k);
```

The important addition is a **warp budget**:

```js
const LIMITS = {
  rootMeters: 0.35,
  handMeters: 0.18,
  torsoYaw: THREE.MathUtils.degToRad(14),
  bladeDegrees: 20,
};
```

If the correction exceeds the action's budget, do not silently produce a grotesque body. Select a fallback:

```text
small correction → warp
medium correction → warp + smear hides transition
large correction → alternate pose / miss presentation / reposition effect
```

For enemy telegraphs, budgets should be much stricter than for a player's post-commit flourish.

**Presentation-time remapping.** This is one of the highest-value Counterstance-specific abstractions.

Simulation phase does not need to equal visual phase:

```text
simulation:  0% ─────────────────────────────────────────── 100%
visual:      0% ───── 18% ───────────────────── 78% ────── 100%
                  hold       violent traversal       settle
```

Use a monotonic mapping:

```js
function visualPhase(simPhase, curve) {
  return sampleMonotonicCurve(curve, simPhase);
}
```

For example:

```js
[
  [0.00, 0.00],
  [0.40, 0.18],  // simulation advances while visual anticipation lingers
  [0.62, 0.56],
  [0.66, 0.82],  // enormous visual acceleration through contact
  [1.00, 1.00],
]
```

This does **not** slow the game.

It changes the spacing of the rendered motion.

That distinction is vital for Counterstance because parries forbid slow motion and co-op cannot safely alter a shared clock, yet the animation can still exhibit extreme anticipation, acceleration, one-frame contact clarity and controlled recovery. The project's existing sim/render separation cards are designed for exactly this kind of presentation-only manipulation. fileciteturn19file0L2-L2

Claude must apply remapping in a defined order. Counterstance already has per-key easing and kinetic-chain delay; arbitrarily layering another ease above them can create accidental double-easing.

Use:

```text
simulation phase
      ↓
global visual-phase remap
      ↓
key-segment phase
      ↓
channel kinetic-chain offset
      ↓
channel easing
      ↓
IK / constraints
      ↓
render-only deformation / contact correction
```

**Trajectory and velocity profiling.** Poses are not enough.

For any attack, Claude should inspect at minimum:

```text
hand path
blade-tip path
hip/root path
centre-of-body path
blade-tip speed
blade-tip acceleration
screen-space blade speed
contact time
peak-speed time
root vs render-root difference
```

A weak strike often has a perfectly adequate contact pose but a poor velocity profile.

For offline diagnostics, sample the actual **solved** rig at a high fixed rate such as 240 Hz and compute central-difference velocities:

```js
v[i] = p[i + 1]
  .clone()
  .sub(p[i - 1])
  .multiplyScalar(1 / (2 * dt));
```

Then Claude can diagnose statements such as:

> “Peak blade speed occurs 76 ms before contact and falls by 31% before the hit.”

That diagnosis suggests a very different fix from:

> “The contact pose needs more lean.”

Trajectory profiling should use solved joints, not only authored channels, because the IK solver can alter requested positions.

**Screen-space motion.** Counterstance should treat this as equal in importance to world-space velocity.

The player does not perceive `31 m/s`.

The player perceives the projected movement of silhouettes over time.

```js
function projectPx(world, camera, width, height, tmp) {
  tmp.copy(world).project(camera);
  return {
    x: (tmp.x * 0.5 + 0.5) * width,
    y: (1 - (tmp.y * 0.5 + 0.5)) * height,
  };
}
```

Then record both:

```js
pxPerFrame = Math.hypot(px.x - prev.x, px.y - prev.y);
pxPerSec   = pxPerFrame / dtReal;
diagPerSec = pxPerSec / Math.hypot(width, height);
```

Do **not** invent a universal rule such as “anything above 250 px/frame needs a smear.” Pixel displacement depends on display cadence, viewport size, FOV, camera distance and direction. `px/frame` is useful for diagnosing temporal sampling on the actual display; `px/s` and screen-diagonals-per-second are more useful for comparisons across 60, 90, 120 and 144 Hz.

Record it twice:

```text
stable/reference camera projection
final gameplay camera projection
```

That exposes a surprisingly common failure:

> The character moved extremely fast in world space, but the camera followed almost exactly with them, so their screen-space displacement was small and the movement looked slow.

This is exactly the sort of problem that adding more particles cannot solve.

**Proximo-distal sequencing.** Counterstance already approximates this with its `CHAIN`: body channels respond first and the blade is delayed the most. fileciteturn20file0L2-L2

Biomechanics research on elite throwing has documented examples of peak angular velocity propagating outward through pelvis, thorax, upper arm and forearm, with more distal segments peaking later; it should be treated as a useful explosive-motion pattern rather than a universal law for every movement. citeturn19search2

The mistake would be leaving one global chain profile to define every attack's personality.

Turn:

```js
const CHAIN = { ... };
```

conceptually into:

```js
const CHAIN_PROFILES = {
  heavyCut: {
    pelvis: 0.00,
    chest: 0.10,
    hand: 0.25,
    blade: 0.48,
  },

  precisionThrust: {
    pelvis: 0.00,
    chest: 0.05,
    hand: 0.12,
    blade: 0.18,
  },

  supernatural: {
    // deliberately wrong: steel seems to move before the body
    blade: 0.02,
    hand: 0.06,
    chest: 0.20,
  },
};
```

Now kinetic sequencing becomes **style**, not a hidden global constant.

A heavy cut can feel driven from the floor.

A thrust can feel compact and surgical.

A supernatural Counter can intentionally break human biomechanics.

**Motion matching.** Claude should understand it but resist implementing it.

Ubisoft's *For Honor* work popularized the modern runtime concept of selecting frames from large motion data based on current pose and desired future trajectory; Naughty Dog later shipped a motion-matching system in *The Last of Us Part II*. Epic's modern system exposes query features including trajectory, bone positions and bone velocity. citeturn21search0turn10search0turn23search9

Counterstance currently lacks the large authored motion database that makes full motion matching attractive, while its signature combat depends on intentionally designed impossible motion.

What Claude **should steal** from motion matching is its vocabulary:

```text
current pose features
future trajectory
root velocity
bone velocity
facing
phase
contact state
desired movement
```

Those are superb diagnostic features even if no pose-search database ever exists.

## Contact, transitions, and animation grammar

The most urgent technical correction is to separate **semantic animation events** from interpolation.

Current Counterstance determines a clip's strike time from its first `'snap'` key. fileciteturn20file0L2-L2

Replace that conceptually with:

```js
const diagonalCut = {
  dur: 0.34,

  keys: [
    // ...
  ],

  markers: {
    anticipationEnd: 0.105,
    committed:       0.130,
    trailOn:         0.150,
    contact:         0.205,
    trailOff:        0.265,
    recover:         0.300,
  },

  motion: {
    verb: 'diagonalCut',
    chainProfile: 'heavyCut',
    plantedFeet: ['L'],
    truth: 'combatCritical',
  },
};
```

During migration, `strikeT()` can remain a fallback for legacy clips:

```js
function contactT(c) {
  return c.markers?.contact ?? strikeT(c);
}
```

But new clips should never encode contact through easing.

Unreal's animation systems make the same conceptual distinction: Animation Notifies represent events, while Sync Markers represent synchronization points shared between animations; its tooling can inspect notifies and sync-marker behavior frame by frame. citeturn15search0turn15search2

For Counterstance, event names should become part of the Action Director vocabulary:

```text
anticipation
commit
trailOn
contact
impactHold
followThrough
recovery
cancelOpen
footPlantL
footPlantR
grappleCatch
release
```

**Spatial event markers** go one step further.

Some events should not merely mean:

```text
contact = 205 ms
```

They should mean:

```text
the authoritative gameplay contact occurred at:
point P
normal N
relative velocity V
incoming direction D
defender direction B
```

Emit one packet:

```js
ActionDirector.emit({
  id: nextEventId(),
  simFrame,
  type: 'parryContact',

  point: contactPoint.clone(),
  normal: contactNormal.clone(),

  incomingDir: attackDir.clone(),
  defenderBladeDir: bladeDir.clone(),
  relativeSpeed,

  tier,
  power,
  seed: presentationSeed,
});
```

Then:

```text
sparks      use meeting angle
recoil      uses incoming direction
camera kick uses force direction
sound       uses tier + relative speed
light       uses tier
screen FX   uses point projected into screen
debris      uses ground tangent
```

Five systems stop independently guessing what happened.

That is exactly the architectural role CS-043's Action Director is already intended to fill. fileciteturn18file0L2-L2

**Contact invariants** should have priorities.

For a parry:

```text
highest priority
    gameplay says parry succeeded
        ↓
    visual blades must plausibly meet
        ↓
    sword silhouette should still be attractive
        ↓
    arm should remain anatomically plausible
        ↓
    secondary cloth can do whatever remains possible
lowest priority
```

For foot locomotion:

```text
plant foot stays planted
    ↓
pelvis adjusts within acceptable height
    ↓
leg IK solves
    ↓
upper body absorbs remainder
```

When constraints conflict, Claude should know **which constraint loses**.

Never solve impossible requirements by silently degrading all of them.

**IK versus warping versus authored poses.**

| Problem | Preferred technique | Why | Do not use when |
|---|---|---|---|
| “Hand should stay on grapple handle.” | IK | Endpoint is the invariant. | Correction is so large it destroys silhouette. |
| “Feet slide during a stop.” | Distance matching, then stride/foot correction | Motion phase is mismatched to translation. | The movement is deliberately stylized/skating. |
| “Attack finishes 20 cm short of target.” | Bounded motion warping | Whole action needs spatial adaptation. | Enemy's telegraphed reach would become dishonest. |
| “Katana and enemy sword miss visually during successful parry.” | Presentation contact warp + IK | Gameplay already made the decision; art should agree. | Correction would visibly teleport a weapon before impact. |
| “Transition from run to attack pops.” | Inertialization / dead blending | Velocity continuity problem. | The pop is intentional anticipation. |
| “Attack silhouette looks weak.” | Authored pose/trajectory | This is an artistic problem. | Do not try to IK your way into taste. |
| “Need natural general-purpose locomotion from massive mocap library.” | Motion matching | Pose-search is suited to that problem. | **Current Counterstance.** |

Epic's pose-warping tools similarly distinguish orientation, stride and slope adaptation from more general root-motion warping; one of their stated benefits is filling directional coverage gaps without authoring every interstitial animation. citeturn23search6turn23search11

**The silent IK clamp must become observable.**

Current code:

```js
const maxd = a + b - 0.001;

if (d > maxd) {
  _t1.multiplyScalar(maxd / d);
  d = maxd;
}
```

is a perfectly reasonable runtime safeguard. The problem is not clamping.

The problem is **clamping silently in an AI-authored animation workflow**. fileciteturn8file0L2-L13

Authoring/debug mode should expose:

```js
function solveArmDebug(S, requestedH, a, b, pole, out) {
  const maxReach = a + b - 1e-3;
  const requestedReach = S.distanceTo(requestedH);

  ik3(S, requestedH, a, b, pole, out.elbow, out.hand);

  out.debug = {
    requested: requestedH.clone(),
    solved: out.hand.clone(),

    requestedReach,
    maxReach,
    reachRatio: requestedReach / maxReach,

    clamped: requestedReach > maxReach,
    clampDistance: requestedH.distanceTo(out.hand),
  };

  return out;
}
```

Then visualize:

```text
○ requested target
● solved hand
──── correction vector
```

A linter should distinguish:

```text
NEAR LIMIT
actual clamp
large clamp
deliberate/whitelisted extension
```

Do not treat `reachRatio > .95` as automatically wrong. A fully extended arm is often desirable. The invariant is:

> **Claude must know that its requested pose was changed.**

Also lint IK pole degeneracy: if the pole direction is nearly parallel to the shoulder-to-hand axis, elbow orientation becomes poorly defined. Report this as an authoring warning rather than waiting for a visual pop.

**Angular interpolation needs a similar diagnostic.**

`Animator.evalClip()` currently performs ordinary numeric interpolation across all channels, including angular channels. fileciteturn20file0L2-L2

That means:

```text
+179°
→
-179°
```

can represent a huge numerical change even though the intended visual difference may only be 2°.

But Counterstance also has intentional spins where more than 180° really is desired.

Therefore do not globally replace angular lerp with “shortest angle.”

Lint it:

```text
ANGLE_WRAP:
bY changes 358° over 82 ms.
Intentional spin? yes/no.
```

Require an explicit marker for intended continuous turns:

```js
{ spin: true }
```

**Inertialization.** Traditional crossfades blend source and destination animations simultaneously. The *Gears of War* inertialization work instead described carrying the outgoing pose/velocity difference forward as a decaying offset over the incoming motion, enabling responsive transitions without evaluating both animations for the whole blend. citeturn10search1

Counterstance's current procedural transition and overlay return are fundamentally pose interpolation; they do not explicitly preserve outgoing velocity. fileciteturn20file0L2-L2

That makes inertialization particularly useful for:

```text
run → attack
wall-run → airborne
procedural locomotion → authored clip
overlay → base motion
warp correction → ordinary pose
landing → free locomotion
```

Not for:

```text
parry snap
hit-stop
contact pose hold
intentional instantaneous silhouette change
teleport/reappearance
```

Those are supposed to be discontinuous.

Daniel Holden's public technical writing makes the same distinction around springs: a naive smoothing/damper can introduce velocity discontinuity when its target changes, while a stateful spring retains velocity; his inertialization discussion treats source-to-target positional and velocity offsets as state to be decayed. citeturn19search0

**Springs are not the animation philosophy.**

Use three tools deliberately:

| Desired result | Technique |
|---|---|
| Exact combat silhouette | Authored overshoot/key |
| Fast arrival with no bounce | Critically damped spring/inertialization |
| Visible secondary recoil or bounce | Underdamped spring |
| Intentional instantaneous strike shape | Snap/hold |
| Transition that preserves incoming velocity | Inertialization/dead blending |

Good spring targets include:

```text
scarf
hair
weapon settling after follow-through
minor shoulder lag
recoil accessories
camera displacement
cloth strips
```

Bad default spring targets include:

```text
every joint
every combat pose
blade contact
foot plants
```

Otherwise Counterstance becomes soft and rubbery.

**Motion grammar.** Do not replace authored clips with a giant procedural DSL yet. Add a vocabulary **around** the clips.

A useful grammar is:

```text
PLANT
COMPRESS
COIL
DRAW
COMMIT
CUT
THRUST
PIVOT
CATCH
CONTACT
RECOIL
OVERSHOOT
SETTLE
RECOVER
```

A move can then say:

```js
motion: {
  verb: 'cut',
  shape: 'diagonal',
  phases: [
    ['plant', 0.00, 0.08],
    ['coil', 0.08, 0.14],
    ['commit', 0.14, 0.20],
    ['contact', 0.205],
    ['overshoot', 0.21, 0.27],
    ['recover', 0.27, 0.34],
  ],
}
```

That gives Claude a shared language with the debugger and the Action Director without proceduralizing taste out of the game.

## Presentation architecture and perceptual control

Counterstance should formalize three kinds of time:

```text
SIMULATION TIME
What happened?

PRESENTATION TIME
How should the event unfold visually?

DISPLAY TIME
What actually appears on this rendered frame?
```

The current code already contains all three implicitly: fixed simulation steps, real-time camera/presentation updates, and `requestAnimationFrame` rendering. fileciteturn14file0L2-L2 fileciteturn15file0L2-L2

Make them explicit.

A future rendering handoff could resemble:

```js
const alpha = Game.acc / STEP;

Presentation.beginFrame({
  previousSim: Sim.previous,
  currentSim: Sim.current,
  alpha,
  realDt: dtReal,
});

Presentation.solve();
Player.render(Presentation.player);
Enemies.render(Presentation.enemies);
```

But **do not blindly interpolate everything**.

At 120 Hz, one simulation tick is about 8.33 ms. Classic previous/current interpolation can smooth motion at displays whose refresh rate is not an exact divisor of simulation frequency, but it also places rendered state somewhere between two simulation snapshots, effectively trading some freshness for temporal smoothness.

Counterstance needs policies.

| Strategy | Advantage | Cost/risk | Counterstance recommendation |
|---|---|---|---|
| Latest simulation state only | Lowest interpolation latency, simple | Visible stepping at mismatched/variable refresh | Current behavior; okay for hard events, weaker for continuous movement |
| Previous/current interpolation | Very smooth continuous motion | Up to roughly one fixed-step of presentation delay | World, remote characters, noncritical motion |
| Extrapolation | Low apparent latency | Prediction errors, corrections | Use only for carefully bounded presentation |
| Spring/damped presentation follower | Smooth and tunable | Lag if overdamped, wobble if underdamped | Cameras, secondary visual roots |
| **Selective policy** | Preserves both smooth travel and hard contact | More architecture | **Recommended** |

Recommended policies:

```text
environmental moving object        interpolate
distant non-threat enemy           interpolate
remote co-op partner               interpolate/predict carefully
local player's normal root motion  profile before choosing
blade contact                      snap to authoritative event
parry deflection                   snap
hit-stop pose                      hold exactly
teleport/reappearance              snap
render smear                       presentation only
camera                             real-frame controller
```

This is why CS-044 should precede any blanket interpolation project. fileciteturn19file0L2-L2

**Camera motion must be part of animation diagnosis.**

Suppose the blade's world-space speed is perfect.

If the camera rotates or translates with it:

```text
world motion           +25 m/s
camera compensation    -22 m/s equivalent screen motion
perceived displacement  tiny
```

The attack can still feel slow.

For every signature move, the Motion Probe should record:

```text
blade world m/s
blade screen px/s using reference camera
blade screen px/s using actual camera

hero root screen px/s
enemy screen px/s
camera linear speed
camera angular speed
FOV
screen occupancy / bounding box
```

Counterstance's rule that the camera never changes player yaw by itself is worth protecting: camera offsets, lag, shake, roll and FOV can sell force while preserving steering ownership. fileciteturn2file0L2-L2

This yields a useful diagnostic:

```text
THE MOVE LOOKS SLOW

world blade velocity low?
    YES → animation trajectory problem
    NO  ↓

reference-camera px/s low?
    YES → framing/FOV/distance problem
    NO  ↓

final-camera px/s much lower?
    YES → camera is cancelling motion
    NO  ↓

motion sampled across too few frames?
    YES → temporal/readability problem
    NO  ↓

silhouette change weak?
    YES → pose problem
```

That is much more useful than “increase animation speed by 20%.”

**Temporal aliasing.** A rapidly moving sword may occupy radically different positions on two adjacent display samples. Merely making the underlying movement physically correct does not guarantee that the viewer can reconstruct it.

Use explicit, controlled representations of traversal:

```text
body/weapon stretch
directional smear geometry
blade ribbon
afterimage silhouette
short pose hold around contact
environmental streaks that remain in the world
```

rather than automatically reaching for full-screen motion blur.

Temporal reconstruction techniques themselves can create blur and ghosting when history does not match current geometry; NVIDIA's temporal anti-aliasing work explicitly treats temporal instability, blur and ghosting as artifacts requiring special handling. citeturn21search12

For Counterstance's crisp OLED/ink direction, deliberate smear geometry is usually the safer artistic tool.

| Effect | Best at | Cost | Readability risk | Counterstance guidance |
|---|---|---:|---|---|
| **Pose hold** | Letting brain register impact | Tiny | Can feel frozen if long | Excellent, especially presentation-only |
| **Weapon stretch** | Impossible speed | Tiny–low | Can expose ugly geometry | Signature attacks |
| **Designed smear mesh** | Showing trajectory as a graphic shape | Low–moderate | Requires good silhouette design | High priority |
| **Trail/ribbon** | Showing path/history | Low | Can become visual spaghetti | Use short lifetime |
| **Ghost silhouettes** | Massive character displacement | Moderate | Clutter/ambiguity | Sparse, high-tier actions |
| **Full-screen motion blur** | General camera/object velocity | GPU + temporal | Smears UI and crisp silhouettes | Low priority / optional |
| **Camera translation kick** | Force | Tiny | Can reduce target readability | Directional, bounded |
| **Camera yaw kick** | Force | Tiny | Breaks project rule / aiming ownership | **Never** |
| **FOV kick** | Speed/scale | Tiny | Pumping/nausea | Short and restrained |
| **Chroma** | Exceptional impact | Low | Cheap-looking if frequent | Rare |
| **Particles** | Material/energy reaction | Moderate | More particles ≠ more impact | Direction before quantity |

The Action Director should choose from these according to impact tier rather than every move independently accumulating “more stuff.” CS-043 already proposes presentation tiers so that stronger actions introduce new grammar rather than simply multiplying particle count. fileciteturn18file0L2-L2

**Visual saliency is a budget.**

When a parry occurs, the blade intersection should own the frame.

Counterstance's lights-out idea is powerful precisely because it removes competing visual information. The lesson is broader:

```text
impact = addition + subtraction
```

Possible subtraction channels include:

```text
ambient light ↓
background contrast ↓
music transiently ducks
particle activity pauses for one beat
camera velocity momentarily settles
world color narrows
```

Do not add seven simultaneous highlights when removing five distractions produces a stronger focal point.

**Phase synchronization** should give animation, FX, camera and audio a shared vocabulary.

Unreal's Sync Markers and notification tooling exist because systems need to agree about named positions in motion rather than infer them independently from elapsed time. citeturn15search0turn15search5

Counterstance's Action Director should therefore receive:

```js
{
  phase: 'contact',
  actionPhase: 0.603,
  simFrame: 18392,
  point,
  force,
}
```

not:

```js
setTimeout(() => sparks(), 147);
```

Then slow hardware, fixed-step catchup, different display rates and co-op do not silently desynchronize presentation.

## The Claude motion lab

This is the highest-priority section of the manual.

A language model authoring animation code needs something comparable to an animator's viewport, graph editor, frame scrubber and profiler.

Daniel Holden's BVH inspection tooling deliberately uses strong contact shadows, a patterned floor, clearly textured body primitives and visual overlays because grounding, foot sliding, bone twist and motion noise are much easier to judge when the viewer is given explicit visual references. citeturn19search1

Counterstance should embrace that philosophy.

The motion lab does **not** need to look beautiful.

It needs to make mistakes impossible to hide.

A default lab scene should offer:

```text
fixed front camera
fixed side camera
fixed 3/4 camera
actual gameplay camera
neutral floor grid
flat/silhouette shader
skeleton/joint overlay
requested IK targets
solved IK points
blade-tip path
hand path
foot paths
hit sector
sim root
render root
contact point
force vector
current phase
```

The existing project harness already provides a fake clock, scripted stepping, screenshots and contact-sheet generation, so this is an extension of proven infrastructure rather than a new testing stack. fileciteturn4file0L2-L2

The replay pipeline should become:

```mermaid
flowchart TD
    S["Canonical scenario<br/>initial state + input script"]
    R["Seeded randomness"]
    F["Fixed simulation replay"]
    T["Motion Probe trace"]
    C["Multi-camera capture"]
    M["Metrics + linter"]
    H["Contact sheet / charts"]
    B["Approved baseline"]
    D["Diff candidate vs baseline"]
    U["Human review"]

    S --> F
    R --> F
    F --> T
    F --> C
    T --> M
    C --> H
    M --> H
    H --> B
    H --> D
    B --> D
    D --> U
```

**Deterministic presentation.** The game already uses randomness in places such as presentation effects and cinematic IDs. fileciteturn14file0L2-L2

Before relying on exact replay comparisons, either:

```text
seed presentation RNG
```

or:

```text
record presentation random values into replay data
```

Do not require the entire game to become lockstep deterministic merely to make visual testing useful. Start by making the scenario inputs and presentation randomness repeatable.

Every baseline should record:

```js
{
  commit: 'e06307b',
  scenario: 'dashSlash_contact',

  simHz: 120,
  renderSchedule: 120,

  viewport: [width, height],
  dpr,
  fov,
  graphicsPreset,

  seed,

  initialState: { /* ... */ },
  inputs: [ /* ... */ ],

  expected: {
    contactFrame: 214,
    noIKClamp: true,
    maxFootSlip: 0.03,
  },
}
```

Then replay the same test under:

```text
60 Hz
90 Hz
120 Hz
144 Hz
variable/jittering frame schedule
one synthetic long frame
```

because a 120 Hz fixed simulation can still be presented differently at different display cadences.

**Do not make pixel equality the primary pass/fail.**

Post-processing, antialiasing, GPU differences and browser changes make exact visual diffs fragile.

An approval baseline should contain three layers:

```text
semantic trace
    contact frame
    phases
    clamp state
    positions
    velocities

visual evidence
    contact sheets
    short replay video

optional pixel comparison
    advisory / tolerant
```

Human taste remains authoritative.

The metrics exist to explain changes, not to turn animation into a spreadsheet.

**Motion Probe.**

A debug-only probe should have near-zero allocation after initialization:

```js
const MotionProbe = {
  enabled: false,

  sample(frame) {
    if (!this.enabled) return;

    const solved = frame.solved;
    const tipFinal = projectPx(
      solved.tip,
      frame.finalCamera,
      frame.width,
      frame.height,
      TMP
    );

    const tipReference = projectPx(
      solved.tip,
      frame.referenceCamera,
      frame.width,
      frame.height,
      TMP2
    );

    Trace.write({
      simFrame: frame.simFrame,
      simT: frame.simT,
      visualPhase: frame.visualPhase,

      tipX: solved.tip.x,
      tipY: solved.tip.y,
      tipZ: solved.tip.z,

      finalPxX: tipFinal.x,
      finalPxY: tipFinal.y,

      refPxX: tipReference.x,
      refPxY: tipReference.y,

      handClamp: solved.arm.clamped,
      reachRatio: solved.arm.reachRatio,

      simRootX: frame.simRoot.x,
      renderRootX: frame.renderRoot.x,
      // ...
    });
  },
};
```

Use preallocated arrays/ring buffers rather than `.clone()` and object creation in the actual implementation.

The output should support visualizations like this.

**Blade-tip velocity profile**

```text
Blade-tip screen speed
px/s

4800 ┤                         ╭╮
4200 ┤                        ╭╯╰╮   ← peak
3600 ┤                       ╭╯  ╰╮
3000 ┤                     ╭─╯    ╰╮
2400 ┤                   ╭─╯       │
1800 ┤              ╭────╯         ╰╮
1200 ┤       ╭──────╯                ╰──╮
 600 ┤───────╯                          ╰────
   0 ┼────────────────────────────────────────
      ANTICIPATE   COMMIT     │       RECOVER
                              │
                           CONTACT

      peak → contact offset: -24 ms
```

That final line may be more valuable than the chart.

Claude can compare:

```text
candidate A: peak -91 ms before contact
candidate B: peak -24 ms
candidate C: peak +14 ms
```

and then judge the videos.

**Screen-space displacement heatmap**

A simple debugger can accumulate the blade's occupancy or displacement magnitude into a low-resolution screen grid:

```text
┌───────────────────────────────────────────────────┐
│                                                   │
│             ·░░                                   │
│               ░▒▒                                 │
│                  ▒▓▓                              │
│                     ▓███                          │
│                         ██▓▒░·                    │
│                              · player             │
│                                                   │
└───────────────────────────────────────────────────┘

· low occupancy / speed
░
▒
▓
█ high occupancy / speed
```

Produce two:

```text
REFERENCE CAMERA           FINAL CAMERA
```

If the reference image contains a huge arc and the final camera image collapses it into a tiny patch, camera motion is consuming the attack's perceived travel.

**Contact sheet**

```text
                -6f            -3f          CONTACT          +2f           +6f
           ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐
Gameplay   │    /      │  │     /     │  │     X     │  │      \    │  │       \   │
camera     │   o       │  │    o      │  │    o O    │  │     o O   │  │      o    │
           └───────────┘  └───────────┘  └───────────┘  └───────────┘  └───────────┘

           ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐
Side       │           │  │           │  │ hand ○→●  │  │           │  │           │
+ IK       │           │  │           │  │ clamp .04 │  │           │  │           │
           └───────────┘  └───────────┘  └───────────┘  └───────────┘  └───────────┘

           ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐
Flat       │ silhouette│  │ silhouette│  │ silhouette│  │ silhouette│  │ silhouette│
           └───────────┘  └───────────┘  └───────────┘  └───────────┘  └───────────┘
```

Every important action should eventually have one.

**Animation linter.** This is where Claude stops making invisible mistakes.

Recommended rules:

| Rule | What it detects | Default treatment |
|---|---|---|
| `IK_CLAMP` | Requested hand/foot target unreachable | Warning/error unless whitelisted |
| `IK_NEAR_LIMIT` | Limb nearly straight | Informational |
| `IK_POLE_DEGENERATE` | Unstable bend plane | Warning |
| `GROUND_PENETRATION` | Foot/body below intended surface | Warning |
| `FOOT_SLIP` | Planted foot moving in world space | Warning |
| `ANGLE_WRAP` | Angular channel crosses >180° without explicit spin intent | Warning |
| `CONTACT_UNMARKED` | Attack has gameplay active window but no explicit visual contact marker | Error for new clips |
| `CONTACT_OUTSIDE_ACTIVE` | Visual contact wildly separated from gameplay contact | Error/warning |
| `VELOCITY_POP` | Large solved-joint velocity discontinuity across ordinary key | Warning |
| `PEAK_TOO_EARLY` | Peak trajectory speed far before contact | Diagnostic, not automatic failure |
| `RENDER_ROOT_EXCESS` | Render body departs from sim body beyond action's truth budget | Warning |
| `MISSING_RECOVERY` | No explicit recovery/settle phase | Informational |
| `EVENT_ORDER` | trail-off before contact, recover before contact, etc. | Error |
| `NONMONOTONIC_MATCH_CURVE` | Distance-matching curve reverses unexpectedly | Error in a matching window |

Do not automatically fail artistic metrics such as:

```text
peak speed timing
amount of anticipation
screen displacement
overshoot
```

Those should generate observations, not taste judgments.

**Parameter sweeps** are one of the highest-leverage AI workflows.

Instead of Claude deciding:

```js
anticipation = 0.13;
```

test:

```text
A  80 ms
B 110 ms
C 140 ms
D 170 ms
```

Instead of guessing smear stretch:

```text
A 1.15×
B 1.35×
C 1.60×
D 1.90×
```

Render all four from the same deterministic replay.

This converts a language model's weakness—poor intuitive access to visual constants—into an advantage: it can cheaply automate variants.

The same technique applies to:

```text
chain strength
render-root lag
camera kick
FOV kick
pose-hold frames
recovery spring half-life
warp budget
trail lifetime
enemy reaction delay
```

**Approval baselines** should protect the user's strongest project rule: do not casually regress approved feel.

Canonical scenarios might include:

```text
light parry
heavy parry
Wall chain
dash-slash
launcher → aerial string
wall-run transition
grapple catch
grapple spin
Thunderclap
Wheel
Flame Dance
mercy kill
100+ Wall sequence
co-op simultaneous action
```

When Claude changes camera, rig, time, rendering or Action Director code, run the relevant baselines automatically.

CS-046's proposed animation → reaction → hit-stop → camera → VFX → audio → music toggles should be implemented directly into this lab. fileciteturn19file0L2-L2

Then a complaint like:

> “Dash slash doesn't hit hard anymore.”

can be diagnosed by replaying:

```text
animation only
+ enemy reaction
+ hit-stop
+ camera
+ VFX
+ audio
+ music
```

until the lost layer is obvious.

**Claude's pre-edit checklist**

Before changing an animation, Claude should run this sequence:

1. **Reproduce the complaint with a canonical replay.**
2. **Capture the current contact sheet and trace.**
3. **Classify the problem:** pose, trajectory, timing, contact, transition, camera, VFX, audio or latency.
4. **Check semantic markers.** Never infer contact from an easing curve when a marker can state it.
5. **Run constraint linting:** reach/clamp, pole stability, ground penetration, foot slip and angle-wrap.
6. **Measure solved trajectories**, not merely authored pose channels.
7. **Measure screen-space movement with both reference and final cameras.**
8. **Compare blade-speed peak with contact.**
9. **Inspect sim-root versus render-root divergence.**
10. **Check Action Director event ordering.**
11. **A/B presentation layers one at a time.**
12. **Sweep parameters rather than guessing a single magic value.**
13. **Replay at relevant display cadences and one jank case.**
14. **Compare against approved baselines.**
15. **Only after diagnosis should code change.**

The forbidden workflow is:

```text
“looks weak”
    ↓
change duration
    ↓
change easing
    ↓
add particles
    ↓
add shake
    ↓
hope
```

## Three.js, WebGPU, browser performance and latency

The motion architecture should be **renderer-backend neutral**.

Counterstance currently uses Three.js r170 with a custom WebGL-oriented renderer/post stack. Current Three.js documentation describes a significantly evolved `WebGPURenderer`, TSL/node-material workflow and new post-processing architecture. WebGPURenderer can target WebGPU and fall back to WebGL2, but current Three documentation also notes migration incompatibilities with classic `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile()` and the traditional `EffectComposer` approach. citeturn18search9

Therefore:

> **Do not combine the animation/presentation architecture rewrite with a WebGPU migration.**

Those are two separate risk surfaces.

First build:

```text
MotionProbe
markers
constraints
presentation state
render rig API
```

behind plain JavaScript interfaces.

Then, in a separate renderer project, evaluate migration from r170 to a current Three version and TSL/WebGPU.

Bruno Simon's current portfolio demonstrates the upside of this newer stack: he publicly identifies TSL as the abstraction enabling his work to target both WebGPU and WebGL, and his current portfolio exposes WebGPU as the performance renderer option. citeturn12view0turn11search12

But his project was built around that stack. Counterstance has existing custom shaders and post-processing that would have to be ported deliberately. Current Three documentation explicitly warns that the WebGPU renderer is still evolving and that WebGLRenderer can remain preferable for some workloads/features. citeturn18search9

**Continuous character skinning.**

The likely Counterstance path should be:

```text
current procedural pose channels
          ↓
solveRig()
          ↓
joint transforms
          ↓
Three.Bone transforms
          ↓
THREE.Skeleton
          ↓
THREE.SkinnedMesh
```

Three's `Skeleton` already maintains bone matrices and can expose them through a bone texture for shader skinning. citeturn18search1

This preserves:

```text
Claude says where the hand/blade/feet should be
```

rather than forcing Claude to author Euler rotations for dozens of bones.

One important consequence of extreme procedural deformation is **bounds**. Three's `SkinnedMesh` documentation notes that animated bounding volumes require attention as the mesh deforms. citeturn18search2

Counterstance's future:

```text
3× weapon stretches
large torso offsets
smear geometry
render-root departures
```

could put visible geometry outside conservative bounds.

Therefore profile and choose deliberately between:

```text
conservative precomputed bounds
manual bounds updates
special hero culling policy
separate smear meshes with their own bounds
```

Do not discover this later when a sword disappears at the edge of the camera during a Counter.

**Compute skinning.** WebGPU exposes compute passes and storage buffers, and modern Three.js exposes storage-buffer abstractions intended for GPU computation; Three also has current examples involving WebGPU animation/instance data. citeturn17search2turn18search0turn18search19

That does **not** mean Counterstance needs compute skinning.

For:

```text
Vee
Clyde
a handful of enemies
```

CPU pose solving plus ordinary GPU vertex skinning is likely the simpler architecture until profiling proves otherwise.

WebGPU compute becomes more attractive when scale changes:

```text
hundreds/thousands of animated instances
large GPU particle systems
cloth/rope fields
trail history
procedural debris
crowd animation
```

Do not solve hypothetical scale.

**Animation LOD.** Unreal's animation optimization tooling uses update-rate reduction and significance/budget systems so distant or less important characters consume less animation CPU; its Animation Budget Allocator adjusts skeletal update behavior according to significance within a defined budget. citeturn20search0turn20search14

Counterstance should eventually do the same conceptually, but with **combat salience**, not merely distance.

```text
LOCAL HERO
full solve
full IK
all presentation layers
full secondary motion

CURRENT PARRY THREAT
full animation
full telegraph fidelity
full contact solve

VISIBLE BACKGROUND ENEMY
lower secondary-motion rate
optional lower IK rate
interpolate visual pose

DISTANT / NONTHREATENING
coarse visual updates
no cloth correction
no expensive foot IK

OFFSCREEN
gameplay simulation as necessary
minimal/no render animation
```

Never animation-LOD an enemy's actual gameplay telegraph merely because it is far away if that enemy can currently threaten the player.

And do not update the local hero combat pose at 30 Hz while trying to make a 120 Hz action game look precise.

**Input-to-photon thinking.**

This is disproportionately important for Counterstance because its signature mechanic asks the player to visually perceive an attack and answer it at the correct moment.

The browser input path conceptually is:

```text
hardware
   ↓
OS/browser
   ↓
Keyboard/Pointer/Gamepad API
   ↓
Counterstance input buffer
   ↓
next fixed simulation step
   ↓
parry accepted
   ↓
presentation event
   ↓
renderer submission
   ↓
browser compositor
   ↓
display
```

The W3C Gamepad specification exposes timestamps for updated gamepad state and recommends polling gamepad state in synchronization with animation-frame processing, close to the point where the application will consume it. Counterstance already polls the pad at the beginning of its render-frame loop, before stepping simulation. citeturn17search0 fileciteturn14file0L2-L2

Instrument the full software-visible path:

```js
{
  hardwareTimestamp,    // where API exposes it
  jsReceivedAt,
  simConsumedFrame,
  gameplayAcceptedAt,
  presentationEmittedAt,
  renderFrame,
  rafTimestamp,
}
```

For DOM input, the W3C Event Timing API can expose input delay and processing/presentation-related timing around eligible input events. It should **not** be described as a literal physical input-to-photon measurement; it measures browser-visible event and presentation timing, not the panel's actual emitted light. citeturn17search1

True end-to-end measurement requires external measurement such as high-speed camera or dedicated latency hardware.

At a 120 Hz simulation rate, the fixed step itself is about:

```text
1000 / 120 = 8.33 ms
```

so in ordinary operation an input arriving just after one simulation step may wait nearly one tick before the next authoritative simulation opportunity. That is only one component of total latency.

**Audio needs its own timeline.**

The Web Audio specification exposes `baseLatency` for the audio graph and `outputLatency` as the user agent's estimate of audio output latency. citeturn17search5

Record them.

A hit event should therefore be diagnosable as:

```text
SIM CONTACT      1842.000 ms
VISUAL SUBMIT    1844.700 ms
AUDIO SCHEDULE   1842.300 ms
baseLatency          4.x ms
outputLatency       xx.x ms
```

Do not assume:

```js
Sound.hit();
FX.hit();
```

executed on the same JavaScript call stack means sound and image are perceived simultaneously.

CS-056's planned audio-latency calibration is therefore a legitimate part of *combat feel*, not merely an audio settings feature. fileciteturn19file0L2-L2

## Implementation order and prioritized source map

The correct next step is not “build everything in this document.”

The correct step is to build the **diagnostic substrate that makes every subsequent technique safer**.

**Foundation pass — give Claude eyes**

Add:

```text
explicit markers
motion metadata
IK requested-vs-solved diagnostics
angle-wrap linting
foot/contact linting
MotionProbe trace
fixed cameras
flat silhouette view
blade/hand trajectories
screen-space metrics
contact-sheet generator
seeded presentation replay
```

This primarily advances CS-045 and makes every animation task after it cheaper.

**Presentation-state pass — create the legal place to cheat**

Implement:

```text
SimPose / SimRoot
        ↓
PresentationPose / PresentationRoot
        ↓
RenderPose
```

Do not yet rewrite existing animations.

First reproduce today's rendering through the new layer with zero visible difference.

Then prototype CS-044 on only:

```text
dash-slash
one Thunderclap leg
grapple spin
```

exactly as the current roadmap proposes. fileciteturn19file0L2-L2

**Temporal pass — fix motion rather than pictures**

Introduce:

```text
visual-phase remapping
action-specific chain profiles
selective render interpolation
inertialized mode transitions
contact invariants
```

Use the motion lab to prove which actually improves each move.

**Spatial adaptation pass**

Add targeted implementations of:

```text
distance-matched landing
distance-matched locomotion stop
wall-run cadence by distance
bounded parry blade-contact correction
grapple catch warping
dash-strike warp experiment
```

Do not create a universal magical `warpEverythingToTarget()` helper.

Each action must define its truth budget and allowable correction.

**Character-body pass**

When CS-006 begins:

```text
retain semantic pose channels
retain procedural solve
replace segmented body with continuous skinned body
map joint solve → Bone transforms
keep hitboxes separate
preserve render-only deformation layer
```

Use real animation assets only where they outperform procedural authoring—ordinary idle/social/locomotion motion is a plausible candidate. Do not surrender signature combat to a generic clip library merely because a continuous skeleton exists.

**WebGPU pass — only after profiling and renderer planning**

Evaluate current Three.js/TSL/WebGPU as its own modernization effort. Current Three's WebGPU renderer, node materials and post stack are sufficiently different from the r170/custom-post architecture that renderer migration deserves independent tests and visual baselines. citeturn18search9

The initial WebGPU business case should be measured in:

```text
GPU frame time
draw-call pressure
particle scale
shader cost
CPU animation cost
resource bandwidth
mobile thermals
```

not in “WebGPU is newer.”

### Prioritized sources for Claude

| Priority | Read this for | Primary source |
|---|---|---|
| **Essential** | Counterstance's non-negotiable rules and current architecture | `AGENTS.md` at the target snapshot. fileciteturn2file0L2-L2 |
| **Essential** | The planned Action Director, sim/render split and debugger | `BOARD.md`, especially CS-043–048. fileciteturn18file0L2-L2 fileciteturn19file0L2-L2 |
| **Essential** | Exact current animator, channel delays, semantic-`snap` coupling | `js/rig.js`. fileciteturn20file0L2-L2 |
| **Essential** | Silent IK reach projection | Current `ik3()`. fileciteturn8file0L2-L13 |
| **Essential** | Current fixed-step/real-frame relationship | `js/game.js`. fileciteturn15file0L2-L2 fileciteturn16file0L2-L2 |
| **High** | Distance matching | Epic's Distance Matching documentation. citeturn23search0turn23search4 |
| **High** | Pose and stride warping | Epic Pose Warping. citeturn23search6 |
| **High** | General motion warping | Epic locomotion overview and *Gears of War 4* motion-warping GDC material. citeturn23search7turn21search15 |
| **High** | Inertialization | *Gears of War* inertialization talk. citeturn10search1 |
| **High** | Practical springs / velocity continuity | Daniel Holden's *Spring-It-On*. citeturn19search0 |
| **High** | Debug-view design | Holden's BVH motion viewer discussion. citeturn19search1 |
| **High** | Semantic markers and debugging | Epic Animation Notifies, Sync Markers and Animation Insights. citeturn15search0turn15search2 |
| **High** | Purposeful 3D cheating for 2D-style silhouette | Arc System Works' *Guilty Gear Xrd* / *Strive* material. citeturn22search2turn22search9 |
| **Medium** | Motion-matching concepts | Ubisoft *For Honor*, Naughty Dog *TLOU II*, Epic's current pose-search docs. citeturn21search0turn10search0turn23search9 |
| **Medium** | Staged game loop and physical/visual separation | Bruno Simon's open portfolio architecture. citeturn13view0turn11search1 |
| **Medium** | Three.js skeletal implementation | `SkinnedMesh`, `Skeleton`, `SkeletonHelper`. citeturn18search2turn18search1turn18search8 |
| **Medium** | Animation significance/LOD | Unreal animation optimization and budget allocator. citeturn20search0turn20search14 |
| **Medium** | Input timing | W3C Gamepad and Event Timing specifications. citeturn17search0turn17search1 |
| **Medium** | Audio timing | W3C Web Audio specification. citeturn17search5 |
| **Later** | Three.js WebGPU/TSL migration | Current official Three.js WebGPU migration material. citeturn18search9 |
| **Later** | Compute/storage-buffer capabilities | WebGPU specification and Three.js storage-buffer facilities. citeturn17search2turn18search0 |

The distilled operating rules for Claude should be kept close to the animation code:

```text
COUNTERSTANCE MOTION RULES

1. Simulation says WHAT happened.
   Presentation says HOW it should be perceived.

2. Never make gameplay collision depend on render-only animation.

3. Never infer a semantic event from an easing mode when it can be explicit.

4. Never silently accept an IK correction in authoring/debug mode.
   Requested pose and solved pose are different data.

5. Do not diagnose animation from key poses alone.
   Inspect trajectory, velocity, acceleration, contact and screen-space motion.

6. Measure after the final camera as well as before it.
   The player experiences pixels, not metres.

7. Preserve hard events.
   Do not interpolate away parry snaps, hit-stop, teleports or designed pose holds.

8. Use distance matching for distance problems.
   Use IK for endpoint problems.
   Use warping for bounded spatial mismatch.
   Use inertialization for transition continuity.
   Use authored motion for silhouette and taste.
   Do not use one technique for every problem.

9. Springs are secondary-motion tools, not a universal animation system.

10. Make kinetic-chain timing action-specific.
    Human sequencing is a style vocabulary, not a mandatory law.

11. Never let visual warping falsify a hostile telegraph.

12. Co-op presentation may lie locally.
    Shared simulation may not.

13. Stronger impact does not mean more particles.
    Control saliency, timing, direction and subtraction.

14. Before editing:
    reproduce → measure → classify → lint → A/B → sweep → compare baseline.

15. Human judgment owns taste.
    Metrics explain why something changed; they do not decide whether it is beautiful.
```

The central opportunity is that Counterstance is already unusually well positioned to exploit these ideas. Its gameplay collision is independent of the art rig; its animation is already semantic rather than bone-centric; it has fixed-step simulation; it has a fake-clock harness and contact-sheet infrastructure; it already intends to separate simulation and rendering; and its visual direction explicitly values perceived speed over literal physical continuity. fileciteturn20file0L2-L2 fileciteturn19file0L2-L2

So the goal should not be to turn Counterstance into a miniature Unreal Engine.

It should be to selectively import the **few decades-old ideas that remove entire categories of mistakes**, while preserving what makes the game's architecture unusually useful for AI-directed stylized animation.

The most important upgrade is therefore not a new shader, animation library or WebGPU system.

It is this:

> **Make the motion legible to Claude before asking Claude to make the motion better.**