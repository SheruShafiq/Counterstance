"""Proof A6: write the stage-one poses into poses.json: cut two (a rising backhand), the backstep, and the run's eight keys.

  python tools/add_poses.py

Poses are limb directions (X = toward the opponent, Y = her left, Z = up); see a5-trace/tools/pose3d_solve.py. Re-running
replaces these poses and leaves the others.
"""
import json
import math
import os

PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "poses.json")
P = json.load(open(PATH))
ready = P["ready"]
LEGS = {k: ready[k] for k in ("pelvis", "thigh_l", "calf_l", "thigh_r", "calf_r", "foot_l", "foot_r")}


def n(v):
    m = math.sqrt(sum(x * x for x in v))
    return [round(x / m, 3) for x in v]


def stand(say, **kw):
    d = {"say": say}
    d.update(kw)
    d.update(LEGS)
    return d


# --- cut two: from the first cut's end (blade low on her left) a backhand rising to her right ----------------------------------
P["slash2_mid"] = stand(
    "Mid-cut, one frame. The arm sweeps back across her front, rising, the blade toward him.",
    hips=12, chest=4, look=0, torso=[0.05, 0.0, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.80, -0.05, -0.30], lowerarm_r=[0.92, -0.15, 0.0], blade=[0.85, -0.30, 0.25],
    upperarm_l=[-0.10, 0.20, -0.97], lowerarm_l=[0.10, 0.12, -0.99])
P["slash2_end"] = stand(
    "The backhand is done. Her arm is out level to her right, the blade rising from it. Chest turned right, the rest of her as she stood.",
    hips=6, chest=-26, look=0, torso=[-0.02, -0.05, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.20, -0.93, -0.05], lowerarm_r=[0.12, -0.85, 0.50], blade=[-0.10, -0.55, 0.83],
    upperarm_l=[0.0, 0.16, -0.99], lowerarm_l=[0.15, 0.08, -0.99])

# --- the backstep: a short hop back, landing low ------------------------------------------------------------------------------
ARM_R = dict(upperarm_r=[0.05, -0.40, -0.91], lowerarm_r=[0.15, -0.48, -0.86], blade=[0.20, -0.60, -0.77])
P["back_air"] = dict(
    say="Off the ground, going back. Knees bent under her, leaning a little toward him, the blade trailing ahead and low.",
    anchor="pelvis", lift=0.10, hips=10, chest=-8, look=0, pelvis=[0.10, 0.04, 0.99], torso=[0.20, 0.0, 0.98], head=[0.05, 0.0, 1.0],
    upperarm_l=[0.20, 0.20, -0.96], lowerarm_l=[0.45, 0.10, -0.89],
    thigh_l=[0.25, 0.08, -0.96], calf_l=[-0.35, 0.03, -0.94], thigh_r=[0.35, -0.18, -0.92], calf_r=[-0.30, -0.05, -0.95],
    foot_l=[8, 22], foot_r=[-25, 25], **ARM_R)
P["back_land"] = dict(
    say="Landed, low. The left foot behind takes her weight, the right ahead; she is already looking at him.",
    anchor="pelvis", hips=14, chest=-6, look=0, pelvis=[0.12, 0.04, 0.99], torso=[0.24, 0.0, 0.97], head=[0.04, 0.0, 1.0],
    upperarm_l=[0.10, 0.22, -0.97], lowerarm_l=[0.35, 0.12, -0.93],
    thigh_l=[0.22, 0.10, -0.97], calf_l=[-0.55, 0.03, -0.83], thigh_r=[0.52, -0.20, -0.83], calf_r=[-0.12, -0.03, -0.99],
    foot_l=[8, 12], foot_r=[-22, 0], **ARM_R)

# --- the run: one leg's eight keys round the cycle; the other leg is the same, half a cycle on --------------------------------
#        thigh (x, z)      calf (x, z)      heel raised
LEG = [((0.38, -0.92), (0.12, -0.99), -8),     # 0 contact: the foot lands ahead
       ((0.30, -0.95), (-0.38, -0.92), 0),     # 1 down: the knee takes the weight
       ((0.15, -0.99), (-0.40, -0.92), 0),     # 2 mid-stance: the foot under her hips
       ((-0.38, -0.92), (-0.62, -0.78), 45),   # 3 push-off: the leg long behind her, on the toes
       ((-0.30, -0.95), (-0.92, -0.39), 60),   # 4 the foot has left the ground, heel rising
       ((0.10, -0.99), (-0.97, 0.24), 50),     # 5 tucked: heel up behind, the knee coming through
       ((0.72, -0.69), (-0.35, -0.94), 20),    # 6 knee drive
       ((0.66, -0.75), (0.30, -0.95), 0)]      # 7 reach: the leg opening for the ground
for k in range(8):
    s = math.cos(2 * math.pi * k / 8)                            # +1 when the right leg is ahead
    r, l = LEG[k], LEG[(k + 4) % 8]
    u = (s + 1) / 2                                              # the left arm swings with the right leg: 1 = ahead, 0 = behind
    ua_l = n([-0.45 + 0.75 * u, 0.15 - 0.03 * u, -0.88 - 0.06 * u])
    fa_l = n([0.10 + 0.75 * u, 0.05 - 0.15 * u, -0.99 + 0.49 * u])   # elbow bent more as it comes forward
    P["run_%d" % k] = dict(
        say="Run, key %d of 8. Leaning into it, the body steady; the legs do the work, the sword arm stays low with the blade trailing." % k,
        anchor="pelvis", hips=round(6 * s, 1), chest=round(-5 * s, 1), look=0,
        pelvis=[0.18, 0.0, 0.98], torso=[0.34, 0.0, 0.94], head=[0.16, 0.0, 0.99],
        thigh_r=n([r[0][0], -0.05, r[0][1]]), calf_r=n([r[1][0], -0.02, r[1][1]]), foot_r=[0, r[2]],
        thigh_l=n([l[0][0], 0.05, l[0][1]]), calf_l=n([l[1][0], 0.02, l[1][1]]), foot_l=[0, l[2]],
        upperarm_l=ua_l, lowerarm_l=fa_l,
        upperarm_r=n([-0.22 - 0.10 * s, -0.30, -0.93]), lowerarm_r=n([-0.05 - 0.08 * s, -0.38, -0.92]), blade=[-0.72, -0.30, -0.62])
json.dump(P, open(PATH, "w"), indent=1)
print("POSES", len([k for k in P if not k.startswith("_")]))
