// Same geometry, clock, camera and world for each look: white share cannot be hidden by moving the camera.
const P=Player,HERO=ARGS.hero||'clyde',name=ARGS.name||'compare',out={};
Variant.set('sheetShade','A');
if(ARGS.body)Variant.set('sheetBody',ARGS.body);
Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;if(e.dispose)e.dispose();}Enemies.list.length=0;
P.setHero(HERO,true);place(-95,7,0);__run(1.2);Cam.yaw=P.yaw+.5;__run(.4);
const f=P.fig,c=R.camera,T=new THREE.Vector3(),gl=document.getElementById('gl'),cells=[];
const mats=[f.mHead,f.mSkin,f.mSuit];
const stats=()=>{const cv=document.createElement('canvas');cv.width=gl.width;cv.height=gl.height;const g=cv.getContext('2d');g.drawImage(gl,0,0);const p=g.getImageData(0,0,cv.width,cv.height).data;let n=0,sum=0;for(let i=0;i<p.length;i+=4){if(Math.min(p[i],p[i+1],p[i+2])>230)n++;sum+=(p[i]+p[i+1]+p[i+2])/3;}return {whitePct:100*n/(p.length/4),mean:sum/(p.length/4)};};
for(const option of ['A','B']){
  if(option==='B')mats.forEach((m,i)=>sheetWhiteMaterial(m,i===2));out[option]={};window.__cells=[];
  for(const [view,a] of [['front',0],['front quarter',.7],['profile',Math.PI/2],['back quarter',2.3]]){
    f.headM.getWorldPosition(T);const y=P.yaw+a;c.position.set(T.x+Math.sin(y)*.7,T.y+.06,T.z+Math.cos(y)*.7);c.lookAt(T.x,T.y-.02,T.z);c.updateMatrixWorld();Game.draw(0);out[option][view]=stats();__cell(option+' '+view+' 0.7m',T.x,T.y-.02,T.z,330);
  }
  cells.push(...window.__cells);window.__cells=[];
  for(const [view,a] of [['play',Math.PI],['full quarter',.7]]){
    const y=P.yaw+a;T.set(P.x,P.y+.95,P.z);c.position.set(T.x+Math.sin(y)*3.2,T.y+.2,T.z+Math.cos(y)*3.2);c.lookAt(T);c.updateMatrixWorld();Game.draw(0);out[option][view]=stats();__cell(option+' '+view,T.x,T.y,T.z,500);
  }
  cells.push(...window.__cells);
}
for(const view in out.A)if(out.B[view].whitePct>out.A[view].whitePct+100/(gl.width*gl.height))throw Error('white share rose: '+view+' '+JSON.stringify([out.A[view],out.B[view]]));
const ref=new Image();ref.src=`/dev/refs/heads/2026-10-18_user_${HERO}_face_sheet.jpg`;await ref.decode();
const sy=HERO==='clyde'?ref.height*.28:0,sh=HERO==='clyde'?ref.height*.57:ref.height;
const cv=document.createElement('canvas');cv.width=1800;cv.height=600+sh*1800/ref.width;const g=cv.getContext('2d');g.fillStyle='#121418';g.fillRect(0,0,cv.width,cv.height);cells.forEach((x,i)=>g.drawImage(x,i%6*300,Math.floor(i/6)*300));g.drawImage(ref,0,sy,ref.width,sh,0,600,1800,sh*1800/ref.width);
await fetch('/shot?name=white_'+HERO+'_'+name,{method:'POST',body:cv.toDataURL('image/png')});
return {out,errs:__errs.slice(0,3)};
