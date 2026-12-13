// Old address agentboo.app -> tradewithdera.com (Bias Desk now lives at /news/)
export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  const h = url.hostname;
  if ((h === 'agentboo.app' || h === 'www.agentboo.app') && !url.pathname.startsWith('/api/')) {
    const path = url.pathname === '/' ? '/news/' : url.pathname;
    return Response.redirect('https://tradewithdera.com' + path + url.search, 301);
  }
  if (h === 'www.tradewithdera.com') return Response.redirect('https://tradewithdera.com' + url.pathname + url.search, 301);
  return next();
}
