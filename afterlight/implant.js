'use strict';

// The rail run has a quieter implant. The gun magazine, partner, aim and ability readouts keep the live data of the original HUD.
const MeridianImplant=(()=>{
  const draw=HUD.iDraw,banner=HUD.iBanner;
  function label(ctx,text,x,y,size,color,weight=500,align='left'){
    ctx.fillStyle=color;ctx.textAlign=align;ctx.font=weight+' '+size+'px "Consolas",monospace';ctx.fillText(text,x,y);
  }
  function meter(ctx,x,y,width,height,amount,ink){
    ctx.fillStyle='#29363b';ctx.fillRect(x,y,width,height);ctx.fillStyle=ink;ctx.fillRect(x,y,width*clamp01(amount),height);
  }
  HUD.iDraw=function(ctx,W,H,s,proj){
    if(Game.mode!=='arcade'||Touch.on)return draw.call(this,ctx,W,H,s,proj);
    const dt=this.step();this.iLife(dt);
    ctx.save();ctx.scale(s,s);const w=W/s,h=H/s,p=Player,x=36,y=h-66;
    ctx.textBaseline='alphabetic';ctx.shadowColor='#061017';ctx.shadowBlur=4;
    const tone=p.hp/p.maxHp<=.30?'#ff8a72':'#efd0ad';
    label(ctx,p.hero==='clyde'?'CLYDE':'VEE',x,y-15,18,'#fff2df',700);
    label(ctx,Math.ceil(p.hp)+' / '+Math.round(p.maxHp),x+205,y-15,11,tone,600,'right');
    ctx.shadowBlur=0;meter(ctx,x,y-6,205,5,p.hp/p.maxHp,tone);
    if(p.over>0)meter(ctx,x,y+1,205,2,p.over/100,'#9fe2d3');
    label(ctx,'WEIGHT  '+Math.floor(Combat.debt),x,y+23,12,'#efce9e',600);
    const cost=Tune.get('costRelease');
    label(ctx,Combat.debt>=cost?Input.label('release')+'  /  COUNTER':cost+' FOR COUNTER',x+205,y+23,10,Combat.debt>=cost?'#e6bc83':'#bdc6c6',500,'right');
    const a=Abilities.ab;if(a)label(ctx,Input.label('ability')+'  /  '+String(a.name||'Ability').toUpperCase(),x,y+42,10,'#abd2c9');
    label(ctx,String(Math.round(Arcade.shown)).padStart(5,'0'),w-34,42,19,'#fae7cf',600,'right');
    label(ctx,Game.remaining()+' HOSTILE'+(Game.remaining()===1?'':'S'),w-34,59,10,'#bdcbce',500,'right');
    if(p.hero==='vee'){
      label(ctx,'STREAK  '+Combat.streak,w-34,h-43,13,Combat.streak?'#f9c685':'#c8d3d0',600,'right');
      if(Combat.tier)label(ctx,tierName(Combat.tier).toUpperCase(),w-34,h-25,10,'#e1ac80',600,'right');
    }
    ctx.restore();
    if(p.hero==='clyde')this.iGun(ctx,W,H,s,dt,1);
    if(Net.connected)this.iPartner(ctx,W,H,s,dt,1);
    this.iNotes(ctx,W,H,s,dt);this.iLifeOver(ctx,W,H,s);
  };
  HUD.iBanner=function(ctx,b,W,H,s){
    if(Game.mode!=='arcade'||!b.n||b.n>6||Touch.on)return banner.call(this,ctx,b,W,H,s);
    if(b.t>1.9)return;
    const alpha=clamp01(b.t*5)*clamp01((1.9-b.t)*2.8),x=36*s,y=63*s;
    ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor='#0a1015';ctx.shadowBlur=6;ctx.fillStyle='#eaba87';ctx.fillRect(x,y-24*s,3*s,35*s);
    label(ctx,b.over||'MERIDIAN LINE',x+14*s,y-11*s,9*s,'#eac09b',600);
    ctx.fillStyle='#fff1de';ctx.font='italic '+27*s+'px Georgia,serif';ctx.fillText(b.text.toLowerCase().replace(/^./,c=>c.toUpperCase()),x+13*s,y+15*s);ctx.restore();
  };
  return {};
})();

