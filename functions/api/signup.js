// POST /api/signup  -> stores the email in D1 and adds it to Brevo (if BREVO_API_KEY + BREVO_LIST_ID are set)
export async function onRequestPost({ request, env }) {
  let d; try { d = await request.json(); } catch { return new Response('bad json', { status: 400 }); }
  const email = String(d.email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return new Response('bad email', { status: 400 });
  const host = (u => { try { return new URL(u).hostname; } catch { return ''; } })(d.ref || '');
  await env.DB.prepare('INSERT INTO signups (email,name,markets,consent,src,ref) VALUES (?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET consent=excluded.consent, markets=excluded.markets')
    .bind(email, String(d.name || '').slice(0, 80), (d.markets || []).join(','), d.consent ? 1 : 0, String(d.src || '').slice(0, 60), host).run();
  if (env.BREVO_API_KEY && env.BREVO_LIST_ID) {
    await fetch('https://api.brevo.com/v3/contacts', { method: 'POST', headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, attributes: { FIRSTNAME: d.name || '', MARKETS: (d.markets || []).join(','), PROMO_OPTIN: !!d.consent }, listIds: [Number(env.BREVO_LIST_ID)], updateEnabled: true }) }).catch(() => {});
  }
  return Response.json({ ok: true });
}
