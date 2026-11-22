// The native core's input and its own switches, for any program that runs on it (the proof's host, the club): what the window's
// keys, mouse and pad did, fed to an input object shaped like engine/proof1/lib/input.js, and the keys that switch the core's
// rendering, with the readout's lines that say what each is doing.
//   U cycles DLSS's modes   G adds Ray Reconstruction (from DLAA if DLSS was off)   R ray-traced reflections   L ray-traced light
//   H HDR

export function coreSwitches(core, startUpscaler = 'off') {
  const modes = ['off', 'dlaa', 'quality', 'balanced', 'performance', 'ultra'];
  let rr = startUpscaler.startsWith('rr-');
  let mode = Math.max(0, modes.indexOf(startUpscaler.replace(/^rr-/, '')));
  const setUpscaler = () => core.setUpscaler((rr && mode ? 'rr-' : '') + modes[mode]);
  return {
    key(k) {
      if (k === 'KeyU') { mode = (mode + 1) % modes.length; setUpscaler(); }
      else if (k === 'KeyG') { rr = !rr; if (rr && !mode) mode = 1; setUpscaler(); }
      else if (k === 'KeyH') core.setHdr(!core.hdr().startsWith('HDR ON'));
      else if (k === 'KeyR') core.setRayTracing(core.rayTracing().endsWith('OFF'));
      else if (k === 'KeyL') core.setRayTracedLight(core.rayTracedLight().endsWith('OFF'));
    },
    // what the core is doing, a line each (65 characters at most, the readout's width)
    lines() {
      const s = core.stats();
      const gpu = s.gpuKnown ? `GPU ${s.gpuMs.toFixed(2)} MS: SCENE ${(s.gpuShadowMs + s.gpuMainMs).toFixed(2)} DLSS ${s.gpuUpscaleMs.toFixed(2)} HAZE ${(s.gpuHazeMs || 0).toFixed(2)} BLOOM ${s.gpuBloomMs.toFixed(2)} OUT ${s.gpuPostMs.toFixed(2)}` : 'GPU TIME NOT KNOWN HERE';
      return [core.upscaler(), gpu, core.rayTracing(), core.rayTracedLight(), core.hdr(), 'U DLSS MODE  G RAY RECONSTRUCTION  R REFLECTIONS  L LIGHT  H HDR'];
    },
  };
}

// A poll function for the input object: once a frame it reads the core's window and passes each newly pressed key to onKeyDown too.
export function pollCoreInput(core, input, onKeyDown) {
  let held = new Set();
  return () => {
    const s = core.pollInput();
    const now = new Set(s.keys);
    for (const k of now) if (!held.has(k)) { input.keyDown(k); if (onKeyDown) onKeyDown(k); }
    for (const k of held) if (!now.has(k)) input.keyUp(k);
    held = now;
    if (s.dx || s.dy) input.mouseMove(s.dx, s.dy, s.x, s.y);
    input.mouse.buttons = s.buttons; input.mouse.locked = s.locked;
    if (s.wheel) input.wheel(s.wheel);
    if (s.pad) input.padState(s.pad); else if (input.pad.connected) input.padGone();
  };
}
