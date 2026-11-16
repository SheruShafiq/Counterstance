import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { G } from './g.js';
import { LimbBatch } from './limbs.js';

const FINAL_FRAG = /* glsl */`
precision highp float;
uniform sampler2D tScene; uniform float uFade; uniform float uFlash; uniform float uAberr; uniform float uVig;
uniform float uTime; uniform float uSat; uniform float uExposure; uniform vec3 uFadeColor; uniform float uInvert;
varying vec2 vUv;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 c = vUv - 0.5;
  float r2 = dot(c, c);
  vec2 off = c * (uAberr + 0.0012) * (0.4 + r2 * 3.0);
  vec3 col;
  col.r = texture2D(tScene, vUv + off).r;
  col.g = texture2D(tScene, vUv).g;
  col.b = texture2D(tScene, vUv - off).b;
  col *= uExposure;
  col = aces(col);
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(l), col, uSat);
  col *= 1.0 - uVig * smoothstep(0.12, 0.75, r2);
  col = pow(col, vec3(1.0 / 2.2));
  col += (hash(vUv * 913.0 + uTime) - 0.5) * 0.018;
  col = mix(col, vec3(1.0) - col, uInvert);
  col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
  col = mix(col, uFadeColor, clamp(uFade, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}`;
const QUAD_VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const COPY_FRAG = /* glsl */`precision highp float; uniform sampler2D tScene; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tScene, vUv); }`;

export function initRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.autoClear = false;
  renderer.toneMapping = THREE.NoToneMapping;
  G.renderer = renderer;

  G.scene = new THREE.Scene();
  G.scene.fog = new THREE.FogExp2(0x05030f, 0.011);
  G.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.08, 2600);

  G.batch = new LimbBatch(4200);
  G.scene.add(G.batch.mesh);

  // Draw order inside the one scene pass: the world, then a black sheet (the parry), then
  // everything in fxScene. So when the light is cut, sparks and smears are all that is left.
  const blackMat = new THREE.ShaderMaterial({
    vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `uniform float uA; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, uA); }`,
    uniforms: { uA: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blackMat);
  sheet.frustumCulled = false; sheet.renderOrder = 900; sheet.visible = false;
  G.scene.add(sheet);
  G.fxScene = new THREE.Group();
  G.fxScene.renderOrder = 1000;
  G.scene.add(G.fxScene);

  const size = new THREE.Vector2(2, 2);
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
  const rtOut = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.7, 0.5, 0.86);
  const copyQuad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false, uniforms: { tScene: { value: rt.texture } } }));
  const finalMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: FINAL_FRAG, depthTest: false, depthWrite: false,
    uniforms: {
      tScene: { value: rtOut.texture }, uFade: { value: 0 }, uFlash: { value: 0 }, uAberr: { value: 0 }, uVig: { value: 0.75 },
      uTime: { value: 0 }, uSat: { value: 1.08 }, uExposure: { value: 1.0 }, uFadeColor: { value: new THREE.Color(0, 0, 0) }, uInvert: { value: 0 },
    },
  });
  const finalQuad = new FullScreenQuad(finalMat);

  // Everything a hit is allowed to do to the picture lives here.
  const post = G.post = {
    blackout: 0, blackHold: 0,   // the parry: world goes dark, sparks stay
    flash: 0, aberr: 0, fade: 0, fadeTarget: 0, fadeRate: 2,
    bloom, exposure: 1, sat: 1.08, invert: 0, vig: 0.75,
    dark(hold = 0.05, amt = 1) { this.blackout = Math.max(this.blackout, amt); this.blackHold = Math.max(this.blackHold, hold); },
    setFade(v, rate = 2, color) { this.fadeTarget = v; this.fadeRate = rate; if (color !== undefined) finalMat.uniforms.uFadeColor.value.set(color); },
    snapFade(v, color) { this.fade = this.fadeTarget = v; if (color !== undefined) finalMat.uniforms.uFadeColor.value.set(color); },
  };

  let ok = false, lw = 0, lh = 0, ldpr = 0;
  function resize() {
    const w = innerWidth, h = innerHeight;
    ok = w > 8 && h > 8;
    if (!ok) return;
    lw = w; lh = h; ldpr = devicePixelRatio || 1;
    renderer.setPixelRatio(Math.min(ldpr, 1.5));
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(size);
    rt.setSize(size.x, size.y); rtOut.setSize(size.x, size.y);
    bloom.setSize(size.x, size.y);
    G.camera.aspect = w / h;
    G.camera.updateProjectionMatrix();
    G.batch.mat.uniforms.uRes.value.set(size.x, size.y);
    G.batch.hull = Math.max(1.25, size.y / 640);
    if (G.fx) G.fx.resize(size.x, size.y);
  }
  addEventListener('resize', resize);
  resize();
  G.resize = resize;

  G.render = function render(dt) {
    if (!ok || innerWidth !== lw || innerHeight !== lh || (devicePixelRatio || 1) !== ldpr) { resize(); if (!ok) return; }
    // decay
    if (post.blackHold > 0) post.blackHold -= dt; else post.blackout *= Math.exp(-26 * dt);
    if (post.blackout < 0.004) post.blackout = 0;
    post.flash *= Math.exp(-14 * dt);
    post.aberr *= Math.exp(-7 * dt);
    const fd = post.fadeTarget - post.fade;
    post.fade += Math.sign(fd) * Math.min(Math.abs(fd), post.fadeRate * dt);

    sheet.visible = post.blackout > 0;
    blackMat.uniforms.uA.value = post.blackout;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(G.scene.fog ? G.scene.fog.color : 0x000000, 1);
    renderer.clear(true, true, false);
    renderer.render(G.scene, G.camera);

    renderer.setRenderTarget(rtOut);
    copyQuad.render(renderer);
    bloom.render(renderer, null, rtOut, dt, false);

    const u = finalMat.uniforms;
    u.uFade.value = post.fade; u.uFlash.value = post.flash; u.uAberr.value = post.aberr * 0.02;
    u.uTime.value = (G.time % 10); u.uSat.value = post.sat; u.uExposure.value = post.exposure;
    u.uInvert.value = post.invert; u.uVig.value = post.vig;
    renderer.setRenderTarget(null);
    finalQuad.render(renderer);
  };
}
