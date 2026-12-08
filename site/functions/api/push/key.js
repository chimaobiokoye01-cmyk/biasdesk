// GET /api/push/key -> the public half of the alert key (VAPID_PUBLIC_KEY), needed by browsers to subscribe.
export async function onRequestGet({ env }) {
  if (!env.VAPID_PUBLIC_KEY) return new Response('alerts not set up', { status: 503 });
  return Response.json({ key: env.VAPID_PUBLIC_KEY });
}
