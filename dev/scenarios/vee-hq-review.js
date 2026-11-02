// The harness is deliberately explicit about frozen clip poses versus input-driven takes.
'use strict';
const variant=ARGS.variant||'live',pictures=[],rows=[],P=Player;
const keep=(grip)=>{const m=VeeMove.st(P);P.vGrip=grip;m.tr=null;m.calm=grip===VG.SHEATH?99:0;m.lastCut=P.time-2;};
for(const [gripName,grip] of [['sheathed',VG.SHEATH],['drawn',VG.REV]]){
 const name=`hq_${variant}_${gripName}`;
 Eye.take(name,{hero:'vee',seed:3},(E,P)=>{
  Cam.yaw=Math.PI;Cam.pitch=.1;
  const step=n=>{for(let i=0;i<n;i++){keep(grip);E.run(1/60);}};
  E.hold('KeyW');step(78);E.tap('ShiftLeft');step(78);E.hold('ShiftLeft');step(66);E.hold('ShiftLeft',false);step(54);E.hold('KeyW',false);
 });
 const frames=Eye.takes[name].frames;
 rows.push({name,kind:'input-driven',samples:frames.filter(f=>f.f>=130).map(f=>({frame:f.f,state:f.state,v:Math.hypot(f.vx,f.vz),position:[f.x,f.y,f.z],pose:f.pose,j:f.j}))});
 for(const [state,from,to] of [['sprint',133,157],['rush',249,273]]){
  pictures.push((await Eye.chrono(name,{from,to,every:4,cam:'side',back:'silhouette',follow:false,trace:['haR','haL','ftR','ftL'],size:800,out:`hq_${variant}_${gripName}_${state}_side`})).picture);
  // Actual moving play camera: a contact strip plus a long exposure. Eye.chrono's fixed camera assumes an orbit.
  const indices=Array.from({length:7},(_,i)=>from+i*4),strip=document.createElement('canvas'),ghost=document.createElement('canvas');strip.width=7*260;strip.height=300;ghost.width=ghost.height=520;
  const sg=strip.getContext('2d'),gg=ghost.getContext('2d');sg.fillStyle=gg.fillStyle='#000';sg.fillRect(0,0,strip.width,strip.height);gg.fillRect(0,0,520,520);
  Eye.visit(name,indices,f=>{const image=Eye.grab(true),fr=frames[f],pt=Eye.px(new THREE.Vector3(...fr.j.hip)),crop=Eye.crop(image,[pt[0]-260,pt[1]-322.4,pt[0]+260,pt[1]+197.6],520),i=indices.indexOf(f);sg.drawImage(crop,i*260,40,260,260);sg.fillStyle='#fff';sg.font='16px monospace';sg.fillText(`f${f} ${(f/60).toFixed(3)}s`,i*260+8,25);gg.globalCompositeOperation='lighten';gg.drawImage(crop,0,0);});
  pictures.push(await Eye.save(strip,`hq_${variant}_${gripName}_${state}_play_strip`));pictures.push(await Eye.save(ghost,`hq_${variant}_${gripName}_${state}_play`));
  pictures.push((await Eye.shots(name,{frames:[from,from+8,from+16],cams:['play','side'],back:'grey',size:360,out:`hq_${variant}_${gripName}_${state}_frames`})).picture);
 }
}
Eye.cur=null;for(const key of ['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','KeyC','Mouse0','Mouse2'])hold(key,false);
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;P.setHero('vee',true);place(-95,7,0);__run(.3);
const mc=document.createElement('canvas');mc.width=mc.height=256;const ctx=mc.getContext('2d'),gradient=ctx.createRadialGradient(96,84,10,128,128,128);
for(const [at,color] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gradient.addColorStop(at,color);ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const shot=label=>{
 Game.draw(0);const f=P.fig,T=new THREE.Vector3(P.x,P.y+.95,P.z),parent=f.group.parent;scene.add(f.group);scene.updateMatrixWorld(true);R.renderer.setSize(480,480,false);
 for(const [name,a] of [['front',0],['side',Math.PI/2],['3/4',Math.PI/4]]){const yaw=P.yaw+a;cam.position.set(T.x+Math.sin(yaw)*5.2,T.y+.1,T.z+Math.cos(yaw)*5.2);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(`${label} ${name}`,8,20);__cells.push(c);}parent.add(f.group);R.renderer.setSize(size.x,size.y,false);
};
const save=async name=>{await __sheet(`hq_${variant}_${name}`,3);pictures.push(`dev/shots/hq_${variant}_${name}.png`);};
const originalSolve=solveRig;let fixed=null;
solveRig=(e,J)=>{if(e===P&&fixed)copyPose(fixed,e.anim.pose);return originalSolve(e,J);};
try{
 for(const name of ['vImpale','airRise','vAirKnife','vAirSplit','vAirSend']){
  window.__cells=[];const clip=A[name],contact=strikeT(clip),times=[clip.keys[0].t,contact,Math.min(clip.dur*.7,contact+.13)];
  for(const t of times){fixed=Animator.evalClip(clip,t,A.STANCE,basePose());keep(VG.FWD);__run(.2);shot(`${name} ${t.toFixed(3)}s`);rows.push({name,kind:'frozen authored pose',t,pose:poseArr(P.anim.pose)});}await save(name);
 }
 fixed=null;window.__cells=[];P.setHero('vee',true);place(-95,7,0);keep(VG.SHEATH);__run(.6);VeeMove.startAct(P,P.vm,'hair');
 for(let frame=1;frame<=180;frame++){keep(VG.SHEATH);__run(1/60);if([18,54,96,174].includes(frame)){if(P.vm.act?.k!=='hair')throw Error('hair idle ended before its sample');shot(`hair ${(frame/60).toFixed(2)}s`);rows.push({name:'hair',kind:'live idle act',frame,u:P.vm.act.u,pose:poseArr(P.anim.pose)});}}await save('hair');
}finally{solveRig=originalSolve;R.renderer.setSize(size.x,size.y,false);clay.matcap.dispose();clay.dispose();}
return {pictures,rows,errs:__errs.slice(0,5)};
