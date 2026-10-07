# CounterStance Locomotion Responsiveness Pass

## Scope

This document replaces the previous oversized Apex-style locomotion spec.

The goal is **not** to build Pathfinder grapple, Octane pad, wall bounce, wall climb, tap-strafe exploits, mantle tech, zipline tech, or a full Apex clone yet.

The goal is to take the current CounterStance humanoid controller, which already has walk, run, jump, double jump, and slide animations, and make the transitions between those existing states feel much closer to Apex Legends: immediate, momentum-aware, readable, steerable, and never floaty.

The implementation target is Unity 6.4+ using the existing `CharacterController`, `StarterAssetsInputs`, Animator parameters, and current movement script style.

## Existing project reality

The current project already has the correct broad foundation:

- `Assets/Scripts/Meta/ThirdPersonController.cs` owns movement.
- It already separates horizontal motion into `_horizontalVelocity` and vertical motion into `_verticalVelocity`.
- It already has a single final `CharacterController.Move(...)` call per frame.
- It already has walk/run target speeds, jump, double jump, slide, slope sampling, slide buffering, and animation parameters.
- It currently contains a Boost section. That should be ignored/disabled for this scoped pass.

Do **not** replace the whole controller with a giant state machine. Do **not** make root-motion drive gameplay. The character should remain code-driven and animation should only visualize the state.

## Design target

The desired feel is:

1. Ground movement starts and stops quickly.
2. Sprint into slide is instant and satisfying.
3. Slide jump preserves horizontal momentum.
4. Jump and double jump preserve direction but allow enough air steering to feel responsive.
5. Slide has controlled directional influence instead of being fully locked forever.
6. Slopes matter: downhill extends/accelerates slide, uphill kills it faster.
7. Button timing is forgiving: jump buffer, coyote time, slide-on-landing buffer.
8. Animation transitions follow physics, not the other way around.

Apex reference anchors:

- Apex base walk is around 3.8 m/s, sprint is around 5.7 m/s, crouch-walk is around 1.75 m/s.
- Crouching while moving quickly starts a slide.
- Slide duration and speed depend on entry speed and slope.
- Jumping out of a slide preserves momentum better than jumping out of a normal sprint.
- Bunnyhopping works because airborne time avoids ground friction.
- Tap-strafing changes airborne momentum direction, but this scoped pass should only implement a mild, designed air-steering/lurch feel, not a full exploit recreation.

Sources:

- https://apexlegends.fandom.com/wiki/Movement
- https://docs.unity3d.com/ScriptReference/CharacterController.Move.html
- https://docs.unity3d.com/Packages/com.unity.inputsystem@1.14/api/UnityEngine.InputSystem.InputValue.html

## Non-goals for this pass

Do not implement:

- Wall climb.
- Wall bounce.
- Superglide.
- Tap-strafe spam / mouse-wheel W exploit.
- Pathfinder grapple.
- Octane jump pad.
- Boost/thruster movement.
- Mantling.
- Ledge climbing.
- Combat cancels.
- Network prediction.
- Root-motion locomotion.
- Procedural foot IK.
- Camera shake polish.

These can be added later after the core movement loop feels good.

## Core mental model

Use exactly one gameplay velocity model:

```csharp
Vector3 horizontalVelocity; // world-space XZ, meters per second
float verticalVelocity;    // Y velocity, meters per second
```

Every frame:

1. Read input into an `InputFrame`.
2. Check grounded and ground normal.
3. Resolve state transitions.
4. Update horizontal velocity.
5. Update vertical velocity.
6. Apply one `CharacterController.Move((horizontal + vertical) * deltaTime)`.
7. Update animator parameters from the resulting gameplay state.

The animator must never decide if movement is allowed. It only shows what the controller already decided.

## Movement states

Keep the state model simple:

```csharp
enum MovementMode
{
    Grounded,
    Airborne,
    Sliding
}
```

`Grounded` covers idle, walk, and run. These are not separate gameplay states. They are speed targets.

`Airborne` covers falling, jump, and double jump. Jump and double jump are one-shot impulses, not long-running movement states.

`Sliding` covers flat slide, downhill slide, uphill slide, slide jump, and slide exit.

## Input model revision

The current input code uses public booleans and clears them in the movement controller. That works for one-shot input, but it makes slide feel less Apex-like because slide needs both edge information and held information.

Change `StarterAssetsInputs` so buttons track three things:

- `PressedThisFrame`
- `Held`
- `ReleasedThisFrame`

Do not clear the held value inside `ThirdPersonController`. Only clear transient pressed/released flags after the controller has consumed them.

Use this pattern:

```csharp
public bool jumpPressed;
public bool jumpHeld;
public bool jumpReleased;

public bool slidePressed;
public bool slideHeld;
public bool slideReleased;

public bool sprintHeld;

public void OnJump(InputValue value)
{
    bool pressed = value.isPressed;
    if (pressed && !jumpHeld) jumpPressed = true;
    if (!pressed && jumpHeld) jumpReleased = true;
    jumpHeld = pressed;
}

public void OnSlide(InputValue value)
{
    bool pressed = value.isPressed;
    if (pressed && !slideHeld) slidePressed = true;
    if (!pressed && slideHeld) slideReleased = true;
    slideHeld = pressed;
}

public void OnSprint(InputValue value)
{
    sprintHeld = value.isPressed;
}

public void ClearTransientInputs()
{
    jumpPressed = false;
    jumpReleased = false;
    slidePressed = false;
    slideReleased = false;
}
```

Then the controller builds an input frame:

```csharp
struct InputFrame
{
    public Vector2 move;
    public Vector3 wishDir;
    public bool hasMove;

    public bool jumpPressed;
    public bool jumpHeld;

    public bool slidePressed;
    public bool slideHeld;
    public bool slideReleased;

    public bool sprintHeld;
}
```

At the end of `Update`, call `_input.ClearTransientInputs()`.

This is important because Apex-like movement depends on distinguishing:

- “I tapped slide this frame.”
- “I am holding crouch/slide while landing.”
- “I released slide.”
- “I pressed jump slightly before landing.”

## Tunable constants

Start with this profile. Do not treat these as holy. They are intentionally exposed so they can be tuned in Play Mode.

```csharp
[Header("Ground Speeds")]
public float WalkSpeed = 3.8f;
public float SprintSpeed = 5.7f;

[Header("Ground Acceleration")]
public float GroundAcceleration = 55f;
public float GroundDeceleration = 75f;
public float GroundTurnAcceleration = 95f;

[Header("Air")]
public float Gravity = -22f;
public float TerminalVelocity = 53f;
public float JumpHeight = 1.25f;
public float DoubleJumpHeight = 1.05f;
public float AirAcceleration = 18f;
public float AirSteerRate = 5.5f;
public float AirFriction = 0.15f;
public float MaxAirControlSpeed = 8.5f;

[Header("Forgiveness")]
public float JumpBufferTime = 0.12f;
public float CoyoteTime = 0.10f;
public float SlideBufferTime = 0.18f;

[Header("Slide")]
public float SlideMinEntrySpeed = 4.8f;
public float SlideEntrySpeedFloor = 6.1f;
public float SlideEntryBoostMultiplier = 1.03f;
public float SlideMinExitSpeed = 2.8f;
public float SlideMaxSpeed = 11.5f;
public float MaxHorizontalSpeed = 16f;

public float SlideMinDuration = 0.20f;
public float SlideFlatFriction = 3.8f;
public float SlideUphillFrictionMultiplier = 3.5f;
public float SlideDownhillAccelerationMultiplier = 2.1f;

public float SlideSteerDelay = 0.08f;
public float SlideSteerRate = 2.4f;
public float SlideSideAcceleration = 5.5f;
public float SlideBackwardCancelDot = -0.55f;

[Header("Slide Jump")]
public float SlideJumpHorizontalCarry = 1.0f;
public float SlideJumpForwardBonus = 0.35f;
public float SlideJumpMaxSpeed = 12.5f;

[Header("Landing")]
public float LandingOverspeedGrace = 0.10f;
public float LandingOverspeedDrag = 24f;
```

If the map scale currently feels good with your existing `MoveSpeed = 2.0f` and `SprintSpeed = 5.335f`, keep your scale. The important relationship is that sprint is about 1.5x walk, slide entry is slightly above sprint, and slide jump preserves more speed than a normal jump.

## Update order

Use this exact order:

```csharp
void Update()
{
    float dt = Time.deltaTime;

    InputFrame input = BuildInputFrame();

    GroundedCheck();
    UpdateTimers(dt, input);
    ResolveMovementTransitions(input, dt);
    UpdateHorizontalVelocity(input, dt);
    UpdateVerticalVelocity(input, dt);
    ApplyCharacterMove(dt);
    UpdateAnimator(input, dt);

    _wasGrounded = Grounded;
    _input.ClearTransientInputs();
}
```

The important part is that transitions happen before velocity updates, and movement happens once at the end.

## Timers and buffers

Track these runtime values:

```csharp
float lastGroundedTime;
float lastJumpPressedTime;
float lastSlidePressedTime;
float modeEnterTime;
float slideStartTime;
float landingOverspeedTimer;

int jumpsRemaining;
bool consumedGroundJump;
```

Update them like this:

```csharp
if (Grounded)
    lastGroundedTime = Time.time;

if (input.jumpPressed)
    lastJumpPressedTime = Time.time;

if (input.slidePressed || input.slideHeld)
    lastSlidePressedTime = Time.time;
```

Then helpers:

```csharp
bool HasBufferedJump => Time.time - lastJumpPressedTime <= JumpBufferTime;
bool HasCoyoteGround => Time.time - lastGroundedTime <= CoyoteTime;
bool HasBufferedSlide => Time.time - lastSlidePressedTime <= SlideBufferTime;
```

## State transitions

### Grounded to walk/run

This is not an explicit transition. If grounded, not sliding, and input exists, move toward either walk or sprint target speed.

```csharp
targetSpeed = input.sprintHeld ? SprintSpeed : WalkSpeed;
```

If no input, target speed is zero.

### Grounded to jump

Allowed if:

- jump is buffered, and
- grounded or inside coyote time, and
- not already consumed.

```csharp
if (HasBufferedJump && (Grounded || HasCoyoteGround) && jumpsRemaining > 0)
{
    if (mode == Sliding)
        DoSlideJump(input);
    else
        DoGroundJump(input);
}
```

Ground jump behavior:

```csharp
verticalVelocity = JumpVelocity(JumpHeight);
jumpsRemaining = MaxJumps - 1;
mode = Airborne;
ClearJumpBuffer();
```

Do not zero horizontal velocity on jump. This is one of the biggest “Apex feel” requirements.

### Airborne to double jump

Allowed if:

- jump pressed/buffered, and
- not grounded, and
- jumps remaining > 0.

```csharp
if (!Grounded && input.jumpPressed && jumpsRemaining > 0)
{
    verticalVelocity = JumpVelocity(DoubleJumpHeight);
    ApplyDoubleJumpHorizontalInfluence(input);
    jumpsRemaining--;
    animator.SetTrigger(DoubleJump);
}
```

Double jump should not reset horizontal speed. It should gently re-aim or add a small input-direction impulse.

Recommended double-jump horizontal influence:

```csharp
void ApplyDoubleJumpHorizontalInfluence(InputFrame input)
{
    if (!input.hasMove) return;

    float speed = horizontalVelocity.magnitude;
    Vector3 currentDir = speed > 0.01f ? horizontalVelocity.normalized : input.wishDir;
    Vector3 steeredDir = Vector3.RotateTowards(currentDir, input.wishDir, 0.65f, 0f);

    horizontalVelocity = steeredDir * speed;

    // Optional tiny correction so double jump feels responsive without becoming a dash.
    horizontalVelocity = Vector3.MoveTowards(
        horizontalVelocity,
        input.wishDir * Mathf.Max(speed, SprintSpeed),
        1.4f
    );
}
```

### Grounded/Airborne to slide

Slide can start in two ways:

1. Immediate ground slide: player is grounded, presses/holds slide, and has enough speed.
2. Buffered landing slide: player holds/presses slide while airborne, then lands with enough speed.

```csharp
bool wantsSlide = input.slidePressed || input.slideHeld || HasBufferedSlide;
bool fastEnough = HorizontalSpeed >= SlideMinEntrySpeed;

if (mode != Sliding && Grounded && wantsSlide && fastEnough)
{
    EnterSlide(carryMomentum: true);
}
```

Do not allow slide from standstill. If slide can create speed from nothing, it will feel gamey and spammy instead of Apex-like.

### Slide to jump

Jumping while sliding must become slide jump.

```csharp
if (mode == Sliding && HasBufferedJump)
{
    DoSlideJump(input);
}
```

Slide jump behavior:

```csharp
void DoSlideJump(InputFrame input)
{
    float speed = horizontalVelocity.magnitude;
    Vector3 dir = speed > 0.01f ? horizontalVelocity.normalized : transform.forward;

    speed *= SlideJumpHorizontalCarry;
    speed += SlideJumpForwardBonus;
    speed = Mathf.Min(speed, SlideJumpMaxSpeed);

    horizontalVelocity = dir * speed;
    verticalVelocity = JumpVelocity(JumpHeight);

    ExitSlide(preserveMomentum: true);
    mode = Airborne;
    jumpsRemaining = MaxJumps - 1;

    animator.SetBool(Slide, false);
    animator.SetBool(Jump, true);

    ClearJumpBuffer();
}
```

This is one of the core Apex-feel transitions. Slide jump should feel like a clean launch, not like exiting slide and then doing a normal jump.

### Slide to run/walk

Slide ends when:

- speed drops below `SlideMinExitSpeed`, after minimum slide duration, or
- slide is released after minimum slide duration, or
- player pushes strongly backward, or
- player leaves the ground for too long without jumping.

```csharp
bool minTimePassed = Time.time - slideStartTime >= SlideMinDuration;
bool tooSlow = HorizontalSpeed < SlideMinExitSpeed;
bool released = input.slideReleased || !input.slideHeld;
bool reverseCancel = input.hasMove && Vector3.Dot(input.wishDir, slideDir) < SlideBackwardCancelDot;

if (minTimePassed && (tooSlow || released || reverseCancel))
{
    ExitSlide(preserveMomentum: true);
}
```

On exit, preserve velocity, but immediately let ground acceleration/deceleration take over. This gives the slide-to-run blend instead of a hard stop.

## Ground movement details

Replace frame-rate-dependent `Lerp` for velocity with acceleration-based `MoveTowards` / component steering. `Lerp(current, target, dt * rate)` can feel mushy because it eases forever and depends on the distance to target. Apex-like movement needs decisive acceleration and deceleration.

Ground velocity algorithm:

```csharp
void UpdateGroundVelocity(InputFrame input, float dt)
{
    float targetSpeed = 0f;
    if (input.hasMove)
        targetSpeed = input.sprintHeld ? SprintSpeed : WalkSpeed;

    Vector3 targetVelocity = input.hasMove ? input.wishDir * targetSpeed : Vector3.zero;

    float currentSpeed = horizontalVelocity.magnitude;
    float targetMagnitude = targetVelocity.magnitude;

    float accel;

    if (!input.hasMove)
    {
        accel = GroundDeceleration;
    }
    else if (currentSpeed > targetMagnitude + 0.1f)
    {
        // Carrying overspeed from landing/slide. Decay it, but do not snap it away.
        accel = landingOverspeedTimer > 0f ? LandingOverspeedDrag : GroundDeceleration;
    }
    else
    {
        // Moving/turning on ground.
        float facingDot = currentSpeed > 0.01f
            ? Vector3.Dot(horizontalVelocity.normalized, input.wishDir)
            : 1f;

        accel = facingDot < 0.2f ? GroundTurnAcceleration : GroundAcceleration;
    }

    horizontalVelocity = Vector3.MoveTowards(horizontalVelocity, targetVelocity, accel * dt);
}
```

Why this matters:

- Forward sprint reaches speed quickly.
- Reversing direction feels responsive.
- Letting go stops quickly.
- Overspeed from slide/jump is not deleted instantly.

## Air movement details

Air movement should not be “no control”, but it also should not be full ground control. Apex feels good because momentum is preserved but the player can still influence direction.

Use two layers:

1. Rotate existing velocity toward input.
2. Add limited acceleration toward desired velocity.

```csharp
void UpdateAirVelocity(InputFrame input, float dt)
{
    float speed = horizontalVelocity.magnitude;

    if (input.hasMove && speed > 0.01f)
    {
        Vector3 currentDir = horizontalVelocity.normalized;
        Vector3 newDir = Vector3.RotateTowards(
            currentDir,
            input.wishDir,
            AirSteerRate * dt,
            0f
        );

        horizontalVelocity = newDir * speed;
    }

    if (input.hasMove)
    {
        Vector3 desired = input.wishDir * Mathf.Min(SprintSpeed, MaxAirControlSpeed);
        horizontalVelocity = Vector3.MoveTowards(
            horizontalVelocity,
            desired,
            AirAcceleration * dt
        );
    }

    // Very low drag only above normal sprint speed.
    float current = horizontalVelocity.magnitude;
    if (current > SprintSpeed)
    {
        float newSpeed = Mathf.Max(SprintSpeed, current - AirFriction * dt);
        horizontalVelocity = horizontalVelocity.normalized * newSpeed;
    }
}
```

This gives responsive air correction without letting the player instantly turn 180 degrees midair.

## Optional Apex-lurch-lite

Do not implement full tap-strafe. But add a small lurch window after jump and double jump so input changes feel crisp.

Runtime:

```csharp
float lurchWindowEndTime;
```

On jump/double jump:

```csharp
lurchWindowEndTime = Time.time + 0.12f;
```

During air update:

```csharp
if (Time.time <= lurchWindowEndTime && input.hasMove)
{
    Vector3 wish = input.wishDir;
    float along = Vector3.Dot(horizontalVelocity, wish);

    if (along < SprintSpeed)
    {
        horizontalVelocity += wish * 7.5f * dt;
        horizontalVelocity = Vector3.ClampMagnitude(horizontalVelocity, MaxHorizontalSpeed);
    }
}
```

This is not real tap-strafing. It is just enough to make jump and double jump inputs feel snappy.

## Slide movement details

The current implementation locks slide direction. That makes slide stable, but it removes the “I can still play during the slide” feeling. Change it to: hard lock for the first tiny moment, then controlled steering.

### Enter slide

```csharp
void EnterSlide(bool carryMomentum)
{
    mode = MovementMode.Sliding;
    slideStartTime = Time.time;

    Vector3 flatVelocity = Flatten(horizontalVelocity);
    float speed = flatVelocity.magnitude;

    if (speed > 0.01f)
        slideDir = flatVelocity.normalized;
    else
        slideDir = Flatten(transform.forward).normalized;

    float entrySpeed = speed;

    if (!carryMomentum)
        entrySpeed *= SlideEntryBoostMultiplier;

    entrySpeed = Mathf.Max(entrySpeed, SlideEntrySpeedFloor);
    entrySpeed = Mathf.Min(entrySpeed, SlideMaxSpeed);

    horizontalVelocity = slideDir * entrySpeed;

    animator.SetBool(Slide, true);
}
```

If entering slide from a buffered landing, `carryMomentum = true`.

If entering slide from ground sprint, `carryMomentum = false` is fine, but do not overboost. Keep the multiplier near 1.03, not 1.2, otherwise slide becomes a free speed button.

### Update slide

```csharp
void UpdateSlideVelocity(InputFrame input, float dt)
{
    Vector3 groundNormal = currentGroundNormal;
    Vector3 downhill = Vector3.ProjectOnPlane(Vector3.down, groundNormal).normalized;

    float slopeInfluence = 0f;
    if (downhill.sqrMagnitude > 0.001f)
    {
        slopeInfluence = Vector3.Dot(downhill, slideDir);
    }

    float speed = horizontalVelocity.magnitude;

    // Flat friction.
    speed -= SlideFlatFriction * dt;

    // Slope contribution.
    if (slopeInfluence > 0f)
    {
        // Sliding downhill.
        speed += Mathf.Abs(Gravity) * slopeInfluence * SlideDownhillAccelerationMultiplier * dt;
    }
    else if (slopeInfluence < 0f)
    {
        // Sliding uphill.
        speed -= Mathf.Abs(Gravity) * -slopeInfluence * SlideUphillFrictionMultiplier * dt;
    }

    speed = Mathf.Clamp(speed, 0f, SlideMaxSpeed);

    // Steering after the initial lock delay.
    if (Time.time - slideStartTime > SlideSteerDelay && input.hasMove)
    {
        Vector3 wantedDir = input.wishDir;
        float backwards = Vector3.Dot(wantedDir, slideDir);

        if (backwards > SlideBackwardCancelDot)
        {
            slideDir = Vector3.RotateTowards(
                slideDir,
                wantedDir,
                SlideSteerRate * dt,
                0f
            ).normalized;

            // Small sideways acceleration. This gives granular control without turning slide into running.
            Vector3 sideTarget = wantedDir * speed;
            Vector3 steeredVelocity = Vector3.MoveTowards(
                slideDir * speed,
                sideTarget,
                SlideSideAcceleration * dt
            );

            slideDir = steeredVelocity.sqrMagnitude > 0.001f
                ? steeredVelocity.normalized
                : slideDir;
        }
    }

    horizontalVelocity = slideDir * speed;
}
```

This gives three important outcomes:

- Downhill slides extend naturally.
- Uphill slides die quickly.
- Player can curve a slide without full running control.

### Slide capsule

If not already done, adjust the `CharacterController.height` and `center` while sliding, but make it visual/gameplay-safe:

```csharp
public float StandingHeight = 1.8f;
public float SlidingHeight = 1.05f;
public float CapsuleHeightChangeSpeed = 18f;
```

During slide:

```csharp
controller.height = Mathf.MoveTowards(controller.height, SlidingHeight, CapsuleHeightChangeSpeed * dt);
```

After slide, only stand up if there is space above:

```csharp
bool CanStandUp()
{
    Vector3 bottom = transform.position + Vector3.up * 0.2f;
    Vector3 top = transform.position + Vector3.up * StandingHeight;
    return !Physics.CheckCapsule(bottom, top, controller.radius, GroundLayers, QueryTriggerInteraction.Ignore);
}
```

If no space, remain crouched/sliding-height until clear. This is not required for feel in an open test map, but it prevents future bugs.

## Jump details

Use the classic height-to-velocity formula:

```csharp
float JumpVelocity(float height)
{
    return Mathf.Sqrt(height * -2f * Gravity);
}
```

When jump starts:

- Set vertical velocity directly.
- Do not add to vertical velocity.
- Do not clear horizontal velocity.
- Do not wait for animation.

```csharp
verticalVelocity = JumpVelocity(JumpHeight);
```

Gravity:

```csharp
if (verticalVelocity > TerminalVelocity)
{
    verticalVelocity += Gravity * dt;
}
```

Ground stick:

```csharp
if (Grounded && verticalVelocity < 0f)
{
    verticalVelocity = -2f;
}
```

This matches the existing idea and should remain.

## Landing details

Landing is where most controllers feel bad. Do not instantly kill all air momentum unless there is no input and no slide buffer.

On landing:

```csharp
bool justLanded = Grounded && !wasGrounded;

if (justLanded)
{
    jumpsRemaining = MaxJumps;

    if (HasBufferedSlide && horizontalVelocity.magnitude >= SlideMinEntrySpeed)
    {
        EnterSlide(carryMomentum: true);
    }
    else
    {
        landingOverspeedTimer = LandingOverspeedGrace;
    }
}
```

During `landingOverspeedTimer`, let `GroundMovement` bleed overspeed with `LandingOverspeedDrag`, not instant deletion.

This fixes the “I land and suddenly skate/weirdly stop” problem while preserving the Apex idea that airborne momentum matters.

## Animation integration

Gameplay owns truth. Animator receives truth.

Keep existing parameters if possible:

- `Speed` float
- `MotionSpeed` float
- `Grounded` bool
- `Jump` bool
- `FreeFall` bool
- `Slide` bool
- `DoubleJump` trigger

Recommended animator writes:

```csharp
float planarSpeed = horizontalVelocity.magnitude;
float normalizedLocomotion = Mathf.InverseLerp(0f, SprintSpeed, planarSpeed);

animator.SetFloat(Speed, planarSpeed, 0.08f, dt);
animator.SetFloat(MotionSpeed, input.hasMove ? input.move.magnitude : 0f, 0.06f, dt);
animator.SetBool(Grounded, Grounded);
animator.SetBool(Slide, mode == MovementMode.Sliding);
animator.SetBool(FreeFall, !Grounded && verticalVelocity < -1f);
```

For jump:

- Set `Jump = true` immediately when jump starts.
- Set `Jump = false` when grounded again or when entering `FreeFall` after a small delay.

For double jump:

- Use trigger, not bool.
- Trigger it at the exact gameplay impulse frame.

Slide animation:

- Start slide animation immediately on `EnterSlide`.
- Crossfade duration: around `0.04s` to `0.08s`.
- Do not wait for the animation to reach the ground before changing capsule/velocity.

Walk/run blend:

- If using a 1D blend tree, thresholds should match `0`, `WalkSpeed`, `SprintSpeed`.
- If the existing blend uses normalized values, normalize speed before writing.
- Do not drive movement from animation playback speed.

## Rotation / facing

For third-person CounterStance, keep movement camera-relative.

Grounded:

```csharp
if (input.hasMove)
    FaceDirection(input.wishDir, RotationSmoothTime);
```

Airborne:

```csharp
if (input.hasMove && horizontalVelocity.magnitude < SprintSpeed + 0.5f)
    FaceDirection(input.wishDir, RotationSmoothTime * 1.15f);
else if (horizontalVelocity.magnitude > 0.2f)
    FaceDirection(horizontalVelocity.normalized, RotationSmoothTime * 1.35f);
```

Sliding:

```csharp
FaceDirection(horizontalVelocity.normalized, RotationSmoothTime * 0.5f);
```

This keeps the character visually aligned with slide direction but still lets camera-relative input steer the slide vector.

## Exact Claude implementation plan

Give Claude this task list.

### Step 1: Disable boost for now

In `ThirdPersonController.cs`, remove boost from the update path for this pass.

Do not delete the code if Sheru wants to keep it later. Just stop calling it.

Current pattern:

```csharp
UpdateBoostState();
...
ApplyBoostThruster();
```

For this scoped pass, comment these out or guard them behind:

```csharp
public bool EnableBoost = false;
```

Then:

```csharp
if (EnableBoost) UpdateBoostState();
if (EnableBoost) ApplyBoostThruster();
```

### Step 2: Fix input edges and held state

Update `StarterAssetsInputs` to expose:

```csharp
jumpPressed, jumpHeld, jumpReleased
slidePressed, slideHeld, slideReleased
sprintHeld
```

Do not clear `slideHeld` or `jumpHeld` inside `ThirdPersonController`.

At the end of controller update, clear only transients:

```csharp
_input.ClearTransientInputs();
```

### Step 3: Add scoped runtime state

Add:

```csharp
private MovementMode _mode;
private float _lastGroundedTime;
private float _lastJumpPressedTime;
private float _lastSlidePressedTime;
private float _slideStartTime;
private float _landingOverspeedTimer;
private bool _wasGrounded;
private int _jumpsRemaining;
private Vector3 _slideDir;
```

Keep `_horizontalVelocity`, `_verticalVelocity`, `_groundNormal`, `_controller`, `_animator`, and camera-relative direction logic.

### Step 4: Replace normal velocity with acceleration-based movement

Replace `Vector3.Lerp` normal movement with `Vector3.MoveTowards` using acceleration constants.

Grounded acceleration should feel snappy.

Air acceleration should preserve momentum and steer gradually.

### Step 5: Rework slide to support controlled steering

Keep the slope projection idea already in the project, but change the “direction is locked — no steering while sliding” behavior.

Add:

- `SlideSteerDelay`
- `SlideSteerRate`
- `SlideSideAcceleration`

The first `0.08s` of slide can be locked. After that, input should curve the slide direction.

### Step 6: Rework landing behavior

Replace hard landing momentum deletion with:

- if slide is buffered/held, enter slide and preserve momentum;
- otherwise set a short overspeed grace timer and bleed speed through ground drag.

This makes landings feel less jarring.

### Step 7: Add jump buffer and coyote time

Use `lastJumpPressedTime` and `lastGroundedTime`.

Jump should happen even if the player presses jump a few frames before landing or a few frames after leaving a ledge.

### Step 8: Make slide jump a first-class transition

Do not treat slide jump as “exit slide, then normal jump.”

Make a dedicated method:

```csharp
DoSlideJump(InputFrame input)
```

It must preserve horizontal velocity and only then apply vertical jump impulse.

### Step 9: Keep animator secondary

Animator should receive `Slide`, `Jump`, `FreeFall`, `DoubleJump`, `Speed`, and `MotionSpeed` from movement state.

No root motion.

No animation event should decide whether movement starts.

## Acceptance tests

Claude should implement until these pass.

### Test 1: Ground responsiveness

Scene: flat plane.

Input: press forward.

Expected:

- Character reaches walk speed quickly.
- Press sprint: character reaches sprint speed quickly.
- Release input: character stops quickly without sliding upright.
- Reverse input: character turns and changes velocity decisively.

### Test 2: Jump responsiveness

Input: sprint forward, press jump.

Expected:

- Horizontal speed is preserved at jump start.
- Jump happens on the exact input frame or via buffer.
- Animation follows instantly.
- No root-motion delay.

### Test 3: Coyote jump

Input: run off a ledge, press jump within `0.10s`.

Expected:

- Jump still triggers.

### Test 4: Jump buffer

Input: fall toward ground, press jump within `0.12s` before landing.

Expected:

- Character jumps on landing.

### Test 5: Double jump

Input: jump, then press jump in air while holding right.

Expected:

- Vertical velocity resets to double jump velocity.
- Horizontal velocity does not reset.
- Direction is influenced toward right without snapping instantly.
- Double jump animation trigger fires once.

### Test 6: Sprint into slide

Input: sprint forward, hold slide.

Expected:

- Slide starts immediately if speed is above threshold.
- Slide starts at around current speed or slight boost.
- Slide animation starts instantly.
- Character does not gain speed from standstill slide spam.

### Test 7: Slide steering

Input: sprint, slide, then hold left/right.

Expected:

- First tiny moment feels committed.
- After about `0.08s`, slide curves gradually.
- It does not turn into full ground running.

### Test 8: Slide jump

Input: sprint, slide, jump during slide.

Expected:

- Slide exits instantly.
- Horizontal speed after jump is at least 95% of slide speed.
- Vertical jump impulse is applied immediately.
- Jump animation starts immediately.

### Test 9: Buffered landing slide

Input: jump/fall with forward momentum, hold slide before landing.

Expected:

- Character enters slide on landing.
- Air momentum flows into slide.
- No upright skating.

### Test 10: Slopes

Scene: uphill and downhill ramps.

Expected downhill:

- Slide lasts longer.
- Slide can accelerate but stays under `SlideMaxSpeed`.

Expected uphill:

- Slide decelerates much faster.
- Slide exits cleanly into run/walk if input remains.

## Debug HUD

Add temporary `OnGUI` or editor debug display with:

```text
Mode: Grounded / Airborne / Sliding
Horizontal Speed: 0.00 m/s
Vertical Speed: 0.00 m/s
Grounded: true/false
Jumps Remaining: 0/1/2
Slide Held: true/false
Slide Buffered: true/false
Jump Buffered: true/false
Slope Angle: 0.0
Ground Normal: x y z
```

This should be removed or hidden later, but it is essential while tuning.

## Recommended tuning process

Tune in this order:

1. Walk/run acceleration and deceleration on flat ground.
2. Jump height and gravity.
3. Air steering.
4. Double jump feel.
5. Slide entry speed and friction.
6. Slide jump carry.
7. Slide steering.
8. Slope influence.
9. Animator blend/crossfade timings.

Do not tune animation first. Tune movement first, then make the animations match.

## Final implementation principle

The final result should still look like your current project:

- One humanoid.
- Walk animation.
- Run animation.
- Jump animation.
- Double jump animation.
- Slide animation.
- One controller script.

The difference is that the controller should treat every transition as momentum-aware and input-forgiving. That is the main thing Apex gets right at the base level.
