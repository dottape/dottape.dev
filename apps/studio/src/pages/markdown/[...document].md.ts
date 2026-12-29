import type { APIRoute } from 'astro';
import { codes, copy, path, playerUrl, type Language } from '../../copy';
import { mcpEndpoint, organizations, profileLinks, workspaceCopy } from '../../workspace-copy';
import { cloud } from '../../cloud';

export function getStaticPaths() {
  return codes.map(lang => ({ params: { document: path(lang).slice(1) + 'index' }, props: { lang } }));
}

export const GET: APIRoute = ({ props }) => {
  const lang = props.lang as Language;
  const t = copy(lang);
  const ws = workspaceCopy(lang);
  const docs = 'https://dottape.dev' + path(lang);
  return new Response([
    '# DotTape Studio · ' + t.heading, t.intro, t.local, t.inputs, cloud ? t.cloudSource : t.source, t.need, t.titles,
    '## ' + ws.projects, '### ' + ws.local, ws.importHint, ws.match,
    ...(cloud ? [
      '### ' + ws.saved, ws.accountHint, ws.creatorHint,
      ws.profileLinksHint, '[' + ws.profileLinks + '](' + profileLinks + ') · [' + ws.organizations + '](' + organizations + ')',
      '### ' + ws.useMcp, ws.mcpHint, '`' + mcpEndpoint + '`',
    ] : []),
    '## ' + t.design, t.designIntro, t.coverGuide, t.designLimits,
    '### ' + t.booklet, t.bookletGuide,
    '## DotTape v0.2 · Opus / FLAC', t.quality, t.portableHint, t.designPortable, t.portableNote,
    '## DotTape Publishing', '### ' + t.privateMode, t.privateHint,
    '### ' + t.distributionMode, t.distributionHint, t.rights, t.stream,
    '[Playground](' + docs + 'playground/)', '[v0.2](' + docs + 'spec/v0.2/)',
    '[' + t.playInUnstream + '](' + playerUrl(lang) + ')', t.listenSteps,
    '[' + t.privacy + '](' + docs + 'privacy/)',
  ].join('\n\n') + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
