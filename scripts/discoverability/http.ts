import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { userAgent, type Config } from './config.ts';

const headerNames = ['content-type', 'content-length', 'content-encoding', 'cache-control', 'vary',
  'content-signal', 'x-robots-tag', 'cf-ray', 'cf-cache-status', 'cf-mitigated', 'retry-after'];
const redirects = [301, 302, 303, 307, 308];
const maxBytes = 2 * 1024 * 1024;

export function digest(body: Uint8Array | string) {
  return createHash('sha256').update(body).digest('hex');
}

export function challenge(headers: Headers, text: string) {
  // A background JS detection snippet alone is not an interstitial.
  return headers.get('cf-mitigated') === 'challenge' ||
    /<title[^>]*>\s*(?:Just a moment\.{3}|Attention Required! \| Cloudflare)|<form[^>]+id=["']challenge-form/i.test(text);
}

async function body(response: Response) {
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (response.body) for await (const chunk of response.body) {
    size += chunk.length;
    if (size > maxBytes) throw Error('Body limit exceeded');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

type Options = { accept?: string; agent?: string; method?: 'GET' | 'HEAD'; http?: boolean; missing?: boolean };
type Hop = {
  timestamp: string; url: string; status: number | null; durationMs: number;
  headers: Record<string, string>; size?: number; hash?: string; challenge?: boolean;
  error?: string;
};
export type Evidence = {
  requested: string; final: string; agent: string; method: string; accept: string;
  attempts: Hop[]; result: 'PASS' | 'FAIL' | 'BLOCKED';
};

// Only explicit public paths may be requested or recorded. Never follow a
// response onto a different site, into a signed query or back to plaintext.
export function client(config: Config, requests: Evidence[]) {
  let next = 0;
  return async (path: string, options: Options = {}) => {
    const { method = 'GET', agent = userAgent, accept = '*/*' } = options;
    const url = new URL(path, config.origin);
    if (url.origin !== config.origin || url.href !== config.origin + url.pathname) throw Error('Unsafe request path');
    if (options.http) url.protocol = 'http:';
    const log: Evidence = { requested: url.href, final: url.href, method, accept, agent, attempts: [], result: 'FAIL' };
    requests.push(log);
    const visited = new Set([url.href]);
    let retried = false;
    for (;;) {
      await sleep(Math.max(0, next - Date.now()));
      next = Date.now() + config.interval;
      const start = performance.now();
      const hop: Hop = { timestamp: new Date().toISOString(), url: log.final, status: null, durationMs: 0, headers: {} };
      log.attempts.push(hop);
      try {
        const response = await fetch(log.final, {
          method, headers: { 'User-Agent': agent, Accept: accept }, credentials: 'omit',
          redirect: 'manual', signal: AbortSignal.timeout(config.timeout),
        });
        hop.status = response.status;
        for (const name of headerNames) {
          const value = response.headers.get(name);
          if (value) hop.headers[name] = value;
        }
        const bytes = await body(response);
        const text = bytes.toString('utf8');
        hop.hash = digest(bytes);
        hop.size = bytes.byteLength;
        hop.challenge = challenge(response.headers, text);
        if (hop.challenge || [401, 403, 429].includes(response.status)) {
          log.result = 'BLOCKED';
        } else if (redirects.includes(response.status)) {
          const location = response.headers.get('location');
          const target = location && URL.parse(location, log.final);
          if (!target || target.origin !== config.origin || target.href !== config.origin + target.pathname) {
            hop.error = 'Invalid or out-of-scope redirect';
          } else if (visited.has(target.href) || visited.size >= 5) {
            hop.error = 'Redirect loop or hop limit';
          } else {
            visited.add(target.href);
            log.final = target.href;
            continue;
          }
        } else if ([502, 503, 504].includes(response.status) && !retried && !response.headers.has('retry-after')) {
          retried = true;
          next = Date.now() + 1000;
          continue;
        } else if (options.missing ? response.status === 404 : response.ok) log.result = 'PASS';
        return { log, hop, text };
      } catch (error) {
        hop.error = error instanceof Error && error.name === 'TimeoutError' ? 'Timeout' : 'Network or size limit';
        if (retried || hop.status !== null) return { log, hop, text: '' };
        retried = true;
        next = Date.now() + 1000;
      } finally {
        hop.durationMs = Math.round(performance.now() - start);
      }
    }
  };
}

export type ResponseData = Awaited<ReturnType<ReturnType<typeof client>>>;
