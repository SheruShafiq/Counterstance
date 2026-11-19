import {playwright} from '../headless.mjs';
const browser=await playwright().chromium.launch({channel:'chromium'}),url=process.argv[2]||'http://localhost:8795/';
try{const a=await browser.newPage({viewport:{width:700,height:450}}),b=await browser.newPage({viewport:{width:700,height:450}});
 await a.goto(url);await a.getByRole('button',{name:'Play together'}).click();await a.click('#host');
 const code=await a.locator('#roomcode').inputValue();
 await a.waitForFunction(()=>document.querySelector('#netstatus').textContent.includes('is open'),null,{timeout:25000}).catch(async e=>{throw Error('host: '+await a.locator('#netstatus').textContent());});
 await b.goto(url+'?room='+code);await b.click('#join');await a.locator('#duo-start').waitFor({timeout:26000});
 for(const p of [a,b])await p.evaluate(async()=>{window.playtest=(await import('./game.js')).game;});
 await a.click('#duo-start');await b.waitForFunction(()=>window.playtest.mode==='guest');await b.keyboard.press('c');await a.waitForFunction(()=>window.playtest.sim.players[1]?.anchor!=null);
 console.log('Public room discovery, invite URL, host start, data channel and guest anchor passed.');
}finally{await browser.close();}

