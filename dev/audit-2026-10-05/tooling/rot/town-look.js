const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
Settings.set('perfHud',false);const poses=[];
for(const id of ['chapel','home','strip']){
 Campaign.start(null,id);__cam(null);__run(.3);Game.banner=null;
 poses.push({id,spawnY:Player.y});
 if(id==='home')__cam([5,3.4,24],[0,2,-4]);
 if(id==='strip')__cam([9,12,56],[0,1,19]);
 __run(.06);await __shot('town-final-'+id);
}
return {poses,errors:__errs};
