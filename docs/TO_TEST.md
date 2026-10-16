# To test

Only what needs your eyes, ears or thumbs, after the agent has checked everything a script can (the user, 2026-10-13: "stop making me test
these things, you are able to test them yourself"). Played sections leave the same day: approved to BOARD.md §5 with your words, the rest
to the board. Everything before 2026-10-13, night: `docs/archive/TO_TEST_to_2026-10-13.md`.
## Vee: 2B's precision (2026-10-16; CS-238, FB-876; localhost only)

Pause → Try options → Vee → **2B's precision (study)**. Run and sprint as Vee (hold W; tap then hold Shift); flip between the three.
2B's own run and sprint from her model file, on Vee's body, fading in above a walk (your attacks, jumps and walk stay Vee's).
- [ ] **2B, every frame** against **2B, smoothed**: the same motion, only the detail differs. Can you feel the difference in play (the
  foot plants, the arms' snap), or is it the same run? That answers "does her precision matter".
- [ ] **Today's** against either 2B: how much of what you want is in her motion at all?
- (Known: her arms swing empty-handed in the file, so the sword rides along with them, overhead at one point in the sprint.)

## Vee: the animation pass, one switch (2026-10-15; CS-238, FB-829 to FB-833)

On localhost, pause → **Try options → Vee → the animation pass → The pass** (the only Vee row now; the user: "I need it all consolidated
into a singular pass"). Off is today's Vee. On, all of it at once: the sword at her hip and the motion pass's moves (its sprint skim, dive
coil, ink in the air: picked for you, you never chose), legs that plant and push like Clyde's, each wind-up slower with a held beat before
the cut, every freeze on the blade's fastest frame, her hips driving each cut, parries and hits she visibly takes, limbs that never fold past
a body, and trousers that flow without shaking. Checked by script: the pass on through the eye, no errors; off, every changed path gated
on it; the trousers' jolts measured (at a walk 1.9× her leg's today, 1.2× with the pass; a jump from standing 1.7× → 1.0×).
- (Her run and sprint poses inside the pass are being rebuilt from your sheet and drawing: not ready to judge yet, 2026-10-15 evening.)
- [ ] **Walk, jog, jump, sprint**: do the trousers flow without the wiggle ("freak out if am just walking too fast or do a normal jump")?
- [ ] **Her string and parries**: the held wind-ups (about four frames slower a cut: worth it?), the hips into each cut, a parry and a hit
      you can see her take.
- [ ] **The whole of her**: better or worse than today, and what's the first thing that's wrong?

For both heroes, separately: **Body and contact → Driven** (Codex's layer: the hips drive every cut, readable reactions, stepping feet;
Clyde and the enemies too) and **The limbs' limits → Soft and floored** stay their own rows (Q167).

## Embodied combat — developer options on main (2026-10-15, CS-234)

Use the same current main build on both machines (protocol 17; refresh both after updating). On the remote preview, unlock developer mode at `#dev` first (main’s existing gate); localhost already has it. Pause → **Try options → Both**; all three rows start at **Today's**.

- [ ] **Body and contact → Grounded**, then **Elastic**: running into a cut, chaining cuts, taking a hit, parrying, Clyde's shotgun and boot. Do attacks feel more solid and connected, or does the character look stiff and held back? (Q167.) Compare Today's immediately. For Vee, step into range of a ronin and try grounded cuts against its guard and a normal parry: the wrist should close small gaps without dragging the whole body. Larger gaps still exist.
- [ ] **Impact composition → Directed:** a parry during several hits and breaking props. Does the direction read better, and can the steel still lead the sound?
- [ ] **Rubble contacts → By material:** break wood, pots, vents, tiles and pillars. Metal should rebound farther; stone should grip; pieces should settle onto faces, bounce off walls and knock other settled pieces loose. With **Directed** enabled too, listen for short scrapes and rolls as the fight quiets. Are they distinct without becoming chatter?
- [ ] **Co-op feel:** the partner’s body/reactions and simultaneous parries. The scripts check transmission, resets and hero switching. **Phone feel:** ordinary play and a busy rubble scene; physical-device smoothness and listening remain unverified.

The scope and measured evidence are in `docs/EMBODIED_COMBAT.md`. This is a playable foundation; the larger feature set is unfinished and must not auto-merge into main.


## The freeze on a hit, as a trial (2026-10-15; Q139, FB-808)

- [ ] Pause → Try options → **The freeze on a hit**. Today's: a parry holds at most 55 ms, a kill up to ~160 ms, the dive's landing up to
      300 ms. Every freeze 55 ms: those hold no longer than a parry. Play a few kills and a big dive with each (\ swaps them blind). Which sells
      the weight?

## Upright: the way out, and Play upright (2026-10-14; CS-119, FB-745 to FB-749)

Checked by script: the stick survives a lost thumb, a throwing audio and the edge swipes (`stickNeverStuck`); the way out names 12 apps'
browsers from their user agents; Play upright's buttons fit 4 upright sizes (`phoneLayout`). What only a real phone can tell:
- [ ] **In Instagram:** send yourself counterstance.vercel.app in a DM, open it there, upright. Does it say Instagram's browser? Is ⋯ →
      Open in Safari (or Open in browser) where it says (top or bottom right)? Does **Copy link** copy? And sideways, does Instagram's
      browser turn at all? (No source could say.)
- [ ] **Rotation lock on**, in Safari: does the screen say how to turn Portrait Orientation Lock off?
- [ ] **Play upright** (localhost only: `npm run dev`, then `http://Sherus-MacBook-Air.local:8770` on the phone): upright, tap Play upright.
      The stick in the lower left, the buttons in two arcs on the right, the HUD in two columns along the top, the view widened. Worth
      finishing, or is the way out enough?

## The settings and menus, presented (2026-10-14; CS-202, FB-726 to FB-728)

- [ ] Settings (title → settings, or `#settings`): ten sections; is each setting where you'd look for it? Does anything feel misplaced?
- [ ] Change a few, see the dot; "reset this section" puts them back. The screen keeps one size whatever the section.
- [ ] The title: seven rows (continue or new, explore, arcade, playground, hero, co-op, settings). Controls and How it plays are tabs in Settings; How it plays is in pause too.
- [ ] Pause in a fight: your commands first, the tools under ## dev.
- [ ] Pause → Try options → **Settings: the layout**: Panel or Full screen. Pick one.

## Routes: an address straight into a mode (2026-10-14; CS-232, FB-674, js/route.js)

- [ ] `counterstance.vercel.app/#playground/3` (or `localhost:8765/#arcade/20/clyde`, `#town/yard`, `#story`, `#continue`, `#settings`): straight in, no intro, no title. Play a bit, reload: you're back there. Quit to title: the address clears. Type another while playing: it goes there.
- [ ] A first visit opened by a route: the intro still plays in full the next time you come to the title the normal way.

## The phone, rebuilt on Genshin and PUBG (2026-10-13, night; CS-119, FB-685 to FB-688, FB-708)

On the iPhone, from counterstance.vercel.app. Classic and Modern are gone; each hero has a scheme from the games you named (RESEARCH
"Phone controls"), and Settings → Touch gives either hero either one.
- [ ] **Vee, Genshin's way:** Parry in the corner (the biggest), Attack beside it (tap: the combo, hold: the charge), Dash above (the
      sprint and the dodge), Jump, Crouch (held in the air: the dive), Hook, the Counter (its ring is your Weight; it glows when you can
      afford one), the Ability. Walk into a wall to climb it.
- [ ] **Clyde, PUBG's way:** a big Fire where your aiming thumb sits, a second Fire on the left by the stick, Crouch in the corner (at a
      sprint a slide, held in the air the meteor), Jump on the edge, Reload by the fire, Blast, Kick, the Meathook, the Counter, the Ability.
- [ ] **The swing (Vee):** hold Hook. It picks a rooftop beside your line and swings you past it; let go to fly on; keep holding and it
      bites the next one by itself. Does it feel like Spider-Man?
- [ ] **The sprint lock:** stick to full tilt, keep pushing up onto the lock that appears, lift your thumb: the run keeps going. Touch the
      stick to take it back.
- [ ] **The swap:** in the Playground, the other hero's letter under the radar.
- [ ] **The HUD:** one strip along the top, nothing under your thumbs.

## The settings show themselves (2026-10-14; CS-139, FB-691)

- [ ] Pause in a fight, Settings: point at a row (or move to it with the arrows) and the window to the right of the list films it, live,
      in the game itself: a parry every two seconds for the darkness, the flashes, the ink frames; a cut landing for the damage numbers, the
      hit-stop, the shake; the roof cracking for the marks; the lamp in the rain; the game's own camera for the field of view. Change the
      value and watch the next one. The rows you hear play a parry; the ones that change how it runs say what they do.
- [ ] On the phone: the sections as tabs along the top, rows a thumb can hit, the window beside the list.

## Clyde's weight, his beam, his chain; Vee's charged thrust (2026-10-14; CS-222, CS-207, FB-698 to FB-703, FB-707)

- [ ] **Clyde's shots:** a click at point blank pushes him half as far as before. Shift, a blast jump, a slide blast: each lands with
      weight now (the camera punched and kicked, the lens split, a shockwave on the ground). Hold the click to load two or more shells:
      that shot holds a beat, flashes and takes an ink frame. More oomph, or too much?
- [ ] **Clyde catching a beam:** low and braced into it, the split out in front of his hand, his feet skidding back.
- [ ] **The meathook:** the chain drawn as links and heard rattling in, a clank as it bites; hook one in the air and he arrives up there
      and hangs a beat; click any time in the last ~half second of the reel (the ring gold) and it fires as he arrives: POINT BLANK.
- [ ] **Vee's thrust, charged** (Try options → Vee → the motion pass on): at a sprint or out of a dash, hold Attack: she runs on coiled,
      a level every 0.3 s (the first free, 2 Weight each after); let go. The Flash is gone; a tap is the thrust as it was.

## The phone at launch (2026-10-13, night; CS-119, FB-681 to FB-683)

On the iPhone, from counterstance.vercel.app (the agent can't hear iOS Safari, so this one is yours):
- [ ] **Black from the first frame:** no dark blue while it loads; the page was `#07060a` until the menus' skin loaded, now `#000` from the start.
- [ ] **The title's score after Tap to start:** the opening chord and Earth's beam, not only the rain. (iOS starts sound only when a finger
      lifts; the score's engine started on the finger landing and never asked again. Every audio engine now asks again on the next lift.)
- [ ] **No shader question on the first screen** (FB-749): the phone goes straight to the title, and the shaders prepare behind the intro. Settings → Graphics keeps the row and its warning.
- [ ] **Earth at once:** the title opens on a soft Earth that sharpens a moment later; the next launch shows the sharp one at once.

## Clyde's meteor on an empty gun (2026-10-13, night; CS-222, FB-697, QUESTIONS 161)

- [ ] Hold C in the air with the magazine empty: every blast that buys its shell with Weight flashes gold with "-4" over him. Keep it, or
      should the blasts stop when the magazine is empty?

## The montage: New Game to the chapel doors (2026-10-10; CS-030, js/prologue.js)

Settings → **Story prologue** on (off by default until the whole first half hour is in), then New Game. Esc skips a memory. Play it once as each, and once in co-op.
- [ ] **The windows:** the fall over Tombaugh to one street; left and right pick a window, click goes in. Does choosing a window feel like choosing who you main?
- [ ] **Birth:** the room and the pod (any key skips to your part), then you are the baby: grey, upside down, shaking, the boot log typing (one line says PLUTO REGIONAL). Find her face and hold it: does it right itself in a satisfying way? Too long, too short?
- [ ] **First steps:** as Clyde, walk to her (too fast or too sharp and you sit down) and fall just short; as Vee, draw on the wall while he comes. Funny?
- [ ] **6-8:** walk to your half of the machine and hold F; it dumps; a drone; run. The first run.
- [ ] **14-15:** the robot in the scrapyard: the first parry. Does it land as a moment (the lights out, the laugh after)?
- [ ] **18-19:** walking home: the hands; he trips, she catches him (as Vee, press F); back to back, the sky.
- [ ] **The proposal and the wedding:** she kneels under LOVE TOWN (as Vee, F), he lifts and spins her (as Clyde, F); the aisle, "I do" (F), out of the doors, and Chapel Square at 23:57.
- [ ] **The melody:** a music box, then piano, then strings, the same tune. A guide until your own tracks.
- [ ] **What's missing on purpose:** the parents and the priest are stand-in bodies (parked for the prologue's thread, QUESTIONS.md 'For other threads'); the street, home and the oath come next.

