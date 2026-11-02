---
name: counterstance-project-vision
description: "Counterstance is the user's long-running game; the 3D Three.js build is the chosen base; co-op and all-platform are hard requirements; where every earlier iteration lives"
metadata:
  node_type: memory
  type: project
  originSessionId: a68508dd-034b-486b-b340-e254bc86682a
  modified: 2026-09-24T17:51:00.195Z
---

As of 2026-09-24 the user is committing to **Counterstance** as a real game, built forward from the 3D build, now THE one project: repo `SheruShafiq/Counterstance`, PC folder `D:\code\MeProjects\Counterstance` (the old `Counterstance3D_Opus5.5_Test` and 2D `Counterstance_Opus5.5_Test` folders were retired 2026-10-02 into `D:\code\_archive`; see BOARD.md "One project") (published artifact https://claude.ai/artifact/QMzeyQXX1oijjZkzVEzghH). The 2D build next to it is a reference, not the path forward.

Hard requirements the user stated:
- **Co-op.** Non-negotiable ("my wife will kill me if it isn't"). Their original Unity README wishlist also listed local co-op, online co-op and PvP.
- **Playable on all platforms.**

Earlier iterations to learn from. They asked me to study these but not treat them as gospel, since many decisions came from technical or time limits:
- `D:\code\ashina`: the latest web build (Vite/TS/three), and the best parry and auto-parry ("carry"). Read `docs/HISTORY.md`, `ROADMAP.md`, `AGENTS.md`. Its visuals and SFX were failures in their eyes, except the synthesized parry.
- `C:\Users\Sheru\Counterstance`: the original Unity 6.4 project. Only the docs and design matter: `Docs/GDD.md`, `README.md`. It holds the counter ladder (Counter → Super → … → God Slayer → ?????), the party-of-three idea (each hero a movement specialist, real-time switching, stagger roles), the Sifu "The Club" neon mood, and "enemies are fast, not feinting".
- `D:\code\MeProjects\Counterstance web` and `Counterstanc web CODEX`: small three.js locomotion ports of the Unity movement model.

**Why:** they've rebuilt this about five times. This is the first build that feels and looks right, so it's the base.
**How to apply:** preserve the approved feel (see [[counterstance-feel-feedback]]). Design every new system for co-op from the start. Weigh platform reach in tech choices. Read `docs/VISION.md` in the 3D repo (the plan and the open decisions) before proposing changes.

Decisions on 2026-09-24 (full list in docs/VISION.md): same-screen co-op first, then online; two players; Mac + Windows; a linear story with Sifu-style levels (they want a Club-like level) and Sifu's art style; one-hit death only as a difficulty option; KEEP the command menu (its purpose is undecided); more enemies for two players. Still unsure: an NPC partner for solo play.
Update 2026-09-24 (later): keep the current character art and take Sifu's LIGHTING and level-design philosophy for levels, not a 1:1 copy. The party is always two heroes, because the story needs both. The command menu is fused with the counter ladder, and the charge/greed/interrupt risk must survive. The user wants everything documented: log every pass in the 3D repo's docs/CHANGELOG.md, and record decisions in docs/VISION.md ("Decided" overrides earlier sections).
Update 2026-09-25: the user wants the design settled through back-and-forth BEFORE more implementation, with few features until the basics are down. docs/GDD.md is the baseline, with sections marked SETTLED / PROPOSED / OPEN. Pending polish feedback is listed in CHANGELOG. Another model added story mode (level.js, Night One), menus, a movement overhaul and a perfect dodge in commit bf22746.
Update 2026-09-25: docs are GDD.md (source of truth), OVERVIEW.md (start-to-finish walkthrough and a numbered register of open questions; keep in sync with the GDD), CHANGELOG.md, and VISION.md (historical). Settled 2026-09-25: the Counter and abilities are two systems (FF7R ATB-style abilities in a real-time radial menu with no slow-mo; a streak-fed Counter with no ceiling); enemies have a guard; the grapple (any surface within 25 m, one charge restored on landing, can grab enemies and your partner).
Update 2026-09-25 (after the 131 answers): the GDD holds the full answers. Durable rules: NO glints or telegraphs (learn it the hard way); one difficulty plus an optional one-hit death (no easy modes, no assists, no NG+); the camera never turns by itself and every assist can be disabled; time effects are solo-only (co-op gets alternatives); damage numbers on; no auto-healing; the solo partner is an AI you can take over (FF7R); procedural animation stays (no Cascadeur); all audio synthesized, no voice; target 120 fps on an iPhone 15 Pro; a separate lore session is pending (the open list is in docs/QUESTIONS.md).
Update 2026-09-25: Counterstance is set in the universe of the user's years-long story **Project_0** (repo: github SheruShafiq/project_0, local copy D:\code\MeProjects\project_0; the local copy has newer uncommitted drafts). Study notes are in the 3D repo at docs/PROJECT0.md. Do not spoil Project_0's God/GodTube reveal. Do not copy personal details from its README.
Update 2026-09-25 (lore): Counterstance takes place in Love Town, a faded honeymoon colony on Pluto's heart-shaped glacier, before Project_0's war. The heroes are newlyweds: he is ranged, she is melee. The aliens hack people and the locals think it's a virus. The finale is a duel between the partners (in co-op, the players really fight); in canon she survives. Then a revenge fight against the alien agent, and the survivor reaches Earth as the first to report the invasion (the credits roll over the broadcast). The resource is "Weight". Full record in docs/LORE.md.

Co-op first test (2026-09-25, js/net.js): WebRTC peer to peer, no server; the handshake codes are pasted by hand (F2). The host owns the world; enemies target the nearer hero; blows at the guest are judged on the guest's machine; FX and sounds are replicated. The user wanted to play it that night on two MacBooks with their wife. Asking "why??" when I scoped out nearest-target and effect replication taught me: don't pre-emptively cut obvious features for time; build them. The local-file copy needs <meta charset="utf-8"> prepended (the build strips it for the artifact host).

Co-op pass 2 (2026-09-26), after a real night's play (the user and their wife, two MacBooks):
- Connect by room name via PeerJS; the manual codes are only a fallback. Keep connecting frictionless: "don't need that kind of security for a local small test".
- Co-op deaths go down and get revived (proximity, or Mend with Q). Mend turns Weight into health, and past full into overflow.
- Friendly fire (basic attacks only; a friendly parry pays no Weight).
- Arcade is THE co-op mode: named waves with twists, bosses every 5th, elites, a shared score.
- The user found the constant rain hiss annoying: there's now a Rain and wind setting (default 30%). Keep ambient loops quiet by default.


Co-op pass 3 (2026-09-26): the user asked for an "extensive review" to polish Arcade and the Playground (practice) for two people SIDE BY SIDE on two MacBooks, untested by them. Durable choices:
- One Connect button (the first to press it hosts), auto-reconnect, version check.
- Playground stations are personal: number keys and restarts move only you.
- The partner's own sounds play through a quieter bus ("Partner's sounds", 60%), because side by side you also hear their laptop.
- Friendly fire is a sting only (no streak or Weight loss).
- IN STEP (parry together) rewards playing as a pair.
- Story is blocked while connected.
- Test co-op with two preview tabs driven by the dev harness (the pane pauses rAF when hidden). ALWAYS also test the built single file: a top-level `Object.assign(Game, …)` in a script that loads before game.js is fatal in the bundle.

After the second night (2026-09-26), from the user:
- Co-op networking is "phenomenal" and "INSANE". Don't churn it.
- **Deploy by pushing `main`.** Vercel project "counterstance" deploys https://counterstance.vercel.app. The GitHub repository moved to SheruShafiq/Counterstance. There are no more HTML exports: the user asked "why are we doing weird html exports".
- Decisions:
  - Friendly fire is OFF by default (the host decides).
  - Both down ends the Arcade run.
  - The glints stay.
  - Enemies guard basic attacks (mashing gets deflected and countered).
  - The ability menu is on Q (hold) with F to use, and E stays the Counter.
  - Air strings never auto-slam (C slams).
- The user wants lots of settings, and unique SFX/FX for every action; reuse only where it helps.
