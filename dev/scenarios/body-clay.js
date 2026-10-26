// Eight-view clay before beauty, beside the user's detail panels (models-from-sheets §4, CS-208).
// --arg hero=clyde|vee --arg body=A|B --arg name=before|after --arg dressed=1
const hero = ARGS.hero || 'clyde', P = Player;
if (Variant.defs.sheetBody) Variant.set('sheetBody', ARGS.body || 'A');
Game.startPlayground(9); __run(0.4); Enemies.list.forEach((e) => e.alive = false); Enemies.list.length = 0;
P.setHero(hero, true); place(-95, 7, 0); __run(0.6);
const b = P.build, arm = b.ua + b.fa, pose = PD({ hy: 0, lean: 0, yaw: 0, cYaw: 0, hdP: 0, hdY: 0, rR: b.sw + 0.1, aR: 90, yR: -arm * 0.98, rL: b.sw + 0.1, aL: -90, yL: -arm * 0.98, grip: 0, fRx: 0.09, fLx: -0.09, fRz: 0, fLz: 0, sq: 1 });
const solve = solveRig; solveRig = (e, J) => { if (e === P) copyPose(pose, e.anim.pose); return solve(e, J); }; __run(0.3);
const f = P.fig, cam = R.camera, gl = document.getElementById('gl'), cells = [];
const mc = document.createElement('canvas'); mc.width = mc.height = 256; const mg = mc.getContext('2d'), grad = mg.createRadialGradient(90, 76, 8, 128, 128, 132); for (const [p, c] of [[0,'#fff6eb'],[0.45,'#b8afa6'],[0.85,'#514b46'],[1,'#272524']]) grad.addColorStop(p,c); mg.fillStyle = grad; mg.fillRect(0,0,256,256);
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#33373e'); scene.overrideMaterial = clay;
const kept = new Set([f.skin.mesh, f.headM, f.hairM, f.clumpM, f.tieM, ...f.hands, ...f.thumbs, ...(f.openHands || []), ...f.parts.filter((p) => p.k === 'boot').map((p) => p.m), ...f.ropes.filter((r) => r.hair).map((r) => r.ra.mesh)]);
const vis = f.dress.children.map((m) => [m,m.visible]);
if (!ARGS.dressed) for (const m of f.dress.children) m.visible = m.visible && kept.has(m);
scene.add(f.dress); cam.fov = 9; cam.updateProjectionMatrix();
const y = P.y + 0.98, CW = 260, CH = 430;
for (let i = 0; i < 8; i++) {
  const a = P.yaw + i * Math.PI / 4; cam.position.set(P.x + Math.sin(a) * 14, y, P.z + Math.cos(a) * 14); cam.lookAt(P.x,y,P.z); cam.updateMatrixWorld(); R.renderer.setRenderTarget(null); R.renderer.render(scene,cam);
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const g = cv.getContext('2d'), crop = gl.height * 0.99; g.drawImage(gl, (gl.width - crop * CW / CH) / 2, (gl.height - crop) / 2, crop * CW / CH, crop, 0,0,CW,CH); g.fillStyle = '#fff'; g.font = '16px monospace'; g.fillText(`${hero} ${i*45}° ${ARGS.body || 'A'}`,10,23); cells.push(cv);
}
f.group.add(f.dress); for (const [m,v] of vis) m.visible = v; solveRig = solve;
const up = new Image(), low = new Image(), ref = new Image(); up.src = `/dev/refs/bodies/2026-10-18_user_${hero}_head_and_upper_body_detail.webp`; low.src = `/dev/refs/bodies/2026-10-18_user_${hero}_lower_body_detail.webp`; ref.src = `/dev/refs/bodies/2026-10-18_user_${hero}_body_front-side-back.jpg`; await Promise.all([up.decode(),low.decode(),ref.decode()]);
const sheet = document.createElement('canvas'); sheet.width = 1940; sheet.height = 1590; const g = sheet.getContext('2d'); g.fillStyle='#22262b';g.fillRect(0,0,sheet.width,sheet.height); cells.forEach((c,i)=>g.drawImage(c,(i%4)*CW,Math.floor(i/4)*CH));
const cropY = hero === 'vee' ? 0.30 : 0.51, upH = up.height * (1-cropY) * 900 / up.width; g.drawImage(up,0,up.height*cropY,up.width,up.height*(1-cropY),1040,0,900,upH);g.drawImage(low,1040,upH,900,low.height*900/low.width);g.drawImage(ref,0,860,1040,ref.height*1040/ref.width);
g.fillStyle='#fff';g.font='16px monospace';g.fillText('Eight clay views; source model + detail panels. Horns excluded; hair retained.',20,1570);
const name = `body_clay_${hero}_${ARGS.name || 'sheet'}${ARGS.dressed ? '_dressed' : ''}`; await fetch('/shot?name='+name,{method:'POST',body:sheet.toDataURL('image/png')});
return { sheet:name, skinVertices:f.skin.b.n, errs:__errs.slice(0,3) };
