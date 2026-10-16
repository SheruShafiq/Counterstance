# Tombaugh: environments that participate in play

## 2026-10-04 · Physical sandbox extension

The user approved the destruction ("INCREDIBLE work on destruction!"). CS-192 adds Explore fights/powers/rebuild controls, material FX/SFX, parryable cascading floor collapses, persistent surface scars and shaped beam trenches. Long facade panels share wall-run contact; reachable skyline towers have breakable collision. Floor holes still end at the -6 m foundation. New sound/impact feel and phone performance await playtesting; this approval does not settle every environment's art or traversal.


2026-10-03 · CS-185. Source: the current `Storyboard.md`, `LORE.md` (latest decisions supersede older drafts), and the private `PROJECT0.md`. No changes to the plot or Project_0.

**The user's correction:** “The quality is dogshit, its waay too dark, its not destructible.” “DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!” The first pass failed this: its architecture was permanent collision under dark decorative instances. This rebuild replaces that architecture.

## What the town is

Tombaugh grew around an industrial plant. It was sold as a honeymoon destination, declined, and now makes do through maintenance, salvage and aftermarket repairs. Its structures are functional underneath the presentation its inhabitants put on them. The playable spaces therefore use visible frames, infill panels, service access, repaired equipment and separate ornamental lighting. Destruction exposes that structure.

The Heart's visible forms are shielding and radiators. They are not a giant black hole. Personal implants and suit reactors are not town power sources. Reactive vessels are pressure hardware; smashing one does not invent a nuclear catastrophe. The outer works shown here contain retired shielding, keeping the live-ring cut in the finale separate from ordinary exploration.

Night is retained, but darkness no longer hides the floor, walls or routes. Warm fixtures, cold service lighting and more readable materials establish depth. The parry still blacks out the world. Beauty here needs to come from visible architecture, light and the life of this town; quality is awaiting the user's judgment, not marked approved.

## Ten authored spaces

| Location | Its story | Routes and things to do |
| --- | --- | --- |
| Chapel square | The wedding, the sheltered, the unnoticed antennas; the Heart above the square | Enter the ribbed nave; climb the stair and service terraces; grapple the bell tower. Pew rows, walls, roofs, glazing, lamps and signs break. |
| Long streets | The neon walk to the club teaches movement | A long clear sprint line, service terraces at 4.2 m, upper crossings at 8.4 m, long wall surfaces and low slide passages. Break a window to enter a hollow room. |
| Club | Motor-off dancing becomes the first outbreak; escape through a wall | Open dance floor with columns carrying a surrounding mezzanine, two stair approaches and a rear crossing. Shoot bottles, cut the service wall, remove supports, dive through the paving. |
| Home / garage | Their shared work and their hope of two seats | Two cluttered workbenches, repaired hardware on shelves, Stuxnet print, OFF THIS ROCK jar, a stair to the sleeping loft and a breakable roof. |
| Scrapyard | Their sandbox, salvaged hardware, experiments | Stacked structures, intermediate crossings, 24 m crane gantry and suspended load. Pressure vessels give an environmental source of parryable fragments. |
| Lower ring | Daily shopping, then the timed wave and Hal | Food-stall canopies around a broad street; stalls become stepping points below the upper crossings. Canopies and storefronts are physical. |
| Outer works | Their childhood salvage work, braces every two metres | Repeating braces with lighter infill, overhead pipes, side maintenance decks, two stairs and crossings. Stronger braces and weaker retired panels respond differently to force. |
| Honeymoon strip | Dead resorts; a second Playground made of ruins | Hollow hotels, breakable heart-shaped ice pools, roof equipment, terrace routes and high crossings. Plenty of height for grappling and dives, plus room on the promenade for Counters. |
| Port | Grounded travel, Rafe's two tickets | Empty seating, a ribbed departure hall, glazed walls, side galleries and gate arches. Break the waiting room without losing the exits. |
| Quarantine line | Long streets through their own customers | Staggered barriers, service passages and elevated routes toward the hub. Street barriers can be vaulted, cut or blasted apart. |

## One physical object per panel

`TownStructure` stores the panel's visible transform, health, collider, material and supports together. The renderer batches panels by geometry and material. Damage removes the rendered instance and its collider together. Stairs use short slope colliders to preserve the run; destroying a stair removes its slope too. Small visual paving joints have overlapping collision so the player's centre cannot fall through a seam.

- **Cuts:** closest points on nearby panels are checked against the hero's actual attack sector. Each attack damages a given panel once.
- **Shots:** the muzzle's world hit damages the contacted panel. Ordinary rounds count; destruction is not restricted to a Counter.
- **Bodies and movement:** thrown enemies use the existing wall-impact path. Fast movement can shatter thin glazing, while structural walls remain usable for wall-running.
- **Area / line impacts:** existing slams, dives, explosions and Counters call through to the same panel damage. Line attacks query their swept path. Existing Arcade/Playground destruction stays separate.
- **Supports:** dependent parts fall when too few of their supports remain. Floors carry upper columns, columns carry slabs, and attached fittings follow their structure. This is authored support propagation, not a rigid-body building simulation.
- **Consequences:** lamps/signs lose reflected light when broken. Pressure vessels rupture after 0.38 s, damage their surroundings and throw eight parryable fragments. Some falling structural pieces become the existing parryable debris threats.
- **Paving:** real holes lead to a service bed six metres below. Ice uses the same damage/collision rule. The bed is the level's fixed deep foundation; this is not unlimited excavation. Exits also work from that lower level so destruction cannot remove the ability to travel.
- **Rubble:** reuses the existing tumbling/settling rubble pool and its budget. Removing old cosmetic rubble does not rebuild damaged architecture.

## Co-op and restarting

Since protocol 11 (17 now, js/net.js), either player can request damage. The host changes health, resolves support loss and returns the exact removed panel IDs. Guests reproduce that result; they do not independently decide structural collapse. Reconnection receives the current damaged state. A retry restores architecture and collision. Damage is not stored in the campaign checkpoint file or retained when reloading a district.

## Settings and remaining work

**Things that break** controls destruction, **Rubble that stays** bounds debris, and existing motion/marks/flash settings govern the reused effects. **Town visibility** controls surface brightness; **Town reflected light** controls local illumination from fixtures. Lights obey the existing parry blackout.

The town uses procedural geometry and materials. Final art, full room furnishing, crowds, the dance, later scripted events and the AI companion are not completed by this environment pass. The distant skyline is background scenery. Physical iPhone performance and prolonged co-op play still need the user's hands. Brief build checks are recorded in the changelog; no broad regression sweep was run, following the user's instruction to focus on systems.
