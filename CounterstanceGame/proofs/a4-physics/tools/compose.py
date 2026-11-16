"""Proof A4, the direction pass: composite the re-timed execution into the beats of the Slaughter Pass.

  python compose.py <render_dir> <beats.json> <out_dir>

Reads the flat figure renders (RGBA, transparent world) and overlay.json from render_dir; paints the world and every beat's
treatment, measured from Combat Gods Remake 3:59+06 to 4:01+11 (RESEARCH.md, Combat Gods parts 2, 5 and 7):
  coil     the world as it is
  streak   one frame: her body smeared along the dash, cyan-white
  invert   one inverted frame
  hold     the after-pose; a solid white crescent over the hidden swing, from the hilt, gone in five frames; a ring on the ground
  dark     one frame of the world's light cut
  strobe   seven graphic frames: white and black, speed lines, a radial burst, a star, the cut line
  red      the world red, the figures white, the blood bursting white from his neck, a colour split on the first and last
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
HZ = ov["horizon_y"]
PPM = ov["px_per_m_at_him"]
rng = random.Random(7)


def backdrop():
    y = np.arange(H, dtype=np.float32)[:, None]
    img = np.zeros((H, W, 3), np.float32)
    sky_t = np.clip(y / HZ, 0, 1)
    sky = np.array([34, 33, 39]) * (1 - sky_t[..., None]) + np.array([92, 84, 88]) * sky_t[..., None]
    g_t = np.clip((y - HZ) / (H - HZ), 0, 1)
    ground = np.array([134, 108, 92]) * (1 - g_t[..., None]) + np.array([104, 80, 68]) * g_t[..., None]
    img[:] = np.where(y[..., None] < HZ, sky, ground)
    # far hills on the horizon: a ragged band
    x = np.arange(W)
    prof = HZ - 8 - 14 * (0.5 + 0.5 * np.sin(x / 37.0) * np.sin(x / 113.0 + 1.3)) - 6 * np.abs(np.sin(x / 9.0 + np.sin(x / 31.0)))
    hills = (y < HZ) & (y > prof[None, :])
    img[hills] = np.array([70, 63, 68])
    noise = np.random.default_rng(3).normal(0, 2.0, (H, W, 1))
    return Image.fromarray(np.clip(img + noise, 0, 255).astype(np.uint8)).convert("RGBA")


BG = backdrop()


def figures(f):
    return Image.open(os.path.join(rdir, "f_%04d.png" % f)).convert("RGBA")


def shadows(base, rec):
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    for k in (2, 5):                                            # under each pelvis
        x, y = rec["feet"][k]
        y = max(y, rec["feet"][k - 2][1], rec["feet"][k - 1][1])
        d.ellipse([x - 48, y - 5, x + 48, y + 6], fill=(20, 12, 10, 90))
    return Image.alpha_composite(base, sh.filter(ImageFilter.GaussianBlur(4)))


def alpha(fig):
    return fig.split()[3]


def silhouette(fig, colour):
    s = Image.new("RGBA", (W, H), colour + (0,))
    s.putalpha(alpha(fig))
    return s


def world(f, rec):
    return Image.alpha_composite(shadows(BG.copy(), rec), figures(f))


def crescent(img, keep, a):
    """the hidden swing as one solid white crescent, from the hilt out; keep = the share of the arc still drawn"""
    arc = ov["arc"]
    n = max(2, int(len(arc) * keep))
    arc = arc[-n:]
    mid = [(p[1][0] * 0.62 + p[0][0] * 0.38, p[1][1] * 0.62 + p[0][1] * 0.38) for p in arc]   # a band along the tip's path
    taper = [(m[0] + (p[1][0] - m[0]) * (1 - k / len(arc)) * 0.0, m[1]) for k, (m, p) in enumerate(zip(mid, arc))]
    poly = [tuple(m) for m in mid] + [tuple(p[1]) for p in reversed(arc)]
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.polygon(poly, fill=(255, 255, 255, int(200 * a)))
    d.line([tuple(p[1]) for p in arc], fill=(255, 255, 255, int(255 * a)), width=3)     # the tip edge, brightest
    return Image.alpha_composite(img, lay.filter(ImageFilter.GaussianBlur(0.8)))


def darken(img, k):
    return Image.eval(img.convert("RGB"), lambda v: int(v * k)).convert("RGBA")


def split(img, dx):
    r, g, b, a = img.split()
    return Image.merge("RGBA", (ImageChops.offset(r, dx, 0), g, ImageChops.offset(b, -dx, 0), a))


# the blood: one splatter pattern for the red world (white), grown from his neck
SPLAT = []
for k in range(70):
    ang = rng.gauss(0.0, 0.55) if rng.random() < 0.75 else rng.uniform(-math.pi, math.pi)   # mostly along the cut, away from her
    ang += rng.choice((0, 0, 0, math.pi * 0.15, -math.pi * 0.25))
    length = rng.uniform(12, 95) * (1.4 if abs(ang) < 0.4 else 0.8)
    SPLAT.append((ang, length, rng.uniform(1.0, 4.0), rng.random() < 0.45))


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
    for ang, length, w, drop in SPLAT:
        L = length * grow
        x1, y1 = nx + math.cos(ang) * L, ny - math.sin(ang) * L * 0.6
        if drop:
            d.ellipse([x1 - w * 1.4, y1 - w * 1.4, x1 + w * 1.4, y1 + w * 1.4], fill=(255, 255, 255, 255))
        else:
            d.line([(nx + math.cos(ang) * L * 0.25, ny - math.sin(ang) * L * 0.15), (x1, y1)], fill=(255, 255, 255, 255), width=max(1, int(w)))
    if i == 0:
        d.line([(0, ny), (W, ny)], fill=(255, 255, 255, 255), width=3)
    if i in (0, 1) or i == n - 1:
        img = split(img, 7 if i != 1 else 4)
    return img


def strobe(f, rec, i):
    fig = figures(f)
    nx, ny = rec["neck"]
    by = (rec["blade"][0][1] + rec["blade"][1][1]) / 2
    white = Image.new("RGBA", (W, H), (250, 250, 248, 255))
    black = Image.new("RGBA", (W, H), (6, 6, 8, 255))
    if i == 0:                                                   # white, black figures, speed lines
        img = Image.alpha_composite(white, silhouette(fig, (10, 10, 12)))
        d = ImageDraw.Draw(img)
        for _ in range(26):
            y = by + rng.gauss(0, 60)
            x0 = rng.uniform(-200, W * 0.6)
            d.line([(x0, y), (x0 + rng.uniform(150, 600), y)], fill=(40, 40, 44, 255), width=rng.choice((1, 2, 3)))
        return img
    if i == 1:                                                   # the negative, a bright band along the blade
        img = Image.alpha_composite(black, silhouette(fig, (235, 235, 235)))
        band = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(band).rectangle([0, by - 5, W, by + 5], fill=(255, 255, 255, 255))
        return Image.alpha_composite(img, band.filter(ImageFilter.GaussianBlur(5)))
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
    if i == 3:                                                   # black, thin white figures, the cut line
        img = Image.alpha_composite(black, silhouette(fig, (120, 120, 124)))
        ImageDraw.Draw(img).line([(0, ny), (W, ny)], fill=(255, 255, 255, 255), width=2)
        return img
    if i == 4:                                                   # white, the figures smeared along the cut
        sm = silhouette(fig, (14, 14, 16))
        acc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for dx in range(-60, 61, 12):
            acc = Image.alpha_composite(acc, Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 0)), ImageChops.offset(sm, dx, 0), 0.35))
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
    img = white.copy()                                           # white, a thin grey line where the cut ran
    ImageDraw.Draw(img).line([(0, by), (W, by)], fill=(150, 150, 154, 255), width=2)
    return img


class Blood:
    """screen-space drops: a burst from his neck at the release, then a stream for a few frames; drops that land stay"""

    def __init__(self, ground_y):
        self.p, self.stuck, self.gy = [], [], ground_y

    def emit(self, x, y, n, speed, spread, up):
        for _ in range(n):
            a = rng.gauss(0.15, spread)
            v = rng.uniform(0.3, 1.0) * speed * PPM / 24.0
            self.p.append([x, y, math.cos(a) * v, -abs(math.sin(a)) * v * up - rng.uniform(0, 3), rng.uniform(1.2, 3.8)])

    def step(self):
        g = 9.8 * PPM / 24.0 / 24.0
        keep = []
        for q in self.p:
            q[0] += q[2]
            q[1] += q[3]
            q[3] += g
            if q[1] >= self.gy + rng.uniform(-4, 6):
                self.stuck.append((q[0], self.gy + rng.uniform(-3, 5), q[4] * rng.uniform(1.5, 3.0)))
            else:
                keep.append(q)
        self.p = keep

    def draw(self, img):
        d = ImageDraw.Draw(img)
        for x, y, r in self.stuck:
            d.ellipse([x - r * 1.8, y - r * 0.5, x + r * 1.8, y + r * 0.5], fill=(92, 8, 12, 255))
        for x, y, vx, vy, r in self.p:
            d.line([(x - vx * 0.8, y - vy * 0.8), (x, y)], fill=(120, 10, 16, 255), width=max(1, int(r)))
        return img


frames = {r["frame"]: r for r in ov["frames"]}
ground_y = max(p[1] for p in frames[1]["feet"])
blood = Blood(ground_y)
for b in beats:
    f, beat, i, n = b["frame"], b["beat"], b["i"], b["n"]
    rec = frames[f]
    if beat == "coil":
        img = world(f, rec)
    elif beat == "streak":
        img = darken(world(f, rec), 0.75)
        fig = figures(f)
        her = fig.crop((0, 0, int(rec["neck"][0] - 40), H))
        smear = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        smear.paste(her, (0, 0))
        smear = silhouette(smear, (150, 245, 255)).filter(ImageFilter.BoxBlur(1))
        acc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for dx in range(-160, 1, 10):
            acc = Image.alpha_composite(acc, Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 0)), ImageChops.offset(smear, dx, 0), 0.22))
        img = Image.alpha_composite(img, acc)
        by = (rec["blade"][0][1] + rec["blade"][1][1]) / 2
        ImageDraw.Draw(img).line([(rec["feet"][2][0] - 260, by), (rec["neck"][0] + 30, by)], fill=(235, 255, 255, 255), width=4)
    elif beat == "invert":
        img = crescent(world(f, rec), 1.0, 1.0)
        img = ImageChops.invert(img.convert("RGB")).convert("RGBA")
    elif beat == "hold":
        img = world(f, rec)
        if i < 5:
            img = crescent(img, 1.0 - 0.17 * i, (1.0, 0.8, 0.55, 0.3, 0.12)[i])
        if i < 6:                                                # a ring on the ground under her, spreading and fading
            x, y = rec["feet"][2]
            r = 50 + 40 * i
            ring = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse([x - r, y - r * 0.12, x + r, y + r * 0.12], outline=(255, 255, 255, int(150 * (1 - i / 6))), width=2)
            img = Image.alpha_composite(img, ring)
    elif beat == "dark":
        img = darken(world(f, rec), 0.26)
    elif beat == "strobe":
        img = strobe(f, rec, i)
    elif beat == "red":
        img = red_world(f, rec, i, n)
    elif beat == "cutline":
        img = darken(world(f, rec), 0.14)
        ny = rec["neck"][1]
        line = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(line).line([(0, ny), (W, ny)], fill=(255, 255, 255, 255), width=3)
        img = Image.alpha_composite(img, line)
        img = Image.alpha_composite(img, line.filter(ImageFilter.GaussianBlur(4)))
    else:                                                        # release
        img = world(f, rec)
        nx, ny = rec["neck"]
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
