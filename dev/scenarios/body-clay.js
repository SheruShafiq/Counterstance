// Eight-view clay before beauty, beside the user's detail panels (models-from-sheets §4, CS-208).
// --arg hero=clyde|vee --arg body=A|B --arg name=before|after --arg dressed=1
const hero = ARGS.hero || 'clyde', P = Player;
if (Variant.defs.sheetBody) Variant.set('sheetBody', ARGS.body || 'A');
Game.startPlayground(9); __run(0.4); Enemies.list.forEach((e) => e.alive = false); Enemies.list.length = 0;
P.setHero(hero, true); place(-95, 7, 0); __run(0.6);
const b = P.build, arm = b.ua + b.fa, pose = PD({ hy: 0, lean: 0, yaw: 0, cYaw: 0, hdP: 0, hdY: 0, rR: b.sw + 0.1, aR: 90, yR: -arm * 0.98, rL: b.sw + 0.1, aL: -90, yL: -arm * 0.98, grip: 0, fRx: 0.09, fLx: -0.09, fRz: 0, fLz: 0, sq: 1 });
const solve = solveRig; solveRig = (e, J) => { if (e === P) copyPose(pose, e.anim.pose); return solve(e, J); }; __run(0.3);
const f = P.fig, gl = document.getElementById('gl'), cells = [], oldSize = R.renderer.getSize(new THREE.Vector2());
const mc = document.createElement('canvas'); mc.width = mc.height = 256; const mg = mc.getContext('2d'), grad = mg.createRadialGradient(90, 76, 8, 128, 128, 132); for (const [p, c] of [[0,'#fff6eb'],[0.45,'#b8afa6'],[0.85,'#514b46'],[1,'#272524']]) grad.addColorStop(p,c); mg.fillStyle = grad; mg.fillRect(0,0,256,256);
const clay = new THREE.MeshMatcapMaterial({ matcap: new THREE.CanvasTexture(mc), side: THREE.DoubleSide });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#33373e'); scene.overrideMaterial = clay;
const kept = new Set([f.skin.mesh, f.headM, f.hairM, f.clumpM, f.tieM, ...f.hands, ...f.thumbs, ...(f.openHands || []), ...f.parts.filter((p) => p.k === 'boot').map((p) => p.m), ...f.ropes.filter((r) => r.hair).map((r) => r.ra.mesh)]);
const vis = f.dress.children.map((m) => [m,m.visible]);
if (!ARGS.dressed) for (const m of f.dress.children) m.visible = m.visible && kept.has(m);
scene.add(f.dress); scene.updateMatrixWorld(true);
// Crown-to-sole is the same 350 pixels in every clay and source cell; hair stays above that crown.
f.headM.geometry.computeBoundingBox();
const crown=f.headM.geometry.boundingBox.clone().applyMatrix4(f.headM.matrixWorld).max.y,sole=Math.min(...f.parts.filter(p=>p.k==='boot').map(p=>new THREE.Box3().setFromObject(p.m).min.y));
const CW=260,CH=480,H=(crown-sole)*CH/350,y=(crown+sole)/2,cam=new THREE.OrthographicCamera(-H*CW/CH/2,H*CW/CH/2,H/2,-H/2,.01,100);
R.renderer.setSize(CW,CH,false);
for (let i=0;i<8;i++) {
 const a=P.yaw+i*Math.PI/4;cam.position.set(P.x+Math.sin(a)*14,y,P.z+Math.cos(a)*14);cam.lookAt(P.x,y,P.z);cam.updateMatrixWorld();R.renderer.setRenderTarget(null);R.renderer.render(scene,cam);
 const cv=document.createElement('canvas');cv.width=CW;cv.height=CH;const g=cv.getContext('2d');g.drawImage(gl,0,0,CW,CH);g.fillStyle='#fff';g.font='16px monospace';g.fillText(`${hero} ${i*45}° ${ARGS.body||'A'}`,10,23);cells.push(cv);
}
R.renderer.setSize(oldSize.x,oldSize.y,false);
f.group.add(f.dress); for (const [m,v] of vis) m.visible = v; solveRig = solve;
const up = new Image(), low = new Image(), ref = new Image(); up.src = `/dev/refs/bodies/2026-10-18_user_${hero}_head_and_upper_body_detail.webp`; low.src = `/dev/refs/bodies/2026-10-18_user_${hero}_lower_body_detail.webp`; ref.src = `/dev/refs/bodies/2026-10-18_user_${hero}_body_front-side-back.jpg`; await Promise.all([up.decode(),low.decode(),ref.decode()]);
const sheet=document.createElement('canvas');sheet.width=2620;sheet.height=1080;const g=sheet.getContext('2d');g.fillStyle='#22262b';g.fillRect(0,0,sheet.width,sheet.height);cells.forEach((c,i)=>g.drawImage(c,(i%4)*CW,Math.floor(i/4)*CH));
const crownPx=hero==='clyde'?112:128,solePx=hero==='clyde'?1265:1050,scale=350/(solePx-crownPx),boxes=hero==='clyde'?[[90,590],[865,1145],[1400,1920]]:[[100,570],[920,1095],[1430,1900]];
for(let row=0;row<2;row++)for(let i=0;i<3;i++){const [x0,x1]=boxes[i],w=(x1-x0)*scale;g.drawImage(ref,x0,crownPx,x1-x0,solePx-crownPx,1040+i*CW+(CW-w)/2,row*CH+65,w,350);g.fillStyle='#fff';g.font='16px monospace';g.fillText('Sheet '+['front','profile','back'][i],1050+i*CW,row*CH+23);}
const cropY=hero==='vee'?.30:.51,upH=up.height*(1-cropY)*800/up.width;g.drawImage(up,0,up.height*cropY,up.width,up.height*(1-cropY),1820,0,800,upH);g.drawImage(low,1820,upH,800,low.height*800/low.width);
g.fillStyle='#fff';g.font='20px monospace';g.fillText('350 px crown to sole in clay and source. Hair retained; horns excluded. Fixed rig, head and feet; B hips follow the current sheet fit.',20,1000);
g.fillText('Front/profile widths are compared as ratios of their own arm, leg or torso length. Detail panels govern surface planes.',20,1040);
const name = `body_clay_${hero}_${ARGS.name || 'sheet'}${ARGS.dressed ? '_dressed' : ''}`; await fetch('/shot?name='+name,{method:'POST',body:sheet.toDataURL('image/png')});
return { sheet:name, skinVertices:f.skin.b.n, errs:__errs.slice(0,3) };
