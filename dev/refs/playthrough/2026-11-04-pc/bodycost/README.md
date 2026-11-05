# A dressed hero's body cost, cut by half (2026-11-04)

HQ: "a dressed hero body costs about 3.7 ms of main-thread time a frame ... Cut it without changing the picture." The measurement that
found it: `dev/refs/playthrough/2026-11-02-pc/standin/README.md`.

**What it was (the CPU profiles, `clyde-before.cpuprofile`):** most of Clyde's body time went on his wraps (leg and forearm) and his
trouser legs re-evaluating their girth for every vertex of every ring, every frame: `sheetLimb` and its four `headSection` splines, the
wraps' `r`, the ring callback. Those girths are a fixed shape of (u, θ), and each ring vertex has the same u and θ every frame. Then the
trousers' eight smoothing passes (both heroes) iterating objects and `for...of` over neighbour arrays; then the main thread, once faster,
spinning on the cloth worker it had joined too early.

**The cut (js/dress.js, no change to any number drawn):**
- a limb part's girths kept per vertex at full precision (Float64Array, filled on first use, re-made if the part's `r` is swapped);
- the limb ring written out in place of `Loft.ring`'s callback, its θ, cos and sin kept per column (`Loft.trig`), the same sums term for term;
- the trousers' smoothing flattened into typed arrays (the same sums, in the same order), its sources copied with `set`;
- the cloth jobs joined just before the trousers that sew onto them (`clothJoin`), after the skin, so the worker runs alongside it.

**Proof the picture is the same (`body-bits.js`):** both heroes at idle, a run, an attack and a hurt, every visible mesh's positions,
normals and world matrices folded into one hash per moment, and a frame of each from the same camera on a neutral card. HEAD and the new
build give the same eight hashes and the same eight frames, 0 pixels different (`sheet.png` shows them). The scenario stops the page's own
frames and posts its shots at the end: an `await` mid-run let one real-time frame in now and then and changed Vee's cloth history, which
looked like a difference and wasn't.

**What it saved:**
- one hero standing in the playground (`prof.mjs`, the RTX 4090, real time): Clyde's body 4.72 → 1.86 ms a frame (p50), Vee's 3.09 → 2.12;
- the stand-in partner on the 18:00 street (`probe-standin-cost.mjs`, `before_ring.log` / `after_ring.log`): both bodies' main-thread
  time 408 → 201 ms a second; the stand-in Clyde 240 → 102 ms/s (4.0 → 1.7 ms a frame), the player's Vee 168 → 99 (2.8 → 1.65). The
  page's frame with the stand-in: +2.4 ms over without it, from +3.7 on 2026-11-02 (and +5.7 in today's HEAD run, on a busier machine).

**Not done:** the loft normals' `Math.hypot` (about 0.25 ms a frame for both) would be faster as `Math.sqrt` but not bit for bit; the
trousers and the skin's apply could go to the worker the way the cloth does (the next cut, ~1 ms a body).

## The second cut: the body in a worker (2026-11-04, later)

The skin, the shells, the trousers and the calm cloth's smoothing moved into one worker job (`KERNELS.body`, js/kernels.js), for the
player's and the partner's figures, finished at the start of R.render. The same kernels run inline everywhere else, so the body is the
same both ways: body-bits.js gives the same eight hashes inline, in the worker and on the build before, 0 pixels different.
On a quiet PC with the stand-in on the 18:00 street (`worker_ring.log` / `preworker_ring.log`, back to back): the page's frame +1.0 ms
over without the stand-in, from +3.4; both bodies' main-thread time 220 → 143 ms a second (21 of it the wait for the worker). On a
machine at 97% CPU the worker is starved and the main thread waits (235 → 200 ms/s then: still not worse).
The first landing attempt sat on the shared disk and failed two checks in every lane's landing (`jobs`: its wrapper of clothFinish never
called; `heroSwap100`: the checks skip R.render, so the bodies were never finished there). Fixed in a private copy (clothFinish takes the
job's cloth, finishAll also in Game.drawScene before R.render) and proven there with `check.mjs --only jobs,heroSwap100`, then landed from copies.
