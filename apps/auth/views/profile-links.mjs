import { organizationUrl, escapeHtml as escape } from './organization-profile.mjs';
import { profileLinkLimit } from '../../shared/profile-links.mjs';

export const linkLabels = {
  en: {
    title: 'Website, music and social profiles', site: 'Personal website', link: 'Link', show: 'Show publicly',
    more: 'More links',
    help: 'Add HTTPS links to your website, Spotify, Apple Music, Facebook Page, Instagram, X or other services. Only checked links appear on your public profile. Your contact details stay private.',
    claim: 'Reserve a personal username first', hidden: 'The organization profile is still private.',
    save: 'Save links', open: 'View public profile', invalid: 'Check the addresses, remove duplicates and try again.',
  },
  it: {
    title: 'Sito, musica e social', site: 'Sito personale', link: 'Link', show: 'Mostra sul profilo pubblico',
    more: 'Altri link',
    help: 'Aggiungi i link HTTPS al tuo sito, a Spotify, Apple Music, alla pagina Facebook, a Instagram, X o altri servizi. Sul profilo pubblico compaiono solo i link selezionati. I tuoi recapiti personali restano privati.',
    claim: 'Prima riserva un nome utente personale', hidden: 'Il profilo dell’organizzazione è ancora privato.',
    save: 'Salva i link', open: 'Vedi profilo pubblico', invalid: 'Controlla gli indirizzi, rimuovi i duplicati e riprova.',
  },
  fr: {
    title: 'Sites, musique et réseaux sociaux', site: 'Site personnel', link: 'Lien', show: 'Afficher sur le profil public',
    more: 'Autres liens',
    help: 'Ajoutez des liens HTTPS vers votre site, Spotify, Apple Music, votre page Facebook, Instagram, X ou d’autres services. Seuls les liens cochés seront publics. Vos coordonnées personnelles restent privées.',
    claim: 'Réservez d’abord un nom d’utilisateur personnel', hidden: 'Le profil de l’organisation est encore privé.',
    save: 'Enregistrer les liens', open: 'Voir le profil public', invalid: 'Vérifiez les adresses et supprimez les doublons.',
  },
  es: {
    title: 'Sitios, música y redes sociales', site: 'Sitio personal', link: 'Enlace', show: 'Mostrar en el perfil público',
    more: 'Más enlaces',
    help: 'Añade enlaces HTTPS a tu sitio, Spotify, Apple Music, tu página de Facebook, Instagram, X u otros servicios. Solo se publicarán los enlaces marcados. Tus datos de contacto personales seguirán siendo privados.',
    claim: 'Primero reserva un nombre de usuario personal', hidden: 'El perfil de la organización sigue siendo privado.',
    save: 'Guardar enlaces', open: 'Ver perfil público', invalid: 'Revisa las direcciones y elimina los duplicados.',
  },
};

export function profileLinksView({ profiles, invalid }, { lang, form, hidden, button, profile }) {
  const t = linkLabels[lang];
  const home = 'https://dottape.dev/' + (lang === 'en' ? '' : lang + '/');
  const sections = profiles.map(({ username, name, links, published }) => {
    const person = name === null;
    const url = organizationUrl(username, lang);
    const open = published && (!person || links.some(link => link.visible));
    const entries = Array.from({ length: profileLinkLimit }, (_, index) => {
      const row = links.find(link => link.slot === index);
      const label = person && !index ? t.site : t.link + ' ' + (person ? index : index + 1);
      return `<fieldset><legend>${label}</legend>
        <input aria-label="${label}" type="url" autocomplete="off" spellcheck="false" name="url${index}" maxlength="400" pattern="https://.+" placeholder="https://" value="${escape(row?.url)}">
        <label><input type="checkbox" name="show${index}" value="yes"${row?.visible ? ' checked' : ''}> ${t.show}</label></fieldset>`;
    });
    const first = 3;
    const expanded = links.some(link => link.slot >= first);
    const fields = entries.slice(0, first).join('') +
      `<details${expanded ? ' open' : ''}><summary>${t.more}</summary><div class="fields">${entries.slice(first).join('')}</div></details>`;
    return `<details class="org-profile" name="profile-editor"${profiles.length === 1 ? ' open' : ''}>
      <summary>${person ? '' : escape(name) + ' · '}@${escape(username)}</summary>
      <div id="links-${escape(username)}" tabindex="-1">
      ${open ? '<p><a href="' + url + '">' + t.open + '</a></p>' : ''}
      ${!published ? '<p>' + t.hidden + '</p>' : ''}
      ${form(hidden('kind',person ? 'person' : 'organization') + hidden('handle',username) + fields +
        button('saveLinks',t.save),'fields')}</div></details>`;
  });
  return `<p><a href="/">← ${profile}</a></p><p>${t.help}</p>
    ${invalid ? '<p role="alert">' + t.invalid + '</p>' : ''}
    ${profiles.some(p => p.name === null) ? '' : '<p><a href="' + home + '#claim">' + t.claim + '</a></p>'}
    ${sections.join('')}`;
}
