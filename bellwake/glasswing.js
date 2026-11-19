import {identity,mul,point,trs} from './gl.js';

const PI=Math.PI;
const copper=0x9e754d,ivory=0xf5d5a0,ink=0x273b43;

export class Glasswing{
 constructor(){
  this.nodes=[];this.hinges=[];this.tails=[];this.base=identity();this.lensWorld={};
  const add=(parent,shape,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,mode=0,lens=0)=>{
   const n={parent,shape,color,lens,mode,local:trs(identity(),x,y,z,rx,ry,rz,sx,sy,sz),world:identity()};this.nodes.push(n);return n;
  };
  const root=this.root=add(null,null,0,0,0,0);
  add(root,'ball',ink,0,0,0,.59,1.01,.65);add(root,'greave',copper,0,-.20,0,.47,.88,.47);
  for(let k=0;k<6;k++){const w=.44-.035*k;add(root,'pole',k%2?0x52666b:copper,0,-.42-k*.102,-.04*k,w,.125,w*.86);}
  add(root,'shoulder',0xe4d9b0,0,.24,.02,.79,.40,.68);add(root,'visage',0x324a50,0,.34,.20,.49,.43,.40);
  add(root,'visage',0x876a48,0,.26,.255,.39,.27,.30);add(root,'visage',ink,0,.30,.347,.30,.21,.17);
  add(root,'ball',0xbbac7e,0,.01,.30,.38,.49,.16);add(root,'ball',ink,0,.00,.37,.28,.40,.09);
  add(root,'ball',0xffd492,0,-.01,.415,.15,.24,.07,0,0,0,2);
  for(let k=0;k<4;k++)add(root,'box',k%2?ivory:copper,0,-.39-k*.13,.22-k*.052,.17-k*.021,.025,.028);
  for(const side of [-1,1]){
   add(root,'ball',0x445859,side*.158,.382,.342,.176,.151,.133);
   add(root,'ball',0x80c8b6,side*.170,.387,.389,.114,.109,.098,0,0,0,9);
   add(root,'ball',ivory,side*.184,.419,.429,.045,.042,.035,0,0,0,2);
   for(let k=0;k<3;k++){
    const x=side*(.29+.032*k),y=.09-.13*k,z=.10+.015*k;
    add(root,'post',copper,x,y,z,.040,.46-k*.045,.045,0,0,side*.99);
    add(root,'post',ink,x+side*.22,y-.23,z+.04,.036,.41-k*.044,.038,-.29,0,-side*.22);
    add(root,'cone',ivory,x+side*.18,y-.42,z+.10,.038,.099,.038,PI,0,-side*.25);
   }
   add(root,'cone',copper,side*.22,.64,.115,.047,.54,.047,0,0,-side*.66);
   for(let j=0;j<6;j++)add(root,'vane',j%2?ivory:0xb9bb91,side*(.21+.028*j),.59+j*.048,.14,.051,.13+.016*j,.05,.13,0,side*1.95);
   const upper=add(root,null,0,0,0,0),lower=add(root,null,0,0,0,0);this.hinges.push({side,upper,lower});
   add(upper,'fore',0xffffff,0,0,0,1,1,1,0,0,0,10);
   add(lower,'hind',0xffffff,0,0,0,1,1,1,0,0,0,10);
   add(upper,'ball',ink,1.38,.51,.12,.61,.48,.10,0,0,.32);
   add(upper,'ring',copper,1.38,.51,.18,.31,1,.25,PI/2,0,0,1);
   const eye=add(upper,'ball',0x5eac9b,1.38,.51,.171,.49,.37,.13,0,0,.27,9,side);
   add(eye,'ball',0x193b4c,0,.01,.52,.70,.66,.50);add(eye,'ball',0xffdda5,0,.03,.78,.31,.39,.28,0,0,0,2);
   this.lensWorld[side]=eye.world;
   for(let k=0;k<5;k++){const x=.62+k*.29;add(upper,'ball',ivory,x,.57+.24*Math.sin(k*.63),.109,.09-.008*k,.056,.043,0,0,.22,9);}
   add(lower,'ball',ink,.81,-.34,.10,.30,.24,.075);add(lower,'ball',0xc8bb8b,.81,-.34,.145,.17,.14,.038,0,0,0,9);
   const tail=add(lower,null,0,0,0,0);this.tails.push({node:tail,side});
   add(tail,'vane',0x64969a,.01,0,0,.22,.83,.24,0,0,.28,9);
   add(tail,'vane',0xc0ba8b,.23,-.62,.12,.13,.54,.19,-.12,0,-.08,9);
   add(tail,'ball',ivory,.24,-1.03,.25,.115,.17,.09,0,0,.2,9);
   for(let k=0;k<3;k++)add(root,'vane',k===0?ivory:copper,side*(.20+k*.04),.02-k*.15,.15,.065,.53-k*.06,.11,-.35,0,side*.49,1);
  }
 }
 draw(gl,a,t){
  const u=Math.min(1,a.age/Math.max(.01,a.dur)),tell=a.act==='wind'?u:0,stroke=a.act==='strike'?Math.sin(u*PI):0;
  const fall=a.live?0:Math.min(1,a.age/.72),entry=a.act==='arrive'?1-u:0;
  const fade=a.live?1:Math.max(0,1-(a.age-.65)*1.45);if(!fade)return;
  const flap=Math.sin(t*5.7+a.id),bob=Math.sin(t*3.2+a.id)*.075;
  trs(this.base,a.x,a.y+1.73+bob+entry*1.2-fall*1.45,a.z,-.08+tell*.15,a.yaw,fall*1.1,fade,fade,fade);
  for(const {side,upper,lower} of this.hinges){
   const fold=.31+.21*flap+tell*.82+entry*.55-stroke*.60+fall*.40;
   trs(upper.local,side*.14,.15,0,-.11,side*fold,side*(.10*flap+.12*tell),side,1,1);
   trs(lower.local,side*.13,.05,-.09,.21,side*(.33+.27*Math.sin(t*5.7-.38)+tell*.35),side*(.11+.06*flap),side,1,1);
  }
  for(const {node,side} of this.tails)trs(node.local,.70,-.70,.01,.32+.22*Math.sin(t*5.7-.8),.15*side,.05+.19*Math.sin(t*3.2+side));
  for(const n of this.nodes){
   mul(n.world,n.parent?n.parent.world:this.base,n.local);
   const lens=n.lens||n.parent?.lens;
   if(n.shape&&(!lens||(lens===1?a.lenses===2:a.lenses>0)))gl.put(n.shape,n.world,a.mark>.07?0xe5d3aa:n.color,a.mark>.07?1:n.mode);
  }
  this.tip=point(this.base,0,.03,.42);this.hilt=this.tip;return this;
 }
}

