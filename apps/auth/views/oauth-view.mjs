import { escapeHtml as escape } from './organization-profile.mjs';
import { organizationView, organizationLabels } from './organization-view.mjs';
import { linkLabels, profileLinksView } from './profile-links.mjs';
import { passkeyView } from './passkey-view.mjs';
import { translations } from '../copy.mjs';
import { languages } from './locale.mjs';

const copy = {
  en: {
    studio: 'Use an identifier unique to Studio to find your private projects. Signing in does not upload or publish a tape.',
    developers: 'Read your public display name and a developer portal account identifier.',
    community: 'Read your public profile and verified email address.',
    limited: 'Your profile in Unstream', manage: 'Sign in to manage your profile',
    readonly: 'You can view this profile here. Sign in to manage passkeys, sign-in methods and connected apps.',
    different: 'Your browser is signed in to a different account. Check the account before making changes.',
    resendHint: 'Use the latest code. You can request a new one after a minute.',
    haveCode: 'I already have a code', enterCode: 'Enter the six-digit code for',
    sendBlocked: 'We can’t send another code right now. If you already received one, you can use it here.',
    preferences: 'Sync your personal settings and onboarding progress on Unstream. Your preferred hand and theme follow you. Playback controls stay on each device.',
    interrupted: 'Sign-in was interrupted. If you already have a .tape account, sign in with your usual method and link the new one in your profile.',
    login: 'Sign in with', signup: 'Sign up with', appleAccount: 'Apple Account', link: 'Connect', linked: 'Connected',
    existing: 'Already have a .tape account? Sign in to it first, then connect a new sign-in method in your profile.',
    consent: 'Allow access for', identity: 'Signed in as', allow: 'Allow access', deny: 'Deny access',
    read: 'Read your public profile and the Unstream board.',
    write: 'Vote, comment and send public or private feedback on the Unstream board on your behalf.',
    duration: 'Access lasts up to seven days. You can revoke it at any time in your .tape profile.',
    profile: 'Your profile', methods: 'Sign-in methods', apps: 'Connected apps', empty: 'No connected apps.',
    revoke: 'Revoke access', logout: 'Sign out', switch: 'Sign out and switch accounts',
  },
  it: {
    studio: 'Usare un identificativo riservato a Studio per ritrovare i tuoi progetti privati. L’accesso non carica né pubblica cassette.',
    developers: 'Leggere il tuo nome pubblico e un identificativo del tuo account sul portale sviluppatori.',
    community: 'Leggere il tuo profilo pubblico e il tuo indirizzo email verificato.',
    limited: 'Il tuo profilo su Unstream', manage: 'Accedi per gestire il profilo',
    readonly: 'Qui puoi consultare il tuo profilo. Accedi per gestire passkey, metodi di accesso e app collegate.',
    different: 'Il browser ha effettuato l’accesso con un altro account. Verifica l’account prima di apportare modifiche.',
    resendHint: 'Usa il codice più recente. Puoi richiederne uno nuovo dopo un minuto.',
    haveCode: 'Ho già un codice', enterCode: 'Inserisci il codice di sei cifre per',
    sendBlocked: 'Al momento non possiamo inviare un altro codice. Se ne hai già ricevuto uno, puoi usarlo qui.',
    preferences: 'Sincronizzare su Unstream la mano preferita, il tema e i progressi della configurazione iniziale del profilo. I comandi di riproduzione restano sul singolo dispositivo.',
    interrupted: 'Accesso interrotto. Se hai già un account .tape, accedi come al solito e collega il nuovo metodo dal profilo.',
    login: 'Accedi con', signup: 'Registrati con', appleSignup: 'Iscriviti con Apple', appleAccount: 'Account Apple', link: 'Collega', linked: 'Collegato',
    existing: 'Hai già un account .tape? Accedi prima a quell’account, poi collega il nuovo metodo di accesso dal profilo.',
    consent: 'Autorizza', identity: 'Accesso come', allow: 'Consenti accesso', deny: 'Nega accesso',
    read: 'Leggere il tuo profilo pubblico e la bacheca di Unstream.',
    write: 'Votare, commentare e inviare feedback pubblici o privati a tuo nome sulla bacheca di Unstream.',
    duration: 'L’accesso dura al massimo sette giorni. Puoi revocarlo quando vuoi dal tuo profilo .tape.',
    profile: 'Il tuo profilo', methods: 'Metodi di accesso', apps: 'App collegate', empty: 'Nessuna app collegata.',
    revoke: 'Revoca accesso', logout: 'Esci', switch: 'Esci e cambia account',
  },
  fr: {
    studio: 'Utiliser un identifiant propre à Studio pour retrouver vos projets privés. La connexion ne transfère ni ne publie de cassette.',
    developers: 'Lire votre nom public et un identifiant de compte propre au portail développeurs.',
    community: 'Consulter votre profil public et votre adresse e-mail vérifiée.',
    limited: 'Votre profil dans Unstream', manage: 'Se connecter pour gérer le profil',
    readonly: 'Vous pouvez consulter ce profil ici. Connectez-vous pour gérer vos clés d’accès, vos modes de connexion et les applications associées.',
    different: 'Un autre compte est connecté dans ce navigateur. Vérifiez le compte avant toute modification.',
    resendHint: 'Utilisez le dernier code reçu. Vous pouvez en demander un nouveau après une minute.',
    haveCode: 'J’ai déjà un code', enterCode: 'Saisissez le code à six chiffres pour',
    sendBlocked: 'Impossible d’envoyer un autre code pour le moment. Si vous en avez déjà reçu un, vous pouvez l’utiliser ici.',
    preferences: 'Synchroniser sur Unstream votre main préférée, le thème et la progression de la configuration initiale du profil. Les réglages de lecture restent sur chaque appareil.',
    interrupted: 'Connexion interrompue. Si vous avez déjà un compte .tape, connectez-vous comme d’habitude et associez la nouvelle méthode dans votre profil.',
    login: 'Se connecter avec', appleLogin: 'Connexion avec Apple', signup: 'S’inscrire avec', appleAccount: 'Compte Apple', link: 'Associer', linked: 'Associé',
    existing: 'Vous avez déjà un compte .tape ? Connectez-vous d’abord à ce compte, puis associez un autre mode de connexion dans votre profil.',
    consent: 'Autoriser', identity: 'Compte utilisé', allow: 'Autoriser l’accès', deny: 'Refuser l’accès',
    read: 'Consulter votre profil public et le tableau Unstream.',
    write: 'Voter, commenter et envoyer des avis publics ou privés en votre nom sur le tableau Unstream.',
    duration: 'L’accès dure sept jours au maximum. Vous pouvez le révoquer à tout moment depuis votre profil .tape.',
    profile: 'Votre profil', methods: 'Modes de connexion', apps: 'Applications associées', empty: 'Aucune application associée.',
    revoke: 'Révoquer l’accès', logout: 'Se déconnecter', switch: 'Se déconnecter et changer de compte',
  },
  es: {
    studio: 'Usar un identificador exclusivo de Studio para encontrar tus proyectos privados. Iniciar sesión no sube ni publica cintas.',
    developers: 'Leer tu nombre público y un identificador de cuenta exclusivo del portal de desarrolladores.',
    community: 'Leer tu perfil público y tu dirección de correo electrónico verificada.',
    limited: 'Tu perfil en Unstream', manage: 'Iniciar sesión para gestionar el perfil',
    readonly: 'Aquí puedes consultar tu perfil. Inicia sesión para gestionar tus llaves de acceso, métodos de inicio de sesión y aplicaciones conectadas.',
    different: 'Hay otra cuenta activa en este navegador. Comprueba la cuenta antes de hacer cambios.',
    resendHint: 'Usa el último código recibido. Puedes solicitar otro después de un minuto.',
    haveCode: 'Ya tengo un código', enterCode: 'Introduce el código de seis cifras para',
    sendBlocked: 'Ahora mismo no podemos enviar otro código. Si ya has recibido uno, puedes usarlo aquí.',
    preferences: 'Sincronizar en Unstream tu mano preferida, el tema y el progreso de la configuración inicial del perfil. Los ajustes de reproducción se guardan en cada dispositivo.',
    interrupted: 'Se interrumpió el acceso. Si ya tienes una cuenta .tape, inicia sesión como de costumbre y vincula el nuevo método en tu perfil.',
    login: 'Iniciar sesión con', signup: 'Registrarse con', appleAccount: 'Cuenta de Apple', link: 'Vincular', linked: 'Vinculado',
    existing: '¿Ya tienes una cuenta .tape? Inicia sesión en esa cuenta y vincula el nuevo método de acceso desde tu perfil.',
    consent: 'Autorizar a', identity: 'Sesión iniciada como', allow: 'Permitir acceso', deny: 'Denegar acceso',
    read: 'Leer tu perfil público y el tablero de Unstream.',
    write: 'Votar, comentar y enviar opiniones públicas o privadas en tu nombre en el tablero de Unstream.',
    duration: 'El acceso dura un máximo de siete días. Puedes revocarlo en cualquier momento desde tu perfil .tape.',
    profile: 'Tu perfil', methods: 'Métodos de acceso', apps: 'Aplicaciones conectadas', empty: 'No hay aplicaciones conectadas.',
    revoke: 'Revocar acceso', logout: 'Cerrar sesión', switch: 'Cerrar sesión y cambiar de cuenta',
  },
};

const css = `
*{box-sizing:border-box}
body{margin:0;color:var(--ink);background:var(--paper);font:1rem/1.5 var(--sans)}
.dt-frame{max-width:42rem;padding-block:clamp(1rem,5vh,4rem) 2rem}
header,footer,.row,.actions{display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap}
header{border-bottom:var(--plate-rule);padding-bottom:1rem}
main{margin-block:clamp(1.75rem,6vh,3rem);overflow-wrap:anywhere}
h1{font-size:clamp(2.2rem,8vw,3.8rem);letter-spacing:var(--display-tracking);line-height:1.04;text-wrap:balance}
h2{font-size:1.3rem;letter-spacing:-.03em;margin:2rem 0 .75rem}
p,li,footer{color:var(--soft)}
li+li{margin-top:.5rem}
footer,.row{border-top:1px solid var(--rule);padding-block:1rem}
footer{font-size:.875rem}
a,.plain{color:inherit;text-underline-offset:.22em}
form{margin:0}
form.fields{display:grid;gap:1rem;margin-block:1.5rem}
.actions{justify-content:flex-start;margin-block:1rem}
.providers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:.75rem;margin-block:1rem}
.providers form:only-child,.provider{max-width:320px}
.provider{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:48px}
.google{background:white;border:1px solid #747775;border-radius:4px;padding:8px 12px;color:#1f1f1f;font:500 14px/20px "Google Sans",Arial,sans-serif}
.google:hover{background:#f2f2f2}
.apple{padding:0;border:0;background:#000;color:#fff}
.apple img{width:100%;height:auto}
.provider:active{opacity:.85}
.method strong,.connected{display:inline-flex;align-items:center;gap:.7rem}
.method img{width:36px;height:36px;padding:7px;background:white;border-radius:8px;box-shadow:inset 0 0 0 1px #0002}
.method img.apple-mark{padding:0}
.connected{gap:.4rem;font-size:.94rem;color:var(--soft)}
.connected::before{content:"";width:.65rem;height:.35rem;border:solid currentColor;border-width:0 0 2px 2px;transform:translateY(-2px) rotate(-45deg)}
.connect{min-height:44px;padding:.5rem 1rem;border:1px solid var(--ink);border-radius:6px;background:var(--ink);color:var(--paper);font:600 .94rem var(--sans)}
.connect:hover{background:var(--paper);color:var(--ink)}
summary{cursor:pointer;font-weight:600;text-decoration:underline;text-underline-offset:.22em;padding-block:.5rem}
details{margin-bottom:1rem}
label{font-weight:600}
input{display:block;width:100%;min-width:0;margin-top:.5rem;min-height:var(--field-height);padding:.7rem;border:var(--plate-rule);border-radius:0;font:1rem var(--mono);background:var(--paper);color:var(--ink)}
input[name=code]{letter-spacing:.25em}
.organization{border-top:var(--plate-rule);margin-block:1.75rem}
.organization h3{margin:1rem 0 .4rem}
.organization form.actions{margin-block:0;gap:.65rem}
.organization .row>*{min-width:0}
.organization select{max-width:100%;font:inherit;background:var(--paper);color:inherit;border:var(--plate-rule);padding:.55rem}
.organization input[type=checkbox]{display:inline-block;width:1em;min-height:1em;vertical-align:middle;margin:0}
.org-profile .fields{grid-template-columns:minmax(0,1fr)}
.org-profile details .fields{display:grid;gap:1rem;margin-top:.5rem}
.org-profile fieldset{margin:0;min-width:0;border:var(--plate-rule);padding:.5rem .85rem}
.org-profile legend{font-weight:600;max-width:100%}
.org-profile .types{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:0 .75rem}
.org-profile .types label,.org-profile label:has(input[type=checkbox]){display:flex;align-items:center;gap:.55rem;min-height:44px}
.org-profile input[type=checkbox]{flex:none;width:1.15rem;min-height:1.15rem;height:1.15rem;margin:0;accent-color:var(--ink)}
.org-profile textarea{display:block;width:100%;margin-top:.5rem;padding:.7rem;resize:vertical;font:inherit;color:inherit;background:var(--paper);border:var(--plate-rule)}
.org-profile small{color:var(--soft);font-size:.92rem;margin-top:-.6rem}
.org-profile img{object-fit:contain}
.org-profile input[readonly]{background:var(--subtle)}
.org-profile textarea:focus-visible,summary:focus-visible,.organization select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
button{cursor:pointer}
.plain{font:inherit;background:none;border:none;padding:.25rem 0;min-height:44px;text-decoration:underline}
.dt-languages button{font:inherit;text-transform:uppercase;min-width:2.55rem;text-decoration:none}
.dt-languages button[aria-current],.dt-languages button:hover{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:.32em}
button.secondary{color:var(--ink);background:var(--paper)}
button.secondary:enabled:hover{color:var(--paper)}
input:focus-visible,button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
[role=alert]{color:var(--error);font-weight:bold}
`;

const hidden = (name, value) => `<input type="hidden" name="${name}" value="${escape(value)}">`;
const providersByName = { google: 'Google', apple: 'Apple' };

export function render({ lang, screen, blueprint, csrf, nonce, account, client, organizationData, providers = [], linked = [], grants = [], email, code, error, signup, preferences, community, developers, studio }) {
  if (!Object.hasOwn(languages, lang)) lang = 'en';
  const t = { ...translations[lang], ...copy[lang] };
  const form = (body, style = '', multipart = false) => `<form method="post" class="${style}"${multipart ? ' enctype="multipart/form-data"' : ''}>${hidden('csrf', csrf)}${body}</form>`;
  const button = (action, label, style = 'dt-action', attributes = '') =>
    `<button type="submit" class="${style}" name="action" value="${action}"${attributes}>${label}</button>`;
  const picker = ['login', 'profile', 'consent', 'organizations', 'links'].includes(screen)
    ? `<nav class="dt-languages" aria-label="${t.language}">${Object.entries(languages).map(([id, name]) =>
      form(hidden('lang', id) + button('language', id, 'plain',
        ` lang="${id}" aria-label="${name}"${lang === id ? ' aria-current="page"' : ''}`))).join('')}</nav>` : '';
  const methods = Object.keys(providersByName).filter(id => providers.includes(id));
  // Serve provider artwork from DotTape so displaying a form contacts neither provider.
  const brands = 'https://auth.dottape.dev/brands/';
  function providerButton(action, id) {
    const label = t[action] + ' ' + providersByName[id];
    if (id === 'google') return button(action + '-google',
      `<img src="${brands}google.svg" width="20" height="20" alt="">${label}`, 'provider google');
    const asset = action === 'signup' ? 'sign-up' : 'sign-in';
    const alt = (action === 'signup' ? t.appleSignup : t.appleLogin) || label;
    return button(action + '-apple',
      `<img src="${brands}apple/${asset}-${lang}.png" width="320" height="48" alt="${alt}">`, 'provider apple');
  }
  const buttons = action => `<div class="providers">${methods.map(id => form(providerButton(action, id))).join('')}</div>`;
  const identity = account ? `<p>${t.identity} <strong>${escape(account.alias)}</strong>
    ${account.username ? ' · ' + escape(account.username) : ''}<br>${escape(account.email)}</p>` : '';
  const passkeys = passkeyView({ lang, screen, nonce });
  let title, content;
  switch (screen) {
    case 'login':
      title = signup ? t.new : t.title;
      content = '';
      if (methods.length) {
        const registration = `<p>${t.existing}</p>` + buttons('signup');
        content = signup
          ? registration + `<details><summary>${t.title}</summary>${buttons('login')}</details>`
          : buttons('login') + `<details><summary>${t.new}</summary>${registration}</details>`;
      }
      content += passkeys + `<p>${t.intro}</p>` + form(`<label>${t.email}<input type="email" name="email" maxlength="254"
        value="${escape(email)}" autocomplete="email" autocapitalize="none" required></label>
        ${button('send', t.send)}${button('existing', t.haveCode, 'dt-action secondary')}`, 'fields');
      break;
    case 'otp':
      title = t.verify;
      content = `<p>${t.enterCode} <strong>${escape(email)}</strong>. ${t.expires}</p>` + form(hidden('email', email) +
        `<label>${t.code}<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></label>
        ${button('verify', t.next)}`, 'fields') +
        (error ? '' : `<p>${t.resendHint}</p>`) +
        form(hidden('email', email) + button('change', t.change, 'plain'));
      break;
    case 'alias':
      title = t.new;
      content = `<p id="hint">${t.hint}</p>` + form(hidden('email', email) + hidden('code', code) +
        `<label>${t.public}<input name="alias" autocomplete="nickname" minlength="2" maxlength="32" aria-describedby="hint" required></label>
        ${button('register', t.create)}`, 'fields');
      break;
    case 'consent':
      title = t.consent + ' ' + escape(client);
      content = identity + (community || developers || studio ? `<ul><li>${studio ? t.studio : developers ? t.developers : t.community}</li></ul>` :
        `<ul><li>${t.read}</li><li>${t.write}</li>${preferences ? '<li>' + t.preferences + '</li>' : ''}</ul>`) +
        `<p>${t.duration}</p>` +
        form(button('allow', t.allow) + button('deny', t.deny, 'dt-action secondary'), 'actions') +
        form(button('logout', t.switch, 'plain')) + passkeys;
      break;
    case 'limited':
      title = t.limited;
      content = `<p><strong>${escape(account.alias)}</strong>${account.username ? ' · ' + escape(account.username) : ''}</p>` +
        (account.differentSession ? `<p role="alert">${t.different}</p>` : '') +
        `<p>${t.readonly}</p><a class="dt-action" href="https://auth.dottape.dev/account">${t.manage}</a>`;
      break;
    case 'organizations':
      title = organizationLabels[lang].title;
      content = organizationView(organizationData, { lang, form, hidden, button, escape, profile: t.profile });
      break;
    case 'links':
      title = linkLabels[lang].title;
      content = profileLinksView(organizationData, { lang, form, hidden, button, profile: t.profile });
      break;
    case 'profile': {
      title = t.profile;
      const accounts = Object.entries(providersByName).map(([id, name]) => {
        const connected = linked.includes(id);
        if (!connected && !providers.includes(id)) return '';
        const title = id === 'apple' ? t.appleAccount : name;
        const icon = `<img class="${id}-mark" width="36" height="36" alt="" src="${brands}${id}.svg">`;
        const status = connected ? `<span class="connected">${t.linked}</span>`
          : form(button('link-' + id, t.link, 'connect', ` aria-label="${t.link} ${title}"`));
        return `<div class="row method"><strong>${icon}${title}</strong>${status}</div>`;
      }).join('');
      const apps = grants.map(grant => `<div class="row"><strong>${escape(grant.name)}</strong>${form(
        hidden('client_id', grant.clientId) + button('revoke', t.revoke, 'plain'))}</div>`).join('');
      content = identity + `<p><a href="https://account.dottape.dev/links">${linkLabels[lang].title}</a></p><p><a href="https://account.dottape.dev/organizations">${organizationLabels[lang].title}</a></p>` +
        passkeys + (accounts ? `<h2>${t.methods}</h2>${accounts}` : '') +
        `<h2>${t.apps}</h2>${apps || '<p>' + t.empty + '</p>'}` + form(button('logout', t.logout, 'plain'));
      break;
    }
    default: throw new Error('Unsupported identity screen');
  }
  const alert = error ? `<p role="alert">${escape(Object.hasOwn(t, error) ? t[error] : t.error)}</p>` : '';
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><title>${title} · DotTape</title>
<style>${String(blueprint ?? '').replaceAll('<', '\\3c ')}${css}</style></head>
<body><div class="dt-frame"><header><span class="dt-brand" aria-label="DotTape"><span>.</span>tape</span>${picker}</header>
<main><h1>${title}</h1>${alert}${content}</main><footer><span class="dt-kicker">${['profile', 'limited', 'organizations', 'links'].includes(screen) ? 'account.dottape.dev' : 'auth.dottape.dev'}</span>
<a href="https://dottape.dev${lang === 'en' ? '' : '/' + lang}/privacy/">${t.privacy}</a></footer></div></body></html>`;
}
