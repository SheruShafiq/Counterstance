// Authored Vee cuts at wind-up, contact and carry-through; clay from three angles before ordinary-play review.
const P=Player,hero='vee',tag=ARGS.name||'after',rows=[];window.__cells=[];
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;P.setHero('vee',true);place(-95,7,0);P.vGrip=VG.FWD;__run(.2);
const mc=document.createElement('canvas');mc.width=mc.height=256;const g=mc.getContext('2d'),gr=g.createRadialGradient(96,84,10,128,128,128);
for(const [p,c] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const shot=(label)=>{Game.draw(0);if(ARGS.look){const T=new V3(P.x,P.y+.95,P.z),c=R.camera;for(const [nm,a] of [['side',Math.PI/2],['front',.2],['play',null]]){if(a!==null){const y=P.yaw+a;c.position.set(T.x+Math.sin(y)*4.2,T.y+.12,T.z+Math.cos(y)*4.2);c.lookAt(T);c.updateMatrixWorld();}Game.draw(0);__cell(label+' '+nm,T.x,T.y,T.z,300);}return;}const f=P.fig,T=new V3(P.x,P.y+.95,P.z),parent=f.group.parent;scene.add(f.group);scene.updateMatrixWorld(true);R.renderer.setSize(480,480,false);
 for(const [name,a] of [['side',Math.PI/2],['front',.1],['back',2.7]]){const yaw=P.yaw+a;cam.position.set(T.x+Math.sin(yaw)*4.8,T.y+.1,T.z+Math.cos(yaw)*4.8);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(label+' '+name,8,20);__cells.push(c);}parent.add(f.group);R.renderer.setSize(size.x,size.y,false);};


const orig=solveRig;let fixed=null;
solveRig=(e,J)=>{if(e===P&&fixed)copyPose(fixed,e.anim.pose);return orig(e,J);};
try{
 for(const name of String(ARGS.clips||'slash1,slash2,vKnife,vThrustLong,vWheelLong,fallCut,vPause,vImpale,riseCut,airRise,vAirKnife,vAirSplit,vAirSend').split(',')){
  const c=A[name],ct=strikeT(c),times=[c.keys[0].t,ct,Math.min(c.dur*.7,ct+.13)];
  for(let i=0;i<times.length;i++){fixed=Animator.evalClip(c,times[i],A.STANCE,basePose());P.vGrip=VG.FWD;P.vm.tr=null;P.vm.lastCut=P.time;__run(.2);shot(name+' '+['load','contact','follow'][i]);rows.push({name,t:times[i],pose:poseArr(P.anim.pose),joints:Object.fromEntries(Object.entries(P.J).filter(([k,v])=>v.isVector3).map(([k,v])=>[k,v.toArray()]))});}
  await __sheet('vee_combat_'+tag+'_'+name,3);
 }
}finally{solveRig=orig;R.renderer.setSize(size.x,size.y,false);clay.matcap.dispose();clay.dispose();}
return {rows,errs:__errs.slice(0,3)};
