"""where the simulation strays from the clip: python stray.py <targets.txt> <sim.txt>"""
import math, sys
def load(p):
    d = {}
    for l in open(p):
        t = l.split(); d[(int(t[0]), t[1], t[2])] = tuple(map(float, t[3:]))
    return d
T, S = load(sys.argv[1]), load(sys.argv[2])
frames = sorted({k[0] for k in T})
worst = []
for f in frames:
    e = []
    for k, v in T.items():
        if k[0] != f or (k[1] == "him" and f >= 102):
            continue
        s = S[k]
        qd = abs(sum(a * b for a, b in zip(v[3:], s[3:])))
        e.append((math.dist(v[:3], s[:3]), 2 * math.degrees(math.acos(min(1, qd))), k[1] + "." + k[2]))
    e.sort(reverse=True)
    worst.append((f, e[0]))
big = [w for w in worst if w[1][0] > 0.10 or w[1][1] > 45]
print("STRAY frames with a part over 10 cm or 45 deg off:", len(big), "of", len(frames))
for f, (d, a, n) in big[:: max(1, len(big) // 12)]:
    print("  frame %3d  %-18s %4.0f cm %4.0f deg" % (f, n, d * 100, a))
