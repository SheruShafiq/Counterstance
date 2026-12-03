// The repo's house rules, checked (dev/check.mjs "repo rules", and the pre-commit hook): the data is repo-rules.json.
//   node dev/tools/repo-rules.mjs            URL flags and docs, over the whole tree
//   node dev/tools/repo-rules.mjs --staged   the same, plus the fenced files in what is about to be committed (the hook)
//   node dev/tools/repo-rules.mjs --install  puts the hook in .git/hooks (npm install does it too)
// Past a refusal, when the user asked for exactly that: CS_UNFENCE=1 git commit ...
import './hide-windows.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const RULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'dev', 'tools', 'repo-rules.json'), 'utf8'));
const git = (...a) => execFileSync('git', ['-c', 'core.quotepath=off', ...a], { cwd: ROOT, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }).toString();

// Every URL flag a script reads: /[?&]name/, /[?&](a=1|b)/, new URLSearchParams(location.search).get('name'), agentWants('name')
export const flagsIn = (src) => {
  const out = new Set(), add = (s) => { const n = (s.match(/^[A-Za-z][\w-]*/) || [])[0]; if (n) out.add(n); };
  for (const m of src.matchAll(/\[\?&\](?:\(([^)]*)\)|([\w-]+))/g)) (m[1] || m[2]).replace('?:', '').split('|').forEach(add);
  for (const m of src.matchAll(/URLSearchParams\(location\.search\)\.(?:get|has)\(['"]([\w-]+)['"]/g)) add(m[1]);
  for (const m of src.matchAll(/agentWants\(['"]([\w-]+)['"]/g)) add(m[1]);
  return out;
};
export const newFlags = (files) => files.flatMap(([f, src]) => [...flagsIn(src)].filter((n) => !RULES.flags.includes(n)).map((n) => `${f}: ?${n}`));
export const strayDocs = (files) => files.filter((f) => /\.(md|mdc|mdx)$/i.test(f) && !RULES.docs.some((d) => d.endsWith('/') ? f.startsWith(d) : f === d));
export const fenced = (files) => files.filter((f) => RULES.fence.includes(f));

const scripts = () => ['index.html', ...fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).map((f) => 'js/' + String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.js'))].map((f) => [f, fs.readFileSync(path.join(ROOT, f), 'utf8')]);
export const problems = (staged) => {
  const bad = [], lines = (s) => s.split('\n').filter(Boolean);
  const paths = staged ? lines(git('diff', '--cached', '--name-only', '--no-renames')) : [];
  const kept = staged ? lines(git('diff', '--cached', '--name-only', '--no-renames', '--diff-filter=AM')) : null;
  for (const f of fenced(paths)) bad.push(`${f} is fenced: another track's unfinished work (unstage it: git restore --staged ${f})`);
  const js = staged ? kept.filter((f) => f === 'index.html' || /^js\/.*\.js$/.test(f)).map((f) => [f, git('show', ':' + f)]) : scripts();
  for (const x of newFlags(js)) bad.push(`${x} is a new URL flag (use a Setting or Variant.defs)`);
  for (const f of strayDocs(staged ? lines(git('diff', '--cached', '--name-only', '--no-renames', '--diff-filter=A')) : lines(git('ls-files', '*.md', '*.mdc', '*.mdx')).filter((f) => fs.existsSync(path.join(ROOT, f))))) bad.push(`${f} is a new doc (report in chat; enforce in code)`);
  return bad;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--install')) {
    let dir; try { dir = git('rev-parse', '--path-format=absolute', '--git-path', 'hooks').trim(); } catch (e) { process.exit(0); } // (not a checkout: nothing to guard)
    const to = path.join(dir, 'pre-commit'), hook = '#!/bin/sh\n# repo-rules (dev/tools/repo-rules.mjs --install)\n[ -f dev/tools/repo-rules.mjs ] || exit 0\nexec node dev/tools/repo-rules.mjs --staged\n';
    if (fs.existsSync(to) && !fs.readFileSync(to, 'utf8').includes('# repo-rules')) { console.error(`${to} exists and isn't ours: left alone`); process.exit(0); }
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(to, hook, { mode: 0o755 }); console.log('pre-commit hook in place'); process.exit(0);
  }
  if (process.env.CS_UNFENCE) process.exit(0);
  const bad = problems(process.argv.includes('--staged'));
  if (bad.length) { console.error('repo rules (dev/tools/repo-rules.json):\n  ' + bad.join('\n  ')); process.exit(1); }
}
