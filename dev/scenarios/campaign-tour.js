const out = [];
for (const d of TOMBAUGH) {
  Campaign.start(null, d.id); __run(0.2);
  __cam(new V3(26, 24, d.size[1] * 0.43), new V3(0, 2, -d.size[1] * 0.12));
  __run(0.15); await __shot('campaign-' + d.id);
  out.push({ id: d.id, ground: World.groundAt(...[Player.x, Player.z]), calls: R.renderer.info.render.calls, triangles: R.renderer.info.render.triangles, boxes: World.boxes.length });
}
__cam(null); Campaign.start(); __run(0.6); await __shot('campaign-gameplay');
return out;
