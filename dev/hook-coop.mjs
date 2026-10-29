// Vee's ODM gear in co-op (CS-186), over a real link (two pages, WebRTC, as dev/town-coop.mjs): the guest plays Vee with Her hook → B and
// fires both wires down the town's street; the host's copy of them carries both lines' ends from the hips (hk, ho: hook.js, net.js) and
// draws them, and her body lies along her speed there as it does here (its pitch in the pose, its bank and twirl beside it: hb); then A's
// grapple: one line from the hand, upright. Run: node dev/hook-coop.mjs
import {open} from './headless.mjs';
const H=await open(),G=await open();
try {
 for(const h of [H,G])await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host());const answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H.page.waitForFunction(()=>Net.connected),G.page.waitForFunction(()=>Net.connected)]);
 await H.page.evaluate(()=>Campaign.start(null,'approach'));await G.page.waitForFunction(()=>Campaign.place==='approach');
 const seen=[];
 for(const v of ['B','A']){
  await G.page.evaluate(v=>{Campaign.explore=true;Variant.set('veeHook',v);Player.setHero('vee',true);place(3,100,0);__run(0.3);hold('KeyW',true);__run(0.6);hold('KeyX',true);if(v==='B')hold('Space',true);__run(1/60);if(v==='A')hold('KeyX',false);__run(v==='A'?0.12:0.5);},v);
  await H.page.waitForFunction(v=>Partner.net&&Partner.net.hk&&Partner.net.hk.length>=(v==='B'?6:3)&&(v==='A'||Partner.net.hb),v,{timeout:15000}); // (hb: B's flight's bank and twirl beside the pose, HQ's gate 2026-10-29)
  seen.push(await H.page.evaluate(()=>{const n=Partner.net;Partner.update(1/60);Partner.render();const q=Partner.anim.pose;return{lines:n.hk.length/3,fromHips:n.ho,state:n.st,pitch:Math.round((q.flip||0)*57.3),bankSent:!!n.hb,errs:__errs.length};}));
  await G.page.evaluate(()=>{hold('KeyX',false);hold('KeyW',false);hold('Space',false);__run(0.6);});
  await H.page.waitForFunction(()=>Partner.net&&!Partner.net.hk,null,{timeout:15000});
 }
 const ok=seen[0].lines===2&&seen[0].fromHips===1&&seen[0].pitch>30&&seen[0].bankSent&&seen[1].pitch<12&&seen[1].lines===1&&seen[1].fromHips===0&&!seen.some(s=>s.errs);
 console.log(JSON.stringify({ok,odm:seen[0],grapple:seen[1],linesGoneOnRelease:true,errors:await Promise.all([H,G].map(h=>h.page.evaluate(()=>__errs)))}));
 if(!ok)process.exitCode=1;
}finally{await H.close();await G.close();}
