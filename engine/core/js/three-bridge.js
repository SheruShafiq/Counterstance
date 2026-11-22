// Draws a three.js scene graph with the engine core. The game keeps building its scenes with three.js objects (meshes,
// materials, lights, cameras); this reads them and sends the core only what it needs: each geometry, material and texture
// once (and again when it changes), then one block of numbers per frame. No GPU calls come from JavaScript.
//
// The frame block (Float32Array, shared layout with engine/core/src/render.rs and shaders.wgsl):
//   [0..16) view  [16..32) projection  [32..48) sun shadow view-projection  [48..51) camera position  [51] exposure
//   [52..55) background  [55] tone mapping (1 = AgX)  [56..59) fog colour  [59] fog near  [60] fog far (0 = none)
//   [61] shadow bias  [62] shadows on  [63] point light count  [64..67) sky  [67] hemisphere present  [68..71) ground
//   [72..75) hemisphere direction  [76..79) towards the sun  [79] sun present  [80..83) sun colour  [83] sun casts shadow
//   [84..148) 8 point lights x (position, distance, colour x intensity, decay)
//   [148] the sun's angular radius in radians  [152..160) each point light's radius in metres. Light sizes soften ray-traced
//   shadows; a scene sets them as Unreal and Unity name them: userData.sourceAngle on a directional light (its angular diameter
//   in degrees; the real sun's, 0.5, if not given) and userData.sourceRadius on a point light (0.05 if not given). With
//   ray-traced light every light casts shadows (castShadow only asks for the shadow map, which the core keeps for whatever it
//   does not trace).
//   from 160: one 24-float record per object: world matrix, mesh id, material id, render order, flags (1 casts, 2 receives),
//   the object's id (stable across frames, for motion vectors), 3 spare
// Material params (16 floats): colour rgb, opacity, roughness, metalness, kind (0 lit, 1 overlay), flags (1 transparent,
// 2 depth test, 4 depth write, 8 tone mapped, 16 checker, 32 map), checker colour rgb, -, checker scale xy, map id, -.

const HEADER = 160, OBJECT = 24, MAX_POINTS = 8;

export class CoreRenderer {
  constructor(THREE, core) {
    this.THREE = THREE;
    this.core = core;
    this.toneMapping = THREE.AgXToneMapping;
    this.toneMappingExposure = 1;
    this.shadowMap = { enabled: false, type: THREE.PCFShadowMap };
    this.backend = { device: null, compatibilityMode: false };
    this.domElement = { width: 0, height: 0, style: {} };
    this.pixelRatio = 1;
    this.meshes = new WeakMap();
    this.materials = new WeakMap();
    this.textures = new WeakMap();
    this.params = new Float32Array(16);
    this.white = new THREE.Color(1, 1, 1);
    this.tmpColor = new THREE.Color();
    this.v = new THREE.Vector3();
    this.t = new THREE.Vector3();
    this.m = new THREE.Matrix4();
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

  mesh(geometry) {
    let id = this.meshes.get(geometry);
    if (id !== undefined) return id;
    const a = geometry.attributes;
    id = this.core.createMesh(a.position.array, a.normal ? a.normal.array : null, a.uv ? a.uv.array : null, geometry.index ? geometry.index.array : null);
    this.meshes.set(geometry, id);
    return id;
  }

  texture(tex) {
    let rec = this.textures.get(tex);
    if (!rec) {
      const img = tex.image;
      rec = { id: this.core.createTexture(img.width, img.height, img.data, tex.colorSpace === this.THREE.SRGBColorSpace), version: tex.version };
      this.textures.set(tex, rec);
    } else if (rec.version !== tex.version) {
      this.core.updateTexture(rec.id, tex.image.data);
      rec.version = tex.version;
    }
    return rec.id;
  }

  material(mat) {
    const mapId = mat.map ? this.texture(mat.map) : 0; // a texture can change while its material does not
    let rec = this.materials.get(mat);
    if (rec && rec.version === mat.version) return rec.id;
    const p = this.params.fill(0), c = mat.color || this.white;
    p[0] = c.r; p[1] = c.g; p[2] = c.b; p[3] = mat.opacity ?? 1;
    const lit = !!(mat.isMeshStandardMaterial || mat.isMeshStandardNodeMaterial || mat.isMeshPhysicalNodeMaterial);
    p[4] = mat.roughness ?? 1; p[5] = mat.metalness ?? 0; p[6] = lit ? 0 : 1;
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
    p[7] = flags;
    if (!rec) { rec = { id: this.core.createMaterial(p), version: mat.version }; this.materials.set(mat, rec); }
    else { this.core.updateMaterial(rec.id, p); rec.version = mat.version; }
    return rec.id;
  }

  render(scene, camera) {
    const THREE = this.THREE;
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
    f[55] = this.toneMapping === THREE.AgXToneMapping ? 1 : 0;
    if (scene.fog && scene.fog.isFog) { f[56] = scene.fog.color.r; f[57] = scene.fog.color.g; f[58] = scene.fog.color.b; f[59] = scene.fog.near; f[60] = scene.fog.far; }
    f[62] = this.shadowMap.enabled ? 1 : 0;

    let points = 0, n = 0;
    scene.traverseVisible((o) => {
      if (o.isMesh) {
        if (n >= this.capacity) { this.grow(this.capacity * 2); f = this.f32; }
        const b = HEADER + n * OBJECT, u = this.u32;
        f.set(o.matrixWorld.elements, b);
        u[b + 16] = this.mesh(o.geometry);
        u[b + 17] = this.material(Array.isArray(o.material) ? o.material[0] : o.material);
        f[b + 18] = o.renderOrder;
        u[b + 19] = (o.castShadow ? 1 : 0) | (o.receiveShadow ? 2 : 0);
        u[b + 20] = o.id;
        n++;
      } else if (o.isHemisphereLight) {
        const i = o.intensity;
        f[64] = o.color.r * i; f[65] = o.color.g * i; f[66] = o.color.b * i; f[67] = 1;
        f[68] = o.groundColor.r * i; f[69] = o.groundColor.g * i; f[70] = o.groundColor.b * i;
        this.v.setFromMatrixPosition(o.matrixWorld).normalize();
        f[72] = this.v.x; f[73] = this.v.y; f[74] = this.v.z;
      } else if (o.isDirectionalLight) {
        this.v.setFromMatrixPosition(o.matrixWorld);
        this.t.setFromMatrixPosition(o.target.matrixWorld);
        const d = this.v.clone().sub(this.t).normalize();
        f[76] = d.x; f[77] = d.y; f[78] = d.z; f[79] = 1;
        f[80] = o.color.r * o.intensity; f[81] = o.color.g * o.intensity; f[82] = o.color.b * o.intensity;
        f[83] = o.castShadow ? 1 : 0;
        f[148] = ((o.userData.sourceAngle ?? 0.5) * Math.PI) / 360; // angular diameter in degrees to radius in radians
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
      } else if (o.isPointLight && points < MAX_POINTS) {
        const b = 84 + points * 8;
        this.v.setFromMatrixPosition(o.matrixWorld);
        f[b] = this.v.x; f[b + 1] = this.v.y; f[b + 2] = this.v.z; f[b + 3] = o.distance;
        f[b + 4] = o.color.r * o.intensity; f[b + 5] = o.color.g * o.intensity; f[b + 6] = o.color.b * o.intensity; f[b + 7] = o.decay;
        f[152 + points] = o.userData.sourceRadius ?? 0.05;
        points++;
      }
    });
    f[63] = points;
    this.core.submit(f.subarray(0, HEADER + n * OBJECT), n);
  }
}
