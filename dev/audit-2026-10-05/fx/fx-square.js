// which particle is the square glow left of the contact?
const dfx = Deflect.fx.bind(Deflect); let parried = null;
Deflect.fx = function (s, cls) { parried = { cls, x: s.x, y: s.y, z: s.z }; return dfx(s, cls); };
__cam(null); __reseed(5); __stageSingle(); __run(0.05);
for (let i = 0; i < 360 && !parried; i++) __run(1 / 60);
{ const gl=document.getElementById('gl'); const c=document.createElement('canvas'); c.width=gl.width; c.height=gl.height; c.getContext('2d').drawImage(gl,0,0); await fetch('/shot?name=fx_square_dbg.png',{method:'POST',body:c.toDataURL('image/png')}); }
// read back the instanced quads (what was actually uploaded this frame)
const res = [];
for (const [name, S] of [['add', FX.add_], ['norm', FX.norm_]]) {
  const a = S.at; for (let i = 0; i < S.n; i++) {
    const x = a.iPos.array[i * 3], y = a.iPos.array[i * 3 + 1], z = a.iPos.array[i * 3 + 2], sc = R.toScreen(x, y, z);
    const type = a.iMisc.array[i * 3], sx = a.iSize.array[i * 2], col = [...a.iCol.array.slice(i * 4, i * 4 + 4)].map((v) => +v.toFixed(2));
    if (Math.abs(sc[0] - (ARGS.x||440)) < 60 && Math.abs(sc[1] - (ARGS.y||422)) < 60) res.push({ sys: name, type, sx: +sx.toFixed(3), col, px: sc.map((v) => Math.round(v)) });
  }
}
// what's near there in the world: the hero's joints
const J = Player.J, joints = {}; for (const k of ['haL', 'haR', 'tip', 'hip', 'head', 'ftL', 'ftR']) if (J[k]) joints[k] = R.toScreen(J[k].x, J[k].y, J[k].z).map((v) => Math.round(v));
const mats=[]; R.scene.traverse(o=>{ if(!o.visible||!o.isMesh&&!o.isSprite&&!o.isPoints) return; const b=new THREE.Box3().setFromObject(o); if(b.isEmpty()) return; const c=b.getCenter(new THREE.Vector3()); const sc=R.toScreen(c.x,c.y,c.z); if(Math.abs(sc[0]-(ARGS.x||440))<70&&Math.abs(sc[1]-(ARGS.y||422))<70 && b.getSize(new THREE.Vector3()).length()<3) mats.push({name:o.name||o.type, mat:o.material&&o.material.type, color:o.material&&o.material.color&&o.material.color.getHexString(), size:+b.getSize(new THREE.Vector3()).length().toFixed(2), px:sc.map(Math.round), parent:o.parent&&o.parent.name}); });
return { mats, parried, near: res, joints, contactPx: R.toScreen(parried.x, parried.y, parried.z).map(Math.round), list: FX.list.filter((p) => p.t === 0 && !p.weld).map((p) => ({ r: p.r, color: p.color, life: p.life, px: R.toScreen(p.x, p.y, p.z).map(Math.round) })) };
