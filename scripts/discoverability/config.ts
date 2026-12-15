import { parseArgs } from 'node:util';

export const canonical = 'https://dottape.dev';
export const draft = '/spec/v0.2/';
export const draftMarkdown = '/markdown' + draft.slice(0, -1) + '.md';
export const userAgent = 'DotTapeSiteCheck/1.0 (+https://dottape.dev/)';
export const simulations = ['Googlebot', 'bingbot', 'OAI-SearchBot', 'GPTBot', 'ChatGPT-User', 'ClaudeBot', 'PerplexityBot'];
// Policy names also include product tokens that never issue HTTP requests.
export const policyTokens = ['*', ...simulations, 'Claude-SearchBot', 'Claude-User', 'Perplexity-User',
  'Applebot', 'Applebot-Extended', 'Google-Extended', 'DuckAssistBot', 'CCBot', 'Meta-ExternalAgent', 'Meta-ExternalFetcher'];
export const sample = ['/', draft, '/glossary/', '/examples/', '/it' + draft, '/fr' + draft, '/es' + draft,
  '/ph/', '/it/ph/', '/fr/ph/', '/es/ph/'];
export type Config = ReturnType<typeof configure>;

export function configure(args: string[]) {
  const { values } = parseArgs({ args, options: {
    mode: { type: 'string', default: 'local' },
    'base-url': { type: 'string' },
    output: { type: 'string', default: 'output/discoverability' },
    all: { type: 'boolean' },
  } });
  const mode = values.mode;
  if (mode !== 'local' && mode !== 'preview' && mode !== 'production') throw Error('Invalid mode');
  if (mode === 'preview' && !values['base-url']) throw Error('Preview requires --base-url');
  const url = new URL(values['base-url'] ?? (mode === 'local' ? 'http://127.0.0.1:8793' : canonical));
  if (url.href !== url.origin + '/' || !['http:', 'https:'].includes(url.protocol)) {
    throw Error('Supply an HTTP(S) origin without credentials, path, query or fragment');
  }
  if (mode === 'production' && url.origin !== canonical) throw Error('Production must use ' + canonical);
  if (mode === 'preview' && (url.protocol !== 'https:' || url.origin === canonical)) throw Error('Expected a separate HTTPS preview');
  if (mode === 'local' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw Error('Expected a loopback host');
  return {
    mode, origin: url.origin, output: values.output,
    all: mode === 'local' || !!values.all,
    interval: mode === 'local' ? 25 : 500,
    timeout: 8000,
  } as const;
}
