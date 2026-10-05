#!/usr/bin/env node
// Dev-only: code hidden inside a comment (AGENTS "things that have gone wrong": a comment placed on the same line as code
// swallowed the code after it). In this codebase's dense lines, `stmt; // why  next();` silently stops `next()` from running:
// level 3 lost two freezes, two camera kicks and its downward slam that way (vee.js, 2026-10-01 to 2026-10-05) and the
// fingerprint lost a switch. This finds comments that end in what looks like statements.
//   node dev/tools/comment-lint.mjs            the findings, one per line
//   node dev/tools/comment-lint.mjs --json     for dev/check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const dirs = ['js', 'dev', 'dev/scenarios', 'dev/lab', 'dev/tools'];
// a statement inside a comment: a call that ends a statement `x.y(...);`, an assignment `a = b;`, or `if (...) x`
const CODE = [/\b[A-Za-z_$][\w$]*(?:\.[\w$]+)+\([^()]*(?:\([^()]*\)[^()]*)*\);/, /\bif \([^)]*\) [\w$.]+\s*(?:=|\()/, /(?:^|;\s)(?:this|[A-Za-z_$][\w$]*)\.[\w$]+ = [^=;]+;/];
const out = [];
for (const d of dirs) for (const f of fs.readdirSync(path.join(ROOT, d))) {
  if (!/\.(m?js)$/.test(f) || f === 'comment-lint.mjs') continue;
  const lines = fs.readFileSync(path.join(ROOT, d, f), 'utf8').split('\n');
  lines.forEach((line, i) => {
    // the first // that isn't inside a string or a regex-ish literal (quotes counted before it) or a URL
    let q = null, at = -1;
    for (let k = 0; k < line.length - 1; k++) { const c = line[k];
      if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
      if (c === "'" || c === '"' || c === '`') { q = c; continue; }
      if (c === '/' && line[k + 1] === '/' && line[k - 1] !== ':' && line[k - 1] !== '\\') { at = k; break; } } // (not a URL, not an escaped slash in a regex)
    if (at < 0) return;
    const code = line.slice(0, at).trim(), comment = line.slice(at + 2);
    if (!code) return; // a whole-line comment can quote code on purpose; the trap is a comment after code
    if (CODE.some((re) => re.test(comment))) out.push({ file: `${d}/${f}`, line: i + 1, text: comment.trim().slice(0, 160) });
  });
}
if (process.argv.includes('--json')) console.log(JSON.stringify(out));
else { for (const o of out) console.log(`${o.file}:${o.line}  //${o.text}`); console.log(`${out.length} comment(s) that look like they swallowed code`); }
