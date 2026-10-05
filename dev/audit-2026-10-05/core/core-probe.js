// core audit: (1) does story mode's first room throw on the getter-only Combat.tokens.melee (level.js:163)?
// (2) is each ATTACKS entry's hit window consistent with its clip's strike key (the timing lives in two places)?
// (3) how much of the code is re-wrapped at runtime by net.js (so what you read is not what runs)?
const out = {};
let threw = null;
Game.startStory(0); __run(0.5);
const before = (window.__errs || []).length;
try { Level.beginRoom(0); } catch (e) { threw = String(e); }
out.storyBeginRoomThrew = threw; out.bannerAfter = Game.banner && Game.banner.text;
// (2)
const rows = []; let outside = 0, n = 0;
for (const [k, d] of Object.entries(ATTACKS)) {
  const c = A[d.clip]; if (!c) { rows.push(`${k}: clip ${d.clip} missing`); continue; }
  const st = strikeT(c); n++;
  const inWin = st != null && st >= d.active[0] - 1e-6 && st <= d.active[1] + 1e-6;
  if (!inWin) { outside++; rows.push(`${k}: strike ${st == null ? 'none' : st.toFixed(3)} vs active [${d.active}] (clip ${d.clip}, ${c.dur ?? c.duration ?? '?'} s)`); }
}
out.attacks = n; out.strikeOutsideActive = outside; out.mismatches = rows;
// (3)
const wrapped = (obj) => Object.keys(obj).filter((k) => typeof obj[k] === 'function' && /Net\.|apply\(/.test(Function.prototype.toString.call(obj[k])) && /\.\.\.a(rgs)?\b/.test(Function.prototype.toString.call(obj[k])));
out.wrappedNow = { FX: wrapped(FX).length, FXtotal: Object.keys(FX).filter((k) => typeof FX[k] === 'function').length, Sound: wrapped(Sound).length, SoundTotal: Object.keys(Sound).filter((k) => typeof Sound[k] === 'function').length,
  Game: wrapped(Game), Player: wrapped(Player), World: wrapped(World), Cam: wrapped(Cam) };
return out;
