// One input state that every host fills from its own events, so the scene never touches a host's event API. Keys are
// KeyboardEvent.code names ('KeyW', 'ArrowLeft', 'ShiftLeft'), whatever the host calls them natively.

export function createInput() {
  return {
    keys: new Set(),
    mouse: { dx: 0, dy: 0, x: 0, y: 0, buttons: 0, wheel: 0, locked: false },
    pad: { connected: false, id: '', lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0, buttons: 0 },
    events: { key: 0, mouse: 0, pad: 0 },
    // the hosts call these
    keyDown(code) { this.keys.add(code); this.events.key++; },
    keyUp(code) { this.keys.delete(code); this.events.key++; },
    mouseMove(dx, dy, x, y) { this.mouse.dx += dx; this.mouse.dy += dy; if (x !== undefined) { this.mouse.x = x; this.mouse.y = y; } this.events.mouse++; },
    mouseButton(button, down) { const bit = 1 << button; this.mouse.buttons = down ? this.mouse.buttons | bit : this.mouse.buttons & ~bit; this.events.mouse++; },
    wheel(dy) { this.mouse.wheel += dy; this.events.mouse++; },
    padState(p) { Object.assign(this.pad, p); this.pad.connected = true; this.events.pad++; },
    padGone() { this.pad.connected = false; },
    // the scene calls this after reading a frame's motion
    consume() { this.mouse.dx = 0; this.mouse.dy = 0; this.mouse.wheel = 0; },
  };
}

// Standard-mapping gamepad (the browser's Gamepad API layout) to the state above, with a dead zone.
export function fromStandardGamepad(gp) {
  const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v);
  const b = gp.buttons || [];
  let bits = 0; for (let i = 0; i < b.length && i < 31; i++) if (b[i] && (b[i].pressed || b[i] === true)) bits |= 1 << i;
  const val = (i) => (b[i] ? (typeof b[i] === 'number' ? b[i] : b[i].value) : 0);
  const ax = gp.axes || [];
  return { id: gp.id || 'gamepad', lx: dz(ax[0] || 0), ly: dz(ax[1] || 0), rx: dz(ax[2] || 0), ry: dz(ax[3] || 0), lt: val(6), rt: val(7), buttons: bits };
}
