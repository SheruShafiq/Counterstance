# Hit reactions and the victim's side: two GDC talks (read 2026-10-14, timed 2026-10-15)

For Honor's timestamps are the start of the transcript block (about a minute long) where the point is made;
Uncharted 4's are the start of the caption line. Both from YouTube's auto-captions. Points are paraphrased, not quoted.

## Sources and what was read

| Talk | YouTube id | Length | Transcript | Read |
|---|---|---|---|---|
| GDC 2017 Flash Forward: Data-Driven Dynamic Gameplay Effects on 'For Honor' | tdLxBRUICsM | 0:45 | `dev/refs/anim-refs/transcripts/GDC 2017 Flash Forward Data-Driven Dynamic Gameplay Effects on For Honor [tdLxBRUICsM].txt` | in full: a teaser, no technique content |
| Data-Driven Dynamic Gameplay Effects on For Honor (the full talk, Ubisoft Montreal gameplay programmer) | JgSvuSaXs3E | 50:52 | `dev/refs/anim-refs/transcripts/Data-Driven Dynamic Gameplay Effects on For Honor [JgSvuSaXs3E].txt` (0:02 to 50:21) | in full |
| Physics Animation in Uncharted 4: A Thief's End (Michal Mach, Naughty Dog, GDC 2017) | 7S-_vuoKgR4 | 55:05 | `dev/refs/anim-refs/transcripts/Physics Animation in Uncharted 4 A Thief's End [7S-_vuoKgR4].txt` and `.srt` (the user's, via DownSub) | in full; exact times |

The id given for For Honor is the 45-second Flash Forward teaser; the talk itself is JgSvuSaXs3E.

## For Honor: what it says about hit reactions and the victim

It's a systems talk (a data-driven "modifier" layer: a handler on each entity holds entries; each entry has effects,
a duration and conditions), not an animation talk. What touches hit reactions:

1. **"No hit reaction" is a tag, gated on what the body is doing** [4:19, 8:27]. Tags include stunned, stealth and
   uninterruptible. The Lawbringer carries an uninterruptible modifier whose condition is the revive action: hits
   land while he revives and he doesn't react; once the action ends, hit reactions come back. The action-state
   condition can read the animation clip type the character is playing (from their Katana animation tool), so
   designers gate reactions on the move, not in code.
2. **A stun attacks the victim's eyes, not only the body** [4:19, 18:37]. The Warden's stun bomb (thrown at his own
   feet in the demo) hides the HUD and lays on a post effect that makes the fight harder to see. In code it's a
   "blinded" tag the UI queries.
3. **Duration is the design lever** [6:22]: the length of a stun decides life or death.
4. **Every hit carries its result, and effects can read it** [9:28]. The attack condition checks whether you are
   giving or receiving an attack, its properties, the exact move, and the result (hit, block, who was hit). The
   Conqueror's heal-on-block feat is three modifiers scaled by what was blocked: a player's attack 10 HP, a heavy 20,
   a soldier's 2 [9:28], applied for 1.5 s after a successful block [5:22 to 6:22].
5. **The attacker writes onto the victim** [10:29]: when an interaction happens (a hit, a revive), the attacker's
   modifier can be applied to the other entity (the poison feat makes the person hit bleed over time).
6. **One effect, many meanings, by condition** [11:31]: a damage boost plus "on a capture point" is a defender, plus
   "low health" is a last stand, plus "my attack was blocked" is chip damage. No per-case code.
7. **Disabling a capability is how a body is locked out of an animation** [4:19, 46:17]. Capabilities (ladder,
   attack, dodge) default on; modifiers only switch them off. The Peacekeeper gets a modifier at the end of her dodge
   that disables dodging, so spamming the button does nothing. Because disables are always negative, stacking them
   never conflicts.
8. **Feedback only when something actually changed** [19:38 to 20:41]. Three hooks: alive (exists), active
   (condition met), and effect-applied (the modifier really changed a gameplay value, for example a damage buff that
   landed on a hit). Effect-applied calls back to the system that started it, so the feat plays its effect on the
   sword and the HUD at the moment it mattered.
9. **Show the victim only what they must play around** [29:52]. Core origins (gear, difficulty, AI archetype) are
   silent and applied first; external ones (feats, boosts, missions) are shown, because the player has to change
   how they play. Order matters: easy mode's minus 80% applies before a feat's plus 50% (10 damage becomes 2, then
   3), not summed to minus 30% (7) [28:51 to 29:52].
10. **Lock a delayed hit to the moment it was dealt** [33:58 to 35:01]. Bleed ticks every 2 s and counts as an
    attack [5:22]. A boost the attacker gains later would otherwise make an old bleed hurt more, which the victim can't
    read; so each effect can ask for a snapshot of the attacker's attack and the victim's defense modifiers when it
    starts, and the ticks use the snapshot.
11. **Never run two opposite effects on one body** [47:18]: regenerating and bleeding at once was unreadable, so
    healing removes the damage over time.
12. **Rollback for free** [43:14]: modifiers live in the deterministic simulation's history buffer, so a rollback
    restores the modifier state and resimulates.
13. **Cost** [35:01 to 37:05]: about 3,000 queries a frame (200 soldiers, 8 players); caps of 6 entries per soldier
    and 30 per player; a bit field of "which values do my modifiers touch" skips most queries (about 80% saved).
    Things that are always true (friendly fire in the campaign) were too costly as per-soldier modifiers [38:06].

Counts at ship [38:06]: about 60 modifiers for the fight system, 200 feats, 40 gear, 200 campaign, 200 prototypes.

## Uncharted 4: Physics Animation (Michal Mach, Naughty Dog, GDC 2017, 55:05)

Transcript: pasted by the user, then timed from their DownSub SRT of YouTube's auto-captions
(both in `dev/refs/anim-refs/transcripts/`): each time is the start of the caption line where the point begins. YouTube itself
blocked this machine throughout (nine captions-only retries, 22:17 to 00:57, all HTTP 429).

### The plain answer on hit reactions

**Uncharted 4 shipped no physics hit reactions** [53:20, Q&A]. Asked about getting hit in the sternum versus the
shoulder, Mach says the ragdoll was used only for deaths and the small hit reactions were authored animation; they
were experimenting with physics hit reactions and it worked, but none shipped in Uncharted 4. The same rule shows up
twice in the talk: physics for small bumps and weight shifts, **full-body animation with no ragdoll for hard hits**
[30:17 vehicles; 47:34 the boat, where Sam's falls are animation]. And the aim [2:00]: players should never notice
the physics running.

### Techniques that carry over to hit reactions and victims

1. **Authored reaction through physics, handed to physics only when the world blocks it** [44:01 to 45:20]. When a
   chase vehicle's driver dies, the vehicle leaves its spline, keeps its last movement vector, and plays an authored
   crash animation along it through a stiff keyframe controller. Every frame they measure how far the bodies are from
   the animation pose; past a threshold the keyframe controller fades out and it's free physics. Small bumps recover by
   themselves, only a big collision ends the animation, and the keyframe controller keeps it on the ground for free.
   The one flaw: jitter while it's pushed far but not yet past the threshold. (The same shape would work for a hit
   reaction that meets a wall.)
2. **Death as one held pose that tumbles** [42:21 to 43:15]. A very short death animation blends into a single pose
   held by motors, then the body rolls on. The pose decides it: arms close, legs straight, shaped like a cylinder, with
   the right friction. At 50 mph one bump on the ground still turns the pose into a mess.
3. **Cap what the carrier gives the body** [18:18, 29:34]. Split the pose's acceleration into local (the character's
   own animation) and parent (what carries them: Joel's spine carrying Ellie, a vehicle) and cap the parent part. It
   stopped Ellie breaking on sharp turns; in the cars a real person would hit the dashboard, and the cap keeps the
   motion readable instead.
4. **Two controllers at once, weighted per body part** [17:19 to 19:52]. Motors work in local space: they give
   follow-through and suit dying characters, but can't hold a body up, and stiff motors overshoot and vibrate [11:51
   to 12:28]. The keyframe controller works in world space: it sets velocities, holds a live character up, matches the
   pose easily and looks a bit like IK [12:44 to 13:04]. Their trick was both together: motors at minimum stiffness
   for loose follow-through, the keyframe controller as a stabilizer. The step [19:52]: local acceleration, plus the
   capped parent acceleration, plus a velocity gain toward the target, plus a position gain if it's still off; set the
   linear and angular velocity; all gains are script-exposed.
5. **Three body states** [10:42 to 11:08]: keyframed (100% animation, can't be pushed; for pinning hands and feet;
   collisions off so they don't launch things), powered (follows the animation but takes impulses and collisions),
   unpowered (limp).
6. **Strength reads as effort** [28:14 to 29:10, 34:28 to 35:03, 40:29]. Driving: a strong but soft keyframe
   controller everywhere, a weak spine that compresses, strong stiff arms so Drake seems to fight the wheel; weak arms
   read linear and mushy. Climbing: hands, feet and forearms keyframed; the upper body held hard in world space,
   tapering to legs driven by local motors. Switching to the stiffer hang profile is, in Mach's words, simulating the
   muscles working harder.
7. **Stiffness follows the stick** [36:21 to 38:24]. Hanging uses a loose lower body so he swings on landing; a
   stiffer profile fades in while the stick is pressed and the loose one takes over on release, so momentum carries
   from move to move and the swing builds. Profiles are switched by the animation event file, frame-precise, with
   fade times.
8. **Physics only while the clip says so** [39:23 to 39:36]. Profiles left running made players walk around
   ragdolled, so the rule became: a profile runs only while the playing animation carries its event. Better no ragdoll
   than a broken one.
9. **Physics as a quiet fix** [47:54 to 48:42]. Dragged behind the truck, everything is keyframed except the legs,
   which try to match the animation 100% but get pushed out of the ground (friction zeroed for stability). Nobody sees
   it without the debug draw.
10. **What can't be baked** [51:05]: when something outside the animator's control moves the character (a steerable
    Jeep in a river), reactions have to be simulated. By then they had nearly 40 profiles, and a new one took under
    30 minutes [49:53 to 50:40].
11. **The overlap is felt more than seen** [33:19 to 33:55]: in climbing the ragdoll adds a little overlap to the
    hips; side by side it's hard to spot, on the stick it's obvious.
12. **Collisions: on only where needed** [27:02, 35:52, 40:37, 47:01]. In cars only the spine and head collide (with
    the seat and the wheel), which looked natural. Climbing collisions snagged on sharp corners, so they went off:
    occasional clipping beats getting stuck. Hanging needs them on, or the chest sinks into geometry. On the boat only
    Sam's aiming arm collides.
13. **Aim stays sharp on a moving body** [47:01 to 47:30]: Sam's aim poses have no wobble baked in; a soft keyframe
    controller and motors hold the pose, with the aiming arm and the head stiffer in world space so he aims well and his
    head doesn't bob. The goal was sharp and aggressive, not sleepy.

### Setup and testing rules (the craft)

- Limits on the restrictive side (no yoga poses), but not so tight he looks asleep [4:33]. Max friction torque about
  20% of the mass to start [5:11]. Motors: max force, damping, a cap on how fast they recover the pose [5:41], and tau
  (stiffness), which you feel more than see [5:51].
- Don't copy real life: cut each body's mass by 10 to 20% per bone going out from the root; check for unwanted
  collisions in the crowded chest; scale inertia tensors to steady odd-sized bodies [6:56]. Check the engine
  isn't overriding the value you're tuning (theirs was hardcoded) [7:58].
- Test by throwing the body around with the mouse: it should unfold into a natural pose; keep restitution low (bodies
  are soft); a hand laid on the chest should slide down to the side; leg friction must not catch the other leg; and
  the sitting test, sliding slowly down a wall [8:13 to 9:06]. Bad poses are most likely when the body moves fast
  into a collision [10:00].
- Profiles live in script: which joints are keyframed, collision sets, three keyframe controllers for three body
  regions; duplicate a few lines for a new behaviour; any character on the same skeleton; all profiles in the debug
  menu [22:36 to 24:26]. Heat maps (strength against stiffness, per body and joint) to read a profile [27:32].
- The hard part was keeping blending, IK and the physics step in order; they often worked from the previous frame's
  data and needed predictive code [52:02].
