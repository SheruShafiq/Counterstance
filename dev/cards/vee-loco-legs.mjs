// Vee's locomotion key poses, the shared body (CS-238, 2026-10-17: poses before motion; the user, FB-932: "I want a badass samurai, ninja,
// katana badass girly. Slick, clean, always effortlessly cool"). Not in the game: three held keys per option, solved by
// dev/tools/pose-solve.mjs (node dev/cards/vee-loco-export.mjs writes them to vee-loco-poses.json), shot on her real body by the eye
// (dev/refs/eye/2026-10-17_pose-takes.sh, then _pose-sheet.py) for the user to pick.
// Built to the Combat Gods standards (docs/RESEARCH.md, "Jhanzou's Combat Gods, the north star", §7): 1 the hero is the still one (the torso
// and head hold one line: no twist, no roll, no head tipped up off it); 8 speed is ONE straight line from the back foot to the head, 40 to 70°
// of lean (Remake 1:10+16, 4:06+10), the blade continuing it behind; 12 one readable silhouette, the limbs apart from the body, nothing
// crossing the torso. So the pose has these legs: the push-off, the back leg straight on the line, the front foot planted under her chest,
// the hips as low as the line puts them (a 0.98 m leg at the line's angle). (Three options were shot on these legs, differing only in the arms
// and blade; the user picked C, the films' run, 2026-10-18, FB-974; A and B deleted.)
// Body terms: r her right, f forward, u up, metres from the root on the ground; Vee's legs are 1.03 m, her torso 0.48 m.
const D = Math.PI / 180, LEG = 0.98;
const at = (line, front) => ({ line, hipU: +(LEG * Math.cos(line * D)).toFixed(3), front: [-0.07, front, 0], back: [0.07, +(-LEG * Math.sin(line * D)).toFixed(3), 0.03] });
export const SPEEDS = { run: at(42, 0.2), sprint: at(55, 0.25), charged: at(65, 0.3) }; // (the user's drawing: ~65° at the charged sprint)
// the neck and the shoulders for a lean (the rig: the neck the torso's length up the leaned spine, the shoulders 0.16 out and 0.05 below it)
export const neck = (s) => [0, 0.48 * Math.sin(s.line * D), s.hipU + 0.48 * Math.cos(s.line * D)];
export const shoulder = (s, side) => { const th = s.line * D, n = neck(s); return [side * 0.16, n[1] - 0.05 * Math.sin(th), n[2] - 0.05 * Math.cos(th)]; };
export const along = (from, dir, len) => { const l = Math.hypot(...dir); return from.map((v, i) => +(v + dir[i] / l * len).toFixed(3)); };
// an arm straight back off the line, a little out (from the play camera behind her a limb pointing straight back is foreshortened to nothing,
// and a blade along it points into the lens and blooms), raised off the torso's own line so it reads apart from the body: level at the
// charged sprint, lower as the line stands up (Remake 4:06+10: the sword arm near level behind a near-flat body)
export const backArm = (s, side) => { const g = Math.max(0, 90 - s.line - 25) * D; return [side * 0.45, -Math.cos(g), -Math.sin(g)]; };
// the torso and the head on the line, square to the path (standard 1): fixed, not solved; the eyes lifted a little along it
export const still = (s, more = {}) => ({ lean: s.line, cLean: 0, yaw: 0, cYaw: 0, roll: 0, hdP: -0.3 * s.line, hdY: 0, grip: 0, ...more });
export const body = (s) => [{ hipU: s.hipU, w: 2 }, { hip: [0, 0, s.hipU], w: 2 }, { foot: 'L', at: s.front, w: 2 }, { foot: 'R', at: s.back, w: 2 }];
// what a solve may move: never the shrug (sR, sL: it lifted her shoulders 36 cm to reach a hand), the hips sideways, nor the torso and head
// (written out: importing pose-solve.mjs's FREE from a card it is running is a cycle)
export const free = ['hy', 'hz', 'rR', 'aR', 'yR', 'bY', 'bP', 'bR', 'rL', 'aL', 'yL', 'lY', 'lP', 'fRx', 'fRz', 'fRy', 'fLx', 'fLz', 'fLy', 'eR', 'eL', 'kR', 'kL', 'pR'];
export const keys = (fn) => Object.entries(SPEEDS).map(([name, s], i) => ({ t: 0.1 * (i + 1), name, free, ...fn(s, name) })); // (each key starts from the one before: the solve lands closer)
