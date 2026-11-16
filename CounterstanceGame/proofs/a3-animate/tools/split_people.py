"""Split a two-performer clip (one in a red suit, one in a white suit, plain studio) into two clips, each with
the other performer's SUIT painted out, so a one-person motion solver locks on to the one left whole.
Skin and hair are left alone on purpose: skin reads as 'red' by hue, and a first version erased her face.
usage: python split_people.py in.mp4 out_prefix"""
import sys, cv2, numpy as np
src, pre = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src); fps = cap.get(cv2.CAP_PROP_FPS); frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(f)
h, w = frames[0].shape[:2]
stack = np.stack(frames[::4])
plate_row = np.median(stack.transpose(1, 0, 2, 3).reshape(h, -1, 3), axis=1)   # studio is uniform along x
plate = np.repeat(plate_row[:, None, :], w, axis=1).astype(np.uint8)
plateV = cv2.cvtColor(plate, cv2.COLOR_BGR2HSV)[..., 2].astype(np.int16)
k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
fourcc = cv2.VideoWriter_fourcc(*'mp4v')
outW = cv2.VideoWriter(pre + '_white.mp4', fourcc, fps, (w, h)); outR = cv2.VideoWriter(pre + '_red.mp4', fourcc, fps, (w, h))
for f in frames:
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2].astype(np.int16)
    red = (((H <= 6) | (H >= 172)) & (S >= 165) & (V >= 45)).astype(np.uint8)
    red = cv2.dilate(cv2.morphologyEx(red, cv2.MORPH_OPEN, k(5)), k(11))
    white = ((V - plateV >= 18) & (S <= 45)).astype(np.uint8)
    white = cv2.dilate(cv2.morphologyEx(white, cv2.MORPH_OPEN, k(5)), k(13))
    a = f.copy(); a[red > 0] = plate[red > 0]; outW.write(a)
    b = f.copy(); b[white > 0] = plate[white > 0]; outR.write(b)
outW.release(); outR.release(); print(len(frames), 'frames', fps, 'fps')
