const api = 'https://api.dottape.dev';

export async function play(request, env, upstream = fetch) {
  const { pathname, search, searchParams, origin } = new URL(request.url);
  const path = '/api/' + pathname.slice('/_play/'.length);
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status: 405});
  if (!/^\/api\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path) || search.length > 2048)
    return new Response(null, {status: 400});
  const contract = await env.ASSETS.fetch(new Request(origin + '/openapi.json'));
  if (!contract.ok) return new Response(null, {status: 503});
  const operation = (await contract.json()).paths[path]?.[request.method.toLowerCase()];
  if (!operation) return new Response(null, {status: 404});
  const allowed = new Set(operation.parameters?.filter(p => p.in === 'query').map(p => p.name));
  for (const key of searchParams.keys()) {
    if (!allowed.has(key) || searchParams.getAll(key).length !== 1) return new Response(null, {status: 400});
  }
  return publicRead(path + search, request.method, upstream);
}

export async function publicRead(path, method, upstream = fetch) {
  const response = await upstream(api + path, {
    method, redirect: 'manual', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000),
  });
  if (response.status >= 300 && response.status < 400) return new Response(null, {status: 502});
  return new Response(response.body, {
    status: response.status, headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
