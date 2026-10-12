// The storyboard from the top (CS-030, the user, 2026-10-12: "let's run it from the top, including our opening title card, which
// shouldnt be skippable first time around btw, only on subsequent visits"): the title as built (js/title.js, real seconds after the
// key; at < 0, before it), then the two windows as built (js/prologue.js 'windows'). Birth follows on its own board (birth.js).
//   node dev/tools/board.mjs top
({
  scene: 'S#00 OPENING', title: 'COUNTERSTANCE · PROLOGUE', mem: 'windows', hero: 'clyde', rev: 'as built 10/12',
  cuts: [
    { title: true, lit: true, from: 0, to: 2, frames: [{ at: -1 }],
      action: 'Earth already turning behind the logo; PRESS ANY KEY. Nothing moves on until you press.',
      sfx: '(silence)', dialogue: '', note: '' },
    { title: true, lit: true, from: 0, to: 16, frames: [{ at: 2, tag: 'A' }, { at: 13, tag: 'B' }], move: 'T.B. (the long pull out)',
      action: 'Earth, its rings and the beam to the Sun; the camera pulls back through the solar system, the year counting up in the corner.',
      sfx: 'the opening\'s score (approved)', dialogue: '',
      note: 'First visit: no skip, it plays through. From the second visit any key skips (built today).' },
    { title: true, lit: true, from: 16, to: 25, frames: [{ at: 20 }],
      action: 'WIDE. The Sun in the middle, the planets\' orbits drawn; Pluto barely in frame at the edge.',
      sfx: 'the hold', dialogue: '', note: '' },
    { title: true, lit: true, from: 25, to: 33, frames: [{ at: 27, tag: 'A' }, { at: 31.6, tag: 'B' }], move: 'the flight to Pluto',
      action: 'The camera flies out to Pluto; time slows back to real time as it arrives; the arc round Pluto as the terminator sweeps.',
      sfx: 'the flight · the arrival\'s hit', dialogue: '', note: '' },
    { title: true, lit: true, from: 33, to: 38, frames: [{ at: 37.5 }],
      action: 'Pluto\'s night side, the colony\'s lights on the heart\'s rim. The terminal types `counterstance --help`; the menu prints line by line. New Game asks: with the AI, or with a person.',
      sfx: 'keys · ticks, one per line', dialogue: '',
      note: '' },
    { from: 0, to: 5.5, frames: [{ at: 0.4, tag: 'A' }, { at: 4.4, tag: 'B' }], move: 'the fall (down 40 m)',
      action: 'NEW GAME. The warp keeps falling: through the dark over Tombaugh, down to one street at night. Two homes across it, one lit window each; the Heart glowing over the roofs.',
      sfx: '', dialogue: '',
      note: 'The world, taught without a word: on the way down pass the Heart, the gate being built, a town clock in colony time. Today it is boxes in the dark.' },
    { from: 5.5, to: 8, frames: [{ at: 6.2 }],
      action: 'The two windows. Under each a line in the terminal\'s voice: /home/clyde, /home/vee. Left/right picks; the chosen one brightens. Choosing a window is choosing who you main (co-op: one each).',
      sfx: 'a tick on each move', dialogue: '',
      note: 'The windows are empty. Put each mother in hers, waiting, doing something that says who she is; she looks up when you hover, smiles when you choose. And the fun one: hover types `ls`, his life prints as files (birth.log, first_steps.mem, robot_v0.3.mem...).' },
    { from: 8, to: 9.6, frames: [{ at: 7.0, tag: 'A', setup: "Prologue.M.f.picked = 'clyde'; Prologue.hero = 'clyde'" }, { at: 7.8, tag: 'B' }], move: 'in through the window',
      action: 'Chosen: the camera rises and goes in through his window; white, and the first memory.',
      sfx: 'the pick', dialogue: '',
      note: 'Going in should find his mother inside, the same woman we see give birth next: one continuous room.' },
  ],
})
