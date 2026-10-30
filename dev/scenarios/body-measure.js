// Measured section ratios against the approved body, independent of lighting and camera.
const out={};
for(const hero of ['clyde','vee']){
 out[hero]={};const b=BUILD[hero],D=BODY_SHEET[hero],look=DRESS[hero];out[hero].build={torso:b.torso,arm:b.ua+b.fa,leg:b.th+b.sh};
 for(const v of ['A','B']){Variant.set('sheetBody',v);const S=suitShape(hero,b,look),rows=[];
  for(const [part,names,L0,L1] of [['arm',['upperArm','forearm'],b.ua,b.fa],['leg',['thigh','shin'],b.th,b.sh]]){
   for(let j=0;j<2;j++)for(const [t,w,f,bk] of D[names[j]].rows){const u=(j?L0+t*L1:t*L0)/(L0+L1),r=part==='arm'?S.armRad[0]:S.legRad(-1),L=j?L1:L0;rows.push({part:names[j],t,sheet:[w,f+bk].map(x=>x/D[names[j]].span),actual:[r(u,Math.PI/2)+r(u,-Math.PI/2),r(u,0)+r(u,Math.PI)].map(x=>x/L)});}
  }
  const q=[0,0];for(const [t,w,f,bk] of D.torso){let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
   for(let i=0;i<256;i++){torsoXZ(S.torsoRows,S.vTop,look.round,t,i/256*TAU,0,0,1,1,q);xmin=Math.min(xmin,q[0]);xmax=Math.max(xmax,q[0]);zmin=Math.min(zmin,q[1]);zmax=Math.max(zmax,q[1]);}
   const front=torsoXZ(S.torsoRows,S.vTop,look.round,t,Math.PI/2,0,0,1,1,q)[1],back=torsoXZ(S.torsoRows,S.vTop,look.round,t,Math.PI*1.5,0,0,1,1,q)[1];
   rows.push({part:'torso',t,sheet:[w,f+bk].map(x=>x/D.torsoPx),actual:[xmax-xmin,zmax-zmin].map(x=>x/b.torso),midlineDepth:(front-back)/b.torso});
  }
  out[hero][v]=rows;
 }
}
return out;
