// Vee's real rush: open left hand with the blade drawn, grips closed sheathed; local/remote share the same state rule.
const P = Player, out = {}, c = R.camera;
Game.startPlayground(9); __run(0.4); Enemies.list.forEach((e) => e.alive = false); Enemies.list.length = 0; P.setHero('vee', true); window.__cells = [];
const keep = (g) => { const m=VeeMove.st(P); P.vGrip=g;m.tr=null;m.calm=g===VG.SHEATH?99:0;m.lastCut=P.time-2; };
const step=(s,g)=>{for(let i=0;i<Math.round(s*60);i++){keep(g);__run(1/60);}};
for(const [name,g] of [['sheathed',VG.SHEATH],['drawn',VG.REV]]){
  hold('KeyW',false);hold('ShiftLeft',false);place(-95,7,0);P.vx=P.vz=P.vy=0;P.state='free';Cam.yaw=Math.PI;step(0.5,g);
  hold('KeyW',true);step(1.3,g);tap('ShiftLeft');step(1.3,g);hold('ShiftLeft',true);step(1.1,g);hold('ShiftLeft',false);step(0.3,g);Game.draw(0);
  const f=P.fig, open=f.openHands[1].visible, right=f.openHands[0].visible, speed=Math.hypot(P.vx,P.vz);
  if(open!==(g===VG.REV)||right||speed<MV.SPRINT+1)throw Error(name+' incorrect hand or rush');
  const remote={net:{st:P.state,vg:P.vGrip,og:P.onGround,vx:P.vx,vz:P.vz},anim:{pose:P.anim.pose}};
  if(veeRushHand(remote,1)!==open)throw Error('partner differs');
  const H=P.J.haL, T=new THREE.Vector3().copy(H).addScaledVector(new THREE.Vector3().subVectors(H,P.J.elL).normalize(),0.07);
  for(const [view,a] of [['front',0],['three-quarter',-0.7],['profile',-Math.PI/2]]){
    const yaw=P.yaw+a;c.position.set(T.x+Math.sin(yaw)*0.7,T.y+0.05,T.z+Math.cos(yaw)*0.7);c.lookAt(T);c.updateMatrixWorld();Game.draw(0);__cell(name+' '+view+' hand 0.7m',T.x,T.y,T.z,330);
  }
  out[name]={speed,open,right,curl:f.handC[1],scale:f.openHands[1].scale.y};
  if(g===VG.REV){ for(const [tag,changes] of [['sword grip',{vg:VG.SHEATH}],['cut',{st:'attack'}],['air',{og:0}],['sprint',{vx:0,vz:MV.SPRINT}]]){const e={net:{...remote.net,...changes},anim:remote.anim};if(veeRushHand(e,1))throw Error('open in '+tag);} }
}
hold('KeyW',false);await __sheet('vee_rush_hands',3);return {out,errs:__errs.slice(0,3)};
