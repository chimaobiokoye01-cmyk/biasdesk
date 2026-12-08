// POST /api/visit  -> one row per visit: where it came from (?src= tag or referrer site)
export async function onRequestPost({ request, env }) {
  let d = {}; try { d = JSON.parse(await request.text()); } catch {}
  const host = (u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } })(d.ref || '');
  await env.DB.prepare('INSERT INTO visits (src,ref,path,country) VALUES (?,?,?,?)')
    .bind(String(d.src || '').slice(0, 60), host, String(d.path || '').slice(0, 80), request.cf?.country || '').run();
  return new Response(null, { status: 204 });
}
