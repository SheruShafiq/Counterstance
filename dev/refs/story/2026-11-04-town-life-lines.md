# Town life: every new line (written), 2026-11-04 (CS-031, js/townlife.js and js/townlines.js)

For the user to read. Phases: A Day 1 evening, N the night after the club, B from Day 2's morning, C Day 3 on.

## The Long Streets and Chapel Square, by person
```js
// (2026-11-05, FB-1228: Day 1's walk is nearly empty, so the Long Streets' people and scenes are heard on Day 2's walk and in Explore; their
// A lines only in Explore. The busker moved off Chapel Square to the Long Streets' market, playing a tune he heard, not his own)
{ at: [-11.5, 58], A: ['Heard this off a broadcast years back. Only ever caught four bars.', 'Tip jar\'s real. The tune isn\'t mine.', 'Same four bars all night. Nobody\'s noticed.'],
  B: ['Heard this off a broadcast years back. Only ever caught four bars.', 'Playing it slow today. Seemed right, after the club.', 'Tip jar\'s real. The tune isn\'t mine.'] },
{ at: [10.55, 115], A: ['Vee! Clyde! You did my arm. It still waves at strangers.', 'It waved at a security drone. We\'re on a list now. Thanks.'], fixed: ['Still. Completely still. Weird.', 'I keep waving it myself. Habit.'],
{ at: [-12.8, 118], A: ['Shutters at midnight. The overlay keeps the shop open after. Nobody can tell.', 'Six hours of selling nothing. Best hours I have.'],
B: ['Shutters down at noon. First time in years.', 'The overlay\'s painting flowers on every door. I never asked it to.'] },
{ at: [15.9, -70], A: ['My daughter\'s in there tonight. Motor-off. I\'m not waiting up. I\'m just standing here.', 'Yellow coat. If you see her, you didn\'t see me.'],
B: ['She came home. Yellow coat and all. She hasn\'t said a word since.', 'I\'m just standing here. Like last night.'] },
{ at: [-12.8, -118], A: ['Forty years on the cranes. Now I watch the street. Better view.', 'Heart\'s humming low tonight. Nobody listens like I do.'], B: ['Heart\'s humming high today. I don\'t like it high.'] },
{ at: [12.8, -176], A: ['Lost my overlay licence. The street looks like this to me all the time.', 'Grey. Honest, though.'], B: ['Funny. Today everyone looks the way I see them.'] },
{ at: [-12.8, -205], A: ['Bouncer said my implant\'s too cheap to switch off safely.', 'Cheap. It\'s older than he is.'], B: ['Too cheap to switch off. Lucky me, eh?'] },
{ at: [5, 140], A: ['Can\'t stop. Late. Late.', 'Is it midnight? It\'s always nearly midnight.'], B: ['Not stopping. Not today.'] },
{ at: [-6, -60], A: ['My mum says the gate\'s a myth. My mum also says the Moon\'s fake.'], B: ['Mum says the feed\'s lying about the club. First time she\'s been right.'] },
{ at: [3, -110], A: ['Walking off a fight with my brother. Going well. I\'m very far away now.'], B: ['Rang my brother. Said sorry. He said sorry. Strange day.'] },
{ at: [-7.7, 160], A: ['Don\'t buy the charms.', 'Fine. Buy one. Don\'t tell her.'], B: ['Took the charm back. She gave me a refund. That scared me more than anything.'] },
```

## Barks, doors, customers, scenes (js/townlife.js)
```js
const TOWN_BARKS = {
  back: { A: ['Oi!', 'Mind out.', 'Some of us walk.', 'Late for something?', 'Easy. It\'s a street, not a track.'], N: ['Steady!', 'Where\'s the fire?'],
    B: ['Don\'t run. Please don\'t run.', 'Why are you running? What\'s happened?', 'Is it starting again?'] },
  jump: { A: ['Lights dropped. Again.', 'Fireball class lets out early.', 'Grid hiccup. Very romantic.'], N: ['What was that?'],
    B: ['That\'s how it went dark at the club. That\'s exactly how.', 'No. No, not again.'] },
  flee: { A: ['Run!', 'Inside, inside!'], B: ['Not again—', 'Get the kids in!', 'Move!'] },
  gather: { A: ['Is it over?', 'Someone call it in.', 'Don\'t touch him.', 'Feed\'ll say it was nothing.', 'I can\'t look. I\'m looking.'],
    B: ['Is it over? Is it really over?', 'His eyes. Did you see his eyes?', 'Feed won\'t say a word. Watch.', 'I knew him. I think I knew him.'] },
};
const TOWN_DOORS = {
  port: [ // (the port at 10:30: grounded; the voices east and at the ends, never by the west seats, Rafe's) (written)
    { at: [16, 44], lines: ['They said the lounge would open at ten. It\'s past ten.'] },
    { at: [16, 28], lines: ['Don\'t knock. We\'re not opening. Not for anyone.'] },
    { at: [-16, 44], lines: ['Mine was the four o\'clock to Titan. Every ship\'s red.'] },
    { at: [12, -40], lines: ['The gates were open last night. Then the board went red.'] },
  ],
  line: [
    { at: [-12.8, 86], lines: ['Is that the garage two? Don\'t open the door.', 'They came back. Why do they keep coming back?'] },
    { at: [12.8, 70], lines: ['Mum, they\'re walking through them.', 'Get away from the window.'] },
    { at: [-12.8, 52], lines: ['Say a number. Any number. Prove it\'s you.'] },
    { at: [12.8, 36], lines: ['Water for a week. Then what?'] },
    { at: [-12.8, 20], lines: ['The feed says remain indoors. It says it every four minutes.'] },
    { at: [12.8, 6], lines: ['My boy\'s out there. By the lamp. Don\'t hurt him. Please.'] },
    { at: [-12.8, -4], lines: ['They don\'t blink. I\'ve been watching. They don\'t blink.'] },
    { at: [12.8, -20], lines: ['I paid for the good implant. That\'s the only reason I\'m in here.', 'I\'m sorry. I\'m so sorry.'] },
    { at: [-12.8, -40], lines: ['If you get through, tell someone. Anyone. Tell them we\'re here.'] },
  ],
};
const TOWN_CUSTOMERS = [
  { z: 70, lines: [{ who: 'VEE', text: 'Clyde. The soup. From the row.' }, { who: 'CLYDE', text: 'I know. Keep walking.' }] },
  { z: 40, lines: [{ who: 'VEE', text: 'The arm. He waved at us.' }, { who: 'CLYDE', text: 'He\'s not waving now.' }] },
  { tobias: 6, lines: [{ who: 'VEE', text: 'That\'s Tobias.' }, { who: 'CLYDE', text: 'Nine-four-two. Signed. Valid chain.' }] },
  { z: -8, lines: [{ who: 'VEE', text: 'Don\'t look at their faces.' }, { who: 'CLYDE', text: 'I already have.' }] },
];
const TOWN_SCENES = {
  charms: [
    [[0, 'It said "glows on the beat". It glows on the off-beat.'], [1, 'That\'s a feature. Jazz.'], [0, 'I\'m going to a club, not a funeral.'], [1, 'Two for one. Final offer.']],
    [[0, 'This one doesn\'t glow at all.'], [1, 'Close your eyes. Feel it glow.'], [0, 'I\'m keeping it. I hate that I\'m keeping it.']],
  ],
  // the day after the club (Day 2's walk)
  charmsB: [
    [[0, 'Got one that doesn\'t glow?'], [1, 'Everyone wants the dark ones today.'], [0, 'For the window. For the club.'], [1, 'Take it. No charge.']],
    [[0, 'Still no dark ones?'], [1, 'Sold out by ten. I\'m painting them now.']],
  ],
  coin: ['Bless. That\'s a string fixed.', 'Now I can afford to stop.', 'Requests are extra. Silence costs double.'],
  bowl: ['Two bowls. Manual. Mind your tongues.', 'Back again? Motor-off and hungry. Classic.'],
};
```

Also: the arm fixed ("Huh. It stopped. I think I'll miss it."); the bowl's aside (Vee "Burnt. Perfect." / Clyde "Worth it.").

## Older lines changed for Day 2 (2026-11-05, FB-1228)
- The waving man, Day 2, before the fix: "Vee! Clyde! It still waves. It waved at the news this morning." / "It waved at a security
  drone. We're on a list now. Thanks." After it: "Arm's stopped waving. Not sure I like that either." / "I keep waving it myself. Habit."
- The cook, Day 2 (the walk is at 12:17): "Quiet night. Feed says stay in." became "Quiet day. Feed says stay in. Feed says a lot."
