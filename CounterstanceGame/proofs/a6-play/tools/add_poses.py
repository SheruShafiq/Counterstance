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


# --- the cuts: both hands on the handle (her recorded grip in a fight). The left arm is not written: it follows the handle. ---
LEFT = dict(upperarm_l=[0.0, 0.16, -0.99], lowerarm_l=[0.15, 0.08, -0.99])        # only where the solve starts from
P["slash_wind"] = stand(
    "Raised, both hands. The sword stands in front of her right shoulder, elbows down, the blade upright, leaning a little to her right.",
    grip="two", hips=6, chest=-28, look=0, torso=[-0.02, -0.06, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.15, -0.45, -0.88], lowerarm_r=[0.35, 0.25, 0.90], blade=[0.0, -0.23, 0.97], **LEFT)
P["slash_mid"] = stand(
    "Mid-cut, a blink. Both arms out toward him, the blade coming down through the front.",
    grip="two", hips=10, chest=-4, look=0, torso=[0.04, -0.02, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.75, 0.05, -0.30], lowerarm_r=[0.90, 0.25, -0.20], blade=[0.80, 0.40, -0.42], **LEFT)
P["slash_through"] = stand(
    "The cut is done. Both hands at her left hip, the blade out to her left and low. Chest turned left, the rest of her as she stood.",
    grip="two", hips=14, chest=20, look=4, torso=[0.07, 0.02, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.60, 0.22, -0.77], lowerarm_r=[0.42, 0.68, -0.60], blade=[0.10, 0.88, -0.46], **LEFT)
P["slash2_mid"] = stand(
    "Mid-cut, a blink. The blade sweeps back across her front, rising, both arms toward him.",
    grip="two", hips=12, chest=4, look=0, torso=[0.05, 0.0, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.78, 0.0, -0.30], lowerarm_r=[0.92, -0.05, 0.05], blade=[0.85, -0.30, 0.25], **LEFT)
P["slash2_end"] = stand(
    "The backhand is done. Both hands up by the right side of her head, the blade standing up and out to her right: the raise again.",
    grip="two", hips=6, chest=-28, look=0, torso=[-0.02, -0.06, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.15, -0.45, -0.88], lowerarm_r=[0.35, 0.25, 0.90], blade=[0.0, -0.23, 0.97], **LEFT)

# --- the backstep: one committed pose, held while she slides back; the page hides the travel with dust and a burst of speed ----
P["back_slide"] = dict(
    say="Sliding back, low. The right leg is out ahead with the foot flat, the left folded under her on the ball of the foot; she leans over the front knee, the blade low ahead of her, the left hand out for balance.",
    anchor="pelvis", hips=18, chest=-4, look=0, pelvis=[0.20, 0.0, 0.98], torso=[0.42, 0.0, 0.91], head=[0.05, 0.0, 1.0],
    upperarm_r=[-0.10, -0.50, -0.86], lowerarm_r=[0.20, -0.60, -0.77], blade=[0.55, -0.50, -0.67],
    upperarm_l=[0.30, 0.30, -0.90], lowerarm_l=[0.60, 0.10, -0.79],
    thigh_r=[0.80, -0.22, -0.56], calf_r=[0.25, -0.05, -0.97], thigh_l=[0.45, 0.35, -0.82], calf_l=[-0.75, 0.10, -0.65],
    foot_r=[-10, 0], foot_l=[25, 35])
for _old in ("back_air", "back_land"):
    P.pop(_old, None)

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
# --- the exchange (2026-11-17): him, and her kill ---------------------------------------------------------------------------------
# He is built on the same body, so his poses are written the same way, from his own side: X is toward her, Y is his left.
GUARD_LEGS = dict(pelvis=[0.0, 0.0, 1.0], thigh_r=[0.30, -0.10, -0.95], calf_r=[-0.06, -0.02, -1.0], thigh_l=[-0.22, 0.14, -0.96],
                  calf_l=[-0.30, 0.03, -0.95], foot_r=[0, 0], foot_l=[35, 0])


def him(say, **kw):
    d = {"say": say}
    d.update(kw)
    d.update(GUARD_LEGS)
    return d


P["him_guard"] = him(
    "On guard. Right foot ahead, knees soft, both hands on the handle at his belt, the point at her throat. Still.",
    grip="two", hips=12, chest=8, look=0, torso=[0.06, 0.0, 1.0], head=[0.06, 0.0, 1.0],
    upperarm_r=[0.22, -0.22, -0.95], lowerarm_r=[0.86, 0.24, -0.34], blade=[0.86, 0.06, 0.50], **LEFT)
P["him_guard_b"] = him(
    "On guard, the breath out: the chest a touch lower, the point dipped a hand.",
    grip="two", hips=12, chest=8, look=0, torso=[0.09, 0.0, 1.0], head=[0.07, 0.0, 1.0],
    upperarm_r=[0.20, -0.22, -0.95], lowerarm_r=[0.86, 0.24, -0.38], blade=[0.88, 0.06, 0.45], **LEFT)
P["him_recoil1"] = him(
    "Cut across from his left. The chest is wrenched round to his right and back, the head snapped with it, the sword beaten out wide to his right, the left hand torn off the handle and thrown up.",
    hips=4, chest=-38, look=-30, torso=[-0.30, -0.22, 0.93], head=[-0.22, -0.30, 0.93],
    upperarm_r=[-0.10, -0.75, -0.65], lowerarm_r=[0.10, -0.86, -0.50], blade=[0.30, -0.78, -0.55],
    upperarm_l=[0.10, 0.80, -0.59], lowerarm_l=[0.80, 0.30, 0.52])
P["him_recoil2"] = him(
    "Cut back across, rising, from his right. He is lifted and thrown open to his left, chin up, both arms flung wide, the sword gone from his hand.",
    hips=18, chest=36, look=24, torso=[-0.30, 0.24, 0.92], head=[-0.40, 0.18, 0.90],
    upperarm_r=[-0.15, -0.78, -0.61], lowerarm_r=[0.05, -0.80, 0.60], blade=[0.10, -0.60, 0.79],
    upperarm_l=[-0.20, 0.80, -0.57], lowerarm_l=[-0.10, 0.85, 0.52])
# on his knees: the pose the physical clip left him in (a4-physics, frame 100), the same one the loved strike was made on
P["him_kneel"] = {"say": "On his knees, sat back on his heels, upright, head up, arms hanging. Taken whole from the physical clip, not written.",
                  "raw": {"sim": "../a4-physics/out/s2/sim.txt", "figure": "him", "frame": 100, "turn": 180, "pelvis_at": [0.10, 0.0]}}

A5 = json.load(open(os.path.join(os.path.dirname(PATH), "..", "a5-trace", "poses3d.json")))
P["kill_coil"] = dict(A5["coil"])
P["kill_coil_w"] = dict(A5["coil"], chest=A5["coil"]["chest"] + 6, head=[0.32, -0.05, 0.95],
                        say="The coil wound: the chest turned six degrees further, the head bowed.")
P["kill_cut"] = dict(A5["cut"])
# --- the movement's answer (2026-11-17): one pose for the stop. A turn or a start needs none: the page leans the run. ----
P["brake"] = dict(
    say="Stopping from a run, sliding. The right leg is out ahead taking the weight, foot flat; the left is bent under her on the ball of the foot. She sits back against the slide, hips turned a little, head level, the blade trailing low behind her right, the left hand out ahead.",
    anchor="pelvis", hips=20, chest=6, look=0, pelvis=[-0.12, 0.0, 0.99], torso=[-0.20, 0.0, 0.98], head=[0.10, 0.0, 0.99],
    upperarm_r=[-0.25, -0.45, -0.86], lowerarm_r=[-0.30, -0.55, -0.78], blade=[-0.62, -0.45, -0.64],
    upperarm_l=[0.35, 0.40, -0.85], lowerarm_l=[0.70, 0.20, -0.68],
    thigh_r=[0.74, -0.12, -0.66], calf_r=[0.30, -0.02, -0.95], thigh_l=[0.12, 0.22, -0.97], calf_l=[-0.78, 0.05, -0.62],
    foot_r=[-8, 0], foot_l=[30, 30])
json.dump(P, open(PATH, "w"), indent=1)
print("POSES", len([k for k in P if not k.startswith("_")]))
