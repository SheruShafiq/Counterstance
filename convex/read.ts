// Reading the telemetry (dev/tools/telemetry.mjs). Each query asks for the read token, the deployment's TELEMETRY_READ_TOKEN
// (npx convex env set TELEMETRY_READ_TOKEN <secret>): the reports stay the developer's, though the deployment's URL is in the game.
import { query } from './_generated/server';
import { v } from 'convex/values';

const gate = (token: string) => { const t = process.env.TELEMETRY_READ_TOKEN; if (!t || token !== t) throw new Error('telemetry: wrong or missing read token'); };
const brief = (s: any) => ({ sid: s.sid, iid: s.iid, build: s.build, route: s.route, place: s.place, backend: s.backend, gpu: s.hardware?.gpu ?? null, preset: s.hardware?.preset ?? null,
  firstSeen: s.firstSeen, lastSeen: s.lastSeen, end: s.end ?? null, ready: s.boot?.ready ?? null, stage: s.boot?.stage ?? null, windows: s.nWindows, hitches: s.nHitches, errors: s.nErrors, worstMs: s.worstMs });

export const latest = query({ args: { token: v.string(), limit: v.optional(v.number()) }, handler: async (ctx, a) => {
  gate(a.token); return (await ctx.db.query('sessions').withIndex('by_lastSeen').order('desc').take(Math.min(a.limit ?? 20, 200))).map(brief);
} });

export const session = query({ args: { token: v.string(), sid: v.string() }, handler: async (ctx, a) => {
  gate(a.token);
  let s = await ctx.db.query('sessions').withIndex('by_sid', (q) => q.eq('sid', a.sid)).unique();
  if (!s && a.sid.length < 16) s = (await ctx.db.query('sessions').withIndex('by_lastSeen').order('desc').take(500)).find((x) => x.sid.startsWith(a.sid)) ?? null; // (a prefix, as printed)
  if (!s) return null;
  const by = (t: 'windows' | 'hitches') => ctx.db.query(t).withIndex('by_sid', (q) => q.eq('sid', s!.sid)).take(500);
  return { session: s, windows: await by('windows'), hitches: await by('hitches'), errors: await ctx.db.query('errors').withIndex('by_sid', (q) => q.eq('sid', s!.sid)).take(100) };
} });

export const byInstall = query({ args: { token: v.string(), iid: v.string(), limit: v.optional(v.number()) }, handler: async (ctx, a) => {
  gate(a.token); return (await ctx.db.query('sessions').withIndex('by_iid', (q) => q.eq('iid', a.iid)).order('desc').take(Math.min(a.limit ?? 50, 200))).map(brief);
} });

export const hitchesByBuild = query({ args: { token: v.string(), build: v.string(), limit: v.optional(v.number()) }, handler: async (ctx, a) => {
  gate(a.token); return ctx.db.query('hitches').withIndex('by_build', (q) => q.eq('build', a.build)).order('desc').take(Math.min(a.limit ?? 200, 1000));
} });

export const errorsByBuild = query({ args: { token: v.string(), build: v.string(), limit: v.optional(v.number()) }, handler: async (ctx, a) => {
  gate(a.token); return ctx.db.query('errors').withIndex('by_build', (q) => q.eq('build', a.build)).order('desc').take(Math.min(a.limit ?? 200, 1000));
} });
