import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {playwright} from '../headless.mjs';
import {driverSource} from './bellwake-playtest.mjs';
import {BRIDGES,KEY} from '../../bellwake/sim.js';
const url=process.env.BELLWAKE_URL||'http://localhost:8795/',out=process.env.BELLWAKE_EVIDENCE,capture=process.env.BELLWAKE_CAPTURE;
const browser=await playwright().chromium.launch({channel:'chromium',args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']});
const errors=[],foreign=[],records={};
async function page(width=1280,height=720){
 const p=await browser.newPage({viewport:{width,height}});p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{const u=new URL(r.url());if(u.origin===new URL(url).origin&&r.status()>=400)errors.push(r.status()+' '+u.pathname);if(u.origin===new URL(url).origin&&!u.pathname.startsWith(new URL(url).pathname.replace(/\/?$/,'/')))foreign.push(u.pathname);});
 await p.goto(url);await p.waitForFunction(async()=>(await import('./game.js')).game.view.r.hasMatte===1);
 return p;
}
async function shot(p,name){if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,name+'.jpg'),quality:92});}}
async function stats(p){return p.evaluate(async()=>{const {game:g}=await import('./game.js'),s=g.sim;return {mode:g.mode,status:s.status,t:s.t,stage:s.stage,wave:s.wave,hs:s.players.map(p=>[p.id,p.kind,p.hp,p.act,p.x,p.z,p.anchor]),stats:s.stats,upgrades:s.upgrades,serial:s.serial};});}
async function solo(){
 const p=await page();await shot(p,'title');await p.getByRole('button',{name:'Settings'}).click();await p.getByLabel('Camera shake').fill('55');await p.click('#dismiss');
 if(capture)await p.evaluate(()=>{
  const connect=AudioNode.prototype.connect;AudioNode.prototype.connect=function(...a){const value=connect.apply(this,a);
   if(a[0]===this.context.destination&&!window.take){const sink=this.context.createMediaStreamDestination();connect.call(this,sink);const stream=document.querySelector('canvas').captureStream(50);for(const t of sink.stream.getAudioTracks())stream.addTrack(t);
    const rec=window.take=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:4200000}),parts=[];rec.ondataavailable=e=>parts.push(e.data);
    window.movie=new Promise(ok=>rec.onstop=async()=>{const bytes=new Uint8Array(await new Blob(parts).arrayBuffer());let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));ok(btoa(s));});
    window.takeAt=performance.now();rec.start(1000);
   }return value;
  };
 });
 await p.click('#begin');await p.waitForFunction(async()=>{const {game}=await import('./game.js');return game.sim.enemies.length>0;});
 await p.keyboard.press('c');await p.waitForFunction(async()=>(await import('./game.js')).game.sim.players[0].anchor!==null);
 await p.keyboard.press('c',{delay:25});await p.keyboard.down('d');await p.waitForTimeout(250);await p.keyboard.up('d');await p.mouse.click(580,385,{button:'middle'});await shot(p,'court');
 await p.evaluate(async({src,bridges,keys})=>{
  const {game:g}=await import('./game.js'),decide=new Function('BRIDGES','KEY',src+';return command;')(bridges,keys);
  const down=new Set();const map=[[keys.attack,'KeyJ'],[keys.parry,'KeyK'],[keys.counter,'KeyR'],[keys.jump,'Space'],[keys.use,'KeyF']];
  const fire=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
  const wanted=(code,val)=>{if(val&&!down.has(code)){down.add(code);fire('keydown',code);}if(!val&&down.has(code)){down.delete(code);fire('keyup',code);}};
  function drive(){
   const s=g.sim;if(s.status==='won'||s.status==='lost')return;
   const c=decide(s,s.players[0],bridges,keys),a=g.view.yaw,x=-c.x*Math.cos(a)+c.z*Math.sin(a),z=c.x*Math.sin(a)+c.z*Math.cos(a);
   if(!s.players[0].focus&&s.enemies.some(e=>e.live)&&s.status==='fight'){fire('keydown','Tab');fire('keyup','Tab');}
   wanted('KeyW',z>.17);wanted('KeyS',z<-.17);wanted('KeyD',x>.17);wanted('KeyA',x<-.17);
   for(const [bit,code] of map)if(c.press&bit){fire('keydown',code);fire('keyup',code);}
   requestAnimationFrame(drive);
  }drive();
 },{src:driverSource,bridges:BRIDGES,keys:KEY});
 const evidence=new Set();let ticks=0;while(ticks++<270){await p.waitForTimeout(580);const v=await p.evaluate(async()=>{
  const {game:g}=await import('./game.js'),s=g.sim,boss=s.enemies.find(e=>['warden','ox','abbot'].includes(e.kind)&&e.live&&e.act!=='arrive'),pt=boss&&g.view.r.project(boss.x,1.3,boss.z);return {status:s.status,t:s.t,wall:window.takeAt?(performance.now()-window.takeAt)*.001:null,stage:s.stage,wave:s.wave,chief:pt&&pt[0]>80&&pt[0]<innerWidth-80?boss.kind:null,phase:s.enemies.find(e=>e.kind==='abbot')?.phase,z:s.players[0].z,hp:s.players[0].hp,gl:g.view.r.g.getError(),calls:g.view.r.calls};});
  assert.equal(v.gl,0);
  const tag=v.status==='crossing'&&v.z>25&&v.z<43?'bridge-'+v.stage:v.chief==='abbot'&&v.phase===2?'second-toll':v.chief;
  if(tag&&!evidence.has(tag)){evidence.add(tag);records[tag]={time:v.t,clipTime:v.wall,calls:v.calls};await shot(p,tag);}
  if(v.status==='won'||v.status==='lost')break;
 }
 records.solo=await stats(p);assert.equal(records.solo.status,'won',JSON.stringify(records.solo));await p.locator('[data-view=end]').waitFor();await shot(p,'ending');
 if(capture){const b64=await p.evaluate(()=>{window.take.stop();return window.movie;});fs.writeFileSync(capture,Buffer.from(b64,'base64'));}
 await p.locator('[data-view=end] .back-title').click();await p.getByRole('button',{name:/Flint/}).click();await p.getByRole('button',{name:'Play together'}).click();await p.locator('#couch').click();await p.keyboard.down('ArrowRight');await p.waitForTimeout(350);await p.keyboard.up('ArrowRight');await p.keyboard.press('n');
 records.couch=await stats(p);assert.equal(records.couch.hs.length,2);assert.ok(records.couch.hs[1][4]<1.75);await p.close();
}
async function coop(){
 const a=await page(700,450),b=await page(700,450);
 for(const p of [a,b]){await p.getByRole('button',{name:'Play together'}).click();await p.locator('summary').click();}
 await a.click('#offer');await a.waitForFunction(()=>document.querySelector('#code').value.length>50);
 const offer=await a.locator('#code').inputValue();await b.locator('#code').fill(offer);await b.click('#reply');await b.waitForFunction(v=>document.querySelector('#code').value!==v,offer);await a.locator('#code').fill(await b.locator('#code').inputValue());await a.click('#accept');await a.locator('#duo-start').waitFor();await a.click('#duo-start');
 await b.waitForFunction(async()=>(await import('./game.js')).game.mode==='guest');await b.keyboard.press('c');
 await a.waitForFunction(async()=>(await import('./game.js')).game.sim.players[1].anchor!==null);
 await b.keyboard.down('w');await b.waitForTimeout(370);await b.keyboard.up('w');await b.keyboard.press('Space');await b.keyboard.press('j');
 await a.waitForFunction(async()=>(await import('./game.js')).game.sim.events.some(e=>e.type==='swing'&&e.id===2));const h=await stats(a),g=await stats(b);
 assert.equal(h.mode,'host');assert.equal(g.mode,'guest');assert.ok(h.hs[1][5]>-2.5);assert.ok(Math.abs(h.hs[1][5]-g.hs[1][5])<1);
 records.net={host:h.mode,guest:g.mode,guestHero:g.hs[1][1],guestMoved:h.hs[1][5]+3,anchorSeen:!!h.hs[1][6],remoteSwing:true};await shot(b,'partner');await b.close();await a.close();
}
try{
 if(!process.argv.includes('--coop-only'))await solo();if(!process.argv.includes('--solo-only'))await coop();
 assert.deepEqual(errors,[]);assert.deepEqual(foreign,[]);console.log(JSON.stringify(records,null,2));if(out)fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify(records,null,2)+'\n');
}finally{await browser.close();if(errors.length)console.error(errors);}

