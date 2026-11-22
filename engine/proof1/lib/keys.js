// USB HID usage ids (what SDL calls scancodes, and what most native layers report) to KeyboardEvent.code names, so a native
// host's keys arrive in the scene under the same names a browser gives them. Physical keys, so WASD stays WASD on any layout.
const map = new Map();
for (let i = 0; i < 26; i++) map.set(4 + i, 'Key' + String.fromCharCode(65 + i));
for (let i = 1; i <= 9; i++) map.set(29 + i, 'Digit' + i);
map.set(39, 'Digit0');
[[40, 'Enter'], [41, 'Escape'], [42, 'Backspace'], [43, 'Tab'], [44, 'Space'], [45, 'Minus'], [46, 'Equal'], [47, 'BracketLeft'],
  [48, 'BracketRight'], [49, 'Backslash'], [51, 'Semicolon'], [52, 'Quote'], [53, 'Backquote'], [54, 'Comma'], [55, 'Period'],
  [56, 'Slash'], [57, 'CapsLock'], [79, 'ArrowRight'], [80, 'ArrowLeft'], [81, 'ArrowDown'], [82, 'ArrowUp'],
  [224, 'ControlLeft'], [225, 'ShiftLeft'], [226, 'AltLeft'], [227, 'MetaLeft'], [228, 'ControlRight'], [229, 'ShiftRight'],
  [230, 'AltRight'], [231, 'MetaRight']].forEach(([k, v]) => map.set(k, v));
for (let i = 0; i < 12; i++) map.set(58 + i, 'F' + (i + 1));

export function codeFromHid(id) { return map.get(id) || 'Unknown' + id; }

// Windows virtual-key codes (what a Win32 window reports) to the same names, for hosts that hand those over instead.
const vk = new Map();
for (let i = 0; i < 26; i++) vk.set(65 + i, 'Key' + String.fromCharCode(65 + i));
for (let i = 0; i <= 9; i++) vk.set(48 + i, 'Digit' + i);
[[13, 'Enter'], [27, 'Escape'], [8, 'Backspace'], [9, 'Tab'], [32, 'Space'], [37, 'ArrowLeft'], [38, 'ArrowUp'], [39, 'ArrowRight'],
  [40, 'ArrowDown'], [16, 'ShiftLeft'], [160, 'ShiftLeft'], [161, 'ShiftRight'], [17, 'ControlLeft'], [162, 'ControlLeft'],
  [163, 'ControlRight'], [18, 'AltLeft'], [164, 'AltLeft'], [165, 'AltRight']].forEach(([k, v]) => vk.set(k, v));
for (let i = 0; i < 12; i++) vk.set(112 + i, 'F' + (i + 1));

export function codeFromVirtualKey(id) { return vk.get(id) || 'Unknown' + id; }
