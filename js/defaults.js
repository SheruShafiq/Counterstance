'use strict';
// The defaults set in play on localhost, shipped with the game and shared by git (input.js DefaultsSync; dev/serve.mjs POST /defaults writes
// this file). Only what differs from the numbers in input.js; a key set back to the code's value leaves. Hand edits are fine: same shape.
const SHARED_DEFAULTS = {
  "settings": {
    "classicSfx": false,
    "rain": 0.15,
    "sfxSpace": 0.1,
    "shafts": 0.2,
    "townDestructionFx": 1.5
  },
  "tune": {}
};
