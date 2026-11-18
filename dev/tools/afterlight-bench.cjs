const http=require('node:http'),fs=require('node:fs'),cp=require('node:child_process');
(async()=>{
const {playwright}=await import('../headless.mjs'),{chromium}=playwright();
const base='19407556ab487d8f3550e4b43f766c9aee496bfd',files=new Map();
const git=f=>cp.execFileSync('git',['show',base+':'+f],{maxBuffer:16<<20});
const html=git('index.html');files.set('index.html',html);
for(const f of JSON.parse(html.toString().match(/const files = (\[[^\]]+\])/)[1].replaceAll("'",'"')))files.set('js/'+f+'.js',git('js/'+f+'.js'));
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://localhost').pathname).slice(1)||'index.html';
const data=files.get(u)||(/^(vendor|music|audio|img|icons)\//.test(u)&&!u.includes('..')&&fs.existsSync(u)?fs.readFileSync(u):null);
if(!data){r.writeHead(404).end();return;}r.writeHead(200,{'Content-Type':u.endsWith('js')?'text/javascript':u.endsWith('html')?'text/html':'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'});r.end(data);});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
try{
 const results={};for(const [tag,url] of [['original','http://127.0.0.1:'+srv.address().port+'/'],['afterlight','http://localhost:8794/play.html']]){
  const page=await b.newPage({viewport:{width:1280,height:768}});await page.goto(url+'?agent#arcade/1/vee',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof Game!=='undefined'&&Game.state==='play');
  results[tag]=await page.evaluate(async()=>{
    Game.frame=()=>{};Settings.set('perfHud',true);Game.queue=[];Enemies.reset();Threats.reset();FX.reset();Game.banner=null;Player.yaw=0;Cam.yaw=Math.PI;
    for(let n=0;n<36;n++)Game.draw(1/60);
    const r=R.renderer,gl=r.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');r.info.autoReset=false;
    const times=[],drawCalls=[],triangles=[];
    for(let n=0;n<56;n++){
      await new Promise(ok=>requestAnimationFrame(ok));r.info.reset();const a=performance.now();
      Game.draw(1/60);gl.finish();if(n>=8){times.push(performance.now()-a);drawCalls.push(r.info.render.calls);triangles.push(r.info.render.triangles);}
    }
    const q=(v,k)=>+v.sort((a,b)=>a-b)[Math.floor(v.length*k)].toFixed(2);
    return {device:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',size:[r.domElement.width,r.domElement.height],preset:Settings.get('gfxPreset'),samples:times.length,p50ms:q(times,.5),p95ms:q(times,.95),calls:q(drawCalls,.5),triangles:q(triangles,.5),scriptRequests:performance.getEntriesByType('resource').filter(r=>r.initiatorType==='script').length};
  });await page.close();
 }
 console.log(JSON.stringify(results,null,2));fs.writeFileSync('dev/refs/afterlight/bench.json',JSON.stringify(results,null,2)+'\n');
}finally{await b.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

