import {KEY,STAGES,BRIDGES,NAMES,chief,EMPTY,clamp,createRun,advance} from './sim.js';
import {Orchestra} from './audio.js';
import {View} from './view.js';
import {Link} from './link.js';
const $=id=>document.getElementById(id),all=sel=>[...document.querySelectorAll(sel)];
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('bellwake.1.'+k))??d;}catch{return d;}};
const save=(k,v)=>{try{localStorage.setItem('bellwake.1.'+k,JSON.stringify(v));}catch{}};
const defaults={volume:.78,music:.62,flash:.72,shake:.62,effects:.85,quality:1};
const opts={...defaults};for(const [k,v] of Object.entries(read('options',{})))if(k in defaults&&Number.isFinite(v))opts[k]=clamp(v,k==='quality'?.55:0,1);
const orchestra=new Orchestra(opts);
let hero=read('hero','reed')==='flint'?'flint':'reed',sim=createRun([hero]),menu=true,mode='solo',lastEvent=0,chapterT=0,toastT=0,pauseView='',parentView='',localIndex=0,runId=0;
let latestGuest={...EMPTY},guestAt=0,netTimer=0,remoteEventSent=0,stageSeen=0,showingEnd='',endStats=false;
const held=new Set(),pressed=[0,0],touchVec=[0,0],previousPads=[[],[]];
const aKeys={KeyJ:KEY.attack,KeyK:KEY.parry,ShiftLeft:KEY.dash,ShiftRight:KEY.dash,Space:KEY.jump,KeyR:KEY.counter,KeyL:KEY.counter,KeyC:KEY.anchor,KeyF:KEY.use,Tab:KEY.focus};
const bKeys={KeyN:KEY.attack,KeyM:KEY.parry,Comma:KEY.dash,Period:KEY.counter,Slash:KEY.jump,Semicolon:KEY.anchor,Enter:KEY.use};
let view;try{view=new View($('world'),opts);}catch(e){$('error').hidden=false;$('error').textContent=e.message;throw e;}
const link=new Link(onNet,onLink);let orbitT=0,graphicsLost=false;
export const game={get sim(){return sim;},get view(){return view;},get mode(){return mode;},get menu(){return menu;},get link(){return link;}};
function other(k){return k==='reed'?'flint':'reed';}
function text(el,v){if(el.textContent!==v)el.textContent=v;}
function refreshTitle(){for(const b of all('[data-hero]'))b.setAttribute('aria-pressed',String(b.dataset.hero===hero));const checkpoint=read('checkpoint',0);$('resume-save').hidden=!(checkpoint>0&&checkpoint<=2);$('resume-save').textContent='Continue · '+(STAGES[checkpoint]?.region||'');}
function report(str,sec=1.4){text($('message'),str);toastT=sec;}
function chapter(name,small){$('chapter').hidden=false;text($('chapter').querySelector('small'),small);text($('chapter').querySelector('h2'),name);chapterT=2.22;}
function clearInput(){held.clear();pressed.fill(0);touchVec.fill(0);latestGuest={...EMPTY};}
function closePanel(){if($('panel').open)$('panel').close();pauseView='';parentView='';clearInput();}
function panel(name,back=''){
 parentView=back;pauseView=name;clearInput();for(const el of all('[data-view]'))el.hidden=el.dataset.view!==name;
 $('dismiss').hidden=name==='end';if(!$('panel').open)$('panel').showModal();
}
function dismiss(){if(pauseView==='end')return;if(parentView)panel(parentView);else closePanel();}
function title(reset=true){
 if(reset&&link.connected)link.send({t:'leave'});link.reset();hero=read('hero','reed')==='flint'?'flint':'reed';menu=true;mode='solo';localIndex=0;closePanel();clearInput();sim=createRun([hero]);view.reset();$('title').hidden=false;$('hud').hidden=true;$('touch').hidden=true;$('chapter').hidden=true;text($('message'),'');refreshTitle();
 $('invite').hidden=true;$('duo-start').hidden=true;text($('netstatus'),'');showingEnd='';orbitT=0;
}
function start(stage=0,kind='solo',netRun=0){
 orchestra.wake();closePanel();mode=kind;localIndex=kind==='guest'?1:0;runId=netRun||Math.floor(Math.random()*1e9);
 const pair=kind==='couch'||kind==='host'||kind==='guest';sim=createRun(pair?[hero,other(hero)]:[hero],stage,(Math.random()*4294967295)>>>0);
 if(stage>0&&kind!=='guest'){const gifts=read('gifts',[0,0]);if(Array.isArray(gifts)&&gifts.length===2){sim.upgrades=gifts.map(n=>clamp(n|0,0,2));for(const a of sim.players){a.max+=18*sim.upgrades[1];a.hp=a.max;}}}
 menu=false;view.reset();clearInput();lastEvent=0;remoteEventSent=0;netTimer=0;stageSeen=stage;showingEnd='';endStats=false;text($('message'),'');
 $('title').hidden=true;$('hud').hidden=false;const touch=matchMedia('(pointer:coarse)').matches;$('touch').hidden=!touch;document.body.classList.toggle('touching',touch);
 chapter(STAGES[stage].name,'BELL '+['I','II','III'][stage]+'  /  '+STAGES[stage].region.toUpperCase());partyHTML();
 if(kind==='host')link.send({t:'start',run:runId,stage,hero});if(kind!=='guest'){save('checkpoint',stage);save('gifts',sim.upgrades);}
}
function partyHTML(){const wrap=$('party');wrap.replaceChildren();sim.players.forEach((p,i)=>{const el=document.createElement('div');el.className='fighter'+(i?' ally':'');el.innerHTML='<strong></strong><label></label><div class="meter"><i></i></div>';wrap.append(el);});}
function showEnd(){
 const win=sim.status==='won';if(showingEnd===sim.status)return;showingEnd=sim.status;
 text($('endtag'),win?'ASCENT COMPLETE':'THE BELL FALLS SILENT');text($('endtitle'),win?'The water answers.':'Fallen at '+STAGES[sim.stage].region.toLowerCase()+'.');
 text($('endtext'),win?'All three bells carry across the water. The foundry is awake.':'Return to the threshold of this court.');
 const st=sim.stats;text($('stats'),st.parries+' parries  ·  '+st.carried+' carried  ·  '+st.counters+' resonance releases  ·  '+st.defeated+' fallen');
 text($('retry'),mode==='guest'?'Waiting for the host':win?'Begin another ascent':'Retry this court');$('retry').disabled=mode==='guest';
 if(win&&mode!=='guest'&&!endStats){save('checkpoint',0);save('wins',read('wins',0)+1);endStats=true;}panel('end');
}
function newEvent(e){if(e.n<=lastEvent)return;lastEvent=e.n;view.effect(e);orchestra.cue(e,sim.players[localIndex]);
 if(e.type==='parry'&&e.id===localIndex+1)report(e.carried?'Carried.':'Caught.',.64);
 if(e.type==='glassBreak')report('Wing lens shattered',.92);
 if(e.type==='release')report('Resonance released',.86);
 if(e.type==='altar')chapter(STAGES[sim.stage].bell,'THE COURT IS CLEAR');
 if(e.type==='bell')report('The bell wakes',1.1);
 if(e.type==='pin')report('Resonator planted',.8);
 if(e.type==='gift')report(e.gift===0?'Tempered edge · strike power increased':'Bronze vessel · vitality increased',2.6);
 if(e.type==='return')report('Back on the last span',1.1);
 if(e.type==='revive')report('Back on your feet',.9);
 if(e.type==='roar')chapter('The second toll','THE HOLLOW CROWN');
 if(e.type==='coda')chapter('Three voices, one tide.','THE LAST BELL');
}
function onNet(m){
 if(m.t==='leave'){title(false);panel('coop');text($('netstatus'),'Your partner left the ascent.');return;}
 if(link.role==='guest'&&m.t==='start'){
  hero=m.hero==='flint'?'flint':'reed';start(m.stage,'guest',m.run);return;
 }
 if(link.role==='guest'&&m.t==='frame'&&m.run===runId&&m.state){
  const s=m.state;sim={...s,events:[]};for(const e of m.fx||[])newEvent(e);return;
 }
 if(link.role==='host'&&m.t==='input'&&m.run===runId){
  latestGuest.x=clamp(+m.x||0,-1,1);latestGuest.z=clamp(+m.z||0,-1,1);latestGuest.press|=(m.press|0)&255;guestAt=performance.now();
 }
}
function onLink(str){text($('netstatus'),str);$('duo-start').hidden=!(link.connected&&link.role==='host');if(link.connected&&link.role==='guest')text($('netstatus'),'Connected. Your host starts the ascent.');
 if(!link.connected&&!menu&&mode==='guest'){title(false);panel('coop');text($('netstatus'),'Host disconnected.');}
 else if(!link.connected&&!menu&&mode==='host'){mode='solo';sim.players.length=1;partyHTML();if(!sim.players[0].live){sim.status='lost';}report('Partner disconnected',2);}
}
function frameToGuest(){
 const {events,...state}=sim;const fx=events.filter(e=>e.n>remoteEventSent);remoteEventSent=sim.serial;
 link.send({t:'frame',run:runId,state,fx});
}
function readPad(i){const list=Array.from(navigator.getGamepads?.()||[]).filter(Boolean),pad=list[i];
 if(!pad){previousPads[i]=[];return null;}
 const was=previousPads[i],now=pad.buttons.map(b=>!!b?.pressed),buttons=[[2,KEY.attack],[4,KEY.parry],[1,KEY.dash],[0,KEY.jump],[3,KEY.counter],[5,KEY.use],[6,KEY.anchor],[11,KEY.focus]];
 if(now[9]&&!was[9]&&!menu){if(pauseView==='pause')dismiss();else if(!pauseView)panel('pause');}
 if(menu&&!pauseView&&now[0]&&!was[0]){enterFromTitle();}else if(!pauseView)for(const [n,b] of buttons)if(now[n]&&!was[n])pressed[i]|=b;
 previousPads[i]=now;return pad;
}
function vector(i,pad){let x=0,f=0;if(i===0){x=+held.has('KeyD')-held.has('KeyA')+touchVec[0];f=+held.has('KeyW')-held.has('KeyS')-touchVec[1];}else{x=+held.has('ArrowRight')-held.has('ArrowLeft');f=+held.has('ArrowUp')-held.has('ArrowDown');}
 if(pad){x+=Math.abs(pad.axes[0])>.17?pad.axes[0]:0;f-=Math.abs(pad.axes[1])>.17?pad.axes[1]:0;}
 const len=Math.hypot(x,f);if(len>1){x/=len;f/=len;}const a=view.yaw;return {x:Math.sin(a)*f-Math.cos(a)*x,z:Math.cos(a)*f+Math.sin(a)*x,press:pressed[i]};
}
function hud(){
 const p=sim.players[localIndex]||sim.players[0],stage=STAGES[sim.stage];
 if($('party').children.length!==sim.players.length)partyHTML();
 sim.players.forEach((a,i)=>{const el=$('party').children[i];text(el.children[0],NAMES[a.kind]);text(el.children[1],a.live?Math.ceil(a.hp)+' / '+a.max:'DOWN');el.querySelector('i').style.width=(100*a.hp/a.max)+'%';});
 const loc=$('location');text(loc.children[0],'BELL '+['I','II','III'][sim.stage]+' / III');text(loc.children[1],stage.name);text(loc.children[2],sim.status==='fight'?'PASSAGE '+Math.max(1,sim.wave)+' / '+stage.waves.length:stage.region.toUpperCase());
 const boss=sim.enemies.find(e=>chief(e.kind)&&e.live);$('enemybar').hidden=!boss;if(boss){text($('enemybar').firstElementChild,NAMES[boss.kind]);$('lenses').hidden=boss.kind!=='glasswing';if(boss.kind==='glasswing')text($('lenses'),['Both lenses broken','◆  ◇   One wing lens','◆  ◆   Two wing lenses'][boss.lenses]);$('enemybar').querySelector('i').style.width=100*boss.hp/boss.max+'%';}
 const buddy=sim.players.find(a=>!a.live&&a!==p),bellNear=Math.hypot(p.x-sim.bell.x,p.z-sim.bell.z)<3.4;
 const use=mode==='couch'?'F / Enter':'F';
 let obj='';if(!p.live&&buddy!==p)obj='Downed · your partner can revive you';if(buddy&&p.live)obj=Math.hypot(p.x-buddy.x,p.z-buddy.z)<3?use+'  ·  Revive '+NAMES[buddy.kind]:'Reach your fallen partner';
 if(sim.status==='bell')obj=bellNear?use+'  ·  Ring '+stage.bell:'Approach the hanging bell';
 if(sim.status==='crossing'){obj=p.z<48?'Cross '+BRIDGES[sim.stage].name:p.z<51||Math.abs(p.x)<1.4?'Choose a relic · bronze bell or silver blade':sim.players.some(q=>q.live&&q.z<47)?'Wait for your partner at the gate':use+'  ·  Take '+(p.x<0?'tempered edge (+15% damage)':'bronze vessel (+18 vitality)');}text($('objective'),obj);
 const lesson=p.shard?'Strike  ·  Send the caught shard':boss?.kind==='glasswing'&&boss.lenses>0?'Parry the flying shard, then strike to return it.':sim.status==='crossing'?'Space  ·  Jump the broken spans':sim.stage===0&&sim.stats.parries===0&&sim.t<24?'Right-click when the weapon flashes white.':p.returnT>0?'Left-click  ·  Riposte':sim.stage===1&&sim.wave<=1?'The furnace marks the floor. Jump, dash or parry.':p.charge>=2&&!p.anchor?'C plants a resonator. R rings it from anywhere.':sim.stage===0&&sim.t<13?'WASD  Move     Shift  Dash     Left-click  Strike':'';
 text($('lesson'),lesson);const n=p.charge;for(let i=0;i<6;i++)$('chimes').children[i].classList.toggle('on',i<n);text($('res').lastElementChild,n>=2?'R  ·  Release':'Catch blows to charge');
 const target=sim.enemies.find(e=>e.id===p.focus&&e.live),pt=target&&view.r.project(target.x,target.kind==='abbot'?3.65:2.60,target.z);$('reticle').hidden=!pt;if(pt){$('reticle').style.left=pt[0]+'px';$('reticle').style.top=pt[1]+'px';}
 const incoming=sim.enemies.find(e=>e.live&&(e.act==='wind'||e.act==='strike')&&e.target===p.id),arrow=$('direction');arrow.hidden=true;
 if(incoming){const q=view.r.project(incoming.x,1.3,incoming.z);if(!q||q[0]<32||q[0]>innerWidth-32||q[1]<0||q[1]>innerHeight){const turn=Math.atan2(incoming.x-p.x,incoming.z-p.z)-view.yaw;arrow.hidden=false;arrow.style.left=(50-37*Math.sin(turn))+'%';arrow.style.top=(50-27*Math.cos(turn))+'%';arrow.style.transform='translate(-50%,-50%) rotate('+(-turn)+'rad)';}}
 if(stageSeen!==sim.stage){stageSeen=sim.stage;chapter(stage.name,'BELL '+['I','II','III'][sim.stage]+' / '+stage.region.toUpperCase());if(mode!=='guest'){save('checkpoint',sim.stage);save('gifts',sim.upgrades);}}
 if(sim.status==='won'||sim.status==='lost')showEnd();
}
let prev=0,acc=0,uiT=0;const fixed=1/90;
function loop(now){
 requestAnimationFrame(loop);if(graphicsLost)return;const dt=Math.min(.09,(now-(prev||now))*.001);prev=now;const pad=readPad(0),second=mode==='couch'?readPad(1):null;
 const playing=!menu&&(!pauseView||mode==='host'||mode==='guest');if(playing){
  if(!pauseView){const steer=+held.has('KeyE')-held.has('KeyQ')+(pad&&Math.abs(pad.axes[2])>.17?pad.axes[2]:0);
   if(steer){view.yaw+=steer*dt*1.9;orbitT=.85;}else orbitT=Math.max(0,orbitT-dt);
   const actor=sim.players[localIndex],waypoint=actor?.focus===-1,focus=waypoint?(sim.status==='crossing'?{x:0,z:57}:sim.bell):actor&&sim.enemies.find(e=>e.id===actor.focus&&e.live);
   if(focus&&!orbitT&&mode!=='couch'){const dist=Math.hypot(focus.x-actor.x,focus.z-actor.z),aim=Math.atan2(focus.x-actor.x,focus.z-actor.z)+(waypoint?0:Math.min(.80,2.5/Math.max(dist,1.3)));
    view.yaw+=Math.atan2(Math.sin(aim-view.yaw),Math.cos(aim-view.yaw))*(1-Math.exp(-dt*5.5));}}
  const a=pauseView?{...EMPTY}:vector(0,pad),b=pauseView?{...EMPTY}:vector(1,second);netTimer+=dt;
  if(mode==='guest'){if(netTimer>=1/35||a.press){link.send({t:'input',run:runId,...a});netTimer=0;pressed[0]=0;}}
  else{acc=Math.min(acc+dt,.14);let i=0;const remote={...latestGuest};if(now-guestAt>450){remote.x=remote.z=0;}
   while(acc>=fixed){advance(sim,fixed,[a,mode==='host'?remote:b]);acc-=fixed;i++;a.press=b.press=remote.press=0;}
   if(i){pressed.fill(0);latestGuest.press=0;}
   for(const e of sim.events)if(e.n>lastEvent)newEvent(e);
   if(mode==='host'&&netTimer>=1/24){frameToGuest();netTimer=0;}
  }
 }
 if(menu||playing||uiT<=0)view.render(sim,dt,menu,localIndex,hero,mode==='guest',mode==='couch');
 orchestra.tick(sim,playing&&sim.status!=='lost'&&sim.status!=='won'&&!pauseView);
 if(!menu&&(uiT-=dt)<=0){hud();uiT=.05;}
 if(chapterT>0&&(chapterT-=dt)<=0)$('chapter').hidden=true;if(toastT>0&&(toastT-=dt)<=0)text($('message'),'');
}
for(const b of all('[data-hero]'))b.onclick=()=>{hero=b.dataset.hero;save('hero',hero);refreshTitle();};
for(const b of all('[data-panel]'))b.onclick=()=>panel(b.dataset.panel,!menu?'pause':'');
function enterFromTitle(stage=0){if(link.connected&&link.role==='guest'){panel('coop');return;}if(!link.connected&&link.role!=='solo')link.reset();start(stage,link.connected?'host':'solo');}
$('begin').onclick=()=>enterFromTitle();$('resume-save').onclick=()=>enterFromTitle(read('checkpoint',0));
$('pause').onclick=()=>panel('pause');$('dismiss').onclick=dismiss;$('panel').addEventListener('cancel',e=>{e.preventDefault();dismiss();});$('unpause').onclick=closePanel;
for(const b of all('.back-title'))b.onclick=()=>title();
$('retry').onclick=()=>{if(mode!=='guest')start(sim.status==='won'?0:sim.stage,mode);};
$('couch').onclick=()=>{link.reset();start(0,'couch');};$('duo-start').onclick=()=>{if(link.connected&&link.role==='host')start(0,'host');};
const safe=fn=>async()=>{try{await fn();}catch(e){text($('netstatus'),e.message||String(e));}};
$('host').onclick=safe(async()=>{const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',bytes=crypto.getRandomValues(new Uint8Array(5)),code=Array.from(bytes,b=>chars[b%chars.length]).join('');$('roomcode').value=code;text($('roomlabel'),code);$('invite').hidden=false;await link.room('host',code);});
$('join').onclick=safe(async()=>{const code=$('roomcode').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<4)throw Error('Enter the room code from your partner.');await link.room('guest',code);});
$('offer').onclick=safe(async()=>{text($('netstatus'),'Creating a direct invite…');$('code').value=await link.offer();text($('netstatus'),'Send this invite to your partner.');});
$('reply').onclick=safe(async()=>{const v=$('code').value;text($('netstatus'),'Creating your reply…');$('code').value=await link.reply(v);text($('netstatus'),'Send this reply to the host.');});
$('accept').onclick=safe(async()=>{await link.accept($('code').value);text($('netstatus'),'Connecting…');});
async function copy(value){try{await navigator.clipboard.writeText(value);text($('netstatus'),'Copied.');}catch{$('code').value=value;$('code').focus();$('code').select();text($('netstatus'),'Select and copy the code.');}}
$('copycode').onclick=()=>copy($('code').value);$('copyroom').onclick=()=>{const u=new URL('.',document.baseURI);u.searchParams.set('room',$('roomcode').value);copy(u.href);};
const labels={volume:'Master volume',music:'Music',effects:'Particles and trails',flash:'Parry blackout',shake:'Camera shake',quality:'Render scale'};
for(const [k,label] of Object.entries(labels)){
 const row=document.createElement('label');row.className='setting';const cap=document.createElement('span'),input=document.createElement('input'),out=document.createElement('output');cap.textContent=label;input.type='range';input.min=k==='quality'?'55':'0';input.max=100;input.value=Math.round(opts[k]*100);out.value=input.value+'%';
 input.oninput=()=>{opts[k]=+input.value/100;out.value=input.value+'%';save('options',opts);orchestra.mix();};row.append(cap,input,out);$('settings').append(row);
}
for(let i=0;i<6;i++)$('chimes').append(document.createElement('i'));
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(pauseView&&$('panel').open)return;if(!menu){e.preventDefault();panel('pause');}return;}
 if(menu||pauseView)return;if(aKeys[e.code]||bKeys[e.code]||['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code))e.preventDefault();
 held.add(e.code);if(e.repeat)return;if(aKeys[e.code])pressed[0]|=aKeys[e.code];if(mode==='couch'&&bKeys[e.code])pressed[1]|=bKeys[e.code];
});window.addEventListener('keyup',e=>held.delete(e.code));
window.addEventListener('blur',()=>{clearInput();if(!menu&&!pauseView&&(mode==='solo'||mode==='couch'))panel('pause');});
let drag=null;const canvas=$('world');canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{if(menu||pauseView)return;orchestra.wake();canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX};if(e.pointerType!=='touch')pressed[0]|=e.button===2?KEY.parry:e.button===1?KEY.focus:KEY.attack;e.preventDefault();});
canvas.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId&&!pauseView){view.yaw-=(e.clientX-drag.x)*.006;drag.x=e.clientX;orbitT=.85;}});canvas.addEventListener('lostpointercapture',()=>drag=null);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();graphicsLost=true;$('error').hidden=false;text($('error'),'Graphics paused. Waiting for the browser to restore the display.');if(!menu&&!pauseView)panel('pause');});
canvas.addEventListener('webglcontextrestored',()=>{try{view=new View(canvas,opts);graphicsLost=false;prev=0;$('error').hidden=true;}catch(e){text($('error'),e.message);}});
for(const btn of all('[data-key]'))btn.onpointerdown=e=>{e.preventDefault();pressed[0]|=+btn.dataset.key;};
const stick=$('stick');function joy(e){const b=stick.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*.42),y=(e.clientY-b.top-b.height/2)/(b.height*.42),k=Math.max(1,Math.hypot(x,y));touchVec[0]=x/k;touchVec[1]=y/k;stick.firstElementChild.style.transform='translate('+touchVec[0]*26+'px,'+touchVec[1]*26+'px)';}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joy(e);};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joy(e);};stick.onlostpointercapture=()=>{touchVec.fill(0);stick.firstElementChild.style.transform='';};
refreshTitle();requestAnimationFrame(loop);
const invite=new URLSearchParams(location.search).get('room');if(invite){panel('coop');$('roomcode').value=invite.slice(0,6).toUpperCase();text($('netstatus'),'Your host invited you. Choose Join when ready.');}

