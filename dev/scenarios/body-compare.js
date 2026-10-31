// FB-1071: clothed A/B at 2 m on identical live poses. Both figures see every render's same joints and clock, including their cloth.
const hero=ARGS.hero||'clyde',P=Player,H=HEROES[hero],out=[];window.__cells=[];
Variant.set('sheetShade',ARGS.shade||'A');Variant.set('sheetBody','A');Game.startPlayground(9);__run(.4);
for(const e of Enemies.list){e.alive=false;e.dispose();}Enemies.list.length=0;
P.setHero(hero,true);place(-95,7,0);P.vx=P.vy=P.vz=0;P.state='free';Cam.yaw=Math.PI;
Variant.rebuild(hero);const A=P.fig;Variant.v.sheetBody='B';const B=new HeroFigure(H.build,H.look,{rim:H.rim,weapon:'katana',accessories:['headband']});Variant.v.sheetBody='A';B.setVisible(false);
const vertices={A:A.skin.b.n,B:B.skin.b.n};if(A.skin.b===B.skin.b)throw Error('comparison reused the same body');
const render=P.render;
P.render=function(){this.fig=A;render.call(this);this.fig=B;render.call(this);B.setVisible(false);B.showRopes(false);this.fig=A;};
const shot=(tag)=>{
 Game.draw(0);const joints=JSON.stringify(P.J),clock=Time.real,live=P.render;P.render=()=>{};
 const c=R.camera,T=new THREE.Vector3(P.x,P.y+.95,P.z),position=c.position.clone(),rotation=c.quaternion.clone();
 for(const [view,angle] of [['front quarter',.7],['profile',Math.PI/2],['play',Math.PI]])for(const [choice,f] of [['A',A],['B',B]]){
  A.setVisible(f===A);B.setVisible(f===B);A.showRopes(f===A);B.showRopes(f===B);
  const yaw=P.yaw+angle;c.position.set(T.x+Math.sin(yaw)*2,T.y,T.z+Math.cos(yaw)*2);c.lookAt(T);c.updateMatrixWorld();Game.draw(0);
  __cell(`${hero} ${tag} ${view} ${choice} 2m`,T.x,T.y,T.z,document.getElementById('gl').height);
 }
 if(JSON.stringify(P.J)!==joints||Time.real!==clock)throw Error('comparison advanced the pose or clock');
 out.push({tag,state:P.state,time:clock,sameJoints:true,sameClock:true,metres:2});
 c.position.copy(position);c.quaternion.copy(rotation);c.updateMatrixWorld();P.render=live;A.setVisible(true);A.showRopes(true);B.setVisible(false);B.showRopes(false);
};
__run(.8);shot('idle');hold('KeyW',true);__run(.8);shot('run');tap('ShiftLeft');__run(1.2);hold('ShiftLeft',true);__run(1.1);hold('ShiftLeft',false);__run(.3);shot('rush');hold('KeyW',false);tap('Space');__run(.3);shot('jump');
P.render=render;P.fig=A;B.setVisible(false);B.showRopes(false);B.dispose();
await __sheet('body_compare_'+hero,6);return {hero,vertices,frames:out,errs:__errs.slice(0,3)};
