import {open,SHOTS} from './headless.mjs';
import path from 'node:path';
const H=await open({w:1280,h:900});
try {
 await H.page.evaluate(async()=>{await import('/dev/drive.js');Campaign.start(null,'club');R.render=()=>{};});
 await H.page.keyboard.press('Tab');
 await H.page.evaluate(()=>__run(.05));
 await H.page.waitForTimeout(400);
 await H.page.screenshot({path:path.join(SHOTS,'town-sandbox-desktop.png')});
 await H.page.setViewportSize({width:390,height:844});
 await H.page.screenshot({path:path.join(SHOTS,'town-sandbox-phone.png')});
 const menu=await H.page.evaluate(()=>({open:Menu.cur,places:document.querySelectorAll('#pg-go button').length,powers:document.querySelectorAll('#pg-powers button').length,overflow:document.documentElement.scrollWidth>innerWidth}));
 if(menu.open!=='pgmenu'||menu.places!==10||menu.powers!==7||menu.overflow)throw Error(JSON.stringify(menu));
 console.log(JSON.stringify({menu,errors:H.errs}));
}finally{await H.close();}
