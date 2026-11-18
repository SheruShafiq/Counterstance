import {BRIDGES} from './sim.js';
const T=Math.PI*2;
const C={stone:0x435351,deep:0x273939,edge:0x97866c,iron:0x293739,brass:0xa78656,gold:0xe1b36e,wood:0x543d37,red:0x974e3b,roof:0x263e42,light:0xffc77b};
function dice(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export class Site{
 constructor(r){this.r=r;this.zone=-1;this.flags=[];this.bells=[];}
 build(zone){
  if(this.zone===zone)return;this.zone=zone;const r=this.r;r.reset(true);const rnd=dice(731+zone*811);this.flags=[];this.bells=[];this.lamps=[];
  const item=(n,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=0)=>r.item(n,c,x,y,z,w,h,d,rx,ry,rz,m,true);
  const beam=(a,b,w,c,d=w,m=0)=>r.segment(a,b,w,c,m,true,d);
  const block=(c,x,y,z,w,h,d,ry=0,m=0)=>item('box',c,x,y,z,w,h,d,0,ry,0,m);
  const round=(c,x,y,z,w,h,d=w,m=0)=>item('pole',c,x,y,z,w,h,d,0,0,0,m);
  const band=(c,x,y,z,rad)=>item('fillet',c,x,y,z,rad,1,rad,0,0,0,1);
  const colors=[0x566360,0x65564e,0x515462],s=colors[zone];
  block(C.deep,0,-3.45,0,345,.2,345,0,4);
  round(C.deep,0,-1.28,0,30.5,2.43,30.5);round(C.edge,0,-.28,0,30,.22,30);round(s,0,-.14,0,29.8,.28,29.8,3);
  for(const rad of [3.1,3.22,9.03,13.65,13.83])band(rad<4?0x9a8a69:0x827b67,0,.017,0,rad);
  for(let i=0;i<64;i++){const a=i*T/64,rr=13.22;block(i%4===0?C.gold:0x827966,Math.sin(a)*rr,.026,Math.cos(a)*rr,.055,.018,i%4===0?.55:.22,a,1);}
  for(let i=0;i<12;i++){const a=i*T/12,x=Math.sin(a)*14,z=Math.cos(a)*14;if(Math.abs(x)<3.2)continue;
   block(C.stone,x,.26,z,2.6,.52,.63,a);block(C.edge,x,.56,z,2.72,.1,.73,a);
  }
  const lantern=(x,z,size=1,base=0)=>{
   this.lamps.push([x,base+1.57*size,z,size]);
   block(C.deep,x,base+.16*size,z,.67*size,.32*size,.67*size);round(C.brass,x,base+.69*size,z,.18*size,1.1*size);
   block(C.wood,x,base+1.32*size,z,.57*size,.12*size,.57*size);
   item('ball',C.light,x,base+1.57*size,z,.39*size,.53*size,.39*size,0,0,0,2);
   for(const dx of [-.23,.23])for(const dz of [-.23,.23])block(C.iron,x+dx*size,base+1.62*size,z+dz*size,.047*size,.62*size,.047*size);
   item('hat',C.roof,x,base+1.96*size,z,.47*size,.65*size,.47*size);round(C.brass,x,base+2.2*size,z,.08*size,.36*size);
  };
  const roof=(x,y,z,w,d,tone=C.roof)=>{
   item('eave',C.wood,x,y-.13,z,w*.97,w*.66,d*.96);
   item('eave',tone,x,y,z,w,w*.69,d);block(C.brass,x,y+w*.195,z,w*.34,.11,d*.13);
   for(const front of [-1,1])for(let n=-5;n<=5;n++){const xx=n*w*.079;beam([x+xx,y+.023+w*.69*.07*Math.pow(Math.abs(n*.159),5),z+front*d*.49],[x+xx*.38,y+w*.16,z+front*d*.12],.065,0x525956);}
   for(const sign of [-1,1])for(const e of [-1,1])beam([x+sign*w*.32,y+.08,z+e*d*.33],[x+sign*w*.53,y+.41,z+e*d*.53],.12,C.brass);
  };
  const tower=(x,z,h,w)=>{
   block(C.deep,x,-2.5+h*.29,z,w*.79,h*.62,w*.79);
   for(const side of [-1,1]){for(const k of [-1,1])block(C.wood,x+side*w*.38,h*.22-1.4,z+k*w*.39,.23,h*.44,.22);for(let k=0;k<3;k++)block(0x53605b,x,h*(.14+.09*k)-1.8,z+side*w*.40,w*.81,.11,.13);}
   for(let j=0;j<3;j++){const y=-2.3+h*(.44+.22*j),ww=w*(1-.22*j);
    block(j%2?C.wood:C.iron,x,y,z,ww*.67,h*.18,ww*.67);
    for(const side of [-1,1])for(let k=-2;k<=2;k++)block(k%2?0x776550:C.light,x+k*ww*.094,y+.13,z+side*ww*.35,.075,h*.10,.045,0,k%2?0:2);
    roof(x,y+h*.10,z,ww,ww);
   }round(C.brass,x,h*.94-2,z,.12,h*.17);
  };
  const gate=(x,z,scale=1)=>{
   for(const side of [-1,1]){const px=x+side*3.24*scale;block(C.deep,px,.38*scale,z,1.3*scale,.76*scale,1.3*scale);
    round(C.red,px,3.1*scale,z,.68*scale,5.6*scale);for(const h of [.76,1.0,4.83,5.3])round(C.brass,px,h*scale,z,.73*scale,.10*scale);
    beam([px,4.2*scale,z],[px-side*1.55*scale,5.8*scale,z],.22*scale,C.wood);
   }block(C.wood,x,4.93*scale,z,8.6*scale,.29*scale,.57*scale);
   block(C.red,x,5.64*scale,z,9.4*scale,.5*scale,.72*scale);roof(x,5.88*scale,z,10.1*scale,2.45*scale);
   for(let j=-2;j<=2;j++){const px=x+j*.83*scale;beam([px,(5.59-.21*Math.cos(j)) *scale,z-.39*scale],[px,4.87*scale,z-.39*scale],.027*scale,C.brass);item('vane',j%2?0xd7c7a5:C.red,px,4.89*scale,z-.4*scale,.28*scale,.65*scale,.18*scale);}
  };
  // Cantilevered processional bridges make the court's drop visible from every side.
  for(const dir of zone===2?[-1,1]:[-1])for(let j=0;j<15;j++){
   const z=dir*(14+j*1.42);block(s,0,-.23-j*.023,z,4.5,.42,1.37,0,3);
   if(j%3===0){for(const x of [-2.5,2.5]){block(C.deep,x,-1.5,z,.32,4.7,.45);lantern(x,z,.73);}}
  }
  if(zone<2){for(const [a,b,x0,x1,w] of BRIDGES[zone].pieces){const len=b-a,steps=Math.ceil(len/.82),yaw=Math.atan2(x1-x0,len);
   for(let j=0;j<steps;j++){const u=(j+.5)/steps,x=x0+(x1-x0)*u,z=a+len*u;
    block(zone===0?0x736757:0x596366,x,-.135,z,w,.27,Math.hypot(len,x1-x0)/steps-.055,yaw,zone===0?8:1);
    if(j%4===0)for(const k of [-1,1]){const sx=x+k*(w*.48);block(C.iron,sx,-1.55,z,.26,3.83,.36);block(C.brass,sx,.35,z,.32,.12,.42);}
   }
   for(const k of [-1,1]){beam([x0+k*w*.43,-.40,a],[x1+k*w*.43,-.40,b],.32,C.wood);}
   for(const z of [a+.15,b-.15])block(0xd6b178,z===a+.15?x0:x1,.022,z,w*.98,.016,.09,yaw,1);
  }for(const side of [-1,1]){const x=side*3.5;block(C.deep,x,.34,54,1.45,.68,1.45);round(C.brass,x,.78,54,1.13,.25);item(side<0?'blade':'bell',side<0?0xadcfca:C.gold,x,1.43,54,.63,.85,.6,0,0,side<0?-.22:0,1);lantern(side*4.8,52,1.25);}
   gate(0,57,1.13);
  }
  for(let i=0;i<22;i++){
   const a=i*T/22+rnd()*.11,rad=44+rnd()*36,x=Math.sin(a)*rad,z=Math.cos(a)*rad,h=5+rnd()*15,w=3+rnd()*4;
   if(zone===0||i%4===0)tower(x,z,h,w);else{item('post',zone===1?0x4a3e3e:0x454450,x,-2+h/2,z,w*.73,h,w*.73,0,a);if(zone===1){round(C.iron,x,h*.84-2,z,w*.9,.55);round(0xff8440,x,h-2,z,w*.41,.07,w*.41,2);}else{item('cone',C.brass,x,h-2,z,w*.8,2,w*.8);}}
  }
  if(zone===0){
   gate(0,15.5,1.65);for(const k of [-1,1]){tower(k*17,12,12.7,8);tower(k*27,23,17,8.3);gate(k*24,36,.9);}
   for(const side of [-1,1])for(let j=0;j<7;j++){
    const x=side*(16.2+j*1.4),z=-11+j*1.2;item('post',C.deep,x,-1.55,z,1.0,3.3,1.0);
    beam([x,-.2,z],[x+side*1.4,1.15+j*.23,z+.5],.22,0x655a46);item('hat',0x8a6a51,x+side*1.45,1.17+j*.23,z+.5,.9,.35,.63);
   }
  }else if(zone===1){
   for(const side of [-1,1])for(let j=0;j<4;j++){const x=side*(16.2+j*.55),z=-9+j*6.3,h=6+j*.5;
    round(C.iron,x,h*.28-1,z,4.1,h);item('cone',0x6f4e3f,x,h*.83-1,z,4.4,h*.33,4.4);round(C.deep,x,h*1.12-1,z,1.9,h*.46);
    for(let k=0;k<4;k++)round(C.brass,x,h*(.14+.22*k)-1,z,k===3?2:4.23,.14);
    for(let k=-1;k<=1;k++)block(0xffa353,x+k*.64,1.54,z-2.05,.2,1.78,.07,0,2);
    beam([x,3.9,z],[x-side*2,4.7,z+3],.48,0x71645b);beam([x-side*2,4.7,z+3],[x-side*2,4.7,z+6],.48,0x71645b);
   }
   for(const x of [-6,6]){block(C.iron,x,4.2,16,1,10,1);for(let k=0;k<8;k++)block(C.brass,x,1+k*1.03,16,1.03,.07,1.03);}
   block(C.iron,0,9,16,16,.8,1.25);for(let i=0;i<8;i++)beam([-7+i*2,7.8,16],[-5+i*2,9,16],.14,C.brass);
  }else{
   for(let i=0;i<10;i++){const a=i*T/10,rad=18,x=Math.sin(a)*rad,z=Math.cos(a)*rad,h=5.5+(i%3)*1.2;
    block(C.deep,x,h*.4-1,z,.95,h,1.36,a);block(C.brass,x,h*.9-1,z,2.2,.3,1.8,a);
    beam([x,h*.89-1,z],[x*.88,h+1,z*.88],.26,0x82725d);
    const end=[x*.87,h-1.7,z*.87];beam([x*.88,h+1,z*.88],end,.06,C.brass);this.bells.push([end[0],end[1]-.8,end[2],1+(i%2)*.3,i]);
   }
   for(const side of [-1,1]){const x=side*5.1;beam([x,-2,17],[x,13.5,17],1.22,C.deep);beam([x,12.8,17],[x+side*1.5,17,17],.69,C.brass);}
   beam([-5.2,11.4,17],[5.2,11.4,17],.8,C.brass);this.bells.push([0,6.8,17,3,9]);beam([0,11.4,17],[0,9.3,17],.27,C.brass);
  }
  // Twisted shoreline maples share a canopy silhouette, but each branch forks on its own angles.
  if(zone!==1){const leafC=zone===0?[0x8f4733,0xc27b43,0xa85a35,0x754333,0xd9a05b]:[0x726880,0xa59aa7,0x806b82,0x615d75,0xc6a99d];
   const tree=(x,z,h,dir)=>{const trunk=[x-.36*dir,h*.42,z+.24],crown=[x+.5*dir,h*.73,z-.15];beam([x,-1.8,z],trunk,.57,0x4e443b,.42);beam(trunk,crown,.33,0x615044,.30);
    for(let k=0;k<10;k++){const a=k*2.4+rnd()*.45,len=(.23+rnd()*.24)*h,root=k%3?crown:trunk;
     const mid=[root[0]+Math.sin(a)*len*.45,root[1]+h*.11,root[2]+Math.cos(a)*len*.55],end=[root[0]+Math.sin(a)*len,root[1]+h*(.10+rnd()*.19),root[2]+Math.cos(a)*len];
     beam(root,mid,.17,0x685448);beam(mid,end,.086,0x776350);
     for(let j=0;j<18;j++){const b=rnd()*T,spread=Math.sqrt(rnd())*1.28,xx=end[0]+Math.sin(b)*spread,zz=end[2]+Math.cos(b)*spread,yy=end[1]+rnd()*.51-spread*.15;
      item('leaves',leafC[Math.floor(rnd()*leafC.length)],xx,yy,zz,.78+rnd()*.50,.47+rnd()*.21,.73+rnd()*.51,.14*rnd(),b,.18*rnd());}
    }
   };
   tree(-14.6,7.5,7.3,-1);tree(16,-.4,6.9,1);tree(14,15.8,7.5,-1);tree(-17,-12,5,1);
   for(let j=0;j<82;j++){const a=rnd()*T,rr=3+rnd()*10;item('vane',leafC[j%leafC.length],Math.cos(a)*rr,.043,Math.sin(a)*rr,.062+rnd()*.08,.10,.09,Math.PI/2,rnd()*T,0);}
  }
  for(const side of [-1,1])for(let j=0;j<5;j++){const x=side*(10.8+j%2*1.6),z=-8.5+j*4.4;lantern(x,z,1+(j%2)*.20);}
  for(const side of [-1,1])for(let i=0;i<3;i++){
   const x=side*(9.6+i*2.0),z=9+i*2.2,y=4.6+i*.6;
   beam([x,0,z],[x,y+.2,z],.09,C.brass);beam([x-.77,y,z],[x+.77,y,z],.07,C.brass);this.flags.push([x,y,z,i+side]);
  }
  // The playable bell hangs within reach, separate from the architecture beyond the court.
  for(const x of [-1.55,1.55]){block(C.iron,x,1.15,8.3,.26,2.3,.38);block(C.brass,x,.16,8.3,.62,.32,.65);}
  block(C.wood,0,2.45,8.3,3.8,.27,.44);beam([0,2.54,8.3],[0,2.13,8.3],.10,C.brass);
 }
 animate(t,ready,impact,fx){
  const r=this.r;
  if(fx)for(const [x,y,z,size] of this.lamps)r.glow(x,y,z,.9*size,0xffba66,.63);
  for(const [x,y,z,i] of this.flags){
   let xx=x,zz=z;for(let j=0;j<5;j++){const a=.10*Math.sin(t*2.1+i+j*.67),nz=zz+.06+Math.sin(t*1.8+j*.57+i)*.057;
    r.item('box',j===3?0xe3ba7c:this.zone===2?0x69718d:0xad5942,xx,y-j*.44-.22,zz,1.28,.46,.035,(zz-nz)*2,0,a);xx+=a*.19;zz=nz;}
  }
  const bell=(x,y,z,s,i,lit)=>{const lean=.045*Math.sin(t*1.2+i)+impact*.20*Math.sin(t*18);r.item('bell',lit?0xcdac6c:0x92744d,x,y,z,s,s,s,0,0,lean,1);
   for(const dy of [-.60,.36,.55])r.item('ring',lit?0xffce81:0xb39769,x,y+dy*s,z,(dy<0?.89:.7)*s,1,(dy<0?.89:.7)*s,0,0,lean,lit?2:1);
   r.item('ball',0x443e37,x+lean*s,y-.8*s,z,.32*s,.58*s,.32*s);
  };
  for(const b of this.bells)bell(...b,false);bell(0,1.59,8.3,.74,1,ready);
  if(ready)r.item('ring',0xf1c582,0,.048,8.3,1.45+Math.sin(t*2)*.12,1,1.45+Math.sin(t*2)*.12,0,0,0,2);
  if(!fx)return;
  for(let i=0;i<35;i++){const x=Math.sin(i*9.41)*18,z=Math.cos(i*4.31)*19;
   if(this.zone===0){const y=8-((t*5+i*3.77)%8);r.item('box',0x879795,x+y*.19,y,z,.014,.25,.014,0,0,-.20);}
   else{const y=(t*(.5+i%4*.12)+i*3.77)%8;r.item('vane',this.zone===1?0xe29a55:0xb3b2b7,x+Math.sin(t+i)*.55,y,z,.07,.13,.08,t+i,t*.5+i,0,1);}
  }
 }
}

