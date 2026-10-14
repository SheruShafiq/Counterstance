#!/usr/bin/env node
// Multi-agent runs: Opus 5.5 orchestrates, every subagent is Haiku. A hard rule (AGENTS rule 13), the user, 2026-10-13: "Iam
// sick and and tired of mentioning to Claude that if he's gonna be multi agent, always use Haiku models as sub agents and Opus 5.5
// as orchestrator". settings.json makes Haiku the default (CLAUDE_CODE_SUBAGENT_MODEL); this PreToolUse hook refuses any call that
// would put something else under the orchestrator: an Agent call naming another model, a fork (forks always inherit the parent's
// model), a Workflow script that names another model. Exit 2 blocks the call and hands stderr back to the model.
'use strict';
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
    if (!src && inp.scriptPath) { try { src = require('fs').readFileSync(inp.scriptPath, 'utf8'); } catch (e) {} }
    const m = src.match(/model\s*:\s*['"`]([^'"`]+)['"`]/g) || [];
    const bad = m.filter(s => !/haiku/i.test(s));
    if (bad.length) no('The workflow script names ' + bad.join(', ') + '; every agent() must run on "haiku" (or leave model out: Haiku is the default).');
  }
  process.exit(0);
});
