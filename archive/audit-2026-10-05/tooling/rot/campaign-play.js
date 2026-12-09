const _f = window.fetch.bind(window); window.fetch = (u, o) => typeof u === 'string' && u.startsWith('/shot?name=') ? _f('/shot?name=tooling_rot_' + u.slice(11), o) : _f(u, o);
// Ordinary controls and live enemy AI: no disabled guards, invulnerability, or auto-parry.
const out = []; const render = R.render;
for (const hero of ['vee','clyde']) {
  Settings.set('hero',hero); Campaign.start(null,'approach'); __cam(null);
  const z0=Player.z; R.render=()=>{}; hold('KeyW',true); __run(6); R.render=render; __run(.1);
  out.push({hero,walkMetres:r3(z0-Player.z),state:Player.state}); await __shot('campaign-'+hero+'-walk');
  tap('Space'); __run(.12); await __shot('campaign-'+hero+'-jump'); hold('KeyW',false);
  Campaign.start({v:1,place:'club',stage:2,clock:87420,explore:false,serial:1});
  __cells.length=0;
  for(let i=0;i<600;i++) {
    if(Player.state==='dead') break;
    const e=Enemies.list.find(e=>e.alive);
    if(e) { Cam.yaw=Math.atan2(Player.x-e.x,Player.z-e.z); Player.faceTo(e.x,e.z); }
    if(i%27===0) Input.press('attack');
    if(i%42===20) Input.press('parry');
    if(hero==='clyde' && Player.gun.ammo===0 && i%15===0) Input.press('reload');
    R.render=()=>{};__run(1/60);R.render=render;
    if([90,180,300,480].includes(i)) {
      __cam([Player.x+7,Player.y+3,Player.z+5],[Player.x,Player.y+1,Player.z]);Game.draw(1/60);
      __cell(`${hero} ${(i/60).toFixed(1)}s`,Player.x,Player.y+1,Player.z,500);__cam(null);
    }
  }
  await __sheet('campaign-'+hero+'-combat',2);
  out.push({hero,hp:Player.hp,stage:Campaign.stage,enemies:Enemies.list.filter(e=>e.alive).length,parries:Combat.stats.parries,ammo:Player.gun.ammo,errors:__errs.length});
}
R.render=render;return out;
