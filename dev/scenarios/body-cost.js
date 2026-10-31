// A/B body cost at 2 m, approved shading. CPU + GPU completion on this machine, not a physical iPhone FPS claim.
const P=Player,HERO=ARGS.hero||'vee',out={},vertices={};Variant.set('sheetShade',ARGS.shade||'A');Game.startPlayground(9);__run(.4);for(const e of Enemies.list){e.alive=false;if(e.dispose)e.dispose();}Enemies.list.length=0;
P.setHero(HERO,true);place(-95,7,0);__run(1);const gl=R.renderer.getContext(),c=R.camera,T=new THREE.Vector3(),samples={A:[],B:[]};
for(const option of ['A','B','B','A']){
 Variant.set('sheetBody',option);__run(.1);const f=P.fig;vertices[option]=f.skin.b.n;T.set(P.x,P.y+.95,P.z);const a=P.yaw+.7;c.position.set(T.x+Math.sin(a)*2,T.y+.05,T.z+Math.cos(a)*2);c.lookAt(T.x,T.y-.03,T.z);c.updateMatrixWorld();
 for(let i=0;i<12;i++){Game.draw(0);gl.finish();}
 for(let i=0;i<40;i++){const t=performance.now();Game.draw(0);gl.finish();samples[option].push(performance.now()-t);}
}
for(const k of ['A','B']){const a=samples[k].sort((a,b)=>a-b);out[k]={p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],n:a.length};}
return {hero:HERO,vertices,viewport:[R.w,R.h],buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),cpuPlusGPUms:out,deltaMedian:out.B.p50-out.A.p50,errs:__errs.slice(0,3)};
