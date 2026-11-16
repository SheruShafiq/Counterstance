"""Proof A5: composite the coil-to-flick strike, seen from the play camera, into the beats of the Slaughter Pass.

  python compose_play.py <render_dir> <beats.json> <out_dir>

a4's compose.py made for the camera behind her: the ground fills the picture, the cut runs across the screen at the angle the
scene measured (overlay.json, cut_dir), and the crescent is a real shape in the render (pure green there, keyed to white here)
so her body hides the part of it that passes behind her.
  coil     the world as it is
  streak   one frame: the world dimmed, one bright line along the cut
  invert   one inverted frame: she is already in the after-pose, the whole crescent drawn
  hold     the after-pose; the crescent thins and shortens over five frames; a ring on the ground
  dark     one frame of the world's light cut
  strobe   seven graphic frames
  red      the world red, the figures white, the blood bursting white from his neck
  cutline  one dark frame with the cut line
  release  the world again: the blood, the head going, the body dropping (the physics)
"""
import json
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

rdir, beats_path, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
beats = json.load(open(beats_path))["beats"]
ov = json.load(open(os.path.join(rdir, "overlay.json")))
W, H = ov["size"]
HZ = max(8.0, ov["horizon_y"])
PPM_HER, SQ_HER = ov["her_scale"]
PPM, SQ = ov["him_scale"]
n_ = math.hypot(*ov["cut_dir"]) or 1.0
CX, CY = ov["cut_dir"][0] / n_, ov["cut_dir"][1] / n_           # the cut's direction on the screen, her left to her right
BASE = math.atan2(-CY, CX)
rng = random.Random(7)


def backdrop():
    y = np.arange(H, dtype=np.float32)[:, None]
    x = np.arange(W, dtype=np.float32)[None, :]
    img = np.zeros((H, W, 3), np.float32)
    sky_t = np.clip(y / HZ, 0, 1)
    sky = np.array([78, 72, 76]) * (1 - sky_t[..., None]) + np.array([128, 110, 102]) * sky_t[..., None]   # haze, not a dark bar
    g_t = np.clip((y - HZ) / (H - HZ), 0, 1) ** 0.7
    ground = np.array([142, 116, 100]) * (1 - g_t[..., None]) + np.array([100, 77, 66]) * g_t[..., None]
    img[:] = np.where(y[..., None] < HZ, sky, ground)
    prof = HZ - 6 - 12 * (0.5 + 0.5 * np.sin(x[0] / 37.0) * np.sin(x[0] / 113.0 + 1.3)) - 5 * np.abs(np.sin(x[0] / 9.0 + np.sin(x[0] / 31.0)))
    hills = (y < HZ) & (y > prof[None, :])
    img[hills] = np.array([104, 92, 90])
    cx, cy = ov["frames"][0]["neck"][0] - 60, ov["frames"][0]["him_ground"][1] - 40      # a pool of light where they stand
    r = np.sqrt(((x - cx) / W) ** 2 + ((y - cy) / H) ** 2)
    img *= (1.10 - 0.42 * np.clip(r, 0, 1))[..., None]
    noise = np.random.default_rng(3).normal(0, 2.0, (H, W, 1))
    return Image.fromarray(np.clip(img + noise, 0, 255).astype(np.uint8)).convert("RGBA")


BG = backdrop()


def figures(f):
    """the render, with the green crescent keyed to white"""
    a = np.asarray(Image.open(os.path.join(rdir, "f_%04d.png" % f)).convert("RGBA")).astype(np.float32)
    k = np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / 22.0, 0, 1)[..., None]   # any green lead at all: lit faces wash out
    a[..., :3] = a[..., :3] * (1 - k) + 255.0 * k
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def shadows(base, rec):
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    for (x, y), ppm, sq in ((rec["her_ground"], PPM_HER, SQ_HER), (rec["him_ground"], PPM, SQ))[:1 if ov.get("solo") else 2]:
        rx = 0.40 * ppm
        d.ellipse([x - rx, y - rx * sq, x + rx, y + rx * sq], fill=(20, 12, 10, 105))
    return Image.alpha_composite(base, sh.filter(ImageFilter.GaussianBlur(6)))


def alpha(fig):
    return fig.split()[3]


def silhouette(fig, colour):
    s = Image.new("RGBA", (W, H), colour + (0,))
    s.putalpha(alpha(fig))
    return s


def world(f, rec):
    return Image.alpha_composite(shadows(BG.copy(), rec), figures(f))


def darken(img, k):
    return Image.eval(img.convert("RGB"), lambda v: int(v * k)).convert("RGBA")


def split(img, dx):
    r, g, b, a = img.split()
    return Image.merge("RGBA", (ImageChops.offset(r, dx, 0), g, ImageChops.offset(b, -dx, 0), a))


def along(x, y, a, b):
    """two points on the cut's line through (x, y): a pixels back along it, b pixels on"""
    return [(x - CX * a, y - CY * a), (x + CX * b, y + CY * b)]


def cutline(img, x, y, fill, width, glow=0):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(lay).line(along(x, y, 2000, 2000), fill=fill, width=width)
    if glow:
        img = Image.alpha_composite(img, lay.filter(ImageFilter.GaussianBlur(glow)))
    return Image.alpha_composite(img, lay)


SPLAT = []
for k in range(70):
    ang = rng.gauss(0.0, 0.55) if rng.random() < 0.75 else rng.uniform(-math.pi, math.pi)   # mostly along the cut, away from her
    ang += rng.choice((0, 0, 0, math.pi * 0.15, -math.pi * 0.25))
    length = rng.uniform(12, 95) * (1.4 if abs(ang) < 0.4 else 0.8)
    SPLAT.append((ang + BASE, length, rng.uniform(1.0, 4.0), rng.random() < 0.45))


def red_world(f, rec, i, n):
    fig = figures(f)
    nx, ny = rec["neck"]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - nx) / W) ** 2 + ((yy - ny) / H) ** 2)
    k = np.clip(1.0 - r * 1.3, 0, 1)[..., None]
    band = 0.97 + 0.03 * np.sin(yy / 9.0)[..., None]
    col = (np.array([196, 8, 22]) * k + np.array([84, 0, 10]) * (1 - k)) * band
    img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).convert("RGBA")
    img = Image.alpha_composite(img, silhouette(fig, (255, 255, 255)))
    d = ImageDraw.Draw(img)
    grow = min(1.0, 0.55 + 0.15 * i) * (1.0 + 0.012 * i)        # bursts in three frames, then settles outward slowly
    s = PPM / 150.0
    for ang, length, w, drop in SPLAT:
        L = length * grow * s
        x1, y1 = nx + math.cos(ang) * L, ny - math.sin(ang) * L * 0.7
        if drop:
            d.ellipse([x1 - w * 1.4, y1 - w * 1.4, x1 + w * 1.4, y1 + w * 1.4], fill=(255, 255, 255, 255))
        else:
            d.line([(nx + math.cos(ang) * L * 0.25, ny - math.sin(ang) * L * 0.18), (x1, y1)], fill=(255, 255, 255, 255), width=max(1, int(w)))
    if i == 0:
        img = cutline(img, nx, ny, (255, 255, 255, 255), 3)
    if i in (0, 1) or i == n - 1:
        img = split(img, 7 if i != 1 else 4)
    return img


def strobe(f, rec, i):
    fig = figures(f)
    nx, ny = rec["neck"]
    white = Image.new("RGBA", (W, H), (250, 250, 248, 255))
    black = Image.new("RGBA", (W, H), (6, 6, 8, 255))
    if i == 0:                                                   # white, black figures, speed lines along the cut
        img = Image.alpha_composite(white, silhouette(fig, (10, 10, 12)))
        d = ImageDraw.Draw(img)
        for _ in range(26):
            off = rng.gauss(0, 70)
            x0, y0 = nx - CY * off + CX * rng.uniform(-900, -100), ny + CX * off + CY * rng.uniform(-900, -100)
            L = rng.uniform(150, 600)
            d.line([(x0, y0), (x0 + CX * L, y0 + CY * L)], fill=(40, 40, 44, 255), width=rng.choice((1, 2, 3)))
        return img
    if i == 1:                                                   # the negative, a bright band along the cut
        img = Image.alpha_composite(black, silhouette(fig, (235, 235, 235)))
        return cutline(img, nx, ny, (255, 255, 255, 255), 8, glow=6)
    if i == 2:                                                   # a radial burst from his neck
        img = white.copy()
        d = ImageDraw.Draw(img)
        for k in range(140):
            a = rng.uniform(0, 2 * math.pi)
            r0, r1 = rng.uniform(40, 120), rng.uniform(300, 900)
            d.line([(nx + math.cos(a) * r0, ny + math.sin(a) * r0), (nx + math.cos(a) * r1, ny + math.sin(a) * r1)], fill=(170, 170, 174, 255), width=1)
        img = Image.alpha_composite(img, silhouette(fig, (12, 12, 14)))
        d = ImageDraw.Draw(img)
        for a in (0, math.pi / 2, math.pi, 3 * math.pi / 2):
            d.polygon([(nx, ny), (nx + math.cos(a + 0.12) * 26, ny + math.sin(a + 0.12) * 26), (nx + math.cos(a) * 90, ny + math.sin(a) * 90),
                       (nx + math.cos(a - 0.12) * 26, ny + math.sin(a - 0.12) * 26)], fill=(0, 0, 0, 255))
        return img
    if i == 3:                                                   # black, grey figures, the cut line
        img = Image.alpha_composite(black, silhouette(fig, (120, 120, 124)))
        return cutline(img, nx, ny, (255, 255, 255, 255), 2)
    if i == 4:                                                   # white, the figures smeared along the cut
        sm = silhouette(fig, (14, 14, 16))
        acc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for dx in range(-60, 61, 12):
            acc = Image.alpha_composite(acc, Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 0)), ImageChops.offset(sm, int(dx * CX), int(dx * CY)), 0.35))
        return Image.alpha_composite(white, acc)
    if i == 5:                                                   # black, a four-point star at his neck
        img = black.copy()
        glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        g = ImageDraw.Draw(glow)
        for k in range(90):
            a = rng.uniform(0, 2 * math.pi)
            g.line([(nx + math.cos(a) * 60, ny + math.sin(a) * 60), (nx + math.cos(a) * rng.uniform(110, 190), ny + math.sin(a) * rng.uniform(110, 190))], fill=(200, 200, 210, 160), width=1)
        img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(1.2)))
        d = ImageDraw.Draw(img)
        for a, L in ((0, 160), (math.pi / 2, 70), (math.pi, 160), (3 * math.pi / 2, 70)):
            d.polygon([(nx, ny - 6), (nx + math.cos(a) * L, ny + math.sin(a) * L), (nx, ny + 6)] if a in (0, math.pi) else
                      [(nx - 6, ny), (nx + math.cos(a) * L, ny + math.sin(a) * L), (nx + 6, ny)], fill=(255, 255, 255, 255))
        d.ellipse([nx - 10, ny - 10, nx + 10, ny + 10], fill=(255, 255, 255, 255))
        return img
    return cutline(white.copy(), nx, ny, (150, 150, 154, 255), 2)   # white, a thin grey line where the cut ran


class Blood:
    """screen-space drops: a burst from his neck at the release, then a stream for a few frames; drops that land stay"""

    def __init__(self, ground_y):
        self.p, self.stuck, self.gy = [], [], ground_y

    def emit(self, x, y, n, speed, spread, up):
        for _ in range(n):
            a = rng.gauss(0.15, spread) + BASE
            v = rng.uniform(0.3, 1.0) * speed * PPM / 24.0
            self.p.append([x, y, math.cos(a) * v, -abs(math.sin(a)) * v * up - rng.uniform(0, 3), rng.uniform(1.2, 3.8),
                           self.gy + rng.uniform(-18, 26)])

    def step(self):
        g = 9.8 * PPM / 24.0 / 24.0
        keep = []
        for q in self.p:
            q[0] += q[2]
            q[1] += q[3]
            q[3] += g
            if q[1] >= q[5]:
                self.stuck.append((q[0], q[5], q[4] * rng.uniform(1.5, 3.0)))
            else:
                keep.append(q)
        self.p = keep

    def draw(self, img):
        d = ImageDraw.Draw(img)
        for x, y, r in self.stuck:
            d.ellipse([x - r * 1.8, y - r * 1.8 * SQ, x + r * 1.8, y + r * 1.8 * SQ], fill=(92, 8, 12, 255))
        for x, y, vx, vy, r, _ in self.p:
            d.line([(x - vx * 0.8, y - vy * 0.8), (x, y)], fill=(120, 10, 16, 255), width=max(1, int(r)))
        return img


frames = {r["frame"]: r for r in ov["frames"]}
blood = None
for b in beats:
    f, beat, i, n = b["frame"], b["beat"], b["i"], b["n"]
    rec = frames[f]
    if beat in ("coil", "plain"):
        img = world(f, rec)
    elif beat == "streak":
        img = cutline(darken(world(f, rec), 0.72), rec["neck"][0], rec["neck"][1], (235, 255, 255, 255), 4, glow=5)
    elif beat == "invert":
        img = ImageChops.invert(world(f, rec).convert("RGB")).convert("RGBA")
    elif beat == "hold":
        img = world(f, rec)
        if i < 6:                                                # a ring on the ground under her, spreading and fading
            x, y = rec["her_ground"]
            r = (0.35 + 0.28 * i) * PPM_HER
            ring = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse([x - r, y - r * SQ_HER, x + r, y + r * SQ_HER], outline=(255, 255, 255, int(150 * (1 - i / 6))), width=2)
            under = Image.alpha_composite(shadows(BG.copy(), rec), ring)       # on the ground: under the figures
            img = Image.alpha_composite(under, figures(f))
    elif beat == "dark":
        img = darken(world(f, rec), 0.26)
    elif beat == "strobe":
        img = strobe(f, rec, i)
    elif beat == "red":
        img = red_world(f, rec, i, n)
    elif beat == "cutline":
        img = cutline(darken(world(f, rec), 0.14), rec["neck"][0], rec["neck"][1], (255, 255, 255, 255), 3, glow=4)
    else:                                                        # release
        img = world(f, rec)
        nx, ny = rec["neck"]
        if blood is None:
            blood = Blood(rec["him_ground"][1])
        if i == 0:
            blood.emit(nx, ny, 140, 5.0, 0.7, 1.0)
        elif i < 7:
            blood.emit(nx, ny, 18, 3.0, 0.35, 0.8)
        hx, hy = rec["head"]
        if i < 10:
            blood.emit(hx, hy, 4, 1.0, 1.2, 0.5)
        blood.step()
        img = blood.draw(img)
    img.convert("RGB").save(os.path.join(out, "c_%04d.png" % f))
print("COMPOSE", len(beats), "frames")
