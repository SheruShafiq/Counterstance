// core audit: the minimal code an LLM must read for three typical tasks (line ranges found with the symbol map),
// against reading the whole files those ranges live in (what an agent usually does after a grep hit).
import fs from 'node:fs';
const R = '/Users/sheru/Documents/DEV_Personal/Counterstance/';
const lines = {}; const L = (f) => (lines[f] ||= fs.readFileSync(R + f, 'utf8').split('\n'));
const bytes = (f, a, b) => L(f).slice(a - 1, b).reduce((s, l) => s + l.length + 1, 0);
const fileBytes = (f) => fs.statSync(R + f).size;
const tasks = {
  'add an attack (Vee)': [['js/player.js', 19, 61, 'ATTACKS table'], ['js/player.js', 319, 487, 'startAttack, stateAttack, inSector, hitScan, onBlocked, onHitEnemy'], ['js/vee.js', 24, 72, 'attackInput, nextStringKey (which press starts it)'],
    ['js/anims.js', 27, 33, 'one clip, as a model'], ['js/rig.js', 20, 90, 'P, PD, clip, K, strikeT (the clip vocabulary)'], ['js/audio.js', 1917, 2080, 'SFX registry + TRIM (rule 9: its own sound)'], ['dev/checks.js', 51, 58, 'a check as a model']],
  'add an enemy type': [['js/enemies.js', 1, 111, 'E_CLIPS, MELEE, GUARDS, GUARD_COUNTER, PIERCE_CHANCE, ETYPES, constructor'], ['js/enemies.js', 202, 300, 'think (reach, type branches), pickAttack, startMelee'], ['js/enemies.js', 405, 418, 'onParried'],
    ['js/anims.js', 586, 600, 'the ronin poses as a model'], ['js/rig.js', 88, 96, 'BUILD'], ['js/rig.js', 220, 374, 'Figure (weapon, accessories)'], ['js/playground.js', 116, 150, 'Dojo.call (the Tab summon)'], ['js/arcade.js', 21, 21, 'ARCADE_COST'], ['js/arcade.js', 40, 60, 'wave pools'], ['js/game.js', 183, 188, 'onBarrageTell'], ['js/net.js', 510, 540, 'enemy snapshot to the guest'], ['js/net.js', 592, 620, 'guest puppets']],
  'change what a parry does': [['js/combat.js', 1, 60, 'the rules header, constants'], ['js/combat.js', 86, 120, 'strike, ground, pending'], ['js/combat.js', 171, 200, 'chainable, answer'], ['js/player.js', 605, 663, 'tryParry, onParry'], ['js/deflect.js', 1, 143, 'classify, fx, frame'],
    ['js/game.js', 164, 182, 'Game.onParry, onFlowEnd'], ['js/enemies.js', 405, 418, 'Enemy#onParried'], ['js/hazards.js', 227, 243, 'onProjParried'], ['js/vee.js', 9, 21, "Vee's parryClip"], ['js/clyde.js', 632, 660, "Clyde's definition"], ['js/net.js', 622, 627, 'Net.onParry'], ['js/audio.js', 725, 760, 'Sound.parry'], ['js/fx.js', 190, 200, 'FX.blackout']],
};
const out = {};
for (const [t, rs] of Object.entries(tasks)) {
  const files = [...new Set(rs.map((r) => r[0]))];
  const minimal = rs.reduce((s, [f, a, b]) => s + bytes(f, a, b), 0);
  const whole = files.reduce((s, f) => s + fileBytes(f), 0);
  out[t] = { files: files.length, ranges: rs.length, minimalTokens: Math.round(minimal / 4), wholeFilesTokens: Math.round(whole / 4), ratio: +(whole / minimal).toFixed(1), files_: files.map((f) => f.replace('js/', '')).join(', ') };
}
const ritual = ['AGENTS.md', 'BOARD.md'].reduce((s, f) => s + fileBytes(f), 0);
out.sessionRitualTokens = { 'AGENTS.md + BOARD.md (read every session)': Math.round(ritual / 4), 'CHANGELOG top 3 entries': Math.round(L('docs/CHANGELOG.md').slice(0, 37).join('\n').length / 4) };
console.log(JSON.stringify(out, null, 1));
