// CS-227, step 1 (the seats): three games over real links on this machine (WebRTC, no STUN): the host, its partner (seat 1, net.js's
// link) and a third player on a seat (js/seats.js). Each must see the other two where they stand, the same enemies, the third's hero,
// and the seat's body gone on all sides when it leaves. Prints one JSON line; exits 1 on a failed step.
import {open} from './headless.mjs';
const P=[await open(),await open(),await open()],[H,G1,G2]=P;
const steps={},near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.6;
try{
 for(const h of P)await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host()),answer=await G1.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H,G1].map(h=>h.page.waitForFunction(()=>Net.connected)));
 await H.page.evaluate(()=>Game.start(3));await G1.page.waitForFunction(()=>Game.mode==='arcade');
 const seatOffer=await H.page.evaluate(()=>{Seats.force=true;return Seats.host();}),seatAnswer=await G2.page.evaluate(c=>Net.join(c),seatOffer);
 await H.page.evaluate(c=>Seats.accept(c),seatAnswer);
 await G2.page.waitForFunction(()=>Net.connected&&Game.mode==='arcade',null,{timeout:20000});steps.thirdJoined=true;
 await G2.page.evaluate(()=>Player.setHero('clyde'));await G2.page.evaluate(()=>Net.send('ev',{t:'hero',h:'clyde'}));
 const spots=[[-14,0],[14,6],[0,-18]];
 for(let i=0;i<3;i++)await P[i].page.evaluate(([x,z])=>{Player.x=x;Player.z=z;Player.vx=Player.vz=0;},spots[i]);
 // each sees the other two where they really are: the host its partner and seat 2; the partner the host and seat 2; the third the host and seat 1
 const view=async()=>{await Promise.all(P.map(p=>p.page.evaluate(()=>{for(let i=0;i<6;i++)__run(1/60);})));await new Promise(r=>setTimeout(r,150));await Promise.all(P.map(p=>p.page.evaluate(()=>__run(0.1))));
  const v=await Promise.all(P.map(p=>p.page.evaluate(()=>{for(const q of [Player])q.vx=q.vz=0;const f=(s)=>{const o=Seats.figs.get(s);return o&&o.visible&&o.net?[o.x,o.z]:null;};return {me:[Player.x,Player.z],p:Partner.net?[Partner.x,Partner.z]:null,s1:f(1),s2:f(2)};})));return v;};
 const okView=(v)=>v[1].p&&near(v[1].p,v[0].me)&&v[0].p&&near(v[0].p,v[1].me)&&v[0].s2&&near(v[0].s2,v[2].me)&&v[1].s2&&near(v[1].s2,v[2].me)&&v[2].p&&near(v[2].p,v[0].me)&&v[2].s1&&near(v[2].s1,v[1].me);
 let v;for(let i=0;i<20&&!(v&&okView(v));i++)v=await view();
 steps.eachSeesTheOtherTwo=okView(v);if(!steps.eachSeesTheOtherTwo)console.error(JSON.stringify(v));
 const seen=async(h,fn)=>{for(let i=0;i<40;i++){if(await h.page.evaluate(fn).catch(()=>false))return true;await view();}return false;};
 steps.thirdIsClyde=await seen(G1,()=>Seats.figs.get(2)&&Seats.figs.get(2).hero==='clyde')&&await seen(H,()=>Seats.figs.get(2).hero==='clyde');
 await H.page.evaluate(()=>__run(3));
 const ids=async(h)=>h.page.evaluate(()=>JSON.stringify((Net.role==='host'?Enemies.list.filter(e=>e.alive&&e.netId).map(e=>e.netId):[...Net.remote.keys()]).sort((a,b)=>a-b)));
 const want=await ids(H);steps.sameEnemies=JSON.parse(want).length>0&&await seen(G2,new Function(`return JSON.stringify([...Net.remote.keys()].sort((a,b)=>a-b))===${JSON.stringify(want)}`))&&await seen(G1,new Function(`return JSON.stringify([...Net.remote.keys()].sort((a,b)=>a-b))===${JSON.stringify(want)}`));
 await G2.page.evaluate(()=>Net.leave(true));
 steps.leftEverywhere=await seen(H,()=>!Seats.n&&!Seats.figs.get(2).visible)&&await seen(G1,()=>!Seats.figs.get(2).visible);
 steps.pairStillLinked=await H.page.evaluate(()=>Net.connected)&&await G1.page.evaluate(()=>Net.connected);
 const errors=await Promise.all(P.map(h=>h.page.evaluate(()=>__errs)));
 console.log(JSON.stringify({...steps,errors}));
 if(Object.values(steps).some(v=>!v)||errors.some(e=>e&&e.length))process.exitCode=1;
}finally{for(const h of P)await h.close();}
