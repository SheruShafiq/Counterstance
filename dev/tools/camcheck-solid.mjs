// Dev-only: camcheck.mjs --solid. How near the lens comes to every mesh of the town and the street (the fences, the lamps, the homes, the
// Heart, the dome's net), headless on the real GPU's page: the page's own rehearsed fall and street (js/webgpu/fall.js rehearse, kept for
// New Game), each static put back on its own ground (the rehearsal left them bent round its camera), then rays out from each camera place
// (26 directions, 40 m). Glass and anything see-through is not solid; the ground is the CPU twin's (camcheck.mjs), not the drawn mesh's.
//   solidPass([[i, mapX, height, mapZ], ...], 'fall=2') -> [[i, metres or null, what], ...]
import { open } from '../headless.mjs';
export async function solidPass(want, q = 'fall=2') {
  const H = await open({ path: '/?' + q, w: 320, h: 180, gpu: true });
  try {
    await H.page.addInitScript(() => { window.__descent = true; });
    await H.page.reload(); await H.page.waitForFunction(() => window.WGPU && WGPU.Fall && WGPU.Fall.pre && WGPU.Fall.pre.S, null, { timeout: 240000 });
    return await H.page.evaluate((want) => {
      const THREE = window.THREE, P = WGPU.Fall.pre, S = P.S, meshes = [];
      for (const o of S.statics) if (o.userData.y0 != null) o.position.y = o.userData.y0;
      const roots = [S.root, P.G].filter(Boolean); for (const r of roots) r.updateMatrixWorld(true);
      const solid = (o) => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m)) return !!(o.isMesh && Array.isArray(m)); if (m.transparent && (m.opacity ?? 1) < 0.95) return false; if (m.positionNode || m.side === THREE.BackSide) return false; if (o === S.ground) return false; return true; };
      for (const r of roots) r.traverse((o) => { if (!solid(o) || !o.geometry) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere(); const bs = (o.isInstancedMesh ? o.boundingSphere : g.boundingSphere).clone().applyMatrix4(o.matrixWorld); if (bs.radius > 5e4) return; meshes.push({ o, bs }); });
      const dirs = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) dirs.push(new THREE.Vector3(x, y, z).normalize());
      const rc = new THREE.Raycaster(); rc.far = 40; const out = [];
      for (const [i, x, y, z] of want) {
        const o = S.map.localToWorld(new THREE.Vector3(x, y, z)), near = meshes.filter((m) => m.bs.center.distanceTo(o) < m.bs.radius + 40).map((m) => m.o);
        let best = null, what = null; if (near.length) for (const d of dirs) { rc.set(o, d); const h = rc.intersectObjects(near, false)[0]; if (h && (best == null || h.distance < best)) { best = h.distance; let q = h.object, n = ''; while (q && !n) { n = q.name; q = q.parent; } what = (n || h.object.type) + (h.object.material && h.object.material.name ? ':' + h.object.material.name : ''); } }
        out.push([i, best, what]);
      }
      return out;
    }, want);
  } finally { await H.close(); }
}
