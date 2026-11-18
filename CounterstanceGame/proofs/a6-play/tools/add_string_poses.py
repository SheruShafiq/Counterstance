"""Proof A6: write the poses for the rest of her ground string into poses.json: cut three (a flurry of five), cut four (the
thrust), cut five (the wheel) and cut six (the falling cut), and how he takes the thrust.

  python tools/add_string_poses.py

The string is the old build's, settled by the user on 2026-10-09 ("Yeah 6 cut string is perfectly fine by me, I hated how basic
and one way our basic string was to begin with"): the draw, the return, a flurry of five, the thrust, the wheel, the fall.
Made the way cuts one and two were: a calm body, the blade reaching, each cut hidden behind a white stroke. Poses are limb
directions (X = toward him, Y = her left, Z = up). Re-running replaces these poses and leaves the others.
"""
import json
import os

PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "poses.json")
P = json.load(open(PATH))
ready = P["ready"]
LEGS = {k: ready[k] for k in ("pelvis", "thigh_l", "calf_l", "thigh_r", "calf_r", "foot_l", "foot_r")}
LEFT = dict(upperarm_l=[0.0, 0.16, -0.99], lowerarm_l=[0.15, 0.08, -0.99])        # only where the solve starts from: with both hands on the handle the left arm follows it


def stand(say, **kw):
    d = {"say": say}
    d.update(kw)
    d.update(LEGS)
    return d


# --- cut three, the flurry: she does not move her feet. Five cuts, corner to corner; only the corners are ever shown. --------
# From the raise (where cut two ends): down to her left hip (like cut one's end, but held out from her so both hands keep the handle), level across to her right, up to
# her left shoulder, down to her right hip, and straight up into the raise again.
P["fl_lowleft"] = stand(
    "Cut down to her left. Both hands low ahead of her left hip, held out from her, the blade down and out to her left. Chest turned left.",
    grip="two", hips=14, chest=20, look=4, torso=[0.07, 0.02, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.55, 0.15, -0.82], lowerarm_r=[0.65, 0.54, -0.53], blade=[0.35, 0.75, -0.56], **LEFT)
P["fl_right"] = stand(
    "The level cut is done. Both hands in front of her right side at chest height, the blade level, out to her right and a little ahead. Chest turned right.",
    grip="two", hips=6, chest=-26, look=-2, torso=[0.04, -0.03, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.30, -0.25, -0.92], lowerarm_r=[0.86, -0.12, 0.38], blade=[0.42, -0.90, 0.10], **LEFT)
P["fl_upleft"] = stand(
    "Raised on her left. Both hands up in front of her left shoulder, held out from her chest, the blade up and back across over her head. Chest turned left.",
    grip="two", hips=14, chest=24, look=2, torso=[-0.02, 0.05, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.86, 0.22, -0.46], lowerarm_r=[0.30, 0.50, 0.81], blade=[-0.25, -0.45, 0.86], **LEFT)
P["fl_lowright"] = stand(
    "Cut down to her right. Both hands at her right hip, the blade low, ahead of her and out to her right. Chest turned right.",
    grip="two", hips=4, chest=-22, look=-2, torso=[0.07, -0.03, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.30, -0.12, -0.95], lowerarm_r=[0.78, -0.12, -0.61], blade=[0.52, -0.66, -0.54], **LEFT)

# --- cut four, the thrust ---------------------------------------------------------------------------------------------------------
# (The first try drew the hilt back to her right hip and thrust with the sword arm at full stretch: in the page the left hand could
# not keep its hold in either, its arm would have had to go through her chest. Now the hilt stays on her middle line.)
P["th_wind"] = stand(
    "The point is on him. The hilt is drawn in before her stomach in both hands, a forearm's length out from her, her right side a little back, the blade level. Still.",
    grip="two", hips=0, chest=-12, look=0, torso=[0.05, -0.03, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.50, -0.42, -0.76], lowerarm_r=[0.96, 0.10, -0.26], blade=[0.99, 0.13, 0.04], **LEFT)
P["th_out"] = dict(
    say="The thrust. One line from her back foot to the point: the right foot ahead with the knee over it, the back leg long, both hands on the hilt out ahead of her breastbone, elbows a little bent, the blade level at his chest. Her head is up.",
    grip="two", hips=2, chest=4, look=0, pelvis=[0.10, 0.0, 0.99], torso=[0.24, 0.0, 0.97], head=[0.08, 0.0, 1.0],
    upperarm_r=[0.80, 0.25, -0.54], lowerarm_r=[0.84, 0.47, 0.27], blade=[1.0, -0.02, 0.0],
    thigh_r=[0.55, -0.10, -0.83], calf_r=[0.02, 0.0, -1.0], thigh_l=[-0.38, 0.10, -0.92], calf_l=[-0.46, 0.04, -0.89],
    foot_r=[-4, 0], foot_l=[32, 22], **LEFT)

# --- cut five, the wheel: wound to her left, then the whole of her turns once (the page turns her; these are what she holds) -----
P["wh_wind"] = stand(
    "Wound to her left. Both hands at her left hip, the blade back along her left side and low; her chest is turned well left, her head still on him.",
    grip="two", hips=16, chest=32, look=0, torso=[0.05, 0.03, 1.0], head=[0.10, 0.0, 0.99],
    upperarm_r=[0.45, 0.30, -0.84], lowerarm_r=[0.20, 0.85, -0.49], blade=[-0.45, 0.80, -0.40], **LEFT)
P["wh_mid"] = stand(
    "In the wheel. Both arms long ahead of her, the blade level and going through; her body is upright over her left foot.",
    grip="two", hips=8, chest=0, look=0, torso=[0.05, 0.0, 1.0], head=[0.08, 0.0, 0.99],
    upperarm_r=[0.80, 0.10, -0.30], lowerarm_r=[0.96, 0.12, -0.02], blade=[0.96, 0.26, 0.03], **LEFT)
P["wh_end"] = stand(
    "The wheel is done. She is upright and composed, the sword arm out level to her right with the blade continuing it, her left hand at her hip. Only the blade reaches.",
    hips=-4, chest=-30, look=0, torso=[0.04, -0.06, 1.0], head=[0.10, 0.02, 0.99],
    upperarm_r=[0.25, -0.95, 0.04], lowerarm_r=[0.22, -0.97, 0.08], blade=[0.18, -0.97, 0.12],
    upperarm_l=[-0.20, 0.25, -0.94], lowerarm_l=[0.12, 0.42, -0.90])

# --- cut six, the fall: a hop, the blade over her head, and down ---------------------------------------------------------------
P["fall_up"] = dict(
    say="At the top of the hop. Both hands over her head, the blade back behind her, her body long, her knees a little bent and her toes down.",
    grip="two", anchor="pelvis", hips=4, chest=0, look=0, pelvis=[-0.03, 0.0, 1.0], torso=[-0.10, 0.0, 0.99], head=[0.12, 0.0, 0.99],
    upperarm_r=[0.30, -0.20, 0.93], lowerarm_r=[-0.42, 0.34, 0.84], blade=[-0.80, 0.05, 0.60],
    thigh_r=[0.30, -0.10, -0.95], calf_r=[-0.40, 0.0, -0.92], thigh_l=[0.05, 0.08, -0.99], calf_l=[-0.50, 0.0, -0.87],
    foot_r=[-10, 35], foot_l=[10, 40], **LEFT)
P["fall_down"] = dict(
    say="Landed, the cut through. Low over her bent front knee, both hands on the hilt ahead of her belly, the blade ahead of her and down. Her head is up, on him.",
    grip="two", hips=6, chest=4, look=0, pelvis=[0.10, 0.0, 0.99], torso=[0.40, 0.0, 0.92], head=[0.22, 0.0, 0.98],
    upperarm_r=[0.40, 0.05, -0.92], lowerarm_r=[0.77, 0.62, -0.19], blade=[0.80, -0.25, -0.55],   # written a little to her right: with both hands on, her wrist brings it round to straight ahead
    thigh_r=[0.72, -0.14, -0.68], calf_r=[-0.08, 0.0, -1.0], thigh_l=[-0.05, 0.16, -0.99], calf_l=[-0.72, 0.03, -0.69],
    foot_r=[-6, 0], foot_l=[30, 40], **LEFT)

# --- him, run through: written from his own side (X toward her, Y his left), on his guard's legs ----------------------------------
GUARD_LEGS = {k: P["him_guard"][k] for k in ("pelvis", "thigh_r", "calf_r", "thigh_l", "calf_l", "foot_r", "foot_l")}
P["him_pierced"] = dict(
    say="Run through. He is folded over the point: his hips driven back, his chest caved forward over it, his head down, both arms thrown forward and the sword dipped.",
    hips=4, chest=0, look=0, torso=[0.52, 0.0, 0.85], head=[0.68, 0.0, 0.73],
    upperarm_r=[0.50, -0.36, -0.79], lowerarm_r=[0.78, -0.16, -0.60], blade=[0.62, -0.42, -0.66],
    upperarm_l=[0.50, 0.36, -0.79], lowerarm_l=[0.78, 0.16, -0.60], **GUARD_LEGS)
P["him_pierced"]["pelvis"] = [-0.16, 0.0, 0.99]

json.dump(P, open(PATH, "w"), indent=1)
print("POSES", len([k for k in P if not k.startswith("_")]))
