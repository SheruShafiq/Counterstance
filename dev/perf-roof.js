// The roof on a phone (CS-119; HQ, 2026-10-29: "the stand-in on a phone: the partner setting is off there, but the roof turns it on
// (Partner.local.on). Measure its memory and frame on the roof scene, the drones and the swarm included"). Staged by the unattended run:
//   /?perf=auto&scene=roof&device=iphone15pro-sim#playground/1/vee            the roof at 00:17 as Vee: the story brings the stand-in Clyde
//   ... &scene=roof&partner=0 ...                                             the same with the stand-in sent away, to part its cost out
// Noor, her pair and the swarm come by the scene's own rules (js/roof.js); the run fights for its 35 s. The hero is kept up by the run
// (it fills her health each frame); nothing else is changed. Muted: the simulator plays aloud on the user's Mac.
const off = new URLSearchParams(location.search).get('partner') === '0';
Sound.setMuted(true); Settings.set('hero', 'vee'); Player.setHero('vee', true);
// &prod=1: the roof as an iPhone player gets it (HQ, 2026-10-29, FB-1159: production is the same build as localhost, minus music/, which the
// site doesn't serve): a fresh player's picks (Variant's saved options cleared for this run, not saved), the night look on as it ships with
// the roof (FB-1153), no score
const prod = new URLSearchParams(location.search).get('prod') === '1';
if (prod) { Variant.v = {}; for (const k of ['townNight', 'townWet', 'townEdges', 'heart']) Settings.set(k, 1); }
// &nomusic=1: the page's own music not loaded (every file under music/ a 404, as the stand-in's frame has it), to part the score's memory out
if (prod || new URLSearchParams(location.search).get('nomusic') === '1') { const f0 = window.fetch.bind(window); window.fetch = (u, ...a) => (/(^|\/)music\//.test(String((u && u.url) || u)) ? Promise.resolve(new Response(null, { status: 404 })) : f0(u, ...a)); }
Campaign.start({ v: 1, place: 'roof', stage: 5, clock: 173820, explore: false, serial: 0 });
if (off) setTimeout(() => { if (typeof Partner.local !== 'undefined') Partner.local.off(); }, 2500);
// what the page holds, posted beside the report at 30 s (HQ, 2026-10-29: "Find what holds it with one tab ... the biggest three in MB"):
// every geometry's buffers and every texture's pixels reachable from the scene, the baked sound, in this page's game and the stand-in's
const held = (W) => { const T = W.THREE, seen = new Set(), tex = new Set(); let geo = 0, px = 0, nodes = 0;
  W.R.scene.traverse((o) => { nodes++; const g = o.geometry; if (g && !seen.has(g)) { seen.add(g); for (const a of Object.values(g.attributes)) geo += a.array.byteLength; if (g.index) geo += g.index.array.byteLength; if (o.isInstancedMesh) geo += o.instanceMatrix.array.byteLength; }
    for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v && v.isTexture && !tex.has(v)) { tex.add(v); const im = v.image; if (im && im.width) px += im.width * im.height * 4; } });
  const mb = (b) => +(b / 1048576).toFixed(1), snd = W.Sound && W.Sound.bakeStats ? W.Sound.bakeStats().mb : null;
  return { nodes, geometries: seen.size, geoMB: mb(geo), textures: tex.size, texMB: mb(px), soundMB: snd }; };
setTimeout(() => { try { const me = held({ THREE, R, Sound }), bot = typeof Bot !== 'undefined' && Bot.frame ? held(Bot.frame.contentWindow.eval('({ THREE, R, Sound })')) : null;
  fetch('/perf', { method: 'POST', body: `== roof memory ${new Date().toISOString()} partner=${off ? 0 : 1}\ndevice: ${new URLSearchParams(location.search).get('device') || 'unknown'}\npage: ${JSON.stringify(me)}\nstand-in: ${JSON.stringify(bot)}\n` }); } catch (e) { console.error('roof memory', e); } }, 30000);
window.__roof = () => ({ drones: typeof Drones !== 'undefined' ? Drones.list().length : 0, enemies: Enemies.list.filter((e) => e.alive).length, partner: !!(typeof Bot !== 'undefined' && Bot.frame), linked: Net.connected });
