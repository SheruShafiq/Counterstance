# Reference research

Notes on the games and scenes the user refers to, so designs are built on how they actually work. Sources are at the end of each section. Checked 2026-09-25.

## Pathfinder's grapple (Apex Legends)

- **Aim and range:** fires a hook at a surface. A crosshair dot turns blue when the target is in range. The maximum range is about 21 m.
- **Straight pull vs swing:** aim straight at a surface and you're pulled toward it. Aim to one side and you **swing** in that direction instead.
- **Letting go:** the rope snaps once the angle between the hook and the body passes 90°, and you keep your momentum. That's deliberate: it's what makes swinging work.
- **Jump timing:** jumping a split second after the hook attaches gives extra momentum. That's the "arc" the user described, versus a flat pull.
- **The slingshot:** hook the ground just ahead while jumping and tilting the camera up, and you're launched forward faster than a sprint, over low obstacles.
- **Cooldown:** its length grows with how far the grapple carried you, mostly horizontally. It stops growing when you slow back to sprint speed, or after 5 s.
- **What this means for us:** GDD 1.9. The open question is whether we copy the distance-based cooldown or keep our surface-reset charge.

Sources: [TheGamer grapple guide](https://www.thegamer.com/apex-legends-pathfinder-grapple-guide/) · [Apex Legends Wiki: Pathfinder](https://apexlegends.fandom.com/wiki/Pathfinder#Grappling_Hook) · [Apex Movement Wiki: fundamental grapple tech](https://apexmovement.tech/wiki/tech/Legend%20Tech%3EPathfinder%3EFundamental%20Grapple%20Tech%3EBasic%20Grapple%20Tech%20page) · [esports.gg Pathfinder guide](https://esports.gg/news/apex-legends/pathfinder-guide/) · [Dexerto grapple tips](https://www.dexerto.com/apex-legends/best-tips-for-using-pathfinders-grapple-in-apex-legends-1417430/)

## Cloud's moveset (Final Fantasy VII Rebirth)

- **Basic string:** five hits. The fourth, an upward slash, pops small enemies into the air.
- **Two modes, one button:**
  - **Operator mode:** mobile, aerial and ranged, with slightly less melee damage. Holding attack is a spinning slash that pulls in and damages enemies around him.
  - **Punisher mode:** stronger single-target attacks, and he automatically counters melee attacks while guarding. He moves slower and can't block ranged attacks. Holding attack is a heavy strike that sends him into Berserk.
- **Attacking after a dodge-roll** is a different combo: a ranged magic combo of energy blades at distant targets. *Holding* attack during it sends Cloud flying at the target for a mid-air thrust.
- **Lunging:** attacks close distance to the locked or soft-locked target.
- **What this means for us:** GDD 3.1–3.3. Context changes what attack does (after a dash, held from the start, held mid-combo). A Cloud-style mode switch is one candidate answer to "a heavy-attack button?".

Sources: [Final Fantasy Wiki: Cloud (Rebirth)](https://finalfantasy.fandom.com/wiki/Cloud_Strife_(VII_Rebirth_party_member)) · [Operator Mode](https://finalfantasy.fandom.com/wiki/Operator_Mode_(VII_Rebirth)) · [Punisher Mode](https://finalfantasy.fandom.com/wiki/Punisher_Mode_(VII_Rebirth)) · [Gamer Guides: Cloud combat](https://www.gamerguides.com/final-fantasy-vii-rebirth/guide/characters/cloud-strife/cloud-combat-guide) · [TheGamer: how to use Cloud](https://www.thegamer.com/final-fantasy-7-vii-rebirth-cloud-combat-battle-moveset-abilities-guide/)

## Impact without slowing time (for co-op)

- A study of action games found that **impact feel rests on three things together: hit-stop, sound coherence and camera control.** Leaving any one of them out weakens the whole.
- Developers note that freezing the world on every hit feels bad with many enemies. They save it for heavy hits, and some use a frame-skip instead of a full stop.
- **Monster Hunter** applies hit-stop to the hunter's own attack only, and monsters keep moving. Players complain when a monster keeps attacking through a long freeze.
- **What this means for us:** GDD 18.2.
  - Freeze **both** bodies in the exchange (you and the enemy you hit or parried) rather than only the attacker. That avoids Monster Hunter's "it hit me during my freeze" complaint.
  - Leave the rest of the world and your partner running.
  - Carry the rest with camera (punch-in, directional shake) and sound (a duck and a bass hit), the other two parts of the triad.

Sources: [Lin et al., "Features of impact feel" (2022)](https://faculty.washington.edu/zkwen/articles/lin22features.pdf) · [arXiv 2208.06155](https://arxiv.org/abs/2208.06155v1) · [itch.io developer discussion](https://itch.io/post/5731835) · [Steam: "Hitstop is annoying at times" (Monster Hunter Wilds)](https://steamcommunity.com/app/2246340/discussions/0/596268332586453585/)

## Doom Eternal's mission select (for chapter select)

- **Replay:** mission select replays any level at any time. Nothing is missable: collectibles can be found after the story.
- **Per mission:** it shows how many of each collectible you've found there. Each level holds 13–25.
- **Challenges:** from the third mission on, each level has three challenges, each unlocking a reward. Secret encounters and gates add to a per-mission counter that also pays out upgrades.
- **What this means for us:** GDD 11. Per-level records (longest streak, biggest Counter, highest landing), secrets found, and per-level challenges can feed the progression system (chapter 12).

Sources: [Attack of the Fanboy: mission select](https://attackofthefanboy.com/guides/doom-eternal-mission-select-how-to-replay-missions/) · [TechRaptor collectibles guide](https://techraptor.net/gaming/guides/doom-eternal-collectibles-guide) · [PowerPyx collectibles guide](https://www.powerpyx.com/doom-eternal-all-collectible-locations-guide/)

## Iansan's Thunderbolt Rush (Genshin Impact)

- Holding the sprint button switches her into **Thunderbolt Rush**: much higher movement speed and jumping power for a while.
- In the rush she makes **flying leaps off the terrain**, with their own animations, and can spend extra resource (Nightsoul points) to cross water or lava.
- **What this means for us:** GDD 1.3, the rush. Hold Shift to launch into it from a standstill or mid-sprint, jumps get their own animations, and stored parries play the part Nightsoul points do.

Sources: [Genshin Impact Wiki: Iansan](https://genshin-impact.fandom.com/wiki/Iansan) · [esports.gg: Iansan kit](https://esports.gg/news/genshin-impact/genshin-impact-iansan-kit-skills-and-more/) · [Prydwen: Iansan](https://www.prydwen.gg/genshin-impact/characters/iansan)

## Tanjiro's fall (Demon Slayer)

The user's reference for the dive: a long fall onto a demon, where the wind grows louder and louder until his surroundings and feet ignite from the speed. It's the model for GDD 1.5–1.6: sound that rises with speed, fire that appears past a threshold, and an impact that pays it all off.
