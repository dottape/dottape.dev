// Service binding preserves the public URL and streams the original body to
// Hono. Never forward a caller-chosen origin or the private account surface.
export default {
  fetch(request, env) {
    const { origin, pathname } = new URL(request.url);
    if (origin !== 'https://api.dottape.dev' ||
        !(/^\/api\/(analytics|registry|finance)\//.test(pathname) || pathname === '/api/community/thread')) {
      return new Response(null, { status: 404, headers: { 'X-Robots-Tag': 'noindex' } });
    }
    return env.BACKEND.fetch(request);
  },
};
