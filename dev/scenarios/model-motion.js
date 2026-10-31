// FB-1178: whole-character clay on actual input-driven poses, before the dark game look can hide a bend.
// --arg hero=clyde|vee --arg body=A|B; run, turn, rush, jump and fire, three sides of each frozen pose.
const hero=ARGS.hero||'clyde',P=Player,out=[];window.__cells=[];
Variant.set('sheetBody',ARGS.body||'B');Game.startPlayground(9);__run(.4);
for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;
P.setHero(hero,true);place(-95,7,0);P.vx=P.vy=P.vz=0;P.state='free';Cam.yaw=Math.PI;__run(.7);
const mc=document.createElement('canvas');mc.width=mc.height=256;const g=mc.getContext('2d'),gr=g.createRadialGradient(96,84,10,128,128,128);
for(const [p,c] of [[0,'#f4ece2'],[.45,'#b9aea4'],[.85,'#5d5650'],[1,'#2a2622']])gr.addColorStop(p,c);g.fillStyle=gr;g.fillRect(0,0,256,256);
const clay=new THREE.MeshMatcapMaterial({matcap:new THREE.CanvasTexture(mc),side:THREE.DoubleSide}),scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.01,100),size=R.renderer.getSize(new THREE.Vector2());
scene.background=new THREE.Color('#33373e');scene.overrideMaterial=clay;
const shot=(tag)=>{
 Game.draw(0);const f=P.fig,J=P.J,T=new V3(P.x,P.y+.95,P.z),pose=JSON.stringify(J),time=Time.real;
 for(const a of [f.skin.pos,f.skin.nor,f.trousers.pos,f.trousers.nor])for(const x of a)if(!Number.isFinite(x))throw Error('nonfinite skin: '+tag);
 const parent=f.dress.parent;scene.add(f.dress);R.renderer.setSize(480,480,false);scene.updateMatrixWorld(true);
 for(const [name,angle] of [['front',.15],['profile',Math.PI/2],['back quarter',2.5]]){const yaw=P.yaw+angle;cam.position.set(T.x+Math.sin(yaw)*4.0,T.y+.04,T.z+Math.cos(yaw)*4.0);cam.lookAt(T);cam.updateMatrixWorld();R.renderer.render(scene,cam);const cv=document.createElement('canvas');cv.width=cv.height=300;const g=cv.getContext('2d');g.drawImage(R.renderer.domElement,0,0,300,300);g.fillStyle='#fff';g.font='12px monospace';g.fillText(tag+' '+name,10,22);__cells.push(cv);}
 parent.add(f.dress);R.renderer.setSize(size.x,size.y,false);
 if(JSON.stringify(J)!==pose||Time.real!==time)throw Error('pose moved during clay capture');
 out.push({garment:f.trousers.audit,tag,state:P.state,ground:P.onGround,speed:Math.hypot(P.vx,P.vz),chestYaw:P.anim.pose.cYaw,lean:P.anim.pose.lean,samePose:true});
};
try{
 shot('idle');hold('KeyW',true);__run(.7);shot('run');hold('KeyW',false);hold('KeyD',true);__run(.12);shot('turn early');__run(.18);shot('turn late');hold('KeyD',false);
 hold('KeyW',true);__run(.4);tap('ShiftLeft');__run(.16);shot('rush');hold('KeyW',false);tap('Space');__run(.22);shot('jump');__run(2.2);shot('land');
 tap('Mouse0');__run(.07);shot('fire');
 P.hp=P.maxHp;P.iframes=0;const hp=P.hp,e=Enemies.spawn('ronin',P.x+1.2,P.z,{spawn:'none'});let hit=false;for(let i=0;i<600&&!hit;i++){__run(1/60);hit=P.hp<hp;}if(!hit)throw Error(hero+' AI did not hit');shot('AI hit');e.alive=false;e.dispose();
}finally{for(const k of ['KeyW','KeyD','ShiftLeft','Space','Mouse0'])hold(k,false);R.renderer.setSize(size.x,size.y,false);clay.matcap.dispose();clay.dispose();}
await __sheet('model_motion_'+hero+'_'+(ARGS.body||'B'),3);return {frames:out,errs:__errs.slice(0,3)};
