"""Proof A6: where a written pose puts her hands and blade, before the physics is asked to solve it.

  python tools/pose_peek.py <pose> [<pose> ...]

For each pose in poses.json: the height of the hips; the right shoulder, elbow and hand; the blade's tip; how far the left
shoulder is from where the left hand must hold the handle (her arm is about 0.56 m long: further than that and the hold fails);
both feet. Metres; X toward the opponent, Y her left, Z up; the feet stand round the origin (or the hips do, with "anchor").
It is the same arithmetic the solver starts from (posekit.py), so it shows a pose that cannot work before any time is spent on it.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import posekit as K

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(HERE + "/poses.json"))
RIG = json.load(open(HERE + "/rig.json"))


def jointpos(pos, q, part):
    par = K.parent[part]
    return K.add(pos[par], K.rot(q[par], K.sub(K.joint[part], K.centre[par])))


def f(v):
    return "(%5.2f %5.2f %5.2f)" % tuple(v)


for name in sys.argv[1:]:
    p = P[name]
    q = K.turns(p)
    pos = K.hang(q, (0.0, 0.0, 1.0))
    low = K.feet_low(pos, q)
    mid = [(pos["foot_l"][i] + pos["foot_r"][i]) / 2 for i in range(2)]
    if p.get("anchor") == "pelvis":
        mid = [pos["pelvis"][0], pos["pelvis"][1]]
    pos = {k: (v[0] - mid[0], v[1] - mid[1], v[2] - low) for k, v in pos.items()}
    sh, el, ha = jointpos(pos, q, "upperarm_r"), jointpos(pos, q, "lowerarm_r"), jointpos(pos, q, "hand_r")
    hand = pos["hand_r"]
    tip = K.add(hand, tuple(0.8 * x for x in K.norm(p["blade"])))
    grip = K.add(hand, K.rot(q["hand_r"], RIG["left_grip_from_hand_r"]))
    shl = jointpos(pos, q, "upperarm_l")
    print("%-12s hips %.2f | shoulder %s elbow %s wrist %s | tip %s | left shoulder to its grip %.2f m%s" % (
        name, pos["pelvis"][2], f(sh), f(el), f(ha), f(tip), math.dist(shl, grip), "" if p.get("grip") == "two" else " (one hand)"))
    print("%-12s feet: left %s right %s | head %s | reach of the right arm %.2f m" % ("", f(pos["foot_l"]), f(pos["foot_r"]), f(pos["head"]), math.dist(sh, ha)))
