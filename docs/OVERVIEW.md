# Counterstance, start to finish

The whole game as designed after the answers of 2026-09-25, walked from launch to the credits. Detail lives in `GDD.md` (chapter numbers in brackets), and this file must never contradict it.

**Tags:** [S] settled · [P] proposed · [O] open · [L] waits for the lore session · [built] exists in the prototype in some form.

## The documents

| File | What it is |
|---|---|
| `GDD.md` | The design. **Source of truth.** |
| `OVERVIEW.md` | This walkthrough |
| `QUESTIONS.md` | Everything still undecided, including conflicts and the parked lore list |
| `RESEARCH.md` | How the referenced games actually work (Pathfinder, Cloud, co-op hit feedback, Doom Eternal) |
| `CHANGELOG.md` | Every implementation pass |
| `VISION.md` | Historical |

---

## 1. Launch and the title screen
- A one-line photosensitivity notice at first boot [P]. Then a minimal title screen in Sifu's style [S] (the prototype's is text-heavy [built, to redo]).
- **Menu:** Continue · New Game · Chapter Select · Arcade · Tutorial · Options · Quit [P, from the settled pieces].
- **Options:** Last of Us-level configuration. Full rebinding for every controller [S], and every effect can be tuned down to calm or up to crazy [S].

## 2. Starting a game
- **One difficulty,** plus an optional one-hit-death setting [S].
- **Solo:** both heroes are always there. You control one, the AI controls the other, and you can take over either at any time, FF7 Remake-style [S].
- **Co-op:** a second player takes the other hero. It comes much later, after the single-player basics, and it is online only [S].

## 3. Learning the game
- **A separate tutorial mode** [S]. The story never stops to teach; you learn it the hard way. There are no glints, so enemies are read from their bodies and their sounds [S].

## 4. The story
- A linear story in levels. Everything about it is [L]: the tone, the setting, the heroes, the villain, the levels, the ending.

## 5. A level
- About 30 minutes, following Sifu's level philosophy [S].
- **Traversal sections:** the movement is the challenge, and the environment is the danger (and parryable) [S].
- **Fight rooms, set pieces, bosses** (as many as testing needs, up to five phases) [S].
- **Inside a level:** shortcuts, branches and secret rooms with bonuses or powers [S].
- **Death:** a free retry from the start of the room [S]. A fall without the dive can kill; a dive never does [S]. Falling off costs health [S].

## 6. Moving
A weighty toy [S] (chapter 1):
- NieR's walk, run, dash, jump and double jump;
- sprint, and a **charged sprint** that can burn parries for speed;
- Apex's slide and Pathfinder's swinging grapple;
- Titanfall's wall-run chains, Apex's short climbs, vaults;
- **no fall-speed cap:** the **dive** ignites a Tanjiro-style fall into a superhero landing that scales without limit and costs you health (never below 1 HP).

The kit **unlocks over the game** [S]; what and how is [O] (chapter 12).

## 7. Fighting
- **Camera:** close (Elden Ring), pulling back with speed and spectacle, never turning on its own. Soft lock for aiming, hard lock on a key [S].
- **Parry:** always available. One parry for everything, the chain, the Wall, lights out [S, built]. Parried projectiles fly back at their shooter; parried hazards fly at your target [S].
- **Enemies guard:** mashing gets you deflected and countered. Parries crack their posture, and opened enemies fall fast, with finishers you can cancel [S]. No cap on how many attack at once [S].
- **Attacking:** Cloud-style context attacks [S, details O]. The charged attack goes: pass-through slash → launcher, then a juggle, then a dive-slam → a beam → beyond [S]. Air combat is extended by abilities [S]. Damage numbers are on and can become absurd [S].
- **The perfect dodge:** slow motion in solo, real time in co-op [S].

## 8. The payoffs
- **Stored parries** are the currency (its name is [L]). How to show a count that's readable and endless is [O].
- **The Counter:** hold to charge, with no limit. Needs at least 6. Its tier decides its form, from a single-target cut upward. Get hit while charging and you lose everything: charge, parries and streak [S]. Co-op Counters merge, with co-op-only tiers [S].
- **Abilities:** a gauge each, filled by parries and hits. Each ability scales with the parries you put in, and can target anyone, including by mistake [S]. Heal, shield your partner, beam, launcher, utility supers, synergy moves [S]. The radial's details are [O].
- **Healing** comes only from the heal ability [S].

## 9. Between levels and after the credits
- **Chapter select,** Doom Eternal-style: per-level records, secrets found, challenges [S].
- **Arcade** stays [S].
- There's **no New Game+** and no other difficulty [S].
- **The credits:** [L].

## 10. Co-op
Planned for much later [S]:
- cover, and your Wall protects your partner;
- merged Counters, relay, synergy abilities;
- a downed partner gets back up only through the revive ability (about 12 parries); both down means a retry;
- friendly fire from basic attacks only;
- a small partner view on the HUD.

Time effects are solo-only. Co-op uses local hit-stop (you and the enemy in the exchange), plus camera and sound, as its alternative [S/P].

## 11. Look and sound
- **Characters:** the current rim-lit silhouettes, with no faces [S].
- **Levels:** Sifu's lighting, with a palette per level [S].
- **Animation:** procedural, as now [S].
- **Sound:** all synthesized, no voice [S].
- **Music:** made in-house from your references, and dynamic. The club's music syncs to the fighting [S].

## 12. Tech
- **Web tech,** eventually inside our own lightweight native wrapper [S].
- **Performance target:** 120 fps on iPhone 15 Pro-class hardware (a benchmark; the platforms are Mac and Windows) [S].
- **The team:** you and me.
