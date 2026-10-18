#!/usr/bin/env node
// Solves Vee's locomotion pose, the films' run (dev/cards/vee-loco-c.mjs, the user's pick 2026-10-18, FB-974: A the ninja trail and B the
// samurai hold deleted with it) and writes every channel of each held key to dev/cards/vee-loco-poses.json: { C: { run: {channels}, sprint,
// charged }, grip: { C: 'fwd' } }; veemove.js VEE_RUN_C carries its arms and blade (radians and metres, as the rig
// reads them), for the eye's puppet (the eye (dev/refs/eye/2026-10-17_pose-takes.sh, then _pose-sheet.py)) and for the motion that follows the user's pick (CS-238, 2026-10-17).
//   node dev/cards/vee-loco-export.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { solveCard } from '../tools/pose-solve.mjs';
// How the motion step must use them (HQ, 2026-10-17): every gait rides on anims.js procRun, which writes both arms' swing every frame; a calm
// pose can't be blended over that base (the swing shows through any mix short of 1). So these channels are what her arms, blade and grip ARE
// at each speed: with the pass on they REPLACE the base's arm channels (rR aR yR rL aL yL eR eL bY bP bR grip), the torso and head channels
// (lean cLean yaw cYaw roll hdP hdY) likewise; the legs keep the gait's cycle, these keys only say where its push-off sits.
const NOTE = 'Held key poses, not a blend: with the pass on, the arm, blade, grip, torso and head channels REPLACE the gait base (anims.js procRun writes the arms every frame); the legs keep the gait, these keys only place its push-off. dev/cards/vee-loco-export.mjs';
const HERE = path.dirname(url.fileURLToPath(import.meta.url)), out = { _note: NOTE, grip: { C: 'fwd' } };
for (const o of ['c']) {
  const card = (await import(url.pathToFileURL(path.join(HERE, `vee-loco-${o}.mjs`)).href)).default, { keys } = solveCard(card);
  out[o.toUpperCase()] = Object.fromEntries(keys.map((k) => [k.name, Object.fromEntries(Object.entries(k.pose).map(([c, v]) => [c, +v.toFixed(5)]))]));
}
fs.writeFileSync(path.join(HERE, 'vee-loco-poses.json'), JSON.stringify(out, null, 1) + '\n');
console.log('dev/cards/vee-loco-poses.json:', Object.keys(out).filter((k) => k !== 'grip' && k !== '_note').map((k) => `${k} ${Object.keys(out[k]).join('/')}`).join(' · '));
