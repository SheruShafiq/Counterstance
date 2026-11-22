// A capture of the game's scene (engine/club/capture.mjs) made into three.js objects again, for the engine core's bridge to draw:
// the same geometry, materials, instances (with their own colours), lights, camera, fog and background, in the same units.
//   const club = loadCapture(THREE, core, 'captures/club', { standIns: true })
//     -> { scene, camera, renderer: the capture's renderer settings, meta, counts }
// standIns: keep the lamps the game puts along its glowing strips to stand in for their light (three.js cannot light a room from a
// glowing surface). Without them, the core lights the room from the glowing surfaces themselves, by bounce rays.

// UTF-8 bytes to text (V8 on its own has no TextDecoder)
function utf8(buf) {
  const b = new Uint8Array(buf); let s = '', i = 0;
  while (i < b.length) {
    const c = b[i++];
    if (c < 0x80) s += String.fromCharCode(c);
    else if (c < 0xe0) s += String.fromCharCode(((c & 0x1f) << 6) | (b[i++] & 0x3f));
    else if (c < 0xf0) s += String.fromCharCode(((c & 0x0f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f));
    else { const cp = ((c & 0x07) << 18) | ((b[i++] & 0x3f) << 12) | ((b[i++] & 0x3f) << 6) | (b[i++] & 0x3f); s += String.fromCodePoint(cp); }
  }
  return s;
}

export function loadCapture(THREE, core, base, { standIns = true } = {}) {
  const jb = core.readFile(base + '.json'), bin = core.readFile(base + '.bin');
  if (!jb || !bin) throw new Error(`no capture at ${base}.json / .bin: run node engine/club/capture.mjs first`);
  const cap = JSON.parse(utf8(jb));
  const f32 = ([at, n]) => new Float32Array(bin, at, n), u32 = ([at, n]) => new Uint32Array(bin, at, n), u8 = ([at, n]) => new Uint8Array(bin, at, n);
  const rgb = (c) => new THREE.Color().setRGB(c[0], c[1], c[2]); // (linear, as captured)

  const geos = cap.geometries.map((g) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(f32(g.position), 3));
    if (g.normal) geo.setAttribute('normal', new THREE.BufferAttribute(f32(g.normal), 3));
    if (g.uv) geo.setAttribute('uv', new THREE.BufferAttribute(f32(g.uv), 2));
    geo.setIndex(new THREE.BufferAttribute(u32(g.index), 1));
    return geo;
  });
  const texs = cap.textures.map((t) => { const tex = new THREE.DataTexture(u8(t.data), t.width, t.height, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true; return tex; });
  const mats = cap.materials.map((m) => {
    if (m.kind === 'standard') return new THREE.MeshStandardMaterial({ color: rgb(m.color), roughness: m.roughness, metalness: m.metalness, emissive: rgb(m.emissive) });
    if (m.kind === 'emissive') return new THREE.MeshBasicMaterial({ color: rgb(m.color) }); // a surface that only glows: its colour is its light
    return new THREE.MeshBasicMaterial({ map: texs[m.texture], color: new THREE.Color().setRGB(m.emissive, m.emissive, m.emissive), transparent: true, depthWrite: false }); // a sign
  });

  const scene = new THREE.Scene();
  let instances = 0;
  for (const o of cap.objects) {
    const geo = geos[o.geometry], mat = mats[o.material], solid = mat.isMeshStandardMaterial;
    let mesh;
    if (o.instances) {
      mesh = new THREE.InstancedMesh(geo, mat, o.count);
      mesh.instanceMatrix.array.set(f32(o.instances)); // world matrices already: the mesh itself stays at the origin
      if (o.colors) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(f32(o.colors)), 3);
      instances += o.count;
    } else {
      mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false; mesh.matrix.fromArray(o.matrix);
      instances++;
    }
    mesh.castShadow = solid; mesh.receiveShadow = solid; mesh.frustumCulled = false;
    scene.add(mesh);
  }

  let lights = 0, dropped = 0;
  for (const l of cap.lights) {
    if (!standIns && l.role === 'strip') { dropped++; continue; }
    const light = l.type === 'spot' ? new THREE.SpotLight(0xffffff, 1, l.distance, l.angle, l.penumbra, l.decay) : new THREE.PointLight(0xffffff, 1, l.distance, l.decay);
    light.color.setRGB(l.color[0], l.color[1], l.color[2]); light.intensity = 1; // (colour and intensity were captured together)
    light.position.fromArray(l.position);
    if (l.type === 'spot') { light.target.position.set(l.position[0] + l.direction[0], l.position[1] + l.direction[1], l.position[2] + l.direction[2]); scene.add(light.target); }
    // sizes for soft shadows: a strip's stand-in covers a stretch of tube, a fixture's lens is a hand wide, a small lamp smaller
    light.userData.sourceRadius = l.role === 'strip' ? 0.3 : l.type === 'spot' ? 0.15 : 0.08;
    scene.add(light); lights++;
  }
  if (cap.hemisphere) { const h = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); h.color.copy(rgb(cap.hemisphere.sky)); h.groundColor.copy(rgb(cap.hemisphere.ground)); h.position.fromArray(cap.hemisphere.up); scene.add(h); }

  const r = cap.renderer;
  scene.background = rgb(r.background);
  if (r.fog) scene.fog = r.fog.density > 0 ? new THREE.FogExp2(rgb(r.fog.color), r.fog.density) : new THREE.Fog(rgb(r.fog.color), r.fog.near, r.fog.far);

  const c = cap.camera, camera = new THREE.PerspectiveCamera(c.fov, 16 / 9, c.near, c.far);
  camera.position.fromArray(c.position); camera.quaternion.fromArray(c.quaternion);
  scene.add(camera);

  const triangles = cap.objects.reduce((s, o) => s + (cap.geometries[o.geometry].index[1] / 3) * (o.count || 1), 0);
  return { scene, camera, renderer: r, meta: cap.meta, counts: { objects: cap.objects.length, instances, lights, dropped, triangles: Math.round(triangles) } };
}
