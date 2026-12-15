import type { APIRoute } from 'astro';
import { codes, copy, path, type Language } from '../../copy';

export function getStaticPaths() {
  return codes.map(lang => ({ params: { document: path(lang).slice(1) + 'index' }, props: { lang } }));
}

export const GET: APIRoute = ({ props }) => {
  const lang = props.lang as Language;
  const t = copy(lang);
  const docs = 'https://dottape.dev' + path(lang);
  return new Response([
    '# DotTape Studio · ' + t.heading, t.intro, t.local, t.source, t.need, t.titles,
    '## ' + t.design, t.designIntro, t.coverGuide, t.designLimits,
    '### ' + t.booklet, t.bookletGuide,
    '## WAV v0.1', t.quality, t.note, '[Playground](' + docs + 'playground/)',
    '## Opus v0.2', t.portableHint, t.designOpus, t.portableNote, '[v0.2](' + docs + 'spec/v0.2/)',
    '[' + t.privacy + '](' + docs + 'privacy/)',
  ].join('\n\n') + '\n', { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
