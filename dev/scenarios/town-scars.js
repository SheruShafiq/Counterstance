Campaign.start(null,'club');const out={};
const n=TownStructure.nodes.find(n=>n.alive&&n.solid&&n.h>2&&n.w>2&&n.d<1&&n.maxHp>1);
TownStructure.apply([n.id],.3,n.x,n.y,n.b.z1+.5,true,1);
const walls=()=>Impact.list.filter(q=>q.F);__run(.1);out.scar=walls().length;out.normal=walls()[0]&&[walls()[0].F.nx,0,walls()[0].F.nz]; // (the scars are the impact system's since 2026-10-26, CS-239)
if(!out.scar)throw Error('No weapon scar');
__cam([n.x+1,n.y+1,n.b.z1+5],[n.x,n.y,n.z]);__run(.1);await __shot('town-weapon-scar');
TownStructure.apply([n.id],30,n.x,n.y,n.z);__run(.5);out.removed=!walls().some(q=>q.F.own.includes(n.b));if(!out.removed)throw Error('Floating scar');
Campaign.start(null,'club');Destruct.damage({kind:'line',from:[0,1,14],to:[0,1,-14],radius:1.5,force:10,ground:true});
out.floor=[];for(let z=-12;z<=12;z+=2)out.floor.push(World.groundAt(0,z,.1));if(out.floor.some(y=>y>=0))throw Error('Gap in trench');out.marks=Impact.list.length;
__cam([21,26,18],[0,-1,0]);__run(.2);await __shot('town-trench');
TownStructure.reset();out.reset=walls().length===0;
const sounds={};for(const name of ['town_glass','town_metal','town_stone','town_collapse','town_pressure'])sounds[name]=await Sound._measure(()=>Sound.say(name));out.sounds=sounds;
return out;
