export const KEY={attack:1,parry:2,dash:4,counter:8,jump:16,use:32,focus:64,anchor:128};
export const EMPTY={x:0,z:0,press:0};
export const STAGES=[
 {name:'The drowned court',region:'Low water',color:[.40,.54,.54],sky:[.045,.115,.147],light:[1,.74,.46],waves:[['vigil'],['glasswing'],['vigil','needle'],['keeper','vigil'],['warden']],bell:'The Wake Bell'},
 {name:'House of cinders',region:'The foundry',color:[.51,.36,.29],sky:[.13,.062,.072],light:[1,.52,.27],waves:[['needle','keeper'],['cantor','vigil'],['keeper','needle','cantor'],['ox']],bell:'The Furnace Bell'},
 {name:'The hollow crown',region:'High belfry',color:[.40,.45,.57],sky:[.07,.074,.15],light:[.94,.75,.62],waves:[['cantor','needle'],['abbot']],bell:'The Last Bell'}
];
export const NAMES={reed:'Reed',flint:'Flint',glasswing:'The Glasswing',vigil:'Salt vigil',needle:'Thread dancer',keeper:'Kiln keeper',cantor:'Ash cantor',warden:'The Ferry Warden',ox:'The Crucible Ox',abbot:'Abbess of the Hollow Crown'};
export const chief=k=>k==='glasswing'||k==='warden'||k==='ox'||k==='abbot';
export const BRIDGES=[
 {name:'The pilgrim sluice',pieces:[[13.3,23,0,0,4.6],[24.45,31.8,0,-2.5,3.9],[33.15,41.5,-2.5,.5,3.8],[42.9,49,.5,0,4.3],[49,57.5,0,0,12]]},
 {name:'The casting run',pieces:[[13.3,21.9,0,0,4.4],[23.55,30.3,0,3.0,3.65],[31.95,38.8,3,1.3,3.45],[40.45,48.5,1.3,0,4.0],[48.5,57.5,0,0,12]]}
];
export function bridgeAt(stage,x,z){for(const [a,b,x0,x1,w] of BRIDGES[stage].pieces){if(z<a||z>b)continue;const mid=x0+(x1-x0)*(z-a)/(b-a);if(Math.abs(x-mid)<=w*.5+.06)return true;}return false;}
export const SPECS={
 reed:{hp:100,speed:5.6,reach:2.95,dmg:18},flint:{hp:120,speed:4.95,reach:3.1,dmg:24},
 glasswing:{hp:106,speed:3.25,reach:15,dmg:14},vigil:{hp:46,speed:2.75,reach:2.85,dmg:13},needle:{hp:38,speed:3.48,reach:2.65,dmg:9},
 keeper:{hp:83,speed:2.06,reach:3.45,dmg:19},cantor:{hp:42,speed:2.22,reach:10,dmg:13},warden:{hp:155,speed:3.05,reach:3.8,dmg:15},ox:{hp:208,speed:2.20,reach:3.7,dmg:20},abbot:{hp:285,speed:2.45,reach:4.1,dmg:19}
};
const PI=Math.PI,TAU=PI*2;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
function rand(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
function event(s,type,a,extra={}){s.events.push({n:++s.serial,type,x:a.x,y:a.y||0,z:a.z,id:a.id,at:s.t,...extra});if(s.events.length>96)s.events.shift();}
function make(id,kind,x,z,squad){
 const p=SPECS[kind];return {id,kind,squad,x,z,y:0,vy:0,vx:0,vz:0,yaw:squad?PI:0,hp:p.hp,max:p.hp,act:'idle',age:0,dur:1,live:true,cd:.7,freeze:0,mark:0,combo:0,chain:0,volley:0,wall:-1,wallLeft:0,focus:0,charge:0,returnT:0,guardCd:0,dashCd:0,pace:0,step:0,hit:false,buffer:0,bufferT:0,revive:0,phase:1,pattern:0,openT:0,anchor:null,anchorCd:0};
}
function state(a,act,dur){a.act=act;a.dur=dur;a.age=0;a.hit=false;}
function face(a,b){if(b)a.yaw=bearing(a,b);}
function nearest(a,list,can=()=>true){let best=null,d=1e8;for(const b of list){if(!b.live||b===a||!can(b))continue;const k=dist(a,b);if(k<d){d=k;best=b;}}return best;}
function move(a,vx,vz,dt,k=13){a.vx=damp(a.vx,vx,k,dt);a.vz=damp(a.vz,vz,k,dt);a.x+=a.vx*dt;a.z+=a.vz*dt;}
function lunge(a,power,dt){move(a,Math.sin(a.yaw)*power,Math.cos(a.yaw)*power,dt,23);}
function boundary(a,s){if(s?.status==='crossing'&&a.z>10&&Math.abs(a.x)<9){a.z=Math.min(58,a.z);return;}const d=Math.hypot(a.x,a.z);if(d>13.7){a.x*=13.7/d;a.z*=13.7/d;}}
export function createRun(kinds=['reed'],stage=0,seed=815){
 const s={seed,t:0,stage:clamp(stage,0,2),wave:0,nextId:10,serial:0,events:[],players:kinds.map((k,i)=>make(i+1,k,i?2:0,-3,0)),enemies:[],pulses:[],bolts:[],hazards:[],status:'fight',inter:.85,hazardT:9,turn:0,upgrades:[0,0],crossTime:0,stats:{parries:0,carried:0,defeated:0,bells:0,counters:0},bell:{x:0,z:8.3},checkpoint:stage};
 for(const p of s.players){p.guardCd=0;p.dashCd=0;}return s;
}
function spawnWave(s){
 const set=STAGES[s.stage].waves[s.wave];if(!set)return;
 const roster=set.slice();if(s.players.length>1&&!['abbot','glasswing'].includes(set[0])&&s.wave>0)roster.push('vigil');
 for(let i=0;i<roster.length;i++){
  const k=roster[i],spread=(i-(roster.length-1)/2)*3.8;
  const startX=s.wave===0||k==='abbot'?spread:s.wave%2?-7.4+spread*.45:6.7+spread*.42;
  const startZ=s.wave===0||k==='abbot'?6.2+(i%2)*2:s.wave%2?2+spread*.8:-5.5+spread*.85;
  const p=make(s.nextId++,k,startX,startZ,1);
  if(k==='glasswing'){p.x=s.players.reduce((sum,q)=>sum+q.x,0)>=0?-6:6;p.z=3.8;p.lenses=2;p.style=4;face(p,nearest(p,s.players));}
  if(s.players.length>1)p.hp=p.max=Math.round(p.hp*(k==='abbot'?1.55:1.12));
  p.cd=.55+i*.55;p.pace=rand(s)*2;state(p,'arrive',.8+i*.12);s.enemies.push(p);event(s,'arrive',p);
 }s.wave++;s.inter=-1;event(s,'wave',{x:0,z:0},{wave:s.wave});
}
function beginStage(s,n){
 s.stage=n;s.checkpoint=n;s.wave=0;s.inter=.9;s.hazardT=8;s.enemies.length=s.bolts.length=s.hazards.length=s.pulses.length=0;s.status='fight';
 for(const [i,p] of s.players.entries()){p.live=true;p.hp=Math.min(p.max,Math.max(p.hp,p.max*.5)+p.max*.25);p.x=i?2:0;p.z=-3;p.y=p.vx=p.vz=p.vy=0;p.wall=-1;p.returnT=0;p.focus=0;p.anchor=null;p.shard=null;state(p,'idle',1);}
 event(s,'stage',{x:0,z:0},{stage:n});
}
function changeHp(s,a,n,source,stun=true,breaksLens=false){
 if(!a.live)return;
 if(a.lenses>0){
  if(!breaksLens){a.blockT=.18;event(s,'brace',a,{from:source.id});return false;}
  a.lenses--;a.mark=.16;event(s,'glassBreak',a,{side:a.lenses?1:-1,yaw:a.yaw});n=Math.ceil(n*.65);
 }
 a.hp=Math.max(0,a.hp-n);event(s,'hit',a,{power:n,from:source.id,hero:!a.squad,yaw:bearing(source,a)});
 if(a.hp<=0){a.live=false;a.shard=null;state(a,'fall',1);a.vx=a.vz=0;event(s,'fall',a,{boss:chief(a.kind)});if(a.squad)s.stats.defeated++;return;}
 if(stun&&(a.squad?!chief(a.kind)&&a.act!=='wind'&&a.act!=='strike':true))state(a,'hurt',a.squad?.19:.28);
}
function answer(s,p,att,id,dmg,{ground=false,dir=null,carriable=true}={}){
 if(!p.live||p.act==='dash'&&p.age<.29||ground&&p.y>.6)return;
 const carry=carriable&&p.wall===id&&p.wallLeft>0;
 const pressed=p.act==='guard'&&p.age<=.245;
 if(pressed||carry){
  p.charge=Math.min(6,p.charge+1);p.returnT=.86;p.freeze=.039;if(carriable){p.wall=id;p.wallLeft=2.05;}
  p.combo=0;if(pressed)p.guardCd=.11;state(p,'catch',.175);if(dir!==null)p.yaw=dir;else face(p,att);
  s.stats.parries++;if(carry)s.stats.carried++;if(att.squad)att.openT=1.20;if(p.kind==='reed')p.dashCd=0;
  event(s,'parry',p,{from:att.id,heavy:dmg>=18,carried:carry,yaw:p.yaw});return true;
 }
 p.wall=-1;changeHp(s,p,dmg,att);
}
function swing(s,p,variant){
 if(p.shard){
  const target=s.enemies.find(e=>e.live&&e.id===p.focus)||s.enemies.find(e=>e.live&&e.id===p.shard.source)||nearest(p,s.enemies);
  if(target)face(p,target);p.style=5;p.returnT=0;state(p,'swing',p.kind==='flint'?.46:.35);return;
 }
 const near=nearest(p,s.enemies);
 const forced=p.returnT>0&&near&&dist(p,near)<4.3;
 p.style=p.y>.25?4:forced?3:variant;if(near&&dist(p,near)<4.65)face(p,near);
 p.combo=(variant+1)%3;p.returnT=0;p.chain=.85;
 const heavy=p.kind==='flint';
 state(p,'swing',(heavy?[.53,.60,.72,.60,.69]:[.39,.46,.58,.44,.47])[p.style]);
 event(s,'swing',p,{style:p.style,kind:p.kind,yaw:p.yaw});
}
function attackHit(s,p){
 if(p.style===5){
  if(!p.shard)return;
  const dx=Math.sin(p.yaw),dz=Math.cos(p.yaw),b={id:s.nextId++,owner:p.id,friendly:true,x:p.x+dx*.38,z:p.z+dz*.38,y:1.24,dx,dz,age:0};
  s.bolts.push(b);p.shard=null;event(s,'sendShard',p,{yaw:p.yaw});return;
 }
 const spec=SPECS[p.kind],air=p.style===4,range=spec.reach+(air?1.05:p.style===3?.58:0);
 if(air&&p.kind==='flint')event(s,'slam',p);
 for(const e of s.enemies){if(!e.live||e.act==='arrive'||dist(e,p)>range||Math.abs(angle(p.yaw,bearing(p,e)))>(air?2.7:1.43)||Math.abs(p.y-e.y)>2.45)continue;
  const frontal=Math.abs(angle(e.yaw,bearing(e,p)))<1.72,armored=e.kind==='vigil'||e.kind==='keeper'||chief(e.kind);
  if(!e.lenses&&armored&&frontal&&e.openT<=0&&p.style<2&&['idle','wind','strike'].includes(e.act)){
   changeHp(s,e,Math.ceil(spec.dmg*.17),p,false);e.blockT=.19;event(s,'brace',e,{from:p.id});continue;
  }
  if(air||p.style===2)e.openT=Math.max(e.openT,.53);
  const amount=Math.round(spec.dmg*(1+s.upgrades[0]*.15)*(p.style===3?1.7:air?1.45:p.style===2?1.3:1));
  if(changeHp(s,e,amount,p,true,air||p.style===2||p.style===3)===false)continue;
  p.freeze=.026;e.mark=.13;if(p.style===3&&e.live&&e.kind!=='abbot')state(e,'hurt',.45);
 }
}
function release(s,p){
 const n=p.charge;p.charge=0;state(p,'ring',.55);
 const at=p.anchor||p;s.pulses.push({id:s.nextId++,x:at.x,z:at.z,y:0,age:0,max:4.5+n*.84,damage:15+n*9,owner:p.id,struck:[]});
 s.stats.counters++;event(s,'release',at,{power:n,from:p.id,anchored:!!p.anchor});p.anchor=null;
}
function interact(s,p){
 const other=s.players.find(v=>!v.live&&dist(p,v)<3);
 if(other){other.live=true;other.hp=Math.ceil(other.max*.5);other.mark=1;other.x=p.x+1;other.z=p.z;state(other,'rise',.48);event(s,'revive',other);return;}
 if(s.status==='crossing'&&p.z>50&&Math.abs(p.x)>1.4&&s.players.every(b=>!b.live||b.z>47)){
  const gift=p.x<0?0:1;s.upgrades[gift]++;if(gift===1)for(const q of s.players){q.max+=18;q.hp=Math.min(q.max,q.hp+18);}
  event(s,'gift',p,{gift});s.status='travel';s.inter=.9;return;
 }
 if(s.status==='bell'&&dist(p,s.bell)<3.4){s.stats.bells++;event(s,'bell',s.bell,{stage:s.stage});
  if(s.stage===2){s.status='coda';s.inter=2.1;event(s,'coda',s.bell);return;}s.status='crossing';s.crossTime=0;s.hazards.length=s.bolts.length=s.pulses.length=0;
  for(const q of s.players){q.safeX=0;q.safeZ=15;q.anchor=null;q.shard=null;q.railHit=-1;}
 }
}
function tickPlayer(s,p,c,dt){
 if(!p.live){p.age+=dt;return;}
 if(p.shard&&!(p.act==='swing'&&p.style===5)&&(p.shard.ttl-=dt)<=0)p.shard=null;
 p.guardCd-=dt;p.dashCd-=dt;p.wallLeft-=dt;p.returnT-=dt;p.chain-=dt;p.bufferT-=dt;p.anchorCd-=dt;
 if(c.press&(KEY.attack|KEY.parry|KEY.dash|KEY.counter)){p.buffer=c.press;p.bufferT=.15;}
 if(c.press&KEY.focus){const f=nearest(p,s.enemies);p.focus=p.focus?0:f?.id||(s.status==='bell'||s.status==='crossing'?-1:0);}
 if(c.press&KEY.use)interact(s,p);
 if(c.press&KEY.anchor&&p.anchorCd<=0){p.anchorCd=.35;if(p.anchor&&dist(p,p.anchor)<1.65){p.anchor=null;event(s,'unpin',p);}else{p.anchor={x:p.x,z:p.z,y:0,id:p.id};event(s,'pin',p);}}
 if(p.freeze>0){p.freeze-=dt;return;}
 if(p.mark>0)p.mark-=dt;
 p.age+=dt;
 if(p.act!=='idle'&&p.age>=p.dur)state(p,'idle',1);
 const open=p.act==='idle'||p.act==='catch'||p.act==='swing'&&p.age>p.dur*.76;
 const key=p.bufferT>0?p.buffer:0;
 if((open||p.act==='guard'&&p.age>.24)&&key&KEY.dash&&p.dashCd<=0){
  if(Math.hypot(c.x,c.z)>.1)p.yaw=Math.atan2(c.x,c.z);p.dashCd=.82;state(p,'dash',.34);p.buffer=0;event(s,'dash',p,{yaw:p.yaw});
 }else if((open||p.act==='swing'&&p.age>p.dur*.47)&&key&KEY.parry&&p.guardCd<=0){
  const near=nearest(p,s.enemies);if(near&&dist(p,near)<6)face(p,near);state(p,'guard',.39);p.guardCd=.39;p.buffer=0;event(s,'guard',p);
 }else if(open&&key&KEY.counter&&p.charge>=2){release(s,p);p.buffer=0;}
 else if(open&&key&KEY.attack){swing(s,p,p.chain>0?p.combo:0);p.buffer=0;}
 if(c.press&KEY.jump&&p.y<=.001&&p.act!=='hurt'){p.vy=7.1;event(s,'jump',p);}
 p.vy-=21*dt;p.y=Math.max(0,p.y+p.vy*dt);if(!p.y&&p.vy<0)p.vy=0;
 if(p.act==='swing'){
  const u=p.age/p.dur;if(p.style===4&&p.kind==='flint'&&u>.22)p.vy=Math.min(-8,p.vy);
  lunge(p,u>.12&&u<.49?(p.style===3?7.7:p.style===4&&p.kind==='reed'?12:4.3):.18,dt);
  if(u>=.38&&!p.hit){p.hit=true;attackHit(s,p);}
 }else if(p.act==='dash')lunge(p,14*Math.pow(1-p.age/p.dur,.55),dt);
 else{
  const mag=Math.hypot(c.x,c.z),pace=SPECS[p.kind].speed*(p.act==='idle'?1:p.act==='guard'?.32:.16);
  move(p,c.x*pace,c.z*pace,dt);let target=s.enemies.find(e=>e.live&&e.id===p.focus);
  if(!target&&p.focus!==-1)p.focus=0;
  if(p.act==='idle'&&(target||mag>.12)){
   const aim=target?bearing(p,target):Math.atan2(c.x,c.z);p.yaw+=angle(p.yaw,aim)*Math.min(1,dt*15);
  }
 }
 const speed=Math.hypot(p.vx,p.vz);p.pace+=speed*dt*2.68;p.step+=speed*dt;
 if(p.step>1.65&&!p.y&&p.act==='idle'){p.step=0;event(s,'step',p);}
 boundary(p,s);
}
function crossing(s,dt,commands){
 s.crossTime+=dt;
 for(const [i,p] of s.players.entries()){
  if(!p.live)continue;
  if(p.act==='drop'){
   p.age+=dt;p.y-=9*dt;if(p.age>.64){p.x=p.safeX;p.z=p.safeZ;p.y=p.vy=p.vx=p.vz=0;p.hp=Math.max(1,p.hp-8);state(p,'rise',.30);event(s,'return',p);}continue;
  }
  tickPlayer(s,p,commands[i]||EMPTY,dt);if(s.status!=='crossing')return;
  if(p.z>14.3){
   if(!bridgeAt(s.stage,p.x,p.z)&&p.y<.08){state(p,'drop',.64);p.vy=0;event(s,'drop',p);continue;}
   const pieces=BRIDGES[s.stage].pieces;
   for(const [a,b,x0,x1] of pieces)if(p.z>a+1.55&&p.z<b-1.5&&p.y<.03){p.safeZ=p.z;p.safeX=x0+(x1-x0)*(p.z-a)/(b-a);}
   if(s.stage===1){for(const [j,z] of [27.5,36.2,44.7].entries()){
    const t=s.crossTime*.77+j*.46,cycle=Math.floor(t),phase=t-cycle,code=cycle*3+j;
    if(phase>.66&&phase<.87&&Math.abs(p.z-z)<.62&&p.railHit!==code){p.railHit=code;answer(s,p,{x:p.x,z:z-.5,id:0},-20-code,10,{ground:true,carriable:false});}
   }}
  }
 }
 if(!s.players.some(p=>p.live)){s.status='lost';event(s,'lost',s.players[0]);}
}
function wind(s,e,target){
 e.pattern++;const k=e.kind;
 e.style=k==='cantor'||k==='glasswing'?4:k==='keeper'||k==='ox'?2:k==='needle'?(e.pattern%2):k==='abbot'?[2,0,1,4,2][(e.pattern-1)%5]:(e.pattern%2);
 e.volley=s.nextId++;e.left=k==='glasswing'?(e.lenses===0?2:1):k==='needle'?3:k==='warden'?2+(e.pattern%2):k==='abbot'&&e.phase===2?3:k==='vigil'&&e.pattern%3===0?2:1;
 e.target=target.id;face(e,target);e.wind=e.style===4?.92:e.style===2?1.08:.77;
 state(e,'wind',e.wind);event(s,'tell',e,{style:e.style});
}
function tickEnemy(s,e,dt){
 e.age+=dt;e.mark=Math.max(0,e.mark-dt);e.openT=Math.max(0,e.openT-dt);if(e.blockT>0)e.blockT-=dt;if(!e.live)return;
 let p=s.players.find(p=>p.id===e.target&&p.live)||nearest(e,s.players);if(!p)return;
 if(e.kind==='abbot'&&e.hp<e.max*.53&&e.phase===1){e.phase=2;state(e,'roar',1.1);event(s,'roar',e);
  for(const side of [-1,1]){const aide=make(s.nextId++,'cantor',side*8,4,1);aide.hp=aide.max=30;state(aide,'arrive',1.0);s.enemies.push(aide);event(s,'arrive',aide);}return;}
 if(e.act==='wind'){
  if(e.age<e.dur*.60)face(e,p);
  if(e.age>=e.dur){state(e,'strike',e.style===2?.45:.34);event(s,'enemySwing',e,{style:e.style,yaw:e.yaw});}return;
 }
 if(e.act==='strike'){
  if(e.style!==4)lunge(e,e.age<.18?5.4:.2,dt);
  if(e.age>=.085&&!e.hit){e.hit=true;const d=SPECS[e.kind].dmg;
   if(e.style===4){s.bolts.push({id:s.nextId++,volley:e.volley,owner:e.id,x:e.x,z:e.z,y:1.2,dx:Math.sin(e.yaw),dz:Math.cos(e.yaw),age:0});event(s,'bolt',e);}
   else{for(const q of s.players)if(dist(e,q)<SPECS[e.kind].reach+.45&&Math.abs(angle(e.yaw,bearing(e,q)))<1.3)answer(s,q,e,e.volley,d);}
   if(e.kind==='abbot'&&e.style===2)s.hazards.push({id:s.nextId++,kind:'circle',x:e.x,z:e.z,r:5.4,age:0,lead:.87,hit:false});
   if(e.kind==='ox'){for(const side of [-1,1])s.hazards.push({id:s.nextId++,kind:'lane',x:p.x+side*(e.pattern%2?1.75:2.65),z:p.z,r:1.12,age:0,lead:.83,hit:false});event(s,'kiln',e);}
  }
  if(e.age>=e.dur){if(--e.left>0){face(e,p);e.style=e.style===4?4:e.style===0?1:0;state(e,'wind',.235);event(s,'tell',e,{style:e.style,short:true});}
   else{state(e,'recover',e.kind==='keeper'?1.06:.73);e.cd=.48;}}boundary(e);return;
 }
 if(e.kind==='glasswing'&&e.act==='recover'){
  const a=bearing(e,p),side=e.pattern%2?1:-1,v=3.5*Math.sin(Math.PI*Math.min(1,e.age/e.dur));
  move(e,Math.cos(a)*side*v,-Math.sin(a)*side*v,dt);e.yaw+=angle(e.yaw,a)*Math.min(1,dt*7);boundary(e);
  if(e.age>=e.dur){state(e,'idle',1);e.target=0;}return;
 }
 if(e.act!=='idle'){move(e,0,0,dt);if(e.age>=e.dur){state(e,'idle',1);e.target=0;}return;}
 p=nearest(e,s.players);const d=dist(e,p),reach=SPECS[e.kind].reach; e.cd-=dt;
 const active=s.enemies.reduce((n,o)=>n+(o.live&&(o.act==='wind'||o.act==='strike')?1:0),0);
 const slots=s.players.length>1?2:1;
 if(d<reach*.85&&e.cd<=0&&active<slots){wind(s,e,p);return;}
 const a=bearing(e,p),seek=d>reach*.73?1:d<reach*.48&&e.style===4?-.6:0,side=seek?.16:active>=slots?.52:.13;
 const v=SPECS[e.kind].speed,sgn=e.id%2?1:-1;
 move(e,(Math.sin(a)*seek+Math.cos(a)*side*sgn)*v,(Math.cos(a)*seek-Math.sin(a)*side*sgn)*v,dt);
 e.yaw+=angle(e.yaw,a)*Math.min(1,dt*9);e.pace+=Math.hypot(e.vx,e.vz)*dt*1.72;boundary(e);
}
function projectiles(s,dt){
 for(let i=s.pulses.length-1;i>=0;i--){const h=s.pulses[i];h.age+=dt;const radius=h.max*clamp((h.age-.16)/.52,0,1);
  for(const e of s.enemies)if(e.live&&!h.struck.includes(e.id)&&dist(h,e)<radius+.48){h.struck.push(e.id);changeHp(s,e,h.damage,h,true,true);if(e.live)state(e,'hurt',e.kind==='abbot'?.39:.7);}
  if(h.age>.92)s.pulses.splice(i,1);
 }
 for(let i=s.bolts.length-1;i>=0;i--){
  const b=s.bolts[i],speed=b.friendly?21:9.2;b.age+=dt;b.x+=b.dx*speed*dt;b.z+=b.dz*speed*dt;
  if(b.friendly){
   const target=s.enemies.find(e=>e.live&&e.act!=='arrive'&&dist(e,b)<(e.kind==='glasswing'?1.25:.89));
   if(target){changeHp(s,target,34,b,true,true);target.openT=.96;target.mark=.17;event(s,'shardHit',target,{from:b.owner});s.bolts.splice(i,1);continue;}
  }else{
   const q=s.players.find(p=>p.live&&dist(p,b)<.88&&p.y<1.25&&!(p.act==='dash'&&p.age<.29));
   if(q){
    if(answer(s,q,b,b.volley,13,{dir:Math.atan2(-b.dx,-b.dz)}))q.shard={source:b.owner,ttl:2.4};
    s.bolts.splice(i,1);continue;
   }
  }
  if(b.age>(b.friendly?1.5:3.1))s.bolts.splice(i,1);
 }
 if(s.stage>0&&s.status==='fight'&&s.inter<0){s.hazardT-=dt;if(s.hazardT<=0){const p=s.players.find(p=>p.live);if(p){s.hazards.push({id:s.nextId++,kind:s.stage===1?'lane':'circle',x:p.x,z:p.z,r:s.stage===1?1.22:2.8,age:0,lead:1.28,hit:false});event(s,'hazard',p);}s.hazardT=s.stage===1?9.3:12;}}
 for(let i=s.hazards.length-1;i>=0;i--){const h=s.hazards[i];h.age+=dt;if(h.age>=h.lead&&!h.hit){h.hit=true;event(s,'vent',h);for(const p of s.players)if(h.kind==='lane'?Math.abs(h.x-p.x)<h.r:dist(p,h)<h.r)answer(s,p,h,h.id,12,{ground:true,carriable:false});}if(h.age>h.lead+.45)s.hazards.splice(i,1);}
}
export function advance(s,dt,commands){
 if(s.status==='won'||s.status==='lost')return;
 s.t+=dt;
 if(s.status==='travel'){if((s.inter-=dt)<=0)beginStage(s,s.stage+1);return;}
 if(s.status==='coda'){for(let i=0;i<s.players.length;i++)tickPlayer(s,s.players[i],commands[i]||EMPTY,dt);if((s.inter-=dt)<=0)s.status='won';return;}
 if(s.status==='crossing'){crossing(s,dt,commands);return;}
 for(let i=0;i<s.players.length;i++)tickPlayer(s,s.players[i],commands[i]||EMPTY,dt);
 if(s.status==='crossing')return;
 if(s.status==='travel'||s.status==='won')return;
 for(const e of s.enemies)tickEnemy(s,e,dt);projectiles(s,dt);
 // Push bodies apart without changing which way a committed strike faces.
 const actors=s.players.concat(s.enemies);
 for(let i=0;i<actors.length;i++){const a=actors[i];if(!a.live)continue;for(let j=i+1;j<actors.length;j++){const b=actors[j];if(!b.live)continue;
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),min=a.kind==='abbot'||b.kind==='abbot'?1.23:.83;
  if(d>.001&&d<min){const k=(min-d)*.48/d;a.x-=dx*k;a.z-=dz*k;b.x+=dx*k;b.z+=dz*k;}}boundary(a);}
 if(!s.players.some(p=>p.live)){s.status='lost';event(s,'lost',s.players[0]);return;}
 if(s.status==='fight'&&!s.enemies.some(e=>e.live)){
  if(s.inter<0){s.inter=1.15;event(s,'clear',{x:0,z:0});}
  else if((s.inter-=dt)<=0){s.enemies.length=0;if(s.wave<STAGES[s.stage].waves.length)spawnWave(s);else{s.status='bell';s.hazards.length=0;s.bolts.length=0;event(s,'altar',s.bell);}}
 }
}

