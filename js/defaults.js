'use strict';
// The defaults set in play on localhost, shipped with the game and shared by git (input.js DefaultsSync; dev/serve.mjs POST /defaults writes
// this file). Only what differs from the numbers in input.js; a key set back to the code's value leaves. Hand edits are fine: same shape.
const SHARED_DEFAULTS = {
  "settings": {
    "bodyMarks": 1.5,
    "coopSynergy": true,
    "flashes": 1.5,
    "fov": 64,
    "grade": 0.2,
    "groundShadow": true,
    "hitstop": 1.5,
    "motionFx": 1.5,
    "parryDarkClyde": 0.5,
    "parryDarkVee": 1,
    "parryGlow": 2,
    "partner": true,
    "rain": 0.15,
    "sfxSpace": 0.2,
    "shake": 1.5,
    "townDestructionFx": 1.5,
    "townLight": 2,
    "trailStreak": 0.8
  },
  "tune": {}
};
