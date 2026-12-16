import type { APIRoute } from 'astro';
import { codes, copy, path, playerUrl, type Language } from '../../copy';

export function getStaticPaths() {
  return codes.map(lang => ({ params: { document: path(lang).slice(1) + 'index' }, props: { lang } }));
}

export const GET: APIRoute = ({ props }) => {
  const lang = props.lang as Language;
  const t = copy(lang);
  const docs = 'https://dottape.dev' + path(lang);
  return new Response([
    '# DotTape Studio · ' + t.heading, t.intro, t.local, t.inputs, t.source, t.need, t.titles,
    '## ' + t.design, t.designIntro, t.coverGuide, t.designLimits,
    '### ' + t.booklet, t.bookletGuide,
    '## DotTape v0.2 · Opus / FLAC', t.quality, t.portableHint, t.designPortable, t.portableNote,
    '[Playground](' + docs + 'playground/)', '[v0.2](' + docs + 'spec/v0.2/)',
    '[' + t.playInUnstream + '](' + playerUrl(lang) + ')', t.listenSteps,
    '[' + t.privacy + '](' + docs + 'privacy/)',
  ].join('\n\n') + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
