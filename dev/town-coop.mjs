// A short two-client check for the host-owned architecture protocol.
import {open} from './headless.mjs';
const H=await open(),G=await open();
try {
 for(const h of [H,G])await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host());const answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H.page.waitForFunction(()=>Net.connected),G.page.waitForFunction(()=>Net.connected)]);
 await H.page.evaluate(()=>Campaign.start(null,'club'));await G.page.waitForFunction(()=>Campaign.place==='club');
 await G.page.evaluate(()=>{PG.n=3;PG.again();});
 await H.page.waitForFunction(()=>Enemies.list.filter(e=>e.alive).length===3);
 await H.page.evaluate(()=>__run(.25));await G.page.evaluate(()=>__run(.25));
 await G.page.waitForFunction(()=>Enemies.list.filter(e=>e.alive).length===3);
 await G.page.evaluate(()=>Dojo.clear());await H.page.waitForFunction(()=>!Enemies.list.some(e=>e.alive));
 await G.page.evaluate(()=>TownStructure.hit(0,2.5,-34,1,4));
 await H.page.waitForFunction(()=>TownStructure.nodes.some(n=>!n.alive));await G.page.waitForFunction(()=>TownStructure.nodes.some(n=>!n.alive));
 const states=await Promise.all([H,G].map(h=>h.page.evaluate(()=>JSON.stringify(TownStructure.snapshot()))));
 if(states[0]!==states[1])throw new Error('Architecture differs after guest damage');
 await G.page.evaluate(()=>Destruct.damage({kind:'line',from:[0,1,12],to:[0,1,-12],radius:1.5,force:10,ground:true}));
 const cut=()=>TownStructure.nodes.some(n=>n.ground&&n.hp<n.maxHp)&&World.groundAt(0,0,.1)>=0;await H.page.waitForFunction(cut);await G.page.waitForFunction(()=>TownStructure.nodes.some(n=>n.ground&&n.hp<n.maxHp)&&World.groundAt(0,0,.1)>=0&&Impact.got>0); // (the line cracks the paving on both and the floor holds, HQ 2026-10-29: "the ground a place stands on never breaks through"; the guest got the host's 'imp', CS-239)
 const shaped=await Promise.all([H,G].map(h=>h.page.evaluate(()=>JSON.stringify(TownStructure.snapshot()))));if(shaped[0]!==shaped[1])throw new Error('Shaped guest damage differs');
 states[0]=shaped[0];
 await G.page.evaluate(()=>TownStructure.reset());await H.page.evaluate(()=>Net.sendMode(false));
 await G.page.waitForFunction(()=>TownStructure.nodes.some(n=>!n.alive));
 const restored=await G.page.evaluate(()=>JSON.stringify(TownStructure.snapshot()));if(restored!==states[0])throw new Error('Reconnect snapshot lost damage');
 console.log(JSON.stringify({guestSummonAndClear:true,guestDamage:true,matchingState:true,reconnectRestored:true,errors:await Promise.all([H,G].map(h=>h.page.evaluate(()=>__errs)))}));
}finally{await H.close();await G.close();}
