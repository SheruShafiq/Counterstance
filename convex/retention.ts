// The 30-day retention (crons.ts).
import { internalMutation } from './_generated/server';
import { internal } from './_generated/api';

export const DAYS = 30;
export const sweep = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cut = Date.now() - DAYS * 86400e3; let left = 500, gone = 0;
    for (const t of ['windows', 'hitches', 'errors'] as const) {
      const rows = await ctx.db.query(t).withIndex('by_at', (q) => q.lt('at', cut)).take(left);
      for (const r of rows) await ctx.db.delete(r._id); gone += rows.length; left -= rows.length; if (!left) break;
    }
    if (left) { const rows = await ctx.db.query('sessions').withIndex('by_lastSeen', (q) => q.lt('lastSeen', cut)).take(left); for (const r of rows) await ctx.db.delete(r._id); gone += rows.length; left -= rows.length; }
    if (!left) await ctx.scheduler.runAfter(0, internal.retention.sweep, {});
    return gone;
  },
});
