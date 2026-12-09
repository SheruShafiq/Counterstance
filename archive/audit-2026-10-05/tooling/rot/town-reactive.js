const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Short build check: actual input, missing collision, support collapse, and a before/after view.
const result={areas:[]}; const render=R.render;
Settings.set('perfHud',false); R.render=()=>{};
for(const d of TOMBAUGH){Campaign.start(null,d.id);__run(.03);result.areas.push({id:d.id,panels:TownStructure.nodes.length});}
Campaign.start(null,'club');Player.setHero('vee');Player.x=0;Player.z=-31.7;Player.y=0;Player.yaw=Math.PI;Cam.yaw=0;__run(.2);
const before=TownStructure.nodes.filter(n=>!n.alive).length;
for(let i=0;i<5;i++){tap('Mouse0');__run(.5);}
result.sword=TownStructure.nodes.filter(n=>!n.alive).length-before;
if(!result.sword)throw new Error('Sword failed to open the service wall');
Campaign.start(null,'club');Player.setHero('clyde');Player.x=0;Player.z=-31.5;Player.y=0;Player.yaw=Math.PI;Cam.yaw=0;__run(.25);
for(let i=0;i<4;i++){tap('Mouse0');__run(.3);}
result.gun=TownStructure.nodes.filter(n=>!n.alive).length;
if(!result.gun)throw new Error('Gun failed to break the service wall');
Campaign.start(null,'club');R.render=render;__cam([11,8,12],[0,2,-14]);__run(.08);await __shot('town-club-before');
Destruct.hit(-12,2,-9,2,7);Destruct.hit(-24,2,-9,2,7);Destruct.crater(0,0,4,5);__run(.55);
result.hole=World.groundAt(0,4,.1);result.gone=TownStructure.nodes.filter(n=>!n.alive).length;result.rubble=Breakables.chunks.length;
if(result.hole>=0)throw new Error('Floor is still solid after a crater');
await __shot('town-club-after');
R.render=()=>{};Campaign.start(null,'yard');const p=TownStructure.nodes.find(n=>n.reaction);TownStructure.hit(p.x,p.y,p.z,.1,3);__run(.5);result.pressureShards=Threats.projs.filter(p=>p.kind==='shard').length;
TownStructure.reset();if(TownStructure.nodes.some(n=>!n.alive))throw new Error('Reset left broken architecture');
result.errors=__errs;R.render=render;return result;
