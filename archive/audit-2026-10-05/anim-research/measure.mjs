import { loadRig } from '/Users/sheru/Documents/DEV_Personal/Counterstance/dev/tools/rig-node.mjs';
import fs from 'node:fs';
const R = loadRig();
// ATTACKS from player.js (parse lines s1..s5, air...)
const src = fs.readFileSync('/Users/sheru/Documents/DEV_Personal/Counterstance/js/player.js','utf8');
const atk = {}; for (const m of src.matchAll(/^\s+(\w+): \{ clip: '(\w+)', active: \[([\d.]+), ([\d.]+)\].*?cancel: ([\d.]+)/gm)) atk[m[1]] = { clip: m[2], a0: +m[3], a1: +m[4], cancel: +m[5] };
const out = [];
for (const [name, a] of Object.entries(atk)) {
  const c = R.A[a.clip]; if (!c) continue;
  const J = R.newJoints(), pose = R.basePose(), start = R.copyPose(R.A.STANCE);
  const dt = 1/120, pts = [], hand = [];
  for (let t = 0; t <= c.dur + 1e-6; t += dt) { R.Animator.evalClip(c, t, start, pose); R.solveRig({ x:0,y:0,z:0,yaw:0, build: R.BUILD.player, anim:{pose} }, J); pts.push([t, J.tip.x, J.tip.y, J.tip.z]); hand.push([J.haR.x,J.haR.y,J.haR.z]); }
  const sp = [], hsp=[]; for (let i=1;i<pts.length;i++){ const d=Math.hypot(pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2],pts[i][3]-pts[i-1][3]); sp.push(d/dt); hsp.push(Math.hypot(hand[i][0]-hand[i-1][0],hand[i][1]-hand[i-1][1],hand[i][2]-hand[i-1][2])/dt); }
  let pk=0; sp.forEach((v,i)=>{ if(v>sp[pk]) pk=i; }); let hpk=0; hsp.forEach((v,i)=>{ if(v>hsp[hpk]) hpk=i; });
  const st = R.strikeT(c);
  const keyBefore = c.keys.filter(k=>k.t<(st??0)).map(k=>k.t); const snapStart = keyBefore.length? keyBefore[keyBefore.length-1]:0;
  const tipAt = (t)=> sp[Math.min(sp.length-1, Math.round(t/dt))];
  // frames (60fps) where speed < 0.5 m/s => holds
  const holds = sp.filter(v=>v<0.5).length/2;
  // path length during active
  let L=0; for (let i=1;i<pts.length;i++) if (pts[i][0]>=a.a0 && pts[i][0]<=a.a1) L+=sp[i-1]*dt;
  // curvature: max turning angle per frame during strike segment
  out.push({ atk:name, clip:a.clip, dur:c.dur, f60_dur:+(c.dur*60).toFixed(1), active:[a.a0,a.a1], f60_startup:+(a.a0*60).toFixed(1), f60_active:+((a.a1-a.a0)*60).toFixed(1), cancel:a.cancel, contact:st, snapSeg:[snapStart,st], peakTipSpeed:+sp[pk].toFixed(1), peakTipT:+((pk+1)*dt).toFixed(3), peakHandT:+((hpk+1)*dt).toFixed(3), peakToContact_ms: st!=null? Math.round((st-(pk+1)*dt)*1000):null, tipSpeedAtContact:+(tipAt(st??0)).toFixed(1), tipSpeedAtActiveStart:+tipAt(a.a0).toFixed(1), activePath_m:+L.toFixed(2), stillFrames60:holds, anticip_over_strike: st!=null? +((snapStart)/(st-snapStart)).toFixed(2):null });
}
console.log(JSON.stringify(out,null,0).replace(/\},\{/g,'},\n{'));
