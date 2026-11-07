# The Long Streets' sound, before and after (music lane, 2026-11-07)

The music lane's route measurement for the street (dev/refs/lanes/2026-11-06-music.md, "Measure the whole route"). Two takes, captured with
dev/trailer/capture.mjs from the working tree (the shots dev/trailer/shots/mu_streets.js and mu_streets_before.js):
- **Before:** the same take with the town bed and the street's bass patched out, as on main before this lane's 2026-11-07 landings.
- **After:** both changes in.

In each take the player stands still for 8 s at four places on the wedding night:
- the street's start (k 0);
- its middle (k 0.5);
- the doors (k 0.97);
- 350 m on (k 0.7), where a line comes on screen at 25 s.

Both run with the rain at its default 0.3 and the music on. The capture's own takes have the rain at 0, and navigator.webdriver keeps the
club's and the fight's music out of every Playwright capture.

| Segment | Before (LUFS / peak dBFS) | After |
|---|---|---|
| Start, k 0 | -29.5 / -18.0 (the storm) | -32.2 / -19.9 (the Heart, the air) |
| Middle, k 0.5 | -29.5 / -17.8 | -30.1 / -17.9 (the bass coming in) |
| Doors, k 0.97 | -29.5 / -18.0 | -22.6 / -10.9 (the club through the wall) |
| 350 m, a line on screen | -29.5 / -18.0 | -27.4 / -15.4 (ducked) |

ffmpeg ebur128 over each segment's middle 6 s. The strip shows a frame every 2 s with each take's spectrogram (log frequency) under it, before
above, after below. Above about 1 kHz the rain's hiss is gone; the club's low end grows toward the doors and drops under the line.

Not checked: how it sounds (the user's ears); co-op; the whole route (the intro and the club come next).

## Chapel Square

QA's `v5_chapel` take (rain 0, as their reel) is now -30.8 LUFS integrated, -1.1 dBFS peak. Their 2026-11-07 reel had -37.1 with no bed.
The town bed now plays under it, so the step down from the descent (-9.5) is 21.3 LU, not 27.6.

## The cut at 00:17 (mu_cut, QA's qa_cut with the club's music on)

The cue log (`mu_cut_cues.txt`, every 0.5 s):
- the club's 'wrong' part to 00:17;
- the drop at 00:17 (the choir's first entrance, FB-794; the dance stems carry none since b199c542);
- the part turns to 'horror' 3 s later, and the music ends with the take.

Quarter-second RMS of the take:
- -7 to -10 dB in the wrong phase;
- the "bar of silence" from about 0.4 s after the drop for about 1.75 s, at about -36 dB, not silence;
- -8 to -13 dB in horror.

`cut_silence_spectrogram.png` (log frequency, 1.5 to 5 s of the take) shows what fills it:
- a low rumble under 150 Hz (the club's horror ambience entering: hum and brown noise);
- the drop's metallic ring at 3.3, 6.5 and 13 kHz, dying over about 2 s.

The frames (`cut_silence_frames.png`) show the lights still on through it, going out as horror enters. Against QA's bar ("below -50 LUFS
short-term for its length") it fails. That's for HQ and coop-a: the drop and the club's mix are coop-a's, and the horror bed is the music
lane's.
