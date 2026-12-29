import { organizationTypes } from '../../shared/organization-types.mjs';
import { languages } from './locale.mjs';

const labels = {
  en: {
    title: 'Organization profile', person: 'Personal profile', verified: 'Verified organization', website: 'Website',
    email: 'Public email', language: 'Language', privacy: 'Privacy', about: 'About',
    types: { artist: 'Artist', creator: 'Creator', publisher: 'Publisher', label: 'Record label', band: 'Band', radio: 'Radio station',
      collective: 'Collective', record_store: 'Record store', festival: 'Festival',
      recording_studio: 'Recording studio', developer: 'Developer', other: 'Other' },
  },
  it: {
    title: 'Profilo dell’organizzazione', person: 'Profilo personale', verified: 'Organizzazione verificata', website: 'Sito web',
    email: 'Email pubblica', language: 'Lingua', privacy: 'Privacy', about: 'Chi siamo',
    types: { artist: 'Artista', creator: 'Creator', publisher: 'Editore', label: 'Etichetta discografica', band: 'Gruppo musicale', radio: 'Radio',
      collective: 'Collettivo', record_store: 'Negozio di dischi', festival: 'Festival',
      recording_studio: 'Studio di registrazione', developer: 'Sviluppatore', other: 'Altro' },
  },
  fr: {
    title: 'Profil de l’organisation', person: 'Profil personnel', verified: 'Organisation vérifiée', website: 'Site web',
    email: 'E-mail public', language: 'Langue', privacy: 'Confidentialité', about: 'À propos',
    types: { artist: 'Artiste', creator: 'Créateur', publisher: 'Maison d’édition', label: 'Label musical', band: 'Groupe de musique', radio: 'Radio',
      collective: 'Collectif', record_store: 'Disquaire', festival: 'Festival',
      recording_studio: 'Studio d’enregistrement', developer: 'Développeur', other: 'Autre' },
  },
  es: {
    title: 'Perfil de la organización', person: 'Perfil personal', verified: 'Organización verificada', website: 'Sitio web',
    email: 'Correo público', language: 'Idioma', privacy: 'Privacidad', about: 'Quiénes somos',
    types: { artist: 'Artista', creator: 'Creador', publisher: 'Editorial', label: 'Sello discográfico', band: 'Grupo musical', radio: 'Radio',
      collective: 'Colectivo', record_store: 'Tienda de discos', festival: 'Festival',
      recording_studio: 'Estudio de grabación', developer: 'Desarrollador', other: 'Otro' },
  },
};

export const profileLabels = lang => labels[lang];
export const organizationUrl = (username, lang) =>
  `https://dottape.dev/${lang === 'en' ? '' : lang + '/'}@${encodeURIComponent(username)}/`;
export const profileLogo = logo => typeof logo === 'string' && logo.length <= 175000 &&
  /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(logo) ? logo : '';
export const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const css = `
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--paper);font:1rem/1.5 var(--sans)}
.dt-frame{max-width:65rem;padding-block:1.75rem}
header,footer,.identity,.signature{display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap}
header{border-bottom:var(--plate-rule);padding-bottom:1.25rem}
a{color:inherit;text-underline-offset:.22em}
a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
main{margin-block:var(--block-space);overflow-wrap:anywhere}
.identity{align-items:flex-start;flex-wrap:nowrap;gap:clamp(1rem,5vw,3rem)}
.identity>div{min-width:0}
.identity img{width:clamp(6rem,21vw,12rem);height:auto;aspect-ratio:1;object-fit:contain;flex:none}
h1{font-size:clamp(2.6rem,8vw,5.75rem);letter-spacing:var(--display-tracking);line-height:1.02;margin:.65rem 0 1.5rem;text-wrap:balance}
.signature{justify-content:flex-start;gap:.45rem 1.2rem}
.signature span{font-weight:600;display:inline-flex;align-items:center;gap:.5rem}
.signature span::before{content:'';width:.7rem;height:.36rem;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-2px) rotate(-45deg)}
code{font:1rem/1.4 var(--mono);color:var(--soft)}
h2{font-size:1.15rem;letter-spacing:-.02em;margin:2.5rem 0 .45rem}
p{max-width:58ch;white-space:pre-wrap;font-size:clamp(1.05rem,2.4vw,1.3rem);margin:0;line-height:1.55}
dl{margin:2.5rem 0 0}
dl div{display:grid;grid-template-columns: minmax(9rem,25%) 1fr;gap:.25rem;padding:1rem 0;border-top:1px solid var(--rule)}
dt{color:var(--soft)}dd{margin:0;min-width:0}
footer{padding-top:1rem;border-top:var(--plate-rule);color:var(--soft);font-size:.875rem}
@media(max-width:34rem){.identity{flex-direction:column-reverse}dl div{grid-template-columns:1fr}}
`;

const services = new Map([
  ['open.spotify.com','Spotify'], ['music.apple.com','Apple Music'], ['music.youtube.com','YouTube Music'],
  ['youtube.com','YouTube'], ['bandcamp.com','Bandcamp'], ['soundcloud.com','SoundCloud'],
  ['tidal.com','TIDAL'], ['deezer.com','Deezer'], ['music.amazon.com','Amazon Music'],
  ['mixcloud.com','Mixcloud'], ['listen.tidal.com','TIDAL'], ['qobuz.com','Qobuz'],
  ['facebook.com','Facebook'], ['m.facebook.com','Facebook'], ['fb.com','Facebook'],
  ['instagram.com','Instagram'], ['x.com','X'], ['twitter.com','X'],
  ['threads.com','Threads'], ['threads.net','Threads'], ['bsky.app','Bluesky'],
  ['tiktok.com','TikTok'], ['linkedin.com','LinkedIn'], ['mastodon.social','Mastodon'],
]);

function destinations(addresses, fallback) {
  return addresses.map(value => {
    if (!URL.canParse(value)) return '';
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    const host = url.hostname.replace(/^www\./, '');
    const label = services.get(host) ?? (host.endsWith('.bandcamp.com') ? 'Bandcamp' : fallback);
    const href = escapeHtml(url.href);
    return `<div><dt>${label}</dt><dd><a itemprop="url" href="${href}" rel="ugc noreferrer nofollow">${href}</a></dd></div>`;
  }).join('');
}

// Render only the public fields. Uploaded marks are inline, and contact links
// never initiate a request to an organization when someone views the page.
export function renderOrganizationProfile(profile, lang, blueprint) {
  if (!Object.hasOwn(languages, lang)) lang = 'en';
  const t = labels[lang];
  const home = 'https://dottape.dev/' + (lang === 'en' ? '' : lang + '/');
  const url = locale => organizationUrl(profile.username, locale);
  const person = profile.person === true;
  const title = escapeHtml(person ? `@${profile.username} · DotTape` : `${profile.name} (@${profile.username}) · DotTape`);
  const types = person ? t.person : organizationTypes.filter(type => profile.types.includes(type)).map(type => t.types[type]).join(' · ');
  const description = escapeHtml(person ? `${t.person} · @${profile.username}` :
    profile.bio?.replace(/\s+/g, ' ').trim().slice(0, 160) || `${t.title} · ${profile.name} · ${types}`);
  const alternate = Object.keys(languages).map(id => `<link rel="alternate" hreflang="${id}" href="${url(id)}">`).join('');
  const nav = Object.entries(languages).map(([id, name]) =>
    `<a lang="${id}" hreflang="${id}" href="${url(id)}" aria-label="${name}"${id === lang ? ' aria-current="page"' : ''}>${id}</a>`).join('');
  const logo = !person && profileLogo(profile.logo);
  const email = !person && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.contactEmail) ? profile.contactEmail : '';
  const mailto = email.split('@').map(encodeURIComponent).join('@');
  const website = !person && URL.canParse(profile.website) ? new URL(profile.website) : null;
  const site = website?.protocol === 'https:' && !website.username && !website.password ? escapeHtml(website.href) : '';
  const links = (site ? `<div><dt>${t.website}</dt><dd><a itemprop="url" href="${site}" rel="ugc noreferrer nofollow">${site}</a></dd></div>` : '') +
    destinations(profile.links ?? [], t.website) +
    (email ? `<div><dt>${t.email}</dt><dd><a itemprop="email" href="mailto:${mailto}">${escapeHtml(email)}</a></dd></div>` : '');

  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${url(lang)}">${alternate}<link rel="alternate" hreflang="x-default" href="${url('en')}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}">
<meta property="og:description" content="${description}"><meta property="og:url" content="${url(lang)}">
<meta name="referrer" content="no-referrer">
<style>${String(blueprint ?? '').replaceAll('<', '\\3c ')}${css}</style></head>
<body><div class="dt-frame">
<header><a class="dt-brand" aria-label="DotTape" href="${home}"><span>.</span>tape</a>
<nav class="dt-languages" aria-label="${t.language}">${nav}</nav></header>
<main itemscope itemtype="https://schema.org/${person ? 'Person' : 'Organization'}">
<div class="identity"><div><div class="dt-kicker dt-hatched">${types}</div>
<h1 itemprop="name">${escapeHtml(person ? '@' + profile.username : profile.name)}</h1>
${person ? '' : `<div class="signature"><code itemprop="alternateName">@${escapeHtml(profile.username)}</code>${profile.verified === true ? '<span>' + t.verified + '</span>' : ''}</div>`}</div>
${logo ? '<img itemprop="logo" src="' + logo + '" alt="">' : ''}</div>
${!person && profile.bio ? '<h2>' + t.about + '</h2><p itemprop="description">' + escapeHtml(profile.bio) + '</p>' : ''}
${links ? '<dl>' + links + '</dl>' : ''}
</main><footer><span class="dt-kicker">${person ? t.person : t.title}</span><a href="${home}privacy/">${t.privacy}</a></footer>
</div></body></html>`;
}
