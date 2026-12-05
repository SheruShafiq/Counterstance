"""The game's recorded sound effects (js/samples.js plays them), made by a sound model through fal (ElevenLabs sound effects v3).

  python dev/tools/sfx_fal.py list                 what would be made, and what it would cost (sends nothing)
  python dev/tools/sfx_fal.py make [name ...]      make the takes that are not on disk yet (all, or the named sounds)
  python dev/tools/sfx_fal.py cut [name ...]       trim and level the takes into audio/sfx/<name>_<take>.mp3, and audio/sfx/sfx.json

The workbench's recipe (CounterstanceGame/proofs/a6-play/tools/sfx_fal.py), for the game: the takes as they came stay in dev/sfx_raw/
(cut can run again on them without paying), every job is logged there (prompt, seconds, request id), and the key is read from FAL_KEY
and never printed. Price when written (2026-11-25): $0.002 a second; make refuses to go over --max-usd in one run (default 0.25).
The model's checker refuses words of violence, so a blow is asked for the way a foley artist makes one (a bat into a leather bag).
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

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RAW, OUT = os.path.join(ROOT, "dev", "sfx_raw"), os.path.join(ROOT, "audio", "sfx")
ENDPOINT, PRICE = "elevenlabs/sound-effects/v3", 0.002
QUEUE = "https://queue.fal.run"
DRY = ", close and dry, no reverb, no music, no voice"

# name: (what to ask for, seconds asked for, takes, how it is cut)
#   cut: lead = seconds kept before the first loud moment; keep = the most seconds kept after it; on = how loud (of its loudest)
#        counts as the first loud moment (low for a sound that swells, so its rise is kept)
SOUNDS = {
    # Clyde's PULL (js/pull.js): the hook out, the bite, the chain reeled in, the stock's swing and its blow, the gun spun round his hand
    # and caught (the catch racks it), time slowing, the shots in it, a shell on the roof, time coming back
    "pull_hook": ("A heavy steel harpoon hook fired from a pneumatic launcher: one sharp punchy thunk and a fast rattling steel chain paying out after it" + DRY, 0.9, 3, dict(lead=0.004, keep=0.7)),
    "pull_bite": ("A heavy steel hook slamming into a thick leather sandbag, then a heavy chain snapping taut with a hard metallic clank" + DRY, 0.8, 3, dict(lead=0.004, keep=0.6)),
    "pull_reel": ("A heavy steel chain dragged in very fast through a steel ring: a rising rattling whirr of links that stops dead with a clunk" + DRY, 0.8, 3, dict(on=0.05, lead=0.02, keep=0.7)),
    "pull_swing": ("A heavy wooden rifle stock swung upward very fast through the air: one short deep whoosh, no impact" + DRY, 0.6, 3, dict(on=0.03, lead=0.03, keep=0.4)),
    "pull_crack": ("A wooden baseball bat swung up hard into a heavy leather punching bag: one deep punchy thud with a sharp splintering wooden crack on top" + DRY, 0.9, 3, dict(lead=0.003, keep=0.7)),
    "pull_flip": ("A heavy pump shotgun twirled once in the hand: a quick airy whirl of metal, then a firm slap of a gloved hand catching the fore-end" + DRY, 0.8, 3, dict(on=0.04, lead=0.02, keep=0.6)),
    "pull_rack": ("A pump action shotgun racked once, hard and fast: a crisp double metallic clack-clack" + DRY, 0.6, 3, dict(lead=0.003, keep=0.4)),
    "pull_slow": ("Time slowing down in a film: a deep heavy whoosh drawn inward that pitches down into a low sub rumble and fades, cinematic, no music, no voice", 1.4, 3, dict(on=0.03, lead=0.03, keep=1.3)),
    "pull_shot": ("One pump shotgun blast heard in slow motion: a huge deep booming blast with a long low rolling tail, cinematic" + DRY, 2.0, 3, dict(lead=0.004, keep=1.8)),
    "pull_shell": ("One empty plastic shotgun shell falling onto concrete: a few light hollow bouncing clinks" + DRY, 0.9, 3, dict(lead=0.003, keep=0.7)),
    "pull_back": ("Time snapping back to normal speed in a film: a short rising reversed whoosh that ends abruptly, cinematic, no music, no voice", 0.8, 2, dict(on=0.03, lead=0.02, keep=0.7)),
    "pull_airhit": ("A heavy leather sandbag hanging in the air hit hard by a shotgun blast: a deep punchy thump with a burst of torn canvas" + DRY, 0.8, 3, dict(lead=0.003, keep=0.6)),
    # Vee (2026-12-05): takes to be picked by ear, cut to scratch/vee_sound/takes (cut --out), not wired in yet. The rush (the charged
    # sprint, 20-33+ m/s) as layers a body at 100+ km/h would make, each its own sound; then her most repeated cues, where variety is thinnest.
    # (loop=True asks the model for a seamless loop: the held air bed)
    "vrush_charge": ("A deep steady low rumble that slowly and smoothly rises in pitch and intensity, tense and strained like a heavy spring being wound tighter, with a faint gritty grind underneath, continuous, no hit, no ending" + DRY, 2.5, 8, dict(on=0.03, lead=0.03, keep=2.45)),
    "vrush_launch": ("One heavy boot stamping hard on tarmac followed instantly by a big whoosh of air rushing away, like a sprinter blasting off the line" + DRY, 0.9, 8, dict(lead=0.004, keep=0.8)),
    "vrush_strike": ("A single very hard boot heel slamming flat onto tarmac at full sprint: one short tight punchy thud with a crisp gritty scuff, nothing after it" + DRY, 0.5, 6, dict(lead=0.003, keep=0.35)),
    "vrush_air": ("Steady roaring wind rushing past a body moving at very high speed, like the open window of a fast car on a motorway: a smooth deep roar of air, steady, no gusts, no engine", 4.0, 3, dict(on=0.05, lead=0.0, keep=4.0, loop=True)),
    "vrush_gear": ("One short deep whump of air pressure with a quick airy rip, like a big flag snapping once in a gale" + DRY, 0.8, 6, dict(lead=0.004, keep=0.7)),
    "vrush_break": ("A supersonic sonic boom: one huge deep sharp crack and boom, followed by a long roaring rush of air fading away, cinematic, no music, no voice", 1.8, 8, dict(lead=0.004, keep=1.75)),
    "vrush_turn": ("Sneaker soles skidding sideways across rough asphalt during a fast sharp turn: one continuous gritty rubber scrape, then quiet" + DRY, 0.9, 8, dict(on=0.05, lead=0.02, keep=0.85)),
    "vrush_skid": ("A runner braking hard from full speed: a long rough rubber boot skid scraping across gritty tarmac, slowing and ending with one firm planted step" + DRY, 1.4, 4, dict(on=0.05, lead=0.02, keep=1.35)),
    "vrush_end": ("A gust of wind dying away: a whoosh that starts strong right away and falls smoothly to stillness, a last soft flutter of cloth" + DRY, 1.5, 5, dict(on=0.05, lead=0.02, keep=1.45)),
    # round 2 (2026-12-05, the user: "the SFX could do a better job at conveying the speed and gravitas"): weight under the strike, the break
    # and the stop, pressure cracks for the gears, a tearing air layer that rises with speed, pass-bys of what she rips past
    "vrush_thud": ("One heavy deep thump of a heavy boot stomping down onto a thick concrete floor: a low chesty boom, the ground shuddering for an instant, very low and weighty, nothing after" + DRY, 0.5, 6, dict(lead=0.003, keep=0.4)),
    "vrush_boom": ("A sonic boom heard outdoors: one massive deep explosive boom with a heavy sub bass drop, rolling away across a wide open plain in a long low echoing tail, cinematic, no music, no voice", 2.5, 6, dict(lead=0.004, keep=2.4)),
    "vrush_crack": ("One sharp whip crack of air pressure with a deep thump under it, like a huge canvas sail snapping taut in a storm, short and punchy" + DRY, 0.6, 6, dict(lead=0.003, keep=0.5)),
    "vrush_rip": ("Air tearing past at extreme speed: a dense turbulent ripping roar of wind buffeting hard, like a race car at full speed with the window down, intense, continuous, no engine", 4.0, 3, dict(on=0.05, lead=0.0, keep=4.0, loop=True)),
    "vrush_pass": ("A thin metal pole flashing past very close at high speed: one short whoosh that swells and drops away with a quick Doppler fall in pitch" + DRY, 0.6, 6, dict(on=0.05, lead=0.02, keep=0.5)),
    "vrush_halt": ("A heavy body sliding to a hard stop on rough concrete: a deep grinding scrape of boots that slows fast and ends in one heavy solid thud, the ground shuddering" + DRY, 1.5, 4, dict(on=0.05, lead=0.01, keep=1.45)),
    "vrush_carve": ("A heavy boot carving sideways across rough concrete at high speed: a fast deep gritty grinding scrape spraying gravel, short and forceful" + DRY, 0.8, 6, dict(on=0.05, lead=0.01, keep=0.7)),
    # (the user tried Recorded: "isn't that great": the sneaker-like strike, the flag-snap gear and the sneaker skids read small; heavier ones)
    "vrush_stomp": ("A heavy steel hydraulic press stamping down hard onto a concrete slab: one deep heavy metallic thump with a short burst of crushed gravel, nothing after" + DRY, 0.5, 8, dict(lead=0.003, keep=0.3)),
    "vrush_blast": ("A huge burst of compressed air from a giant pneumatic valve: one deep powerful whoomp of pressure, very short, nothing after" + DRY, 0.7, 6, dict(lead=0.003, keep=0.55)),
    "vrush_thunder": ("A massive deep thunderclap directly overhead: one enormous cracking boom with a ground-shaking sub bass rumble rolling away for seconds, cinematic, no music, no voice, no rain", 3.0, 6, dict(lead=0.004, keep=2.9)),
    "vee_step_run": ("A single footstep: one hard-soled boot hitting concrete once while running, one short crisp tap, only one impact" + DRY, 0.5, 9, dict(lead=0.003, keep=0.09)),  # (cut before the heel-toe second tap every take has at 0.10-0.14 s)
    "vee_step_walk": ("A single footstep: one high heel clicking once on a stone floor, one short clean click, only one impact" + DRY, 0.5, 10, dict(lead=0.003, keep=0.3)),
    "vee_dash": ("A quick sidestep burst: a sharp short whoosh of air with the crisp snap of a cloth coat flicking, a light boot scuff" + DRY, 0.7, 4, dict(on=0.05, lead=0.01, keep=0.6)),
    "vee_jump": ("A light athlete jumping up off concrete: one soft boot push-off scuff and a quick rising whoosh of cloth, nothing after" + DRY, 0.6, 6, dict(on=0.05, lead=0.01, keep=0.5)),
    "vee_land_light": ("A light woman landing softly on her feet on concrete after a small hop: two quiet soft boot touches and a faint cloth rustle, very gentle" + DRY, 0.6, 4, dict(lead=0.003, keep=0.45)),
    "vee_land_heavy": ("An athlete landing hard in a crouch on concrete from a high jump: a firm deep boot thud, a gritty scrape and a cloth flap settling" + DRY, 1.0, 3, dict(lead=0.003, keep=0.8)),
    "vee_swing": ("A thin steel sword swished fast through the air: one clean sharp high whoosh, no impact" + DRY, 0.5, 7, dict(on=0.05, lead=0.02, keep=0.4)),
    "vee_swing_heavy": ("A long steel sword swung hard in a big wide arc: one long deep swooping whoosh through the air, no impact" + DRY, 0.7, 6, dict(on=0.05, lead=0.02, keep=0.6)),
    "vee_draw": ("A katana drawn fast from a lacquered wooden scabbard: a short click of the guard and a bright ringing metallic slide out" + DRY, 0.8, 4, dict(lead=0.004, keep=0.7)),
    "vee_sheathe": ("A katana slid slowly back into a lacquered wooden scabbard: a smooth metallic slide ending in one crisp solid click as the guard seats" + DRY, 0.9, 4, dict(on=0.05, lead=0.02, keep=0.85)),
    "vee_cloth": ("A long fitted black cloth coat tail flapping once as a runner turns: a quick heavy fabric flutter and snap" + DRY, 0.6, 4, dict(on=0.05, lead=0.01, keep=0.5)),
    "vee_chiburi": ("A katana flicked sharply downward once to shake it clean: a short whip of air and a faint bright steel ring" + DRY, 0.6, 3, dict(on=0.05, lead=0.01, keep=0.5)),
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
    # fal's media host serves a certificate chain Python cannot complete on this machine; curl uses the Windows store
    subprocess.run(["curl", "-fsSL", "--max-time", "120", "-o", path, url], check=True)
    return "%s take %d: %d bytes" % (name, take, os.path.getsize(path))


def todo(names):
    return [(n, t) for n in (names or SOUNDS) for t in range(SOUNDS[n][2]) if not os.path.exists(os.path.join(RAW, "%s_%d.mp3" % (n, t)))]


def cmd_list(a):
    jobs = todo(a.names)
    secs = sum(SOUNDS[n][1] for n, _ in jobs)
    print("%d takes to make, %.1f s, about $%.3f" % (len(jobs), secs, secs * PRICE))
    for n, v in SOUNDS.items():
        print("  %-12s %.1f s x %d   %s" % (n, v[1], v[2], v[0][:100]))


def safe(name, take):
    try:
        return one(name, take)
    except urllib.error.HTTPError as e:                                # 422 with "content_policy_violation": the checker refused the words
        return "%s take %d: FAILED (%d %s)" % (name, take, e.code, e.read().decode(errors="replace")[:160])
    except (OSError, subprocess.CalledProcessError, KeyError) as e:   # a dropped line: run make again, it only makes what is missing
        return "%s take %d: FAILED (%s)" % (name, take, type(e).__name__)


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


def cmd_cut(a):
    import numpy as np
    out_dir = os.path.abspath(a.out) if a.out else OUT                 # (--out: takes to audition somewhere the game doesn't load)
    os.makedirs(out_dir, exist_ok=True)
    rate = 44100
    book_path = os.path.join(out_dir, "sfx.json")
    book = json.load(open(book_path, encoding="utf-8")) if os.path.exists(book_path) else {}
    for name in (a.names or SOUNDS):
        _, _, takes, cut = SOUNDS[name]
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
            first = int(np.argmax(env > top * cut.get("on", 0.12)))  # the first loud moment
            a0 = max(0, first - int(rate * cut["lead"]))
            b0 = min(len(x), first + int(rate * cut["keep"]))
            quiet = np.nonzero(env[first:b0] > top * 0.003)[0]        # and no long silent tail
            if len(quiet):
                b0 = min(b0, first + int(quiet[-1]) + int(rate * 0.05))
            y = x[a0:b0].copy()
            fi, fo = max(1, int(rate * min(cut["lead"], 0.004))), max(1, min(len(y) // 3, int(rate * 0.04)))
            y[:fi] *= np.linspace(0, 1, fi)
            y[-fo:] *= np.linspace(1, 0, fo) ** 2
            y = y / np.abs(y).max() * 0.89                            # every take to the same peak; the game sets the levels
            rms = float(np.sqrt(np.mean(y * y)))
            onset = (first - a0) / rate                                # where its hit is, for a sound placed on a frame
            out = "%s_%d.mp3" % (name, t)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "128k", os.path.join(out_dir, out)], input=y.astype(np.float32).tobytes(), check=True)
            book[name].append({"f": out, "rms": round(rms, 4), "on": round(onset, 4), "dur": round(len(y) / rate, 3)})
            print("  %-16s %5.0f ms   loudness %.3f   hit at %3.0f ms" % (out, len(y) * 1000 / rate, rms, onset * 1000))
    with open(book_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(book, f, indent=1)
        f.write("\n")
    print("wrote %s" % book_path)


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    for name, fn in (("list", cmd_list), ("make", cmd_make), ("cut", cmd_cut)):
        s = sub.add_parser(name)
        s.add_argument("names", nargs="*")
        s.add_argument("--max-usd", type=float, default=0.25)
        s.add_argument("--out", default=None)
        s.set_defaults(fn=fn)
    a = p.parse_args()
    for n in a.names:
        if n not in SOUNDS:
            die("No sound called %s." % n)
    a.fn(a)


if __name__ == "__main__":
    main()
