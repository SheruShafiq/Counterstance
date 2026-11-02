// Ordinary input and an active enemy after the sprint restoration; no frozen poses or invulnerability.
'use strict';
await import('/dev/eye.js');
Eye.take('hq_play',{hero:'vee',seed:3},(E,P)=>{
 Cam.yaw=Math.PI;Cam.pitch=.1;E.run(3.4);E.hold('KeyW');E.run(1.3);E.tap('ShiftLeft');E.run(1.3);E.hold('ShiftLeft');E.run(1.1);E.hold('ShiftLeft',false);E.run(.4);
 E.tap('Space');E.run(.6);E.hold('KeyW',false);E.run(1.3);E.click(0);E.run(.5);E.click(2);E.run(.4);
 place(-95,7,Math.PI);P.vx=P.vz=P.vy=0;P.hp=P.maxHp;PG.invulnerable=false;E.run(.8);E.foe('ronin',0,1.8,{attack:true,guard:false});E.run(4);
});
const F=Eye.takes.hq_play.frames,chosen=[192,265,330,450],hurt=F.find(f=>f.state==='hurt'),air=F.find(f=>f.f>460&&f.y>F[450].y+.2),attack=F.find(f=>f.state==='attack');
if(!hurt||!air||!attack)throw Error(`ordinary play missing: hurt ${!!hurt}, air ${!!air}, attack ${!!attack}`);
chosen.push(air.f,hurt.f+8,attack.f+12);chosen.sort((a,b)=>a-b);
const shot=await Eye.shots('hq_play',{frames:chosen,cams:['play','side','3q'],back:'silhouette',size:300,out:'hq_restored_ordinary_play'});
return {summary:Eye.summary('hq_play'),shot,hurtFrame:hurt.f,airFrame:air.f,attackFrame:attack.f,errs:__errs.slice(0,5)};
