import fs from 'node:fs';
import path from 'node:path';
import {playwright} from '../headless.mjs';
const url=process.env.BELLWAKE_URL||'http://localhost:8795/',out=process.env.BELLWAKE_EVIDENCE,b=await playwright().chromium.launch({channel:'chromium'});
try{const page=await b.newPage({viewport:{width:1280,height:720}});
 await page.route('**/perf-fixture',r=>r.fulfill({contentType:'text/html',body:'<style>*{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas>'}));await page.goto(new URL('perf-fixture',url).href);
 const results=await page.evaluate(async()=>{
  const {View}=await import('./view.js'),{createRun,advance,EMPTY}=await import('./sim.js');const v=new View(document.querySelector('canvas'),{effects:1,flash:1,shake:1,quality:1}),gl=v.r.g;
  const rId=gl.getExtension('WEBGL_debug_renderer_info'),renderer=rId?gl.getParameter(rId.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);const modes={};
  const raf=()=>new Promise(ok=>requestAnimationFrame(ok)),quant=(arr,p)=>+arr.slice().sort((a,b)=>a-b)[Math.floor((arr.length-1)*p)].toFixed(2);
  for(const scenario of ['court','glasswing','foundry-party','abbess-party']){
   const stage=scenario==='abbess-party'?2:scenario==='foundry-party'?1:0,s=createRun(stage?['reed','flint']:['reed'],stage,1);
   s.wave=scenario==='glasswing'?1:stage===1?2:stage===2?1:0;for(let n=0;n<225;n++)advance(s,1/90,[EMPTY,EMPTY]);
   if(stage===2){const boss=s.enemies.find(e=>e.kind==='abbot');boss.hp=boss.max*.49;advance(s,1/90,[EMPTY,EMPTY]);}
   let last=0;const times=[],frames=[];v.reset();
   for(let i=0;i<84;i++){const at=await raf(),beg=performance.now();v.render(s,1/60,false,0,'reed',false,!!stage);gl.finish();if(i>=16){times.push(performance.now()-beg);frames.push(at-last);}last=at;}
   const batches=[...Object.values(v.r.fixed),...Object.values(v.r.live)];modes[scenario]={actors:s.players.length+s.enemies.length,drawCalls:v.r.calls,instances:batches.reduce((a,k)=>a+k.n,0),trianglesPerGeometryPass:batches.reduce((a,k)=>a+k.n*k.verts/3,0),drawP50ms:quant(times,.5),drawP95ms:quant(times,.95),frameP50ms:quant(frames,.5),frameP95ms:quant(frames,.95),samples:times.length};
  }
  return {renderer,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],shadowSize:v.r.shadowSize,modes};
 });console.log(JSON.stringify(results,null,2));if(out)fs.writeFileSync(path.join(out,'performance.json'),JSON.stringify(results,null,2)+'\n');
}finally{await b.close();}

