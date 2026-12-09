// Counterstance telemetry (js/telemetry.js): one row per page load, its 30 s windows, its hitches, its errors. Nothing about the request
// (no IP, no headers) is stored: only what the game sent. Rows older than 30 days go (crons.ts).
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const num = v.optional(v.union(v.number(), v.null()));
const str = v.optional(v.union(v.string(), v.null()));

export default defineSchema({
  sessions: defineTable({
    sid: v.string(), iid: v.string(), build: str, route: str, place: str, backend: str, tz: num, started: num,
    hardware: v.optional(v.any()), boot: v.optional(v.any()), end: str, // end: pagehide | hidden (still open, last seen hidden) | unclean (the next load found its marker)
    firstSeen: v.number(), lastSeen: v.number(), nWindows: v.number(), nHitches: v.number(), nErrors: v.number(), worstMs: v.number(), lastSeq: v.number(), nBatches: v.optional(v.number()), bytes: v.optional(v.number()),
  }).index('by_sid', ['sid']).index('by_iid', ['iid', 'lastSeen']).index('by_build', ['build', 'lastSeen']).index('by_lastSeen', ['lastSeen']),
  windows: defineTable({
    sid: v.string(), iid: v.string(), build: str, at: v.number(), i: v.number(), t: v.number(), place: str,
    frames: v.number(), ms: v.number(), avg: v.number(), p50: v.number(), p95: v.number(), p99: v.number(), max: v.number(),
    o34: v.number(), o50: v.number(), o100: v.number(), pipes: num, heapMB: num, render: str, dyn: num,
  }).index('by_sid', ['sid', 'i']).index('by_at', ['at']),
  hitches: defineTable({
    sid: v.string(), iid: v.string(), build: str, at: v.number(), i: v.number(), t: v.number(), place: str, ms: v.number(), cause: v.string(), tags: str,
  }).index('by_sid', ['sid', 'i']).index('by_build', ['build', 'at']).index('by_at', ['at']),
  errors: defineTable({
    sid: v.string(), iid: v.string(), build: str, at: v.number(), key: v.string(), kind: v.string(), msg: v.string(), where: str, stack: str,
    n: v.number(), first: num, place: str,
  }).index('by_sid', ['sid', 'key']).index('by_build', ['build', 'at']).index('by_at', ['at']),
});
