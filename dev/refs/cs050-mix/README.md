# CS-050: the mix's renders (2026-10-25)

Spectrograms from `node dev/lab/report.mjs sound "<call>" 4`, Settings → Sound → The mix on. The numbers come from
`node dev/tools/run.mjs dev/scenarios/mix-weight.js` (sub: from the onset until the band under 100 Hz falls 20 dB under its peak for good;
snap: the peak above 2 kHz in the first 30 ms after the onset).

| Render | LUFS | Sub (s) | Classic (mix off) |
|---|---|---|---|
| tick-L1 (a charge's level tick, level 1) | -23.5 | 0.05 | the same |
| tick-L3 | -20.1 | 0.22 | -26.9 dB RMS, 0.05 s at every level |
| tick-L8 | -20.6 | 0.44 | 0.05 s |
| vee-release-L1 (the Release landing a level-1 charge) | -10.6 | 0.81 | |
| vee-release-L3 | -7.4 | 1.11 | 1.08 s |
| vee-release-L8 | -7.0 | 1.43 | 1.38 s |
| (Release L16: 1.84 s of sub) | | | |
| clyde-sungun-L1 (the Sun Gun landing a level-1 charge) | -13.6 | 1.00 | |
| clyde-sungun-L3 | -10.7 | 1.09 | 1.04 s |
| clyde-sungun-L8 | -11.0 | 1.19 | 1.37 s, -11.8 dB RMS at every level |
| blow-p1 (a blow, power 1) | -19.3 | 0.12 | 0.12 s |
| blow-p2 | -16.2 | 0.28 | 0.15-0.17 s |
| blow-p3 | -15.5 | 0.46 | |

From level 3 to 8 the loudness stops growing (a Counter already reaches the master limiter at level 3): the growth there is the sub's
length and the snap (the tick's snap +6 dB, the Sun Gun's +4 dB). On a laptop or phone speaker the sub mostly goes, so there level 8 over 3
is the snap and the length.
