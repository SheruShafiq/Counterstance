const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Bounded pass: real menu buttons, actual solid facade contact, collapsing floors, and ability cutting.
const out={},render=R.render;R.render=()=>{};
Campaign.start(null,'club');PG.open();out.menu=document.getElementById('pg-h').textContent;
document.querySelector('#pg-powers button:nth-child(6)').click();out.weight=Combat.debt;
if(out.weight!==250)throw Error('Power preset failed');
document.querySelector('#pg-fights button').click();__run(1.1);out.fight=Enemies.list.filter(e=>e.alive).length;
if(out.fight!==5||Enemies.list.some(e=>e.state==='spawn'||World.solidAt(e.x,e.y+.5,e.z)))throw Error('Squad stuck or spawned in a wall');
Dojo.clear();
Campaign.start(null,'approach');Player.setHero('vee');
// Street-side building face x=17, across the real 3-m wall panels.
Object.assign(Player,{x:16.51,y:1.2,z:80,vx:2,vy:0,vz:-12,onGround:false,state:'free',jumpCut:true,wallCD:0});
Player.move(1/120);out.contact=Player.wall;{const face=Player.wall&&TownStructure.wallFace(Player,Player.wall);out.face=face&&[face.y0,face.y1];}
out.caught=Player.tryWallRun([.15,-1]);if(!out.caught)throw Error('Modular facade refused a wall-run');
const z0=Player.z;for(let i=0;i<90;i++){Player.stateT+=1/120;Player.stateWallRun(1/120,[.15,-1]);if(Player.state!=='wallrun')break;}
out.run={metres:Math.abs(Player.z-z0),state:Player.state,x:Player.x,y:Player.y};if(out.run.metres<8)throw Error('Panel seams interrupted wall-run');
Object.assign(Player,{x:18.5,y:4.5,z:65.04,vx:12,vy:0,vz:2,onGround:false,state:'free',jumpCut:true,wallCD:0});
Player.move(1/120);out.frontCaught=Player.tryWallRun([1,.15]);if(!out.frontCaught)throw Error('Sill/window facade refused wall-run');
const x0=Player.x;for(let i=0;i<55;i++){Player.stateT+=1/120;Player.stateWallRun(1/120,[1,.15]);if(Player.state!=='wallrun')break;}
out.frontRun=Math.abs(Player.x-x0);if(out.frontRun<4)throw Error('Window frames interrupted wall-run');
const wall=TownStructure.nodes.find(n=>n.alive&&n.solid&&n.mat==='glass');
Player.x=wall.x;Player.z=wall.b.z1+Player.r;Player.y=wall.b.y0;Player.state='free';Player.vx=25;Player.vz=0;TownStructure.body(Player,1/120);out.parallelGlass=wall.alive;if(!wall.alive)throw Error('Parallel movement shattered glass');
const outer=TownStructure.nodes.find(n=>n.mat==='dark'&&n.solid);out.outerSolid=!!outer;if(!outer)throw Error('Outer buildings still have no collision');
Campaign.start(null,'club');TownStructure.hit(-12,2,-9,2,7);TownStructure.hit(-24,2,-9,2,7);out.slabs=Threats.projs.filter(p=>p.kind==='slab').length;const gone=TownStructure.snapshot().length;__run(1.4);out.secondaryDamage=TownStructure.snapshot().length-gone;if(!out.slabs)throw Error('No damaging collapse slabs');
R.render=render;__cam([4,7,-1],[-18,2,-9]);__run(.05);await __shot('town-demolition');
R.render=()=>{};Campaign.start(null,'club');TownStructure.lance(0,2,-30,0,2,-38,1.3,8);out.lance=TownStructure.nodes.filter(n=>!n.alive&&Math.abs(n.z+34)<1).length;if(!out.lance)throw Error('Lance did not cut service wall');
TownStructure.reset();out.reset=TownStructure.snapshot().length===0;
R.render=render;PG.open();__run(.05);await __shot('town-sandbox-menu');
out.errors=__errs;return out;
