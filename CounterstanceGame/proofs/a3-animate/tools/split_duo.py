"""Split a clip of a black-suited and a red-suited hooded performer on white into one clip each (the other painted
white), and write each one's sideways travel in metres from the frame centre, 30 per second.
usage: python split_duo.py in.mp4 out_prefix"""
import sys, json, cv2, numpy as np
src, pre = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(f)
h, w = fr[0].shape[:2]
k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
fourcc = cv2.VideoWriter_fourcc(*'mp4v')
outB = cv2.VideoWriter(pre + '_black.mp4', fourcc, fps, (w, h)); outR = cv2.VideoWriter(pre + '_red.mp4', fourcc, fps, (w, h))
xs = {'black': [], 'red': []}; red_h = []
for f in fr:
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    red = cv2.morphologyEx((((H <= 8) | (H >= 170)) & (S >= 120) & (V >= 60)).astype(np.uint8), cv2.MORPH_OPEN, k(3))
    blk = cv2.morphologyEx(((V <= 90) & (S <= 120)).astype(np.uint8), cv2.MORPH_OPEN, k(3))
    bg = np.median(f[:20].reshape(-1, 3), axis=0).astype(np.uint8)
    a = f.copy(); a[cv2.dilate(red, k(9)) > 0] = bg; outB.write(a)
    b = f.copy(); b[cv2.dilate(blk, k(9)) > 0] = bg; outR.write(b)
    for n, m in (('black', blk), ('red', red)):
        ys, xx = np.nonzero(m); xs[n].append(float(xx.mean()) if len(xx) > 150 else np.nan)
    ys, _ = np.nonzero(red); red_h.append(ys.max() - ys.min() if len(ys) > 150 else 0)
outB.release(); outR.release()
ppm = float(np.percentile(red_h[:8], 50)) / 1.72       # he stands (leaning) in the first frames
t = np.arange(len(fr)) / fps; n30 = int(round(t[-1] * 30)) + 1; t30 = np.arange(n30) / 30.0; out = {}
for n in xs:
    a = np.array(xs[n]); ok = ~np.isnan(a); a = np.interp(t, t[ok], a[ok])
    a = np.convolve(np.pad(a, 3, mode='edge'), np.ones(7) / 7, mode='valid')
    out[n] = [round(float(v), 4) for v in (np.interp(t30, t, a) - w / 2) / ppm]
json.dump(out, open(pre + '_track_x.json', 'w'))
print(len(fr), 'frames', fps, 'fps', 'px per m', round(ppm, 1), 'start gap m', round(out['red'][0] - out['black'][0], 2))
