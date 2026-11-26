# Dev-only: camcheck.mjs's pictures. chart.png: the move against time (height, speed and pace, the view's turn rates and how sharply they
# change, how far the look is off the line of travel, how fast each subject crosses the frame, the nearest solid), the hit points as grey
# lines, every flag a red band. plan.png: the map from above (the town, the dome, the shore, the gate, the Sun's bearing), the path with
# its seconds, at three scales (the whole way, the last 120 km, inside the dome).
#   python dev/tools/camcheck_plot.py <check.json> <out dir>
import json, math, sys, os
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
C = json.load(open(sys.argv[1])); OUT = sys.argv[2]; S = C['series']; t = S['t']; planet = C['planet']
BG, FG, GR = '#111', '#ccc', '#444'
def style(a):
  a.set_facecolor(BG); a.tick_params(colors=FG, labelsize=8); [s.set_color('#555') for s in a.spines.values()]; a.grid(color='#222', lw=0.5)
def nn(xs, ys): return [x for x, y in zip(xs, ys) if y is not None], [y for y in ys if y is not None]
rows = 7 if planet else 4
fig, ax = plt.subplots(rows, 1, figsize=(15, 2.0 * rows + 1), sharex=True, facecolor=BG)
for a in ax: style(a)
k = 0
if planet:
  x, y = nn(t, S['agl']); ax[k].semilogy(x, [max(0.5, v) for v in y], color='#9cf', lw=1); ax[k].set_ylabel('height above\nground, m', color=FG, fontsize=8); k += 1
  x, y = nn(t, S['speed']); ax[k].semilogy(x, [max(0.01, v) for v in y], color='#fc9', lw=1); ax[k].set_ylabel('speed, m/s', color=FG, fontsize=8)
  a2 = ax[k].twinx(); x, y = nn(t, S['pace']); a2.plot(x, y, color='#c9f', lw=0.8); a2.set_ylim(0, 3); a2.tick_params(colors='#c9f', labelsize=8); a2.set_ylabel('speed/height', color='#c9f', fontsize=8); k += 1
else:
  x, y = nn(t, S['speed']); ax[k].semilogy(x, [max(1e-9, v) for v in y], color='#fc9', lw=1); ax[k].set_ylabel('speed', color=FG, fontsize=8); k += 1
for key, col, lab in [('yawR', '#f88', 'yaw'), ('pitR', '#8f8', 'pitch'), ('rolR', '#88f', 'roll')]:
  x, y = nn(t, S[key]); ax[k].plot(x, y, color=col, lw=0.8, label=lab)
ax[k].set_ylabel('turn rates\ndeg/s', color=FG, fontsize=8); ax[k].legend(loc='upper right', fontsize=7, facecolor=BG, labelcolor=FG); ax[k].axhline(0, color='#555', lw=0.5)
lim = max(10, min(120, max(abs(v) for v in S['yawR'] + S['pitR'] + S['rolR'] if v is not None))); ax[k].set_ylim(-lim, lim); k += 1
for key, col in [('yawJ', '#f88'), ('pitJ', '#8f8'), ('rolJ', '#88f')]:
  x, y = nn(t, S[key]); ax[k].plot(x, y, color=col, lw=0.7)
ax[k].set_ylabel('change of turn\ndeg/s²', color=FG, fontsize=8); r = C['rules']['turnJerk']['max']; ax[k].axhline(r, color='#a33', lw=0.6, ls='--'); ax[k].axhline(-r, color='#a33', lw=0.6, ls='--'); ax[k].set_ylim(-4 * r, 4 * r); k += 1
key, lab, r = ('paceR', 'change of pace\n(speed/height)/s', C['rules']['paceJerk']['max']) if planet else ('accRel', 'speed change\n(share/s)', 30)
x, y = nn(t, S[key]); ax[k].plot(x, y, color='#fc9', lw=0.8); ax[k].set_ylabel(lab, color=FG, fontsize=8); ax[k].axhline(r, color='#a33', lw=0.6, ls='--'); ax[k].axhline(-r, color='#a33', lw=0.6, ls='--'); ax[k].set_ylim(-3 * r, 3 * r); k += 1
if planet:
  x, y = nn(t, S['off']); ax[k].plot(x, y, color='#9fc', lw=0.8, label='look off the path, deg')
  ax[k].set_ylabel('look vs travel\ndeg', color=FG, fontsize=8); ax[k].set_ylim(0, 120)
  a2 = ax[k].twinx(); cols = {'gate': '#fd6', 'dome': '#f96', 'homes': '#f6c', 'sun': '#fff'}
  for name, sj in S['subj'].items():
    x, y = nn(t, sj['cross']); a2.plot(x, y, color=cols.get(name, '#ccc'), lw=0.8, label=name)
  a2.set_ylim(0, 2.5); a2.tick_params(colors=FG, labelsize=8); a2.set_ylabel('subject crossing\nframe h/s', color=FG, fontsize=8); a2.legend(loc='upper right', fontsize=7, facecolor=BG, labelcolor=FG); k += 1
  x, y = nn(t, S['clear']); ax[k].semilogy(x, [max(0.05, v) for v in y], color='#f66', lw=0.8); ax[k].set_ylabel('nearest solid, m', color=FG, fontsize=8); ax[k].axhline(C['rules']['clear']['min'], color='#a33', lw=0.6, ls='--'); k += 1
ax[-1].set_xlabel('seconds from the press', color=FG)
for a in ax:
  for h in C['hits']: a.axvline(h, color=GR, lw=0.8)
  for f in C['flags']: a.axvspan(f['t'] - 0.05, f['until'] + 0.05, color='#f33', alpha=0.25, lw=0)
for h in C['hits']: ax[0].text(h + 0.1, 0.92, str(h), color='#fff', fontsize=7, transform=ax[0].get_xaxis_transform())
ax[0].set_title('camcheck: ' + os.path.basename(C['log']) + ' — ' + (str(len(C['flags'])) + ' flags (red)' if C['flags'] else 'nothing flagged'), color='#fff', fontsize=10)
plt.tight_layout(); plt.savefig(os.path.join(OUT, 'chart.png'), dpi=90); plt.close(fig)

if planet:
  M = S['map']; pts = [(tt, m) for tt, m in zip(t, M) if m]
  def shore(z): return 2000 + 250 * math.sin(z / 2900 + 0.4) + 120 * math.sin(z / 1100 + 2)
  views = [('the whole way (km)', 1000.0, None), ('the last 120 km (km)', 1000.0, (-10, 125, -40, 40)), ('the town (m)', 1.0, (-1700, 1700, -1500, 1300))]
  fig, ax = plt.subplots(1, 3, figsize=(20, 7.5), facecolor=BG)
  for a, (title, sc, box) in zip(ax, views):
    style(a); a.set_aspect('equal'); a.set_title(title, color='#fff', fontsize=10)
    xs = [m[0] / sc for _, m in pts]; zs = [-m[1] / sc for _, m in pts]  # (north up: map z is south)
    a.plot(xs, zs, color='#9cf', lw=1.2)
    last = -9
    for tt, m in pts:
      if math.floor(tt) != math.floor(last):
        x, z = m[0] / sc, -m[1] / sc; a.plot([x], [z], 'o', ms=2.5, color='#fff')
        if box is None or (box[0] <= x * (1 if sc == 1 else 1) <= box[1] and box[2] <= z <= box[3]): a.annotate(str(math.floor(tt)), (x, z), color='#ddd', fontsize=7, xytext=(3, 3), textcoords='offset points')
      last = tt
    for f in C['flags']:
      i = min(range(len(t)), key=lambda j: abs(t[j] - f['t']));
      if M[i]: a.plot([M[i][0] / sc], [-M[i][1] / sc], 'x', color='#f33', ms=7, mew=1.5)
    th = [i * math.pi / 60 for i in range(121)]
    a.plot([1400 / sc * math.cos(q) for q in th], [1400 / sc * math.sin(q) for q in th], color='#fa6', lw=1)  # the dome
    zz = [z for z in range(-60000, 60001, 500)]; a.plot([shore(z) / sc for z in zz], [-z / sc for z in zz], color='#888', lw=0.8, ls='--')  # the shore's top edge
    a.plot([22000 / sc, 22000 / sc], [-8000 / sc, 8000 / sc], color='#fd6', lw=2.5)  # the gate (its ring seen edge on)
    a.plot([-760 / sc], [760 / sc], 's', color='#f6c', ms=4)  # the two homes (Pod Row)
    if box: a.set_xlim(box[0], box[1]); a.set_ylim(box[2], box[3])
    xl, yl = a.get_xlim(), a.get_ylim(); cx, cy = xl[0] + 0.12 * (xl[1] - xl[0]), yl[0] + 0.12 * (yl[1] - yl[0]); L = 0.08 * (xl[1] - xl[0])
    a.annotate('', xy=(cx + L * math.sin(math.radians(225)), cy + L * math.cos(math.radians(225))), xytext=(cx, cy), arrowprops=dict(arrowstyle='->', color='#ff8'))
    a.text(cx, cy, '  Sun 225°, 8° up', color='#ff8', fontsize=7)
  fig.suptitle('plan view, north up: the path (blue, dots each second), the dome (orange), the shore (grey), the gate (yellow), Pod Row (pink), flags (red x)', color='#ccc', fontsize=9)
  plt.tight_layout(); plt.savefig(os.path.join(OUT, 'plan.png'), dpi=90); plt.close(fig)
