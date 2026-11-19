"""Proof A6: the exchange's sounds, made by a sound model through fal (ElevenLabs sound effects v3) instead of in the browser.

  python tools/sfx_fal.py list                 what would be made, and what it would cost (sends nothing)
  python tools/sfx_fal.py make [name ...]      make the takes that are not on disk yet (all, or the named sounds)
  python tools/sfx_fal.py cut                  trim, level and write the takes into play/sfx/ as WAV, with play/sfx/sfx.json

The key is read from FAL_KEY and never printed. Every job is appended to build/sfx_raw/log.jsonl (prompt, seconds, request id).
The takes as they came stay in build/sfx_raw/; `cut` can be run again on them without paying again.
Price when written (2026-11-17): $0.002 a second. `make` refuses to go over --max-usd in one run (default 0.25).
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW, OUT = os.path.join(HERE, "build", "sfx_raw"), os.path.join(HERE, "play", "sfx")
ENDPOINT, PRICE = "elevenlabs/sound-effects/v3", 0.002
QUEUE = "https://queue.fal.run"
DRY = ", close and dry, no reverb, no music, no voice"

# name: (what to ask for, seconds asked for, takes, how it is cut)
#   cut: lead = seconds kept before the first loud moment; keep = the most seconds kept after it; loop = a loop, cut nowhere;
#        on = how loud (of its loudest) counts as the first loud moment: low for a sound that swells, so its rise is kept
# The model's checker refuses words of violence ("flesh", "body" with a blade), so a cut is asked for the way a foley artist makes
# one: a blade through a melon in cloth.
SOUNDS = {
    "whoosh": ("One single fast katana swing, a thin sharp blade slicing through the air, a quick airy whoosh with a faint steel hiss, no impact" + DRY, 0.7, 3, dict(on=0.02, lead=0.02, keep=0.45)),
    "hit": ("One single heavy chop of a big sharp steel blade through a wet watermelon wrapped in thick cloth: a punchy wet thump with a tearing of cloth and a short bright ring of steel" + DRY, 0.9, 3, dict(lead=0.005, keep=0.7)),
    "step": ("One single footstep of a leather boot landing on gritty concrete at a run" + DRY, 0.5, 4, dict(lead=0.004, keep=0.22)),
    "skid": ("A short skid of a boot sole on gritty concrete, scraping to a sudden stop" + DRY, 0.8, 2, dict(on=0.02, lead=0.01, keep=0.6)),
    "push": ("A sudden dash start: a boot sole biting and pushing hard off gritty ground with a snap of cloth, very short" + DRY, 0.6, 2, dict(on=0.02, lead=0.008, keep=0.4)),
    "clang": ("A steel sword dropped onto a stone floor: one bright metallic clang, then a short rattle as it settles" + DRY, 1.6, 2, dict(lead=0.005, keep=1.4)),
    "coil": ("A short rising tension swell before a sword strike: air being drawn in and a low rumble swelling fast, cinematic, then cut off dead, no music, no voice", 0.8, 2, dict(on=0.02, lead=0.02, keep=0.7)),
    "strike": ("One ultra clean katana slice: a razor sharp high shing of steel with a long pure ringing tail, over a deep sub bass drop, a cinematic anime finishing blow, no music, no voice", 2.5, 3, dict(lead=0.004, keep=2.3)),
    "tick": ("One single dry mechanical click, like a film projector advancing one frame, extremely short" + DRY, 0.5, 2, dict(lead=0.002, keep=0.07)),
    "red": ("A deep dark sub bass swell, a low ominous breath swelling quickly and stopping, short, no music, no voice", 0.7, 2, dict(on=0.02, lead=0.02, keep=0.6)),
    "release": ("A water balloon bursting: a sudden wet splash and spray of water slapping onto a hard floor, then a few heavy drips" + DRY, 1.8, 3, dict(lead=0.01, keep=1.6)),
    "thud": ("A heavy body collapsing onto a concrete floor: one dull heavy thud with a rustle of cloth" + DRY, 0.9, 3, dict(lead=0.006, keep=0.7)),
    # the rest of her movement (2026-11-18): the sounds above were made for a run and a fight, and fell apart on these
    "jump": ("A quick athletic jump take-off: two boots pushing hard off gritty concrete with a sharp rustle of cloth, very short" + DRY, 0.6, 2, dict(lead=0.006, keep=0.4)),
    "land": ("Landing on both feet on concrete after a jump: one firm double thump of boots and cloth settling, short" + DRY, 0.7, 3, dict(lead=0.005, keep=0.5)),
    "dashgo": ("A sudden very fast dash: a sharp airy burst and a snap of cloth rushing past, very short, no impact, no music, no voice", 0.6, 2, dict(on=0.02, lead=0.01, keep=0.45)),
    "airjump": ("A short soft burst of air and a snap of cloth, like kicking off in mid air, very short, no impact, no music, no voice", 0.5, 2, dict(on=0.02, lead=0.01, keep=0.35)),
    "rush": ("A powerful burst into a sprint: a deep punch of air and a rushing whoosh that trails away, no music, no voice", 1.2, 2, dict(on=0.02, lead=0.01, keep=1.0)),
    "stepfast": ("One single light quick footstep of a boot on gritty concrete at a sprint, very short" + DRY, 0.5, 3, dict(lead=0.003, keep=0.14)),
    "slide": ("Sliding along gritty concrete on cloth and a boot: one long steady even scrape, no bumps, no music, no voice", 3.0, 2, dict(loop=True)),
    # the man fights back (2026-11-18): a parry and the warning before his cut
    "clash": ("Two steel bars struck together hard: one sharp bright metallic clang with a short clean ring" + DRY, 0.8, 3, dict(lead=0.004, keep=0.7)),
    "glint": ("One very short bright high metallic shimmer, a tiny bell-like ping with a quick fade, no music, no voice", 0.5, 2, dict(lead=0.005, keep=0.4)),
    # the rest of her ground string (2026-11-19): the thrust going in, the wheel's sweep, the falling cut meeting the floor
    "stab": ("One single steel rod driven hard and deep into a wet watermelon wrapped in thick cloth: a short dull punch, a wet squelch and a scrape of steel" + DRY, 0.8, 2, dict(lead=0.005, keep=0.6)),
    "spin": ("A long sword swung in one full fast circle through the air: one wide deep whoosh that sweeps round once and tails off, no impact" + DRY, 1.0, 2, dict(on=0.02, lead=0.02, keep=0.7)),
    "slam": ("A heavy steel blade brought down hard onto a stone floor: one deep hard thump with a sharp crack, then grit and small stones scattering" + DRY, 1.2, 2, dict(lead=0.005, keep=1.0)),
    "blast": ("One very large old iron signal cannon fired once outdoors, heard from close by: a deep hard boom with a sharp crack at its front and a short heavy tail" + DRY, 1.4, 2, dict(lead=0.005, keep=1.2)),
    "air": ("Steady wind rushing past the ears while sprinting, a soft even airy rush, no gusts, no music, no voice", 4.0, 2, dict(loop=True)),
}


def die(msg):
    print(msg, file=sys.stderr)
    sys.exit(1)


def call(method, url, body=None):
    key = os.environ.get("FAL_KEY", "").strip()
    if not key:
        die("FAL_KEY is not set.")
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"Authorization": "Key " + key, "Accept": "application/json", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        raw = r.read()
        return json.loads(raw) if raw else {}


def one(name, take):
    ask, secs, _, cut = SOUNDS[name]
    path = os.path.join(RAW, "%s_%d.mp3" % (name, take))
    body = {"text": ask, "duration_seconds": secs, "prompt_influence": 0.45, "output_format": "mp3_44100_192", "loop": bool(cut.get("loop"))}
    sub = call("POST", "%s/%s" % (QUEUE, ENDPOINT), body)
    rid = sub["request_id"]
    with open(os.path.join(RAW, "log.jsonl"), "a", encoding="utf-8") as f:
        f.write(json.dumps({"time": time.strftime("%Y-%m-%dT%H:%M:%S"), "endpoint": ENDPOINT, "request_id": rid, "file": os.path.basename(path), "input": body, "usd": round(secs * PRICE, 4)}) + "\n")
    t0 = time.time()
    while call("GET", sub["status_url"]).get("status") != "COMPLETED":
        if time.time() - t0 > 300:
            return "%s take %d: still running after 300 s (request %s)" % (name, take, rid)
        time.sleep(2)
    url = call("GET", sub["response_url"])["audio"]["url"]
    # fal's media host serves a certificate chain Python cannot complete on this machine; curl uses the Windows store (as in a3's fal.py)
    subprocess.run(["curl", "-fsSL", "--max-time", "120", "-o", path, url], check=True)
    return "%s take %d: %d bytes" % (name, take, os.path.getsize(path))


def todo(names):
    return [(n, t) for n in (names or SOUNDS) for t in range(SOUNDS[n][2]) if not os.path.exists(os.path.join(RAW, "%s_%d.mp3" % (n, t)))]


def cmd_list(a):
    jobs = todo(a.names)
    secs = sum(SOUNDS[n][1] for n, _ in jobs)
    print("%d takes to make, %.1f s, about $%.3f" % (len(jobs), secs, secs * PRICE))
    for n, v in SOUNDS.items():
        print("  %-8s %.1f s x %d   %s" % (n, v[1], v[2], v[0][:110]))


def cmd_make(a):
    os.makedirs(RAW, exist_ok=True)
    jobs = todo(a.names)
    usd = sum(SOUNDS[n][1] for n, _ in jobs) * PRICE
    print("%d takes, about $%.3f (cap $%.2f)" % (len(jobs), usd, a.max_usd), flush=True)
    if usd > a.max_usd:
        die("Refusing: over the cap.")
    with ThreadPoolExecutor(4) as pool:
        for line in pool.map(lambda j: safe(*j), jobs):
            print("  " + line, flush=True)


def safe(name, take):
    try:
        return one(name, take)
    except urllib.error.HTTPError as e:                                # 422 with "content_policy_violation": the checker refused the words
        return "%s take %d: FAILED (%d %s)" % (name, take, e.code, e.read().decode(errors="replace")[:160])
    except (OSError, subprocess.CalledProcessError, KeyError) as e:   # a dropped line: run make again, it only makes what is missing
        return "%s take %d: FAILED (%s)" % (name, take, type(e).__name__)


def cmd_cut(a):
    import numpy as np
    import soundfile as sf
    os.makedirs(OUT, exist_ok=True)
    rate, book = 44100, {}
    for name, (_, _, takes, cut) in SOUNDS.items():
        book[name] = []
        for t in range(takes):
            src = os.path.join(RAW, "%s_%d.mp3" % (name, t))
            if not os.path.exists(src):
                continue
            pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"], capture_output=True, check=True).stdout
            x = np.frombuffer(pcm, dtype=np.float32).copy()
            if not len(x) or np.abs(x).max() < 1e-4:
                print("  %s take %d: silent, left out" % (name, t))
                continue
            win = int(rate * 0.003)                                  # loudness in 3 ms steps
            env = np.sqrt(np.convolve(x * x, np.ones(win) / win, mode="same"))
            top = env.max()
            note = ""
            if cut.get("loop"):
                y = x
            else:
                first = int(np.argmax(env > top * cut.get("on", 0.12)))  # the first loud moment
                a0 = max(0, first - int(rate * cut["lead"]))
                b0 = min(len(x), first + int(rate * cut["keep"]))
                quiet = np.nonzero(env[first:b0] > top * 0.003)[0]    # and no long silent tail
                if len(quiet):
                    b0 = min(b0, first + int(quiet[-1]) + int(rate * 0.05))
                y = x[a0:b0].copy()
                fi, fo = max(1, int(rate * min(cut["lead"], 0.004))), max(1, min(len(y) // 3, int(rate * 0.04)))
                y[:fi] *= np.linspace(0, 1, fi)
                y[-fo:] *= np.linspace(1, 0, fo) ** 2
                # is it one sound or several? (a "single footstep" that came back as three)
                e2 = env[a0:b0]
                later = np.nonzero(e2[int(rate * 0.12):] > e2.max() * 0.7)[0]
                if name in ("step", "tick", "hit", "thud") and len(later):
                    note = "  (a second loud moment %.0f ms in)" % (120 + later[0] * 1000 / rate)
            y = y / np.abs(y).max() * 0.89                            # every take to the same peak; the page sets the levels
            rms = float(np.sqrt(np.mean(y * y)))
            spec = np.abs(np.fft.rfft(y * np.hanning(len(y))))
            mid = float((spec * np.fft.rfftfreq(len(y), 1 / rate)).sum() / max(spec.sum(), 1e-9))
            out = "%s_%d.wav" % (name, t)
            sf.write(os.path.join(OUT, out), y, rate, subtype="PCM_16")
            book[name].append(out)
            print("  %-12s %5.0f ms   loudness %.3f   centre %5.0f Hz%s" % (out, len(y) * 1000 / rate, rms, mid, note))
    with open(os.path.join(OUT, "sfx.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(book, f, indent=1)
        f.write("\n")
    print("wrote %d sounds to %s" % (sum(len(v) for v in book.values()), OUT))


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    for name, fn in (("list", cmd_list), ("make", cmd_make), ("cut", cmd_cut)):
        s = sub.add_parser(name)
        s.add_argument("names", nargs="*")
        s.add_argument("--max-usd", type=float, default=0.25)
        s.set_defaults(fn=fn)
    a = p.parse_args()
    for n in a.names:
        if n not in SOUNDS:
            die("No sound called %s." % n)
    a.fn(a)


if __name__ == "__main__":
    main()
