import {Glasswing} from './glasswing.js';
import {identity,trs,mul,point} from './gl.js';
const PI=Math.PI,TAU=PI*2,rad=v=>v*PI/180;
const palettes={
 reed:{cloth:0x364e60,coat:0xc1c0a2,trim:0xcba66b,tie:0xc46644,skin:0xaa7259,metal:0x465554,mark:0xbee4dc},
 flint:{cloth:0x4f3942,coat:0x9d4f3d,trim:0xd0a96a,tie:0x72a8a9,skin:0x795347,metal:0x44545a,mark:0xa5e3db},
 vigil:{cloth:0x384b4b,coat:0x566965,trim:0xb49b72,tie:0x985047,skin:0xb4ab8b,metal:0x536163,mark:0xff9469},
 needle:{cloth:0x494154,coat:0x76728a,trim:0xb59a77,tie:0xaf5f54,skin:0xd1c0a0,metal:0x59626c,mark:0xffa080},
 keeper:{cloth:0x514540,coat:0x846749,trim:0xbb9b63,tie:0x9e4936,skin:0x9c7757,metal:0x606360,mark:0xffb16c},
 cantor:{cloth:0x3b4555,coat:0x6d8491,trim:0xc3b791,tie:0x8a5b62,skin:0xcfc3ad,metal:0x465965,mark:0xf69d75},
 abbot:{cloth:0x403747,coat:0x776275,trim:0xd3ad66,tie:0xb85a46,skin:0x967457,metal:0x8d754f,mark:0xffcf88}
};
function makeRig(kind){
 const p=palettes[kind]||palettes[kind==='ox'?'keeper':'vigil'],nodes=[],joint={};const hammer=['flint','keeper','abbot','ox'].includes(kind),boss=kind==='abbot',hero=['flint','reed'].includes(kind);
 const thick=hammer?1.16:kind==='needle'?.87:1;
 function node(parent,key,x,y,z,shape=null,color=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,mode=0){
  const n={parent,shape,color,mode,local:trs(identity(),x,y,z,rx,ry,rz,sx,sy,sz),world:identity(),base:[x,y,z,rx,ry,rz],angles:key?[rx,ry,rz]:null};
  if(key)joint[key]=n;n.index=nodes.length;nodes.push(n);return n.index;
 }
 const bone=(par,key,x=0,y=0,z=0)=>node(par,key,x,y,z);
 const part=(par,shape,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=0)=>node(par,null,x,y,z,shape,col,w,h,d,rx,ry,rz,m);
 const metal=(par,shape,col,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>part(par,shape,col,x,y,z,w,h,d,rx,ry,rz,1);
 const hip=bone(-1,'hip',0,.94,0),torso=bone(hip,'chest',0,.16,0),head=bone(torso,'head',0,.73,.012);
 part(hip,'ball',p.cloth,0,.012,-.018,.52*thick,.38,.36);
 part(torso,'ball',p.cloth,0,.30,0,.69*thick,.75,.40);
 part(torso,'cuirass',p.coat,0,.30,0,.72*thick,.65,.44,0,0,0,7);
 for(let k=0;k<4;k++){const y=.13+k*.079,w=(.52+k*.032)*thick;
  if(hammer||!hero){metal(torso,'cuirass',k%2?p.metal:p.coat,0,y,.031,w,.16,.43);part(torso,'box',p.tie,0,y+.022,.224,.25,.022,.028);}
 }
 for(const side of [-1,1]){
  part(torso,'box',side===1?p.coat:p.cloth,side*.115,.42,.156,.142,.47,.066,-.11,side*.14,side*.49);
  part(torso,'box',p.trim,side*.091,.48,.212,.034,.37,.023,-.10,side*.13,side*.51);
 }
 part(torso,'pole',p.tie,0,.025,0,.64*thick,.18,.41);metal(torso,'box',p.trim,0,.055,.217,.13,.13,.036,0,0,.78);
 for(let i=0;i<3;i++)part(torso,'pole',i===1?p.trim:p.cloth,0,-.033+i*.053,0,.656*thick,.018,.418);
 const hem=bone(hip,'hem',0,.032,-.02);
 part(hem,'coat',p.cloth,0,-.14,0,.74*thick,.31,.58,0,0,0,7);
 for(const side of [-1,1]){part(hem,'vane',p.coat,side*.22,-.035,.12,.35,.62,.26,.15,side*.27,side*.10);part(hem,'vane',p.trim,side*.27,-.22,.15,.062,.33,.19,.15,side*.27,side*.10);}
 for(let j=-2;j<=2;j++){part(hem,'vane',j%2?p.cloth:p.coat,j*.107,-.04,-.18,.20,.73,.30,-.12,PI+j*.14,j*.055,7);}
 // The crest is raised from the coat, so it reads in silhouette and during turns.
 metal(torso,'ring',p.trim,0,.34,-.207,.155,1,.155,PI/2,0,0);part(torso,'vane',p.tie,0,.40,-.221,.14,.18,.04,0,PI,0);
 for(const s of [-1,1]){
  const tag=s<0?'L':'R',leg=bone(hip,'leg'+tag,s*.16*thick,-.015,0),shin=bone(leg,'shin'+tag,0,-.435,0),foot=bone(shin,'foot'+tag,0,-.41,.015);
  part(leg,'ball',p.cloth,0,-.19,0,.32*thick,.56,.35);part(leg,'lappet',p.cloth,0,-.25,0,.35*thick,.49,.39,0,0,0,7);
  part(leg,'vane',p.coat,s*.104,-.052,-.08,.164,.60,.16,-.12,PI+s*.35,s*.21,7);
  part(shin,'greave',p.cloth,0,-.226,0,.213*thick,.49,.23);
  metal(shin,'shoulder',p.metal,0,-.055,.065,.24,.17,.17);
  for(let j=0;j<3;j++)part(shin,'pole',j===0?p.trim:p.cloth,0,-.16-j*.073,0,.22-j*.015,.032,.21-j*.012);
  part(foot,'visage',p.cloth,0,-.018,.039,.225,.180,.278);part(foot,'ball',p.cloth,0,-.047,.092,.218,.142,.34);part(foot,'box',p.trim,0,-.093,.082,.196,.042,.32);
  const arm=bone(torso,'arm'+tag,s*.345*thick,.52,0),el=bone(arm,'el'+tag,0,-.337,0),hand=bone(el,'hand'+tag,0,-.285,.017);
  part(arm,'ball',p.coat,0,-.145,0,.255*thick,.44,.275);part(arm,'shoulder',s===1||hammer?p.metal:p.coat,s*.023,-.040,-.002,.34*thick,.22,.36);
  if(hammer||s===1){for(let k=0;k<3;k++)metal(arm,'shoulder',k===1?p.trim:p.metal,s*.028,-.064-k*.069,0,.34*thick-k*.027,.13,.32-k*.022);}
  part(el,'ball',p.cloth,0,-.121,0,.156,.32,.18);
  part(el,'post',p.metal,0,-.128,.019,.17,.19,.19);for(const h of [-.08,-.19])part(el,'pole',p.trim,0,h,.012,.181,.026,.198);
  part(hand,'ball',p.skin,0,-.034,.014,.145,.18,.131);part(hand,'ball',p.skin,-s*.059,-.024,.044,.069,.105,.075);
 }
 part(torso,'pole',p.skin,0,.638,.015,.17,.18,.16);
 if(hero){
  part(head,'visage',p.skin,0,.078,.019,.36,.423,.32);part(head,'ball',0x343337,0,.149,-.039,.36,.31,.31);
  part(head,'visage',p.skin,0,.061,.156,.055,.10,.071);
  for(const s of [-1,1]){part(head,'box',0x4a3936,s*.076,.103,.155,.087,.017,.024,0,s*.17,s*.15);part(head,'box',0xf3d190,s*.067,.093,.167,.039,.012,.016);part(head,'ball',p.skin,s*.161,.076,.015,.057,.088,.06);}
  if(kind==='reed'){
   part(head,'hat',0xc5a06d,-.018,.249,-.009,.483,.51,.432,-.10,.06,-.115,6);
   part(head,'hat',0x9d7951,-.018,.272,-.009,.36,.41,.327,-.10,.06,-.115,6);
   part(head,'pole',p.tie,-.019,.407,-.022,.116,.048,.113);
   part(head,'visage',0x43504f,0,.001,.092,.272,.144,.214,-.09);
   for(const s of [-1,1]){metal(head,'shoulder',0x756e58,s*.084,.021,.133,.12,.062,.095,0,s*.21,s*.19);part(head,'box',0x978263,s*.048,-.012,.192,.040,.012,.016);}
  }else{
   for(let i=0;i<9;i++){const a=i*TAU/9;part(head,'cone',i%2?0xc5c1a8:0xe1d4b7,Math.cos(a)*.13,.247,Math.sin(a)*.105,.14,.27,.135,.3*Math.sin(a),0,-.4*Math.cos(a));}
   part(head,'pole',p.tie,0,.166,.001,.353,.055,.308);part(head,'ball',0xc7bba5,.12,.24,-.17,.19,.18,.23);
   part(head,'box',0x443941,0,-.004,.118,.23,.076,.079);metal(head,'box',p.trim,-.106,.048,.124,.053,.16,.033,0,0,-.19);
  }
 }else if(boss){
  metal(head,'bell',p.metal,0,.15,0,.42,.48,.41);part(head,'ring',p.trim,0,-.148,0,.38,.3,.38,0,0,0,2);
  for(const s of [-1,1]){metal(head,'cone',p.trim,s*.262,.42,-.035,.105,.63,.11,0,0,-s*.49);metal(head,'cone',p.trim,s*.43,.64,-.04,.07,.32,.075,0,0,s*.16);}
  part(head,'box',p.mark,0,.16,.28,.045,.21,.05,0,0,-.21,2);
 }else{
  part(head,'ball',p.cloth,0,.09,-.015,.425,.50,.36);
  part(head,'shoulder',p.skin,0,.081,.096,.317,.348,.21,.05);
  part(head,'cone',p.skin,0,-.008,.113,.175,.214,.15,PI,0,0);
  for(const s of [-1,1])part(head,'box',p.mark,s*.077,.089,.205,.09,.020,.028,0,s*.15,s*.19,2);
  metal(head,'box',p.metal,0,.122,.202,.034,.22,.028);
  if(kind==='vigil')part(head,'hat',p.metal,0,.251,0,.313,.29,.31,0,0,.07);
  if(kind==='needle'){for(const s of [-1,1])part(head,'cone',p.trim,s*.127,.326,-.018,.111,.41,.089,-.18,0,-s*.31);}
  if(kind==='keeper')metal(head,'hat',p.metal,0,.244,0,.365,.47,.34);
  if(kind==='warden'){metal(head,'hat',0x567672,0,.247,0,.39,.42,.38,0,0,.10);for(let i=0;i<4;i++)part(head,'vane',i%2?0xb79461:0x919f99,-.175+i*.11,.24,-.16,.16,.45,.18,-.13,PI);}
  if(kind==='ox'){
   metal(head,'visage',0x856d51,0,.11,.03,.54,.47,.43);part(head,'box',0xffbb6f,0,.093,.223,.27,.034,.024,0,0,0,2);
   for(const side of [-1,1]){metal(head,'cone',0xc2b38a,side*.31,.26,-.02,.135,.46,.12,0,0,-side*1.1);metal(head,'cone',0xe3d1a1,side*.50,.40,-.019,.083,.33,.084,0,0,-side*.18);}
   metal(torso,'drum',0x715c49,0,.31,-.27,.59,.64,.54);for(let i=-1;i<=1;i++)part(torso,'box',0xffad64,i*.111,.33,-.53,.046,.34,.022,0,0,0,2);
  }
  if(kind==='cantor')metal(head,'ring',p.trim,0,.22,-.17,.313,1,.313,PI/2);
 }
 const scarf=bone(torso,'scarf',-.12,.585,-.152);part(scarf,'vane',p.tie,0,0,0,.235,.43,.22,0,PI);
 const tail=bone(scarf,'tail',0,-.32,-.096);part(tail,'vane',p.tie,0,0,0,.19,.48,.25,0,PI);
 const handIndex=nodes.indexOf(joint.handR),weapon=bone(handIndex,'weapon',0,-.063,.04);
 part(weapon,'pole',p.cloth,0,-.01,0,.07,.34,.072);
 for(let j=0;j<5;j++)metal(weapon,'pole',p.trim,0,-.15+j*.059,0,.075,.021,.077);
 if(hammer){part(weapon,'post',p.cloth,0,.47,0,.11,1.37,.117);metal(weapon,'drum',p.metal,0,1.02,0,.48,.67,.5,0,0,PI/2);
  for(const s of [-1,1]){metal(weapon,'drum',p.trim,s*.31,1.02,0,.50,.095,.51,0,0,PI/2);part(weapon,'pole',p.mark,s*.361,1.02,0,.24,.022,.24,0,0,PI/2,2);}
 }else if(kind==='cantor'){
  metal(weapon,'post',p.trim,0,.48,0,.069,1.65,.071);
  for(const s of [-1,1])metal(weapon,'cone',p.metal,s*.10,1.30,0,.101,.43,.1,0,0,-s*.22);
  part(weapon,'ball',p.mark,0,1.31,0,.12,.16,.12,0,0,0,2);
 }else{metal(weapon,'pole',p.trim,0,.14,0,.195,.04,.164);metal(weapon,'blade',hero?0xc3d3cd:0xb0b1a6,0,.15,0,1,1,1);
  part(weapon,'blade',p.mark,-.023,.15,.012,.38,.97,.65,0,0,0,1);}
 if(kind==='reed'){part(hip,'post',0x354344,-.22,.02,-.36,.091,.77,.098,-1.0,0,.21);metal(hip,'post',p.trim,-.19,.209,-.065,.114,.09,.12,-1.0,0,.21);
  const cape=bone(torso,'cape',-.01,.52,-.19);part(cape,'vane',0x628486,-.085,0,-.021,.39,.82,.44,-.10,PI,-.09,7);part(cape,'vane',0xd3c7a6,.092,-.012,-.042,.22,.72,.35,-.12,PI,.16,7);
  metal(cape,'ring',p.trim,-.073,-.20,-.108,.098,1,.098,PI/2);part(cape,'vane',p.trim,-.07,-.15,-.116,.12,.16,.04,0,PI);
 }
 return {nodes,joint,weapon,scale:boss?1.52:kind==='ox'?1.49:kind==='warden'?1.21:kind==='keeper'?1.19:kind==='flint'?1.075:1,hammer,base:identity(),tip:null,hilt:null};
}
const vecDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
function localPoint(m,p){const d=[p[0]-m[12],p[1]-m[13],p[2]-m[14]];return [0,4,8].map(i=>(d[0]*m[i]+d[1]*m[i+1]+d[2]*m[i+2])/(m[i]**2+m[i+1]**2+m[i+2]**2));}
function orient(m,dir,p){const y=norm(dir).map(v=>-v),ref=Math.abs(y[0])<.91?[1,0,0]:[0,0,1],proj=vecDot(ref,y),x=norm(ref.map((q,i)=>q-y[i]*proj));
 const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];for(let i=0;i<3;i++){m[i]=x[i];m[i+4]=y[i];m[i+8]=z[i];m[i+12]=p[i];}return m;}
function relative(out,parent,desired){for(const i of [0,4,8])for(const j of [0,4,8])out[j+i/4]=parent[i]*desired[j]+parent[i+1]*desired[j+1]+parent[i+2]*desired[j+2];}
const axis2=identity(),flatFoot=identity();
function twoBone(top,mid,target,pole,l1,l2,end=null,toe=0){
 const start=top.base.slice(0,3),delta=sub(target,start),v=norm(delta),reach=Math.min(l1+l2-.002,Math.max(.08,Math.hypot(...delta)));
 const line=(l1*l1+reach*reach-l2*l2)/(2*reach),lift=Math.sqrt(Math.max(0,l1*l1-line*line)),b=norm(pole.map((n,i)=>n-v[i]*vecDot(pole,v)));
 const arm=v.map((n,i)=>n*line+b[i]*lift),lower=v.map((n,i)=>n*reach-arm[i]);orient(top.local,arm,start);orient(axis2,lower,[0,0,0]);relative(mid.local,top.local,axis2);
 if(end){trs(flatFoot,0,0,0,toe,0,0);relative(end.local,axis2,flatFoot);}
}
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const blend=(a,b,t)=>a+(b-a)*t;
const cuts=[
 [[-46,-60,28,-36,32,-12],[23,38,-72,-99,-52,35],[31,60,-83,-67,-21,62]],
 [[41,69,-12,-81,-65,47],[-20,-48,53,-81,33,-20],[-33,-74,61,-58,37,-45]],
 [[-16,-24,11,-154,-8,-21],[31,10,3,-27,7,-4],[43,22,-7,-17,19,-8]],
 [[-50,-72,32,-94,14,-45],[20,33,-36,-88,-56,14],[45,71,-57,-33,-33,38]]
];
function pose(r,a,t){
 const j=r.joint;for(const n of Object.values(j)){n.angles[0]=n.base[3];n.angles[1]=n.base[4];n.angles[2]=n.base[5];}
 const rot=(key,x=0,y=0,z=0)=>{const v=j[key].angles;v[0]=rad(x);v[1]=rad(y);v[2]=rad(z);};
 const speed=Math.min(1,Math.hypot(a.vx,a.vz)/4.8),p=a.pace,beat=Math.sin(p),tide=Math.sin(t*2.15+a.id);
 let height=.885+.010*tide+Math.abs(Math.cos(p))*speed*.036,lean=speed*10,chYaw=-11,roll=0,hipYaw=0;
 rot('armL',-14-beat*speed*28,-8,-17);rot('elL',-32-11*speed,0,0);
 rot('armR',r.hammer?-53:-35+beat*speed*16,14,r.hammer?-28:13);rot('elR',r.hammer?-43:-49,0,6);rot('weapon',r.hammer?153:116,8,r.hammer?-49:-28);
 rot('head',-3,5,-2);rot('legL',beat*speed*34-7,0,-6);rot('legR',-beat*speed*34+3,0,5);
 rot('shinL',13+Math.max(beat,0)*speed*46);rot('shinR',13+Math.max(-beat,0)*speed*46);
 rot('footL',-8-Math.max(beat,0)*speed*18);rot('footR',-8-Math.max(-beat,0)*speed*18);
 const u=Math.min(1,a.age/Math.max(.01,a.dur));
 if(['swing','wind','strike','recover'].includes(a.act)){
  const k=(a.style??0)%4,frames=cuts[k],idle=[0,-11,12,-25,12,17];let from=idle,to=frames[0],v=0;
  if(a.act==='wind')v=smooth(u*1.8);
  if(a.act==='recover'){from=frames[2];to=idle;v=smooth(u);}
  if(a.act==='strike'){from=frames[0];to=frames[1];v=smooth(u/.26);if(u>.28){from=frames[1];to=frames[2];v=smooth((u-.28)/.7);}}
  if(a.act==='swing'){if(u<.22)v=smooth(u/.22);else if(u<.43){from=frames[0];to=frames[1];v=smooth((u-.22)/.21);}else if(u<.69){from=frames[1];to=frames[2];v=smooth((u-.43)/.22);}else{from=frames[2];to=idle;v=smooth((u-.69)/.31);}}
  const f=from.map((n,i)=>blend(n,to[i],v));lean=f[0]*.34+5;chYaw=f[1]*.63;hipYaw=f[1]*.43;roll=f[2]*.11;rot('armR',f[3],f[4],f[5]);rot('elR',-32-Math.max(0,-f[0])*.54,0,0);rot('weapon',r.hammer?139:147,0,9);
  rot('armL',r.hammer?-63:-30,r.hammer?-18:-31,r.hammer?-10:-37);rot('elL',r.hammer?-42:-32,0,r.hammer?-18:-12);
  height-=.072;rot('head',-lean*.72,-chYaw*.58);rot('legL',-27,0,-9);rot('shinL',32);rot('legR',17,0,9);rot('shinR',13);
  if(a.style===4&&a.squad){rot('armR',-85-60*(1-u),0,13);rot('elR',-8);rot('weapon',106);rot('armL',-71,-20,-36);}
  if(a.style===4&&!a.squad){const hit=smooth((u-.22)/.25);if(r.hammer){lean=-18+56*hit;chYaw=-20+29*hit;height-=.16*hit;
    rot('armR',-172+133*hit,8,-21);rot('elR',-19-16*hit);rot('weapon',167-38*hit,-8,-6);rot('armL',-151+110*hit,-8,-6);rot('elL',-37);}
   else{lean=16+18*hit;chYaw=-49+106*hit;hipYaw=-18+46*hit;roll=-19+25*hit;rot('armR',-60,-65+119*hit,22-41*hit);rot('elR',-40+24*hit);rot('weapon',115,0,39);rot('armL',-18,-16,-75);}}
 }
 if(a.act==='guard'||a.act==='catch'||a.shard&&a.act==='idle'){const caught=a.act==='catch';height-=.13;lean=caught?-12:7;chYaw=-25;rot('armR',-83,16,-26);rot('elR',-41,-12,18);rot('weapon',135,0,41);rot('armL',-63,-17,-17);rot('elL',-73,0,-19);rot('legL',-32,0,-9);rot('shinL',47);rot('legR',12,0,11);}
 if(a.act==='swing'&&a.style===5){
  const send=smooth((u-.21)/.18),ease=smooth((u-.58)/.42);
  lean=(-14+34*send)*(1-ease);chYaw=(-48+102*send)*(1-ease);hipYaw=chYaw*.44;height-=.10*(1-ease);
  rot('head',-lean*.45,-chYaw*.70);rot('armR',r.hammer?-90+38*send:-87-18*send,-42+108*send,34-76*send);
  rot('elR',-83+65*send);rot('weapon',r.hammer?142:102,9,40-77*send);
  rot('armL',-51+32*send,-18,-43-12*send);
 }
 if(a.act==='dash'){lean=43;chYaw=20;height-=.23*Math.sin(u*PI);rot('legL',-69+67*u,0,-9);rot('shinL',72);rot('legR',38-55*u,0,12);rot('armR',35,0,30);rot('weapon',67);}
 if(a.y>.06){rot('legL',-50,0,-8);rot('shinL',68);rot('legR',4,0,10);rot('shinR',36);roll-=7;}
 if(a.act==='hurt'){const v=Math.sin(u*PI);lean=-27*v;roll=-11*v;height-=v*.10;rot('armL',28,0,-40);rot('armR',13,0,48);}
 if(a.blockT>0&&a.act==='idle'){lean=-6;chYaw=-30;rot('armR',-78,16,-16);rot('elR',-32,0,17);rot('weapon',131,0,44);}
 if(a.act==='ring'||a.act==='roar'){const v=Math.sin(u*PI);height-=.18*(1-u);rot('armL',-72*v,-20,-72*v);rot('armR',-74*v,20,72*v);lean=9-21*v;rot('weapon',97);}
 if(a.act==='arrive'||a.act==='rise'){height-=.45*(1-u);lean=33*(1-u);rot('legR',-48*(1-u));rot('shinR',82*(1-u));}
 if(!a.live){const v=smooth(Math.min(1,a.age/.62));height-=.68*v;lean=-50*v;roll=42*v;rot('legL',-65*v);rot('shinL',65*v);rot('armR',22,0,44);}
 rot('hip',0,hipYaw,0);rot('chest',lean,chYaw,roll);
 rot('hem',-speed*8,0,beat*speed*5);rot('scarf',18+speed*42+Math.sin(t*5+a.id)*7,0,-18);rot('tail',8+Math.sin(t*6+a.id)*12,0,10+beat*5);
 if(j.cape)rot('cape',2+speed*16,0,beat*speed*5+tide*1.8);
 for(const n of Object.values(j)){const b=n.base,v=n.angles;trs(n.local,b[0],n===j.hip?height:b[1],b[2],v[0],v[1],v[2]);}
 if(a.live&&a.y<.05&&a.act!=='dash'&&a.act!=='drop'){
  for(const [tag,side] of [['L',-1],['R',1]]){const stride=p+(side>0?PI:0),step=speed*Math.pow(Math.max(0,Math.sin(stride)),1.4),lead=side<0?.16:-.12;
   const leg=j['leg'+tag];twoBone(leg,j['shin'+tag],[leg.base[0]+side*.043,.094-height+step*.18,lead+Math.cos(stride)*speed*.34],[side*.12,0,1],.435,.41,j['foot'+tag],step*.18);}
 }
}
export class Cast{
 constructor(r){this.r=r;this.rigs=new Map();}
 clear(){this.rigs.clear();}
 draw(a,t,groundColor){
  let r=this.rigs.get(a.id);if(!r||r.kind!==a.kind){r=a.kind==='glasswing'?new Glasswing():makeRig(a.kind);r.kind=a.kind;this.rigs.set(a.id,r);}
  const gl=this.r;if(a.kind==='glasswing')return r.draw(gl,a,t);pose(r,a,t);const sc=r.scale;
  const vanish=!a.live&&a.squad?Math.max(0,1-(a.age-.6)*1.5):1;if(vanish<=0)return;
  trs(r.base,a.x,a.y+Math.min(0,vanish-1)*.6,a.z,0,a.yaw,0,sc,sc,sc);
  for(const n of r.nodes)mul(n.world,n.parent<0?r.base:r.nodes[n.parent].world,n.local);
  if(a.live&&(r.hammer||['wind','strike','swing','recover','guard','catch'].includes(a.act))&&(a.style!==4||!a.squad&&r.hammer)){
   const j=r.joint,start=j.armL.index,end=j.legR.index,grip=point(r.nodes[r.weapon].world,0,r.hammer?.28:-.126,0),target=localPoint(j.chest.world,grip);
   twoBone(j.armL,j.elL,target,[-1,-.45,-.26],.337,.285);
   for(let i=start;i<end;i++){const n=r.nodes[i];mul(n.world,r.nodes[n.parent].world,n.local);}
  }
  for(const n of r.nodes)if(n.shape)gl.put(n.shape,n.world,a.mark>.045&&a.squad?0xe7cdb1:n.color,n.mode);
  const wm=r.nodes[r.weapon].world;r.tip=point(wm,0,r.hammer?1.12:1.42,0);r.hilt=point(wm,0,.18,0);return r;
 }
}

