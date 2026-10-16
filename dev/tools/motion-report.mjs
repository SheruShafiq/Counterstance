// A readable index into exact frame data. Measurements are observations, never an animation-quality score.
const distance = (a, b) => a && b ? Math.hypot(...a.map((v, i) => v - b[i])) : 0;
const number = v => Number.isFinite(v) ? v.toFixed(3) : '—';
// Pure snapshot geometry: never borrow ContactRig's mutable scratch vectors while the game is drawing.
export function bladeGap(a, b) {
  const A = a?.haR, B = a?.tip, C = b?.haR, D = b?.tip;
  if (![A, B, C, D].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) return null;
  const sub = (x, y) => x.map((v, i) => v - y[i]), dot = (x, y) => x.reduce((n, v, i) => n + v * y[i], 0), clamp = n => Math.max(0, Math.min(1, n));
  const u = sub(B, A), v = sub(D, C), w = sub(A, C), aa = dot(u, u), bb = dot(u, v), cc = dot(v, v), dd = dot(u, w), ee = dot(v, w), den = aa * cc - bb * bb;
  let t = aa > 1e-10 ? (cc > 1e-10 && den > 1e-10 ? clamp((bb * ee - cc * dd) / den) : clamp(-dd / aa)) : 0;
  let q = cc > 1e-10 ? (bb * t + ee) / cc : 0;
  if (q < 0) { q = 0; t = aa > 1e-10 ? clamp(-dd / aa) : 0; }
  else if (q > 1) { q = 1; t = aa > 1e-10 ? clamp((bb - dd) / aa) : 0; }
  return Math.hypot(...w.map((n, i) => n + u[i] * t - v[i] * q));
}
export function summarizeMotion(capture) {
  const transitions = [], frames = [], contacts = [], previous = new Map(); let correctedFrames = 0, heldFrames = 0, maxWrist = 0, discontinuities = 0;
  for (const frame of capture.frames) {
    const a = frame.actors.find(a => a.role === 'player'); if (!a) continue;
    const prev = previous.get(a.id), same = prev && prev.frame.section === frame.section && prev.actor.hero === a.hero && frame.realTime >= prev.frame.realTime && distance(a.root, prev.actor.root) < 3;
    if (prev && !same) discontinuities++;
    const signature = [a.hero, a.state, a.clip?.name, a.overlay?.name].join('/');
    if (!same || signature !== prev.signature) transitions.push({ frame: frame.frame, label: frame.label, hero: a.hero, state: a.state, clip: a.clip?.name || 'procedural', overlay: a.overlay?.name || '—' });
    const wrist = distance(a.gameplayJoints.haR, a.visualJoints.haR), dt = same ? frame.realTime - prev.frame.realTime : 0;
    const tipStep = same ? distance(a.visualJoints.tip, prev.actor.visualJoints.tip) : null;
    const feet = same ? Math.max(distance(a.visualJoints.ftL, prev.actor.visualJoints.ftL), distance(a.visualJoints.ftR, prev.actor.visualJoints.ftR)) : null;
    const changed = Object.keys(a.authoredPose).filter(k => a.authoredPose[k] !== a.visualPose[k]);
    if (changed.length) correctedFrames++;
    if (frame.timeScale === 0 || a.freeze.local > 0) heldFrames++;
    maxWrist = Math.max(maxWrist, wrist);
    frames.push({ frame: frame.frame, label: frame.label, hero: a.hero, state: a.state, clipTime: a.clip?.time ?? null,
      contactTime: a.clip?.contact ?? null, realDelta: dt, tipStep, tipSpeed: dt > 0 && tipStep != null ? tipStep / dt : null,
      footStep: feet, wrist, changed });
    const targetId = a.contact?.bindTarget || a.contact?.target;
    if (targetId) {
      const target = frame.actors.find(e => e.id === targetId);
      contacts.push({ frame: frame.frame, target: targetId, kind: a.contact.bindTarget ? 'parry' : 'attack', observed: !!target,
        gameplayGap: target ? bladeGap(a.gameplayJoints, target.gameplayJoints) : null,
        visualGap: target ? bladeGap(a.visualJoints, target.visualJoints) : null,
        targetWrist: target ? distance(target.gameplayJoints.haR, target.visualJoints.haR) : null });
    }
    previous.set(a.id, { frame, actor: a, signature });
  }
  return { sampledFrames: capture.frames.length, correctedFrames, heldFrames, maxWrist, discontinuities, transitions, frames, contacts };
}
export function motionMarkdown(capture, summary, source = '') {
  const out = ['# Motion evidence', '', `Source: ${source || '(scenario)'} · revision: ${capture.revision || 'unknown'}${capture.dirty ? ' (working tree modified)' : ''}`, '',
    `${summary.sampledFrames} drawn frames; ${summary.correctedFrames} with changed pose channels; ${summary.heldFrames} during a hold; maximum right-wrist displacement ${number(summary.maxWrist * 100)} cm.`, '',
    `Capture limits: ${capture.droppedFrames} later frames dropped; ${capture.omittedActors} enemy observations omitted. ${summary.discontinuities} reset/teleport boundaries excluded from spacing. Errors: ${capture.errors.length}.`, '',
    ...capture.notes.map(n => '- ' + n), '', '## Transitions', '', '| Frame | Segment | Hero | State | Clip | Overlay |', '|---|---|---|---|---|---|'];
  const cell = s => String(s).replaceAll('|', '\\|').replaceAll('\n', ' ');
  for (const t of summary.transitions.slice(0, 60)) out.push(`| ${t.frame} | ${cell(t.label)} | ${t.hero} | ${t.state} | ${t.clip} | ${t.overlay} |`);
  if (summary.transitions.length > 60) out.push('', `Showing 60 of ${summary.transitions.length} transitions; all are in the JSON summary.`);
  out.push('', '## Largest body corrections', '', 'Frame numbers index capture.frames in the JSON. Spacing is world-space travel between drawn frames, not a foot-slip verdict; root motion and airborne motion count too. Contact time is the clip’s authored strike marker, not proof that a hit occurred.', '', '| Frame | Segment | Wrist shift cm | Tip travel cm | Foot travel cm | Clip time s | Contact marker s | Changed channels |', '|---|---|---|---|---|---|---|---|');
  for (const r of [...summary.frames].sort((a, b) => b.wrist - a.wrist).slice(0, 12)) out.push(`| ${r.frame} | ${cell(r.label)} | ${number(r.wrist * 100)} | ${r.tipStep == null ? '—' : number(r.tipStep * 100)} | ${r.footStep == null ? '—' : number(r.footStep * 100)} | ${number(r.clipTime)} | ${number(r.contactTime)} | ${r.changed.join(', ')} |`);
  out.push('', '## Contact partners', '', 'Both finite blade segments measured in world space. An attack may be aimed at the torso: blade separation alone is not a missed-hit verdict. Missing partners are unknown, never a zero gap.', '', '| Frame | Kind | Partner | Gameplay gap cm | Visual gap cm | Partner wrist shift cm |', '|---|---|---|---|---|---|');
  for (const c of (summary.contacts || []).filter(c => c.kind === 'parry').slice(0, 20)) out.push(`| ${c.frame} | ${c.kind} | ${c.target}${c.observed ? '' : ' (not captured)'} | ${number(c.gameplayGap == null ? null : c.gameplayGap * 100)} | ${number(c.visualGap == null ? null : c.visualGap * 100)} | ${number(c.targetWrist == null ? null : c.targetWrist * 100)} |`);
  out.push('', `${summary.contacts?.length || 0} contact observations in JSON; table shows the first 20 parry observations.`);
  out.push('', 'The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.', '');
  return out.join('\n');
}
