# Cutting a video to a song: how we make our trailers

A short kit from Counterstance's trailer pipeline, for any editor (human or Claude). Four scripts, all plain Python + ffmpeg:

| Script | What it does |
|---|---|
| `beatgrid.py song.mp3 grid.json` | The song's map: BPM, every beat, the downbeats, every onset, the biggest hits (needs `pip install librosa soundfile numpy`) |
| `lum.py clip.mp4` | A clip's impact frames: the brightness spikes (hits, flashes) to cut on (needs numpy) |
| `sheet.py clip.mp4 out.jpg t0 t1 step [cols] [width]` | A contact sheet: frames from t0 to t1 every `step` seconds, time-stamped (needs pillow) |
| `cut.py cut.json out.mp4` | Renders the cut: each shot starts exactly on its beat, the song is the sound. The format is in the file's header |

## The method

**Before cutting**
1. **Map the song first** (`beatgrid.py`). Listen once with the downbeats in hand and write down the sections: intro, build, drop,
   break, outro. Sections almost always start on a downbeat, every 4 or 8 bars.
2. **Write the shot list against that map before touching footage.** Each section has a job: the hook up front, the build, the payoff
   on the drop, a breath before the end. (Our one rejected trailer skipped this step.)
3. **Index the footage:** a contact sheet of every clip (`sheet.py`) and its impact frames (`lum.py`).

**Cutting**
4. **The song is the clock.** Cut points in exact seconds or beat numbers (`"db:12"`, the 12th downbeat), at a constant frame rate; never
   by eye on a timeline.
5. **Cut on downbeats; put the big hits on the song's transients.** In `cut.py`, `"hit"` places a clip's impact frame exactly on a cut
   (`"lead"` shows a little of the clip before it). One frame before the drum hit reads snappier than exactly on it. Big moments on bar
   or phrase boundaries, small ones on beats.
6. **Match the energy.** Long uninterrupted takes in the calm parts; cuts every 1-2 beats only in the build and drop. A cut in the middle
   of an action reads as a mistake, unless the action itself is the transition.
7. **Silence and hard stops:** a beat of black (`"black": true`) or near-silence before the drop makes the drop hit twice as hard.
8. **Text, if any:** few words, honest and casual, each line on and off on the grid. Our worst miss was an end card that fell off the
   music's timing.

**Checking**
9. **Look at every frame of the render:** a contact sheet of the whole cut, then close ones around every cut (no black flash, no
   half-frame, no repeated frame).
10. **Watch it at full speed with sound, twice:** once for timing, once for feel. Then change the cut list and render again: it's cheap.

## What our two best trailers taught us
- Lead with the most extreme, impressive moments, in long takes: the viewer should see how far it goes, not a montage of everything.
- Show the real thing (the actual gameplay camera, the HUD on), never staged shots the product can't deliver.
- Slow motion is a tool for a big moment, not a filter for everything.
- End on the strongest image, with the title on a downbeat, and let the song finish.
