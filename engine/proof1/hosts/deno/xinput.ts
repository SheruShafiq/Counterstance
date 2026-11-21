// Windows' own pad API (XInput) through Deno's FFI: the first connected pad, in the standard layout's terms.
export function xinputReader(input: any) {
  let lib: any = null;
  try { lib = Deno.dlopen("xinput1_4.dll", { XInputGetState: { parameters: ["u32", "buffer"], result: "u32" } }); } catch (_) { return () => {}; }
  const xs = new Uint8Array(16), xv = new DataView(xs.buffer);
  const ax = (o: number) => { const v = xv.getInt16(o, true) / 32767; return Math.abs(v) < 0.24 ? 0 : Math.max(-1, v); };
  let next = 0;
  return () => {
    // a disconnected slot costs a device query, so look for a new pad only twice a second
    const now = performance.now();
    for (let i = 0; i < 4; i++) {
      if (!input.pad.connected && now < next) break;
      if (lib.symbols.XInputGetState(i, xs) !== 0) continue;
      const b = xv.getUint16(4, true);
      const bit = (m: number, k: number) => (b & m ? 1 << k : 0);
      const bits = bit(0x1000, 0) | bit(0x2000, 1) | bit(0x4000, 2) | bit(0x8000, 3) | bit(0x100, 4) | bit(0x200, 5) | bit(0x20, 8) | bit(0x10, 9) |
        bit(0x40, 10) | bit(0x80, 11) | bit(1, 12) | bit(2, 13) | bit(4, 14) | bit(8, 15);
      input.padState({ id: "XINPUT " + i, lx: ax(8), ly: -ax(10), rx: ax(12), ry: -ax(14), lt: xs[6] / 255, rt: xs[7] / 255, buttons: bits });
      return;
    }
    if (input.pad.connected) input.padGone();
    if (now >= next) next = now + 500;
  };
}
