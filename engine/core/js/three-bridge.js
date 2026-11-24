// Draws a three.js scene graph with the engine core. The game keeps building its scenes with three.js objects (meshes, instanced
// meshes, materials, lights, cameras); this reads them and sends the core only what it needs: each geometry, material and texture
// once (and again when it changes), then per frame one block of numbers for the camera, sun, sky and objects, and one for the lights.
// No GPU calls come from JavaScript.
//
// The frame block (Float32Array, shared layout with engine/core/src/render.rs and shaders.wgsl):
//   [0..16) view  [16..32) projection  [32..48) sun shadow view-projection  [48..51) camera position  [51] exposure
//   [52..55) background  [55] tone mapping (0 none, 1 AgX, 2 the game's: ACES's curve on the brightest channel)
//   [56..59) fog colour  [59] fog near  [60] fog far (0 = no linear fog)  [61] shadow bias  [62] shadows on  [63] light count
//   [64..67) sky  [67] hemisphere present  [68..71) ground  [72..75) hemisphere direction  [76..79) towards the sun  [79] sun present
//   [80..83) sun colour  [83] sun casts shadow  [84] the sun's angular radius in radians  [85] exponential fog's density (FogExp2)
//   [86] bloom's strength (0 = none)  [87] bloom's threshold, in the scene's light before exposure
//   [88] the haze's density (0 = clear air)  [89] its steps a pixel  [92..95) its glow  [96..99) and [100..103) its box's corners
//   [104..107) where the room's light is gathered  [107] how much of it lights surfaces (0 = none)
//   [108..112) the grade's shadow tint rgb, amount  [112..116) its lights' tint rgb, amount
//   [116..120) saturation (0 = as it is), contrast (0 = as it is), vignette, on  [120..160) spare
//   from 160: one 28-float record per object (an instanced mesh: one per instance): world matrix, mesh id, material id, render
//   order, flags (1 casts, 2 receives), id (stable across frames, for motion vectors), its own colour rgb (an instance's colour),
//   the part of its texture it shows (offset xy, scale zw; from an instanced attribute named in uvRectAttributes)
// The light block (core.submitLights): 16 floats per lamp or spot: position, reach (0 = endless), colour x intensity, decay, a
// spot's direction, the cosine of its outer edge, the cosine of its inner edge (penumbra), radius, kind (0 lamp, 1 spot), spare.
// Light sizes soften ray-traced shadows; a scene sets them as Unreal and Unity name them: userData.sourceAngle on a directional light
// (its angular diameter in degrees; the real sun's, 0.5, if not given) and userData.sourceRadius on a lamp or spot (metres; 0.05 if
// not given). With ray-traced light every light casts shadows (castShadow only asks for the sun's shadow map, which the core keeps
// for whatever it does not trace).
// Material params (32 floats): colour rgb, opacity, roughness, metalness, kind, flags (1 transparent, 2 depth test, 4 depth write,
// 8 tone mapped, 16 checker, 32 map, 64 two-sided, 128 a two-sided picture reads the right way round from behind, 256 normal map),
// checker colour rgb, its picture's saturation (0 = as it is), checker scale xy, map id, normal map id, the light it gives off rgb,
// the normal map's strength (0 = 1), then the stylized look:
// [20..24) rim colour rgb and strength, [24..28) the rim's band (from, to: how far round the outline), shading steps, softness,
// [28..32) spare. A material's userData.core (an object of these by name, see STYLE) sets them.
// Kinds: 0 lit (standard materials; a basic material in the world is a surface that only glows: its colour is its light),
// 1 the readout (a basic material drawn without the depth test: over the finished picture), 2 see-through (a transparent basic
// material in the world, a sign: its picture's light, blended over the scene by its alpha).

const HEADER = 160, OBJECT = 28, LIGHT = 16, MATERIAL = 32;
// the stylized look's numbers by name (a material's userData.core), at their places in the params
const STYLE = { saturation: 11, rim: 20, rimStrength: 23, rimBand: 24, steps: 26, softness: 27 };

export class CoreRenderer {
  constructor(THREE, core) {
    this.THREE = THREE;
    this.core = core;
    this.toneMapping = THREE.AgXToneMapping; // AgX; ACESFilmicToneMapping (or 'game') for the game's curve; anything else none
    this.toneMappingExposure = 1;
    this.shadowMap = { enabled: false, type: THREE.PCFShadowMap };
    this.bloom = { strength: 0, threshold: 1 }; // bloom's strength and threshold (in the scene's light, before exposure)
    // A place's haze, as the game describes it (js/webgpu/light.js haze): the air's density, the light it shows everywhere (rgb,
    // already times the density), the box of air it fills (min and max corners) and the steps each pixel takes through it. The
    // spots' beams show in it, shadowed by what stands in them. null: clear air.
    this.haze = null;
    // The room's light: the light bounced about a place, gathered at one point ({ at: [x, y, z], strength }: how much of it lights
    // surfaces; 0 or null for none). It also colours the stylized look's rims. The core works it out from the place's lights.
    this.room = null;
    // The scene's colour grade, on the finished picture: { shadows: [r, g, b], shadowsAmount, lights: [r, g, b], lightsAmount,
    // saturation, contrast, vignette } (tints of 0.5 grey leave a colour as it is; saturation and contrast 1 as it is). null: none.
    this.grade = null;
    this.backend = { device: null, compatibilityMode: false };
    this.domElement = { width: 0, height: 0, style: {} };
    this.pixelRatio = 1;
    this.meshes = new WeakMap();
    this.materials = new WeakMap();
    this.textures = new WeakMap();
    this.params = new Float32Array(MATERIAL);
    // A game's hooks, for what the bridge cannot read from three.js's objects (shader graphs, a scene's own conventions):
    //   describe(material, params) -> false to leave it out, 'live' to have it described again every frame (its numbers change
    //     without material.version changing), anything else to keep it; it may change params (the numbers above) as it likes
    //   tint(object) -> null, or a function (index, color, worldMatrix) that sets each instance's colour (index -1: a plain mesh);
    //     asked once per object per frame
    this.describe = null;
    this.tint = null;
    this.uvRectAttributes = ['uvRect']; // instanced attributes (vec4: offset xy, scale zw) that pick an instance's cell of its texture
    this.target = null; // a render target set by the game: the core draws only to the screen, so frames into a target are skipped
    this.frame = 0;
    this.readCanvas = null; // (a 2D canvas for reading a picture's pixels, made when first needed)
    this.skins = new WeakMap();
    this.skinned = 0;
    this.white = new THREE.Color(1, 1, 1);
    this.tmpColor = new THREE.Color();
    this.v = new THREE.Vector3();
    this.t = new THREE.Vector3();
    this.m = new THREE.Matrix4();
    this.im = new THREE.Matrix4();
    this.identity = new THREE.Matrix4();
    this.lightBlock = new Float32Array(LIGHT * 64);
    this.grow(1024);
  }

  grow(capacity) {
    this.capacity = capacity;
    const buf = new ArrayBuffer((HEADER + capacity * OBJECT) * 4);
    const old = this.f32;
    this.f32 = new Float32Array(buf);
    this.u32 = new Uint32Array(buf);
    if (old) this.f32.set(old.subarray(0, Math.min(old.length, this.f32.length)));
  }

  async init() { return this; }
  setPixelRatio(r) { this.pixelRatio = r; }
  setSize(w, h) { this.domElement.width = w * this.pixelRatio; this.domElement.height = h * this.pixelRatio; } // the core owns the window
  setAnimationLoop(fn) { this.core.setFrameCallback(fn ? (t) => fn(t) : null); }

  // a geometry's mesh in the core; a geometry whose vertices the game moves (needsUpdate on its positions or normals) is sent again
  mesh(geometry) {
    const a = geometry.attributes, pos = a.position, nor = a.normal, uv = a.uv;
    if (!pos || !pos.array) return -1; // (a shape made in the vertex stage alone: nothing here to send)
    let rec = this.meshes.get(geometry);
    const pv = pos.version, nv = nor ? nor.version : 0;
    if (rec && rec.count === pos.count) {
      if (rec.pv !== pv || rec.nv !== nv) { this.core.updateMesh(rec.id, pos.array, nor ? nor.array : null, uv ? uv.array : null); rec.pv = pv; rec.nv = nv; }
      return rec.id;
    }
    const id = this.core.createMesh(pos.array, nor ? nor.array : null, uv ? uv.array : null, geometry.index ? geometry.index.array : null);
    this.meshes.set(geometry, { id, count: pos.count, pv, nv });
    return id;
  }

  // A texture's pixels as RGBA8: a data texture's own, or (in a browser) a canvas's or an image's, read through a 2D canvas and turned
  // upside down when three.js would flip it (flipY: its first row at the bottom). null when it cannot be read (not loaded yet).
  pixels(tex) {
    const img = tex.image;
    if (!img || !img.width || !img.height) return null;
    if (img.data) return img.data;
    if (typeof img.__rgba === 'function') { // (the native core's own canvases and images: engine/game/canvas.js)
      const px = img.__rgba();
      if (!px || !tex.flipY) return px;
      const rows = new Uint8Array(px.length), w4 = img.width * 4, h = img.height;
      for (let y = 0; y < h; y++) rows.set(px.subarray(y * w4, y * w4 + w4), (h - 1 - y) * w4);
      return rows;
    }
    if (typeof document === 'undefined') return null;
    const c = this.readCanvas || (this.readCanvas = document.createElement('canvas'));
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    if (!tex.flipY) return px;
    const rows = new Uint8Array(px.length), w4 = c.width * 4;
    for (let y = 0; y < c.height; y++) rows.set(px.subarray(y * w4, y * w4 + w4), (c.height - 1 - y) * w4);
    return rows;
  }

  // a texture's id in the core (0, the white one, until it can be read)
  texture(tex) {
    let rec = this.textures.get(tex);
    if (!rec) {
      const px = this.pixels(tex);
      if (!px) return 0;
      rec = { id: this.core.createTexture(tex.image.width, tex.image.height, px, tex.colorSpace === this.THREE.SRGBColorSpace), version: tex.version, w: tex.image.width, h: tex.image.height };
      this.textures.set(tex, rec);
    } else if (rec.version !== tex.version) {
      const px = this.pixels(tex);
      if (px && tex.image.width === rec.w && tex.image.height === rec.h) this.core.updateTexture(rec.id, px);
      else if (px) { this.textures.delete(tex); return this.texture(tex); } // (resized: a new one)
      rec.version = tex.version;
    }
    return rec.id;
  }

  setRenderTarget(t) { this.target = t || null; }
  getRenderTarget() { return this.target; }
  // the cameras' convention, WebGPU's (render() sets it on every camera it draws through): a cube camera asks the renderer for it
  get coordinateSystem() { return this.THREE.WebGPUCoordinateSystem; }

  // a material's id, or -1 to leave it out
  material(mat) {
    const mapId = mat.map ? this.texture(mat.map) : 0; // a texture can change while its material does not
    let rec = this.materials.get(mat);
    if (rec && rec.version === mat.version && !rec.live) return rec.id;
    if (rec && rec.live && rec.frame === this.frame) return rec.id;
    const p = this.params.fill(0), c = mat.color || this.white;
    const lit = !!(mat.isMeshStandardMaterial || mat.isMeshStandardNodeMaterial || mat.isMeshPhysicalMaterial || mat.isMeshPhysicalNodeMaterial || mat.isMeshLambertMaterial || mat.isMeshPhongMaterial);
    const kind = lit ? 0 : mat.depthTest === false ? 1 : mat.transparent ? 2 : 0;
    p[3] = mat.opacity ?? 1;
    if (lit) {
      p[0] = c.r; p[1] = c.g; p[2] = c.b; p[4] = mat.roughness ?? 1; p[5] = mat.metalness ?? 0;
      if (mat.emissive) { const k = mat.emissiveIntensity ?? 1; p[16] = mat.emissive.r * k; p[17] = mat.emissive.g * k; p[18] = mat.emissive.b * k; }
    } else if (kind === 1) {
      p[0] = c.r; p[1] = c.g; p[2] = c.b; p[4] = 1; // the readout: its colour as it is
    } else {
      p[4] = 1; p[16] = c.r; p[17] = c.g; p[18] = c.b; // a glowing surface or a sign: its colour is the light it gives off
    }
    p[6] = kind;
    let flags = (mat.transparent ? 1 : 0) | (mat.depthTest ? 2 : 0) | (mat.depthWrite ? 4 : 0) | (mat.toneMapped ? 8 : 0);
    const ch = mat.userData && mat.userData.checker;
    if (ch) {
      // a checker the scene described in plain numbers (its TSL colour node is three.js's own and is not read here)
      flags |= 16;
      this.tmpColor.set(ch.a); p[0] = this.tmpColor.r; p[1] = this.tmpColor.g; p[2] = this.tmpColor.b;
      this.tmpColor.set(ch.b); p[8] = this.tmpColor.r; p[9] = this.tmpColor.g; p[10] = this.tmpColor.b;
      p[12] = ch.scale[0]; p[13] = ch.scale[1];
    }
    if (mat.map) { flags |= 32; p[14] = mapId; }
    if (mat.normalMap) { const id = this.texture(mat.normalMap); if (id) { flags |= 256; p[15] = id; p[19] = mat.normalScale ? mat.normalScale.x : 1; } }
    if (mat.side === this.THREE.DoubleSide) flags |= 64;
    p[7] = flags;
    const style = mat.userData && mat.userData.core;
    if (style) for (const [k, v] of Object.entries(style)) { const at = STYLE[k]; if (at === undefined) continue; if (Array.isArray(v)) v.forEach((x, i) => { p[at + i] = x; }); else p[at] = v; }
    const said = mat.isVolumeNodeMaterial ? false : this.describe ? this.describe(mat, p) : undefined;
    if (said === false) { this.materials.set(mat, { id: -1, version: mat.version }); return -1; }
    const live = said === 'live';
    if (!rec || rec.id < 0) { rec = { id: this.core.createMaterial(p), version: mat.version, live, frame: this.frame, last: p.slice() }; this.materials.set(mat, rec); return rec.id; }
    rec.version = mat.version; rec.live = live; rec.frame = this.frame;
    let same = true;
    for (let i = 0; i < MATERIAL; i++) if (rec.last[i] !== p[i]) { same = false; break; }
    if (!same) { this.core.updateMaterial(rec.id, p); rec.last.set(p); }
    return rec.id;
  }

  // one object's record at slot n: its world matrix (already in f32 at b), mesh, material, order, flags, id, colour and texture cell
  record(n, o, mesh, material, id, r, g, b, rect, i) {
    const k = HEADER + n * OBJECT, u = this.u32, f = this.f32;
    u[k + 16] = mesh; u[k + 17] = material; f[k + 18] = o.renderOrder;
    u[k + 19] = (o.castShadow ? 1 : 0) | (o.receiveShadow ? 2 : 0);
    u[k + 20] = id; f[k + 21] = r; f[k + 22] = g; f[k + 23] = b;
    if (rect) { f[k + 24] = rect.getX(i); f[k + 25] = rect.getY(i); f[k + 26] = rect.getZ(i); f[k + 27] = rect.getW(i); }
    else { f[k + 24] = 0; f[k + 25] = 0; f[k + 26] = 1; f[k + 27] = 1; }
  }

  // A skinned mesh's id in the core (its geometry with bone indices and weights, once), its bones posed for this frame: each bone's
  // matrix in the mesh's own space (three.js: bindMatrixInverse x bone x its inverse at bind x bindMatrix). -1 when it has no skin.
  skinnedMesh(o) {
    let rec = this.skins.get(o);
    if (!rec) {
      const g = o.geometry, a = g.attributes;
      if (!a.skinIndex || !a.skinWeight || !this.core.createSkinnedMesh) { this.skins.set(o, { id: -1 }); return -1; }
      const id = this.core.createSkinnedMesh(a.position.array, a.normal ? a.normal.array : null, a.uv ? a.uv.array : null, g.index ? g.index.array : null,
        Uint32Array.from(a.skinIndex.array), a.skinWeight.array instanceof Float32Array ? a.skinWeight.array : Float32Array.from(a.skinWeight.array));
      rec = { id, bones: new Float32Array(o.skeleton.bones.length * 16) };
      this.skins.set(o, rec);
    }
    if (rec.id < 0) return -1;
    const sk = o.skeleton;
    sk.update();
    for (let i = 0; i < sk.bones.length; i++) {
      this.im.fromArray(sk.boneMatrices, i * 16);
      this.m.multiplyMatrices(o.bindMatrixInverse, this.im).multiply(o.bindMatrix);
      this.m.toArray(rec.bones, i * 16);
    }
    this.core.updateSkin(rec.id, rec.bones);
    return rec.id;
  }

  uvRect(geometry) {
    for (const name of this.uvRectAttributes) { const a = geometry.attributes[name]; if (a) return a; }
    return null;
  }

  light(i, o) {
    if ((i + 1) * LIGHT > this.lightBlock.length) { const n = new Float32Array(this.lightBlock.length * 2); n.set(this.lightBlock); this.lightBlock = n; }
    const L = this.lightBlock, b = i * LIGHT;
    this.v.setFromMatrixPosition(o.matrixWorld);
    L[b] = this.v.x; L[b + 1] = this.v.y; L[b + 2] = this.v.z; L[b + 3] = o.distance || 0;
    L[b + 4] = o.color.r * o.intensity; L[b + 5] = o.color.g * o.intensity; L[b + 6] = o.color.b * o.intensity; L[b + 7] = o.decay ?? 2;
    L[b + 8] = 0; L[b + 9] = 0; L[b + 10] = 0; L[b + 11] = -2; L[b + 12] = -1; L[b + 13] = o.userData.sourceRadius ?? 0.05; L[b + 14] = 0; L[b + 15] = 0;
    if (o.isSpotLight) {
      this.t.setFromMatrixPosition(o.target.matrixWorld).sub(this.v).normalize();
      L[b + 8] = this.t.x; L[b + 9] = this.t.y; L[b + 10] = this.t.z;
      L[b + 11] = Math.cos(o.angle); L[b + 12] = Math.cos(o.angle * (1 - (o.penumbra || 0))); L[b + 14] = 1;
    }
  }

  render(scene, camera) {
    const THREE = this.THREE;
    if (this.target) return; // (a frame into a render target: a light probe, a cube camera)
    this.frame++;
    if (camera.coordinateSystem !== THREE.WebGPUCoordinateSystem) { camera.coordinateSystem = THREE.WebGPUCoordinateSystem; camera.updateProjectionMatrix(); }
    scene.updateMatrixWorld();
    if (camera.parent === null) camera.updateMatrixWorld();
    let f = this.f32;
    f.fill(0, 0, HEADER);
    f.set(camera.matrixWorldInverse.elements, 0);
    f.set(camera.projectionMatrix.elements, 16);
    this.v.setFromMatrixPosition(camera.matrixWorld);
    f[48] = this.v.x; f[49] = this.v.y; f[50] = this.v.z; f[51] = this.toneMappingExposure;
    if (scene.background && scene.background.isColor) { f[52] = scene.background.r; f[53] = scene.background.g; f[54] = scene.background.b; }
    f[55] = this.toneMapping === THREE.AgXToneMapping ? 1 : (this.toneMapping === THREE.ACESFilmicToneMapping || this.toneMapping === 'game') ? 2 : 0;
    if (scene.fog && (scene.fog.isFog || scene.fog.isFogExp2)) {
      f[56] = scene.fog.color.r; f[57] = scene.fog.color.g; f[58] = scene.fog.color.b;
      if (scene.fog.isFogExp2) f[85] = scene.fog.density; else { f[59] = scene.fog.near; f[60] = scene.fog.far; }
    }
    f[62] = this.shadowMap.enabled ? 1 : 0;
    f[84] = (0.5 * Math.PI) / 360; // the real sun's angular radius, unless the scene's sun says otherwise
    f[86] = this.bloom.strength; f[87] = this.bloom.threshold;
    const rm = this.room;
    if (rm && rm.strength !== undefined) { f[104] = rm.at[0]; f[105] = rm.at[1]; f[106] = rm.at[2]; f[107] = Math.max(rm.strength, 1e-6); }
    const gr = this.grade;
    if (gr) {
      const sh = gr.shadows || [0.5, 0.5, 0.5], li = gr.lights || [0.5, 0.5, 0.5];
      f[108] = sh[0]; f[109] = sh[1]; f[110] = sh[2]; f[111] = gr.shadowsAmount ?? 0;
      f[112] = li[0]; f[113] = li[1]; f[114] = li[2]; f[115] = gr.lightsAmount ?? 0;
      f[116] = gr.saturation ?? 0; f[117] = gr.contrast ?? 0; f[118] = gr.vignette ?? 0; f[119] = 1;
    }
    const hz = this.haze;
    if (hz && hz.density > 0) {
      f[88] = hz.density; f[89] = hz.steps ?? 12;
      f[92] = hz.glow[0]; f[93] = hz.glow[1]; f[94] = hz.glow[2];
      f[96] = hz.min[0]; f[97] = hz.min[1]; f[98] = hz.min[2];
      f[100] = hz.max[0]; f[101] = hz.max[1]; f[102] = hz.max[2];
    }

    let lights = 0, n = 0;
    const layers = camera.layers, c = this.tmpColor;
    this.skinned = 0;
    scene.traverseVisible((o) => {
      if (o.isSkinnedMesh && o.layers.test(layers)) {
        // a skinned mesh: posed by its bones on the GPU (the core's skinning), drawn with its object's world matrix
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!mat || mat.visible === false) return;
        const material = this.material(mat);
        const mesh = material < 0 ? -1 : this.skinnedMesh(o);
        if (mesh < 0) return;
        if (n >= this.capacity) { this.grow(this.capacity * 2); f = this.f32; }
        f.set(o.matrixWorld.elements, HEADER + n * OBJECT);
        this.record(n, o, mesh, material, o.id, 1, 1, 1, null, 0);
        n++; this.skinned++;
        return;
      }
      if (!o.layers.test(layers)) return; // (three.js draws an object only if the camera sees one of its layers)
      if (o.isMesh) {
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!mat || mat.visible === false) return;
        const material = this.material(mat);
        if (material < 0) return;
        const mesh = this.mesh(o.geometry), rect = this.uvRect(o.geometry);
        if (mesh < 0) return;
        const tint = this.tint ? this.tint(o) : null;
        if (o.isInstancedMesh) {
          const count = o.count, cols = o.instanceColor, im = o.instanceMatrix.array, at = o.matrixWorld.equals(this.identity);
          if (n + count > this.capacity) { this.grow(Math.max(this.capacity * 2, n + count)); f = this.f32; }
          for (let i = 0; i < count; i++) {
            const k = HEADER + n * OBJECT;
            if (at) f.set(im.subarray(i * 16, i * 16 + 16), k); // (at the origin: the instance's own matrix is its world matrix)
            else { this.im.fromArray(im, i * 16); this.m.multiplyMatrices(o.matrixWorld, this.im); f.set(this.m.elements, k); }
            if (tint) { if (!at) this.m.fromArray(f, k); else this.m.fromArray(im, i * 16); tint(i, c, this.m); }
            else if (cols) { const ca = cols.array; c.r = ca[i * 3]; c.g = ca[i * 3 + 1]; c.b = ca[i * 3 + 2]; } else c.setRGB(1, 1, 1);
            this.record(n, o, mesh, material, (o.id * 65536 + i) >>> 0, c.r, c.g, c.b, rect, i);
            n++;
          }
        } else {
          if (n >= this.capacity) { this.grow(this.capacity * 2); f = this.f32; }
          f.set(o.matrixWorld.elements, HEADER + n * OBJECT);
          if (tint) tint(-1, c, o.matrixWorld); else c.setRGB(1, 1, 1);
          this.record(n, o, mesh, material, o.id, c.r, c.g, c.b, null, 0);
          n++;
        }
      } else if (o.isHemisphereLight) {
        const i = o.intensity;
        f[64] = o.color.r * i; f[65] = o.color.g * i; f[66] = o.color.b * i; f[67] = 1;
        f[68] = o.groundColor.r * i; f[69] = o.groundColor.g * i; f[70] = o.groundColor.b * i;
        this.v.setFromMatrixPosition(o.matrixWorld).normalize();
        f[72] = this.v.x; f[73] = this.v.y; f[74] = this.v.z;
      } else if (o.isDirectionalLight) {
        if (o.intensity <= 0) return;
        this.v.setFromMatrixPosition(o.matrixWorld);
        this.t.setFromMatrixPosition(o.target.matrixWorld);
        const d = this.v.clone().sub(this.t).normalize();
        f[76] = d.x; f[77] = d.y; f[78] = d.z; f[79] = 1;
        f[80] = o.color.r * o.intensity; f[81] = o.color.g * o.intensity; f[82] = o.color.b * o.intensity;
        f[83] = o.castShadow ? 1 : 0;
        f[84] = ((o.userData.sourceAngle ?? 0.5) * Math.PI) / 360; // angular diameter in degrees to radius in radians
        if (o.castShadow) {
          const sc = o.shadow.camera;
          if (sc.coordinateSystem !== THREE.WebGPUCoordinateSystem) sc.coordinateSystem = THREE.WebGPUCoordinateSystem;
          sc.position.copy(this.v);
          sc.lookAt(this.t);
          sc.updateMatrixWorld();
          sc.updateProjectionMatrix();
          this.m.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse);
          f.set(this.m.elements, 32);
          f[61] = o.shadow.bias;
        }
      } else if ((o.isPointLight || o.isSpotLight) && o.intensity > 0) {
        this.light(lights++, o);
      }
    });
    f[63] = lights;
    this.core.submitLights(this.lightBlock.subarray(0, lights * LIGHT), lights);
    this.core.submit(f.subarray(0, HEADER + n * OBJECT), n);
  }
}
