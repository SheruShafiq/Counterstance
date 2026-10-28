// CS-227: what a two-player arcade sends, per channel and per message kind, over 10 s of wave 5 (the pitch's numbers; re-run after an encoding pass)
import {open} from './headless.mjs';
const H=await open(),G=await open();
try{
 for(const h of [H,G])await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];});
 const offer=await H.page.evaluate(()=>Net.host());const answer=await G.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H.page.waitForFunction(()=>Net.connected),G.page.waitForFunction(()=>Net.connected)]);
 for(const h of [H,G])await h.page.evaluate(()=>{window.__bw={st:0,ev:0,fx:0,n:{st:0,ev:0,fx:0},t:{}};const o=Net.send.bind(Net);Net.send=(ch,obj)=>{const s=JSON.stringify(obj);__bw[ch]+=s.length;__bw.n[ch]++;__bw.t[obj.t]=(__bw.t[obj.t]||0)+s.length;return o(ch,obj);};});
 await H.page.evaluate(()=>Game.start(5));await G.page.waitForFunction(()=>Game.mode==='arcade');
 const T=10;await Promise.all([H.page.evaluate((T)=>__run(T),T),G.page.evaluate((T)=>__run(T),T)]);
 const r=await Promise.all([H,G].map(h=>h.page.evaluate(()=>({bw:__bw,en:Enemies.list.filter(e=>e.alive).length,time:Time.real}))));
 console.log(JSON.stringify(r));
}finally{await H.close();await G.close();}
