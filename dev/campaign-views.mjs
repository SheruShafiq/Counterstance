import { open, SHOTS } from './headless.mjs';
const H=await open({w:1280,h:720,gpu:true});
try {
  await H.page.evaluate(async()=>{await import('/dev/drive.js');Settings.set('perfHud',true);});
  await H.page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  const results=[];
  for(const id of ['chapel','club','works','home','strip','port']) {
    const info=await H.page.evaluate((id)=>{
      Campaign.start(null,id);const render=R.render;R.render=()=>{};__run(3);R.render=render;
      if(id==='works') __cam([0,3,58],[0,3,-35]);
      else if(id==='home') __cam([4,4,25],[0,2,-4]);
      else if(id==='club') __cam([15,10,23],[0,1,-14]);
      else __cam([18,17,Campaign.def.size[1]*0.35],[0,2,-Campaign.def.size[1]*0.15]);
      __run(.1); return {id,calls:Perf.calls,triangles:Perf.tris,materials:TownArt.mats.length,tracked:Lit.items.length};
    },id);
    results.push(info);await H.page.screenshot({path:`${SHOTS}/campaign-ui-${id}.png`});
  }
  await H.page.evaluate(()=>{__cam(null);Game.toTitle();__run(.1);Menu.ready=true;Menu.unsplash();Campaign.openLocations();});
  await H.page.screenshot({path:`${SHOTS}/campaign-locations-menu.png`});
  await H.page.setViewportSize({width:852,height:393});
  await H.page.evaluate(()=>{__cam(null);Settings.set('touchMode',1);Touch.apply();Campaign.start(null,'club');Player.z=-37;const render=R.render;R.render=()=>{};__run(3);R.render=render;__run(.1);});
  await H.page.screenshot({path:`${SHOTS}/campaign-mobile.png`});
  if (H.errs.length || (await H.page.evaluate(()=>__errs.length))) throw new Error('frame errors');
  console.log(JSON.stringify({results,errors:H.errs,frameErrors:await H.page.evaluate(()=>__errs)},null,2));
} finally {await H.close();}
