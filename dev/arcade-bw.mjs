// CS-227: what an arcade over real links sends, measured at the data channels (every link, the seats' too), per page, per channel and per
// message kind, over 10 s of wave 5 with everyone fighting (bot.js's brain drives each page's keys). `node dev/arcade-bw.mjs [players=2|3]`.
// Prints one JSON line: KB/s each page sends, by channel and by kind, and the effects' top names.
import {open} from './headless.mjs';
const N=Math.max(2,Math.min(3,+(process.argv[2]||2))),P=[];for(let i=0;i<N;i++)P.push(await open());
try{
 for(const h of P)await h.page.evaluate(async()=>{await import('/dev/drive.js');R.render=()=>{};Net.ICE=[];
  window.__bw={ch:{},t:{},fx:{}};const s0=RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send=function(x){const n=x.length||x.byteLength||0,b=__bw;b.ch[this.label]=(b.ch[this.label]||0)+n;
   if(typeof x==='string'){const t=(x.match(/"t":"([a-zA-Z]+)"/)||[])[1]||'?';b.t[t]=(b.t[t]||0)+n;if(t==='fx')for(const m of x.matchAll(/\["([fsc])","([a-zA-Z]+)"/g)){const k=m[1]+'.'+m[2];b.fx[k]=(b.fx[k]||0)+1;}}
   else b.t.bin=(b.t.bin||0)+n;return s0.call(this,x);};});
 const [H,G1,G2]=P,offer=await H.page.evaluate(()=>Net.host()),answer=await G1.page.evaluate(c=>Net.join(c),offer);await H.page.evaluate(c=>Net.accept(c),answer);
 await Promise.all([H,G1].map(h=>h.page.waitForFunction(()=>Net.connected)));
 if(G2){const o=await H.page.evaluate(()=>{Seats.force=true;return Seats.host();}),a=await G2.page.evaluate(c=>Net.join(c),o);await H.page.evaluate(c=>Seats.accept(c),a);await G2.page.waitForFunction(()=>Net.connected);}
 await H.page.evaluate(()=>Game.start(5));for(const g of P.slice(1))await g.page.waitForFunction(()=>Game.mode==='arcade');
 for(const h of P)await h.page.evaluate(()=>{Player.hp=Player.maxHp=1e6;window.__ft=0;for(const k of Object.keys(__bw))__bw[k]={};});
 const T=10,S=20;for(let i=0;i<S;i++){await Promise.all(P.map(h=>h.page.evaluate((d)=>{for(let k=0;k<Math.round(d*60);k++){__ft+=1000/60;BotBrain.think(__ft);__run(1/60);}},T/S)));await new Promise(r=>setTimeout(r,30));}
 const r=await Promise.all(P.map(h=>h.page.evaluate((T)=>{const k=(o)=>Object.fromEntries(Object.entries(o).map(([a,b])=>[a,+(b/1024/T).toFixed(1)]));
  return {role:Net.role,seats:Seats.n,KBs:+(Object.values(__bw.ch).reduce((a,b)=>a+b,0)/1024/T).toFixed(1),ch:k(__bw.ch),t:k(__bw.t),fx:Object.entries(__bw.fx).sort((a,b)=>b[1]-a[1]).slice(0,8),enemies:Enemies.list.filter(e=>e.alive).length};},T)));
 console.log(JSON.stringify({players:N,pages:r}));
}finally{for(const h of P)await h.close();}
