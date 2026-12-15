import { format } from './i18n/format';
import { language, localPath } from './i18n/languages';
import { launchText } from './i18n/launch';
import { playgroundText } from './i18n/playground';
import { glossaryTerms } from '../content.mjs';

export interface Overrides {
  title?: string;
  description?: string;
  image?: string;
  published?: string;
  modified?: string;
  author?: string;
}

export function metadata(path: string, site: URL, overrides: Overrides = {}) {
  const lang = language(path);
  const copy = format[lang];
  const slug = localPath(path, 'en').slice(1, -1);
  const home = !slug;
  const version = slug.match(/^spec\/v(\d+\.\d+)$/)?.[1];
  const launch = slug === 'ph' ? launchText(lang) : undefined;
  const title = overrides.title ?? launch?.title ?? (home ? copy.title : 'Playground — ' + copy.title);
  const description = overrides.description ?? launch?.description ?? (home ? copy.definition : playgroundText(lang)(
    'Open a local .tape file. Inspect v0.2 Opus or FLAC and v0.1 WAV audio, side durations, hashes and signatures.'));
  const url = new URL(path, site).href;
  const image = new URL(overrides.image ?? '/social.png', site).href;
  const id = (path: string) => ({ '@id': new URL(path, site).href });
  const project = id('/#project');
  const standard = id('/#format');
  const website = id('/#website');
  const page = id(path + '#webpage');
  const article = id(path + (version ? '#specification' : '#article'));
  const glossary = id(path + '#terms');
  const repository = id('/#source');
  const person = id('/contributors/#creator');
  const technical = /^(spec|adr|rfc)\/|^(domain-model|examples)$/.test(slug);
  const graph: object[] = [
    { ...project, '@type': 'Project', name: 'DotTape', url: site.href, founder: person,
      logo: new URL('/brands/dottape.png', site).href },
    { ...person, '@type': 'Person', name: 'Walter Franchetti', url: 'https://github.com/frnwtr' },
    { ...standard, '@type': 'CreativeWork', name: 'DotTape', alternateName: '.tape',
      description: copy.definition, creator: person, url: site.href },
    { ...repository, '@type': 'SoftwareSourceCode', name: 'DotTape', about: standard,
      codeRepository: 'https://github.com/dottape/dottape.dev' },
    { ...website, '@type': 'WebSite', name: 'DotTape', url: site.href, publisher: project, about: standard },
    { ...page, '@type': 'WebPage', url, name: title, description, inLanguage: lang, image,
      isPartOf: website, about: standard, mainEntity: technical ? article : slug === 'glossary' ? glossary : home ? project : launch ? standard : undefined,
      mentions: slug === 'contributors' ? [person, repository] : slug === 'listen' ?
        { '@type': 'WebSite', '@id': 'https://unstream.app/#website', url: 'https://unstream.app/', name: 'Unstream' } : undefined },
  ];
  if (technical) graph.push({
    ...article, '@type': 'TechArticle', url, headline: title, description, image, inLanguage: lang,
    about: standard, mainEntityOfPage: page, publisher: project,
    ...(version && { version, creativeWorkStatus: version === '0.2' ? 'Draft' : 'Superseded', identifier: 'DotTape v' + version,
      translationOfWork: lang === 'en' ? undefined : id('/' + slug + '/#specification') }),
    datePublished: overrides.published, dateModified: overrides.modified,
  });
  if (slug === 'glossary') {
    const terms = glossaryTerms(lang);
    graph.push({ ...glossary, '@type': 'DefinedTermSet', name: copy.glossary, inLanguage: lang, url,
      hasDefinedTerm: terms.map(({ anchor, name, description }) => ({
        ...id(path + '#' + anchor), '@type': 'DefinedTerm', name, description, inDefinedTermSet: glossary,
      })) });
  }
  return { title, description, url, lang, image, imageAlt: copy.preview, technical,
    json: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c') };
}
