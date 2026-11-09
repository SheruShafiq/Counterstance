# The port to the bar (the art lane, 2026-11-09; brief: dev/refs/lanes/2026-11-09-art-day3.md)

The brief's line: "a showroom tile grid. The polished floor mirrors nothing."

The brief also proposed the hall's ceiling panels on by day. That's **dropped**: the port is grounded under quarantine, and its night
power is HQ's tuned look (2026-11-02, Rafe's seat "the one warm place in the dark hall"). So the port stays on night power at 10:30.

- **The floor:** `TownLook.GROUND.port` goes to 3.2 m tiles with seams at .22 (it was 2.4 m tiles with seams at .5). Its polish term
  (`gQ.w`) goes from .15 to .6.
- **Light sources up high:** the departure board and ALL DEPARTURES SUSPENDED become lights, so the floor has something to hold.
- **The pools:** `TownLook.ART.port = 1`.
- **The lounge:** the check 'the port lounge is dark' passes. The seats stay dark, the kiosk and the vending machine stay small, and
  Rafe's spot is unchanged.

**Read honestly:** the floor is calmer and the board's warm wash reaches across it. The mirror is still weak: the town's shader reflects
point lights in a narrow highlight, not the board's face.

**Frames:** `before_after.jpg`, `inplay_before_after.jpg` (10:30 in play).

**The floor** (measurements.txt): solo mean 29.7 / 25.9% (HEAD 31.4 / 28.6%), under 15% 1.8 / 2.5% (HEAD 2.5 / 3.2%); co-op 25.9-30.4%, at
most 2.4%.

**Not checked:** Rafe's scene at 12:16; the run at full speed; the Mac.
