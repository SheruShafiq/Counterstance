// The storyboard of the prologue's Birth (CS-030), as built on 2026-10-10: each cut, the frames to draw it with (the memory's own
// clock, s), what the sheet says. node dev/tools/board.mjs birth  →  dev/shots/board_birth_*.png
// (a sheet the user marks up, after the Wit Studio and MAPPA boards the user sent 2026-10-12: CUT · PICTURE · ACTION · DIALOGUE · TIME)
// note: my challenges, in red pencil the way a director's corrections are; frame css: what the game does to the canvas (the
// capture never sees it).
({
  scene: 'S#01 BIRTH', title: 'COUNTERSTANCE · PROLOGUE', mem: 'birth', hero: 'clyde', rev: 'as built 10/10',
  cuts: [
    { from: 0, to: 1.6, frames: [{ at: 0.8 }],
      action: 'WIDE. Tombaugh, 7735-09-14 03:12. A dark room. His mother on the bench (L), the birth pod (R), its seam pulsing amber. His father stands behind her.',
      sfx: 'her heartbeat (slow)', dialogue: '',
      note: 'Reads, but only by rim light: lit, it is mostly black. The parents are the old stand-ins (you said simpler is fine).' },
    { from: 1.6, to: 6.6, frames: [{ at: 1.8, tag: 'A' }, { at: 6.4, tag: 'B' }], move: 'T.U. (slow push in)',
      action: 'Slow push in on the three of them; the seam pulses faster.',
      sfx: 'heartbeat · lullaby begins', dialogue: '',
      note: '5 s with nothing happening. Give it one beat: her hand goes to the pod, his to her shoulder.' },
    { from: 6.6, to: 9.8, frames: [{ at: 7.4, tag: 'A' }, { at: 9.6, tag: 'B' }],
      action: 'MED on the pod from above. 8.0: a hiss, a breath of dust, the lid swings up; warm light pours out. 8.9: the baby.',
      sfx: 'podHiss · a soft chime', dialogue: '',
      note: 'The reveal shows no baby: he is lost inside the glow. Light him from the pod, hold on him +1 s.' },
    { from: 9.8, to: 14, frames: [{ at: 10.6, tag: 'A' }, { at: 13.4, tag: 'B' }],
      action: 'From behind the pod: his father lifts him out (10.2) and raises him overhead (12.2); embers drift up around them.',
      sfx: 'cloth · the lift', dialogue: '',
      note: 'He is too small to read; raised (B) he is a stack of blobs. The pod\'s shell fills the right half: shoot from the side, lower.' },
    { from: 14, to: 22, played: true, frames: [{ at: 15.5, tag: 'A', css: 'grayscale(1) contrast(1.5) brightness(1.2) blur(1.5px)', rot: 180 }, { at: 19.5, tag: 'B', setup: 'Prologue.M.f.gaze = 1.3' }],
      action: 'PLAYED · POV: you are the baby. Grey, upside down, shaking; every control reversed. Find her face and hold it: the world turns upright, the colour comes in.',
      sfx: 'boot ticks, one per line · the calibration chime', dialogue: 'HUD: the implant\'s boot log types itself out\n(FIRMWARE SIGNED · PLUTO REGIONAL · VALID)\n… HELLO.',
      note: 'B: his mother is holding a sword (her stand-in is the hero build). The HUD kept as you said.' },
  ],
})
