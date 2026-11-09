// A rough, traced: the films' side-on run with the blade straight back (Combat Gods Remake 4:06+10,
// dev/refs/combat-gods/keys/remake-2026_4m06s10_side-run-blade-back.jpg, read at 960x540). The proof of the study's method part 1
// (dev/refs/lanes/2026-11-09-fable-study.md): a key drawn as strokes in the picture, the body solved to fit. The trace is the joints as
// points of that frame; the goals are its strokes' directions (the films' limbs are longer than ours, so places would fight the rig),
// plus the hips' place and the planted foot. Run: node dev/refs/animation/2026-11-09-rough/solve.mjs
export const TRACE = { hip: [432, 334], neck: [495, 297], head: [515, 291], haR: [388, 299], tip: [258, 325], elL: [512, 336], haL: [528, 318], knL: [372, 366], ftL: [298, 362], knR: [458, 380], ftR: [484, 444] };
export const FRAME = { x0: 432, ground: 445, pxPerM: 152, w: 960, h: 540 };
const T = TRACE, m = (p) => [(p[0] - FRAME.x0) / FRAME.pxPerM, (FRAME.ground - p[1]) / FRAME.pxPerM], d = (a, z) => [(z[0] - a[0]), -(z[1] - a[1])];
export default {
  name: 'filmsRunRough', build: 'vee', prior: 'STANCE', intent: 'the films\' run, the blade straight back: a rough traced and solved',
  keys: [{ t: 0.1, ch: { yaw: 0, grip: 0 }, goals: [
    { pic: 'hip', at: m(T.hip), w: 2 }, { pic: 'ftR', at: m(T.ftR) },
    { picDir: ['hip', 'neck'], dir: d(T.hip, T.neck), w: 2 }, { picDir: ['neck', 'head'], dir: d(T.neck, T.head) },
    { picDir: ['shR', 'elR'], dir: d(T.neck, T.haR) }, { picDir: ['elR', 'haR'], dir: d(T.neck, T.haR) }, { picDir: ['haR', 'tip'], dir: d(T.haR, T.tip), w: 1.5 },
    { picDir: ['shL', 'elL'], dir: d(T.neck, T.elL) }, { picDir: ['elL', 'haL'], dir: d(T.elL, T.haL) },
    { picDir: ['hpL', 'knL'], dir: d(T.hip, T.knL) }, { picDir: ['knL', 'ftL'], dir: d(T.knL, T.ftL) },
    { picDir: ['hpR', 'knR'], dir: d(T.hip, T.knR) }, { picDir: ['knR', 'ftR'], dir: d(T.knR, T.ftR) },
  ] }],
};
