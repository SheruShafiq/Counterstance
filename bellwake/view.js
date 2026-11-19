import {Renderer} from './gl.js';
import {Site} from './world.js';
import {Cast} from './cast.js';
import {STAGES,clamp,angle} from './sim.js';
const TAU=Math.PI*2;
export class View{
 constructor(canvas,opts){this.r=new Renderer(canvas);this.site=new Site(this.r);this.cast=new Cast(this.r);this.opts=opts;this.yaw=0;this.cx=0;this.cz=-3;this.fx=[];this.last=new Map();this.poses=new Map();this.dark=0;this.trauma=0;this.bell=0;this.lastZone=-1;this.clock=0;this.titleTime=0;this.trails=[];this.cameraFresh=true;}
 reset(){this.cast.clear();this.fx.length=this.trails.length=0;this.poses.clear();this.last.clear();this.yaw=0;this.dark=this.trauma=this.bell=0;this.cameraFresh=true;}
 effect(e){
  let count=0,col=0xe4bd86,power=2.7,dy=.93;
  let originX=e.x,originY=e.y,originZ=e.z;
  switch(e.type){
   case 'parry':count=e.heavy?52:36;col=e.carried?0xffb361:0xffdda0;power=6.4;dy=1.30;this.dark=Math.max(this.dark,e.heavy?.155:.12);this.trauma=Math.max(this.trauma,.42);break;
   case 'glassBreak':{
    const lens=this.cast.rigs.get(e.id)?.lensWorld?.[e.side];
    if(lens){originX=lens[12];originY=lens[13];originZ=lens[14];dy=0;}else dy=2.2;
    count=33;col=0x94e3d1;power=3.8;this.trauma=Math.max(this.trauma,.32);break;
   }
   case 'sendShard':count=12;col=0xb8ede0;power=3.7;dy=1.24;break;
   case 'shardHit':count=16;col=0xfbe3af;power=3.9;dy=1.30;break;
   case 'release':count=35;col=0xa5e0d8;power=6;this.trauma=.67;dy=.25;break;
   case 'brace':count=8;col=0xa4d2d2;power=3.4;dy=1.3;break;
   case 'pin':case 'gift':count=24;col=0xa8dfcc;power=2.4;dy=.18;break;
   case 'slam':count=30;col=0xf1c58b;power=4.1;dy=.10;this.trauma=.54;break;
   case 'hit':count=e.hero?12:18;col=e.hero?0xf09275:0xf4d4a0;power=4.2;dy=1.16;this.trauma=Math.max(this.trauma,.22);break;
   case 'fall':count=e.boss?68:21;col=0xaeb9be;power=e.boss?7:3.4;this.trauma=Math.max(this.trauma,e.boss?.8:.29);break;
   case 'bell':case 'altar':this.bell=1.3;count=30;col=0xf7cd78;dy=1.7;break;
   case 'arrive':count=14;col=0x95a6a5;dy=.2;break;
   case 'dash':count=9;col=0x9dbdbd;dy=.14;power=2.1;break;
   case 'roar':case 'vent':count=45;col=0xf9a762;dy=.2;power=6;this.trauma=.51;break;
   case 'coda':count=96;col=0xe9d39b;dy=2.45;power=7.5;this.bell=2.2;break;
   case 'revive':count=23;col=0x9bded3;break;
  }
  count=Math.round(count*this.opts.effects);let seed=e.n+179;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count&&this.fx.length<320;i++){const a=rnd()*TAU,mag=power*(.25+rnd()*.85),life=.16+rnd()*.46;this.fx.push({glass:e.type==='glassBreak'&&i%3===0,spin:a,x:originX,y:originY+dy,z:originZ,vx:Math.sin(a)*mag,vy:(rnd()-.16)*power*1.15,vz:Math.cos(a)*mag,life,max:life,col:i%4?col:0xffedd6,w:.009+rnd()*.018});}
 }
 lag(a,dt,guest){
  let p=this.poses.get(a.id);if(!p){p={...a};this.poses.set(a.id,p);return p;}
  const k=guest?1-Math.exp(-dt*30):1,x=p.x+(a.x-p.x)*k,z=p.z+(a.z-p.z)*k,y=p.y+(a.y-p.y)*k,turn=p.yaw+angle(p.yaw,a.yaw)*k;Object.assign(p,a,{x,y,z,yaw:turn});return p;
 }
 actor(a,t,stage){
  const r=this.r,rig=this.cast.draw(a,t,[0x454d4b,0x504941,0x464750][stage]);if(!rig||!a.live)return;
  const u=a.age/Math.max(.01,a.dur),tip=rig.tip,old=this.last.get(a.id),moving=a.act==='swing'&&u>.15&&u<.77||a.act==='strike'&&u<.74;
  if(old&&moving&&this.opts.effects>.05&&Math.hypot(tip[0]-old[0],tip[1]-old[1],tip[2]-old[2])>.08&&this.trails.length<95){
   this.trails.push({a:old,b:tip,col:a.squad?0xffb37e:a.kind==='flint'?0xf9ce78:0xb7e7df,life:.095});
  }
  this.last.set(a.id,tip);
  if(a.shard){
   const spin=t*9,sz=.27+.025*Math.sin(t*11);
   r.item('cone',0xa7efdf,...tip,.12,sz,.12,0,spin,.65,9);r.item('ring',0xf2d99d,...tip,sz*.74,1,sz*.74,1.0,spin,0,2);
   if(this.opts.effects>.05)r.glow(...tip,.76*this.opts.effects,0x9de6da,1.5);
  }
  if(a.kind==='abbot'&&a.phase===2){for(let i=0;i<7;i++){const ang=t*.7+i*TAU/7;r.item('vane',i%2?0xe6ba78:0xbfa6a2,a.x+.76*Math.sin(ang),a.y+3.15+.15*Math.sin(t+i),a.z+.76*Math.cos(ang),.16,.56,.18,.33,ang,.21,2);}}
  if(a.act==='wind'){
   const bright=u>.74,c=bright?0xfff4c4:0xe88258;
   const pulse=.13+.1*u+.02*Math.sin(t*24);
   r.item('ball',c,...tip,pulse,pulse,pulse,0,0,0,2);
   r.glow(...tip,bright?1.24:.74,c,bright?1.4:.82);
   for(let i=0;i<2;i++){const sz=bright?.52:.24;r.item('box',c,...tip,sz,.018,.022,0,0,i*Math.PI/2+.79,2);}
   const range=a.kind==='abbot'?2.05:a.style===2?1.52:1.0;
   r.item('ring',bright?0xffdda0:0xac6750,a.x,.049,a.z,range,.8,range,0,0,0,2);
  }
  if(a.act==='guard'||a.act==='catch'){
   const col=a.act==='catch'?0xffe3a1:0x9bbebb;const h=rig.hilt;
   r.segment(h,tip,a.act==='catch'?.054:.029,col);
  }
 }
 render(s,dt,menu,index,heroPick,guest=false,couch=false){
  dt=Math.min(.07,dt);this.clock+=dt;const t=this.clock,r=this.r;
  const zone=menu?0:s.stage,stage=STAGES[zone];if(this.lastZone!==zone){this.lastZone=zone;this.cast.clear();this.last.clear();this.poses.clear();this.cameraFresh=true;}this.site.build(zone);r.reset();
  this.dark=Math.max(0,this.dark-dt);this.trauma=Math.max(0,this.trauma-2.4*dt);this.bell=Math.max(0,this.bell-dt);const dark=Math.min(1,this.dark/.065)*this.opts.flash;
  const hero=s.players[index]||s.players[0];let target,eye,fov;
  if(menu){
   this.titleTime+=dt;const wide=innerWidth/innerHeight>1.1,offset=wide?1.03:.27;
   eye=[2.12+Math.sin(t*.13)*.18,1.50,-4.53];target=[offset*.95,1.23,.31];fov=wide?.66:.83;
   const v={...s.players[0],id:-1,kind:heroPick,x:-.53,z:.1,y:0,yaw:2.47,vx:0,vz:0,act:'idle',age:0,pace:0,live:true};
   this.actor(v,t,zone);this.actor({...v,id:-2,kind:heroPick==='reed'?'flint':'reed',x:-3.25,z:2.1,yaw:2.73},t+.7,zone);
  }else{
   let aimX=hero.x,aimZ=hero.z,span=0;if(couch&&s.players[1]?.live){const b=s.players[1];aimX=(hero.x+b.x)*.5;aimZ=(hero.z+b.z)*.5;span=Math.min(5,Math.hypot(hero.x-b.x,hero.z-b.z)*.45);}
   const k=this.cameraFresh?1:1-Math.exp(-dt*7);this.cameraFresh=false;this.cx+=(aimX-this.cx)*k;this.cz+=(aimZ-this.cz)*k;
   const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw);const zoom=6.05+span,shake=this.opts.shake*this.trauma*this.trauma;
   const shoulder=couch?0:1.13;
   eye=[this.cx-sin*zoom-cos*shoulder+Math.sin(t*67)*shake*.34,3.10+span*.34+Math.cos(t*55)*shake*.23,this.cz-cos*zoom+sin*shoulder];
   target=[this.cx+sin*1.75-cos*shoulder,1.34,this.cz+cos*1.75+sin*shoulder];fov=.84;
   for(const a of s.players){this.actor(this.lag(a,dt,guest),t,zone);if(a.anchor){
    const h=a.anchor;r.item('post',0x917249,h.x,.43,h.z,.12,.86,.12,0,0,0,1);
    for(const side of [-1,1])r.item('post',0xadd5c8,h.x+side*.10,.86,h.z,.075,.48,.075,0,0,-side*.16,2);
    r.item('ring',0x96d5c7,h.x,.057,h.z,.72+Math.sin(t*3)*.05,1,.72+Math.sin(t*3)*.05,0,0,0,2);r.glow(h.x,.75,h.z,1.0,0x7ae0d6,.65);
    if(a.charge>=2&&this.opts.effects>.1){for(let k=0;k<8;k++){const u=(t*.34+k/8)%1;r.item('ball',0x9acbc2,h.x+(a.x-h.x)*u,.13+.12*Math.sin(u*Math.PI),h.z+(a.z-h.z)*u,.044,.045,.044,0,0,0,2);}}
   }}
   for(const a of s.enemies)this.actor(this.lag(a,dt,guest),t,zone);
   for(const h of s.hazards){
    const c=h.hit?0xffca7b:Math.sin(t*13)>-.2?0xe5a270:0xa86654;
    if(h.kind==='lane'){for(const side of [-1,1])r.item('box',c,h.x+side*h.r,.048,h.z*.1,.068,.026,26,0,0,0,2);for(let j=0;j<12;j++)r.item('box',c,h.x,h.hit?.2:.049,-12+j*2,.28,h.hit?.68:.018,.14,0,0,0,2);}
    else{r.item('ring',c,h.x,.053,h.z,h.r,1,h.r,0,0,0,2);if(h.hit)r.item('ring',0xffe2a1,h.x,.19,h.z,h.r*.92,1,h.r*.92,0,0,0,2);}
   }
   for(const b of s.bolts){
    const dx=hero.x-b.x,dz=hero.z-b.z,ahead=dx*b.dx+dz*b.dz;
    const close=!b.friendly&&ahead>0&&ahead<2.65&&Math.abs(dx*b.dz-dz*b.dx)<1.15;
    const c=b.friendly?0xa2efdc:close?0xffe3a9:0xffb967,core=b.friendly?0xe5fff4:close?0xfff8de:0xffe9af,dir=Math.atan2(b.dx,b.dz),tip=[b.x,b.y,b.z];
    r.segment(tip,[b.x-b.dx*.61,b.y,b.z-b.dz*.61],.095,core);
    r.item('cone',c,b.x,b.y,b.z,.21,.53,.21,Math.PI/2,0,-dir,2);
    if(close){
     r.segment([b.x-.25*b.dz,b.y-.18,b.z+.25*b.dx],[b.x+.25*b.dz,b.y+.18,b.z-.25*b.dx],.027,core);
     r.segment([b.x+.16*b.dz,b.y-.22,b.z-.16*b.dx],[b.x-.16*b.dz,b.y+.22,b.z+.16*b.dx],.026,core);
    }
    if(this.opts.effects>.04){const len=(b.friendly?1.65:1.07)*this.opts.effects;
     r.segment(tip,[b.x-b.dx*len,b.y,b.z-b.dz*len],.043,c);r.glow(...tip,.75*this.opts.effects,c,1.24);}
   }
   if(s.status==='crossing'&&zone===1)for(const [j,z] of [27.5,36.2,44.7].entries()){
    const phase=(s.crossTime*.77+j*.46)%1,x=[1.55,2.13,.58][j],on=phase>.66&&phase<.87;
    r.item('box',phase>.43?0xffaa67:0x6f5844,x,.035,z,3.5,.04,.50,0,0,0,phase>.43?2:0);
    if(on)for(let k=0;k<7;k++){r.item('cone',k%2?0xffc684:0xe38d51,x-1.5+k*.5,.62,z,.25,1.35+.24*Math.sin(t*22+k),.25,0,0,0,2);r.glow(x-1.5+k*.5,.35,z,1.1,0xff9752,.7);}
   }
   for(const p of s.pulses){const u=clamp((p.age-.14)/.55,0,1),rr=Math.max(.15,p.max*u);if(p.age<.78){r.item('ring',0xbeeee2,p.x,.13,p.z,rr,1,rr,0,0,0,2);r.item('ring',0xffdf99,p.x,.46-u*.31,p.z,rr*.93,1,rr*.93,0,0,0,2);}
    if(this.opts.effects>.2&&p.age<.65)for(let j=0;j<24;j++){const a=j*TAU/24;r.item('cone',j%2?0xafdcd5:0xeacb95,p.x+Math.sin(a)*rr,.15,p.z+Math.cos(a)*rr,.105,.86*(1-u)+.05,.105,0,a,0,2);}}
  }
  r.scenery=true;this.site.animate(t,!menu&&(s.status==='bell'||s.status==='travel'||s.status==='won'||s.status==='coda'),this.bell,this.opts.effects>.2);r.scenery=false;
  const other=couch?s.players[1]:s.enemies.find(e=>e.live&&e.id===hero.focus)||s.enemies.find(e=>e.live&&e.target===hero.id);
  r.bodyA=menu?null:[hero.x,hero.y+1.09,hero.z];r.bodyB=other?[other.x,other.y+(other.kind==='abbot'?1.72:1.12),other.z]:r.bodyA;
  for(let i=this.trails.length-1;i>=0;i--){const q=this.trails[i];q.life-=dt;if(q.life<=0){this.trails.splice(i,1);continue;}r.segment(q.a,q.b,.015+.068*q.life/.095,q.col);}
  for(let i=this.fx.length-1;i>=0;i--){const f=this.fx[i];f.life-=dt;if(f.life<=0){this.fx.splice(i,1);continue;}const a=[f.x,f.y,f.z];f.vy-=7*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
   if(f.y<.045){f.y=.045;f.vy*=-.29;f.vx*=.75;f.vz*=.75;}r.segment(a,[f.x-f.vx*.050,f.y-f.vy*.050,f.z-f.vz*.050],f.w*(.3+.7*f.life/f.max),f.col);if(f.glass)r.item('cone',f.col,f.x,f.y,f.z,.10,.27,.045,t*7+f.spin,f.spin+t*3,.4,9);if(i%3===0)r.glow(f.x,f.y,f.z,.21,f.col,.85);}
  r.camera(eye,target,fov,this.opts.quality);r.draw(stage,zone,t,dark);
 }
}

