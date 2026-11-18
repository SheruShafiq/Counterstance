import assert from 'node:assert/strict';
import {playwright} from '../dev/headless.mjs';
import fs from 'node:fs';
import path from 'node:path';

const evidence=process.env.AFTERLIGHT_EVIDENCE;
const base=process.env.AFTERLIGHT_URL||'http://localhost:8794/';
const url=s=>new URL(s,base).href;
const browser=await playwright().chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const errors=new Set(),results={};
async function pageAt(viewport={width:1280,height:768}){
  const page=await browser.newPage({viewport});
  page.on('pageerror',e=>errors.add(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/frame |Shader Error|TypeError|ReferenceError/.test(m.text()))errors.add(m.text());});
  page.setDefaultTimeout(30000);
  return page;
}
async function ready(page){
  await page.waitForFunction(()=>typeof MeridianLine!=='undefined'&&Game.state==='play');
}
async function snap(page,name){
  if(evidence){fs.mkdirSync(evidence,{recursive:true});await page.screenshot({path:path.join(evidence,name+'.jpg'),quality:90});}
}
async function advance(page,n){await page.evaluate(n=>{for(let i=0;i<n;i++)Game.tick(1/120);Game.draw(1/60);},n);}
async function verifyHero(page,hero){
  await page.evaluate(()=>{Game.frame=()=>{};Input.clear();});
  const caught=await page.evaluate(()=>{
    for(let i=0;i<2100;i++){Game.tick(1/120);if(ParryTeach.held||Combat.pending.some(v=>v.s.kind==='melee'))return {hp:Player.hp,t:Time.real};}
    throw Error('No melee reached the player: '+JSON.stringify(Enemies.list.map(e=>[e.type,e.state,e.x,e.z])));
  });
  await page.mouse.move(585,390);
  await page.mouse.down({button:'right'});await page.evaluate(()=>{for(let i=0;i<45&&!MeridianFight.ready;i++)Game.tick(1/120);});await page.mouse.up({button:'right'});
  assert.ok(await page.evaluate(()=>MeridianFight.ready),'melee read opens return');
  await advance(page,9);
  await page.mouse.down();await advance(page,3);await page.mouse.up();
  const move=await page.evaluate(()=>Player.attack?.key);assert.equal(move,hero==='vee'?'meridianEdge':'meridianRam');
  const attack=await page.evaluate(()=>{
    let landed=false,hold=0;
    for(let i=0;i<115;i++){Game.tick(1/120);if(Player.attack?.meridianContact)landed=true;
      if(Player.attack?.meridianContact && !hold){hold=1;Game.draw(1/60);}
    }
    return {landed,hp:Player.hp,returns:MeridianFight.count,streak:Combat.streak};
  });
  assert.ok(attack.landed,'return stroke hit the opponent');assert.equal(attack.hp,caught.hp);assert.equal(attack.returns,1);
  await snap(page,hero+'-play');
  const origin=await page.evaluate(()=>{Game.start(1);return [Player.x,Player.z];});
  await page.keyboard.down('w');await advance(page,45);await page.keyboard.up('w');
  const moved=await page.evaluate(([x,z])=>Math.hypot(Player.x-x,Player.z-z),origin);assert.ok(moved>.15,'run input moved '+moved+' metres on a fresh platform');
  await page.keyboard.down('Space');await advance(page,12);await page.keyboard.up('Space');await advance(page,18);
  const height=await page.evaluate(()=>Player.y);assert.ok(height>.08,'jump input');
  return {move,attack,jumpHeight:+height.toFixed(2)};
}
try{
  const p=await pageAt();
  await p.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await p.goto(base);await snap(p,'departures');
  await p.getByRole('button',{name:/Campaign/}).click();assert.match(await p.locator('#play').getAttribute('href'),/#story/);
  await p.getByRole('button',{name:/Playground/}).click();assert.match(await p.locator('#play').getAttribute('href'),/#playground/);
  await p.getByRole('button',{name:/Meridian Line/}).click();
  await p.locator('#play').click();await p.locator('#fn-ok').waitFor();
  await p.waitForFunction(()=>typeof Loading!=='undefined'&&typeof Game!=='undefined'&&Game.state==='title');
  await p.waitForTimeout(1800);assert.equal(await p.evaluate(()=>Game.state),'title');
  await p.locator('#fn-ok').click();await ready(p);results.vee=await verifyHero(p,'vee');
  // Advance encounter bookkeeping using the same death/clear callbacks as a real kill; damage is supplied by the fixture.
  results.route=await p.evaluate(()=>{
    ParryTeach.off=true;
    const names=[];let pulseSeen=false;
    for(let wave=1;wave<=6;wave++){
      if(Game.wave!==wave)throw Error('Wrong wave '+Game.wave+' at '+wave);
      names.push(Arcade.plan.name);
      for(let frame=0;frame<6000&&Game.wave===wave&&!MeridianLine.finished;frame++){
        Game.tick(1/120);
        if(wave===4&&MeridianLine.pass)pulseSeen=true;
        if(wave===4&&Game.waveT<5.4)continue;
        for(const e of [...Enemies.list])if(e.alive&&e.state!=='spawn')e.takeHit({dmg:100000,power:2,dir:[0,1],kind:'slash'});
      }
    }
    return {names,pulseSeen,result:document.querySelector('#line-result').open};
  });
  assert.equal(results.route.names.length,6);assert.ok(results.route.pulseSeen&&results.route.result);
  await snap(p,'terminus');await p.getByRole('button',{name:'Continue to endless'}).click();assert.equal(await p.evaluate(()=>Game.wave),7);
  results.rail=await p.evaluate(()=>{
    const tests={};
    for(const action of ['stand','parry','air']){
      Game.start(4);Game.queue=[{type:'ronin',opts:{},t:900}];Player.z=0;
      for(let i=0;i<1500;i++){
        Game.tick(1/120);
        const pass=MeridianLine.pass;if(!pass||pass.age<2.66)continue;
        if(action==='air'){Player.y=2.2;Player.vy=0;Player.onGround=false;}
        if(action==='parry')Input.press('parry');
        for(let j=0;j<40;j++)Game.tick(1/120);
        tests[action]={hp:Player.hp,streak:Combat.streak};break;
      }
    }return tests;
  });
  assert.ok(results.rail.stand.hp<100);assert.equal(results.rail.air.hp,100);assert.equal(results.rail.parry.streak,1);
  await p.goto(base);await p.getByRole('button',{name:'Clyde',exact:true}).click();await p.locator('#play').click();await ready(p);results.clyde=await verifyHero(p,'clyde');
  results.sound=await p.evaluate(()=>{
    const out={};for(const name of ['returnBlade','returnPalm','railSignal','railContact','arrivalBell']){
      const a=MeridianSound.render(name);let peak=0,rms=0;for(const v of a){peak=Math.max(peak,Math.abs(v));rms+=v*v;}out[name]={ms:Math.round(a.length/24),peakDb:+(20*Math.log10(peak)).toFixed(1),rmsDb:+(10*Math.log10(rms/a.length)).toFixed(1)};}return out;
  });
  for(const v of Object.values(results.sound))assert.ok(v.peakDb<0&&v.rmsDb>-60);
  await p.goto(url('play.html#playground/1/vee'));await p.waitForFunction(()=>Game.state==='play'&&Game.mode==='playground');
  await p.goto(url('play.html#story/vee'));await p.waitForFunction(()=>typeof Prologue!=='undefined'&&(Prologue.live||Game.mode==='campaign'));results.story=await p.evaluate(()=>({chapters:CHAPTERS.length,prologue:Prologue.live,mode:Game.mode}));
  assert.equal(results.story.chapters,7);
  await p.close();
  const small={width:640,height:360},a=await pageAt(small),b=await pageAt(small);
  await Promise.all([a.goto(url('play.html?agent#arcade/4/vee')),b.goto(url('play.html?agent#arcade/1/clyde'))]);await Promise.all([ready(a),ready(b)]);
  // Both peers run their normal clock and transport. The preceding tests cover drawing, which can starve two software-rendered tabs.
  await Promise.all([a,b].map(page=>page.evaluate(()=>{Game.draw=()=>{};})));
  const offer=await a.evaluate(()=>Net.host());const answer=await b.evaluate(offer=>Net.join(offer),offer);await a.evaluate(answer=>Net.accept(answer),answer);
  await Promise.all([a.waitForFunction(()=>Net.connected),b.waitForFunction(()=>Net.connected)]);
  await a.evaluate(()=>Game.start(4));await b.waitForFunction(()=>Game.wave===4);
  await b.waitForFunction(()=>MeridianLine.pass!==null,null,{timeout:40000});
  results.coop=await b.evaluate(()=>({role:Net.role,wave:Game.wave,rail:MeridianLine.pass.id,connected:Net.connected,coopClock:Time.coop,hero:Player.hero,opponents:Net.remote.size}));
  assert.ok(results.coop.coopClock&&results.coop.opponents>0);
  await a.evaluate(()=>Game.start(6));await b.waitForFunction(()=>Game.wave===6);
  await a.evaluate(()=>{Arcade.onCleared();Game.skipBreak();});await b.waitForFunction(()=>document.querySelector('#line-result').open);
  await a.getByRole('button',{name:'Continue to endless'}).click();
  try{await b.waitForFunction(()=>Game.wave===7&&!document.querySelector('#line-result').open,null,{timeout:12000});}
  catch(e){for(const p of [a,b])console.error(await p.evaluate(()=>({wave:Game.wave,role:Net.role,status:Net.status,state:Game.state,card:Arcade.card0,n:Game.interT,modal:document.querySelector('#line-result').open,done:MeridianLine.finished})));throw e;}
  results.coop.continued=true;
  await a.evaluate(()=>Game.startPlayground(0));await b.waitForFunction(()=>Game.mode==='playground');
  await b.evaluate(()=>{window.answers=[];const cb=Game.onParry;Game.onParry=function(s,manual){answers.push(manual);return cb.call(this,s,manual);};});
  const target=await b.evaluate(()=>[Player.x,Player.y,Player.z]);
  const id=await a.evaluate(()=>Combat.newBarrage(null,3,'ranged'));
  const deliver=i=>a.evaluate(({target,id,i})=>{const [x,y,z]=target;Net.strikeRemote(null,{kind:'wave',weight:'medium',dmg:10,x,y:y+.4,z,fx:x,fy:y+.35,fz:z-3,barrage:id,index:i});},{target,id,i});
  await b.mouse.click(590,385,{button:'right'});await deliver(0);await b.waitForFunction(()=>Combat.flow.active);
  await b.waitForFunction(()=>Time.game>Combat.chainUntil+.17);await deliver(1);await deliver(2);
  await b.waitForFunction(()=>answers.length===3);await a.evaluate(id=>Combat.finish(id),id);await b.waitForFunction(()=>!Combat.flow.active);
  results.coop.volley=await b.evaluate(()=>answers);assert.deepEqual(results.coop.volley,[true,false,false]);
  assert.deepEqual([...errors],[]);console.log(JSON.stringify(results,null,2));
}finally{
  await browser.close();
  if(errors.size)console.error([...errors].join('\n').slice(0,2500));
}

