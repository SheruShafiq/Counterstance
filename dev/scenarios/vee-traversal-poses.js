// The redesigned movement family, actual input-driven poses in clay, then the live look. --arg name=after --arg look=1
const P=Player,hero='vee',tag=ARGS.name||'after',rows=[];window.__cells=[];
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;
const mc=document.createElement('canvas');mc.width=mc.height=256;const g=mc.getContext('2d'),gr=g.createRadialGradient(96,84,10,128,128,128);
for(const [p,c] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const fresh=(grip)=>{for(const k of ['KeyW','KeyS','KeyD','Space','Mouse0','Mouse2','ShiftLeft','KeyC'])hold(k,false);P.setHero(hero,true);place(-95,7,0);Cam.yaw=Math.PI;P.state='free';P.vx=P.vz=P.vy=0;__run(.6);if(hero==='vee'){P.vGrip=grip;P.vm.tr=null;P.vm.lastCut=P.time;P.vm.calm=0;}__run(.1);};
const shot=(label)=>{Game.draw(0);if(ARGS.look){const T=new V3(P.x,P.y+.95,P.z),c=R.camera,cp=c.position.clone(),cq=c.quaternion.clone();for(const [nm,a] of [['side',Math.PI/2],['front',.2],['play',null]]){if(a!==null){const y=P.yaw+a;c.position.set(T.x+Math.sin(y)*4.2,T.y+.12,T.z+Math.cos(y)*4.2);c.lookAt(T);c.updateMatrixWorld();}else{c.position.copy(cp);c.quaternion.copy(cq);c.updateMatrixWorld();}Game.draw(0);__cell(label+' '+nm,T.x,T.y,T.z,300);}return;}const f=P.fig,T=new V3(P.x,P.y+.95,P.z),parent=f.group.parent;scene.add(f.group);scene.updateMatrixWorld(true);R.renderer.setSize(480,480,false);
 for(const [name,a] of [['side',Math.PI/2],['front',.1],['back',2.7]]){const yaw=P.yaw+a;cam.position.set(T.x+Math.sin(yaw)*4.8,T.y+.1,T.z+Math.cos(yaw)*4.8);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const c=document.createElement('canvas');c.width=c.height=300;const g=c.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(label+' '+name,8,20);__cells.push(c);}parent.add(f.group);R.renderer.setSize(size.x,size.y,false);};

// Real Long Streets input: the rope is aimed by the camera, never assigned an anchor.
Campaign.start(null,'approach');Campaign.explore=true;__run(.3);P.setHero('vee',true);place(3,100,0);__run(.2);
hold('KeyW',true);__run(.6);hold('KeyX',true);__run(1/60);hold('KeyX',false);
let caught=0,peak=0;for(let i=0;i<84;i++){__run(1/60);peak=Math.max(peak,Math.hypot(P.vx,P.vy,P.vz));if(P.state==='grapple'&&++caught===8){shot('grapple pull');rows.push({state:P.state,t:P.stateT,pose:poseArr(P.anim.pose)});}}
hold('KeyW',false);if(!caught)throw Error('grapple never caught');await __sheet('vee_traversal_'+tag,3);
Game.startPlayground(4);__run(.6);P.setHero('vee',true);place(-5,-36,0);Cam.yaw=0;hold('KeyW',true);__run(.2);tap('Space');__run(.1);for(let i=0;i<60&&!P.wall;i++)__run(1/60);hold('Space',true);let climbing=0;
for(let i=0;i<120;i++){__run(1/60);if(P.state==='climb'&&++climbing===10){shot('climb');rows.push({state:P.state,t:P.stateT,pose:poseArr(P.anim.pose)});}}
hold('Space',false);hold('KeyW',false);if(!climbing)throw Error('climb never caught');await __sheet('vee_climb_'+tag,3);
clay.matcap.dispose();clay.dispose();return {caught,climbing,peak,rows,errs:__errs.slice(0,3)};
