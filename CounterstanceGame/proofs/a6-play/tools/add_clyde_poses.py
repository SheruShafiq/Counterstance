"""Proof A6: Clyde's own poses and moves, written from scratch (none of them is Vee's, and none comes from the jam).

  python tools/add_clyde_poses.py            writes his poses into poses.json and his moves into moves/c_*.json
  python tools/add_clyde_poses.py --build    and runs tools/move.py on each move

The user, 2026-11-19: "animations gonna have to be redone from scratch. Especially to match his gameplay personality", and of
him: "chunky, beefy, meaty, he's heavy, he's a tank, he's doom guy from doom eternal, he hits hard and blocks hard".

How he is written. The gun is the weight in every pose and his body answers it:
  - At rest its far end is on the ground ahead of him and he stands over the near end, both hands on it. He never holds it up
    for nothing.
  - Every move is a heave from there. The blast: he sinks, rips the muzzle level, fires, and the kick goes back through his arms
    into his hips; then the muzzle falls.
  - The guard: he stands the gun up on its heel like a door and gets behind it. The stop is the same thing done as a shove.
  - He does not dance. Feet wide and planted in everything that is not a jump or a dash.
Poses are limb directions (X = toward the opponent, Y = his left, Z = up), as Vee's are. His arms are written from his chest
(forward, left, up) and turned with it. Standing poses share one pair of planted feet: the legs are worked out from where the
hips are put (two bones to a fixed ankle), so nothing slides between two poses of one move.
The page (play/main.js) turns the gun's body about the grip and carries his left hand onto its own grip, so a pose only has to
say where the gun points and bring the left hand near.
Re-running replaces his poses and moves and leaves the others.
"""
import json
import math
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import posekit as K

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(HERE, "poses.json")
P = json.load(open(PATH))
for k in [k for k in P if k.startswith("c_")]:
    del P[k]


def rz(v, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return [round(c * v[0] - s * v[1], 4), round(s * v[0] + c * v[1], 4), round(v[2], 4)]


def n3(v):
    m = math.sqrt(sum(x * x for x in v)) or 1.0
    return [round(x / m, 4) for x in v]


# --- the feet he stands on in everything planted: wide, the left a little ahead, toes out ---------------------------------------
BASE_LEGS = dict(thigh_l=[0.27, 0.31, -0.91], calf_l=[-0.13, 0.05, -0.99], thigh_r=[-0.14, -0.35, -0.93], calf_r=[-0.17, -0.03, -0.98], foot_l=[22, 0], foot_r=[-36, 0])
ARM0 = dict(upperarm_r=[0, -0.1, -1], lowerarm_r=[0, -0.1, -1], blade=[1, 0, 0], upperarm_l=[0, 0.1, -1], lowerarm_l=[0, 0.1, -1])


def joints(pose):
    """where the hips are and where each hip joint and ankle is, for a whole pose with its hips at height 1"""
    q = K.turns(pose)
    pos = K.hang(q, (0.0, 0.0, 1.0))
    j = {}
    for s in "lr":
        j["hip_" + s] = K.add(pos["pelvis"], K.rot(q["pelvis"], K.sub(K.joint["thigh_" + s], K.centre["pelvis"])))
        j["ankle_" + s] = K.add(pos["calf_" + s], K.rot(q["calf_" + s], K.sub(K.joint["foot_" + s], K.centre["calf_" + s])))
    return j


_base = dict(hips=-8, chest=-14, pelvis=[0, 0, 1], torso=[0, 0, 1], head=[0, 0, 1], **ARM0, **BASE_LEGS)
ANKLE = {s: joints(_base)["ankle_" + s] for s in "lr"}
LEN = {s: (math.dist(K.joint["calf_" + s], K.joint["thigh_" + s]), math.dist(K.joint["foot_" + s], K.joint["calf_" + s])) for s in "lr"}
POLE = dict(l=(1.0, 0.42, 0.0), r=(1.0, -0.55, 0.0))                  # which way each knee points: ahead, and out


def legs(hips, pelvis, drop, fwd, side):
    """thigh and shin for hips turned and tipped so, and moved from where they are at rest: down, forward, to his left"""
    probe = dict(_base, hips=hips, pelvis=pelvis)
    j = joints(probe)
    out = {}
    for s in "lr":
        H = K.add(j["hip_" + s], (fwd, side, -drop))
        A = ANKLE[s]
        a, b = LEN[s]
        d = min(math.dist(H, A), (a + b) * 0.999)
        nrm = K.norm(K.sub(A, H))
        x = (a * a - b * b + d * d) / (2 * d)
        rho = math.sqrt(max(0.0, a * a - x * x))
        pole = POLE[s]
        dot = sum(p * q for p, q in zip(pole, nrm))
        u = K.norm(tuple(p - dot * q for p, q in zip(pole, nrm)))
        knee = tuple(H[i] + x * nrm[i] + rho * u[i] for i in range(3))
        out["thigh_" + s] = n3(K.sub(knee, H))
        out["calf_" + s] = n3(K.sub(A, knee))
        out["foot_" + s] = BASE_LEGS["foot_" + s]
    return out


def arms(chest, r_up, r_lo, l_up, l_lo, hand_l=None):
    """his arms, written from his chest (forward, left, up) and turned with it"""
    d = dict(upperarm_r=rz(n3(r_up), chest), lowerarm_r=rz(n3(r_lo), chest), upperarm_l=rz(n3(l_up), chest), lowerarm_l=rz(n3(l_lo), chest))
    if hand_l:
        d["hand_l"] = rz(n3(hand_l), chest)
    return d


def stand(say, hips, chest, blade, hold, drop=0.0, fwd=0.0, side=0.0, pelvis=(0, 0, 1), torso=(0, 0, 1), head=(0, 0, 1), look=0):
    d = dict(say=say, hips=hips, chest=chest, look=look, pelvis=n3(pelvis), torso=n3(torso), head=n3(head), blade=n3(blade))
    d.update(arms(chest, *hold))
    d.update(legs(hips, n3(pelvis), drop, fwd, side))
    return d


def free(say, hips, chest, blade, hold, legs_, torso=(0, 0, 1), head=(0, 0, 1), pelvis=(0, 0, 1), look=0):
    d = dict(say=say, anchor="pelvis", hips=hips, chest=chest, look=look, pelvis=n3(pelvis), torso=n3(torso), head=n3(head), blade=n3(blade))
    d.update(arms(chest, *hold))
    d.update(legs_)
    return d


# How he holds it: (right upper arm, right forearm, left upper arm, left forearm, left hand), from his chest.
LOW = ([0.08, -0.10, -0.99], [0.52, 0.34, -0.79], [0.28, 0.02, -0.96], [0.55, -0.80, 0.25], [0.5, -0.8, 0.3])       # both hands at his belt, the left above the right
LEVEL = ([-0.06, -0.16, -0.98], [0.84, 0.30, -0.46], [0.30, 0.02, -0.95], [0.62, -0.74, 0.26], [0.5, -0.8, 0.3])    # drawn in and braced for the shot
KICKED = ([-0.30, -0.22, -0.93], [0.82, 0.28, -0.26], [0.16, 0.08, -0.98], [0.62, -0.72, 0.30], [0.5, -0.8, 0.3])   # the shot's kick: his hands driven back into him
DOOR = ([0.62, -0.12, -0.77], [0.97, 0.10, 0.22], [0.62, 0.12, -0.77], [0.97, -0.10, 0.22], [0.25, 0.0, 0.97])      # both hands out before his chest, on the back of the gun stood up
SHOVE = ([0.86, -0.10, -0.50], [1.0, 0.05, 0.05], [0.86, 0.10, -0.50], [1.0, -0.05, 0.05], [0.25, 0.0, 0.97])       # the same, arms driven out
OUT = ([0.45, -0.12, -0.88], [0.92, 0.26, -0.28], [0.50, 0.04, -0.87], [0.74, -0.60, 0.30], [0.5, -0.8, 0.3])       # held out from him, for a swing
BACK = ([-0.55, -0.30, -0.78], [-0.80, -0.12, -0.58], [0.55, 0.35, -0.76], [0.85, 0.15, 0.50], [0.9, 0.1, 0.4])     # the gun behind him in one hand, the other thrown ahead

DRAG = ([-0.42, -0.22, -0.88], [-0.66, -0.12, -0.74], [0.06, 0.22, -0.97], [0.22, 0.10, -0.97])                         # dragged: his right arm back and down with it, his left hanging free

# --- dragged (the user, 2026-11-20: "Yes, drag it"). Where he stops after walking: it lies behind him, as he walked with it. -------
P["c_drag"] = stand("Stopped, the slab behind him. His right arm is back and down, its hilt in that hand, its far edge on the ground behind him; his left arm hangs. His chest is turned a little to it and bent forward against it. Chin level.",
                    hips=-8, chest=-22, blade=[-0.95, -0.08, -0.30], hold=DRAG, drop=0.03, torso=[0.14, 0.0, 0.99], head=[0.12, 0.0, 0.99])
P["c_drag_b"] = stand("The same, a breath in.",
                      hips=-8, chest=-21, blade=[-0.95, -0.08, -0.30], hold=DRAG, drop=0.016, torso=[0.10, 0.0, 0.99], head=[0.10, 0.0, 0.99])
P["c_haul"] = stand("Hauling it round. He has sunk and turned hard to his right, both hands on the hilt at his right hip, and the slab is coming round his right side, its far edge still on the ground.",
                    hips=-22, chest=-58, blade=rz([0.90, 0.0, -0.42], -82), hold=LOW, drop=0.15, fwd=-0.02, torso=[0.14, -0.10, 0.98], head=[0.14, 0.0, 0.99], look=-8)

# --- standing ---------------------------------------------------------------------------------------------------------------------
P["c_rest"] = stand("At rest. Feet wide, the left a little ahead. The gun's far end is on the ground in front of him and he stands over its near end, both hands on it at his belt. Chin level.",
                    hips=-10, chest=-16, blade=[0.834, 0.0, -0.552], hold=LOW, torso=[0.09, 0.0, 1.0], head=[0.15, 0.0, 0.99])
P["c_rest_b"] = stand("The same, a breath in: his chest a little higher, nothing else moved.",
                      hips=-10, chest=-15, blade=[0.834, 0.0, -0.552], hold=LOW, drop=-0.014, torso=[0.05, 0.0, 1.0], head=[0.12, 0.0, 0.99])

# --- the blast: sink, rip the muzzle level, fire, take the kick, let it fall ---------------------------------------------------------
P["c_heave"] = stand("He sinks under it and the muzzle is coming up off the ground.",
                     hips=-13, chest=-22, blade=[0.95, 0.0, -0.31], hold=LOW, drop=0.11, fwd=0.04, torso=[0.21, 0.0, 0.98], head=[0.22, 0.0, 0.97])
P["c_fire"] = stand("The shot. Low, leaning into it, the gun level at his belt and drawn in against him, chin down.",
                    hips=-16, chest=-28, blade=[1.0, 0.0, -0.03], hold=LEVEL, drop=0.18, fwd=0.08, torso=[0.31, 0.0, 0.95], head=[0.27, 0.0, 0.96])
P["c_kick"] = stand("The kick has gone through him. The muzzle is thrown up, his hands are driven back into his body, his hips are shoved back and his chest rocked open; his head is still on the man.",
                    hips=-9, chest=-4, blade=[0.96, 0.0, 0.28], hold=KICKED, drop=0.17, fwd=-0.15, pelvis=[-0.10, 0.0, 0.99], torso=[-0.21, 0.0, 0.98], head=[0.10, 0.0, 0.99])

# --- the guard: the gun stood up on its heel, and him behind it ----------------------------------------------------------------------
P["c_guard"] = stand("The guard. The gun stands on its heel in front of him like a door, muzzle up, and he is behind it: knees bent, leaning into it, both hands on its back at his chest, head down behind it.",
                     hips=-4, chest=-4, blade=[0.20, 0.0, -0.98], hold=DOOR, drop=0.19, fwd=0.05, torso=[0.23, 0.0, 0.97], head=[0.25, 0.0, 0.96])
P["c_guard_b"] = stand("The same, a breath in behind it.",
                       hips=-4, chest=-4, blade=[0.20, 0.0, -0.98], hold=DOOR, drop=0.17, fwd=0.04, torso=[0.20, 0.0, 0.98], head=[0.23, 0.0, 0.97])
P["c_shove"] = stand("The stop. He has driven the door forward into the blow: arms out, his weight behind them, its top tipped at the man.",
                     hips=-2, chest=-2, blade=[0.30, 0.0, -0.95], hold=SHOVE, drop=0.23, fwd=0.15, torso=[0.35, 0.0, 0.94], head=[0.22, 0.0, 0.97])

# --- the swing: the gun flat and level, drawn back to his right, through the front, round to his left -----------------------------------
P["c_sw_wind"] = stand("Wound up. His chest is turned hard to his right and the gun is back there, level, flat, trailing behind his hip.",
                       hips=-32, chest=-84, blade=rz([1.0, 0.0, -0.10], -122), hold=OUT, drop=0.12, fwd=-0.03, torso=[0.05, -0.10, 0.99], head=[0.10, 0.0, 0.99], look=-10)
P["c_sw_mid"] = stand("Through the front: the gun level and flat, straight ahead of him at arm's length, his chest square.",
                      hips=-4, chest=-2, blade=[1.0, 0.0, -0.02], hold=OUT, drop=0.15, fwd=0.06, torso=[0.16, 0.0, 0.99], head=[0.14, 0.0, 0.99])
P["c_sw_end"] = stand("Carried through, and its weight has taken it down: his chest is turned to his left and the gun's far end is on the ground ahead of his left foot; he is low over it.",
                      hips=10, chest=36, blade=rz([0.84, 0.0, -0.54], 52), hold=LOW, drop=0.17, fwd=0.03, torso=[0.17, 0.07, 0.98], head=[0.15, 0.0, 0.99], look=6)

# --- struck: he gives very little -------------------------------------------------------------------------------------------------
P["c_hurt"] = stand("Struck. His chest is knocked round and back a little and his head goes with it; his feet have not moved and the gun has not left his hands.",
                    hips=-12, chest=-36, blade=[0.88, -0.06, -0.47], hold=LOW, drop=0.05, fwd=-0.09, pelvis=[-0.05, 0.0, 1.0], torso=[-0.21, -0.10, 0.97], head=[-0.06, -0.12, 0.99], look=-18)

# --- the landing (from his blast at the ground, and when he crosses in) -----------------------------------------------------------
P["c_land"] = stand("Landed. Deep over his knees, his back bent over the gun, whose far end has been driven into the ground ahead of him. His head is up.",
                    hips=-8, chest=-12, blade=[0.74, 0.0, -0.67], hold=LOW, drop=0.27, fwd=0.05, torso=[0.36, 0.0, 0.93], head=[0.16, 0.0, 0.99])
P["c_launch"] = stand("The blast at the ground. Knees bent, the gun pointed straight down between his feet and him bent over it.",
                      hips=-8, chest=-12, blade=[0.16, 0.0, -0.987], hold=LOW, drop=0.15, torso=[0.24, 0.0, 0.97], head=[0.34, 0.0, 0.94])

# --- off the ground ------------------------------------------------------------------------------------------------------------------
P["c_air"] = free("Thrown up. Knees drawn up under him, the gun hanging from both hands, pointing down and ahead; he is looking where he will come down.",
                  hips=-8, chest=-12, blade=[0.50, 0.0, -0.866], hold=LOW, torso=[0.14, 0.0, 0.99], head=[0.24, 0.0, 0.97],
                  legs_=dict(thigh_l=[0.60, 0.16, -0.78], calf_l=[-0.30, 0.02, -0.95], thigh_r=[0.34, -0.20, -0.92], calf_r=[-0.52, -0.02, -0.85], foot_l=[10, 25], foot_r=[-20, 30]))
P["c_dash"] = free("Thrown along by a blast behind him. His body is pitched forward, the gun is behind him in his right hand, pointing back the way he came, his left arm thrown ahead, his legs trailing.",
                   hips=-10, chest=-26, blade=[-0.90, -0.12, -0.42], hold=BACK, torso=[0.52, 0.0, 0.85], pelvis=[0.30, 0.0, 0.95], head=[0.26, 0.0, 0.97],
                   legs_=dict(thigh_l=[0.40, 0.12, -0.91], calf_l=[-0.55, 0.0, -0.83], thigh_r=[-0.42, -0.12, -0.90], calf_r=[-0.74, 0.0, -0.67], foot_l=[5, 20], foot_r=[-10, 45]))

# --- from where it lies (the user, 2026-11-20: "it still falls apart when he jumps or dashes, it's not consistent"). In the air he
# hauls it over his head and comes down with it, from wherever it was when he left the ground; thrown along with it ahead of
# him, he drives it before him.
OVER = ([0.25, -0.28, 0.93], [-0.35, 0.10, 0.93], [0.25, 0.28, 0.93], [-0.35, -0.10, 0.93], [-0.2, 0.0, 0.98])       # both hands over his head
REACH = ([0.72, -0.18, 0.67], [0.90, 0.10, 0.42], [0.72, 0.18, 0.67], [0.90, -0.10, 0.42], [0.8, 0.0, 0.6])          # both arms up and out ahead of him
DOWN = ([0.50, -0.14, -0.85], [0.92, 0.12, -0.36], [0.50, 0.14, -0.85], [0.92, -0.12, -0.36], [0.9, 0.0, -0.4])     # both arms driving it down ahead of him
TRAIL = ([-0.35, -0.25, -0.90], [-0.55, -0.15, -0.82], [0.55, 0.30, 0.78], [0.72, 0.20, 0.66])                       # it hangs behind him from his right hand; his left is thrown up ahead
AIR_LEGS = dict(thigh_l=[0.60, 0.16, -0.78], calf_l=[-0.30, 0.02, -0.95], thigh_r=[0.34, -0.20, -0.92], calf_r=[-0.52, -0.02, -0.85], foot_l=[10, 25], foot_r=[-20, 30])
FALL_LEGS = dict(thigh_l=[0.36, 0.15, -0.92], calf_l=[-0.16, 0.02, -0.99], thigh_r=[0.10, -0.17, -0.98], calf_r=[-0.32, -0.02, -0.95], foot_l=[10, 10], foot_r=[-20, 15])
P["c_raise"] = free("Thrown up, and the slab is coming up in front of him in both hands.",
                    hips=-6, chest=-8, blade=[0.80, 0.0, 0.60], hold=REACH, legs_=AIR_LEGS, torso=[0.05, 0.0, 1.0], head=[0.18, 0.0, 0.98])
P["c_launch_f"] = stand("The blast at the ground in front of him, where the slab lies. He has sunk over it, both hands on its hilt.",
                        hips=-10, chest=-16, blade=[0.834, 0.0, -0.552], hold=LOW, drop=0.16, torso=[0.20, 0.0, 0.98], head=[0.20, 0.0, 0.98])
P["c_over"] = free("At the top. The slab is over his head in both hands, pointing up and a little behind him; his back is arched under it and his knees are up.",
                   hips=-4, chest=-4, blade=[-0.25, 0.0, 0.97], hold=OVER, legs_=AIR_LEGS, torso=[-0.14, 0.0, 0.99], head=[0.12, 0.0, 0.99])
P["c_fall_a"] = free("Coming down, and it is coming over with him: the slab ahead of him and high, his arms reaching after it, his legs let down.",
                     hips=-4, chest=-6, blade=[0.74, 0.0, 0.67], hold=REACH, legs_=FALL_LEGS, torso=[0.20, 0.0, 0.98], head=[0.22, 0.0, 0.97])
P["c_fall_b"] = free("The last of the fall: the slab driven down ahead of him, his body folded after it.",
                     hips=-6, chest=-10, blade=[0.93, 0.0, -0.36], hold=DOWN, legs_=FALL_LEGS, torso=[0.34, 0.0, 0.94], head=[0.20, 0.0, 0.98])
P["c_launch_d"] = stand("The blast at the ground behind him. He has sunk and bent forward, the slab still behind him in his right hand where it lay.",
                        hips=-8, chest=-24, blade=[-0.95, -0.08, -0.30], hold=DRAG, drop=0.17, torso=[0.26, 0.0, 0.96], head=[0.20, 0.0, 0.98])
P["c_air_trail"] = free("Thrown up and forward, the slab hanging behind and below him from his right hand, his left arm thrown up ahead, his knees up.",
                        hips=-8, chest=-20, blade=[-0.60, -0.06, -0.80], hold=TRAIL, legs_=AIR_LEGS, torso=[0.30, 0.0, 0.95], head=[0.20, 0.0, 0.98])
P["c_ram"] = free("Driving it before him: low behind the slab, both hands on its hilt at his belt, its far edge on the ground ahead, one leg driving.",
                  hips=-6, chest=-10, blade=[0.93, 0.0, -0.37], hold=LEVEL, torso=[0.42, 0.0, 0.91], pelvis=[0.20, 0.0, 0.98], head=[0.24, 0.0, 0.97],
                  legs_=dict(thigh_l=[0.58, 0.12, -0.80], calf_l=[-0.30, 0.0, -0.95], thigh_r=[-0.40, -0.12, -0.91], calf_r=[-0.72, 0.0, -0.69], foot_l=[5, 10], foot_r=[-10, 40]))

json.dump(P, open(PATH, "w"), indent=1)

# --- his moves ------------------------------------------------------------------------------------------------------------------------
MOVES = {
    "c_idle": dict(feet="c_rest", loop=True, beats=[
        dict(pose="c_rest", frames=1), dict(to="c_rest_b", frames=115, ease="smooth"), dict(to="c_rest", frames=115, ease="smooth")]),
    # press to shot is 10 pictures (0.16 s), as the page had it; the kick is on him two pictures later; then the muzzle falls
    "c_blast": dict(feet="c_rest", beats=[
        dict(pose="c_rest", frames=1), dict(to="c_heave", frames=5, ease="out"), dict(to="c_fire", frames=4, ease="in"),
        dict(pose="c_kick", frames=5, arrive={"from": "c_fire", "settle": 3, "short": {"upperarm_r": 0.3, "lowerarm_r": 0.3, "hand_r": 0.45, "spine_03": 0.2}}, mark="hit"),
        dict(to="c_rest", frames=16, ease="in", mark="recover"), dict(pose="c_rest", frames=8)]),
    "c_guard": dict(feet="c_rest", loop=True, beats=[dict(pose="c_guard", frames=1), dict(to="c_guard_b", frames=80, ease="smooth"), dict(to="c_guard", frames=80, ease="smooth")]),
    "c_stop": dict(feet="c_rest", beats=[
        dict(pose="c_shove", frames=9, arrive={"from": "c_guard", "settle": 4, "short": {"upperarm_r": 0.2, "lowerarm_r": 0.3, "upperarm_l": 0.2, "lowerarm_l": 0.3}}, mark="hit"),
        dict(to="c_guard", frames=16, ease="smooth", mark="recover")]),
    # the gun arrives in front of him 18 pictures after the press (0.3 s), as the page had it
    "c_swing": dict(feet="c_rest", beats=[
        dict(pose="c_rest", frames=1), dict(to="c_sw_wind", frames=10, ease="out"), dict(pose="c_sw_wind", frames=1),
        dict(to="c_sw_mid", frames=8, ease="in"), dict(to="c_sw_end", frames=10, ease="out", mark="hit"),   # (2026-11-20: the sweep takes 18 pictures, not 11: the slab is twice the size it was when this was written)
        dict(pose="c_sw_end", frames=5), dict(to="c_rest", frames=20, ease="smooth", mark="recover")]),
    # from the drag: where he stops after walking, and the first blow from there, which has to bring it round first
    "c_wait": dict(feet="c_rest", loop=True, beats=[
        dict(pose="c_drag", frames=1), dict(to="c_drag_b", frames=115, ease="smooth"), dict(to="c_drag", frames=115, ease="smooth")]),
    "c_blast_d": dict(feet="c_rest", beats=[
        dict(pose="c_drag", frames=1), dict(to="c_haul", frames=10, ease="in"), dict(to="c_fire", frames=8, ease="in"),
        dict(pose="c_kick", frames=5, arrive={"from": "c_fire", "settle": 3, "short": {"upperarm_r": 0.3, "lowerarm_r": 0.3, "hand_r": 0.45, "spine_03": 0.2}}, mark="hit"),
        dict(to="c_rest", frames=16, ease="in", mark="recover"), dict(pose="c_rest", frames=8)]),
    "c_swing_d": dict(feet="c_rest", beats=[
        dict(pose="c_drag", frames=1), dict(to="c_sw_wind", frames=8, ease="out"), dict(pose="c_sw_wind", frames=1),
        dict(to="c_sw_mid", frames=8, ease="in"), dict(to="c_sw_end", frames=10, ease="out", mark="hit"),
        dict(pose="c_sw_end", frames=5), dict(to="c_rest", frames=20, ease="smooth", mark="recover")]),
    "c_hurt": dict(feet="c_rest", beats=[
        dict(pose="c_hurt", frames=8, arrive={"from": "c_rest", "settle": 3}, mark="hit"), dict(to="c_rest", frames=16, ease="smooth", mark="recover")]),
    # off the ground for 40 pictures (he leaves it at 10 m/s). From in front of him: up in front, over his head, down ahead of him.
    "c_air": dict(feet="free", beats=[
        dict(pose="c_launch_f", frames=3), dict(to="c_raise", frames=10, ease="smooth"), dict(to="c_over", frames=8, ease="smooth"), dict(pose="c_over", frames=1),
        dict(to="c_fall_a", frames=10, ease="in"), dict(to="c_fall_b", frames=8, ease="linear"), dict(pose="c_fall_b", frames=2)]),
    # from behind him: it hangs after him as he goes up, comes up behind him and over his head, and down ahead of him
    "c_air_d": dict(feet="free", beats=[
        dict(pose="c_launch_d", frames=3), dict(to="c_air_trail", frames=7, ease="out"), dict(pose="c_air_trail", frames=1),
        dict(to="c_over", frames=13, ease="smooth"), dict(pose="c_over", frames=1), dict(to="c_fall_a", frames=9, ease="in"), dict(to="c_fall_b", frames=8, ease="linear"), dict(pose="c_fall_b", frames=1)]),
    "c_plunge": dict(feet="free", beats=[dict(pose="c_fall_a", frames=7), dict(to="c_fall_b", frames=21, ease="in"), dict(pose="c_fall_b", frames=4)]),   # coming in through a crossing (played at twice its speed)
    "c_ram": dict(feet="free", beats=[dict(pose="c_ram", frames=2)], loop=True),         # thrown along with the slab ahead of him
    "c_land": dict(feet="c_rest", beats=[
        dict(pose="c_land", frames=14, arrive={"from": "c_rest", "settle": 5}, mark="hit"), dict(to="c_rest", frames=22, ease="smooth", mark="recover")]),
    "c_dash": dict(feet="free", beats=[dict(pose="c_dash", frames=2)], loop=True),
}
os.makedirs(os.path.join(HERE, "moves"), exist_ok=True)
for name, m in MOVES.items():
    out = dict(name=name, fps=60, feet=m["feet"], driven=False, loop=bool(m.get("loop")), beats=m["beats"])
    if m.get("play"):
        out["play"] = m["play"]
    json.dump(out, open(os.path.join(HERE, "moves", name + ".json"), "w"), indent=1)
print("wrote", len([k for k in P if k.startswith("c_")]), "poses and", len(MOVES), "moves")
if "--build" in sys.argv:
    for name in MOVES:
        r = subprocess.run([sys.executable, os.path.join(HERE, "tools", "move.py"), os.path.join(HERE, "moves", name + ".json")] + (["--no-sheet"] if "--no-sheet" in sys.argv else []), capture_output=True, text=True)
        print((r.stdout.strip() or r.stderr.strip())[-900:])
