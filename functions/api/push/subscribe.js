// POST: save or update a browser's alert subscription with its chosen markets. DELETE: remove it.
const ok = s => s && typeof s.endpoint === 'string' && s.endpoint.startsWith('https://') && s.keys && s.keys.p256dh && s.keys.auth;
export async function onRequestPost({ request, env }) {
  let d; try { d = await request.json(); } catch { return new Response('bad json', { status: 400 }); }
  if (!ok(d.sub)) return new Response('bad subscription', { status: 400 });
  const markets = (Array.isArray(d.markets) ? d.markets : []).filter(x => /^(C:)?[A-Z0-9]{2,8}$/.test(x)).slice(0, 30).join(',');
  await env.DB.prepare("INSERT INTO push_subs (endpoint, sub, markets) VALUES (?,?,?) ON CONFLICT(endpoint) DO UPDATE SET sub=excluded.sub, markets=excluded.markets, updated=datetime('now')")
    .bind(d.sub.endpoint, JSON.stringify(d.sub), markets).run();
  return Response.json({ ok: true });
}
export async function onRequestDelete({ request, env }) {
  let d = {}; try { d = await request.json(); } catch {}
  if (d.endpoint) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(d.endpoint).run();
  return Response.json({ ok: true });
}
