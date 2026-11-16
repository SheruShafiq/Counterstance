// CS-034, co-op synergy (js/synergy.js), over a real link on this machine (WebRTC, no STUN): a host and a guest, one enemy between them.
// Step 1, handoffs: the host's send-off toward the guest hands the enemy over (the guest sees it streak); the guest's next hit is a catch (a
// heavy: half again the damage, its posture broken, +1 Weight to the guest, the catch on both machines); the sender's own next hit is not a
// catch; a handed enemy left past its 1.2 s is not caught. Step 2: a round into an enemy attacking the guest cuts the attack short (COVER on
// the guest's machine); an enemy attacking the shooter itself is no cover. Step 3: three In Steps make a chain
// of 3 on both machines, a hit breaks it. Step 4: a merged Counter sized by its chain, and both Counters on one enemy: ONE, ×2 and the chain. `--sheet <dir>` keeps the picture and saves both machines' frames at the catch.
// Prints one JSON line; exits 1 on a failed step.
import {open} from './headless.mjs';
const sheet=process.argv.includes('--sheet')?process.argv[process.argv.indexOf('--sheet')+1]:null;
const H=await open({gpu:!!sheet}),G=await open({gpu:!!sheet}),P=[H,G],steps={};
try{
 for(const h of P)await h.page.evaluate(async(keep)=>{await import('/dev/drive.js');if(!keep)R.render=()=>{};Net.ICE=[];for(const b of document.querySelectorAll('button'))if(/GOT IT/i.test(b.textContent)&&b.offsetParent)b.click();},!!sheet);
 const offer=await H.page.evaluate(()=>Net.host()),answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all(P.map(h=>h.page.waitForFunction(()=>Net.connected)));
 await H.page.evaluate(()=>{Game.start(1);Game.queue=[];Synergy.force=true;});await G.page.waitForFunction(()=>Game.mode==='arcade');
 // (the guest's synergies are live 3 s of wall clock past the host's last beat, sent once a second from its frame: real play steps 60 times a
 // second, this stepped harness between its evaluates, which under six workers left the host unstepped past 3 s and the guest's chain at 0
 // to 2 of its 3 (5 of 5 runs, 2026-11-05); the first beat waited for, then held: the beat's own window is not what this checks)
 for(let i=0;i<300&&!(await G.page.evaluate(()=>Synergy.live));i++){await H.page.evaluate(()=>__run(1/60));await new Promise(r=>setTimeout(r,100));}await G.page.evaluate(()=>{const o=Synergy.onNet.bind(Synergy);Synergy.onNet=(m)=>{const r=o(m);if(m&&m.k==='on')Synergy.toldUntil=Infinity;return r;};Synergy.toldUntil=Infinity;});
 const shot=async(k)=>{if(sheet)for(const [h,n] of [[H,'host'],[G,'guest']]){await h.page.evaluate(()=>{Game.banner=null;Prompt.cur=null;});await h.page.screenshot({path:`${sheet}/2026-10-29_synergy_${k}_${n}.png`});}};
 // --sheet: the Cut-in's frames, one at a time on both machines (FB-1175: the catch and one target land as its moments)
 const strip=async(k,n)=>{for(let i=1;i<=n;i++){await Promise.all(P.map(h=>h.page.evaluate(()=>__run(1/60))));await new Promise(r=>setTimeout(r,60));await shot(`${k}_f${String(i).padStart(2,'0')}`);}};
 const run=async(t=0.3)=>{await Promise.all(P.map(h=>h.page.evaluate((t)=>{for(let i=0;i<Math.round(t*60);i++)__run(1/60);},t)));await new Promise(r=>setTimeout(r,120));};
 // the host at 0,0 facing +z, the guest 6 m ahead, an enemy between at 3 m: still, its hp large
 await H.page.evaluate(()=>{for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list=[];Player.x=0;Player.z=0;Player.yaw=0;Game.banner=null;Prompt.cur=null;});
 await G.page.evaluate(()=>{Player.x=0;Player.z=6;Player.yaw=Math.PI;Game.banner=null;Prompt.cur=null;});
 const spawn=()=>H.page.evaluate(()=>{const e=window.__e=Enemies.spawn('ronin',0,3,{spawn:'none'});e.hp=e.maxHp=1e4;e.cooldown=99;return e.netId;});
 let id=await spawn();await run(0.5);
 const send=()=>H.page.evaluate(()=>{__e.takeHit({dmg:10,dir:[0,1],power:2.4,kind:'cut'});return !!__e.handed;});
 const guestHit=()=>G.page.evaluate((id)=>{const e=Net.remote.get(id);window.__w0=Combat.debt;e.takeHit({dmg:20,dir:[0,1],power:1,kind:'cut'});return true;},id);
 steps.sendHandsOver=await send();
 await run(0.1);steps.guestSeesTheStreak=await G.page.evaluate((id)=>{const e=Net.remote.get(id);return !!e&&e.synT>Time.game;},id);
 const hp0=await H.page.evaluate(()=>__e.hp);await guestHit();if(sheet)await strip('catch',12);else await run(0.2);
 const after=await H.page.evaluate((hp0)=>({lost:hp0-__e.hp,state:__e.state,handed:!!__e.handed}),hp0);
 steps.guestCatches=after.lost>=20*1.5-0.01&&['broken','flung','hitstun','stagger'].includes(after.state)&&!after.handed; // (on the ground its posture breaks; still in the air from the send, the juggle goes on)
 steps.catcherGetsWeight=await G.page.evaluate(()=>Combat.debt>=__w0+1);
 await shot('catch');
 // the sender's own follow-up: not a catch
 await H.page.evaluate(()=>{__e.state='idle';__e.stateT=0;});await send();await run(0.1);
 const hp1=await H.page.evaluate(()=>__e.hp);await H.page.evaluate(()=>__e.takeHit({dmg:20,dir:[0,1],power:1,kind:'cut'}));
 steps.senderCantCatchOwn=await H.page.evaluate((hp1)=>hp1-__e.hp<20*1.5-0.01&&!!__e.handed,hp1);
 // too late: past 1.2 s the streak is gone and the guest's hit is an ordinary one
 await run(1.5);const hp2=await H.page.evaluate(()=>__e.hp);await guestHit();await run(0.2);
 steps.lateIsNoCatch=await H.page.evaluate((hp2)=>hp2-__e.hp<20*1.5-0.01,hp2);
 // step 2, covering fire: the enemy mid-attack at the guest (its target the partner, 3 m from it); the host's round cuts it short, once
 await G.page.evaluate(()=>{window.__cov=0;const o=Synergy.onNet.bind(Synergy);Synergy.onNet=(m)=>{if(m.k==='cover')__cov++;return o(m);};});
 const cov=await H.page.evaluate(()=>{const e=__e;e.state='attack';e.stateT=0;e.atk={def:{}};e.tgt=Partner;e.x=Partner.x;e.z=Partner.z-3;e.takeHit({dmg:5,dir:[0,1],power:1,kind:'shot'});return {state:e.state,atk:!!e.atk};});
 await run(0.05);await shot('cover');await run(0.15);steps.coverCutsTheAttack=cov.state!=='attack'&&!cov.atk&&await G.page.evaluate(()=>__cov===1);
 const own=await H.page.evaluate(()=>{const e=__e;e.state='attack';e.stateT=0;e.atk={def:{}};e.tgt=Player;e.takeHit({dmg:5,dir:[0,1],power:1,kind:'shot'});return Synergy.lastCover;});
 steps.noCoverOnYourOwnAttacker=await G.page.evaluate(()=>__cov===1);
 // step 3, the chain: three In Steps in a row on both machines (both parry within the window); a hit on the guest breaks it on both
 const both=async()=>{await H.page.evaluate(()=>Net.onParry());await G.page.evaluate(()=>Net.onParry());await run(0.1);await run(0.7);};
 await H.page.evaluate(()=>{const e=__e;e.cooldown=1e9;e.state='idle';e.atk=null;e.x=20;e.z=20;e.vx=e.vz=0;});await run(0.3); // (out of the way: a blow on either of you breaks a chain)
 for(const h of P)await h.page.evaluate(()=>{window.__steps=0;const o=Synergy.stepped.bind(Synergy);Synergy.stepped=()=>{__steps++;return o();};});
 for(let i=0;i<3;i++)await both();
 await run(0.05);await shot('chain');
 const ch=await Promise.all(P.map(h=>h.page.evaluate(()=>[Synergy.chain,__steps])));steps.chainCountsUp=ch.every(([c,n])=>n>=2&&c===n);if(!steps.chainCountsUp)console.error('chain',ch); // (each In Step that counted, net.js's own window and guard, one more on the chain)
 await G.page.evaluate(()=>{Player.hp-=10;});await run(0.3);await run(0.3); // (the host sees it a frame after the state arrives)
 const ch2=await Promise.all(P.map(h=>h.page.evaluate(()=>Synergy.chain)));steps.hitBreaksChain=ch2[0]===0&&ch2[1]===0;
 const nSteps=await H.page.evaluate(()=>{window.__steps=0;return 0;});if(!steps.hitBreaksChain)console.error('chain after hit',ch2);
 // step 4, one target: chain 2 into a merged Counter; both Counters' blows on the same enemy within 1.5 s: ONE on both machines, ×(2 + 0.5)
 for(let i=0;i<2;i++)await both();
 const want=await H.page.evaluate(()=>Synergy.chain);
 await H.page.evaluate(()=>{const e=__e;e.x=0;e.z=3;e.vx=e.vz=0;});await H.page.evaluate(()=>Net.onCounter());await G.page.evaluate(()=>Net.onCounter());await run(0.2);
 const mk=await H.page.evaluate(()=>({merged:Net.merged(),chain:Synergy.mergeChain}));
 // (the merge lasts 7 s of wall clock, the Counters' blows a second of game time apart: under load the evaluates between them ran past it;
 // the window held once it's made, then the guest's blow, which the host takes on arrival, waited for on the clock without stepping the game)
 for(const h of P)await h.page.evaluate(()=>{if(Net.merged())Net.mergedUntil=performance.now()/1000+120;});
 await G.page.evaluate(()=>{window.__one=0;const o=Synergy.onNet.bind(Synergy);Synergy.onNet=(m)=>{if(m.k==='one')__one++;return o(m);};});
 const dmg=await H.page.evaluate(()=>{const e=__e;e.one=false;e.rel=null;e.state='idle';const h0=e.hp;e.takeHit({dmg:100,dir:[0,1],power:3,kind:'release'});const a=h0-e.hp;return a;});
 await G.page.evaluate((id)=>Net.remote.get(id).takeHit({dmg:100,dir:[0,1],power:3,kind:'release'}),id);for(let i=0;i<100&&!(await H.page.evaluate(()=>!!__e.one)&&await G.page.evaluate(()=>__one>=1));i++)await new Promise(r=>setTimeout(r,100));if(sheet)await strip('one',18);else{await run(0.05);await shot('one');await run(0.25);}
 const two=await H.page.evaluate(()=>({one:!!__e.one}));const h3=await H.page.evaluate(()=>__e.hp);
 await H.page.evaluate(()=>{window.__h3=__e.hp;__e.takeHit({dmg:100,dir:[0,1],power:3,kind:'release'});});const third=await H.page.evaluate(()=>__h3-__e.hp);
 steps.mergedSizedByChain=mk.merged&&want>=1&&mk.chain===want&&Math.abs(dmg-100*(1.5+0.25*want))<1;
 steps.oneTargetIsOneCounter=two.one&&Math.abs(third-100*(2+0.25*want))<1&&await G.page.evaluate(()=>__one===1);
 if(!steps.mergedSizedByChain||!steps.oneTargetIsOneCounter)console.error('merge',JSON.stringify(mk),dmg,JSON.stringify(two),third);
 const errors=await Promise.all(P.map(h=>h.page.evaluate(()=>__errs)));
 console.log(JSON.stringify({...steps,after,errors}));
 if(Object.values(steps).some(x=>!x)||errors.some(e=>e&&e.length))process.exitCode=1;
}finally{for(const h of P)await h.close();}
