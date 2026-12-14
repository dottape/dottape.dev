import { canonical } from './config.ts';

type Rule = { allow: boolean; path: string };

// RFC 9309 groups and the path syntax used by the public ASCII routes.
export function robots(text: string) {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let group: (typeof groups)[number] | undefined;
  const sitemaps: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const pair = line.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    if (!pair) continue;
    const [, name, value] = pair;
    const key = name.toLowerCase();
    if (key === 'user-agent' && value) {
      if (!group || group.rules.length) {
        group = { agents: [], rules: [] };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
    } else if (group && (key === 'allow' || key === 'disallow')) {
      group.rules.push({ allow: key === 'allow', path: value });
    } else if (key === 'sitemap') sitemaps.push(value);
  }
  return {
    sitemaps,
    allows(token: string, path: string) {
      const explicit = groups.filter(g => g.agents.includes(token.toLowerCase()));
      const active = explicit.length ? explicit : groups.filter(g => g.agents.includes('*'));
      let length = -1;
      let allowed = true;
      for (const { rules } of active) for (const rule of rules) {
        if (!rule.path || rule.path.length < length) continue;
        const end = rule.path.endsWith('$');
        const parts = rule.path.replace(/\$$/, '').split('*');
        if (!path.startsWith(parts[0])) continue;
        if (end && !path.endsWith(parts.at(-1)!)) continue;
        if (end && parts.length === 1 && path !== parts[0]) continue;
        let offset = parts[0].length;
        if (!parts.slice(1, end ? -1 : undefined).every(part => {
          const index = path.indexOf(part, offset);
          offset = index + part.length;
          return index >= 0;
        })) continue;
        if (end && parts.length > 1 && offset > path.length - parts.at(-1)!.length) continue;
        allowed = rule.path.length > length ? rule.allow : allowed || rule.allow;
        length = rule.path.length;
      }
      return allowed;
    },
  };
}

// A strict check for Astro's XML profile, not a general XML or XSD parser.
// Fail closed on unexpected structures rather than fetching arbitrary URLs.
export function sitemap(xml: string, kind: 'sitemapindex' | 'urlset') {
  const entry = kind === 'sitemapindex' ? 'sitemap' : 'url';
  const lines = xml.trim().replace(/^<\?xml[^?]*\?>\s*/, '');
  const root = lines.match(/^<([a-z]+)\s+([^>]+)>([\s\S]*)<\/\1>$/);
  if (!root || root[1] !== kind || !/\bxmlns=["']http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9["']/.test(root[2])) return [];
  const paths = new Set<string>();
  const entries = root[3].trim().split(new RegExp('</' + entry + '>\\s*'));
  if (entries.pop() !== '') return [];
  for (const item of entries) {
    if (!item.startsWith('<' + entry + '>')) return [];
    const content = item.slice(entry.length + 2).trim();
    const loc = content.match(/^<loc>([^<>]+)<\/loc>/);
    if (!loc) return [];
    const path = loc[1].slice(canonical.length);
    if (loc[1] !== canonical + path || paths.has(path)) return [];
    const valid = kind === 'sitemapindex' ? /^\/sitemap[-\w]*\.xml$/ : /^\/(?:[a-z\d][a-z\d.-]*\/)*$/i;
    if (!valid.test(path)) return [];
    const extra = content.slice(loc[0].length)
      .replace(/<xhtml:link\s+[^<>]+\/>/g, '')
      .replace(/<(lastmod|changefreq|priority)>[^<>]+<\/\1>/g, '');
    if (extra.trim()) return [];
    paths.add(path);
  }
  return [...paths];
}
