'use strict';

const MeridianFight=(()=>{
  const veeLoad=PD({hy:-.18,hz:-.06,yaw:-35,cYaw:-21,lean:4,rR:.32,aR:74,yR:-.39,bY:136,bP:-36,grip:.78,fRx:.20,fRz:-.20,fLx:-.19,fLz:.28,hdY:31},A.STANCE);
  const veeEdge=PD({hy:-.16,hz:.14,yaw:17,cYaw:19,lean:16,rR:.54,aR:8,yR:-.16,bY:-4,bP:17,grip:.50,fRx:.19,fRz:-.24,fLx:-.21,fLz:.37,hdY:-9},A.STANCE);
  const veeEnd=PD({hy:-.08,hz:.10,yaw:37,cYaw:32,lean:8,rR:.49,aR:-41,yR:.10,bY:-94,bP:58,grip:.08,rL:.39,aL:-72,yL:-.42,fRx:.17,fRz:-.21,fLx:-.21,fLz:.36},A.STANCE);
  A.meridianEdge=clip(.55,[K(.075,veeLoad,'outQuad'),K(.133,veeEdge,'snap',.85),K(.19,veeEnd,'outQuad',.5),K(.32,veeEnd),K(.55,A.STANCE,'inOutSine',.45)]);
  const clydeLoad=PD({hy:-.16,hz:-.08,lean:8,yaw:24,cYaw:18,rR:.30,aR:49,yR:-.31,rL:.23,aL:-37,yL:-.10,fLz:-.18,fRz:.22,hdY:-23},A.C_GUARD);
  const clydeHit=PD({hy:-.14,hz:.15,lean:20,yaw:-15,cYaw:-26,rL:.60,aL:-6,yL:-.14,lP:5,rR:.25,aR:65,yR:-.27,fLz:.25,fRz:-.20},A.C_GUARD);
  const clydeEnd=PD({hy:-.10,hz:.1,lean:13,yaw:-27,cYaw:-28,rL:.5,aL:12,yL:-.12,rR:.29,aR:52,fLz:.29,fRz:-.21},A.C_GUARD);
  A.meridianRam=clip(.53,[K(.085,clydeLoad,'outQuad'),K(.14,clydeHit,'snap',.95),K(.205,clydeEnd,'outQuad'),K(.28,clydeEnd),K(.53,A.C_GUARD,'inOutSine',.4)]);
  function contact(p,e,at){
    if(at.meridianContact)return;at.meridianContact=true;
    const palm=p.hero==='clyde',s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const x=e.x,y=e.y+e.h*.61,z=e.z;
    FX.keyLight(x,y,z,2.1,palm?'#f9bf87':'#e2f5fc');
    FX.slashLine(x+c*.83-s*.28,y-(palm?.12:.60),z-s*.83-c*.28,x-c*1.04+s*.30,y+(palm?.15:.78),z+s*1.04+c*.30,{color:palm?'#ffd0a3':'#f1f7ff',width:palm?.042:.070,life:.115});
    FX.dust(e.x,e.y,e.z,9,{dir:[s,c],speed:4});
  }
  ATTACKS.meridianEdge={clip:'meridianEdge',swing:.088,active:[.116,.172],range:3.18,half:58,dmg:33,lunge:8,cancel:.32,power:1.52,stop:.052,cut:1,guardBreak:true,snd:'returnBlade',push:5,onHit:contact};
  ATTACKS.meridianRam={clip:'meridianRam',swing:.096,active:[.120,.18],range:2.65,half:53,dmg:29,lunge:8,cancel:.30,power:1.7,stop:.058,cut:0,guardBreak:true,snd:'returnPalm',push:10,onHit:contact};
  let target=null,until=-1,taken=0;
  const answer=Game.onParry;
  Game.onParry=function(s,manual){
    answer.call(this,s,manual);
    if(this.mode==='prologue'||s.friendly||s.kind!=='melee'||!s.src?.alive)return;
    target=s.src;until=Player.time+.83;
  };
  const initialize=Player.init;
  Player.init=function(...args){target=null;until=-1;taken=0;return initialize.apply(this,args);};
  function tryReturn(p){
    if(!target||p.time>until||!target.alive){target=null;return false;}
    if(Game.state!=='play'||p.state!=='free'||!p.onGround||Abilities.open||!Input.peek('attack',.14))return false;
    if(Math.hypot(target.x-p.x,target.z-p.z)>4.65||Math.abs(target.y-p.y)>1.5)return false;
    Input.take('attack',.14);p.target=target;target=null;until=-1;taken++;
    p.anim.overlay=null;p.anim.ovW=0;p.startAttack(p.hero==='clyde'?'meridianRam':'meridianEdge',null);
    return true;
  }
  return {tryReturn,get ready(){return !!target&&target.alive&&Player.time<=until;},get count(){return taken;}};
})();

