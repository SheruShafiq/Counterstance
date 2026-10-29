// CS-227, step 6 (the far body, js/farbody.js): five puppet heroes round you (?seats=5, js/seats.js), drawn with the far body off and on.
// Measures the frame's draw calls and triangles both ways, each puppet's own draw calls near and far, that the two pictures are the same
// (the far copy is the same triangles in the same materials: no pop), and that the band holds (far past 11 m, near again under 9 m).
// `--sheet <dir>` saves the play camera's frames (off, on, and a puppet walked in across the band). Prints one JSON line; exits 1 on a fail.
import {open} from './headless.mjs';
const sheet=process.argv.includes('--sheet')?process.argv[process.argv.indexOf('--sheet')+1]:null;
const H=await open({path:'/?seats=5',gpu:true}),steps={},out={};
try{
 await H.page.evaluate(async()=>{await import('/dev/drive.js');for(const b of document.querySelectorAll('button'))if(/GOT IT/i.test(b.textContent)&&b.offsetParent)b.click();});
 await H.page.evaluate(()=>{Game.start(1);Game.queue=[];__run(0.5);for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list=[];Seats.dumStill=true;__run(0.5);Game.banner=null;Prompt.cur=null;});
 const frame=(on)=>H.page.evaluate((on)=>{FarBody.on=on;Game.drawScene(1/60);const I=R.renderer.info;I.autoReset=false;I.reset();Game.drawScene(1/60);const r={calls:I.render.calls,tris:Math.round(I.render.triangles/1000)};I.autoReset=true;
  r.per=[...Seats.figs.values()].map(f=>({seat:f.seat,hero:f.hero,d:+Math.hypot(f.x-R.camera.position.x,f.z-R.camera.position.z).toFixed(1),calls:FarBody.calls(f.fig),far:!!(FarBody.st.get(f.fig)||{}).far}));return r;},on);
 out.off=await frame(false);
 out.on=await frame(true);
 steps.fewerCalls=out.on.calls<out.off.calls;steps.trianglesWithin5pc=out.on.tris<=out.off.tris*1.05; // (a part the figure hides is collapsed to a point in the copy: its triangles still drawn, empty)
 steps.farOnlyPast11=out.on.per.every(p=>p.far===(p.d>11)||(p.d>9&&p.d<=11));
 // the same picture: both frames read back from the canvas, compared pixel for pixel
 const px=(on)=>H.page.evaluate((on)=>{FarBody.on=on;Game.drawScene(1/60);Game.drawScene(1/60);const c=R.renderer.domElement,g=document.createElement('canvas');g.width=c.width;g.height=c.height;const x=g.getContext('2d');x.drawImage(c,0,0);return Array.from(x.getImageData(0,0,g.width,g.height).data);},on);
 const a=await px(false),b=await px(true);let diff=0,big=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>0)diff++;if(d>24)big++;}
 out.pixels={changed:diff,overThreshold:big,of:a.length/4};steps.samePicture=big<=out.pixels.of*0.0005;
 // the band: one puppet walked in from 14 m to 6 m and back out; far until under 9, near until past 11
 const band=await H.page.evaluate(()=>{Seats.dummies=0;const f=Seats.figs.get(1),c=R.camera.position,res=[];FarBody.on=true;
  for(const d of [14,12,10.5,9.5,8.5,7,8.5,9.5,10.5,11.5,13]){const dir=Math.atan2(f.x-c.x,f.z-c.z);f.net.x=f.x=c.x+Math.sin(dir)*d;f.net.z=f.z=c.z+Math.cos(dir)*d;f.update(1/60);Game.drawScene(1/60);res.push([d,!!(FarBody.st.get(f.fig)||{}).far]);}return res;});
 out.band=band;steps.bandHolds=JSON.stringify(band.map(x=>x[1]))===JSON.stringify([true,true,true,true,false,false,false,false,false,true,true]);
 // the sheet: one puppet straight ahead of the play camera at 8, 10.5, 12 and 16 m, the far body off and on, cropped round it
 if(sheet){const shots=[];for(const d of [8,10.5,12,16])for(const on of [false,true]){
  const box=await H.page.evaluate(([d,on])=>{Seats.dummies=0;Game.banner=null;Prompt.cur=null;HUD.notes.length=0;const f=Seats.figs.get(1),c=R.camera.position,fw=new THREE.Vector3();R.camera.getWorldDirection(fw);fw.y=0;fw.normalize();
   f.net.x=f.x=c.x+fw.x*d;f.net.z=f.z=c.z+fw.z*d;f.net.y=f.y=World.groundAt(f.x,f.z);f.net.yaw=f.yaw=Math.atan2(-fw.x,-fw.z);FarBody.on=on;for(const s of FarBody.st.values())s.far=s.far;f.update(1/60);Game.drawScene(1/60);Game.drawScene(1/60);
   const pr=(y)=>{const v=new THREE.Vector3(f.x,f.y+y,f.z).project(R.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];};const [x0,yb]=pr(0),[,yt]=pr(2.1),h=Math.max(40,yb-yt)*1.25;
   return {x:Math.max(0,x0-h*0.45),y:Math.max(0,yt-h*0.1),width:h*0.9,height:h,far:!!(FarBody.st.get(f.fig)||{}).far};},[d,on]);
  const file=`${sheet}/_far_${d}_${on?'on':'off'}.png`;await H.page.screenshot({path:file,clip:box});shots.push({file,d,on,far:box.far});}
  out.sheet=shots.map(x=>`${x.d} m ${x.on?'on':'off'} ${x.far?'FAR':'near'}`);}
 const errors=await H.page.evaluate(()=>__errs);console.log(JSON.stringify({...steps,...out,errors}));
 if(Object.values(steps).some(x=>!x)||(errors&&errors.length))process.exitCode=1;
}finally{await H.close();}
