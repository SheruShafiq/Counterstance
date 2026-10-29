# PITCH: co-op synergy without time (CS-034), 2026-10-29

The ask (HQ, 2026-10-29): "the game's own moves should make two players better together than apart". The user's own list (docs/STORY.md,
"Ideas: co-op synergy without time"): In Step, handoffs, merged Counters, covering fire. What it replaces: FF7 Rebirth's synergy, rejected
2026-09-28 because it is time-based (its Synergy Abilities wait on pips that fill from ATB actions, its Synergy Skills charge two ATB gauges:
a gauge you wait on, which two players can't share a clock for, rule 4). For HQ to pick.

## What is built today (js/net.js, measured by reading the code)

- **In Step:** both parry within 0.9 s of each other: +1 Weight each, 80 points (arcade), the word IN STEP, a thin pink thread between you.
- **Merged Counters:** both release within 1.5 s: both hit ×1.5 for 7 s, TOGETHER · ×1.5, a line of light between you, Sound.merged.
- **Cover:** a blow at your partner while you guard, parry or carry the Wall within 4.5 m is yours to take (COVERED, a pink slash, a clang).
- **The oath** (the story's synergy, canon): a downed hero's body parries for the one standing (oath.js).
- **With the solo partner** (CS-033) all four already run: it is a real second player over a link inside the page.

What's missing: every one of them is a *coincidence* or a *rescue*. Nothing lets one player *set up* the other, and nothing rewards reading
your partner's body over a whole fight. The user's two new ideas (handoffs, covering fire) are exactly the set-ups.

## The rule for all of it

**Player-driven** (rule 6): every synergy starts from a move one player chose and finishes with a move the other chose; nothing fires by
itself, nothing waits on a gauge or a timer you watch (FF7's lesson), no slow motion (rule 4: a handoff's "catch" is sold by a hit-stop under
55 ms, light and sound). **One read** (pillar 2): each has one sign on screen and one in sound, from the same family (the pink of co-op), so
two people talking over each other can still tell what just happened.

## The four, grown

1. **Handoffs** (new). A send-off, Clyde's kick or his breaker round, or a launcher, that sends an enemy within ~5 m of your partner
   *hands it over*: it trails a pink streak for 1.2 s. Your partner's next hit on it, if it lands while it still trails, is a **catch**: a
   guaranteed heavy (the hit table's heavy, GDD 1.3), the enemy's posture broken, +1 Weight to the pair. In the air it keeps the juggle (a
   launched enemy caught stays up: GDD 3.7b's "Vee's launchers lift enemies for Clyde's shots"). Vee's **Thunderclap** (Counter 3) takes every
   enemy her partner has handed in the last 3 s into its path, so a pair's set-up feeds her flash (the "map shared"). Read: the streak, a
   two-note "pass" (the sender's hit, then the catcher's ring a fifth above); fail: the streak just fades.
2. **Covering fire** (new). Clyde's rounds into an enemy that is fighting Vee (its target is her, within 4 m of her) **break its guard** and,
   in its tell, **cut the tell short** (a stagger, never a free kill): Vee gets in. The rounds that do it trail pink and ring off the guard with
   their own sound. It is the gun combat's co-op job (STORY.md), and it goes both ways: Vee's cuts on an enemy aiming at Clyde knock its aim off.
3. **In Step, grown.** In Steps in a row (each within 6 s of the last) build **a chain**: ×2, ×3 ... no ceiling (pillar 3). The chain is
   carried into the pair's next merged Counter as its size (×1.5 becomes ×1.5 + 0.25 per step), and its sound climbs: the two parry rings an
   interval apart that widens with the chain. It breaks when either of you is hit. No timer is shown: you keep it by parrying together.
4. **Merged Counters, on one target.** Both release within 1.5 s *on the same enemy* (or within 3 m of one point) and it is **one Counter**:
   one blackout (Vee's dark; Clyde's lights stay on by default, rule 3, so the merged one takes the darker of the two), one impact, the two
   lights meeting at the target, the damage of both ×2 instead of ×1.5 each. On different targets: as today.

**With the solo partner and V** (CS-033): the partner's brain catches what you hand it (it goes for a streaking enemy first), its Clyde
covers you (it shoots what's on you, which is already its rule), it parries with you, so In Step chains happen. V in mid-handoff carries the
catch to the hero you become (the swap is the catch: GDD 3.7b "a swap in mid-air carries the combo on"). Arcade for six: any two of the room.

## Options

**A. All four as one system, built in steps (recommended).** A `Synergy` module (js/synergy.js) that owns the pink family's reads and the
four rules, the network messages small (a handoff is the sender's hit with a flag; the catch is decided on the host, which owns enemies).
Steps behind Settings → Co-op synergy (localhost): handoffs and the catch; covering fire; the In Step chain; merged on one target; the
partner's brain. Each with a co-op script over real links (two pages, and the solo partner) and a sheet from the play camera. *Cost:* new
file plus small hooks in enemies.js (a handed flag, a cut tell), clyde.js (a covering round's guard break: one condition), net.js (two
messages), bot.js (catch first). *Risk:* the hit table's heavy and Vee's Thunderclap path belong to other lanes' code (counters.js,
hits.js): touched at one call each.

**B. The two new ones only (handoffs, covering fire).** In Step and merged Counters stay as they are. *Cost:* about half of A. *What it
loses:* a reason to keep parrying together over a whole fight (the chain), and the merged Counter's best moment (two lights into one body).

**C. A pair meter.** Synergy events fill a shared meter that unlocks a pair Counter. *Rejected by me:* it is FF7's shape again (a gauge you
fill and then spend), and Weight is already the pair's one pool (CS-033); a second pool splits the read.

**Recommendation: A, handoffs first** (the one thing two players can't do today, and the biggest feel), then covering fire, then the chain,
then one-target merges. Done when the user and their wife play it and set each other up without being told how.

## Not decided here

- Numbers (5 m, 1.2 s, ×2) are first guesses, tuned in play.
- Friendly fire on: a handoff never hits the partner it is sent to.
- The oath stays the story's own; nothing here changes it.

## Sources

- FF7 Rebirth's synergy: [GameSkinny](https://gameskinny.com/tips/how-synergy-abilities-work-final-fantasy-7-rebirth),
  [Kotaku](https://kotaku.com/final-fantasy-ff7-rebirth-synergy-skills-abilities-1851309980),
  [GamingBolt](https://gamingbolt.com/final-fantasy-7-rebirth-guide-how-to-use-synergies-and-all-synergy-abilities-and-skills/amp),
  [RPG Site](https://rpgsite.net/guide/15564-final-fantasy-vii-rebirth-synergy-skills-synergy-abilities-every-synergy-action-how-to-unlock)
- Co-op juggling and handing enemies over: Too Human's launcher and juggler roles, Foul Play's throw to your partner
  ([Co-Optimus, Foul Play](https://www.co-optimus.com/review/1291/page/2/foul-play-co-op-review.html)), Cloudheim's co-op juggling
  ([GamesRadar](https://www.gamesradar.com/games/action-rpg/former-epic-and-bioware-devs-reveal-their-new-co-op-action-rpg-a-gorgeous-sky-high-dungeon-adventure-in-a-fully-breakable-world)),
  2XKO's assist-and-break duos ([VideoGamer](https://www.videogamer.com/?p=1375951)).
