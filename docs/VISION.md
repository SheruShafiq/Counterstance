# Counterstance: where it goes from here

> **Historical (2026-09-24).** This was the first proposal after studying the earlier builds. It is kept for its reasoning, but it is no longer maintained, and several of its recommendations were overruled (the command menu stays, Nights became a linear story, and more). **`GDD.md` is the source of truth.**

Written 2026-09-24, after studying every earlier build: the Unity project, the two web locomotion ports, Ashina, and the 2D and 3D Opus builds. This is a proposal to react to, not a spec. Anything marked **Decision** is yours to make. My recommendation is next to it.

---

## What every iteration was reaching for

Five builds, three engines, the same game underneath. These ideas appear in every version, so they are the spine:

1. **The parry answers everything.** Anything that can hurt or hinder you can be parried. Unity had blade parries, Ashina made it a rule ("you can parry the sun"), and the Opus builds route bullets, beams, lightning, debris and falling buildings through one resolve function. Keep one damage funnel, with no second way to lose health.
2. **One read carries a barrage.** Unity: parry a chain's first hit and the rest auto-parry for 0.5 s. Ashina: the carry, refreshed by every answered blow, from any attacker and any direction. Opus: the Wall. It has survived every rewrite because it is the best feeling in the game.
3. **Success escalates without a ceiling.** The Unity README's counter ladder (Counter, Super, Ultra, Apex, Fury, Death, Black, Void, God, God Slayer, ?????), Ashina's "one more parry", and the Opus tiers and debt.
4. **Enemies are fast, not deceptive.** From the Unity GDD pillars: no Souls-style delayed attacks. The difficulty is speed and density, never a trick.
5. **Movement worth practising.** NieR dashes, Apex slides, Titanfall wall-runs, a Demon Slayer superhero landing.
6. **Anime impact.** Ufotable's Demon Slayer and Fate, JJK and Fire Force: impact frames, blackouts, sparks and silence before the boom.
7. **Together.** Local co-op, online co-op and PvP were on the very first wishlist.

## What was a workaround, and can go

| Decision in an earlier build | Why it existed | Now |
|---|---|---|
| Hover-jet mecha samurai (Ashina) | Procedural legs looked broken on a realistic body | The ink-silhouette style reads legs fine. **Drop.** |
| FF7R command menu at 0.1× time (Ashina) | A way to spend the charge pool | You can't slow the world for one player online. **Drop.** Spend debt through the Release. |
| Separate ATB reserve (Ashina) | An early economy idea | Already shelved by you. **Stays dropped.** |
| One-hit death (Unity GDD) | A minimal prototype loop | Fights co-op revives and learning. **Keep "losing costs seconds", with health and a downed state.** |
| Stamina, stats, items, summons, elemental reactions (Unity wishlist) | Genre defaults | The brief rules out a stamina economy and a gear treadmill. **Drop.** |
| Perfect-dodge beam reward (Ashina) | A second, easier defence | Competes with the parry ("not a dodge game"). **Keep the dash as movement only.** |
| Unity + Cascadeur pipeline | Real engine, real animation | Tooling friction for LLM-driven development was the real blocker. **Stay on the web stack**, where everything is text an agent can author and test. |

## The game, in one paragraph

*Counterstance* is a co-op sword game about answering. You and a partner fight across the rooftops of a burning city that is trying to kill you: swordsmen, gunners, brutes, dancers, casters, lightning, artillery, collapsing towers. Every threat can be parried. Read the front of a barrage and your blade answers the rest in the dark, lit only by its sparks. Every parry is a debt the enemy owes you, and when it comes due you release it, alone or together.

---

## The parry (as built today)

These rules are now settled in the 3D build and should carry forward unchanged:

- **Timing:** a 150 ms window, plus 70 ms of grace for a blow that lands just before the press. A press that catches nothing rusts for 380 ms, and re-pressing an open window is a guess that rusts it. A press that catches something gives the guard straight back. That is Ashina's insight: the cooldown is spent by failure, not by use.
- **A timed parry is omnidirectional; a held guard covers the front.** This is also from Ashina.
- **One parry.** Pressed or carried, it is the same function, sound, look and freeze. Texture comes from the blow's weight (a heavy blow drives you back into a strain skid), never from whether you pressed.
- **The Wall:** opened by answering the front of a barrage. After that, every blow from anyone, from any direction, is answered for as long as they keep coming. No slow motion anywhere.
- **Lights out:** every parry cuts the world's light. Only the glint, the steel and the welding sparks stay lit, so a barrage is fought in the dark.
- **Sound:** Ashina's struck-steel ring, the parry you already approved.

## Co-op: designed into the parry, not bolted on

The danger in co-op for this game is dilution: a partner kills your attacker before you read it, or the screen gets too busy to know which blow is yours. Each mechanic below is meant to make two readers stronger than two solo players.

**Your blows are yours.** Each player has their own parry, streak, Wall and debt. The director gives each player their own attack tokens, so neither is ignored or swamped. Glints and edge chevrons are tinted by the target, so you can tell at a glance which blows are coming for you. This keeps the brief's "a crowd must stay readable" rule true for two.

**Cover ("I've got you").** When a blow is about to land on your partner and you're within about 4 m, you can answer it: press parry inside the window of *their* incoming blow, flash-step to their side, and take it on your blade. It's your parry (your streak, your debt, your sparks). Miss, and you rust like any other miss. You read the glint on their attacker, not on yours. This is the Rengoku-guarding-the-train moment, and it turns staying close into a skill.

**The Wall covers your partner.** While you're in a Wall, blows aimed at your partner within about 3 m are answered by you too. One read at the front of a barrage protects both of you.

**One gathers, one guards.** Gathering a Release is the deliberate risk: you're open while you charge. In co-op that becomes a loop: one player gathers while the other stands over them and covers.

**The Duet.** Release within about 0.6 s of your partner and the two Releases fuse. Your debts combine, the slash web is drawn by two blades taking turns, and it ends in a crossing cut. "If I'd parried one more time" becomes "if *we* had". The Duet gets its own rungs on the ladder.

**Relay.** Parry an enemy open (posture broken) and your partner's next hit on it is a relay: a crossing flourish and a debt bonus for both. It turns the party-of-three stagger roles into something two people can do.

**Down, not out.** At zero health you drop to one knee with your blade planted. Blows still come for you, and you can still parry them from the kneel: three answers and you stand, with a free counter. Your partner's parries near you count too. Only when both of you are down does the fight restart, and it restarts in seconds. The downed player keeps playing the core verb instead of watching.

**PvP, later.** Duels where both players' attacks are parryable by the other are the natural competitive mode, and they need a different netcode (rollback). Park it until co-op is proven.

### The party of three

The Unity README's idea was three heroes, each a movement specialist (grapple, wall-run, slide), switched in real time, with stagger roles. It still fits, but co-op changes its shape. **Decision:** my recommendation is to prove co-op with two players on the current hero first, told apart by rim colour and scarf. Then add heroes as movement kits that share the universal parry. With two players each picks a hero; solo play switches between them.

## Structure

The current build is arena waves on one rooftop. The brief's most interesting situation is "moving fast through a place that is actively trying to hit you", and the Unity GDD wanted short, intense runs.

**Decision:** my recommendation is **Nights**. A night is a run across the city: rooftop arenas linked by traversal gauntlets (the city attacks while you move: collapses, artillery, lightning, all parryable), ending in a duel with a named swordsman built around barrages. That fight is the Akaza fight: the whole boss is a test of the Wall. Each night is 10–15 minutes, and a death retries from the last rooftop. Keep the endless waves as an arcade mode.

## The counter ladder

Your original ladder becomes the names of the Release by debt: **Counter** at 3, **Super** at 8, **Ultra** at 14, **Apex** at 21, **Fury** at 29, **Death** at 38, **Black** at 48, **Void** at 59, **God** at 71, **God Slayer** at 84. At 100+ the name glitches into **?????** and keeps going. Each rung should change the Release's *form*, not only its size. For example, Black holds the ink impact frame through the whole cut, and Void opens the sky. That is the GDD's "vast variety of counters" pillar, and it gives "one more parry" a concrete next thing to see. Blade speed has a hard ceiling (Ashina measured 58 m/s before a swing reads as a teleport), so escalation comes from count, scope, body and presentation.

---

## Platforms and tech

**Stay on the web stack.** Three.js plus WebAudio synthesis is what produced this look and these sounds, it runs anywhere a modern browser does, and every part of it can be authored and tested by an agent as text.

| Target | Route | Notes |
|---|---|---|
| Windows / Mac / Linux | Browser, plus a desktop build (Tauri or Electron) for Steam | Keyboard, mouse and gamepad already work |
| Steam Deck | The Steam build | Gamepad works; needs 1280×800 UI and a performance check |
| Android / iOS | Installable web app (PWA), later Capacitor for the stores | Needs touch controls and a lower quality tier |
| Switch / PlayStation / Xbox | **Not reachable from a browser engine** | Would need a native port later. The architecture below keeps that possible, but it's a big project |

**Touch controls** suit this game: left thumb moves, a tap anywhere on the right half parries, a swipe dashes, and a press-and-hold charges.

**The code has to be restructured before co-op.** Today it's classic scripts sharing globals, with a single `Player`, `Cam`, `Input` and streak/debt state. The next step is TypeScript and Vite with ES modules (Ashina already works this way). It needs a fixed-step simulation separated from presentation, heroes as instances, input devices assigned per player, and a camera per viewport. The dev harness becomes automated tests: the scripted player, the mash-versus-read fairness check, and audio levels. Done right, this pass changes nothing you can see or hear.

### Netcode for a parry game

Parry windows are 150 ms, the same order as network latency, so the model has to be built around that fact:

- **Peer-to-peer over WebRTC.** One player's machine hosts. A tiny signalling service handles room codes, with a relay fallback for strict networks. It works browser to browser across every platform above.
- **The host decides what enemies do. Your own machine decides what happens to you.** Enemy AI and threat spawns are the host's. Each player's machine judges the blows aimed at that player against their own local input, with zero added latency. In co-op there's nothing to gain by cheating, so trusting the defender is safe.
- **The telegraph pays for the network.** An attack is announced when its wind-up starts, at least 420 ms before contact, which is longer than any reasonable round trip. Every machine therefore knows every contact moment in advance, and remote clients compress the wind-up so the contact lands on time.
- **Cover.** The covered player's machine already holds an unparried blow for 70 ms before it lands, as a grace window. With a partner in cover range, that hold stretches to cover the partner's latency, so a cover press can still arrive in time.
- **Couch co-op** runs the same simulation with two local players and a vertical split screen (post-processing per half, on a lower quality tier).

---

## Roadmap

| # | Milestone | You'll be able to |
|---|---|---|
| 0 | **Done today.** One parry, lights out, Ashina's steel ring, effect-decay fix, enemy wall-hop fix | Play it now |
| 1 | **Foundation.** TypeScript/Vite, per-player state, fixed-step sim, automated feel tests | Notice nothing, by design |
| 2 | **Couch co-op.** Two players, split screen; cover, the downed state, the Duet | Play it together on one machine |
| 3 | **Online co-op.** WebRTC rooms, defender-side parries | Play it together from two devices |
| 4 | **The first Night.** Traversal gauntlets, one boss duel, the counter ladder's Release forms | Play a full run |
| 5 | **Platforms.** Touch controls and a quality tier, Steam packaging, Steam Deck | Play it on a phone and on Steam |
| 6 | **More heroes.** Movement specialists | Pick different heroes |

## Decisions I need from you

1. **Couch or online first?** *Recommend couch.* It's the fastest route to playtesting together, and online builds on the same foundation.
2. **Two players, or up to three** (the party of three)? *Recommend building for two and leaving room for three.*
3. **Party of three:** still wanted? *Recommend deferring hero kits until co-op is proven.*
4. **"All platforms":** which matter most? PC/Steam, phones, or consoles? Consoles would mean a native port later.
5. **Structure:** arena waves or Nights? *Recommend Nights, keeping waves as an arcade mode.*
6. **Health or one-hit deaths?** *Recommend health plus the downed state.*
7. **Ashina's command menu:** keep or drop? *Recommend drop.* Slowing time doesn't work online.
8. **Scaling for two:** more enemies, or tougher ones? *Recommend more enemies with per-player tokens,* so both of you are always answering.

---

## Decided (2026-09-24)

These override anything above that disagrees.

- **Co-op:** same-screen first, online later. Two players.
- **The party is always two heroes.** The story needs both, so a hero can't disappear in solo play. Solo play therefore means an AI partner or switching between the two. Still open.
- **Platforms:** Mac and Windows (desktop builds).
- **Structure:** a full linear story. Level design and enemy distribution follow Sifu's *philosophy*: long levels, each one place, rooms of small enemy groups, a boss at the end. We make our own levels. We don't copy Sifu's, but we do make a club level in its spirit.
- **Art:** keep the current characters (ink silhouettes, crisp rim light). The stylisation is what hides the simple animation. Levels take Sifu's lighting language: a strong painterly palette and mood per location, and a neon club.
- **Death:** health and the current system by default. One-hit death is a difficulty option. A one-hit-kill boss is welcome.
- **Command menu:** keep it, fused with the counter ladder. The menu is where debt is spent on counters. The charged counter's risk must survive: holding to charge, getting greedy, getting interrupted.
- **Scaling for two:** more enemies, not tougher ones.
- **Parry chain:** independent attacks arriving close together must be covered. Implemented as a 0.3 s chain after every parry.

## Still open

- **Solo:** an AI partner, or switching between the two heroes?
- **How the menu and the charge fuse.** Working idea: holding the counter button *is* the menu. As you charge, the ladder rungs light up one by one (limited by debt), and a direction picks the technique at that rung. Release takes what you've charged; a hit takes it all. Time slows for both players while it's open. Online will need a different answer.
- **Story, setting and the two heroes.**
