// The redesigned movement family, actual input-driven poses in clay, then the live look. --arg name=after --arg look=1
const P=Player,hero='vee',tag=ARGS.name||'after',rows=[];window.__cells=[];
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;
const mc=document.createElement('canvas');mc.width=mc.height=256;const g=mc.getContext('2d'),gr=g.createRadialGradient(96,84,10,128,128,128);
for(const [p,c] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const fresh=(grip)=>{for(const k of ['KeyW','KeyS','KeyD','Space','Mouse0','Mouse2','ShiftLeft','KeyC'])hold(k,false);P.setHero(hero,true);place(-95,7,0);Cam.yaw=Math.PI;P.state='free';P.vx=P.vz=P.vy=0;__run(.6);if(hero==='vee'){P.vGrip=grip;P.vm.tr=null;P.vm.lastCut=P.time;P.vm.calm=0;}__run(.1);};
const shot=(label)=>{Game.draw(0);if(ARGS.look){const T=new V3(P.x,P.y+.95,P.z),c=R.camera,cp=c.position.clone(),cq=c.quaternion.clone();for(const [nm,a] of [['side',Math.PI/2],['front',.2],['play',null]]){if(a!==null){const y=P.yaw+a;c.position.set(T.x+Math.sin(y)*4.2,T.y+.12,T.z+Math.cos(y)*4.2);c.lookAt(T);c.updateMatrixWorld();}else{c.position.copy(cp);c.quaternion.copy(cq);c.updateMatrixWorld();}Game.draw(0);__cell(label+' '+nm,T.x,T.y,T.z,300);}return;}const f=P.fig,T=new V3(P.x,P.y+.95,P.z),parent=f.group.parent;scene.add(f.group);scene.updateMatrixWorld(true);R.renderer.setSize(480,480,false);
 for(const [name,a] of [['side',Math.PI/2],['front',.1],['back',2.7]]){const yaw=P.yaw+a;cam.position.set(T.x+Math.sin(yaw)*4.8,T.y+.1,T.z+Math.cos(yaw)*4.8);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(label+' '+name,8,20);__cells.push(c);}parent.add(f.group);R.renderer.setSize(size.x,size.y,false);};

const take=(label)=>{if(label==='dive'&&P.state!=='dive')throw Error('dive not reached');if(label==='slide exit'&&P.state==='slide')throw Error('slide did not exit');shot(label);rows.push({label,state:P.state,ground:P.onGround,grip:P.vGrip,v:Math.hypot(P.vx,P.vz),pose:poseArr(P.anim.pose),joints:Object.fromEntries(Object.entries(P.J).filter(([k,v])=>v.isVector3).map(([k,v])=>[k,v.toArray()]))});};
const page=async name=>{await __sheet('vee_poses_'+tag+'_'+name,3);};
try{
 for(const grip of [VG.SHEATH,VG.REV]){
  const nm=grip===VG.SHEATH?'sheathed':'drawn';
  fresh(grip);take('idle');P.walkToggle=true;hold('KeyW',true);__run(.8);take('walk');P.walkToggle=false;__run(.6);take('run');tap('ShiftLeft');__run(.04);take('dash');__run(.7);take('sprint');hold('ShiftLeft',true);__run(1.05);hold('ShiftLeft',false);__run(.3);take('rush');await page(nm+'_ground');
  fresh(grip);hold('KeyW',true);__run(.8);tap('Space');__run(.12);take('jump rise');__run(.24);take('jump apex');__run(.24);take('reach for roof');__run(.17);take('landing');
  fresh(grip);hold('KeyW',true);__run(.8);tap('KeyC');__run(.23);take('slide');hold('KeyC',false);for(let i=0;i<180&&P.state==='slide';i++)__run(1/60);__run(.1);take('slide exit');await page(nm+'_air_slide');
  fresh(grip);hold('Space',true);__run(1.25);take('jump charge');hold('Space',false);__run(.18);take('charged rise');__run(.1);take('charged flight');hold('KeyC',true);__run(.32);take('dive');__run(.55);take('dive follow');hold('KeyC',false);await page(nm+'_charge');
 }
 fresh(VG.REV);const e=Enemies.spawn('ronin',P.x,P.z+2,{spawn:'none'});P.hp=P.maxHp;PG.invulnerable=true;
 for(let i=0;i<600;i++){if(i%38===0)tap('Mouse0');if(e.state==='attack'&&e.attack&&e.attack.t>.15)tap('Mouse2');__run(1/60);if([45,90,150,230,320,400].includes(i))take('fight '+i);if(!e.alive)break;}await page('fight');e.alive=false;e.dispose();PG.invulnerable=false;
}finally{for(const k of ['KeyW','KeyS','KeyD','Space','Mouse0','Mouse2','ShiftLeft','KeyC'])hold(k,false);R.renderer.setSize(size.x,size.y,false);clay.matcap.dispose();clay.dispose();}
return {rows,errs:__errs.slice(0,3)};
