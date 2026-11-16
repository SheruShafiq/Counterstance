import * as THREE from 'three';
import { G } from './g.js';
import { clamp } from './util.js';
import { initRenderer } from './renderer.js';
import { FX } from './fx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { Hud } from './hud.js';
import { Cam } from './camera.js';
import { Hero } from './combat.js';
import { Player } from './player.js';
import { Partner } from './partner.js';
import { updateShots, drawShots } from './enemy.js';
import { poseViewer, arena, installTester } from './debug.js';
import { Story } from './story.js';

const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c');
initRenderer(canvas);
G.fx = new FX();
G.input = new Input(canvas);
G.audio = new Audio();
G.hud = new Hud();
G.cam = new Cam();
G.vee = new Hero('vee'); G.clyde = new Hero('clyde');
G.player = new Player(); G.partner = new Partner();
G.player.hero = G.vee; G.partner.hero = G.clyde;
window.G = G;

// lights shared by every place; each place sets their colour and strength
const hemi = new THREE.HemisphereLight(0x3a2c80, 0x0a0616, 1.4);
const keyA = new THREE.DirectionalLight(0xff3d9a, 0.9); keyA.position.set(-1, 0.6, 0.3);
const keyB = new THREE.DirectionalLight(0x2ad4ff, 0.8); keyB.position.set(1, 0.5, -0.4);
const heart = new THREE.DirectionalLight(0xff2848, 0.5); heart.position.set(0, 0.5, 1);
G.scene.add(hemi, keyA, keyB, heart);
G.lights = { hemi, keyA, keyB, heart };

// Put a place on stage.
G.loadSet = function (world) {
  if (G.world) { G.scene.remove(G.world.group); G.world.dispose(); }
  G.world = world; G.scene.add(world.group);
  G.enemies.length = 0; G.shots.length = 0; G.fx.clear();
  const c = world.cfg || {};
  G.scene.fog.color.set(c.fog !== undefined ? c.fog : 0x05030f);
  G.scene.fog.density = c.fogD !== undefined ? c.fogD : 0.011;
  hemi.color.set(c.sky !== undefined ? c.sky : 0x3a2c80); hemi.groundColor.set(c.ground !== undefined ? c.ground : 0x0a0616); hemi.intensity = c.hemi !== undefined ? c.hemi : 1.4;
  keyA.color.set(c.keyA !== undefined ? c.keyA : 0xff3d9a); keyA.intensity = c.keyAI !== undefined ? c.keyAI : 0.9;
  keyB.color.set(c.keyB !== undefined ? c.keyB : 0x2ad4ff); keyB.intensity = c.keyBI !== undefined ? c.keyBI : 0.8;
  heart.intensity = c.heartI !== undefined ? c.heartI : 0.5;
  if (c.heartDir) heart.position.set(c.heartDir[0], c.heartDir[1], c.heartDir[2]);
  G.post.bloom.strength = c.bloom !== undefined ? c.bloom : 0.7;
  G.post.bloom.threshold = c.bloomT !== undefined ? c.bloomT : 0.86;
  G.post.exposure = c.exposure !== undefined ? c.exposure : 1;
  G.batch.mat.uniforms.uRim.value.set(c.rim !== undefined ? c.rim : 0x1a1030);
};

G.state = 'title';       // title | play
G.paused = false;
const nolock = q.has('nolock');
G.input.onLockChange = (locked) => {
  if (G.state === 'play' && !nolock) { G.paused = !locked; document.getElementById('paused').classList.toggle('on', G.paused); }
};
document.getElementById('paused').addEventListener('click', () => G.input.lock());

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 1 / 24); last = now;
  if (G.manual) return;
  tick(dt);
}
// advance the game by hand (tests, and the debug console)
G.step = (n = 1, dt = 1 / 60) => { G.manual = true; for (let i = 0; i < n; i++) tick(dt); return G.time; };
function tick(dt) {
  if (G.paused) { G.input.endFrame(0); return; }
  if (G.timeScale !== undefined) dt *= G.timeScale;
  G.dt = dt; G.time += dt; G.frame++;
  G.audio.update();
  if (G.story) G.story.update(dt);
  const W = G.world;
  if (W && G.state === 'play') {
    G.player.update(dt);
    G.partner.update(dt);
    for (const e of G.enemies) e.update(dt);
    updateShots(dt);
    for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead) G.enemies.splice(i, 1);
    W.tick(dt);
  } else if (W) W.tick(dt);
  G.cam.update(dt, G.state === 'play' && !G.flags.camFree ? G.player : null);
  G.fx.update(dt);

  const B = G.batch;
  B.begin();
  if (W) {
    if (!G.flags.hideHeroes) { G.player.hero.fig.draw(B); if (G.partner.present) G.partner.hero.fig.draw(B); }
    for (const e of G.enemies) e.fig.draw(B);
    drawShots(B);
    if (W.limbs) W.limbs(B, dt);
  }
  G.fx.draw(B);
  B.end(G.scene);

  if (G.state === 'play') {
    const p = G.player.hero, o = G.partner.present ? G.partner.hero : null;
    G.hud.heroes({ name: p.name, parts: p.fig.parts, note: p.note }, o ? { name: o.name, parts: o.fig.parts, note: o.note, lost: o.lost } : null);
    document.getElementById('cross').className = p.id === 'clyde' && p.fig.armed ? 'gun' : '';
  }
  G.hud.update(dt);
  G.render(dt);
  G.input.endFrame(dt);
}

if (q.get('debug') === 'poses') {
  document.getElementById('title').style.display = 'none';
  poseViewer(q);
} else {
  if (q.get('debug') === 'arena') arena(q);
  else G.story = new Story(q);
  if (q.has('test')) installTester();
  requestAnimationFrame(frame);
}
