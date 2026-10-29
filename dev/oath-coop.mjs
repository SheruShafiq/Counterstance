// The oath over a real link (oath.js; HQ, 2026-10-26): the guest goes down beside the host; a blow at the host that passes the guest's body
// is parried by it (the host's machine judges its own hero's blows), the host unharmed; the guest's screen raises its own lying body's arm
// ('oath'); with both standing, nothing.
import {open} from './headless.mjs';
const at=process.env.PUBLIC?'/?public':'/',H=await open({path:at}),G=await open({path:at}); // (PUBLIC=1: DEV_HOST off, as production: FB-1156)
const fail=(m)=>{throw new Error(m);};
// a wait that runs both worlds a frame at a time (the link's messages are read in the frame)
const until=async(fn,what,n=300)=>{for(let i=0;i<n;i++){await G.page.evaluate(()=>__run(1/60));if(await H.page.evaluate(`(()=>{__run(1/60);return (${fn})();})()`))return;}fail('timed out: '+what);};
try{
 for(const h of [H,G])await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];Settings.set('oath',true);});
 const offer=await H.page.evaluate(()=>Net.host());const answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H.page.waitForFunction(()=>Net.connected),G.page.waitForFunction(()=>Net.connected)]);
 await H.page.evaluate(()=>{Game.startPlayground(9);__run(.3);place(-95,7,0);Player.yaw=0;});await G.page.waitForFunction(()=>Game.mode==='playground');
 await G.page.evaluate(()=>{Game.startPlayground(9);__run(.3);place(-94.05,7.35,0);Player.yaw=Math.PI/2;__run(.1);});
 await until(()=>Partner.here&&Math.hypot(Partner.x+94.05,Partner.z-7.35)<0.3,'the guest beside the host');
 // both standing: a blow at the host is the host's to answer
 const standing=await H.page.evaluate(()=>{for(const q of Enemies.list)q.alive=false;const e=Enemies.spawn('ronin',Player.x+.4,Player.z+2.3,{spawn:'drop'});__run(.8);e.state='idle';e.cooldown=99;window.__e=e;const n=Oath.count;Combat.strike({src:e,kind:'melee',weight:'light',dmg:1,x:Player.x,y:Player.y+1.2,z:Player.z,fx:e.x,fy:Player.y+1.3,fz:e.z});__run(.6);return Oath.count-n;});
 if(standing!==0)fail('the oath parried with both standing');
 // the guest goes down beside the host
 await G.page.evaluate(()=>{Player.hp=0;Player.die();for(let i=0;i<50;i++)__run(1/60);});
 await until(()=>Partner.state==='dead','the guest down on the host\'s screen');
 await until(()=>{const L=Oath.bodies.get(Partner);return !!L&&L.u>=0.6;},'the body lying',120);
 const down=await H.page.evaluate(()=>{const L=Oath.bodies.get(Partner);return L?L.u:-1;});if(!(down>=0.6))fail(`the guest's body did not lie down on the host's screen (${down})`);
 const r=await H.page.evaluate(()=>{const e=window.__e;place(-95,7,0);Player.yaw=0;e.x=Player.x+.4;e.z=Player.z+2.3;e.state='idle';e.cooldown=99;__run(1/60);const hp=Player.hp,n=Oath.count,res=Combat.strike({src:e,kind:'melee',weight:'medium',dmg:12,x:Player.x,y:Player.y+1.2,z:Player.z,fx:e.x,fy:Player.y+1.3,fz:e.z});__run(.3);return {res,parried:Oath.count-n,hurt:hp-Player.hp};});
 if(r.res!=='parry'||r.parried!==1){const dbg=await H.page.evaluate(()=>{const L=Oath.bodies.get(Partner),e=window.__e;return {on:Oath.on,body:Oath.body()===Partner,u:L&&L.u,P:[Player.x,Player.y,Player.z],B:[Partner.x,Partner.z],sh:L&&[L.W.shR.x,L.W.shR.y,L.W.shR.z],e:[e.x,e.z,e.alive],st:Player.state};});fail(`the body did not parry (${JSON.stringify(r)} ${JSON.stringify(dbg)})`);}if(r.hurt>0)fail(`the host took ${r.hurt}`);
 for(let i=0;i<60&&!(await G.page.evaluate(()=>{__run(1/60);const L=Oath.bodies.get(Player);return !!(L&&L.arm);}));i++);
 if(!(await G.page.evaluate(()=>{const L=Oath.bodies.get(Player);return !!(L&&L.arm);})))fail('the guest\'s own body did not raise its arm');
 const arm=await G.page.evaluate(()=>{const L=Oath.bodies.get(Player);return {u:+L.u.toFixed(2),reach:L.reach??null};});
 console.log(JSON.stringify({bothStandingNone:true,guestLiesOnHostScreen:true,bodyParriedForHost:true,hostUnharmed:true,guestArmRaisedOnOwnScreen:arm.u>=0.6,errors:await Promise.all([H,G].map(h=>h.page.evaluate(()=>__errs)))}));
}finally{await H.close();await G.close();}
