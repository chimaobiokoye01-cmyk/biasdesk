// GET /api/actuals -> {key: actual}. The engine reads this, so a result you type in shows up after the next build.
// POST /api/actuals {key, actual} with Authorization: Bearer ADMIN_KEY
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT k, actual FROM actuals').all();
  return Response.json(Object.fromEntries(results.map(r => [r.k, r.actual])));
}
export async function onRequestPost({ request, env }) {
  if (request.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return new Response('no', { status: 401 });
  const d = await request.json();
  await env.DB.prepare('INSERT INTO actuals (k,actual) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET actual=excluded.actual, updated=datetime(\'now\')').bind(d.key, d.actual).run();
  return Response.json({ ok: true });
}
