# CounterStance Movement Design Doc

## Nier: Automata Grounded Combat Movement + Apex-Inspired Slide System

Version: 1.0  
Scope: current CounterStance humanoid locomotion only  
Target engine: Unity 6.4  
Implementation target: existing `ThirdPersonController`-style CharacterController motor  
Primary references: Nier: Automata for walk/run/jump/dodge/double-jump feel; Apex Legends for crouch/slide/downhill slide/slide-on-drop behavior.

---

## 1. Core Direction

CounterStance should **not** feel like Apex as a whole. Apex movement is too shooter-like, too momentum-stacking, and too fully camera-driven for this game. The new goal is:

> A fast, stylish, third-person action combat movement system primarily grounded in **Nier: Automata**, with **Apex-style crouch/slide traversal** layered on top.

That means the character should feel like an agile combat android/swordsman first, not like a Source-engine movement-shooter character. Walking, running, jumping, double-jumping, and dashing should feel authored, readable, deliberate, and responsive. Sliding should add speed expression and slope interaction, but it should not dominate the whole movement identity.

The player fantasy is:

> “I am controlling a fast combat character with committed evasive movement and stylish traversal, not a floaty capsule with infinite air steering.”

---

## 2. Sources and Design Anchors

Publicly available Nier: Automata descriptions identify it as an action RPG / hack-and-slash game with real-time action combat, evasive movement, timing-based evade rewards, and platforming sections requiring jumps. This gives us the correct design family: third-person action combat movement, not FPS traversal.

Publicly available Apex descriptions specifically call out Titanfall-derived traversal features such as climbing, sliding down inclined surfaces, and moving quickly through the map. CounterStance should borrow the slide/crouch part of that identity only.

Unity `CharacterController.Move` receives an explicit movement delta and does not apply gravity automatically. Therefore the motor should own horizontal velocity, vertical velocity, gravity, dash impulses, slide velocity, and all state transitions explicitly.

This document is not claiming exact private Respawn or PlatinumGames implementation details. It is a CounterStance implementation spec built from observable design behavior and the current project direction.

---

## 3. Current Project Assumption

The project already has a humanoid character and the following animated sequences either working or mostly working:

- Walk
- Run
- Jump
- Double jump
- Slide

The problem is not “make movement from scratch.” The problem is to make the existing movement feel more like a polished third-person action game: smoother, more intentional, more responsive, less floaty, and less uncontrolled.

The new implementation should keep the useful current architecture:

- One final `CharacterController.Move(...)` call per frame.
- A world-space horizontal velocity vector.
- A separate vertical velocity scalar.
- Ground probing independent from `CharacterController.isGrounded` if needed.
- Animator driven by movement state and speed, not the other way around.

But it should re-scope the movement model away from “Apex locomotion clone” and toward “Nier base + Apex slide.”

---

## 4. Non-Goals

Do not implement these yet:

- Wall running
- Wall bouncing
- Mantling
- Grappling
- Pathfinder/Octane-style velocity tech
- Tap-strafing
- Supergliding
- Bunny hopping
- Combat hitboxes
- Perfect dodge / invulnerability frames
- Pod attacks
- Attack cancels
- Animation-driven combo movement

Dash may later connect to combat i-frames or perfect evade, but in this movement pass dash is only a committed movement action.

---

## 5. Movement Pillars

### 5.1 Grounded Combat First

The base locomotion must feel like a third-person melee action game. The character should be quick, but their body should still appear to have weight. Direction changes should be responsive in normal locomotion, but committed actions should lock the character into the chosen direction.

Normal walking/running can steer freely. Dash and slide cannot.

### 5.2 Dash Is a Hard Commit

Dash is not a generic boost. Dash is a short authored burst in one direction. Once started, it cannot be cancelled by movement input, slide input, jump input, or another dash.

Dash begins from the direction chosen at input time, then finishes. During dash, movement input may be stored for what happens after the dash, but it must not alter dash direction.

### 5.3 Slide Is a Commit, But Not as Hard as Dash

Slide commits the character to the slide direction, but unlike dash, slide is allowed to be cancelled. This makes slide useful but not oppressive.

Slide can be cancelled by:

- Jump
- Dash
- Releasing/pressing crouch depending on chosen input mode
- Opposite movement input braking it down below cancel speed
- Running out of speed
- Leaving ground for too long

### 5.4 No Full Rotation Control During Committed Actions

This is critical.

When the player dashes or slides, they commit to a direction. During that action:

- The character cannot freely rotate toward the camera.
- The player cannot strafe sideways out of the state.
- Opposite input can slow the action down if the state allows braking.
- Lateral input should either be ignored or queued for after the state.
- The camera may still rotate freely, but the character body and velocity should not instantly follow it.

This is what keeps the system believable and readable.

### 5.5 Animation Is Visual; Code Owns Gameplay Translation

Do not let raw root motion be the authority for gameplay displacement unless explicitly converted into controlled motor curves.

The movement motor should determine:

- Actual dash distance
- Actual slide speed
- Actual jump height
- Actual double-jump impulse
- Actual landing behavior

The Animator should display the corresponding animation. If an animation contains root motion, either disable root motion or read it only as a reference curve, not as uncontrolled displacement.

---

## 6. Input Map

Required inputs:

```text
Move      Vector2  left stick / WASD
Look      Vector2  mouse / right stick
Sprint    held     run modifier
Jump      press    jump / double jump / slide jump
Dash      press    ground dash or air dash
Crouch    held or toggle, project choice
Slide     derived from Crouch + speed/state
```

Recommended mapping:

```text
WASD / left stick      Move
Shift / left stick L3  Sprint
Space / South button   Jump
Ctrl / Circle/B        Dash or Dodge
C / stick press        Crouch / Slide
Mouse / right stick    Camera
```

Input should be sampled as both held values and one-frame edges. Do not rely on a bool staying true forever after `PlayerInput` sends a press event.

Required input buffers:

```text
JumpBufferTime       0.12s
DashBufferTime       0.10s
SlideBufferTime      0.18s
CoyoteTime           0.10s
```

Why: third-person action movement feels bad when the player presses jump or dash a few frames early and nothing happens. Nier-style responsiveness comes partly from accepting intent slightly before the perfect frame.

---

## 7. High-Level State Machine

Use a real movement state enum. Do not let every feature be a loose boolean fighting every other boolean.

```csharp
public enum MovementMode
{
    Grounded,
    Jumping,
    Falling,
    DoubleJumping,
    GroundDash,
    AirDash,
    Sliding,
    Crouching
}
```

Optional helper classification:

```csharp
public bool IsCommitted => Mode is GroundDash or AirDash or DoubleJumping or Sliding;
public bool IsDashCommitted => Mode is GroundDash or AirDash;
public bool CanFreelySteer => Mode is Grounded or Jumping or Falling;
public bool CanFreelyRotate => Mode is Grounded or Jumping or Falling;
```

State priority per frame:

```text
1. Read input edges and held input.
2. Update ground probe and slope normal.
3. Update timers and buffers.
4. If currently in hard-commit dash, update dash and ignore new transitions.
5. If currently in double-jump flip lock, update it with limited control.
6. If sliding, process slide cancels and slide velocity.
7. If free state, resolve buffered jump/dash/slide transitions.
8. Apply normal ground/air movement if still free.
9. Apply gravity.
10. Apply one CharacterController.Move call.
11. Update animation parameters.
```

Dash has the highest lock priority. Slide has lower priority because it can cancel into jump, sprint, or dash.

---

## 8. Movement Modes

## 8.1 Grounded Walk / Run

### Purpose

This is the default Nier-style exploration/combat locomotion. It should be responsive and clean but not frictionless.

### Behavior

When grounded and not in dash/slide/crouch:

- Movement is camera-relative.
- Character rotates toward intended movement direction.
- Walk/run uses acceleration and deceleration, not instant velocity snapping.
- Sprint controls target run speed.
- No extra Apex-style momentum should persist forever after landing.

### Recommended values

```csharp
WalkSpeed = 2.4f;
RunSpeed = 5.8f;
GroundAcceleration = 35f;
GroundDeceleration = 45f;
GroundTurnSpeed = 900f; // degrees/sec
NoInputBrake = 50f;
```

These are starting points, not final truth. Tune against scene scale and animation stride.

### Direction logic

```text
If move input exists:
    desired direction = camera-relative move vector
    desired speed = sprint held ? RunSpeed : WalkSpeed
Else:
    desired direction = previous horizontal direction
    desired speed = 0
```

### Rotation logic

In normal grounded movement only, the character may rotate freely toward input direction.

```csharp
RotateToward(desiredDirection, GroundTurnSpeed * deltaTime);
```

Do not snap rotation except on dash start if the dash direction is different from current facing.

### Momentum rule

Grounded walk/run should not preserve huge slide or air momentum unless explicitly exiting from slide into sprint. Normal landing should clamp excess horizontal speed down toward run speed quickly.

---

## 8.2 Ground Dash

### Purpose

Nier-style hard-commit dodge/dash on the ground.

This is not an Apex boost and not a free steering burst. It is an authored action.

### Entry

Ground dash starts when:

```text
Dash pressed
AND grounded
AND not currently in GroundDash/AirDash
AND dash cooldown is ready
```

Special case:

```text
If Dash is pressed while Sliding:
    cancel Sliding immediately
    begin GroundDash immediately
```

This matches your requested rule: no dash while sliding; dash input cancels slide and performs a grounded dash instead.

### Direction selection

At the exact input frame:

```text
If move input magnitude >= 0.2:
    dash direction = camera-relative move direction
Else:
    dash direction = character forward
```

Then lock that direction for the entire dash.

This gives the player intentional directional dodge control without letting them steer mid-dash.

### Movement

Recommended values:

```csharp
GroundDashDuration = 0.22f;
GroundDashSpeed = 15f;
GroundDashDistanceApprox = 3.3f;
GroundDashCooldown = 0.35f;
GroundDashGravityScale = 1.0f;
DashRotationSnapSpeed = 9999f; // snap/facing commit at start
```

Use a speed curve, not a flat speed, so the dash feels authored:

```text
0.00 normalized time: 0.60 speed
0.10 normalized time: 1.00 speed
0.65 normalized time: 0.90 speed
1.00 normalized time: 0.00 speed
```

### Control lock

During ground dash:

- Ignore lateral movement input.
- Ignore opposite movement input.
- Ignore jump unless you later explicitly want dash-jump tech.
- Ignore slide/crouch.
- Ignore new dash input.
- Keep camera free.
- Keep character facing dash direction.

Dash cannot be cancelled.

### Exit

When dash timer ends:

```text
If grounded:
    transition to Grounded
    set horizontal velocity based on held input:
        if input held: min(current carried dash exit speed, RunSpeed) toward input
        else: decelerate to zero quickly
If no longer grounded:
    transition to Falling
```

Dash should not leave the player gliding at full dash speed after it ends.

### Animation

Animation state: `GroundDash` / `DodgeForward` / directional variants if available.

Animator rules:

```text
CrossFade to dash in 0.03-0.05s.
Dash animation should be allowed to finish.
Movement lock duration should match the active dash movement curve, not necessarily full clip length.
```

---

## 8.3 Air Dash

### Purpose

Nier-style aerial evade. It should be stylish and responsive, but less grounded than ground dash and less abusable than Apex air momentum.

### Entry

Air dash starts when:

```text
Dash pressed
AND airborne
AND air dash not used since last grounded
AND not currently in hard-commit action
```

Optional: allow air dash after double jump, but only once total per airtime.

Recommended:

```csharp
AirDashUsesPerAirborne = 1;
```

### Direction selection

Same as ground dash:

```text
If move input magnitude >= 0.2:
    air dash direction = camera-relative move direction
Else:
    air dash direction = character forward
```

Lock direction for the dash duration.

### Movement

Recommended values:

```csharp
AirDashDuration = 0.20f;
AirDashSpeed = 13f;
AirDashDistanceApprox = 2.6f;
AirDashCooldown = 0.35f;
AirDashGravityScaleDuringDash = 0.35f;
AirDashVerticalDamping = 0.25f;
```

On entry:

```text
Preserve vertical velocity if falling slowly.
If falling fast, damp downward velocity so dash feels like an air dodge, not like a rock.
Do not give a large upward boost.
```

Suggested:

```csharp
if (verticalVelocity < -6f)
    verticalVelocity = -6f;
```

During air dash:

- Move horizontally in locked dash direction.
- Apply reduced gravity.
- Do not allow steering.
- Do not allow jump/double jump unless you intentionally want double-jump-after-airdash ordering.

Recommended ordering:

```text
Jump -> Double Jump -> Air Dash allowed
Jump -> Air Dash -> Double Jump allowed? no for v1
```

For v1, keep it simple:

```text
The player gets one double jump and one air dash per airtime, but AirDash is a hard commit and cannot be cancelled into DoubleJump mid-dash.
```

After air dash ends, transition to Falling with normal air control.

---

## 8.4 Jump

### Purpose

Clean Nier-style platforming jump that works during combat and traversal.

### Entry

Jump starts when:

```text
Jump pressed or buffered
AND grounded or within coyote time
AND not in hard dash
```

Special slide case:

```text
If Jump is pressed while Sliding:
    cancel slide
    perform slide jump
```

Slide jump should preserve some slide speed but not turn into Apex bunnyhop tech.

### Movement

Recommended values:

```csharp
JumpHeight = 1.55f;
TimeToApexTarget = 0.42f; // optional derived tuning
Gravity = -22f to -28f depending on desired snappiness
JumpCoyoteTime = 0.10f;
JumpBufferTime = 0.12f;
JumpHorizontalCarry = 1.0f;
NormalLandingExcessSpeedClamp = RunSpeed;
```

Use standard jump velocity:

```csharp
verticalVelocity = Mathf.Sqrt(JumpHeight * -2f * Gravity);
```

### Variable jump height

Optional but recommended:

```text
If jump released early while verticalVelocity > 0:
    verticalVelocity *= 0.55f
```

This makes small hops possible and improves responsiveness.

### Air control after jump

Normal airborne state should allow steering, but not infinite control.

```csharp
AirAcceleration = 18f;
AirTurnSpeed = 420f; // degrees/sec
AirMaxControlSpeed = RunSpeed;
AirDrag = 0.5f;
```

This means:

- You can adjust your landing.
- You cannot instantly reverse high-speed movement in the air.
- Dash and slide commitments still matter.

---

## 8.5 Double Jump

### Purpose

Nier-style second jump that reads as a flip in the character’s facing direction at the moment of input.

The double jump is not just “jump again.” It should have a visual commitment and directional identity.

### Entry

Double jump starts when:

```text
Jump pressed
AND airborne
AND double jump not used since last grounded
AND not currently in GroundDash/AirDash
```

Whether double jump can start during falling immediately after a ledge drop is a design choice. Recommended:

```text
If the player walked off a ledge without pressing jump, they still may double jump once.
```

This feels good in action games and avoids unfair platforming failures.

### Direction selection

This is important based on your observation.

At the input frame:

```text
Double jump flip direction = character forward at the time of input
```

Not camera direction after the input. Not movement input after the input. The flip direction is chosen once, based on where the body is facing.

Optional refinement:

```text
If move input is held and not opposite to character forward, rotate slightly toward input before starting flip.
Max pre-flip correction: 35 degrees.
```

But for v1, keep it simple and readable:

```text
Use current character forward.
```

### Movement

Recommended values:

```csharp
DoubleJumpHeight = 1.25f;
DoubleJumpForwardImpulse = 3.5f;
DoubleJumpLockDuration = 0.18f;
DoubleJumpGravityScaleDuringLock = 0.75f;
DoubleJumpPostLockAirControlDelay = 0.05f;
```

On entry:

```csharp
verticalVelocity = Mathf.Sqrt(DoubleJumpHeight * -2f * Gravity);
horizontalVelocity = BlendCurrentToward(facingDirection * max(currentSpeed, DoubleJumpForwardImpulse), 0.65f);
```

During lock window:

- Character plays flip animation.
- Character faces flip direction.
- Horizontal movement is partially locked.
- Input cannot instantly reverse the flip.
- Gravity still applies, but can be slightly reduced for style.

After lock window:

- Transition to Falling.
- Restore normal air control.

### Animation

Animation state: `DoubleJumpFlip`.

Animator rule:

```text
CrossFade quickly into flip.
Do not wait for the entire animation to restore air control.
Use a gameplay lock window shorter than or equal to the strongest visual part of the flip.
```

This keeps it responsive while still readable.

---

## 8.6 Crouch

### Purpose

Crouch exists mostly as the input foundation for Apex-style slide. It may later matter for stealth, low cover, enemy attacks, or camera height.

### Entry

Crouch starts when:

```text
Crouch held/toggled
AND grounded
AND horizontal speed < SlideEntrySpeed
AND not in dash
```

### Behavior

Recommended values:

```csharp
CrouchSpeed = 1.75f;
CrouchEnterTime = 0.12f;
CrouchExitTime = 0.12f;
StandingCapsuleHeight = current controller height;
CrouchCapsuleHeight = 60-70% of standing height;
```

Crouch is not the main fantasy. Keep it simple.

### Exit

Crouch exits when:

```text
Crouch released/toggled off
OR Jump pressed
OR Sprint held and move input exists
OR Dash pressed
```

If sprinting from crouch and current speed rises past slide threshold, do not auto-slide unless the crouch/slide input is pressed again. Avoid accidental slides.

---

## 8.7 Apex-Inspired Slide

### Purpose

Slide gives CounterStance speed expression, slope traversal, and style without turning the whole game into Apex.

The slide should feel physical:

- Fast when entered with speed.
- Faster downhill.
- Slower uphill.
- Directionally committed.
- Cancelable, but not freely steerable.

### Entry

Slide starts when:

```text
Crouch/Slide pressed or held
AND grounded
AND horizontal speed >= SlideMinEntrySpeed
AND not in dash
```

Slide can also start from air landing:

```text
Crouch/Slide pressed or held while airborne
AND player lands within SlideBufferTime
AND horizontal speed >= SlideMinEntrySpeedOnLanding
```

### Entry from sprint

Normal sprint slide:

```text
Player is running
Player presses crouch/slide
Enter slide in current horizontal velocity direction
```

If horizontal velocity is too low but sprint is held, allow a small floor only if the character had forward input for a minimum time.

Recommended:

```csharp
SlideRequiresRealSpeed = true;
SlideMinEntrySpeed = 5.2f;
SlideEntrySpeedFloor = 6.0f;
SlideEntryBoost = 1.08f;
MaxSlideSpeedFlat = 8.5f;
```

Do not let the player spam slide from standstill to generate free speed.

### Direction lock

At slide entry:

```text
slide direction = current horizontal velocity direction
if velocity is too small, use character forward
```

During slide:

- Character faces slide direction.
- Horizontal velocity remains along slide direction.
- Lateral input is ignored.
- Forward input can reduce friction slightly.
- Opposite input applies extra braking.
- Camera can rotate, but character does not follow camera until slide ends.

This directly satisfies the movement constraint: choosing to slide commits you to a direction.

### Slide movement

Recommended values:

```csharp
SlideMinSpeed = 2.2f;
SlideFrictionFlat = 5.5f;
SlideForwardHoldFrictionMultiplier = 0.80f;
SlideReverseBrake = 18f;
SlideLateralInfluence = 0f;
SlideAirGrace = 0.16f;
SlideCooldown = 0.25f;
SlideCapsuleHeight = 55-65% standing height;
```

### Slope behavior

Use the ground normal and project gravity onto the slope plane.

```csharp
Vector3 gravity = Vector3.up * Gravity;
Vector3 gravityAlongSlope = Vector3.ProjectOnPlane(gravity, groundNormal);
Vector3 gravityHorizontal = new Vector3(gravityAlongSlope.x, 0f, gravityAlongSlope.z);
float slopeAccel = Vector3.Dot(gravityHorizontal, slideDirection);
```

Then:

```text
If slopeAccel > 0:
    accelerate downhill
If slopeAccel < 0:
    decelerate uphill
```

Recommended:

```csharp
SlideDownhillAccelMultiplier = 1.8f;
SlideUphillDecelMultiplier = 3.2f;
SlideMaxDownhillSpeed = 12.5f;
SlideMaxSteepDownhillSpeed = 15.0f;
```

The slide should be faster down slopes, but not become a physics exploit.

### Slide on drop from jump

This is the Apex-inspired part that fits well.

When airborne:

```text
If slide/crouch is pressed or held:
    set slideLandingQueued = true for SlideBufferTime
```

On landing:

```text
If slideLandingQueued
AND horizontal speed >= SlideMinEntrySpeedOnLanding
AND ground angle <= maxSlideGroundAngle:
    enter slide carrying landing horizontal speed
Else:
    clear queue and land normally
```

Recommended:

```csharp
SlideLandingBuffer = 0.22f;
SlideMinEntrySpeedOnLanding = 4.8f;
SlideLandingCarryMultiplier = 1.0f;
SlideLandingHardClamp = 10f on flat ground;
```

If the player jumps, holds slide, and lands moving forward, they should smoothly drop into slide.

### Slide cancelling

Slide can cancel in these ways:

#### Cancel into jump

```text
If Jump pressed during slide:
    exit slide
    perform slide jump
```

Slide jump should preserve some speed:

```csharp
SlideJumpSpeedCarry = 0.85f;
SlideJumpExtraForward = 0.5f;
SlideJumpVerticalMultiplier = 1.0f;
```

Do not allow repeated slide jump chaining to gain infinite speed. Clamp horizontal speed after slide jump.

#### Cancel into dash

This is your explicit rule.

```text
If Dash pressed during slide:
    exit slide immediately
    begin GroundDash
```

Important: the dash direction should follow dash direction selection rules, not slide direction rules.

So if the player is sliding forward but holds left and presses dash:

```text
slide ends
Dash direction = camera-relative left
Ground dash begins and locks left
```

This makes dash an intentional override, not a slide extension.

#### Cancel into sprint

```text
If slide input released OR slide cancel pressed
AND move input exists
AND speed >= RunSpeed * 0.75:
    exit slide into Grounded running
    clamp speed to RunSpeed or slightly above for a tiny carry feel
```

Recommended:

```csharp
SlideToSprintCarryMax = RunSpeed * 1.08f;
SlideToSprintBlendTime = 0.10f;
```

#### Brake cancel by opposite input

Opposite input should not move the character backward during slide. It should only slow the slide.

```text
If dot(inputDirection, slideDirection) < -0.5:
    apply reverse brake
If speed < SlideMinSpeed:
    exit slide
```

---

## 9. Committed Movement Rules

This section is the heart of the system.

### 9.1 Normal Movement

```text
Walk/run/fall: free steering and free rotation.
```

### 9.2 Jump

```text
Jump start: mostly free steering, but no instant 180-degree reversal on first frames.
```

### 9.3 Double Jump

```text
Double jump: direction chosen from character facing at input time.
Brief lock window.
Then return to air control.
```

### 9.4 Ground Dash

```text
Direction chosen at input time.
No steering.
No movement cancellation.
No rotation cancellation.
Hard commit until dash movement window ends.
```

### 9.5 Air Dash

```text
Direction chosen at input time.
No steering.
No cancellation.
Reduced gravity.
Hard commit until dash movement window ends.
```

### 9.6 Slide

```text
Direction chosen at slide entry.
No lateral steering.
Forward input can maintain.
Backward input brakes.
Can cancel into jump/dash/sprint.
Slope affects speed.
```

---

## 10. Transition Matrix

| From | Input | Result |
|---|---|---|
| Grounded | Move | Walk/run toward camera-relative input |
| Grounded | Jump | Jump |
| Grounded | Dash | GroundDash |
| Grounded sprinting | Crouch/Slide | Sliding |
| Grounded slow | Crouch/Slide | Crouching |
| Jumping/Falling | Jump | DoubleJump if available |
| Jumping/Falling | Dash | AirDash if available |
| Jumping/Falling | Crouch/Slide | Queue slide on landing |
| DoubleJumping lock | Any movement | Ignored or buffered until lock ends |
| GroundDash | Any input | Ignored until dash ends |
| AirDash | Any input | Ignored until dash ends |
| Sliding | Jump | Cancel slide into slide jump |
| Sliding | Dash | Cancel slide into GroundDash |
| Sliding | Opposite move | Brake slide, no reverse movement |
| Sliding | Crouch release/cancel | Exit into run if fast enough, else grounded |
| Sliding | Too slow | Exit to grounded/crouch |
| Sliding | Leaves ground > grace | Exit to falling |

---

## 11. Physics and Believability Rules

The system should be stylish, but not cartoon physics.

### 11.1 Global caps

```csharp
MaxNormalHorizontalSpeed = RunSpeed;
MaxDashHorizontalSpeed = GroundDashSpeed;
MaxAirDashHorizontalSpeed = AirDashSpeed;
MaxFlatSlideSpeed = 8.5f;
MaxDownhillSlideSpeed = 12.5f;
AbsoluteHorizontalSpeedCap = 16f;
```

### 11.2 No infinite speed stacking

These should not create permanent speed increases:

- Slide jump into slide jump
- Drop slide into dash into slide
- Slope slide on tiny slopes
- Dash out of slide repeatedly

Dash should be a fixed action. Slide should preserve entry speed but bleed over time. Jump should carry movement but not generate indefinite horizontal velocity.

### 11.3 Ground friction

When grounded and not sliding/dashing:

```text
If current horizontal speed > target speed:
    decelerate quickly toward target speed
```

This prevents the player from skating around upright after landing.

### 11.4 Air control

Air control exists but is limited:

```text
Air input can bend trajectory gradually.
Air input cannot instantly overwrite dash/slide/double-jump commit.
```

### 11.5 Slope handling

Slopes affect slide, but normal run should remain stable.

- Running uphill should slow only slightly unless slope is too steep.
- Sliding downhill should accelerate.
- Sliding uphill should decelerate strongly.
- Sliding sideways across a slope should drift minimally or not at all for v1.

For v1, keep slide direction locked and only adjust speed by slope projection.

---

## 12. Recommended Config Object

Create a `MovementConfig` ScriptableObject or serialized config section.

```csharp
[CreateAssetMenu(menuName = "CounterStance/Movement Config")]
public class MovementConfig : ScriptableObject
{
    [Header("Ground Movement")]
    public float walkSpeed = 2.4f;
    public float runSpeed = 5.8f;
    public float groundAcceleration = 35f;
    public float groundDeceleration = 45f;
    public float groundTurnSpeed = 900f;

    [Header("Air Movement")]
    public float gravity = -24f;
    public float terminalVelocity = -45f;
    public float airAcceleration = 18f;
    public float airTurnSpeed = 420f;
    public float airDrag = 0.5f;

    [Header("Jump")]
    public float jumpHeight = 1.55f;
    public float jumpBufferTime = 0.12f;
    public float coyoteTime = 0.10f;
    public float earlyJumpReleaseMultiplier = 0.55f;

    [Header("Double Jump")]
    public float doubleJumpHeight = 1.25f;
    public float doubleJumpForwardImpulse = 3.5f;
    public float doubleJumpLockDuration = 0.18f;
    public float doubleJumpGravityScale = 0.75f;

    [Header("Dash")]
    public float groundDashDuration = 0.22f;
    public float groundDashSpeed = 15f;
    public float airDashDuration = 0.20f;
    public float airDashSpeed = 13f;
    public float dashCooldown = 0.35f;
    public float airDashGravityScale = 0.35f;
    public float maxDownwardVelocityOnAirDash = -6f;

    [Header("Crouch")]
    public float crouchSpeed = 1.75f;
    public float crouchHeightMultiplier = 0.62f;
    public float crouchTransitionTime = 0.12f;

    [Header("Slide")]
    public float slideMinEntrySpeed = 5.2f;
    public float slideEntrySpeedFloor = 6.0f;
    public float slideEntryBoost = 1.08f;
    public float slideMinSpeed = 2.2f;
    public float slideFrictionFlat = 5.5f;
    public float slideForwardHoldFrictionMultiplier = 0.80f;
    public float slideReverseBrake = 18f;
    public float slideAirGrace = 0.16f;
    public float slideCooldown = 0.25f;
    public float slideLandingBuffer = 0.22f;
    public float slideMinEntrySpeedOnLanding = 4.8f;
    public float slideDownhillAccelMultiplier = 1.8f;
    public float slideUphillDecelMultiplier = 3.2f;
    public float maxFlatSlideSpeed = 8.5f;
    public float maxDownhillSlideSpeed = 12.5f;
    public float slideJumpSpeedCarry = 0.85f;
    public float slideToSprintCarryMaxMultiplier = 1.08f;

    [Header("Safety")]
    public float absoluteHorizontalSpeedCap = 16f;
}
```

---

## 13. Implementation Architecture

Claude should refactor toward clear modules even if kept in one file initially.

### 13.1 Required runtime fields

```csharp
private MovementMode _mode;
private Vector3 _horizontalVelocity;
private float _verticalVelocity;
private Vector3 _groundNormal;
private bool _grounded;
private bool _wasGrounded;

private Vector3 _committedDirection;
private float _commitTimer;
private float _commitDuration;

private bool _doubleJumpUsed;
private bool _airDashUsed;
private float _dashCooldownTimer;
private float _slideCooldownTimer;

private float _jumpBufferTimer;
private float _dashBufferTimer;
private float _slideBufferTimer;
private float _coyoteTimer;
```

### 13.2 Frame update pseudocode

```csharp
void Update()
{
    float dt = Time.deltaTime;

    ReadInputEdgesAndHeldState();
    UpdateGroundProbe();
    UpdateTimers(dt);

    ResolveLandingEvents();

    switch (_mode)
    {
        case MovementMode.GroundDash:
            UpdateDash(dt, groundedDash: true);
            break;

        case MovementMode.AirDash:
            UpdateDash(dt, groundedDash: false);
            break;

        case MovementMode.DoubleJumping:
            UpdateDoubleJumpLock(dt);
            break;

        case MovementMode.Sliding:
            UpdateSliding(dt);
            break;

        case MovementMode.Crouching:
            ResolveCrouchTransitions();
            if (_mode == MovementMode.Crouching)
                UpdateCrouchMovement(dt);
            break;

        default:
            ResolveFreeMovementTransitions();
            if (CanFreelyMove())
                UpdateFreeMovement(dt);
            break;
    }

    ApplyGravity(dt);
    ClampHorizontalSpeed();
    MoveCharacterController(dt);
    UpdateAnimator();

    _wasGrounded = _grounded;
}
```

Important: only call `CharacterController.Move` once.

---

## 14. Transition Resolution Pseudocode

### 14.1 Free movement transitions

```csharp
void ResolveFreeMovementTransitions()
{
    if (TryConsumeGroundJump()) return;
    if (TryConsumeDoubleJump()) return;
    if (TryConsumeDash()) return;
    if (TryConsumeSlideOrCrouch()) return;
}
```

Recommended priority:

```text
Jump > DoubleJump > Dash > Slide/Crouch
```

Exception:

```text
When sliding: Dash and Jump are both valid cancels.
Dash pressed while sliding must cancel into GroundDash.
Jump pressed while sliding must cancel into slide jump.
```

### 14.2 Dash start

```csharp
void BeginGroundDash()
{
    _mode = MovementMode.GroundDash;
    _commitDuration = config.groundDashDuration;
    _commitTimer = 0f;
    _committedDirection = ChooseDashDirection();
    _dashCooldownTimer = config.dashCooldown;

    FaceDirectionImmediate(_committedDirection);
    CrossFade("GroundDash", 0.04f);
}

Vector3 ChooseDashDirection()
{
    if (moveInput.sqrMagnitude >= 0.04f)
        return CameraRelativeMoveDirection();

    return Flatten(transform.forward).normalized;
}
```

### 14.3 Dash update

```csharp
void UpdateDash(float dt, bool groundedDash)
{
    _commitTimer += dt;
    float t = Mathf.Clamp01(_commitTimer / _commitDuration);
    float speed01 = dashSpeedCurve.Evaluate(t);
    float speed = groundedDash ? config.groundDashSpeed : config.airDashSpeed;

    _horizontalVelocity = _committedDirection * speed * speed01;
    FaceDirection(_committedDirection, instantOrVeryFast);

    if (!groundedDash)
    {
        if (_verticalVelocity < config.maxDownwardVelocityOnAirDash)
            _verticalVelocity = config.maxDownwardVelocityOnAirDash;
    }

    if (t >= 1f)
    {
        if (_grounded) _mode = MovementMode.Grounded;
        else _mode = MovementMode.Falling;
    }
}
```

### 14.4 Slide start

```csharp
void BeginSlide(bool fromLanding)
{
    _mode = MovementMode.Sliding;
    _slideCooldownTimer = config.slideCooldown;

    Vector3 flatVelocity = Flatten(_horizontalVelocity);
    if (flatVelocity.magnitude > 0.2f)
        _committedDirection = flatVelocity.normalized;
    else
        _committedDirection = Flatten(transform.forward).normalized;

    float entrySpeed = flatVelocity.magnitude;

    if (!fromLanding)
        entrySpeed = Mathf.Max(entrySpeed * config.slideEntryBoost, config.slideEntrySpeedFloor);

    entrySpeed = Mathf.Min(entrySpeed, config.maxFlatSlideSpeed);
    _horizontalVelocity = _committedDirection * entrySpeed;

    ResizeCapsuleForCrouchSlide();
    FaceDirectionImmediate(_committedDirection);
    SetAnimatorBool("Sliding", true);
}
```

### 14.5 Slide update

```csharp
void UpdateSliding(float dt)
{
    if (DashPressedBuffered())
    {
        EndSlide();
        BeginGroundDash();
        return;
    }

    if (JumpPressedBuffered())
    {
        EndSlide();
        BeginSlideJump();
        return;
    }

    Vector3 inputDir = CameraRelativeMoveDirectionOrZero();
    float inputDot = inputDir == Vector3.zero ? 0f : Vector3.Dot(inputDir, _committedDirection);

    float speed = _horizontalVelocity.magnitude;

    float slopeAccel = CalculateSlopeAccelerationAlong(_committedDirection);
    if (slopeAccel > 0f)
        speed += slopeAccel * config.slideDownhillAccelMultiplier * dt;
    else
        speed += slopeAccel * config.slideUphillDecelMultiplier * dt;

    float friction = config.slideFrictionFlat;
    if (inputDot > 0.5f)
        friction *= config.slideForwardHoldFrictionMultiplier;

    speed -= friction * dt;

    if (inputDot < -0.5f)
        speed -= config.slideReverseBrake * dt;

    float maxSlideSpeed = slopeAccel > 0f ? config.maxDownhillSlideSpeed : config.maxFlatSlideSpeed;
    speed = Mathf.Clamp(speed, 0f, maxSlideSpeed);

    _horizontalVelocity = _committedDirection * speed;
    FaceDirection(_committedDirection, fastButNotCameraDriven);

    if (speed < config.slideMinSpeed)
    {
        EndSlide();
        _mode = _grounded ? MovementMode.Grounded : MovementMode.Falling;
    }
}
```

### 14.6 Slide jump

```csharp
void BeginSlideJump()
{
    _mode = MovementMode.Jumping;

    Vector3 slideVelocity = _horizontalVelocity;
    float carriedSpeed = Mathf.Min(slideVelocity.magnitude * config.slideJumpSpeedCarry,
                                   config.maxFlatSlideSpeed);

    _horizontalVelocity = _committedDirection * carriedSpeed;
    _verticalVelocity = Mathf.Sqrt(config.jumpHeight * -2f * config.gravity);

    SetAnimatorBool("Sliding", false);
    CrossFade("JumpStart", 0.05f);
}
```

---

## 15. Animation Design

### 15.1 Required animator parameters

```text
Speed               float
Grounded            bool
VerticalVelocity    float
MoveInputMagnitude  float
Sliding             bool
Crouching           bool
GroundDash          trigger or state hash
AirDash             trigger or state hash
Jump                trigger/bool
DoubleJump          trigger
FreeFall            bool
```

### 15.2 Recommended animation layers

Base Layer:

```text
Idle/Walk/Run blend tree
JumpStart
FallLoop
Land
DoubleJumpFlip
GroundDash
AirDash
CrouchIdle/CrouchWalk
SlideStart
SlideLoop
SlideEnd
```

### 15.3 Blend rules

Normal locomotion:

```text
Speed drives Idle/Walk/Run blend.
Rotation follows movement direction.
```

Dash:

```text
CrossFade immediately into dash.
Do not let locomotion blend tree override dash until dash movement window ends.
```

Slide:

```text
SlideStart if entering above threshold.
SlideLoop while speed > min.
SlideEnd only if it does not add input delay.
If SlideEnd feels sluggish, skip it and blend directly to run/fall/jump.
```

Double jump:

```text
DoubleJumpFlip begins immediately.
Movement lock only covers the first strong flip frames.
After lock, animation may continue blending while control returns.
```

### 15.4 Root motion policy

Default policy:

```text
Root motion disabled.
Code owns actual displacement.
```

If using root-motion dash/slide animations:

```text
Do not directly apply root motion blindly.
Extract the intended distance curve and reproduce it in motor code.
```

This avoids animation clips causing inconsistent gameplay distances.

---

## 16. Camera and Facing

Normal movement:

```text
Move input is camera-relative.
Character faces movement direction.
```

Dash:

```text
Direction is chosen once from input/camera at dash start.
Character faces dash direction for the entire dash.
Camera may rotate freely, but dash does not follow it.
```

Slide:

```text
Direction is chosen from current velocity at slide start.
Character faces slide direction.
Camera may rotate freely.
Move input cannot rotate character until slide ends.
```

Double jump:

```text
Direction is chosen from character facing at input time.
Character flips along that direction.
Camera may rotate freely, but flip direction does not change.
```

This keeps control readable and prevents the “capsule spinning under camera” feeling.

---

## 17. Collision and Capsule Rules

### Standing capsule

Use the current humanoid CharacterController dimensions.

### Crouch/slide capsule

During crouch and slide:

```text
Height = standing height * 0.60-0.70
Center adjusted downward so feet stay planted
Radius unchanged unless clipping occurs
```

Transition capsule height over 0.08-0.12 seconds.

Before uncrouching or exiting slide into stand:

```csharp
bool hasHeadRoom = !Physics.CheckCapsule(...standing capsule space...);
if (!hasHeadRoom)
    stay crouched/sliding/falling until clear;
```

Do not pop the player into ceilings.

---

## 18. Debug Tools Required

Claude should add a temporary debug overlay or gizmo panel.

Display:

```text
MovementMode
Grounded / WasGrounded
Horizontal speed
Vertical velocity
Current input vector
Committed direction
Dash timer
Slide speed
Slope angle
Slope acceleration along slide direction
Coyote timer
Jump buffer
Dash buffer
Slide landing buffer
DoubleJumpUsed
AirDashUsed
```

Gizmos:

```text
Green ray = current horizontal velocity
Blue ray = desired input direction
Red ray = committed dash/slide/double-jump direction
Yellow ray = downhill slope direction
```

Without these, tuning will be guesswork.

---

## 19. Acceptance Tests

### Walk / Run

- From idle, moving forward accelerates quickly into walk/run without snapping.
- Releasing input brakes quickly but not instantly.
- Turning left/right during run feels responsive.
- Character does not keep huge air/slide speed when simply landing into normal run.

### Ground Dash

- Press dash while grounded: character commits to one short burst.
- Holding left/right after dash starts does not curve dash.
- Moving camera after dash starts does not curve dash.
- Jump/slide/dash input during dash does not cancel it.
- Dash ends cleanly into run/idle/fall.

### Air Dash

- Press dash while airborne: character performs one committed air dash.
- Air dash direction locks at input time.
- Air dash cannot be spammed before landing.
- Gravity is reduced during dash but not removed forever.

### Jump

- Jump buffers slightly before landing.
- Coyote jump works shortly after walking off a ledge.
- Early jump release creates a shorter hop if implemented.
- Jump direction is controllable but not infinitely reversible.

### Double Jump

- Double jump plays the flip immediately.
- Flip direction is based on character facing at input time.
- Rotating camera mid-flip does not redirect it.
- Movement control returns after a short lock window.

### Slide

- Sprint + crouch/slide starts a slide.
- Slide locks direction at entry.
- Lateral input does not steer slide.
- Opposite input slows slide instead of reversing movement.
- Slide downhill accelerates.
- Slide uphill decelerates sharply.
- Slide ends when too slow.

### Slide on drop

- Jump, hold/press slide while airborne, land with speed: enters slide.
- Landing without slide input does not enter slide.
- Landing too slowly with slide input enters crouch or normal landing, not free-speed slide.

### Slide cancelling

- Jump during slide cancels into slide jump.
- Dash during slide cancels slide and starts GroundDash.
- Releasing/cancelling slide at speed returns to sprint smoothly.
- Slide does not become an infinite speed chain.

---

## 20. Implementation Instructions for Claude

When implementing this in CounterStance:

1. Keep the single final `CharacterController.Move(...)` architecture.
2. Remove or ignore previous Apex/boost-oriented features for this pass.
3. Introduce an explicit `MovementMode` state machine.
4. Implement dash as a hard-commit movement state.
5. Implement air dash as a separate hard-commit movement state.
6. Implement double jump as a brief facing-direction flip lock.
7. Implement slide as a committed but cancelable state.
8. Ensure dash input while sliding exits slide and starts ground dash.
9. Ensure slide cannot freely steer; opposite input only brakes.
10. Ensure normal walk/run/jump remain Nier-like: clean, fast, readable, grounded.
11. Drive animations from state and velocity.
12. Add debug values before tuning feel.
13. Do not add wall-tech, grapple, tap-strafe, or other Apex movement yet.

The final result should feel like:

> Nier-style character action movement with an Apex-inspired slide system attached, not Apex wearing a Nier animation skin.

---

## 21. First Tuning Pass Values

Use these initial values before tuning:

```text
WalkSpeed                         2.4
RunSpeed                          5.8
GroundAcceleration                35
GroundDeceleration                45
GroundTurnSpeed                   900 deg/s

Gravity                           -24
TerminalVelocity                  -45
AirAcceleration                   18
AirTurnSpeed                      420 deg/s

JumpHeight                        1.55
DoubleJumpHeight                  1.25
DoubleJumpForwardImpulse          3.5
DoubleJumpLockDuration            0.18

GroundDashDuration                0.22
GroundDashSpeed                   15
AirDashDuration                   0.20
AirDashSpeed                      13
DashCooldown                      0.35

SlideMinEntrySpeed                5.2
SlideEntrySpeedFloor              6.0
SlideEntryBoost                   1.08
SlideFrictionFlat                 5.5
SlideReverseBrake                 18
SlideMinSpeed                     2.2
SlideDownhillAccelMultiplier      1.8
SlideUphillDecelMultiplier        3.2
MaxFlatSlideSpeed                 8.5
MaxDownhillSlideSpeed             12.5
SlideLandingBuffer                0.22
SlideAirGrace                     0.16

AbsoluteHorizontalSpeedCap        16
```

Tuning note: if the game feels too floaty, increase gravity and ground deceleration first. If it feels too stiff, increase acceleration and reduce committed lock durations slightly. If slide dominates the game, increase slide friction and reduce downhill max speed.

---

## 22. Final Design Summary

CounterStance movement v1 should be built around four ideas:

1. **Normal locomotion is responsive and Nier-like.** Walk/run/jump are clean, readable, and combat-friendly.
2. **Dash is a hard commitment.** It is fast and stylish, but the player cannot curve or cancel it.
3. **Double jump is a directional flip.** It uses the character’s facing direction at the moment of input and briefly locks the body into that flip.
4. **Slide is Apex-inspired but constrained.** It carries speed, reacts to slopes, supports landing slides and slide cancels, but it does not allow full steering or infinite velocity stacking.

That combination should fit CounterStance better than full Apex locomotion because it supports melee combat clarity while still giving traversal some speed and expression.

