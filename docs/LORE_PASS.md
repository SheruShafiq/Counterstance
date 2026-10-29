# The lore pass on the language (CS-138)

The user, FB-014: "we have too much samurai, japan katana lingo and feel already going on, we'll eventually fix it all when we do a lore
pass" (damage-number codes, names, words on screen). Tombaugh is a cyberpunk colony on Pluto (PROJECT0 §6: implants, the Heart, the dome,
neon, always night); the words should be its own. **Only what is shown changes:** internal ids (`kagura`, `ronin`, `iai`, `Dojo`) stay.

Audit 2026-10-28, read-only, every shown string in `js/*.js` and `index.html` searched for samurai or Japanese words (a word list of ~70
terms, then each hit read in place). Most of the game already speaks Tombaugh: the implant HUD and the code language (CS-202) replaced the
classic HUD on 2026-10-07/12, the abilities' marks lost their kanji-like glyphs (FB-388), and the story's places and chapters are the
colony's. What is left is small. **HQ decides each row** (the last column); the renames land in small commits when their files are quiet.

| # | Shown as | Where | Who sees it | Proposed | Why | HQ |
|---|---|---|---|---|---|---|
| 1 | **Kagerō** (the duelist boss's name, a Japanese word: "heat haze") | `js/playground.js:157` (summon list), `js/level.js:89` (room name `KAGERŌ`), `js/hud.js:316` (boss bar), `index.html:417` (victory: "Kagerō is down") | Playground summon list, always; the rest only in Night One (below, row 8) | **The Duelist** (the arcade already calls him `THE DUELIST`, `js/arcade.js:20`); his line "THE SWORD THAT WAITS" kept | The user, FB-342: "Kagero or duelist whatver his name is": the name never stuck; one name everywhere instead of two. STORY.md's idea (a hacked enforcer the authorities sent in) can rename him again when the story gives him a place | |
| 2 | **KATANA** (Vee's weapon panel heading on the implant HUD) | `js/hudimplant.js:13` (`blade: 'KATANA'`, drawn at :190) | every fight as Vee | **BLADE** | Clyde's says `SHOTGUN` (what it is); the menu already calls her "Vee · the blade" (`js/menu.js:88`). "Katana" is the one Japanese word on the HUD | |
| 3 | **THUNDERCLAP AND FLASH** (the Counter's name popping over Vee's head as it charges) | `js/counters.js:21`, shown by `js/player.js:823` | every charge to Counter 3 | **THUNDERCLAP** | Demon Slayer's Zenitsu technique, word for word; the HUD already shortens it to `THUNDERCLAP` (`js/hudimplant.js:16`) and the user always says "Thunderclap" (FB-004, FB-024, FB-297). The move, its look and its sound untouched | |
| 4 | **FLAME DANCE**, **THE STAR**, **RELEASE** (Vee's other Counters) | `js/counters.js:19-22`, `js/hudimplant.js:16` | every Counter | **approved, keep** | The user's own names for approved moves (BOARD §5, Counters: "the new Flame Dance ... 10/10"; the Star "PERFECT"); English, not Japanese | keep |
| 5 | **THE DOJO** (Playground station 10, where you summon anything) | `js/playground.js:24` (station name, also the floor label); `index.html:528` (setting "Prepare shaders": "every shader the dojo, the town ... need"); `docs/TO_TEST.md` "the Dojo (Playground 9)" (feeds What's new) | the Playground, the settings | **THE SANDBOX** | A sandbox is where a developer spawns anything to try it: the code language's own word (CS-202's "small hints and references for any actual developers"), and what the station is. The code's `Dojo` object stays | |
| 6 | **Swordsman** (the `ronin` kind in the Playground's summon list) | `js/playground.js:156` | Playground | **keep for now; named with its body in CS-191** | Plain English for a man with a blade. FB-1082 (HQ) makes each kind "a kind of colonist the hack took" when the cast reaches the kinds; the name should come with that body (a dock cutter, a security man), not before it | defer |
| 7 | **hold: draw-cut** (the attack's hold, in the controls list and the hint line) | `js/input.js:14`, `js/hud.js:307` | Settings → Controls; the hint line | **keep** (plain English, says what it does); or **hold: charged cut** if HQ wants every sword-school word gone | "Draw-cut" is iaijutsu translated, but it is the clearest name for drawing from the sheath and cutting in one move, which is what Vee does | |
| 8 | **Night One · The Burning Ward**, its rooms (THE FIRST QUESTION, LEAD, WEIGHT, A HUNDRED CUTS, FIRE AND LIGHT, KAGERŌ), "Kagerō is down. The ward still burns, but it burns without him.", `NIGHT ONE` on the HUD | `js/level.js:11-89`, `index.html:415-417`, `js/hudimplant.js:136`, `js/menu.js:103,152,156` | **nobody**: `Game.startStory` (the night) is no longer on the menu (New campaign is `Campaign`); only the console and replays reach it | **rename Kagerō only (row 1)**; leave the rest | STORY.md §"proof of concept to be scrapped" already marks Night One for retirement or a re-skin as Chapter 2's first night (STORY.md:598, question 6). "Ward" is an English district word. Retiring it is its own decision, not this pass's | |
| 9 | **Shippori Mincho** (a Japanese Mincho serif) loaded from Google Fonts and named first in the page's `--serif` | `index.html:18` (the font request), `index.html:28` (`--serif`) | nobody since the skin (`js/skin.js:24`) sets `--serif` to Saira Condensed; it shows only for the instant before the skin loads | **drop it from the request and from `--serif`** (Saira Condensed, as the skin) | The classic look's leftover: a font download nobody sees, and the last Japanese typeface in the page (FB-388: "no CJK left in the game's text or fonts (the Japanese serif only in classic)") | |
| 10 | **Damage numbers' codes**: `CTR`, `RET`, `ABL`, `FIN`, `ENV`, `×2`, `SHELLS` | `js/enemies.js:842`, `js/heavy.js:93`, drawn by `js/hudcode.js:62-95` | every hit | **done already, keep** | FB-014 was said of the old callouts; CS-202 (2026-10-07) rewrote them as the code language. Nothing samurai left in them | keep |
| 11 | **The abilities**: HEAL, REVIVE, SHIELD, LANCE, LAUNCH, SURGE, marks `+ <3 [ ] -> ^ x2` | `js/abilities.js:15-20`, `js/hudcode.js:28` | the abilities wheel | **done already, keep** | FB-388 took the kanji-like marks out | keep |
| 12 | **Ink impact frames**, **Ink speckle** ("Brush-pen spatters in the ink frames") | `index.html:469-471` | Settings | **keep** | ufotable's impact frames, the visual north star (rule 7), not samurai lingo; the label says what you see | keep |
| 13 | Clyde's names (PISTOL, PUMP, DOUBLE BARREL, DRUM, HOWITZER, SUN GUN, THE SPREE, THE DOME, GIGAFLARE), the arcade's waves and bosses (THE DUELIST, THE DANCER, THE WALL, THE ONE CUT), the places and chapters (Chapel Square, the Lower Ring, the Heart, Tombaugh Spaceport...), the hero modes (NORMAL, GUARD, ATTACK...) | `js/clyde.js:20-43`, `js/arcade.js:11-20`, `js/campaign.js:7-16`, `js/hudcode.js:12` | everywhere | **keep** | Already English or Tombaugh's; the Sun Gun and the One Cut are approved by name (BOARD §5) | keep |

## Outside this pass (not words, noted for the cards that own them)

- **The enemies still look samurai:** the swordsmen, the duelist and the herald wear a `kasa` (straw hat) and carry a `katana`
  (`js/enemies.js:63-72`), the brute wears horns. FB-1082 (HQ, 2026-10-28) already settled "no kasa, no haori, no horns" for the cast
  (CS-191, the impact session's `js/cast.js`): this pass doesn't touch them.
- **The Playground's sandbox ring is lit by lanterns** (`js/playground.js:80`); a look question for CS-202's world pass, if anyone's.
- Comments and ids in the code say `samurai`, `ronin`, `kagura`, `iai`, `Ashina`: internal, unchanged by rule.

## Landing plan, once HQ decides

Each row its own small commit, through safe-commit, only when its file is quiet, with a check that no shown string says the old word:

| Row | Files | Owner today (FINISH.md) |
|---|---|---|
| 1 | `js/playground.js`, `js/level.js`, `js/hud.js`, `index.html` | none named; hud.js is Claude Work's (CS-202) |
| 2 | `js/hudimplant.js` | Claude Work's HUD (CS-202) |
| 3 | `js/counters.js` | none named |
| 5 | `js/playground.js`, `index.html`, `docs/TO_TEST.md` | none named |
| 9 | `index.html` | none named |

Then a TO TEST line: the boss bar and the summon list say The Duelist, Vee's panel says BLADE, Counter 3 pops THUNDERCLAP, station 10 is
THE SANDBOX.

## HQ's calls (2026-10-28, FB-1086) and the landing

Rows 1, 2, 3, 5 and 9 yes, as proposed; 4, 7 and 10 to 13 keep; 6 (Swordsman) deferred to CS-191's bodies; 8 (Night One) untouched
here, its retirement is CS-055's (row 1's rename reaches its boss bar and victory line all the same). Landed as one commit with the check
(HQ: "one commit holding all five rows, with --check"); TO TEST, "The lore pass: the words on screen".
