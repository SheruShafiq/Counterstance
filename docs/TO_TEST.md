# To test

Play at **https://counterstance.vercel.app**. Only what you haven't played yet is here. Everything you've already tested is in [TESTED.md](TESTED.md), with your verdict on each. Anything a script could check, I checked myself (e.g. the docs are a 404 on the live site, and no kanji is left).

## 1. The fixes from your 2026-09-29 feedback, and the tuning panel (the one that matters)

- [ ] **Tuning:** Playground → Tab → **Tuning**. Move a slider (enemy health, Weight per blow, Counter costs, aggression...), summon, and feel it. **Reset to defaults** puts it back. Enemy health only changes enemies summoned after the change.
- [ ] **Counter kills in the shot:** Tab → Swordsman ×5, G twice, hold E and let go on them. The dead should come apart while the Counter plays, not pop in when it ends. In the Thunderclap, the last click is framed over your shoulder with them beyond you.
- [ ] **Charge colours:** charge to the Flame Dance (12+ Weight): the charge is red. To the Thunderclap (16+): pale blue, with bolts cracking in at each level.
- [ ] **Thunderclap's crouch on the map:** it should hold the crouch while you draw the points, the sheath shaking harder at higher levels.
- [ ] **Mercy kill:** open a swordsman (break the guard) and finish it: one breath, one cut.
- [ ] **Brutal kill:** Tab → tick **Alien**, summon, open it and finish it: two cuts, four pieces, green ichor sprayed and pooling on the roof. No kanji anywhere.
- [ ] **Light shafts:** a brute's heavy parry, and a Counter at its peak. You should now see beams from the impact.
- [ ] **The wheel with nobody there:** no ink frame.
- [ ] **Smaller dive wave:** a full charge off a big dive reaches ~15 m (was ~40 m). Too small now, or right?
- [ ] **Marks on the world:** a dive leaves a scorched crater; an alien's ichor stays on the roof. Settings → Marks on the world sets how long (0 is off).
- [ ] **Spin cut at speed:** dash or sprint at 2+ enemies and press attack: you spin into them.
- [ ] **Catch cut:** grapple a swordsman (R on it), and press attack while it flies at you: you plant and swing, and it flies ~12 m back.
- [ ] **Landings:** a normal landing takes it in the knees with a ring of dust; a big fall goes all the way down and holds a beat.
- [ ] **Damage numbers:** they should read like data (monospaced, decoding in, a red/cyan split, a small code: CTR, RET, FIN...). Settings → Classic damage numbers brings the old ones back.
- [ ] **Resonance:** once a session, a line says the streak isn't spent. Less confusing?
- [ ] **Summon slider:** 1-20 at once, up to 60 alive.
- [ ] **Animate on twos is gone** (and "Held poses on signature moves" with it). Tell me if a held pose you liked went with it.

## 2. Never mentioned in your feedback (only if you happen to notice)

One line each; skip freely.

- [ ] **Charging a Counter under attack:** a blow now costs the charge (the Wall no longer saves you mid-charge). Fair?
- [ ] **The Star:** does the whole crowd around its line go down?
- [ ] **The grapple** lets go by itself when you stall against something.
- [ ] **Parry-only blows:** a low breath and a deeper wind-up; guarding one says GUARD PIERCED.
- [ ] **Arcade:** the sniper (from wave 6), burning shingles (from wave 8), the results card when the run ends, and healing to at least 40% after a wave.
- [ ] **Death:** the world greys and closes in before the menu.
- [ ] **Lamp posts** between you and the camera fade out.
- [ ] **iPhone:** nothing hidden behind the Dynamic Island; the loading veil at start.
- [ ] **Phone speaker:** a Flame Dance crash or the Star on the speaker, then on headphones. Does the speaker lose most of the weight? (QUESTIONS 76)

## 3. Co-op only (next time you're both on)

- [ ] A Counter doesn't freeze your partner's world; the Thunderclap map closes after 6 s.
- [ ] IN STEP (parry right after your partner), Cover (guard beside them), merged Counters (let go within 1.5 s of each other).
- [ ] Heal, Revive (from 40 m) and Shield on your partner.
- [ ] Both down ends the run; either of you starts the next one.
- [ ] Your partner sees your Flame Dance's ribbon and coil.

## Parked by you

- **The controller:** a pass near the end of production.
- **The music:** your Suno tracks, later (the generated songs are gone, so the old listening checks are retired).
- **The colour grade** (teal or pitch black): a decision, not a test (CS-003).
