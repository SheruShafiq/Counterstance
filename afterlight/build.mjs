import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const base = '19407556ab487d8f3550e4b43f766c9aee496bfd';
const read = file => execFileSync('git', ['show', base + ':' + file], {cwd: root, maxBuffer: 16 << 20, encoding: 'utf8'});
const write = (file, data) => fs.writeFileSync(path.join(here, file), data);
function once(s, before, after) {
  if (s.split(before).length !== 2) throw Error('Runtime changed at ' + before.slice(0, 80));
  return s.replace(before, () => after);
}
const html = read('index.html');
const start = html.indexOf('<!--BOOT-->'), end = html.indexOf('<!--/BOOT-->');
const loader = html.slice(start, end);
const files = JSON.parse(loader.match(/const files = (\[[^\]]+\])/)[1].replaceAll("'", '"'));
let main = read('js/main.js');
// The original worker's reset command clears every cache on the origin. This edition has its own storage and scope.
main = main.slice(0, main.indexOf("  if ('serviceWorker'")) + main.slice(main.indexOf('  const fontsReady'));
const printer=ts.createPrinter({removeComments:true,newLine:ts.NewLineKind.LineFeed});
const scripts = files.filter(f => f !== 'main').map(f => {
  let s = read('js/' + f + '.js');
  s = s.replaceAll('localStorage.', 'AfterlightStorage.');
  if (f === 'net') {
    s = once(s, "return 'counterstance-' + room", "return 'afterlight-v1-' + room");
    s = once(s, "t: 'sk', key, id: e ? e.netId : null,", "t: 'sk', key, id: e ? e.netId : null, volley: AfterlightVolley.describe(s.barrage),");
    s = once(s, 'Combat.strike({ ...m.s, src, barrage: null,', 'Combat.strike({ ...m.s, src, barrage: AfterlightVolley.receive(m.volley),');
  }
  if (f === 'input') s = once(s, 'on: null, // (a check forces it: true or false)', 'on: false, // Afterlight keeps settings in its own browser profile.');
  if (f === 'game') s = once(s, "World.load(TOMBAUGH[0]); // the title", "World.load(location.hash.startsWith('#arcade') ? 'arena' : TOMBAUGH[0]); // the title");
  if (f === 'town') s = once(s, 'if(!this.active){if(World.arenaNight){', 'if(!this.active){if(World.arenaNight && !MeridianStation.active){');
  if (f === 'dress') s = once(s, 'col *= uLit; // lights out takes them', 'float rake = pow(max(0.,dot(n, normalize(vec3(-.72,.26,.64)))), 3.);\n      col += vec3(.075,.035,.018)*rake*(.23+.77*edge) + vec3(.012,.023,.031)*moon*(1.-band);\n      col *= mix(vec3(.89,.94,1.),vec3(1.06,.94,.83),rake);\n      col *= uLit; // lights out takes them');
  // Before the hero consumes the attack press, while both the local player and a co-op guest own their input.
  if (f === 'player') s = once(s, '    if (H.preUpdate &&', '    MeridianFight.tryReturn(this);\n    if (H.preUpdate &&');
  return printer.printFile(ts.createSourceFile(f+'.js',s,ts.ScriptTarget.Latest,false,ts.ScriptKind.JS));
});
const storage = "const AfterlightStorage = {getItem(k){return window.localStorage.getItem('afterlight:'+k)},setItem(k,v){window.localStorage.setItem('afterlight:'+k,v)},removeItem(k){window.localStorage.removeItem('afterlight:'+k)}};\n";
write('engine.js', "'use strict';\n" + storage + scripts.join('\n;\n'));
write('start.js', main);
const imports = loader.slice(loader.indexOf('  import '), loader.indexOf('  const files'));
const names = ['engine.js','station.js','sound.js','fight.js','volley.js','line.js','implant.js','score.js','start.js'];
const boot = '<script type="module">\n' + imports + '\nconst sources = ' + JSON.stringify(names) + ';\n' +
  'const loaded = sources.map(src => new Promise((ok,fail)=>{const s=document.createElement("script");s.async=false;s.src=src;s.onload=ok;s.onerror=()=>fail(Error("Could not load "+src));document.body.append(s);}));\n' +
  'try {await Promise.all(loaded)} catch(e){let el=document.querySelector("#boot-err");el.hidden=false;el.textContent=e.message+" · Reload to retry.";}\n</script>';
write('play.html', once(html.slice(0,start) + boot + html.slice(end + '<!--/BOOT-->'.length), '<title>Counterstance</title>', '<title>Counterstance · Afterlight</title><link rel="stylesheet" href="play.css">'));
for (const dir of ['vendor','img','icons','audio','music/club','music/combat']) {
  fs.mkdirSync(path.dirname(path.join(here, dir)), {recursive:true});
  fs.cpSync(path.join(root,dir), path.join(here,dir), {recursive:true});
}
fs.copyFileSync(path.join(root,'music','juvenile affection.mp3'), path.join(here,'music','juvenile affection.mp3'));
const manifest = JSON.parse(read('manifest.webmanifest'));
manifest.name = 'Counterstance · Afterlight';
manifest.short_name = 'Afterlight';
write('manifest.webmanifest', JSON.stringify(manifest, null, 2) + '\n');
console.log('Afterlight packaged from ' + base.slice(0,8) + ' with ' + files.length + ' inherited scripts.');

