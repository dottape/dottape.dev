import { preferredLanguage } from './locale.mjs';

const messages = {
  en: {
    login: 'Sign in with', signup: 'Create a .tape account with', link: 'Link to .tape using',
    linked: 'Use a provider you already linked to .tape.',
    existing: 'Already have a .tape account? Cancel and sign in to that account to link it.',
    verify: 'Verify the email of your existing .tape account before linking. Your username and posts stay with this account.',
    grant: 'Allow Unstream to read your profile, vote, comment and submit private or public feedback on the Unstream board for seven days.',
    send: 'Send verification code', code: 'Enter the six-digit code sent to your .tape email',
    confirm: 'Verify and link', next: 'Continue with', cancel: 'Cancel',
    error: 'Unable to complete sign-in. Return to the app and try again.',
  },
  it: {
    login: 'Accedi con', signup: 'Crea un account .tape con', link: 'Collega a .tape il tuo account',
    linked: 'Scegli un servizio che hai già collegato a .tape.',
    existing: 'Hai già un account .tape? Annulla e accedi a quell’account per collegarlo.',
    verify: 'Verifica l’email del tuo account .tape prima di collegarlo. Il nome utente e i post resteranno associati a questo account.',
    grant: 'Per sette giorni Unstream potrà leggere il tuo profilo, votare, commentare e inviare feedback privati o pubblici nella sezione Unstream a tuo nome.',
    send: 'Invia codice di verifica', code: 'Inserisci il codice di sei cifre inviato all’email del tuo account .tape',
    confirm: 'Verifica e collega', next: 'Continua con', cancel: 'Annulla',
    error: 'Impossibile completare l’accesso. Torna all’app e riprova.',
  },
  fr: {
    login: 'Se connecter avec', signup: 'Créer un compte .tape avec', link: 'Associer à .tape votre compte',
    linked: 'Utilisez un service déjà associé à votre compte .tape.',
    existing: 'Vous avez déjà un compte .tape ? Annulez et connectez-vous à ce compte pour l’associer.',
    verify: 'Vérifiez l’adresse e-mail de votre compte .tape avant de l’associer. Votre nom d’utilisateur et vos publications resteront liés à ce compte.',
    grant: 'Pendant sept jours, Unstream pourra lire votre profil, voter, commenter et envoyer des avis privés ou publics en votre nom dans la rubrique Unstream.',
    send: 'Envoyer le code de vérification', code: 'Saisissez le code à six chiffres envoyé à l’adresse de votre compte .tape',
    confirm: 'Vérifier et associer', next: 'Continuer avec', cancel: 'Annuler',
    error: 'Connexion impossible. Revenez dans l’application et réessayez.',
  },
  es: {
    login: 'Inicia sesión con', signup: 'Crea una cuenta .tape con', link: 'Vincula a .tape tu cuenta de',
    linked: 'Usa un servicio que ya hayas vinculado a .tape.',
    existing: '¿Ya tienes una cuenta .tape? Cancela e inicia sesión en esa cuenta para vincularla.',
    verify: 'Verifica el correo de tu cuenta .tape antes de vincularla. Tu nombre de usuario y tus publicaciones seguirán asociados a esta cuenta.',
    grant: 'Durante siete días, Unstream podrá leer tu perfil, votar, comentar y enviar opiniones públicas o privadas en tu nombre en la sección de Unstream.',
    send: 'Enviar código de verificación', code: 'Introduce el código de seis cifras enviado al correo de tu cuenta .tape',
    confirm: 'Verificar y vincular', next: 'Continuar con', cancel: 'Cancelar',
    error: 'No se ha podido iniciar sesión. Vuelve a la aplicación e inténtalo de nuevo.',
  },
};

export function failure(request, status) {
  const lang = preferredLanguage(request.headers.get('accept-language'));
  return new Response(messages[lang].error, { status, headers: { 'Content-Language': lang } });
}

export function consent(request, row, blueprint = '', otp = false) {
  const lang = preferredLanguage(request.headers.get('accept-language'));
  const t = messages[lang];
  const provider = row.provider === 'apple' ? 'Apple' : 'Google';
  const link = row.intent === 'link';
  const title = t[row.intent] + ' ' + provider;
  const explanation = link ? t.verify : row.intent === 'signup' ? t.existing : t.linked;
  const label = link ? (otp ? t.confirm + ' ' + provider : t.send) : t.next + ' ' + provider;
  return new Response(`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · DotTape</title><style>${blueprint}
*{box-sizing:border-box}body{color:var(--ink);background:var(--paper);font:1rem/1.5 var(--sans);margin:0}
main.dt-frame{max-width:42rem;padding-block:clamp(1.5rem,7vh,5rem)}header{border-bottom:var(--plate-rule);padding-bottom:1.2rem}
h1{font-size:clamp(2.4rem,9vw,4rem);line-height:1.04;letter-spacing:var(--display-tracking);text-wrap:balance;overflow-wrap:anywhere}
form{display:flex;flex-wrap:wrap;gap:1rem}label{width:100%}input{display:block;font:1rem var(--mono);letter-spacing:.25em;padding:.7rem;width:10rem;background:var(--paper);color:var(--ink);border:var(--plate-rule)}
button[value=deny]{background:var(--paper);color:var(--ink)}button[value=deny]:enabled:hover{color:var(--paper)}
</style><main class="dt-frame"><header><span class="dt-brand" aria-label="DotTape"><span>.</span>tape</span></header>
<h1>${title}</h1><p>${explanation}</p><p>${t.grant}</p>
<form method="post">${otp ? `<label>${t.code}<input required name="otp" pattern="[0-9]{6}" maxlength="6" inputmode="numeric" autocomplete="one-time-code"></label>` : ''}
<button class="dt-action" name="choice" value="allow">${label}</button><button class="dt-action" name="choice" value="deny" formnovalidate>${t.cancel}</button></form></main></html>`,
    { headers: { 'Content-Language': lang, 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'", 'X-Frame-Options': 'DENY' } });
}
