#!/usr/bin/env node
// The git door: in the shared checkout, every commit and push goes through node dev/tools/safe-commit.mjs, every restore through
// resync.mjs (AGENTS §4.7, rule 15). The user, 2026-10-15, after a morning in which three sessions pushed past the door and left
// local main behind origin, every later commit refused, a day's work stranded on disk: "I really dont wanna deal with this again,
// how can we prevent this?" Prose lost three times that morning; this PreToolUse hook refuses the git commands themselves.
// Refused in this repo, from a session's shell: push, commit, commit-tree, add, rm, mv, reset, checkout, restore, switch, merge, rebase,
// pull, stash, clean, cherry-pick, revert, am, apply, update-ref, symbolic-ref, tag -a/-d, branch (except listing), worktree (except
// list and prune), lfs prune/migrate/uninstall/dedup. Allowed: everything that only reads (status, log, diff, show, fetch, ls-files,
// rev-parse, hash-object, lfs pull...), git in another repository (-C <path> outside this one), and the tools themselves
// (node dev/tools/...), whose own git calls never pass through here. Exit 2 blocks the call and hands stderr to the model.
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BLOCK = new Set(['push', 'commit', 'commit-tree', 'add', 'rm', 'mv', 'reset', 'checkout', 'restore', 'switch', 'merge', 'rebase', 'pull', 'stash', 'clean', 'cherry-pick', 'revert', 'am', 'apply', 'update-ref', 'symbolic-ref', 'filter-branch', 'replace', 'notes']);
const LIST = /^(-[rav]+|-vv|--list|--all|--remotes|--verbose|--show-current|--contains|--merged|--no-merged|--format=.*|--sort=.*|--column|--no-column)$/;
let raw = '';
process.stdin.on('data', (d) => raw += d).on('end', () => {
  let ev; try { ev = JSON.parse(raw); } catch (e) { process.exit(0); }
  if (ev.tool_name !== 'Bash') process.exit(0);
  let cmd = String((ev.tool_input || {}).command || '');
  // Words inside heredoc bodies, quotes and comments are text, not commands (a commit message saying "git push" is fine).
  cmd = cmd.replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2(?=\s*$|\n)/gm, ' ').replace(/'[^']*'/g, "''").replace(/"[^"]*"/g, '""').replace(/(^|\s)#[^\n]*/g, '$1');
  const hits = [];
  for (const seg of cmd.split(/&&|\|\||[;|\n]|\$\(|`/)) {
    let t = seg.trim().split(/\s+/).filter(Boolean);
    const via = t.findIndex((x, k) => x === 'xargs' || ((x === '-exec' || x === '-execdir') && t[0] === 'find')); // (git reached through xargs or find -exec)
    if (via >= 0) { t = t.slice(via + 1); let k = 0; while (k < t.length && (t[k].startsWith('-') || t[k] === '{}')) { if (/^-(I|n|P|L|s|d)$/.test(t[k])) k++; k++; } t = t.slice(k); }
    let i = 0;
    while (i < t.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t[i]) || /^(sudo|time|command|env|nice|caffeinate|exec|-n|-i|-\d+|\d+)$/.test(t[i]))) i++;
    if (t[i] !== 'git') continue;
    let elsewhere = false; i++;
    while (i < t.length && t[i].startsWith('-')) {
      if (t[i] === '-C' || t[i] === '--git-dir' || t[i] === '--work-tree') { const p = (t[i + 1] || '').replace(/^~/, process.env.HOME || '~'); if (p && !path.resolve(ROOT, p).startsWith(ROOT)) elsewhere = true; i += 2; continue; }
      if (t[i] === '-c') { i += 2; continue; }
      i++;
    }
    if (elsewhere) continue;
    const sub = t[i] || '', rest = t.slice(i + 1);
    if (BLOCK.has(sub)) hits.push(sub);
    else if (sub === 'branch' && rest.some((a) => !LIST.test(a) && !/^(['"]+|[-\w\/*.]+)$/.test(a) || /^(-[dDmMcCfu]|--delete|--move|--copy|--force|--set-upstream-to.*|--unset-upstream|--edit-description)$/.test(a))) hits.push('branch (making, deleting or moving one)');
    else if (sub === 'worktree' && !/^(list|prune)$/.test(rest[0] || '')) hits.push('worktree ' + (rest[0] || ''));
    else if (sub === 'tag' && rest.some((a) => /^(-[adfm]|--delete|--annotate|--force|--message)$/.test(a))) hits.push('tag (making or deleting one)');
    else if (sub === 'lfs' && /^(prune|migrate|uninstall|dedup)$/.test(rest[0] || '')) hits.push('lfs ' + rest[0]);
  }
  if (!hits.length) process.exit(0);
  process.stderr.write(`Blocked by the repo's git door (AGENTS §4.7, rule 15): \`git ${hits[0]}\` in the shared checkout. Every session on this Mac works in this one folder; the only commit and push is \`node dev/tools/safe-commit.mjs --msg <file> [--check] --push <paths>\` (it resyncs with origin first, builds the commit in a private index from exactly the paths named, refuses if someone else committed one of them, and pushes). A file to bring back from a commit: \`node dev/tools/resync.mjs\`. Nothing is staged in the shared index, no branch or worktree is made (the user, 2026-10-15: "don't like working in worktrees"). If you believe this is a genuine exception, say so to the user and let them run it.\n`);
  process.exit(2);
});
