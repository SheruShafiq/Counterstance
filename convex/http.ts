// POST /ingest: js/telemetry.js's batches (a plain-text JSON body, so the browser sends it without a preflight from the game's
// cross-origin-isolated page). Size (32 KB), version and shape are checked, then one mutation writes it. Nothing about the request
// itself (address, headers) is read or kept. One session is capped (ingest.ts: batches and bytes), so a broken client can't eat the free plan.
import { httpRouter } from 'convex/server';
import { httpAction } from './_generated/server';
import { internal } from './_generated/api';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Cross-Origin-Resource-Policy': 'cross-origin' };
const MAX = 32 * 1024;
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const ingest = httpAction(async (ctx, req) => {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX) return answer(413, { error: 'too large' });
  const text = await req.text();
  if (text.length > MAX) return answer(413, { error: 'too large' });
  let b: any; try { b = JSON.parse(text); } catch { return answer(400, { error: 'not JSON' }); }
  if (!b || typeof b !== 'object' || b.v !== 1) return answer(400, { error: 'schema version' });
  if (!Array.isArray(b.windows) || !Array.isArray(b.hitches) || !Array.isArray(b.errors) || b.windows.length > 120 || b.hitches.length > 50 || b.errors.length > 20) return answer(400, { error: 'shape' });
  if (typeof b.sid !== 'string' || typeof b.iid !== 'string' || b.sid.length > 64 || b.iid.length > 64) return answer(400, { error: 'ids' });
  const pick = (o: any, keys: string[]) => Object.fromEntries(keys.filter((k) => o && o[k] !== undefined).map((k) => [k, o[k]])); // (only the known fields reach the mutation's validator)
  const args = {
    bytes: text.length,
    ...pick(b, ['v', 'sid', 'iid', 'seq', 'at', 'why', 'place', 'end', 'boot', 'hardware']),
    windows: b.windows.map((w: any) => pick(w, ['i', 't', 'place', 'frames', 'ms', 'avg', 'p50', 'p95', 'p99', 'max', 'o34', 'o50', 'o100', 'pipes', 'heapMB', 'render', 'dyn'])),
    hitches: b.hitches.map((h: any) => pick(h, ['i', 't', 'place', 'ms', 'cause', 'tags'])),
    errors: b.errors.map((e: any) => pick(e, ['kind', 'msg', 'at', 'stack', 'n', 'first', 'last', 'place'])),
    ...(b.session ? { session: { ...pick(b.session, ['sid', 'iid', 'build', 'route', 'place', 'backend', 'tz', 'started']), ...(b.session.prev ? { prev: pick(b.session.prev, ['sid', 'seen', 'place', 'stage']) } : {}) } } : {}),
  };
  try { const r = await ctx.runMutation(internal.ingest.write, args as any); return r.capped ? answer(429, { error: 'session cap' }) : answer(200, { ok: true, ...r }); }
  catch (e: any) { return answer(400, { error: 'shape', detail: String(e && e.message || e).slice(0, 300) }); }
});

const http = httpRouter();
http.route({ path: '/ingest', method: 'POST', handler: ingest });
http.route({ path: '/ingest', method: 'OPTIONS', handler: httpAction(async () => new Response(null, { status: 204, headers: CORS })) });
export default http;
