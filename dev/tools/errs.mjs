// What a page says went wrong while it loads: node dev/tools/errs.mjs <hash> [seconds]
import { open } from '../headless.mjs';
const [hash, sec = 40] = process.argv.slice(2);
const H = await open({ path: '/?gpu=1#' + hash, gpu: true, w: 960, h: 540 });
await H.page.waitForTimeout(+sec * 1000);
console.log(JSON.stringify(await H.page.evaluate(() => ({ state: window.Game && Game.state, nodes: window.TownStructure && TownStructure.nodes.length }))), JSON.stringify(H.errs.slice(0, 6)));
await H.close();
