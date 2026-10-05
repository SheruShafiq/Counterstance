const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
Campaign.start(null,'chapel');Player.x=8;Player.z=37;Player.y=0;Player.yaw=Math.PI;Cam.yaw=0;hold('KeyW',true);__run(1.8);hold('KeyW',false);
const stairs={x:Player.x,y:Player.y,z:Player.z};if(Player.y<3)throw new Error('Stairs blocked the run');
const tile=TownStructure.nodes.find(n=>n.ramp);TownStructure.hit(tile.x,tile.y,tile.z,.1,8);if(World.ramps.includes(tile.ramp))throw new Error('Broken stair kept its slope');
return {stairs,removedSlope:true,errors:__errs};
