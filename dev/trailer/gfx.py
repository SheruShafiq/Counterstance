# Dev-only: the trailer's drawing helpers (cards, labels, the title), shared by edit.py and edit2.py.
import os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'out', 'raw')
FF = os.environ.get('FFMPEG', 'ffmpeg'); FONTS = os.environ.get('FONTS', os.path.join(HERE, 'fonts'))
W, H, FPS = 1920, 1080, 60
def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)
SERIF, NUM = 'ShipporiMinchoB1-ExtraBold.ttf', 'Anton-Regular.ttf'
def mono(size, wght=600):
    f = font('ChivoMono[wght].ttf', size)
    try: f.set_variation_by_axes([wght])
    except Exception: pass
    return f
RED, PAPER = (255, 58, 85), (244, 239, 228)

def slant(d, x, y, w, h, fill, k=1.5):
    sk = h * k; d.polygon([(x + sk, y), (x + w + sk, y), (x + w, y + h), (x, y + h)], fill=fill)

def card_image(over, text, bg=None):
    im = bg.copy() if bg is not None else Image.new('RGB', (W, H), (4, 3, 6))
    d = ImageDraw.Draw(im)
    f, fo = font(SERIF, 92), mono(26)
    lines = text.split('\n'); lh = 118; y0 = H / 2 - (len(lines) * lh) / 2 + 20
    tw = d.textlength(over, font=fo) + (len(over) - 1) * 6; x = W / 2 - tw / 2
    for ch in over: d.text((x, y0 - 70), ch, font=fo, fill=RED); x += d.textlength(ch, font=fo) + 6
    for i, ln in enumerate(lines): d.text((W / 2, y0 + i * lh), ln, font=f, fill=PAPER, anchor='mt')
    slant(d, W / 2 - 210, y0 + len(lines) * lh + 18, 420, 5, RED)
    return im

def title_image(bg):
    im = Image.eval(bg, lambda v: int(v * 0.42)).filter(ImageFilter.GaussianBlur(1.2))
    d = ImageDraw.Draw(im)
    f = font(SERIF, 168); fo = mono(28)
    d.text((W / 2 + 4, H / 2 + 6), 'COUNTERSTANCE', font=f, fill=(0, 0, 0), anchor='mm')
    d.text((W / 2, H / 2), 'COUNTERSTANCE', font=f, fill=PAPER, anchor='mm')
    slant(d, W / 2 - 330, H / 2 + 112, 660, 7, RED)
    sub = 'EVERY BLOW CAN BE ANSWERED'
    tw = d.textlength(sub, font=fo) + (len(sub) - 1) * 8; x = W / 2 - tw / 2
    for ch in sub: d.text((x, H / 2 - 150), ch, font=fo, fill=RED); x += d.textlength(ch, font=fo) + 8
    return im

def end_image():
    im = Image.new('RGB', (W, H), (4, 3, 6)); d = ImageDraw.Draw(im)
    d.text((W / 2, 330), 'COUNTERSTANCE', font=font(SERIF, 104), fill=PAPER, anchor='mm')
    slant(d, W / 2 - 200, 405, 400, 5, RED)
    fo = mono(30)
    for i, (s, c) in enumerate([('A STYLISED SAMURAI PARRY-ACTION GAME', PAPER), ('SOLO OR CO-OP  ·  DESKTOP AND PHONE', PAPER), ('PLAY FREE IN YOUR BROWSER', RED)]):
        d.text((W / 2, 500 + i * 56), s, font=fo, fill=c, anchor='mm')
    d.text((W / 2, 760), 'counterstance.vercel.app', font=font(NUM, 64), fill=PAPER, anchor='mm')
    return im

def label_image(text):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    fo = mono(30); x, y = 96, H - 150
    tw = d.textlength(text, font=fo)
    d.rectangle([x - 18, y - 16, x + tw + 22, y + 46], fill=(6, 5, 9, 150))
    slant(d, x - 18, y + 46, min(tw + 40, 260), 4, RED + (255,))
    d.text((x, y), text, font=fo, fill=PAPER + (255,))
    return im

def frame_at(clip, t):
    raw = subprocess.run([FF, '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', os.path.join(RAW, clip + '.mp4'), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return Image.frombytes('RGB', (W, H), raw)

def run(args): subprocess.run([FF, '-y', '-loglevel', 'error'] + args, check=True)
ENC = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', str(FPS)]
