#!/usr/bin/env python3
"""Track human poses in a reference clip (dev only; dev/.venv, dev/tools/setup.sh).

The user, 2026-10-01: "If I give you a reference you should be able to animate it 1:1." This is step one of that pipeline:
every frame of the clip goes through Google's MediaPipe Pose Landmarker (heavy model), which finds up to N people and gives
33 landmarks each, in image space (x, y in 0-1, plus visibility) and in metres around the hips ("world" landmarks).

    dev/.venv/bin/python dev/tools/ref_pose.py CLIP [--people 2] [--fps 30] [--t0 0] [--t1 99] [--out dev/refs/NAME]

Writes OUT/pose.json (per frame: time, and per person: image + world landmarks), OUT/frames/NNNN.jpg (the frames used),
and OUT/check.png: a contact sheet with each detected skeleton drawn over its frame (person 0 amber, 1 cyan, 2 magenta),
so a wrong detection is visible at a glance. Fast blurred frames often lose the pose: that's expected, and pose_to_clip.py
interpolates over them. People are matched frame to frame by nearest hip position, so person 0 stays the same fighter.
"""
import argparse, json, os, sys
import numpy as np, cv2
import mediapipe as mp
from mediapipe.tasks.python import vision, BaseOptions

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL = os.path.join(ROOT, 'dev', 'models', 'pose_landmarker_heavy.task')
EDGES = [(11, 12), (11, 13), (13, 15), (12, 14), (14, 16), (11, 23), (12, 24), (23, 24), (23, 25), (25, 27), (24, 26), (26, 28), (27, 31), (28, 32), (0, 11), (0, 12)]
COLS = [(60, 180, 255), (255, 220, 80), (255, 80, 220)]  # BGR: amber, cyan, magenta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('clip'); ap.add_argument('--people', type=int, default=2); ap.add_argument('--fps', type=float, default=30)
    ap.add_argument('--t0', type=float, default=0); ap.add_argument('--t1', type=float, default=1e9); ap.add_argument('--out')
    ap.add_argument('--cols', type=int, default=8); ap.add_argument('--every', type=int, default=0, help='sheet: every Nth frame (0 = about 48 cells)')
    a = ap.parse_args()
    name = os.path.splitext(os.path.basename(a.clip))[0].replace(' ', '_')
    out = a.out or os.path.join(ROOT, 'dev', 'refs', name); os.makedirs(os.path.join(out, 'frames'), exist_ok=True)
    cap = cv2.VideoCapture(a.clip); src_fps = cap.get(cv2.CAP_PROP_FPS) or 30; n_src = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    opts = vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=MODEL, delegate=BaseOptions.Delegate.CPU), running_mode=vision.RunningMode.VIDEO,
                                        num_poses=a.people, min_pose_detection_confidence=0.3, min_pose_presence_confidence=0.3, min_tracking_confidence=0.3)
    det = vision.PoseLandmarker.create_from_options(opts)
    frames, prev_hips, t_next, i = [], None, a.t0, 0
    while True:
        ok, img = cap.read()
        if not ok: break
        t = i / src_fps; i += 1
        if t < t_next - 1e-6 or t < a.t0: continue
        if t > a.t1: break
        t_next = t + 1 / a.fps
        rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        res = det.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb), int(t * 1000))
        people = []
        for k in range(len(res.pose_landmarks)):
            im = [[p.x, p.y, p.z, p.visibility] for p in res.pose_landmarks[k]]
            wo = [[p.x, p.y, p.z] for p in res.pose_world_landmarks[k]] if res.pose_world_landmarks else None
            hip = np.mean([im[23][:2], im[24][:2]], axis=0)
            people.append({'img': im, 'world': wo, 'hip': hip.tolist()})
        if prev_hips is not None and people:  # keep identities: match each previous person to the nearest new one
            order, used = [], set()
            for ph in prev_hips:
                if ph is None: order.append(None); continue
                best = min((j for j in range(len(people)) if j not in used), key=lambda j: np.hypot(*(np.array(people[j]['hip']) - ph)), default=None)
                if best is not None: used.add(best)
                order.append(best)
            people = [people[j] if j is not None else None for j in order] + [p for j, p in enumerate(people) if j not in used]
        prev_hips = [np.array(p['hip']) if p else (prev_hips[k] if prev_hips and k < len(prev_hips) else None) for k, p in enumerate(people)] if people else prev_hips
        fn = os.path.join(out, 'frames', f'{len(frames):04d}.jpg'); cv2.imwrite(fn, img, [cv2.IMWRITE_JPEG_QUALITY, 88])
        frames.append({'t': round(t, 4), 'people': people})
    json.dump({'clip': a.clip, 'fps': a.fps, 'src_fps': src_fps, 'size': [int(cap.get(3)), int(cap.get(4))], 'frames': frames}, open(os.path.join(out, 'pose.json'), 'w'))
    # the check sheet
    every = a.every or max(1, len(frames) // 48)
    cells = []
    for fi in range(0, len(frames), every):
        img = cv2.imread(os.path.join(out, 'frames', f'{fi:04d}.jpg')); h, w = img.shape[:2]
        for k, p in enumerate(frames[fi]['people']):
            if not p: continue
            pts = [(int(x * w), int(y * h), v) for x, y, z, v in p['img']]
            for e0, e1 in EDGES:
                if pts[e0][2] > 0.3 and pts[e1][2] > 0.3: cv2.line(img, pts[e0][:2], pts[e1][:2], COLS[k % 3], 3, cv2.LINE_AA)
            cv2.putText(img, str(k), (pts[0][0] + 6, pts[0][1] - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.9, COLS[k % 3], 2)
        cv2.putText(img, f"{frames[fi]['t']:.2f}s  #{fi}", (10, 32), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)
        cells.append(cv2.resize(img, (360, int(360 * h / w))))
    if cells:
        cols = a.cols; rows = (len(cells) + cols - 1) // cols; ch, cw = cells[0].shape[:2]
        sheet = np.zeros((rows * ch, cols * cw, 3), np.uint8)
        for k, c in enumerate(cells): sheet[(k // cols) * ch:(k // cols) * ch + ch, (k % cols) * cw:(k % cols) * cw + cw] = c
        cv2.imwrite(os.path.join(out, 'check.png'), sheet)
    found = sum(1 for f in frames for p in f['people'] if p)
    print(json.dumps({'out': out, 'frames': len(frames), 'detections': found, 'src_fps': round(src_fps, 2), 'every': every}))


if __name__ == '__main__':
    main()
