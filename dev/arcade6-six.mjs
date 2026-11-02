// CS-227, six games end to end (HQ, 2026-10-29: "six games over real links by script, seats four to six end to end"): six pages type one room
// name and press Connect, the first hosts, the second is its partner, the others take seats 2 to 5 in order. Each must see the other five where
// they stand, the same enemies, and the host's panel all six names; seat 4 leaves and its body is gone everywhere, then it presses Connect
// again and is seated again. PeerJS's own server on localhost, real WebRTC links, as dev/arcade6-room.mjs (the token per page: see there).
// Heavy (six browsers): run it in the machine's slot, `node dev/tools/slot.mjs -- node dev/arcade6-six.mjs`. `--public`: every page at ?public
// on the setting's own default, nothing forced; `--n 2`: two players only, the pair's game (no seat opened). Prints one JSON line; exits 1 on a failed step.
import {open} from './headless.mjs';
import {PeerServer} from 'peer';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const arg=(k)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null,pub=process.argv.includes('--public');
const N=Math.max(2,Math.min(6,+(arg('--n')||6))),PORT=9000+Math.floor(Math.random()*900),server=PeerServer({port:PORT,path:'/'});
const CLIENT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','node_modules','peerjs','dist','peerjs.min.js');
const P=[];for(let i=0;i<N;i++)P.push(await open({path:pub?'/?public':'/'}));
const H=P[0],steps={},t0=Date.now();
for(const h of P){await h.page.route(/cdn\.jsdelivr\.net\/npm\/peerjs@|\/vendor\/peerjs@/,(r)=>r.fulfill({path:CLIENT,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 await h.page.route(new RegExp(`127\\.0\\.0\\.1:${PORT}`),(r)=>r.continue());}
const room='SIX'+Math.random().toString(36).slice(2,8).toUpperCase(),names=['AMBER','ROOK','SLATE','EMBER','HAWK','MOTH'];
try{
 for(let i=0;i<N;i++)await P[i].page.evaluate(async([name,PORT,PUB])=>{await import('/dev/drive.js');R.render=()=>{};if(!PUB)Settings.v.arcade6=true;Object.assign(Net.PEER_OPTS,{host:'127.0.0.1',port:PORT,path:'/',secure:false,token:'seat'+name.toLowerCase(),config:{iceServers:[]}});for(const b of document.querySelectorAll('button'))if(/GOT IT/i.test(b.textContent)&&b.offsetParent)b.click();try{localStorage.setItem('coop_name',name);}catch(e){}},[names[i],PORT,pub]);
 const press=async(h)=>h.page.evaluate((room)=>{CoopUI.open();document.getElementById('co-room').value=room;document.getElementById('co-name').value=CoopUI.myName();document.getElementById('co-connect-room').click();},room);
 await press(H);await H.page.waitForFunction(()=>Net.role==='host'&&!!Net.peer&&Net.peer.open,null,{timeout:30000});
 await press(P[1]);await Promise.all([H,P[1]].map(h=>h.page.waitForFunction(()=>Net.connected,null,{timeout:45000})));
 await H.page.evaluate(()=>Game.start(3));await P[1].page.waitForFunction(()=>Game.mode==='arcade',null,{timeout:20000});
 for(let i=2;i<N;i++){await press(P[i]);await P[i].page.waitForFunction(()=>Net.connected&&Game.mode==='arcade'&&Seats.me>1,null,{timeout:45000});}
 const mine=await Promise.all(P.map((p,i)=>i===0?0:i===1?1:p.page.evaluate(()=>Seats.me)));
 steps.seatsInOrder=mine.join()===[0,1,2,3,4,5].slice(0,N).join();
 steps.hostHoldsItsLinks=await H.page.evaluate((n)=>Net.connected&&Seats.links.filter(l=>l.open).length===n,N-2);
 if(pub)steps.productionPath=(await Promise.all(P.map(p=>p.page.evaluate(()=>Settings.get('arcade6')===true&&Seats.on&&FarBody.on)))).every(Boolean);
 // everyone apart on a ring, still; each page reports where it sees every other seat (0 the host, 1 its partner, 2 to 5 the seats)
 const spots=[];for(let i=0;i<N;i++){const a=i*Math.PI*2/N;spots.push([Math.sin(a)*14,Math.cos(a)*14]);}
 for(let i=0;i<N;i++)await P[i].page.evaluate(([x,z])=>{Player.x=x;Player.z=z;Player.vx=Player.vz=0;},spots[i]);
 const near=(a,b)=>a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<0.8;
 const view=async()=>{await Promise.all(P.map(p=>p.page.evaluate(()=>{for(let i=0;i<6;i++)__run(1/60);})));await new Promise(r=>setTimeout(r,250));
  return Promise.all(P.map((p,i)=>p.page.evaluate(([i,N])=>{const me=i===0?0:i===1?1:Seats.me,o={};const f=(s)=>{const g=Seats.figs.get(s);return g&&g.visible&&g.net?[g.x,g.z]:null;};
   for(let s=0;s<N;s++){if(s===me)continue;o[s]=(me===0&&s===1)||(me>0&&s===0)?(Partner.net?[Partner.x,Partner.z]:null):f(s);}return o;},[i,N])));};
 const sees=(v,gone=-1)=>v.every((o,i)=>Object.entries(o).every(([s,p])=>+s===gone?!p:near(p,spots[+s])));
 let v;for(let i=0;i<40&&!(v&&sees(v));i++)v=await view();steps.eachSeesTheOthers=sees(v);if(!steps.eachSeesTheOthers)console.error('views',JSON.stringify(v));
 // the same enemies on all six: the host's living ones, by id, on every guest
 await H.page.evaluate(()=>{for(let k=0;k<3;k++){const e=Enemies.spawn('ronin',k*3-3,0,{spawn:'none'});e.cooldown=99;}});for(let i=0;i<10;i++)await view();
 const ids=await Promise.all(P.map((p,i)=>p.page.evaluate((i)=>(i===0?Enemies.list.filter(e=>e.alive).map(e=>e.netId):[...Net.remote.values()].filter(e=>e.alive).map(e=>e.netId)).sort().join(),i)));
 steps.sameEnemiesOnAll=!!ids[0]&&ids.every(x=>x===ids[0]);if(!steps.sameEnemiesOnAll)console.error('enemies',ids);
 const lists=await Promise.all(P.map(p=>p.page.evaluate(()=>{CoopUI.open();CoopUI.refresh();return document.getElementById('co-seat-list').textContent;})));
 if(N>2){steps.hostListsAll=names.slice(0,N).every(n=>lists[0].includes(n));steps.lastSeatListsTheOthers=names.slice(0,N-1).every(n=>lists[N-1].includes(n));}
 // seat 4 leaves: gone on every other page; then Connect again and it's seated again, seen again
 if(N>=5){await P[4].page.evaluate(()=>Net.leave(true));
 let w;for(let i=0;i<40&&!(w&&sees(w.filter((_,i)=>i!==4),4));i++)w=await view();
 steps.leaverGoneEverywhere=sees(w.filter((_,i)=>i!==4),4)&&await H.page.evaluate(()=>!Seats.links.some(l=>l.seat===4));
 if(!steps.leaverGoneEverywhere)console.error('after leave',JSON.stringify(w));
 await press(P[4]);await P[4].page.waitForFunction(()=>Net.connected&&Seats.me>1,null,{timeout:45000});
 const back=await P[4].page.evaluate(()=>Seats.me);await P[4].page.evaluate(([x,z])=>{Player.x=x;Player.z=z;Player.vx=Player.vz=0;},spots[4]);
 let u;for(let i=0;i<40&&!(u&&back===4&&sees(u));i++)u=await view();
 steps.rejoinTakesTheSeatBack=back===4&&sees(u);if(!steps.rejoinTakesTheSeatBack)console.error('rejoin',back,JSON.stringify(u));}
 const errors=await Promise.all(P.map(h=>h.page.evaluate(()=>__errs)));
 console.log(JSON.stringify({room,...steps,seats:mine,lists:[lists[0],lists[N-1]],errors,s:Math.round((Date.now()-t0)/1000)}));
 if(Object.values(steps).some(x=>!x)||errors.some(e=>e&&e.length))process.exitCode=1;
}catch(e){console.error(String(e&&e.stack||e).split('\n').slice(0,2).join('\n'));for(const h of P)console.error(await h.page.evaluate(()=>JSON.stringify({role:Net.role,connected:Net.connected,me:Seats.me,status:Net.status,err:__errs})).catch(x=>String(x)));process.exitCode=1;}
finally{for(const h of P)await h.close();server.close&&server.close();process.exit(process.exitCode||0);}
