// VIP request form -> saved in Cloudflare KV (binding: VIP). View: Cloudflare > Storage & Databases > KV > vip-requests (newest at the bottom).
export async function onRequestPost({ request, env }) {
  const ok = (m, s = 200) => new Response(JSON.stringify(m), { status: s, headers: { 'content-type': 'application/json' } });
  let d;
  try { d = await request.json(); } catch { return ok({ error: 'Bad request' }, 400); }
  if (d.website) return ok({ ok: true, go: '' }); // honeypot: bots fill hidden field
  const clean = (v, n) => String(v || '').trim().slice(0, n);
  const name = clean(d.name, 80), phone = clean(d.phone, 30).replace(/[\s-]/g, ''), cid = clean(d.cid, 60).replace(/\s/g, '');
  if (!/^\d{7}$/.test(cid)) return ok({ error: 'Your User ID should be 7 digits. Check it in PrimeXBT.' }, 400);
  if (!name || !/^\+?\d{7,15}$/.test(phone)) return ok({ error: 'Check your name and WhatsApp number.' }, 400);
  if (!env.VIP) return ok({ error: 'Form not connected yet. Try again later.' }, 503);
  const at = new Date(Date.now() + 3600e3).toISOString().slice(0, 16).replace('T', ' '); // Lagos time
  // the key itself holds everything, so the KV list in Cloudflare reads like a table
  // the value repeats it as lines, so tapping a key in Cloudflare shows the full details
  await env.VIP.put(`${at} | ${cid} | ${phone} | ${name}`, `Name: ${name}\nWhatsApp: ${phone}\nPrimeXBT User ID: ${cid}\nRequested: ${at} (Lagos)`);
  // VIP_LINK is set in Cloudflare (Pages > Settings > Variables), never in this public code
  return ok({ ok: true, go: env.VIP_LINK || '' });
}
