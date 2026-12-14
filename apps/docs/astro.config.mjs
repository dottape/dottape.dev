import { appendFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { contentWatcher, syncPages } from './content.mjs';

syncPages();

const label = (label, it, fr, es) => ({ label, translations: { it, fr, es } });


export default defineConfig({
  site: 'https://dottape.dev',
  output: 'static',
  trailingSlash: 'always',
  vite: { plugins: [contentWatcher] },
  integrations: [
    {
      name: 'dottape-canonical-paths',
      hooks: {
        'astro:build:done': ({ dir }) => {
          if (process.env.DOTTAPE_PREVIEW === '1') {
            appendFileSync(new URL('_headers', dir), '\n/*\n  X-Robots-Tag: noindex, nofollow\n');
          }
          const rules = readdirSync(dir, { recursive: true })
            .filter(file => file.endsWith('/index.html'))
            .map(file => '/' + file.slice(0, -'/index.html'.length))
            .sort().map(path => path + ' ' + path + '/ 301');
          writeFileSync(new URL('_redirects', dir), rules.join('\n') + '\n');
        },
      },
    },
    starlight({
      title: 'DotTape',
      disable404Route: true,
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        it: { label: 'Italiano' },
        fr: { label: 'Français' },
        es: { label: 'Español' },
      },
      description: 'DotTape is an open digital cassette format for original albums and curated mixtapes. Artists and curators tell stories across two finite sides.',
      favicon: '/favicon.svg',
      components: {
        SiteTitle: './src/components/SiteTitle.astro',
        Footer: './src/components/DocsFooter.astro',
        LanguageSelect: './src/components/LanguageSelect.astro',
        Head: './src/components/DocsHead.astro',
      },
      customCss: ['./src/styles/docs.css'],
      sidebar: [
        { ...label('Music and listening', 'Musica e ascolto', 'Musique et écoute', 'Música y escucha'), items: ['manifesto', 'artists', 'curators', 'listeners', 'listen'] },
        { ...label('The format', 'Il formato', 'Le format', 'El formato'), items: [
          { slug: 'spec/v0.1', ...label('Specification v0.1', 'Specifica v0.1', 'Spécification v0.1', 'Especificación v0.1'), badge: { text: { en: 'Draft', it: 'Bozza', fr: 'Projet', es: 'Borrador' } } },
          { label: 'Playground', link: '/playground/' },
          { slug: 'examples', ...label('Example & fixtures', 'Esempio e dati di prova', 'Exemple et jeux de test', 'Ejemplo y datos de prueba') },
          'domain-model', 'glossary',
        ] },
        { ...label('The project', 'Il progetto', 'Le projet', 'El proyecto'), items: ['principles', 'governance', 'contributors', 'roadmap'] },
        { ...label('Design review', 'Revisione del progetto', 'Revue de conception', 'Revisión del diseño'), items: [
          'decisions', 'open-questions',
          { slug: 'adr/0001', ...label('ADR 0001 · Documentation', 'ADR 0001 · Documentazione', 'ADR 0001 · Documentation', 'ADR 0001 · Documentación') },
          { slug: 'adr/0002', ...label('ADR 0002 · Packaging', 'ADR 0002 · Archivio', 'ADR 0002 · Archivage', 'ADR 0002 · Empaquetado') },
          { slug: 'adr/0003', label: 'ADR 0003 · Blockchain' },
          { slug: 'rfc/0001', ...label('RFC 0001 · Timing', 'RFC 0001 · Durata', 'RFC 0001 · Durée', 'RFC 0001 · Duración') },
          { slug: 'rfc/0002', ...label('RFC 0002 · Federation', 'RFC 0002 · Federazione', 'RFC 0002 · Fédération', 'RFC 0002 · Federación') },
          { slug: 'rfc/0003', ...label('RFC 0003 · Ownership & playback', 'RFC 0003 · Proprietà e ascolto', 'RFC 0003 · Propriété et écoute', 'RFC 0003 · Propiedad y escucha') },
          { slug: 'rfc/0004', ...label('RFC 0004 · File & NFT', 'RFC 0004 · File e NFT', 'RFC 0004 · Fichier et NFT', 'RFC 0004 · Archivo y NFT') },
          { slug: 'rfc/0005', ...label('RFC 0005 · Portable audio', 'RFC 0005 · Audio portatile', 'RFC 0005 · Audio portable', 'RFC 0005 · Audio portátil') },
        ] },
      ],
    }),
  ],
});
