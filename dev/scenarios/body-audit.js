// Validate both sheet bodies as actual connected, skinned meshes; exercise real movement and a real AI hit.
if (ARGS.v) for (const kv of String(ARGS.v).split(',')) { const [k,val]=kv.split(':');Variant.set(k,val); }
const P=Player,out={};window.__cells=[];
Game.startPlayground(9);__run(.4);Enemies.list.forEach(e=>e.alive=false);Enemies.list.length=0;
const finite=()=>{const sk=P.fig.skin;for(const a of [sk.pos,sk.nor])for(const v of a)if(!Number.isFinite(v))throw Error('nonfinite skin');};
const shot=(tag)=>{const c=R.camera,T=new THREE.Vector3(P.x,P.y+.95,P.z);for(const [view,a] of [['side',-Math.PI/2],['front quarter',.7],['play',Math.PI]]){const y=P.yaw+a;c.position.set(T.x+Math.sin(y)*2,T.y+.08,T.z+Math.cos(y)*2);c.lookAt(T);c.updateMatrixWorld();Game.draw(0);__cell(P.hero+' '+tag+' '+view+' 2m',T.x,T.y,T.z,document.getElementById('gl').height);}};
for(const hero of ['clyde','vee']){
  Game.startPlayground(9);__run(.6);for(const e of Enemies.list){e.alive=false;if(e.dispose)e.dispose();}Enemies.list.length=0;__run(.8);
  Variant.set('sheetBody','A');P.setHero(hero,true);const before=Array.from(P.fig.skin.b.p0);
  SKIN_AUDIT=true;SKIN_CACHE.clear();Variant.set('sheetBody','B');P.setHero(hero,true);SKIN_AUDIT=false;
  const sk=P.fig.skin,a=sk.b.audit;if(a.open!==a.ends||a.three||a.sameWay||a.folds||a.centreFolds||a.minAreaMm2<=.5)throw Error(hero+' topology '+JSON.stringify(a));
  place(-95,7,0);P.vx=P.vz=P.vy=0;P.state='free';Cam.yaw=Math.PI;__run(.5);shot('idle');finite();
  hold('KeyW',true);__run(1);shot('run');tap('ShiftLeft');__run(1.2);shot('sprint');hold('ShiftLeft',true);__run(1.1);hold('ShiftLeft',false);__run(.3);shot('rush');finite();
  hold('KeyW',false);tap('Space');__run(.3);shot('jump');finite();__run(2.2);
  place(-95,7,0);__run(.4);P.hp=P.maxHp;P.iframes=0;const hp=P.hp,e=Enemies.spawn('ronin',P.x+1.2,P.z,{spawn:'none'});let hit=false;
  for(let i=0;i<600&&!hit;i++){__run(1/60);finite();hit=P.hp<hp;}if(!hit)throw Error(hero+' AI did not hit');shot('AI hit');e.alive=false;e.dispose();Enemies.list.length=0;
  out[hero]={audit:a,vertices:sk.b.n,hpLost:hp-P.hp};Variant.set('sheetBody','A');P.setHero(hero,true);
  const after=P.fig.skin.b.p0;if(after.length!==before.length||before.some((v,i)=>v!==after[i]))throw Error('A changed after B');out[hero].approvedRestored=true;
}
await __sheet('body_play',6);return {out,errs:__errs.slice(0,3)};
