// Vee's grapple in co-op, over a real link (two pages, WebRTC, as dev/town-coop.mjs): the guest plays Vee and fires the approved grapple
// down the town's street; the host's copy of her carries the line's end (hk: hook.js, net.js) and draws it from her hand, upright, and it
// is gone once she lets go. (B, the ODM gear, went 2026-10-29: FB-1161.) Run: node dev/hook-coop.mjs
import {open} from './headless.mjs';
const H=await open(),G=await open();
try {
 for(const h of [H,G])await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host());const answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H.page.waitForFunction(()=>Net.connected),G.page.waitForFunction(()=>Net.connected)]);
 await H.page.evaluate(()=>Campaign.start(null,'approach'));await G.page.waitForFunction(()=>Campaign.place==='approach');
 await G.page.evaluate(()=>{Campaign.explore=true;Player.setHero('vee',true);place(3,100,0);__run(0.3);hold('KeyW',true);__run(0.6);hold('KeyX',true);__run(1/60);hold('KeyX',false);__run(0.12);});
 await H.page.waitForFunction(()=>Partner.net&&Partner.net.hk&&Partner.net.hk.length>=3,null,{timeout:15000});
 const seen=await H.page.evaluate(()=>{const n=Partner.net;Partner.update(1/60);Partner.render();const q=Partner.anim.pose;return{lines:n.hk.length/3,state:n.st,pitch:Math.round((q.flip||0)*57.3),errs:__errs.length};});
 await G.page.evaluate(()=>{hold('KeyW',false);__run(1.2);});
 await H.page.waitForFunction(()=>Partner.net&&!Partner.net.hk,null,{timeout:15000});
 const ok=seen.lines===1&&seen.pitch<12&&!seen.errs;
 console.log(JSON.stringify({ok,grapple:seen,lineGoneOnRelease:true,errors:await Promise.all([H,G].map(h=>h.page.evaluate(()=>__errs)))}));
 if(!ok)process.exitCode=1;
}finally{await H.close();await G.close();}
