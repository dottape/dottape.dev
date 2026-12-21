import { format } from './i18n/format';
import { pages, publicSource } from '../content.mjs';
import { examplesMarkdown } from './agent-examples';
import { home } from './i18n/home';
import { codes, localPath, type Language } from './i18n/languages';
import { launchText, productHuntUrl } from './i18n/launch';
import { playgroundText } from './i18n/playground';
import { rfcDiscussion, siteText } from './i18n/site';
import { unstreamText } from './i18n/unstream';

// Only entries in the site's public page registry receive routes. The raw
// sources retain Mermaid, headings and code blocks without Starlight markup.
const slugs = Object.keys(pages) as (keyof typeof pages)[];
const routes = [...slugs, 'examples', 'playground', 'ph', 'index'] as const;

export function documents() {
  return codes.flatMap(lang => routes.map(slug => ({
    params: { document: localPath('/' + slug, lang).slice(1) },
    props: { lang, slug },
  })));
}

export async function markdown(site: URL, slug: typeof routes[number], lang: Language) {
  const link = (label: string, path: string) => `[${label}](${new URL(localPath(path, lang), site)})`;
  const studio = `[${siteText(lang)('Create a tape')} · Studio](https://studio.dottape.dev${localPath('/', lang)})`;
  const player = unstreamText(lang);
  if (slug === 'examples') return examplesMarkdown(site, lang);
  if (slug === 'index') {
    const t = siteText(lang);
    const copy = home[lang];
    return [
      '# DotTape', format[lang].definition, format[lang].status,
      copy.summary, copy.motivation, studio,
      '## ' + t('Document index'),
      [
        link(t('Specification') + ' v0.2', '/spec/v0.2/'), link(t('Open questions'), '/open-questions/'), link(format[lang].glossary, '/glossary/'), link(t('Manifesto'), '/manifesto/'),
        link(t('Domain model'), '/domain-model/'), link(t('Example & fixtures'), '/examples/'),
        link(t('Decision register'), '/decisions/'), link('Playground', '/playground/'),
        link(copy.kits, '/listen/#tapekit'),
        `[${t('Developer portal')}](https://developers.dottape.dev${localPath('/', lang)})`,
        link(t('Roadmap'), '/roadmap/'), link(t('Changelog'), '/changelog/'), link(t('Privacy notice'), '/privacy/'),
        `[llms.txt](${site}llms.txt)`,
      ].map(item => '- ' + item).join('\n'),
      player.official, player.invitation, `[${player.open}](https://unstream.app/?tape=demo)`,
      '## ' + copy.audience, copy.purpose,
      ...Object.entries(copy.roles).map(([role, [title, body]]) => '### ' + link(title, '/' + role + '/') + '\n\n' + body),
      '## ' + t('One story.') + ' ' + t('Two sides.'), copy.sides, copy.departure, copy.reply,
      '## ' + player.title, player.intro, link(player.guide, '/listen/'),
      '## ' + copy.independence, copy.portability,
      '## ' + t('Community'),
      link(t('How to participate'), '/community/'),
      link(launchText(lang).claim, '/#claim'),
      `[${launchText(lang).productHunt}](${productHuntUrl})`,
      'RFC 0006 · ' + t('One beat is cleared for streaming only. What should the buyer see before paying for the tape?'),
      link(t('Read RFC 0006'), '/rfc/0006/') + ' · [' + t('Discuss on Openheard') + '](' + rfcDiscussion('0006') + ')',
    ].join('\n\n') + '\n';
  }
  if (slug === 'ph') {
    const t = launchText(lang);
    return [
      '# ' + t.headline, t.intro,
      `[${t.make}](https://studio.dottape.dev${localPath('/', lang)})`,
      `[${t.listen}](https://unstream.app/?tape=demo)`,
      link(t.claim, '/ph/#claim'),
      '## ' + t.join, t.invitation,
      `[${t.productHunt}](${productHuntUrl})`,
      link(t.discussion, '/community/'),
      `[${t.roadmap}](https://community.dottape.dev/roadmap?board=dottape)`,
      `[${t.ideas}](https://community.dottape.dev/?board=ideas)`,
      `[${t.showcase}](https://community.dottape.dev/?board=showcase)`,
      `[${t.developers}](https://community.dottape.dev/?board=developers)`,
      link(t.openFormat, '/spec/v0.2/'),
    ].join('\n\n') + '\n';
  }
  if (slug === 'playground') {
    const t = playgroundText(lang);
    return [
      '# Playground', studio,
      t('Open a local .tape file. Inspect v0.2 Opus or FLAC and v0.1 WAV audio, side durations, hashes and signatures.'),
      t('Drop a file anywhere · Local only · 256 MiB max'), t('Enable JavaScript to inspect files in this browser.'),
      link(t('Base example'), '/playground/'), link(t('Illustrated example'), '/playground/?example=illustrated'),
      link(t('v0.2 specification'), '/spec/v0.2/'), link('v0.1 (PCM WAV)', '/spec/v0.1/'),
      '## ' + t('Audio preview'), t('Only preview material you have permission to play.'),
      t('Each side starts with a one-second tone. After a flip, rewind to zero to hear it.'),
      t('Position is saved locally. Turning the tape keeps the head in place.'),
      t('Guest mode') + ' · ' + t('On a shared device, keep playback positions only until reload. Switching modes closes the tape.'),
      '## ' + player.player, player.choice, link(player.guide, '/listen/'),
      `[${launchText(lang).productHunt}](${productHuntUrl})`,
    ].join('\n\n') + '\n';
  }
  let text = publicSource(slug, lang);
  if (slug.startsWith('rfc/')) {
    const thread = rfcDiscussion(slug.slice(4));
    if (!text.includes(thread)) text = text.trimEnd() + '\n\n[' + siteText(lang)('Discuss on Openheard') + '](' + thread + ')\n';
  }
  const suffix = lang === 'en' ? '' : '-' + lang;
  return text.replaceAll('](/', '](' + new URL(localPath('/', lang), site))
    .replace(/\]\((?:\.\.\/)?figures\/[\w-]+\.svg "Fig\. (\d+)/g,
      (_, number) => `](${site}drawings/fig-${number}${suffix}.svg "Fig. ${number}`);
}

export async function englishDocuments(site: URL) {
  return Promise.all(routes.map(async slug => {
    const body = await markdown(site, slug, 'en');
    const title = body.split('\n', 1)[0].slice(2);
    const canonical = new URL(slug === 'index' ? '/' : '/' + slug + '/', site).href;
    return { slug, body, canonical, link: `[${title}](${site}markdown/${slug}.md)` };
  }));
}

export const introduction = `# DotTape

> ${format.en.definition}

The English v0.2 specification is the current working draft. The portable-alpha1 core is approved for prototypes. Independent interoperability tests and community review of open questions are still needed. Translations are informative. Examples and RFCs do not define additional requirements.

A v0.2 \`.tape\` file stores two sides of Ogg Opus or FLAC audio in a ZIP32 STORE archive. The draft measures timing in stereo frames at 48 kHz. The superseded v0.1 draft remains available for PCM WAV files, older examples and design rules referenced by v0.2.`;
