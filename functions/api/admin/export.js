export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get('key');
  if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return new Response('no', { status: 401 });
  const { results } = await env.DB.prepare('SELECT email,name,markets,consent,src,ref,created FROM signups ORDER BY created DESC').all();
  const csv = ['email,name,markets,promo_consent,source,referrer,joined', ...results.map(r => [r.email, r.name, r.markets, r.consent, r.src, r.ref, r.created].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="signups.csv"' } });
}
