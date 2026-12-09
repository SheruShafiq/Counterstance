// One batch from js/telemetry.js, written in one mutation (http.ts checks its size and version first). Windows and hitches carry their
// index in the session, so a batch sent twice writes nothing twice; an error is counted up in place. One session takes at most CAP_BATCHES
// batches and CAP_BYTES bytes (a 30 s batch: 200 batches is over 1.5 hours of play), then the endpoint answers 429 and the client backs off.
export const CAP_BATCHES = 200, CAP_BYTES = 2 * 1024 * 1024;
import { internalMutation } from './_generated/server';
import { v } from 'convex/values';

const num = v.optional(v.union(v.number(), v.null()));
const str = v.optional(v.union(v.string(), v.null()));
export const windowV = v.object({ i: v.number(), t: v.number(), place: str, frames: v.number(), ms: v.number(), avg: v.number(), p50: v.number(), p95: v.number(), p99: v.number(), max: v.number(), o34: v.number(), o50: v.number(), o100: v.number(), pipes: num, heapMB: num, render: str, dyn: num });
export const hitchV = v.object({ i: v.number(), t: v.number(), place: str, ms: v.number(), cause: v.string(), tags: str });
export const errorV = v.object({ kind: v.string(), msg: v.string(), at: str, stack: str, n: v.number(), first: num, last: num, place: str });
export const sessionV = v.object({ sid: v.string(), iid: v.string(), build: str, route: str, place: str, backend: str, tz: num, started: num,
  prev: v.optional(v.object({ sid: v.string(), seen: num, place: str, stage: str })) });
export const batchV = {
  bytes: v.number(), v: v.literal(1), sid: v.string(), iid: v.string(), seq: v.number(), at: v.number(), why: v.string(), place: str, end: str, boot: v.optional(v.any()),
  windows: v.array(windowV), hitches: v.array(hitchV), errors: v.array(errorV), session: v.optional(sessionV), hardware: v.optional(v.any()),
};

export const write = internalMutation({
  args: batchV,
  handler: async (ctx, b) => {
    const now = Date.now();
    let s = await ctx.db.query('sessions').withIndex('by_sid', (q) => q.eq('sid', b.sid)).unique();
    if (!s) {
      const id = await ctx.db.insert('sessions', { sid: b.sid, iid: b.iid, build: b.session?.build ?? null, route: b.session?.route ?? null, place: b.place ?? null, backend: b.session?.backend ?? null,
        tz: b.session?.tz ?? null, started: b.session?.started ?? null, firstSeen: now, lastSeen: now, nWindows: 0, nHitches: 0, nErrors: 0, worstMs: 0, lastSeq: -1 });
      s = (await ctx.db.get(id))!;
    }
    if ((s.nBatches ?? 0) >= CAP_BATCHES || (s.bytes ?? 0) + b.bytes > CAP_BYTES) return { capped: true, windows: 0, hitches: 0, errors: 0 };
    const build = b.session?.build ?? s.build ?? null;
    // the load before on this install never said goodbye: it ended uncleanly (a crash, a killed tab, a lost device)
    const prev = b.session?.prev;
    if (prev && prev.sid !== b.sid) { const p = await ctx.db.query('sessions').withIndex('by_sid', (q) => q.eq('sid', prev.sid)).unique(); if (p && p.iid === b.iid && p.end !== 'pagehide') await ctx.db.patch(p._id, { end: 'unclean' }); }
    let nW = 0, nH = 0, nE = 0, worst = s.worstMs;
    for (const w of b.windows) {
      if (await ctx.db.query('windows').withIndex('by_sid', (q) => q.eq('sid', b.sid).eq('i', w.i)).first()) continue;
      await ctx.db.insert('windows', { ...w, sid: b.sid, iid: b.iid, build, at: now }); nW++; worst = Math.max(worst, w.max);
    }
    for (const h of b.hitches) {
      if (await ctx.db.query('hitches').withIndex('by_sid', (q) => q.eq('sid', b.sid).eq('i', h.i)).first()) continue;
      await ctx.db.insert('hitches', { ...h, sid: b.sid, iid: b.iid, build, at: now }); nH++; worst = Math.max(worst, h.ms);
    }
    for (const e of b.errors) {
      const key = (e.kind + '|' + e.msg + '|' + (e.at ?? '')).slice(0, 600), old = await ctx.db.query('errors').withIndex('by_sid', (q) => q.eq('sid', b.sid).eq('key', key)).first();
      if (old) { if (e.n !== old.n) await ctx.db.patch(old._id, { n: e.n, at: now }); continue; }
      await ctx.db.insert('errors', { sid: b.sid, iid: b.iid, build, at: now, key, kind: e.kind, msg: e.msg, where: e.at ?? null, stack: e.stack ?? null, n: e.n, first: e.first ?? null, place: e.place ?? null }); nE++;
    }
    const patch: Record<string, unknown> = { lastSeen: now, nWindows: s.nWindows + nW, nHitches: s.nHitches + nH, nErrors: s.nErrors + nE, worstMs: worst, lastSeq: Math.max(s.lastSeq, b.seq), nBatches: (s.nBatches ?? 0) + 1, bytes: (s.bytes ?? 0) + b.bytes };
    if (b.place != null) patch.place = b.place;
    if (b.boot != null) patch.boot = b.boot;
    if (b.end) patch.end = b.end; else if (s.end === 'hidden') patch.end = null; // (seen again after hiding: still open)
    if (b.hardware != null) patch.hardware = b.hardware;
    if (b.session) Object.assign(patch, { build: b.session.build ?? null, route: b.session.route ?? null, backend: b.session.backend ?? null, tz: b.session.tz ?? null, started: b.session.started ?? null });
    await ctx.db.patch(s._id, patch);
    return { capped: false, windows: nW, hitches: nH, errors: nE };
  },
});
