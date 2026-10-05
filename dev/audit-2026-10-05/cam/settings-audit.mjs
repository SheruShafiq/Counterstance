import fs from 'fs';
const R='/Users/sheru/Documents/DEV_Personal/Counterstance/';
const inp=fs.readFileSync(R+'js/input.js','utf8'), html=fs.readFileSync(R+'index.html','utf8'), menu=fs.readFileSync(R+'js/menu.js','utf8');
const js=fs.readdirSync(R+'js').filter(f=>f.endsWith('.js')).map(f=>[f,fs.readFileSync(R+'js/'+f,'utf8')]);
const block=inp.slice(inp.indexOf('DEFAULTS: {')+11, inp.indexOf('},\n  v: null'));
const keys=[...block.matchAll(/(\w+):/g)].map(m=>m[1]);
const rows=[...html.matchAll(/<div class="set"><label for="s-([\w]+)"/g)].map(m=>m[1]);
const wired={}; for(const m of menu.matchAll(/(?:range|check)\('(\w+)',\s*'(\w+)'/g)) wired[m[2]]=m[1];
const reads={}; for(const k of keys){ let n=0; const files=[]; for(const [f,s] of js){ const c=(s.match(new RegExp(`Settings\\.get\\('${k}'\\)`,'g'))||[]).length + (s.match(new RegExp(`a\\('${k}'\\)`,'g'))||[]).length; if(c){n+=c;files.push(f);} } reads[k]={n,files}; }
const noUI=keys.filter(k=>!wired[k]), unread=keys.filter(k=>reads[k].n===0), rowNoWire=rows.filter(id=>!Object.values(wired).includes(id));
console.log(JSON.stringify({defaults:keys.length, htmlRows:rows.length, wiredInMenu:Object.keys(wired).length, keysWithoutMenuWiring:noUI, keysNeverReadViaSettingsGet:unread, htmlRowsWithoutRangeCheckWiring:rowNoWire,
 readsPerKeyMax:Object.entries(reads).sort((a,b)=>b[1].n-a[1].n).slice(0,8).map(([k,v])=>k+':'+v.n+' in '+v.files.join('/')),
 filesReadingSettings:[...new Set(Object.values(reads).flatMap(v=>v.files))].length},null,1));
