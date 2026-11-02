'use strict';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { advance, messages, startWatch } from './mailbox-watch.mjs';

const mail = (id, outcome = 'request', needs = 'Review the comparison', body = 'Evidence is ready.') =>
  `## HQ-2026-11-02-${id} — Test\n\nDate: 2026-11-02\nFrom: HQ\nOutcome: ${outcome}\nNeeds: ${needs}\n\n${body}\n`;

test('baseline, whitespace, receipts, changed requests and completed work', () => {
  const first = mail('001'), baseline = advance({}, first, true);
  assert.equal(baseline.alerts.length, 0);
  assert.equal(messages(first).length, 1);
  assert.equal(advance(baseline.seen, first.replaceAll('\n', '\r\n').replace('Evidence is', 'Evidence   is')).alerts.length, 0);
  const receipt = first + mail('002', 'received', 'no reply needed for this receipt');
  const received = advance(baseline.seen, receipt); assert.equal(received.alerts.length, 0);
  const request = advance(received.seen, receipt + mail('003', 'received, and a request'));
  assert.deepEqual(request.alerts.map((m) => m.id), ['HQ-2026-11-02-003']);
  assert.equal(advance(request.seen, receipt + mail('003', 'received, and a request', 'Use the new evidence')).alerts.length, 1);
  assert.equal(advance(request.seen, mail('004', 'completed', 'no reply needed')).alerts.length, 1);
  assert.equal(advance(request.seen, '## HQ-2026-11-02-005 — Partial\nOutcome: request\n').alerts.length, 0);
  assert.equal(advance(request.seen, first).alerts.length, 0);
});

test('real file events, atomic replacement, restart deduplication and singleton', async () => {
  const dir = fs.mkdtempSync(path.resolve('dev/shots/mailbox-watch-test-'));
  const inbox = path.join(dir, 'to-codex.md'), state = path.join(dir, 'state'), alerts = [];
  let watcher;
  const waitFor = async (predicate) => {
    const until = Date.now() + 5000;
    while (!predicate() && Date.now() < until) await new Promise((r) => setTimeout(r, 100));
    assert.ok(predicate(), 'Expected file notification within five seconds');
  };
  try {
    fs.writeFileSync(inbox, mail('001'));
    watcher = startWatch({ inbox, dir: state, alert: (...args) => alerts.push(args) });
    assert.throws(() => startWatch({ inbox, dir: state, alert: () => {} }), /already running/);
    fs.writeFileSync(inbox, mail('001') + mail('002'));
    await waitFor(() => alerts.length === 1);
    watcher.check(); watcher.check(); assert.equal(alerts.length, 1);
    watcher.stop();
    watcher = startWatch({ inbox, dir: state, alert: (...args) => alerts.push(args) });
    assert.equal(alerts.length, 1);
    fs.writeFileSync(inbox + '.new', mail('001') + mail('002') + mail('003', 'received', 'no reply needed'));
    fs.renameSync(inbox + '.new', inbox);
    await waitFor(() => fs.readFileSync(path.join(state, 'state.json'), 'utf8').includes('HQ-2026-11-02-003'));
    assert.equal(alerts.length, 1);
    fs.writeFileSync(inbox, mail('002', 'request', 'Changed direction'));
    await waitFor(() => alerts.length === 2);
    assert.equal(fs.readFileSync(path.join(state, 'events.jsonl'), 'utf8').trim().split('\n').length, 2);
  } finally {
    watcher?.stop();
    // Test artifacts stay under dev/shots; no recursive deletion needed.
  }
});
