// FB-1054: three frames of real arcade combat, same pose/clock/world A beside B at 2, 5 and 10 m.
// Only the camera's distance changes; its play orientation, shoulder and FOV are kept. AI, guards, damage and cooldowns stay on.
const hero=ARGS.hero||'clyde',P=Player,out=[],gl=document.getElementById('gl'),cells=[],c=R.camera;
Variant.set('sheetShade','A');Variant.set('sheetBody','A');Settings.set('hero',hero);Game.start(1);P.setHero(hero,true);__run(2);
const mats=[P.fig.mHead,P.fig.mSkin,P.fig.mSuit],base=mats.map(m=>m.fragmentShader);mats.forEach((m,i)=>sheetWhiteMaterial(m,i===2));const white=mats.map(m=>m.fragmentShader);
const shade=(b)=>mats.forEach((m,i)=>{m.fragmentShader=(b?white:base)[i];m.needsUpdate=true;});shade(false);
let shots=0;
for(let i=0;i<900&&shots<3;i++){
 if(P.state==='dead')throw Error('hero died before three combat frames');
 const e=Enemies.list.find(e=>e.alive&&e.state!=='spawn');
 if(e){Cam.yaw=Math.atan2(P.x-e.x,P.z-e.z);P.faceTo(e.x,e.z);}
 if(shots<2&&i%45===0)Input.press(hero==='clyde'?'melee':'attack');
 if(i%64===31)Input.press('parry');
 if(shots===2&&i%90===0)Input.press('jump');
 if(shots<2&&hero==='clyde'&&i%45===15)Input.press('attack');
 if(hero==='clyde'&&P.gun.ammo===0)Input.press('reload');
 if(e&&Math.hypot(P.x-e.x,P.z-e.z)>2.5)hold('KeyW',true);else hold('KeyW',false);
 __run(1/60);
 if((!e&&shots<2)||i<[100,220,340][shots]||!(shots===2?!P.onGround:['attack','hurt','parry'].includes(P.state)))continue;
 Game.draw(0);const pos=c.position.clone(),q=c.quaternion.clone(),look=Cam.look.clone(),ray=pos.clone().sub(look).normalize(),frame={frame:i,state:P.state,hp:P.hp,enemyState:e?e.state:'between opponents',parries:Combat.stats.parries,distances:[]};
 const far=look.clone().addScaledVector(ray,10);if(World.rayFrac(look.x,look.y,look.z,far.x,far.y,far.z)<.999)continue;
 for(const d of [2,5,10])for(const b of [false,true]){
  shade(b);c.position.copy(look).addScaledVector(ray,d);c.quaternion.copy(q);c.updateMatrixWorld();Game.draw(0);
  const cv=document.createElement('canvas');cv.width=480;cv.height=270;const g=cv.getContext('2d');g.drawImage(gl,0,0,480,270);g.fillStyle='rgba(0,0,0,.85)';g.fillRect(0,0,480,26);g.fillStyle='#fff';g.font='15px monospace';g.fillText(`${hero} ${b?'B white':'A today'} ${d}m ${P.state} f${i}`,8,18);cells.push(cv);frame.distances.push({option:b?'B':'A',metres:d});
 }
 shade(false);c.position.copy(pos);c.quaternion.copy(q);c.updateMatrixWorld();out.push(frame);shots++;
}
hold('KeyW',false);if(shots!==3)throw Error('three combat frames missing: '+shots);
const sheet=document.createElement('canvas');sheet.width=2880;sheet.height=810;const g=sheet.getContext('2d');cells.forEach((cv,i)=>g.drawImage(cv,(i%6)*480,Math.floor(i/6)*270));await fetch('/shot?name=white_fight_'+hero,{method:'POST',body:sheet.toDataURL('image/png')});
return {hero,body:'Approved A',frames:out,errs:__errs.slice(0,3)};
