const methods = ['get', 'head', 'post', 'options', 'put', 'patch', 'delete'];
const host = 'https://api.dottape.dev';

// Do not derive the request host from a document, hash, or form input.
export function readURL(method, path, values) {
  if (!['GET', 'HEAD'].includes(method) || !/^\/api\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path)) {
    throw new Error('Unsupported request');
  }
  const query = new URLSearchParams();
  for (const [name, value] of values) if (value !== '') query.set(name, value);
  const suffix = query.size ? '?' + query : '';
  return { proxy: '/_play/' + path.slice(5) + suffix, external: host + path + suffix };
}

export function sample(method, path, values) {
  const { external } = readURL(method, path, values);
  return 'curl ' + (method === 'HEAD' ? '-I' : '-i') + " '" + external + "'";
}

// Display inert HTTP examples for reporting endpoints. No valid signatures or user data.
const emptyDigest = '0'.repeat(64);
const examples = {
  recordPlay: { archive: emptyDigest, side: 'A', position: 1 },
  recordDelivery: { archive: emptyDigest, origin: 'https://node.example', time: 0, nonce: emptyDigest, signature: emptyDigest },
  recordEvent: { schemaVersion: 1, product: 'studio', platform: 'web', distribution: 'web', event: 'tape_export_succeeded' },
};

export function operations(spec) {
  const resolve = value => value?.$ref?.startsWith('#/')
    ? value.$ref.slice(2).split('/').reduce((node, key) => node[key], spec) : value;
  return Object.entries(spec.paths).flatMap(([path, item]) =>
    methods.filter(key => item[key]).map(key => {
      const operation = item[key];
      const id = operation.operationId;
      const method = key.toUpperCase();
      const read = path.startsWith('/api/') && !operation.security?.length && (key === 'get' || key === 'head');
      const credential = operation.security?.some(rule => rule.AccountOAuth) ? 'ACCESS_TOKEN'
        : operation.security?.some(rule => rule.AppKey) ? 'DOTTAPE_API_KEY' : null;
      const reference = credential ? 'curl -H "Authorization: Bearer $' + credential + '" ' + host + path : null;
      const params = [...(item.parameters ?? []), ...(operation.parameters ?? [])].map(resolve);
      const body = resolve(operation.requestBody)?.content?.['application/json'];
      const example = body?.example ?? body?.schema?.example ?? examples[id];
      const responses = Object.entries(operation.responses).map(([status, value]) => {
        const response = resolve(value);
        return {
          status, description: response.description,
          media: Object.entries(response.content ?? {}).map(([type, media]) => ({ type, schema: resolve(media.schema) })),
        };
      });
      return { id, path, method, read, reference, params, responses, tag: operation.tags?.[0] ?? 'API',
        title: operation.summary ?? responses[0]?.description ?? id,
        body: resolve(body?.schema), example };
    }));
}
