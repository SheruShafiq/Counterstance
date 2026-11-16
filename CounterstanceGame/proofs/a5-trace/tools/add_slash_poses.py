"""Proof A5: write the basic slash's three new poses into poses3d.json (the fourth, the ready stance, is the flick as judged).

  python add_slash_poses.py <poses3d.json>

A diagonal cut, one-handed, from above her right shoulder down to her left. The hips, legs and feet are the flick's in every
pose, so nothing slides under her: only the chest turns and the sword arm moves.
"""
import json
import sys

path = sys.argv[1]
P = json.load(open(path))
flick = P["flick"]
LEGS = {k: flick[k] for k in ("pelvis", "thigh_l", "calf_l", "thigh_r", "calf_r", "foot_l", "foot_r")}


def pose(say, **kw):
    d = {"say": say}
    d.update(kw)
    d.update(LEGS)
    return d


P["slash_wind"] = pose(
    "Raised. The sword stands by her right shoulder, elbow down and in, the blade upright and a little back. Chest turned right, eyes on him.",
    hips=6, chest=-32, look=0, torso=[-0.03, -0.07, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[-0.25, -0.80, -0.55], lowerarm_r=[0.15, -0.15, 0.98], blade=[-0.35, -0.15, 0.92],
    upperarm_l=[0.0, 0.16, -0.99], lowerarm_l=[0.15, 0.08, -0.99])
P["slash_mid"] = pose(
    "Mid-cut, one frame. The arm is out toward him at shoulder height, the blade coming down through the front.",
    hips=10, chest=-6, look=0, torso=[0.03, -0.03, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.80, -0.30, -0.15], lowerarm_r=[0.90, 0.15, -0.25], blade=[0.80, 0.40, -0.42],
    upperarm_l=[-0.05, 0.18, -0.98], lowerarm_l=[0.12, 0.10, -0.99])
P["slash_through"] = pose(
    "The cut is done. The sword arm lies across her front, the blade down to her left. Chest turned left, the rest of her as she stood.",
    hips=14, chest=20, look=4, torso=[0.07, 0.02, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.50, 0.30, -0.80], lowerarm_r=[0.35, 0.60, -0.72], blade=[0.25, 0.70, -0.67],
    upperarm_l=[-0.10, 0.20, -0.97], lowerarm_l=[0.10, 0.12, -0.99])
json.dump(P, open(path, "w"), indent=1)
print("POSES", [k for k in P if k.startswith("slash_")])
