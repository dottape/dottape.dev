import { createRequire } from 'node:module';
import { appendFileSync, readdirSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { contentWatcher, syncPages } from './content.mjs';

// Configure the sitemap integration already supplied by Starlight. Operator
// consoles have static shells, but never belong in the public page index.
const starlightRequire = createRequire(import.meta.resolve('@astrojs/starlight'));
const { default: sitemap } = await import(starlightRequire.resolve('@astrojs/sitemap'));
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
    sitemap({
      filter: url => !/^\/(?:(?:it|fr|es)\/)?nodes\/$/.test(new URL(url).pathname),
      i18n: { defaultLocale:'root', locales:{ root:'en',it:'it',fr:'fr',es:'es' } },
    }),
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
        { slug: 'community', ...label('Community', 'Community', 'Communauté', 'Comunidad') },
        { ...label('Music and listening', 'Musica e ascolto', 'Musique et écoute', 'Música y escucha'), items: ['manifesto', 'artists', 'curators', 'listeners', 'listen'] },
        { ...label('The format', 'Il formato', 'Le format', 'El formato'), items: [
          { slug: 'spec/v0.2', ...label('Specification v0.2', 'Specifica v0.2', 'Spécification v0.2', 'Especificación v0.2'), badge: { text: { en: 'Draft', it: 'Bozza', fr: 'Projet', es: 'Borrador' } } },
          { slug: 'spec/v0.1', ...label('Specification v0.1', 'Specifica v0.1', 'Spécification v0.1', 'Especificación v0.1'), badge: { text: { en: 'Archive', it: 'Archivio', fr: 'Archive', es: 'Archivo' } } },
          { label: 'Playground', link: '/playground/' },
          { slug: 'examples', ...label('Example & fixtures', 'Esempio e dati di prova', 'Exemple et jeux de test', 'Ejemplo y datos de prueba') },
          'domain-model', 'glossary',
        ] },
        { ...label('The project', 'Il progetto', 'Le projet', 'El proyecto'), items: [
          'principles', 'governance', { slug: 'open-finance', label: 'Open Finance' }, { slug: 'open-analytics', label: 'Open Analytics' },
          'contributors', { link: '/founding-contributors/', label: 'Founding Contributors' }, 'roadmap', 'changelog', 'privacy',
        ] },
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
          { slug: 'rfc/0006', ...label('RFC 0006 · Track rights', 'RFC 0006 · Diritti per traccia', 'RFC 0006 · Droits par piste', 'RFC 0006 · Derechos por pista') },
        ] },
        { ...label('v0.2 proposals', 'Proposte v0.2', 'Propositions v0.2', 'Propuestas v0.2'), items: [
          { slug: 'rfc/0007', ...label('RFC 0007 · Edition identity', 'RFC 0007 · Identità dell’edizione', 'RFC 0007 · Identité de l’édition', 'RFC 0007 · Identidad de la edición') },
          { slug: 'rfc/0008', ...label('RFC 0008 · Exact duration', 'RFC 0008 · Durata esatta', 'RFC 0008 · Durée exacte', 'RFC 0008 · Duración exacta') },
          { slug: 'rfc/0009', ...label('RFC 0009 · Authorship', 'RFC 0009 · Paternità delle opere', 'RFC 0009 · Attribution des œuvres', 'RFC 0009 · Autoría') },
          { slug: 'rfc/0010', ...label('RFC 0010 · Private delivery', 'RFC 0010 · Consegna privata', 'RFC 0010 · Livraison privée', 'RFC 0010 · Entrega privada') },
          { slug: 'rfc/0011', ...label('RFC 0011 · Continuity', 'RFC 0011 · Continuità', 'RFC 0011 · Continuité', 'RFC 0011 · Continuidad') },
          { slug: 'rfc/0012', ...label('RFC 0012 · Compatibility', 'RFC 0012 · Compatibilità', 'RFC 0012 · Compatibilité', 'RFC 0012 · Compatibilidad') },
        ] },
        { label: 'DotTape Network', items: [
          { slug: 'rfc/0013', ...label('RFC 0013 · Peer delivery', 'RFC 0013 · Distribuzione P2P', 'RFC 0013 · Diffusion entre pairs', 'RFC 0013 · Distribución P2P') },
          { slug: 'rfc/0014', ...label('RFC 0014 · Three slots', 'RFC 0014 · Tre cassette', 'RFC 0014 · Trois emplacements', 'RFC 0014 · Tres cintas') },
          { slug: 'rfc/0015', ...label('RFC 0015 · DotTracks', 'RFC 0015 · DotTracks', 'RFC 0015 · DotTracks', 'RFC 0015 · DotTracks') },
          { slug: 'rfc/0016', ...label('RFC 0016 · Service verification', 'RFC 0016 · Verifica del servizio', 'RFC 0016 · Vérification du service', 'RFC 0016 · Verificación del servicio') },
          { slug: 'rfc/0017', ...label('RFC 0017 · Peer privacy', 'RFC 0017 · Privacy dei peer', 'RFC 0017 · Vie privée des pairs', 'RFC 0017 · Privacidad de los pares') },
          { slug: 'rfc/0018', ...label('RFC 0018 · Network governance', 'RFC 0018 · Governo della rete', 'RFC 0018 · Gouvernance du réseau', 'RFC 0018 · Gobernanza de la red') },
        ] },
      ],
    }),
  ],
});
