// Shared game state. Every module reads and writes through this one object.
export const G = {
  time: 0,          // seconds of simulated time
  dt: 0,
  frame: 0,
  stored: 0,        // caught blows, shared by the couple
  maxStored: 12,
  enemies: [],
  shots: [],        // hostile projectiles
  renderer: null, scene: null, fxScene: null, camera: null,
  post: null, batch: null, fx: null, world: null, cam: null,
  input: null, audio: null, hud: null,
  player: null, partner: null, vee: null, clyde: null,
  story: null,
  set: null,        // current location
  flags: {},
};
