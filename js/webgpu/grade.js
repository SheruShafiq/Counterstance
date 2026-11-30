// Minute one's colour script (?fall=2; the review session's brief, 2026-11-26): one rough grade over the fall, in which warmth only ever
// rises. Each key: seconds from the New Game press, the shadows' tint, the highlights' tint, the saturation (js/webgpu/boot.js tone).
//   1  0-10   black and the blue-white ring (the title's own renderer: no key here)
//   2 10-20   cold, pale ice, blue-grey shadows, a white Sun, nothing warm
//   3 20-25   the gate's work lights, the first warm pinpricks (the highlights let a little warmth through)
//   4 25-32   the dome, the first warm glow
//   5 32-34   the glass: cold outside, warm in (the grade turns across the crossing)
//   6 34-50   the town in golds, neon accents kept
//   7 50-60   the two windows the warmest, softest light; the street cooled round them (cool shadows, warm highlights)
const KEYS = [
  [10, [0.86, 0.94, 1.10], [0.94, 0.98, 1.04], 0.72],
  [20, [0.86, 0.94, 1.10], [0.98, 0.98, 1.00], 0.78],
  [25, [0.86, 0.94, 1.10], [1.05, 0.98, 0.92], 0.62],
  [32, [0.88, 0.95, 1.08], [1.08, 1.00, 0.90], 0.70],
  [33.9, [0.86, 0.94, 1.10], [1.10, 1.00, 0.88], 0.80],
  [34.4, [1.00, 0.97, 0.92], [1.10, 1.00, 0.86], 1.04],
  [50, [1.00, 0.96, 0.90], [1.10, 1.00, 0.86], 1.06],
  [53, [0.94, 0.95, 1.02], [1.16, 1.00, 0.80], 1.0],
];
const lerp = (a, b, k) => a + (b - a) * k;
// the grade at s seconds from the press, or null for none
export function gradeAt(s) {
  if (s == null) return null;
  if (s <= KEYS[0][0]) return [KEYS[0][1], KEYS[0][2], KEYS[0][3]];
  for (let i = 0; i < KEYS.length - 1; i++) {
    const [t0, lo0, hi0, s0] = KEYS[i], [t1, lo1, hi1, s1] = KEYS[i + 1];
    if (s <= t1) { const u = (s - t0) / (t1 - t0), k = u * u * (3 - 2 * u); return [lo0.map((v, j) => lerp(v, lo1[j], k)), hi0.map((v, j) => lerp(v, hi1[j], k)), lerp(s0, s1, k)]; }
  }
  const L = KEYS[KEYS.length - 1]; return [L[1], L[2], L[3]];
}

// The club slice's grade (?slice=club, Track 6A 2026-11-30, dev/targets/club_fight_wide.jpg's cinema palette): a split tone, the shadows a cold
// slate indigo (Pluto's night through the glass), the highlights warm gold (the room's lamps), a touch more colour. Applied by js/webgpu/boot.js
// tone with its keep: the tint fades on saturated colour (the Taken's electric blue, the amber practicals keep their own hue) and on white-hot
// cores (the heroes' white rims and seams stay pure white)
export const SLICE_GRADE = { lo: [0.84, 0.91, 1.13], hi: [1.07, 1.0, 0.87], sat: 1.06 };
