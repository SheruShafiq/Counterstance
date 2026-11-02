// Vee's stop in real play: fixed-input phase sweeps, the actual feet and clay from three sides.
// --arg name=before|after --arg hero=clyde (shared-foot refactor control) --arg pictures=0
const P=Player,hero=ARGS.hero||'vee',tag=ARGS.name||'review',rows=[],frames=[];window.__cells=[];
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;
const mc=document.createElement('canvas');mc.width=mc.height=256;const g=mc.getContext('2d'),gr=g.createRadialGradient(96,84,10,128,128,128);
for(const [p,c] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const fresh=(grip)=>{for(const k of ['KeyW','KeyS','KeyD','Space','Mouse0','Mouse2','ShiftLeft','KeyC'])hold(k,false);P.setHero(hero,true);place(-95,7,0);Cam.yaw=Math.PI;P.state='free';P.vx=P.vz=P.vy=0;__run(.6);if(hero==='vee'){P.vGrip=grip;P.vm.tr=null;P.vm.lastCut=P.time;P.vm.calm=0;}__run(.1);};
const shot=(label)=>{Game.draw(0);const f=P.fig,T=new V3(P.x,P.y+.95,P.z),parent=f.dress.parent;scene.add(f.dress);scene.updateMatrixWorld(true);R.renderer.setSize(480,480,false);
 for(const [name,a] of [['side',Math.PI/2],['front',.1],['back',2.7]]){const yaw=P.yaw+a;cam.position.set(T.x+Math.sin(yaw)*4.4,T.y+.1,T.z+Math.cos(yaw)*4.4);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(label+' '+name,8,20);__cells.push(c);}parent.add(f.dress);R.renderer.setSize(size.x,size.y,false);};
try{
 for(const grip of hero==='vee'?[VG.SHEATH,VG.REV]:[0])for(const run of [1.05,1.12,1.19,1.26]){
  fresh(grip);hold('KeyW',true);__run(run);hold('KeyW',false);const last=[P.J.ftR.clone(),P.J.ftL.clone()],slip=[0,0];let peak=0,lowFrames=0,steps=0,prev=null;const trace=[];
  for(let i=0;i<54;i++){__run(1/60);const feet=[P.J.ftR,P.J.ftL],v=Math.hypot(P.vx,P.vz),s=P.vm&&P.vm.settle,rec={t:(i+1)/60,v,root:[P.x,P.y,P.z],pose:poseArr(P.anim.pose),feet:feet.map(f=>f.toArray()),active:!!(s&&s.active),step:s?s.feet.map(f=>!!f.step):[]};trace.push(rec);
   if(v<.8){lowFrames++;for(let k=0;k<2;k++){if(feet[k].y-P.y<.025&&last[k].y-P.y<.025){const d=Math.hypot(feet[k].x-last[k].x,feet[k].z-last[k].z);slip[k]+=d;peak=Math.max(peak,d);}}}
   if(prev&&rec.step.some((x,k)=>x&&!prev[k]))steps++;prev=rec.step;feet.forEach((f,k)=>last[k].copy(f));
   if(ARGS.pictures!==0&&run===1.12&&[0,3,7,12,20,32].includes(i))shot((grip===1?'sheathed':'drawn')+' '+Math.round((i+1)*1000/60)+' ms');
  }
  rows.push({grip,run,slipCm:slip.map(x=>x*100),peakSlipCm:peak*100,steps,lowFrames});frames.push({grip,run,trace});
 }
 if(ARGS.pictures!==0)await __sheet('vee_settle_'+hero+'_'+tag,3);
}finally{hold('KeyW',false);R.renderer.setSize(size.x,size.y,false);clay.matcap.dispose();clay.dispose();}
return {rows,frames,errs:__errs.slice(0,3)};
