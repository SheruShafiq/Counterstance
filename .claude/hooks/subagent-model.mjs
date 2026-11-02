#!/usr/bin/env node
// Multi-agent runs: Opus 5.5 orchestrates, every subagent is Haiku. A hard rule (AGENTS rule 13), the user, 2026-10-13: "Iam
// sick and and tired of mentioning to Claude that if he's gonna be multi agent, always use Haiku models as sub agents and Opus 5.5
// as orchestrator". settings.json makes Haiku the default (CLAUDE_CODE_SUBAGENT_MODEL); this PreToolUse hook refuses any call that
// would put something else under the orchestrator: an Agent call naming another model, a fork (forks always inherit the parent's
// model), a Workflow script that names another model or leaves any agent() without Haiku. Exit 2 blocks the call and hands stderr back to the model.
// (2026-11-02: require() is undefined in an .mjs, and the try swallowed it, so a Workflow by scriptPath was never read: an import now)
import { readFileSync } from 'node:fs';
let raw = '';
process.stdin.on('data', d => raw += d).on('end', () => {
  let ev; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  const tool = ev.tool_name || '', inp = ev.tool_input || {};
  const no = why => { process.stderr.write('Blocked by the repo rule (AGENTS rule 13): subagents are always Haiku, Opus 5.5 orchestrates. ' + why + '\n'); process.exit(2); };
  if (tool === 'Agent' || tool === 'Task') {
    if (inp.subagent_type === 'fork') no('A fork inherits the orchestrator\'s model; spawn a normal subagent with model "haiku" instead.');
    if (inp.model && !/haiku/i.test(inp.model)) no('Drop model "' + inp.model + '" or set it to "haiku".');
  }
  if (tool === 'Workflow') {
    let src = inp.script || '';
    if (!src && inp.scriptPath) { try { src = readFileSync(inp.scriptPath, 'utf8'); } catch (e) {} }
    const m = src.match(/model\s*:\s*['"`]([^'"`]+)['"`]/g) || [];
    const bad = m.filter(s => !/haiku/i.test(s));
    if (bad.length) no('The workflow script names ' + bad.join(', ') + '; every agent() must run on "haiku".');
    // (2026-10-21: a workflow's agent() with no model inherits the orchestrator's, Opus: the subagent default in settings.json never reaches
    // it, and ten Opus agents ran before the user stopped them: "Haiku sub agents only! We ain't got that kinda usage!". So every agent() call
    // names Haiku, directly or through one wrapper that sets it: as many model: 'haiku' as there are agent( calls)
    const calls = (src.match(/\bagent\s*\(/g) || []).length, haiku = (src.match(/model\s*:\s*['"`][^'"`]*haiku[^'"`]*['"`]/gi) || []).length;
    if (calls > haiku) no('The workflow script has ' + calls + ' agent( call(s) but ' + haiku + ' model: "haiku". Workflow agents inherit the orchestrator\'s model (Opus) when model is left out; pass { model: \'haiku\' } on every agent() call, or route them all through one wrapper that sets it.');
  }
  process.exit(0);
});
