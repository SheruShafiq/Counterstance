# Survey: what CS-234 (embodied combat) already does, against Vee's eight improvements

Read-only survey, 2026-10-15. Repo at `main` 40c30ef (the working tree had only `.vscode/*`, `dist/counterstance.html` and `js/news.js` modified; no embodied file). Nothing was edited. Line numbers are from the files as read. Figures marked "arithmetic" are back-of-envelope from the constants in the code, not measurements.

## 0. Summary

- Embodied is a **pose layer over the authored clip**, behind a developer option. It changes the drawn pose and a few wrist/foot offsets. It never changes clip timing, hit windows, sectors, damage, speed, the freeze, the run, or the air. That is written into its acceptance (`docs/EMBODIED_COMBAT.md` line 73) and the code matches it.
- Against the eight: **partly** covered for 1 (the wrist and yaw compensation, not hip or torso driving), 2 (a parry brace, recoil and hit springs, with small magnitudes), and 7 (a planted support foot, not a step). **Not covered** for 3 (the hit-stop frame), 4 (wind-up timing), 5 (freeze length), 6 (air shapes). For 8 (the seated run), embodied does nothing; the fix is a different option, `veeGait` ("Vee: the legs").
- Items 3 and 8 already have their own options on `main` (`hitFrame`, `veeGait`), and item 2's enemy part already exists in `js/bodies.js` (`hitSpring`), which embodied wraps. The eight should be planned against those, not added beside them.
- **Status:** all three embodied rows are developer-only and default off. Q167 says "Nothing has been selected or approved yet." No verdict from the user.
- **Branch:** `codex/embodied-combat` has one commit not on `main` (`5d3c1a3`), but its content is already on `main` as `eccc8b4`. No unmerged Codex code.
- **Conflicts to settle before building item 5:** rule 2 caps a parry's freeze at 55 ms (about 3.3 frames at 60 fps), while item 5 asks for heavy freezes of 5 to 7 frames (83 to 117 ms). They only coexist if the cap applies to parries and not to hits, and Q139 (every freeze at 55 ms, a trial option) is still open.

---

## 1. What each embodied option does (a)

Option definitions: `js/variant.js` lines 16 to 21. All three rows are `dev: true`, so `Variant.get` returns the default (A) outside developer mode (`js/variant.js` line 64: `if (d?.dev && !DEV_HOST) return this.def(id)`). The public game never runs them.

### Gate and plumbing (shared)

- `Embodied.on(e)`: `Variant.get('embodiedMotion') !== 'A' && !e.remote` (`js/embodied.js` line 12). Remote (co-op partner) entities are never solved locally; the host sends the finished pose through the existing pose slot (`Embodied.pose`, line 47; `js/net.js` lines 511 and 515).
- Option change resets state: `onSet: () => Embodied.reset()` (`variant.js` line 16), which bumps `Embodied.rev` and resets `ImpactScore` (`embodied.js` line 13).
- Load order: `embodied.js` loads after `moves`, `veemove`, before `cutscene` (`index.html` line 549). It wraps `Player.animate`, `Player.render`, `Enemy.prototype.animate`, `Enemy.prototype.render`, `Enemy.prototype.hitSpring`, `Combat.answer`, `Player.takeHit`, `Gun.blast`, `Enemy.prototype.takeHit`, `FX.realTick`, `FX.reset` (`embodied.js` lines 446 to 490).

### A / B / C: "Body and contact" (`embodiedMotion`, variant.js lines 16-17)

- **A** Today's: nothing runs.
- **B** Grounded: the layer as described below, `k = 1`.
- **C** Elastic: the same layer with `k = 1.55` (`embodied.js` line 53: `const ... k = Variant.is('embodiedMotion', 'C') ? 1.55 : 1`). `k` multiplies the offsets added to the channels (lines 74-75, 81-83), not the springs or the contact table. It is "stronger compression and follow-through in the torso and head" (variant.js line 17) as far as the code goes.

What B does, in `Embodied.step(e, dt)` (`embodied.js` lines 49-115), once per update:

1. **Gating (line 55).** `special` = fallen, flipping (`|raw.flip| > 0.05`) or `specialStates` (`elim, release, dead, dive, heroLand, wheel, mantle`, line 10). Special states get no offsets.
2. **Brace (line 56).** `braced` = not special, on ground, `s.braceAge < 0.22` (line 9, `brace.release`) and horizontal speed under 3 m/s. A braced entity uses `this.brace` as its contract (`{ support: 'auto', weight: 0.6, contact: 0, release: 0.22, reach: 0.38 }`, line 9) with `phase = s.braceAge`.
3. **Contract (line 57).** Otherwise `c = this.contracts.get(a.clip)`. Contracts are registered by `Embodied.intent` (lines 14-18) for the clips listed at lines 122-124: `slash1, slash2, slash3, thrust, vKnife, vThrustLong, vPause, vImpale, hPointBlank`, `hKick` (support `'L'`, weight 1.25), and the enemy clips `H, S, T, BSLAM, BSWEEP`. Each contract stores `contact = strikeT(c)` (the clip's authored contact marker; `js/rig.js` line 223), `release = min(dur, contact + 0.14)`, and `reach = 0.48`.
4. **Support foot (lines 59-66, 86-97).** On a clip change, the foot is picked (line 63: the lower foot, from `raw.fRy/fLy`, else from `fRz/fLz`, or the contract's fixed `support`). Its world position is captured as `s.anchor` (line 64). During the release window the authored foot target is lerped toward that anchor with weight `w = min(1, age/0.025) * clamp01((release - t)/0.08) * clamp01((reach + 0.12 - d)/0.12)` (line 91), only when the ankle is near the ground (`|y| < 0.2`, `raw.fy < 0.15`, line 92). The hips are pulled toward it, `p.hx += clamp(x - p.hx, -0.18, 0.18) * 0.18 * w` (line 95).
5. **Force springs (lines 34-46, 68, 74-75).** A hit or parry adds velocity to four critically damped springs (`Embodied.spring`, lines 30-33): `force[1]` to `cLean` (forward), `force[3]` to `roll` (side), `force[5]` to `hdP` (head pitch), `force[7]` to `hy` (hip height, down). They add to the channels with `k` (lines 74-75). Parries use `k * 0.6` (line 39).
6. **Load from running speed (lines 78-84).** Only with a contract and on the ground: `p.hy -= 0.045*load`, `p.lean += 0.075*load`, `p.cLean -= 0.025*load`, and a small roll, where `load = min(1, v/9) * drive * weight * k` (line 80). This is visual only (the source comment says so, line 77).
7. **Contact compensation (lines 102-111).** Within 0.055 s of the contract's contact marker, the right arm is solved toward the authored blade's world target (`rR`, `aR`, `yR`, line 107-108), and `bY` is corrected for body yaw changes (line 109). `s.contactError` records the residual.
8. **Wrist (line 112).** `ContactRig.update(e, s, dt, special)`: see the Vee-only section below.

**Clyde and enemies** get steps 1 to 7 for any clip in the table (both heroes share the table, and enemies have their own clips listed at line 124). **Only Vee** gets the wrist correction: `ContactRig.eligible(P)` requires `P === Player && P.def.blade && P.onGround && P.state === 'attack' && !P.attack.def.blunt` (line 181).

**Vee-only wrist correction (`ContactRig`, lines 127-235).**
- `closest(a,b,c,d)` (132-141): closest points of the blade segment to the target's segment.
- `meeting` (149-154) and `surface` (142-148): the gap to a guard (steel to steel) or to a torso capsule.
- `bind(P, threat)` (160-180): when a melee threat arrives during a parry, the steel turns at most 0.22 rad (`clamp(..., -0.22, 0.22)`, line 169-170) to close the gap, only if the gap ends up at or under 0.5 m (line 176). Records `parryPoint` and `parryActive` (line 179). Lasts 0.12 s (line 186).
- `update(P, s, dt, special)` (182-227): picks a target among enemies in the attack's sector with gap `<= 0.42` (line 194-197), holds it through the cut, clamps the offset to 0.22 m (line 204), damps the offset with springs at stiffness 70 (lines 210-217), applies `p.bY`/`p.bP` (line 222) and re-solves the arm toward the moved hand (lines 223-226). Returns early in air, special states, and for Clyde (lines 218).
- `hit(P, enemy, def, at, blocked)` (228-234): returns the shared contact point if the gap is under 0.42, or null. Used by Directed (below).

### Impact composition: Directed (`embodiedImpact`, variant.js lines 18-19)

- **A** Today's: `ImpactScore.emit` returns at once (`embodied.js` line 245).
- **B** Directed: `ImpactScore` (lines 238-298) collects contacts into a pool of 24 (line 239) and each frame picks at most four to show (`flush`, lines 265-293, loop `for (let i = 0; i < 4; i++)`, line 268).
  - `emit(kind, x, y, z, dx, dy, dz, weight, material, remote, source)` (244-259): priority parry 5, hit 3, other 1 (line 246); contacts of the same kind, material and source within 0.45 m merge (lines 250-251); beyond 32 m from Vee are dropped (line 247).
  - `locate` (260-264) moves the hit contact to the blade/capsule point. Called from `player.js` line 483 with `ContactRig.hit(...)` (`player.js` line 481).
  - `flush` shows each accent with `FX.impactLines`, `FX.dust`, `FX.spark` (lines 278-283), sends `embImpact` to co-op peers (line 271; received at `js/net.js` line 548), and plays one existing trimmed material voice per 90 ms (debris) or 140 ms (scrape/roll), with a parry holding the foreground for 140 ms (`quietUntil`, set at line 258; sound at lines 286-287).
  - It uses its own deterministic random stream (`ImpactScore.random`, line 241), swapped in only during `flush`, so the gun's `Math.random` is untouched (lines 272-274).
- Hooks: a parry's accent at the blade point (`Combat.answer` wrapper, lines 463-470); enemy hits (`Enemy.prototype.takeHit`, lines 482-486); Vee's hits (`player.js` 481-483); the parry-blocked path (`deflect.js` lines 27-28).

### Rubble contacts: By material (`embodiedMaterials`, variant.js lines 20-21)

- **A** Today's: the existing debris step.
- **B** By material: `breakables.js` line 138 calls `MaterialMotion.update(this.chunks, dt)` instead.
- `MaterialMotion.materials` (`embodied.js` line 302), per material `[restitution, friction, angular damping, density]`: wood `[0.18, 0.5, 12, 0.6]`, clay `[0.12, 0.7, 16, 1.6]`, metal `[0.46, 0.24, 6, 2.4]`, tile `[0.25, 0.38, 10, 1.8]`, stone `[0.16, 0.72, 18, 2]`.
- `update` (351-382): up to 8 substeps (line 357), a 2 m spatial hash of fragments (lines 360-367, `buckets`, `links`), and a budget of 8,192 bucket and pair visits per update (line 358).
- `collide` (314-349): swept relative oriented boxes (`bounds`, lines 308-313), impulse from the two materials' restitution and inverse masses (lines 335-336), sleeping pieces woken (line 344), and spin on glancing blows (line 346).
- `walls` (383-410): fragments against prop walls via `World.near` (line 391); a removed wall (`b.off`) stops colliding (line 392).
- `tick` (411-442): gravity 24 (line 417), floor from `World.groundAt` (line 422), bounce and friction (lines 430-431), settle to the nearest face (lines 433-437), rest after 12 s (line 441).
- Cosmetic only: no damage, no gameplay props, not synced over the network (`docs/EMBODIED_COMBAT.md` line 87). Intact-prop transfer is listed as unfinished (line 59).

---

## 2. The eight improvements against embodied (b)

Verdicts: **Yes** = embodied does it; **Partly** = a piece of it; **No** = not in embodied (the file names where it lives, if it exists elsewhere).

| # | Improvement | Verdict | Where it is in the code today |
|---|---|---|---|
| 1 | Attacks driven from hips and torso; weight onto the front foot; arms last | **Partly** (wrist and yaw only) | Support foot plant, `embodied.js` 63-97; arm and yaw compensation at contact, 103-111 |
| 2 | Parry braces (knee give, recoil along the blow); hit (head snap, knocked back along the blow); thrown in proportion to the cut | **Partly** | `receive` 34-46; brace 9, 56-57; enemy hits also `bodies.js` 193-199 |
| 3 | Hit-stop held on the blade's fastest frame | **No** (exists as `hitFrame`, separate) | `player.js` 463-464; `rig.js` `peakT` 227-238; `variant.js` 40-41 |
| 4 | Slower wind-ups with a held beat | **No** | Embodied keeps timing (acceptance, doc line 73) |
| 5 | Freeze length scaled to the blow (light 2-3 frames, heavy 5-7) | **No** | `player.js` 466-470; `time.js` 17-20; `combat.js` 23; `deflect.js` 42 |
| 6 | Air shapes (tuck, stretch) | **No** | Air is excluded (`embodied.js` 10, 55, 78, 181, 218); dive options in `variant.js` 50-52 |
| 7 | Feet that step instead of sliding | **Partly** (planted, not stepped) | `embodied.js` 63-64, 86-97; Clyde's stepping gait in `moves.js` 151, 193 |
| 8 | Her run not seated (hips low, torso upright, feet not reaching forward) | **No** (a different option does it) | `variant.js` 36-37 `veeGait`; `moves.js` 110-113; `anims.js` 431 `procRush` |

### 1. Attacks from the hips and torso

- **What exists.** The arm and wrist are corrected toward the authored blade target near contact (`embodied.js` 103-111, arm `rR`/`aR`/`yR` and `bY`), and the wrist's offset springs are damped at stiffness 70 (lines 210-217). The support foot is held in world space during the release window (86-97), and the hips are pulled toward it (line 95).
- **What is missing.** The hips and torso do not drive the cut. The authored keys still do. Torso lean comes only from the running speed (lines 78-84, `lean += 0.075*load`, arithmetic about 4 degrees at full run speed), and from hits and parries. There is no "weight onto the front foot" term: the support foot is the lower foot (line 63), and nothing shifts weight or lean toward the attack's direction. The arm is solved last, after the body is placed (line 100 then 103-111), which is the closest the code gets to "arms arrive last", but the body itself is not driven.
- **Which hero.** Both heroes get the foot plant and the arm compensation for clips in the table. The wrist correction is Vee only (line 181).
- **Running side.** `hKick` uses support `'L'` and weight 1.25 (line 123), so Clyde's boot is the only non-blade attack with an explicit support foot.

### 2. Bodies that react

**Parry brace (knee give, recoil along the blow).**
- `Combat.answer` calls `Embodied.receive(Player, s.x - s.fx, s.z - s.fz, s.weight === 'heavy' ? 2.5 : 1, 0.65, true)` (`embodied.js` line 466). The parry flag sets `braceAge = 0` (line 44), which starts the 0.22 s brace (lines 56-57).
- The recoil is along the incoming blow: `forward` and `side` are the blow's components in the hero's frame (lines 37-38). Forward feeds `force[1]` (lean back or forward), side feeds `force[3]` (roll), and `force[5]` (head pitch) and `force[7]` (hips down) take the same blow (lines 40-43). Parry strength is `k * 0.6` (line 39).
- **Knee give is not a knee.** The dip is the hip height `hy`, through `force[6]`/`force[7]` (lines 43, 75). The knee channels `kR`/`kL` are never written by embodied (checked: no reference in the file). The load-based dip (line 81, `p.hy -= 0.045*load`) is tiny: at most about 9 mm at 3 m/s and zero at standstill (arithmetic).
- **Clyde's shotgun also braces.** `Gun.blast` calls `Embodied.receive(..., true)` (line 479), so his recoil uses the parry path, parry factor included.
- Arithmetic from the constants (critically damped, peak = V/(r·e)): a light parry's hip dip is about 3.5 mm, a heavy parry's about 9 mm; its torso lean about 1.5 degrees light and 4 degrees heavy. Check these in the x-ray before trusting them.

**Getting hit (head snap, knocked back along the blow).**
- Player: `Player.takeHit` calls `Embodied.receive(this, this.x - s.fx, this.z - s.fz, power, 0.65)` (line 474). The height is fixed at 0.65, so the head gets the small snap (`force[5]` velocity `0.8*k`, line 42), not the big one. Forward goes to `cLean` (line 40), so the body is pushed along the blow.
- Enemy: `Enemy.prototype.hitSpring` is wrapped (lines 458-461). The height comes from the hit (`h.y`), so a high hit (above 0.8 of the enemy's height) gets the large head snap `3.5*k` (line 42).
- Arithmetic: a power-1 player hit's head snap peaks near 0.6 degrees. That is very small, and the same constants feed the Elastic option's `1.55`.
- **Already present for enemies.** `js/bodies.js` line 193, `hitSpring(h, ux, uz)`, puts the hit into per-part springs (head, chest, legs) with strength `k = 0.7 + 0.45*min(3, power)` (line 194), chooses the part by height (line 197), and lets the chest follow the head (line 199). Its call site is `enemies.js` line 495 ("the head snaps back, the chest rocks, a knee gives"). Embodied wraps this method, so enemies get both layers. Players have no such spring; only embodied's `receive`.

**Thrown in proportion to the cut.**
- Scaling is by `power` (`clamp(power, 0.2, 3)`, line 39), taken from the hit (`h.power || 1` for enemies, line 461; `s.weight` for parries, line 466; the shells for the gun, line 479). It is not the blade's speed or the cut's direction magnitude.
- Positions are not touched: embodied never writes `e.x`, `e.z` or the root. The existing launch and throws (`enemies.js` `takeHit`, `bodies.js` `flung`) keep moving bodies.

### 3. The freeze on the blade's fastest frame

- Not in embodied. It is `Variant.is('hitFrame', 'peak')` (`variant.js` 40-41, dev, default off), read in `player.js` 463-464: on Vee's `slash1` in the attack state, the clip time is moved forward to the peak tip-speed frame `pk` when it is within 0.1 s ahead (`if (an.clipT < pk && pk - an.clipT < 0.1) an.clipT = pk`).
- `rig.js` `peakT` (227-238) finds the peak by sampling the tip position at 120 Hz from the previous key to the contact key, on the stance pose.
- **Interaction to test.** Embodied's contact compensation keys off the contract's contact marker (`embodied.js` 103-104, `Math.abs(phase - c.contact) < 0.055`), and `phase` is `a.clipT` (line 57). Moving `clipT` to the peak therefore shifts the phase the arm correction is keyed to. Test the two together, not one at a time.

### 4. Slower wind-ups with a held beat

- Not in embodied. Its acceptance (`docs/EMBODIED_COMBAT.md` line 73) says "No changed hit windows, input timing, hitboxes, hero velocity, parry freeze, shared co-op clock". Timing is untouched.
- The clip list does contain `vPause` (`embodied.js` line 122), so a held pose exists in the authored moves. Embodied only reads its contact marker.

### 5. Freeze length scaled to the blow

- Hit freeze: `player.js` 466 `const stop = def.stop ?? (big ? 0.085 : 0.05)`, `big = power > 1.5` (line 457), then `Time.freeze(stop)` (469) and `e.freezeFor((stop + (big || !e.alive ? 0.05 : 0.03) + (punish ? 0.04 : 0)) * hs)` (470). The shipped defaults set `hitstop` to 1.5 (`js/defaults.js` line 7; code default 1 at `js/input.js` line 254). So on the shipped defaults, a light hit holds about 75 ms and a big one about 127 ms (arithmetic).
- Parry freeze: `PARRY_FREEZE 0.045`, `PARRY_FREEZE_HEAVY 0.1` (`combat.js` line 23), capped at `PARRY_FREEZE_CAP = 0.055` by `deflect.js` line 42 (`freeze = (t) => _freeze(t, PARRY_FREEZE_CAP)`).
- Caps: `Time.freeze(sec, cap)` (`time.js` 17-20), with the Q139 trial `freezeCap` B forcing 55 ms on every freeze (`time.js` 18; `variant.js` 27-28).
- Frames at 60 fps: 33 ms = 2, 50 ms = 3, 55 ms = 3.3, 85 ms = 5.1, 117 ms = 7.
- **Conflict.** Rule 2 (AGENTS, the rules table) caps a parry at 55 ms, so a heavy parry at 5 to 7 frames breaks it. A heavy hit is not a parry, but Q139 (kills and landings, and whether "every freeze" holds to 55 ms) is open. Item 5 needs that verdict for hits and must leave parries at 55 ms.

### 6. Air shapes (tuck, stretch)

- Not in embodied. Air is excluded from the wrist (`ContactRig.update` returns when `!P.onGround`, `embodied.js` line 218; `eligible` needs `onGround`, line 181) and from support and load (lines 78, 87). The special states (`dive`, `heroLand`, `wheel`, `mantle`, line 10) and any flipping clip (`|raw.flip| > 0.05`, line 55) are left entirely to the authored pose.
- The recoil springs still apply in the air (`receive` has no ground check; the offsets go through the non-special path at lines 71-75). So a hit in the air gets the body reaction but no air shape.
- The dive has its own options (`variant.js` 50-52: `coil`, `stoop`, `kneel`), owned by the approved dive work (`veemove.js`), not embodied.
- The user has doubted squeeze and stretch on the dive: FB-537, "maybe we should abandon squeeze and stretch? It pretty much never seems to look great now". Status: open.

### 7. Feet that step instead of sliding

- Planted, not stepped. The support foot's world position is taken at the contract's start (`embodied.js` 63-64), held during the release window (86-97), and the foot is re-solved onto that anchor. The swing foot and any step placement are untouched.
- Evidence (doc line 94): a controlled moving Vee slash: the support foot's authored travel was 35.9 cm and with the layer 8.5 cm, with "some foot slip" where the fixed bone length cannot reach the anchor.
- A stepping gait exists elsewhere: Clyde's gait, `Moves.gait` (`js/moves.js` line 151), with `Moves.stomp` (line 193) and the toe-roll and push-off numbers (`moves.js` 72 onward). Vee gets it only through the `veeGait` option (`moves.js` 110-113 `veeOn`/`swapVee`; `variant.js` 36-37).

### 8. Her run not seated

- Not in embodied. The run is not in the contract table (only attack clips are), `braced` needs speed under 3 (line 56), and the load needs a contract (line 78). So the run is untouched.
- The seated run is handled elsewhere: `veeGait` ("Vee: the legs", `variant.js` 36-37: "the stance behind her hips (no sitting back), the arms on springs that dip at every footfall"), which routes her run and sprint through Clyde's gait (`moves.js` 110-113); and the procedural rush `procRush` (`js/anims.js` line 431, the FB-472 torso line of 30 to 40 degrees). Q166 (FB-783, "It's sad compared to Clyde") is the review of `veeGait`.

---

## 3. Status with the user (c)

| Thing | Status | Evidence |
|---|---|---|
| Body and contact: Grounded, Elastic | **Under review, not approved** | Q167: "Nothing has been selected or approved yet. ... do not make these production defaults before the verdict." (`docs/QUESTIONS.md` line 9). TO_TEST, "Embodied combat" section. |
| Impact composition: Directed | **Under review** | TO_TEST: "Does the direction read better, and can the steel still lead the sound?" |
| Rubble contacts: By material | **Under review** | TO_TEST: "Metal should rebound farther; stone should grip ..." |
| Freeze on the fastest frame (Q163) | **Settled to build as an A/B, no verdict** | FB-787: "For Q163, I see, makes sense, sure let's give it a shot, we'll do some AB testing." (`docs/FEEDBACK.md` line 48). |
| Vee's legs (Q166) | **Under review** | FB-783 "No charged sprint, or Vee's whole locomotion in general. It's sad compared to Clyde" (variant.js 34). TO_TEST: "Closer to Clyde's, or still sad?" |
| The limbs' limits | **Under review** | TO_TEST, "The limbs' limits" section. |
| Freeze cap on every freeze (Q139) | **Trial option built, no verdict** | FB-808: "Make it a trial option" (`docs/FEEDBACK.md` line 39). |

Quotes on the user's stance toward CS-234:
- FB-635 (2026-10-12): "I love all 3, especially 1. I'd say create a branch of your own and go for it ...". This is enthusiasm, not approval.
- FB-635.8 (2026-10-15): "I don't understand your review question, what are you asking?" The question was reworded (Q167); there is no verdict yet.
- FB-635.9 (2026-10-15): "merge it with main so that we can continue later on a different machine ... and afterwards continue building the things on you list." This authorises merging and continuing, "not approval of an unplayed option" (`docs/EMBODIED_COMBAT.md` line 5).
- FB-716: "CODEX is a fun hire, temporary, tryin shit." (CS-234 is Claude's to run on `main`, per `AGENTS.md`.)
- Protected approved work (`docs/EMBODIED_COMBAT.md` line 73): "Preserve approved body tumbling, Vee's air combos, Clyde's locomotion and all selected sounds."

Rejected: nothing recorded against embodied. "No full ragdoll" is a stated limit (doc line 37), not a rejection.

---

## 4. Codex work in progress or unmerged (d)

**Branches (read-only checks).**
- `main` = `origin/main` = `40c30ef`. `codex/embodied-combat` = `origin/codex/embodied-combat` = `5d3c1a3`. The merge base is `b6c8479`.
- `git log main..codex/embodied-combat` lists one commit: `5d3c1a3 CS-234: capture live motion layers for animation review`.
- `git cherry main codex/embodied-combat` marks it unique (`+`), but its content is already on `main` as `eccc8b4` (an ancestor of `main`, titled "CS-234: Codex's last commit onto main"). `git diff 5d3c1a3 main` is empty for `dev/tools/motion-capture.mjs`, `dev/motion-capture.js`, `dev/tools/motion-report.mjs`, `dev/scenarios/motion-review.js`, `js/embodied.js` and `docs/EMBODIED_COMBAT.md`. The only difference is `js/variant.js`, where `main` is ahead with the later rows (`freezeCap`, `veeGait`, `hitFrame`, `rigLimits`), all added on `main`.
- The branch's other commits are ancestors of `main`: `9047cf3`, `d5cc415`, `f5bb0fe` (checked with `git merge-base --is-ancestor`).
- So the branch holds no unmerged Codex code. The 902-file difference from `main` is `main` being ahead (its CS-238 pilots and the machine-move work), not unmerged work.
- Also present, not examined beyond its size: `backup/macbook-2026-10-15` (one commit not on `main`; `main` is 66 ahead of it).
- No embodied file was modified in the working tree at session start.

**Remaining work, in order** (`docs/EMBODIED_COMBAT.md` lines 54-61):
1. Make motion observable in play: first pass built (the capture tools, section 5). Still to prove "one cut, a parry and a Clyde transition".
2. Paired contact: both wrists meeting at a guard or parry. Not started. The doc says not to extend support to every clip before the user reviews Grounded versus Elastic.
3. Primary impact coordination: join CS-239's event and table design; not started.
4. Environment beyond fragments: intact-prop transfer and synchronised mechanisms, with the host authoritative. Not started. It joins CS-239 and the Props and Breakables work.

**Protocol.** `NET_PROTO = 17` (`js/net.js` line 25), "17 (CS-234 experimental branch): directed impact events and transmitted visual poses." BOARD's CS-238 line says new rig channels "wait for the CS-234 merge's NET_PROTO", so any new channel needs a protocol bump.

**Coordination.** `AGENTS.md` and `BOARD.md` put CS-238 (posing tools, the rig's limits, the pose golden) and CS-239 (the procedural impact system) first. Embodied's remaining steps overlap both and are meant to reuse their foundations.

---

## 5. The motion-capture tools (e)

### What they record

`dev/motion-capture.js` (63 lines) wraps `Game.draw` (`startMotionCapture`, lines 6-63; the draw hook is lines 37-51). It is dev-only and restores the hook in `stop()` (lines 53-62, and `restored` is recorded).

Per drawn frame (`frames.push`, line 46):
- `frame`, `label` and `section` (set by `markMotion(label)`, line 4), `realTime`, `heroTime`, `drawDt`, `gameState`, `mode`, `timeScale`, `hitstop` (`Time.hitstop`, line 47).
- `camera`: position, quaternion, fov.
- `actors`: the local player plus up to `maxActors - 1` nearest enemies (lines 42-45). Per actor (`actor`, lines 24-36):
  - identity and state: `id`, `role`, `hero`, `type`, `remote`, `state`, `onGround`, `alive`, `hp`;
  - `root`, `yaw`, `velocity`;
  - `clip` and `overlay`: name, time, duration, contact marker and phase ("before/after contact marker"), `overlayWeight`;
  - `attack`: active windows, cancel, time;
  - `authoredPose` (live evaluated, not the source key), `gameplayJoints`, `visualPose`, `visualJoints`, `figureMatrixWorld`;
  - `support` (foot, weight, anchor, error) and `contact` (target id, applied, predicted gap, bindAge) when the visual layer is applied;
  - `freeze` (`frozenT`, `parryWin`) and `visualLayer`.
- `clipDefinitions`: every observed clip's keys (time, pose, ease, chain), keyed by the name in `A` or `E_CLIPS` (lines 10-11, 17-23).
- Bounds: `maxFrames` (default 1800, limit 7200) and `maxActors` (default 4, limit 16); overflow is counted as `droppedFrames` and `omittedActors`. Errors are kept, not thrown.

`dev/tools/motion-report.mjs` (38 lines): `summarizeMotion` (lines 4-25) gives `sampledFrames`, `correctedFrames` (frames where any authored channel differs from the visual one), `heldFrames` (time scale 0 or a local freeze), `maxWrist`, `discontinuities`, `transitions` and per-frame `tipStep`, `footStep`, `wrist`, `changed`. `motionMarkdown` (26-37) writes the readable index: transitions (first 60), the twelve largest body corrections, and the note that the numbers are "observations, never an animation-quality score".

### What they do not record
Partner puppet, cloth vertices, the deformed mesh (only the figure inputs and transforms), audio waveforms, GPU output, and real-device performance (`docs/EMBODIED_COMBAT.md` line 170). The contact marker is authored timing, not proof of a hit.

### How to run

```sh
node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --arg mode=A --out dev/shots/motion_review_A
node dev/tools/motion-capture.mjs dev/scenarios/motion-review.js --arg mode=B --out dev/shots/motion_review_B
```

- Any harness scenario works: `node dev/tools/motion-capture.mjs <scenario.js> [--out path] [--arg k=v] [--max-frames n] [--max-actors n] [--seed n] [--swiftshader]` (`dev/tools/motion-capture.mjs` lines 3, 9-12, 15-16).
- Outputs `<out>.json` (the full capture, the summary, the scenario's result) and `<out>.md` (the index), plus the scenario's own sheets. Default output: `dev/shots/motion-review` (ignored by git). The script records the git revision and whether the tree was dirty (line 25), and exits with failure on any error or zero frames (line 30).
- `motion-review.js` (40 lines): `mode` A or B (default B); sets `embodiedMotion` to `mode` and `embodiedImpact` to A (line 3). Vee: playground 9, a run into a ronin and three cuts, then a 360-frame parry exchange with `Input.press('parry')` whenever `Combat.pending` (lines 19-31). Clyde: idle, run, jump, landing, three shots (lines 33-38). It writes the sheets `motion_review_vee_<mode>.png` and `motion_review_clyde_<mode>.png`.
- To read: the `.md` first, then the exact frames in the `.json`, then the sheets. Use `markMotion()` from `dev/motion-capture.js` to name sections in another scenario.
- Recorded results (`docs/EMBODIED_COMBAT.md` line 172): A records 714 draw calls with zero corrected frames; B records 488 corrected frames, maximum wrist displacement 6.094 cm, and 15 clip definitions. Both end at the same health, ammo, state and position.
- A focused check exists in `dev/checks.js` (23 lines added with the tool; `git show --stat 5d3c1a3`).

### How far they reach for the eight
- Items 1, 2, 7: `authoredPose` against `visualPose`, `support`, `footStep`, `wrist` per frame already show each correction (the scenario's Vee cut and parries cover it).
- Item 3: `clip.time` against `clip.contact` per frame gives the freeze frame, but the scenario does not set `hitFrame`; it must be set (`Variant.set('hitFrame', 'peak')`) in a scenario.
- Item 5: `hitstop` and `freeze.local` per frame measure freeze length in drawn frames, but only at the harness's fixed clock (the doc says that is not performance).
- Item 6: `onGround` and `root` show air; the scenario has no air move.
- Item 8: the scenario has no Vee run, so it cannot show the seated run until one is added (with `veeGait` on and off).

---

## 6. What this means for the plan

- Build the eight as extensions of `embodied.js` where they are pose-only (items 1, 2, 6, 7), and as `player.js`/`time.js` changes where they touch timing and freeze (items 3, 4, 5). Do not write a second layer: `Embodied.step`, `receive` and `ContactRig` are the pose path; `hitFrame`, `veeGait` and `rigLimits` are CS-238's options.
- Item 2's enemy part is already `bodies.js` `hitSpring`. Build on it rather than duplicate it, and check the Player path separately (it has no equivalent).
- The magnitudes of item 2's reactions look small on the constants (a few mm of hip dip, under 1 degree of head snap for a player hit). That is arithmetic; the x-ray and the play camera should confirm before any number is chosen.
- Settle rule 2 against item 5 before building the freeze change. Q139 is the decision.
- Test `hitFrame` with the contact-keyed compensation together (the phase shift noted in section 2, item 3).
- Ownership: CS-238 (posing, rig, legs) and CS-239 (impact) are first per `BOARD.md`. Embodied's remaining steps are meant to join them.
- Not checked here: any run of the options, any render, the phone, the user's feel. This survey read code and docs only.
