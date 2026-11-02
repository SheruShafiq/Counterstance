// CS-227, the lobby by the room (HQ, 2026-10-29: "everyone types the host's room name and presses Connect, and the host's peer seats each
// new connection in order"): three games type one room name in the co-op panel and press Connect, the first hosts, the second is its
// partner, the third takes seat 3 (Connect's host-or-join: the room's taken, so they join); each sees the other two, the panel lists all three names. The matchmaker is PeerJS's own server run
// here on localhost (the package 'peer'; the client the game loads, peerjs 1.5.4, from node_modules): real PeerJS and real WebRTC links,
// no internet (headless.mjs aborts the public one). Prints one JSON line; exits 1 on a failed step. `--shots <dir>` saves the panels.
import {open} from './headless.mjs';
import {PeerServer} from 'peer';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const PORT=9000+Math.floor(Math.random()*900),server=PeerServer({port:PORT,path:'/'});
const CLIENT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','node_modules','peerjs','dist','peerjs.min.js');
const shots=process.argv.includes('--shots')?process.argv[process.argv.indexOf('--shots')+1]:null;
const P=[await open(),await open(),await open()],[H,G1,G2]=P,steps={};
for(const h of P){await h.page.route(/cdn\.jsdelivr\.net\/npm\/peerjs@|\/vendor\/peerjs@/,(r)=>r.fulfill({path:CLIENT,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 await h.page.route(new RegExp(`127\\.0\\.0\\.1:${PORT}`),(r)=>r.continue());} // (registered after headless.mjs's abort, so they win; the game's own vendor/ copy since e4a29692, the CDN for the native shells)
const room='SIX'+Math.random().toString(36).slice(2,8).toUpperCase(),names=['AMBER','ROOK','SLATE'];
try{
 for(let i=0;i<3;i++)await P[i].page.evaluate(async([name,PORT])=>{await import('/dev/drive.js');R.render=()=>{};Settings.v.arcade6=true;Object.assign(Net.PEER_OPTS,{host:'127.0.0.1',port:PORT,path:'/',secure:false,token:'seat'+name.toLowerCase(),config:{iceServers:[]}});for(const b of document.querySelectorAll('button'))if(/GOT IT/i.test(b.textContent)&&b.offsetParent)b.click();try{localStorage.setItem('coop_name',name);}catch(e){}},[names[i],PORT]);
 // all three press Connect with the same name (the panel's one button): the first hosts, the server answers the others' taken id and they join.
 // Each page its own PeerJS token: the harness's fixed Math.random gave every page the same one, and the server took a second Connect for the
 // first host reconnecting (no "unavailable-id", the button hung on "Opening the room…"); real devices draw different tokens
 const press=async(h,btn)=>h.page.evaluate(([room,btn])=>{CoopUI.open();const r=document.getElementById('co-room');r.value=room;document.getElementById('co-name').value=CoopUI.myName();document.getElementById(btn).click();},[room,btn]);
 await press(H,'co-connect-room');await H.page.waitForFunction(()=>Net.role==='host'&&!!Net.peer&&Net.peer.open,null,{timeout:30000});
 await press(G1,'co-connect-room');await Promise.all([H,G1].map(h=>h.page.waitForFunction(()=>Net.connected,null,{timeout:45000})));steps.partnerByRoom=true;
 await H.page.evaluate(()=>Game.start(3));await G1.page.waitForFunction(()=>Game.mode==='arcade',null,{timeout:20000});
 await press(G2,'co-connect-room');await G2.page.waitForFunction(()=>Net.connected&&Game.mode==='arcade',null,{timeout:45000});
 steps.thirdSeatedByRoom=await H.page.evaluate(()=>Seats.links.some(l=>l.open&&l.seat===2&&l.peer))&&await G1.page.evaluate(()=>Net.connected);
 const spots=[[-14,0],[14,6],[0,-18]];for(let i=0;i<3;i++)await P[i].page.evaluate(([x,z])=>{Player.x=x;Player.z=z;Player.vx=Player.vz=0;},spots[i]);
 const near=(a,b)=>a&&b&&Math.hypot(a[0]-b[0],a[1]-b[1])<0.8;
 const view=async()=>{await Promise.all(P.map(p=>p.page.evaluate(()=>{for(let i=0;i<6;i++)__run(1/60);})));await new Promise(r=>setTimeout(r,200));
  return Promise.all(P.map(p=>p.page.evaluate(()=>{const f=(s)=>{const o=Seats.figs.get(s);return o&&o.visible&&o.net?[o.x,o.z]:null;};return {me:[Player.x,Player.z],p:Partner.net?[Partner.x,Partner.z]:null,s1:f(1),s2:f(2)};})));};
 const ok=(v)=>near(v[1].p,v[0].me)&&near(v[0].p,v[1].me)&&near(v[0].s2,v[2].me)&&near(v[1].s2,v[2].me)&&near(v[2].p,v[0].me)&&near(v[2].s1,v[1].me);
 let v;for(let i=0;i<30&&!(v&&ok(v));i++)v=await view();steps.eachSeesTheOtherTwo=ok(v);if(!steps.eachSeesTheOtherTwo)console.error(JSON.stringify(v));
 for(let i=0;i<5;i++)await view();
 const lists=await Promise.all(P.map(p=>p.page.evaluate(()=>{CoopUI.open();CoopUI.refresh();return document.getElementById('co-seat-list').textContent;})));
 steps.hostListsAllThree=/AMBER/.test(lists[0])&&/ROOK/.test(lists[0])&&/SLATE/.test(lists[0]);
 steps.thirdListsTheOthers=/AMBER/.test(lists[2])&&/ROOK/.test(lists[2]);
 if(shots)for(const [h,n] of [[H,'host'],[G2,'third']]){await h.page.evaluate(()=>{const b=document.querySelector('#coop .box');if(b)b.scrollTop=0;});await h.page.waitForTimeout(800);await h.page.screenshot({path:`${shots}/2026-10-29_arcade6_room_${n}.png`});}
 const errors=await Promise.all(P.map(h=>h.page.evaluate(()=>__errs)));
 console.log(JSON.stringify({room,...steps,lists,errors}));
 if(Object.values(steps).some(x=>!x)||errors.some(e=>e&&e.length))process.exitCode=1;
}catch(e){console.error(String(e&&e.stack||e).split('\n').slice(0,2).join('\n'));for(const h of P)console.error(await h.page.evaluate(()=>JSON.stringify({role:Net.role,connected:Net.connected,status:Net.status,link:Net.link,peer:Net.peer&&Net.peer.id,err:__errs})).catch(x=>String(x)));process.exitCode=1;}
finally{for(const h of P)await h.close();server.close&&server.close();process.exit(process.exitCode||0);}
