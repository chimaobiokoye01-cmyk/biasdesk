// Used only by the scheduled sender (Authorization: Bearer ADMIN_KEY).
// POST {action:'claim', keys:[...]}  -> keys not sent before (and marks them sent), so nobody gets the same alert twice
// POST {action:'subs'}               -> all subscriptions
// POST {action:'remove', endpoints:[...]} -> drop dead subscriptions
export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || request.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return new Response('no', { status: 401 });
  const d = await request.json();
  if (d.action === 'claim') {
    const fresh = [];
    for (const k of (d.keys || []).slice(0, 50)) {
      const r = await env.DB.prepare('INSERT OR IGNORE INTO push_sent (k) VALUES (?)').bind(String(k)).run();
      if (r.meta && r.meta.changes) fresh.push(k);
    }
    await env.DB.prepare("DELETE FROM push_sent WHERE created < datetime('now','-21 days')").run();
    return Response.json({ fresh });
  }
  if (d.action === 'subs') {
    const { results } = await env.DB.prepare('SELECT endpoint, sub, markets FROM push_subs').all();
    return Response.json({ subs: results.map(r => ({ endpoint: r.endpoint, sub: JSON.parse(r.sub), markets: r.markets ? r.markets.split(',') : [] })) });
  }
  if (d.action === 'remove') {
    for (const e of (d.endpoints || []).slice(0, 500)) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(e).run();
    return Response.json({ ok: true });
  }
  return new Response('unknown action', { status: 400 });
}
