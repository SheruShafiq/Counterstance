// The place's ambient lights as built: node dev/tools/lights.mjs <hash>
import { open } from '../headless.mjs';
const [hash] = process.argv.slice(2);
const H = await open({ path: '/?gpu=1#' + hash, gpu: true, w: 960, h: 540 }); const p = H.page;
await p.waitForFunction(() => window.WGPU && WGPU.ready && WGPU.frames > 30 && Game.state === 'play', null, { timeout: 180000 }); await p.waitForTimeout(2000);
console.log(JSON.stringify(await p.evaluate(() => { const out = []; R.scene.traverse((o) => { if (o.isHemisphereLight || o.isAmbientLight || o.isLightProbe || o.isDirectionalLight) out.push([o.type, +o.intensity.toFixed(3), o.color.getHexString(), o.visible]); }); return { out, env: R.scene.environment && R.scene.environment.constructor.name, envI: R.scene.environmentIntensity, bg: R.scene.backgroundIntensity }; })));
await H.close();
