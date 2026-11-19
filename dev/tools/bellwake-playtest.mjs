import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {advance,createRun,KEY,STAGES,BRIDGES} from '../../bellwake/sim.js';
const dt=1/90;
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
function steer(a,b,cmd,stop=0){const d=distance(a,b);if(d>stop){cmd.x=(b.x-a.x)/d;cmd.z=(b.z-a.z)/d;}}
export function command(s,p,bridgeData=BRIDGES,keyMap=KEY){
 const BRIDGE_TABLE=bridgeData,KEY=keyMap;
 const c={x:0,z:0,press:0};if(!p.live)return c;
 const buddy=s.players.find(b=>!b.live);if(buddy){steer(p,buddy,c,2.2);if(distance(p,buddy)<2.6)c.press=KEY.use;return c;}
 if(s.status==='crossing'){
  const pieces=BRIDGE_TABLE[s.stage].pieces;
  if(p.z>=50){steer(p,{x:s.stage?-3.5:3.5,z:54},c,.35);if(Math.abs(p.x)>2&&p.z>52)c.press=KEY.use;return c;}
  const ahead=p.z+2.8,seg=pieces.find(v=>v[1]>=ahead)||pieces.at(-1),u=Math.max(0,Math.min(1,(ahead-seg[0])/(seg[1]-seg[0])));
  steer(p,{x:seg[2]+(seg[3]-seg[2])*u,z:ahead},c);
  if(pieces.slice(0,-2).some(q=>p.z>q[1]-.85&&p.z<q[1]+.03)&&p.y===0)c.press=KEY.jump;return c;
 }
 if(s.status==='bell'){steer(p,s.bell,c,2.2);if(distance(p,s.bell)<2.6)c.press=KEY.use;return c;}
 const targets=s.enemies.filter(e=>e.live).sort((a,b)=>distance(p,a)-distance(p,b));const near=targets[0];if(!near)return c;
 const d=distance(p,near),glass=near.kind==='glasswing';
 if(!glass||d>10)steer(p,near,c,glass?8.5:1.75);
 const incoming=s.enemies.filter(e=>e.live&&e.act==='wind'&&e.style!==4&&distance(e,p)<5.1).map(e=>({t:e.dur-e.age+.085,volley:e.volley})).concat(s.bolts.filter(b=>!b.friendly).map(b=>({t:(distance(b,p)-.8)/9.2,volley:b.volley})));
 const h=s.hazards.find(h=>!h.hit&&(h.kind==='lane'?Math.abs(h.x-p.x)<h.r:distance(h,p)<h.r)&&h.lead-h.age<.3);
 if(h)c.press|=KEY.jump;
 const danger=incoming.find(q=>q.t<.45&&q.t>=0&&!(p.wall===q.volley&&p.wallLeft>0));
 if(danger){if(danger.t<.165&&p.guardCd<=0)c.press|=KEY.parry;return c;}
 if(p.shard){if(!glass||p.shard.ttl<1.92)c.press|=KEY.attack;return c;}
 if(p.charge>=2&&d<5&&(p.act==='idle'||p.act==='catch'||p.act==='swing'&&p.age>p.dur*.79))c.press|=KEY.counter;
 else if(d<2.75&&(p.act==='idle'||p.act==='catch'||p.act==='swing'&&p.age>p.dur*.79))c.press|=KEY.attack;return c;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)verify();
function verify(){const results=[];
for(const kinds of [['reed'],['flint'],['reed','flint']]){
 const s=createRun(kinds,0,842),waves=new Set(),seen=new Set();let serial=0,lowest=200;
 for(let i=0;i<90*480&&s.status!=='won'&&s.status!=='lost';i++){
  advance(s,dt,s.players.map(p=>command(s,p)));if(s.wave)waves.add(s.stage+'.'+s.wave);
  for(const e of s.events)if(e.n>serial){seen.add(e.type);serial=e.n;}
  lowest=Math.min(lowest,...s.players.map(p=>p.hp));
 }
 assert.equal(s.status,'won',JSON.stringify({kinds,stage:s.stage,wave:s.wave,hp:s.players.map(p=>p.hp),t:s.t,stats:s.stats}));
 assert.equal(waves.size,STAGES.reduce((n,z)=>n+z.waves.length,0));assert.equal(s.stats.bells,3);assert.deepEqual(s.upgrades,[1,1]);
 assert.ok(s.stats.counters>0,JSON.stringify({kinds,...s.stats}));assert.ok(s.stats.parries>0);assert.ok(seen.has('roar'));assert.ok(seen.has('vent'));assert.ok(seen.has('release'));assert.ok(seen.has('glassBreak'));assert.ok(seen.has('sendShard'));
 results.push({kinds,seconds:Math.round(s.t),lowest,...s.stats});
}
// A stationary player can lose. A late guard takes damage. Reading a flurry once carries its later contact.
const lost=createRun();for(let i=0;i<120*90&&lost.status!=='lost';i++)advance(lost,dt,[]);assert.equal(lost.status,'lost');
const training=createRun(['reed'],0,12);let wonRead=false,landed=false;
for(let i=0;i<90*90&&training.status==='fight';i++){
 const p=training.players[0],e=training.enemies.find(e=>e.live),cmd={x:0,z:0,press:0};
 if(e?.act==='wind'&&e.left===2&&!wonRead&&e.dur-e.age<.075){cmd.press=KEY.parry;wonRead=true;}
 if(training.stats.carried){landed=p.hp>0;break;}advance(training,dt,[cmd]);
}
assert.ok(wonRead&&landed,'one press carried the flurry');
const fixture=createRun(['reed','flint']);for(let i=0;i<100;i++)advance(fixture,dt,[]);const [caster,partner]=fixture.players;
advance(fixture,dt,[{x:0,z:0,press:KEY.anchor}]);const stake={...caster.anchor};caster.x=9.4;caster.charge=3;advance(fixture,dt,[{x:0,z:0,press:KEY.counter}]);
assert.deepEqual([fixture.pulses[0].x,fixture.pulses[0].z],[stake.x,stake.z]);assert.equal(caster.anchor,null);assert.equal(caster.charge,0);
partner.live=false;partner.hp=0;partner.x=caster.x+.8;partner.z=caster.z;advance(fixture,dt,[{x:0,z:0,press:KEY.use}]);assert.ok(partner.live&&partner.hp===partner.max/2);
const gap=createRun();gap.status='crossing';Object.assign(gap.players[0],{z:23.65,x:0,safeX:0,safeZ:20.5});for(let n=0;n<67;n++)advance(gap,dt,[]);
assert.ok(gap.players[0].hp===92&&gap.players[0].z===20.5,'fall returns to previous span');
for(const kind of ['reed','flint']){const jump=createRun([kind]);advance(jump,dt,[{x:0,z:0,press:KEY.jump}]);for(let n=0;n<10;n++)advance(jump,dt,[]);advance(jump,dt,[{x:0,z:0,press:KEY.attack}]);assert.equal(jump.players[0].style,4);}
verifyGlass();
console.log(JSON.stringify({ascents:results,glass:{deferredReturn:true,focusOverridesCaster:true,canExpire:true,allySafe:true,bothMeleeRoutes:true},onePressCarried:true,idleDefeat:true,remoteResonator:true,revive:true,bridgeFall:true,aerialStrikes:true},null,2));
}
function verifyGlass(){
 const step=(s,n,press=0)=>{for(let i=0;i<n;i++)advance(s,dt,[{x:0,z:0,press:i?0:press}]);};
 function fixture(){
  const s=createRun(['reed','flint']);s.wave=1;s.inter=.01;step(s,1);const m=s.enemies[0];assert.equal(m.kind,'glasswing');
  Object.assign(m,{x:0,z:5,cd:50,act:'idle',age:0,dur:1,vx:0,vz:0});
  Object.assign(s.players[0],{x:0,z:-2,yaw:0});Object.assign(s.players[1],{x:0,z:.2});return s;
 }
 function catchBolt(s){
  const p=s.players[0],m=s.enemies[0];s.bolts.push({id:s.nextId++,owner:m.id,x:p.x,z:p.z+1.08,y:1.2,dx:0,dz:-1,age:0,volley:863});
  step(s,5,KEY.parry);assert.equal(p.shard?.source,m.id);assert.equal(s.bolts.length,0);assert.equal(s.stats.parries,1);assert.equal(p.charge,1);
 }
 const s=fixture();catchBolt(s);const p=s.players[0],ally=s.players[1],m=s.enemies[0];
 step(s,28);assert.equal(m.hp,m.max);assert.equal(s.events.some(e=>e.type==='sendShard'),false);
 step(s,75,KEY.attack);assert.equal(m.lenses,1);assert.equal(ally.hp,ally.max);assert.equal(p.shard,null);assert.equal(s.events.filter(e=>e.type==='shardHit').length,1);
 const stale=fixture();catchBolt(stale);step(stale,230);assert.equal(stale.players[0].shard,null);step(stale,30,KEY.attack);assert.ok(!stale.events.some(e=>e.type==='sendShard'));
 const aimed=fixture();const caster=aimed.enemies[0];const alternate={...caster,id:502,kind:'keeper',x:4,z:-2,lenses:0,cd:50};
 aimed.enemies.push(alternate);catchBolt(aimed);aimed.players[0].focus=alternate.id;step(aimed,75,KEY.attack);
 assert.equal(caster.lenses,2);assert.ok(aimed.events.some(e=>e.type==='shardHit'&&e.id===alternate.id));
 for(const move of ['air','third']){
  const close=fixture(),w=close.enemies[0],a=close.players[0];a.x=w.x;a.z=w.z-1.35;w.cd=99;
  step(close,43,KEY.attack);assert.equal(w.lenses,2);assert.equal(w.hp,w.max);
  if(move==='air'){step(close,10,KEY.jump);}else{a.combo=2;a.chain=1;}
  step(close,30,KEY.attack);assert.equal(w.lenses,1,move);
 }
}
export const driverSource=[distance,steer,command].map(f=>f.toString()).join('\n');

