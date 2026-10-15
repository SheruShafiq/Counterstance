// A readable index into exact frame data. Measurements are observations, never an animation-quality score.
const distance = (a, b) => a && b ? Math.hypot(...a.map((v, i) => v - b[i])) : 0;
const number = v => Number.isFinite(v) ? v.toFixed(3) : '—';
export function summarizeMotion(capture) {
  const transitions = [], frames = [], previous = new Map(); let correctedFrames = 0, heldFrames = 0, maxWrist = 0, discontinuities = 0;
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
    previous.set(a.id, { frame, actor: a, signature });
  }
  return { sampledFrames: capture.frames.length, correctedFrames, heldFrames, maxWrist, discontinuities, transitions, frames };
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
  out.push('', 'The JSON retains every captured channel and joint without decimal rounding, source keys for observed clips, attack windows, contact target IDs, clocks, camera and figure transforms. Compare the normal-play sheets before judging a correction. Small numbers do not establish good animation.', '');
  return out.join('\n');
}
