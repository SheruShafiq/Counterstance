// CS-227, step 1 (the seats): three games over real links on this machine (WebRTC, no STUN): the host, its partner (seat 1, net.js's
// link) and a third player on a seat (js/seats.js). Each must see the other two where they stand, the same enemies, the third's hero,
// and the seat's body gone on all sides when it leaves. Step 2: a seat's effects reach the others through the relay; poses arrive whole. Step 2b: a far seat's effects culled. Step 3: blows at
// a seat parried and landed there, enemies going for it, its cut landing, its revive of the partner, the run living while it stands; shots at it real
// on its machine; V switching it in place; the waves past two. Prints one JSON line; exits 1 on a failed step.
import {open} from './headless.mjs';
const P=[await open(),await open(),await open()],[H,G1,G2]=P;
const steps={},near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.6;
try{
 for(const h of P)await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host()),answer=await G1.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H,G1].map(h=>h.page.waitForFunction(()=>Net.connected)));
 await H.page.evaluate(()=>Game.start(3));await G1.page.waitForFunction(()=>Game.mode==='arcade');
 // the lobby, by its buttons: Settings → Arcade for six (in memory only), the host's "Open a seat" in the co-op panel, the third's "Join with a code"
 steps.settingsRow=await H.page.evaluate(()=>{const b=document.getElementById('s-arcade6');return !!b&&Settings.get('arcade6')===true;}); // (on by default since 2026-10-29, FB-1154)
 await H.page.evaluate(()=>{Settings.v.arcade6=true;CoopUI.open();document.getElementById('co-seat-code').open=true;CoopUI.refresh();document.getElementById('co-seat-open').click();});
 await H.page.waitForFunction(()=>document.getElementById('co-seat-offer').value.length>20,null,{timeout:20000});
 const seatOffer=await H.page.evaluate(()=>document.getElementById('co-seat-offer').value);
 await G2.page.evaluate((c)=>{CoopUI.open();document.getElementById('co-join').click();document.getElementById('co-offer-in').value=c;document.getElementById('co-reply').click();},seatOffer);
 await G2.page.waitForFunction(()=>document.getElementById('co-answer').value.length>20,null,{timeout:20000});
 const seatAnswer=await G2.page.evaluate(()=>document.getElementById('co-answer').value);
 await H.page.evaluate((c)=>{document.getElementById('co-seat-answer').value=c;document.getElementById('co-seat-go').click();},seatAnswer);
 await G2.page.waitForFunction(()=>Net.connected&&Game.mode==='arcade',null,{timeout:20000});steps.thirdJoined=true;
 steps.lobbyListsTheSeat=await H.page.evaluate(()=>{CoopUI.refresh();return /Seated: 1 .* · 2 .* · 3 /.test(document.getElementById('co-seat-list').textContent);});
 for(const h of [H,G2])await h.page.evaluate(()=>CoopUI.close());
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
 // step 2: the third's effect reaches both others through the relay, by its body; poses arrive whole through the 16-bit wire
 for(const h of [H,G1])await h.page.evaluate(()=>{window.__seat3=0;const o=FX.text;FX.text=function(...a){if(Net.replaying&&a[3]==='SEAT3'&&Net.from&&Net.from.seat===2)__seat3++;return o.apply(this,a);};});
 await G2.page.evaluate(()=>FX.text(Player.x,Player.y+2,Player.z,'SEAT3',{life:0.5}));
 steps.seatEffectRelayed=await seen(H,()=>__seat3>0)&&await seen(G1,()=>__seat3>0);
 // step 2b: far from the partner (past 30 m), the third's effects stop at the host and don't reach the partner
 await G2.page.evaluate(()=>{Player.x=40;Player.z=-30;Player.vx=Player.vz=0;});await G1.page.evaluate(()=>{Player.x=-30;Player.z=10;Player.vx=Player.vz=0;});
 for(let i=0;i<4;i++)await view();
 for(const h of [H,G1])await h.page.evaluate(()=>{__seat3=0;});
 await G2.page.evaluate(()=>FX.text(Player.x,Player.y+2,Player.z,'SEAT3',{life:0.5}));
 steps.farEffectsCulled=await seen(H,()=>__seat3>0)&&await G1.page.evaluate(()=>__seat3===0);
 for(let i=0;i<3;i++)await P[i].page.evaluate(([x,z])=>{Player.x=x;Player.z=z;Player.vx=Player.vz=0;},spots[i]);for(let i=0;i<4;i++)await view();
 steps.posesWhole=await G1.page.evaluate(()=>{const ok=(p)=>Array.isArray(p)&&p.length===CHANNELS.length&&p.every(Number.isFinite);return ok(Partner.net.p)&&ok(Seats.figs.get(2).net.p)&&[...Net.remote.values()].every(e=>!e.net||!e.net.pose||ok(e.net.pose));});
 // step 3: the host's enemies fight the seats: a blow at the third goes over its link, parried there, then landed there; enemies go for
 // the nearest body, the third's too; the third's cut lands on the host's enemy; the third revives a downed partner; the run lives on
 await H.page.evaluate(()=>{const e=window.__foe=Enemies.spawn('ronin',0,-12,{spawn:'none'});e.hp=e.maxHp=1e4;});await view();
 const blow=async(parry)=>{await G2.page.evaluate((parry)=>{Player.iframes=0;Player.parryWin=parry?PARRY_WINDOW:0;Player.guarding=false;window.__hp0=Player.hp;},parry);
  await H.page.evaluate(()=>{window.__r=null;const f=Seats.figs.get(2),e=__foe;e.tgt=f;
   e.strikeTo({kind:'melee',weight:'light',dmg:9,src:e,x:f.x,y:f.y+1.2,z:f.z,fx:e.x,fy:e.y+1.2,fz:e.z,onParry:()=>{__r='Parry';},onHit:()=>{__r='Hit';},onBlock:()=>{__r='Block';},onDodge:()=>{__r='Dodge';}});});
  for(let i=0;i<30;i++){const r=await H.page.evaluate(()=>__r);if(r)return r;await G2.page.evaluate(()=>__run(0.05));await new Promise(q=>setTimeout(q,60));}return null;};
 steps.seatParriesHostBlow=(await blow(true))==='Parry';
 for(let i=0;i<10;i++)await view(); // (a parry leaves a chain's window open a moment: let it close)
 const r2=await blow(false);steps.seatTakesHostBlow=r2==='Hit'&&await G2.page.evaluate(()=>Player.hp<__hp0);if(!steps.seatTakesHostBlow)console.error('second blow:',r2,JSON.stringify(await G2.page.evaluate(()=>({hp:Player.hp,hp0:__hp0,st:Player.state,flow:Combat.flow.active,pw:Player.parryWin,ifr:Player.iframes,rel:!!Game.release}))));
 await G2.page.evaluate(()=>{Player.hp=Player.maxHp;});
 steps.enemiesGoForTheSeat=await H.page.evaluate(()=>{const f=Seats.figs.get(2),e=__foe;e.x=f.x+1;e.z=f.z;return Net.nearestHero(e)===f;});
 const tgtId=await H.page.evaluate(()=>{const e=__foe;window.__ehp=e.hp;return e.netId;});
 await G2.page.evaluate((id)=>Net.send('ev',{t:'hit',id,h:{dmg:7,dir:[0,0,1],power:1,kind:'cut'}}),tgtId);
 steps.seatCutLands=await seen(H,new Function(`const e=Enemies.list.find(q=>q.netId===${tgtId});return !e||!e.alive||e.hp<__ehp;`));
 // a host enemy's shot at the third: real on the third's machine, a ghost on the host and the partner; ended there, ended everywhere
 const shot=await H.page.evaluate(()=>{const f=Seats.figs.get(2),e=__foe;e.tgt=f;const dx=f.x-e.x,dz=f.z-e.z,d=Math.hypot(dx,dz)||1;const p=Threats.proj({x:e.x,y:e.y+1.4,z:e.z,vx:dx/d*4,vy:0,vz:dz/d*4,owner:e,kind:'bullet',life:4});return {id:p.nid,ghost:!!p.ghost};});
 const has=(h)=>h.page.evaluate((id)=>{const p=Threats.projs.find(q=>q.nid===id&&!q.dead);return p?(p.ghost?'ghost':'real'):'none';},shot.id);
 let w2='none',w1='none';for(let i=0;i<20&&(w2==='none'||w1==='none');i++){await new Promise(r=>setTimeout(r,100));w2=await has(G2);w1=await has(G1);}
 steps.shotRealOnTheSeat=shot.ghost&&w2==='real'&&w1==='ghost';if(!steps.shotRealOnTheSeat)console.error('shot',JSON.stringify(shot),w2,w1);
 await G2.page.evaluate((id)=>{const p=Threats.projs.find(q=>q.nid===id&&!q.dead);if(p)Threats.kill(p);},shot.id);
 steps.shotEndsEverywhere=await seen(H,new Function(`return !Threats.projs.some(q=>q.nid===${JSON.stringify(shot.id)}&&!q.dead)`))&&await seen(G1,new Function(`return !Threats.projs.some(q=>q.nid===${JSON.stringify(shot.id)}&&!q.dead)`));
 // step 4: V in place: the third (Clyde, hurt to 40) becomes Vee where it stands, whole; both others see Vee; back to Clyde, at 40 again
 const sw=await G2.page.evaluate(()=>{Player.state='free';Player.hp=40;const x=Player.x,z=Player.z,ok=Bot.swap();return {ok,h:Player.hero,hp:Player.hp,full:Player.maxHp,moved:Math.hypot(Player.x-x,Player.z-z)};});
 steps.vSwitchesInPlace=sw.ok&&sw.h==='vee'&&sw.hp===sw.full&&sw.moved<0.01&&await seen(H,()=>Seats.figs.get(2).hero==='vee')&&await seen(G1,()=>Seats.figs.get(2).hero==='vee');
 const back=await G2.page.evaluate(()=>{Player.state='free';Bot.swap();return {h:Player.hero,hp:Player.hp};});
 steps.eachHeroKeepsItsHealth=back.h==='clyde'&&back.hp===40;if(!steps.vSwitchesInPlace||!steps.eachHeroKeepsItsHealth)console.error('switch',JSON.stringify(sw),JSON.stringify(back));
 await G2.page.evaluate(()=>{Player.hp=Player.maxHp;});
 // step 5: the waves past two: the cap and the factors at three; three on the third already, a fourth beside it looks elsewhere; the director
 // holds the queue while the room bleeds (a due enemy waits), and lets it go after
 steps.wavesScale=await H.page.evaluate(()=>Seats.cap()===9&&Seats.more(0.5)===1.5&&Seats.more(0.6)===1.6);
 steps.noMoreThanThreeOnOne=await H.page.evaluate(()=>{const f=Seats.figs.get(2),es=[0,1,2,3].map(i=>Enemies.spawn('ronin',f.x+1+i*0.3,f.z,{spawn:'none'}));for(const e of es.slice(0,3))e.tgt=f;const pickd=Net.nearestHero(es[3]);for(const e of es){e.alive=false;e.dispose();}Enemies.list=Enemies.list.filter(e=>e.alive);return pickd!==f&&!!pickd;});
 // (the host back in play first: on the PC the host sat in the pause menu here, a window blur among three headless pages, and the director
 // only directs in play; 2026-11-02)
 steps.directorHoldsWhenBleeding=await H.page.evaluate(()=>{if(Game.state==='paused')Game.resume();Seats.heat=1e4;Seats.holdCool=-9;Seats.direct(1/60);const held=Seats.holding;Game.queue.push({type:'ronin',t:0,opts:{}});const n=Game.queue.length;__run(0.3);const waited=Game.queue.length===n;Seats.heat=0;Seats.holdUntil=-9;__run(0.3);const went=Game.queue.length<n||Enemies.list.length>=Seats.cap();return held&&waited&&went;});
 await G1.page.evaluate(()=>{Player.hp=0;Player.state='dead';Player.stateT=0;});
 await G2.page.evaluate(()=>{const P=Partner,f=Seats.figs.get(1);Player.x=f.x+0.8;Player.z=f.z;Player.vx=Player.vz=0;});
 steps.seatRevivesPartner=await seen(G1,()=>Player.state!=='dead'&&Net.downT<6);
 await H.page.evaluate(()=>{Player.hp=0;Player.state='dead';});await G1.page.evaluate(()=>{Player.hp=0;Player.state='dead';});
 await G2.page.evaluate(()=>{Player.x+=12;});for(let i=0;i<20;i++)await view(); // (~4 s: both down ends a run after 2.5 s, net.js)
 steps.runLivesWhileASeatStands=await H.page.evaluate(()=>Game.state==='play'||Game.state==='paused');
 for(const h of [H,G1])await h.page.evaluate(()=>Net.revive(1,'BACK UP'));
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
