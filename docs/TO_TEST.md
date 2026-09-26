# To test (2026-09-26, after the second night)

Play at **https://counterstance.vercel.app** (both Macs, Chrome). Every push to `main` redeploys it. Checked with scripts and two linked tabs; none of it played by hand yet. Details in CHANGELOG.md.

## Co-op on two iPhones (fixed, please retry)
- [ ] Both open the game, go to Co-op (on the title, or in the pause menu) and press **Connect** with the same room (**LOVETOWN** by default). Or one presses **Invite** and sends the link; the other just opens it.
- [ ] If it still fails, tell me the gold status line on her phone: it now says whether the room wasn't found, or the phones couldn't reach each other (then try the same Wi-Fi, or a hotspot).

## Phone controls, pass 2 (new)
- [ ] The first time, you're asked: **Modern** or **Classic**. Try both (Settings → Touch → Control scheme).
- [ ] **Modern:** hold Attack beside an enemy (the auto combo; it waits while they guard). Watch the **Parry button flash** red when a blow is coming. The **context button** (pink or gold or blue) turns into Finish, Revive, Dive, Slide or Hook. Tap Counter to have it gathered for you.
- [ ] **Tap an enemy** to lock on; tap empty ground to let go.
- [ ] Do the buttons look right now, and does a press feel instant? Is the stick better?

## On your phone
- [ ] Open **counterstance.vercel.app** with the phone sideways. **iPhone:** Share → **Add to Home Screen**, then open it from the icon for true full screen. **Android:** the first tap goes full screen (or install it from the menu).
- [ ] Stick (left thumb, anywhere on the left), drag to look (right side), and the buttons. Too big or small? Settings → Touch → Button size or opacity.
- [ ] The assists (Settings → Touch): parry (wider timing by default; try Automatic), camera follow, lock on attack, sprint at full tilt, one-tap Hook, tap-to-use abilities. Which feel right, and which get in the way?
- [ ] Frame rate. If it stutters, Settings → Touch → Render resolution (lower).

## The big new things
- [ ] **The title:** the logo cut, "Press any key", the menu. Does it feel like a landing page now?
- [ ] **Enemies guard:** mash into a swordsman and you get DEFLECTED and countered (parry the counter). Ways in: parry them first, come at their side (easy in co-op: whoever they aren't facing), or a guard breaker (the charged launcher, C from the air, the slide cut). Does it stop the mashing without killing the fun?
- [ ] **Abilities, hold Q:** the wheel picks, the mouse picks the target, F or a click uses it, hold to pour in more. Heal your partner from across the roof; revive them from 40 m; Shield to flash to their side; Lance, Launch, Surge. Is Q plus the wheel comfortable while fighting?
- [ ] **Air combat:** attack at the floating caster (from the ground or the air): you blink up and knock it onto the roof for about 3 s. Air combos now go on as long as you keep cutting, and C slams.
- [ ] **The grapple:** the new sounds (launch, bite, the winch whining with speed, the snap), the cable, the camera. Hook high on a wall and you're pulled over the top.

## Fixes from your list
- [ ] **Friendly fire** off by default; the switch is in the co-op panel (F2), and the host decides.
- [ ] **Hazards:** Settings → Arcade → Hazards (default CALM), and a parry a bit early or late now counts. Parryable now?
- [ ] **IN STEP:** when your partner parries, a pink ring appears on you: parry then. **Cover:** guard beside your partner (a pink arc says COVERING).
- [ ] **Both down ends the run** (the results card), and a new run starts from Settings → Arcade → Start at wave.
- [ ] **Damage numbers:** bigger and punchier, on every hit (cuts white, Counters gold, returns cyan, abilities violet, ×2 on opened enemies), plus a red number over you when you're hit. Better?
- [ ] **PARRY STREAK** (was "Resonance"): the big number is parries in a row without being hit. Each tier adds to the score multiplier and the music.
- [ ] **The new settings:** flashes, ink frames, blur, hit-stop, HUD size, number size, damage you take, hints, the start wave, enemies, hazards.
- [ ] **Sounds:** each of these has its own now: the lock, the yank, the finisher, reviving, merged Counters, a boss felled, the jackpot, the sniper, the embers, the guard. Anything still sounding borrowed?

## Still open (QUESTIONS.md)
- More abilities for the menu (the list is open).
- The co-op-only Counter tiers (GDD 6.2).
