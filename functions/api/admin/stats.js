export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_KEY || request.headers.get('Authorization') !== 'Bearer ' + env.ADMIN_KEY) return new Response('no', { status: 401 });
  const q = async (sql) => (await env.DB.prepare(sql).all()).results;
  const one = async (sql) => Object.values((await q(sql))[0] || { n: 0 })[0];
  return Response.json({
    visits7: await one("SELECT COUNT(*) n FROM visits WHERE created > datetime('now','-7 days')"),
    signups: await one('SELECT COUNT(*) n FROM signups'),
    consent: await one('SELECT COUNT(*) n FROM signups WHERE consent=1'),
    alerts: await one('SELECT COUNT(*) n FROM push_subs'),
    bySource: await q("SELECT COALESCE(NULLIF(src,''),NULLIF(ref,''),'') k, COUNT(*) n FROM visits WHERE created > datetime('now','-30 days') GROUP BY k ORDER BY n DESC LIMIT 25"),
    signupsBySource: await q("SELECT COALESCE(NULLIF(src,''),NULLIF(ref,''),'') k, COUNT(*) n FROM signups GROUP BY k ORDER BY n DESC LIMIT 25"),
    byRef: await q("SELECT ref k, COUNT(*) n FROM visits WHERE ref<>'' AND created > datetime('now','-30 days') GROUP BY ref ORDER BY n DESC LIMIT 15"),
  });
}
