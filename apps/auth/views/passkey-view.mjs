const labels = {
  en: {
    login: 'Sign in with a passkey', title: 'Passkeys', add: 'Add a passkey',
    hint: 'Next time, sign in with your face, fingerprint or device PIN. Email codes still work.',
    key: 'Passkey', name: 'Passkey name', rename: 'Rename', remove: 'Remove',
    confirm: 'Remove this passkey from your .tape account?', saved: 'Passkeys updated.',
    stale: 'Sign out and sign in again to manage passkeys or link an account.',
    cancelled: 'Passkey request cancelled or timed out.', failure: 'Couldn’t complete the passkey request. Try again.',
    fallback: 'You can also sign in by email.',
  },
  it: {
    login: 'Accedi con una passkey', title: 'Passkey', add: 'Aggiungi una passkey',
    hint: 'La prossima volta accedi con il volto, l’impronta o il PIN del dispositivo. Puoi sempre usare il codice via email.',
    key: 'Passkey', name: 'Nome della passkey', rename: 'Rinomina', remove: 'Rimuovi',
    confirm: 'Vuoi rimuovere questa passkey dal tuo account .tape?', saved: 'Passkey aggiornate.',
    stale: 'Per gestire le passkey o collegare un account, esci e accedi di nuovo.',
    cancelled: 'Richiesta annullata o scaduta.', failure: 'Impossibile completare la richiesta della passkey. Riprova.',
    fallback: 'Puoi anche accedere via email.',
  },
  fr: {
    login: 'Se connecter avec une clé d’accès', title: 'Clés d’accès', add: 'Ajouter une clé d’accès',
    hint: 'La prochaine fois, utilisez votre visage, votre empreinte ou le code de votre appareil. Le code par e-mail reste disponible.',
    key: 'Clé d’accès', name: 'Nom de la clé', rename: 'Renommer', remove: 'Supprimer',
    confirm: 'Supprimer cette clé d’accès de votre compte .tape ?', saved: 'Clés d’accès mises à jour.',
    stale: 'Déconnectez-vous puis reconnectez-vous pour gérer vos clés d’accès ou associer un compte.',
    cancelled: 'Demande annulée ou expirée.', failure: 'Impossible de terminer la demande de clé d’accès. Réessayez.',
    fallback: 'Vous pouvez aussi vous connecter par e-mail.',
  },
  es: {
    login: 'Acceder con una llave de acceso', title: 'Llaves de acceso', add: 'Añadir una llave de acceso',
    hint: 'La próxima vez usa tu rostro, tu huella o el PIN del dispositivo. Puedes seguir usando el código por correo.',
    key: 'Llave de acceso', name: 'Nombre de la llave', rename: 'Cambiar nombre', remove: 'Eliminar',
    confirm: '¿Quieres eliminar esta llave de acceso de tu cuenta .tape?', saved: 'Llaves de acceso actualizadas.',
    stale: 'Cierra sesión y vuelve a entrar para gestionar tus llaves de acceso o vincular una cuenta.',
    cancelled: 'Solicitud cancelada o caducada.', failure: 'No se pudo completar la solicitud de la llave de acceso. Inténtalo de nuevo.',
    fallback: 'También puedes acceder por correo electrónico.',
  },
};

// These scripts run only inside the nonce-authorized issuer page. No automatic
// credential prompt, and no submit handlers on email, sign-up or consent forms.
const common = `
  const root = document.currentScript.previousElementSibling;
  const status = root.querySelector('[role=status]');
  const actions = root.querySelector('[data-actions]');
  const PK = window.PublicKeyCredential;
  if (!PK?.prototype?.toJSON || !navigator.credentials) return;
  async function post(action, body = {}) {
    const response = await fetch(endpoint + action, {
      method: 'POST', credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (!response.ok) throw response.status;
    return response.json();
  }
  async function run(task) {
    if (actions.inert) return;
    actions.inert = true;
    status.textContent = '';
    try {
      await task();
    } catch (error) {
      if (error === 401 && screen !== 'login') {
        actions.hidden = true;
        status.textContent = t.stale;
      } else {
        status.textContent = (error?.name === 'NotAllowedError' || error?.name === 'AbortError'
          ? t.cancelled : t.failure) + (screen === 'login' ? ' ' + t.fallback : '');
      }
    } finally {
      actions.inert = false;
    }
  }
`;

const login = `
  if (!PK.parseRequestOptionsFromJSON || !navigator.credentials.get) return;
  root.hidden = false;
  const context = hosted ? { challenge, flow } : {};
  actions.querySelector('button').addEventListener('click', () => run(async () => {
    const options = await post('authenticate-options', context);
    const credential = await navigator.credentials.get({ publicKey: PK.parseRequestOptionsFromJSON(options) });
    const result = await post('authenticate', { ...context, response: credential.toJSON() });
    if (hosted) {
      if (!/^[A-Za-z0-9_-]{43}$/.test(result.code || '')) throw new Error();
      window.dispatchEvent(new CustomEvent('dottape-passkey', { detail: { code: result.code } }));
    } else {
      if (result.ok !== true) throw new Error();
      location.replace(location.href);
    }
  }));
`;

const manage = `
  if (!PK.parseCreationOptionsFromJSON || !navigator.credentials.create) return;
  const consent = screen === 'consent';
  const list = actions.querySelector('[data-list]');
  let count = 0;
  function row({ id, name }, index) {
    const item = root.querySelector('template').content.cloneNode(true);
    const input = item.querySelector('input');
    input.value = name || t.key + ' ' + (index + 1);
    item.querySelector('[data-passkey=rename]').addEventListener('click', () => {
      input.value = input.value.trim();
      if (input.reportValidity()) run(() => change('rename', { id, name: input.value }));
    });
    item.querySelector('[data-passkey=delete]').addEventListener('click', () => {
      if (window.confirm(t.confirm)) run(() => change('delete', { id }));
    });
    return item;
  }
  async function refresh() {
    const { passkeys, fresh } = await post('list');
    count = passkeys.length;
    if (consent && (count || !fresh)) return;
    root.hidden = false;
    if (!fresh) throw 401;
    if (!consent) list.replaceChildren(...passkeys.map(row));
    actions.hidden = false;
  }
  async function change(action, body) {
    const result = await post(action, body);
    if (result.ok !== true) throw new Error();
    if (consent) actions.hidden = true;
    else await refresh();
    status.textContent = t.saved;
  }
  actions.querySelector('[data-passkey=add]').addEventListener('click', () => run(async () => {
    const options = await post('register-options');
    const credential = await navigator.credentials.create({ publicKey: PK.parseCreationOptionsFromJSON(options) });
    await change('register', { response: credential.toJSON(), name: t.key + ' ' + (count + 1) });
  }));
  if (!consent) {
    actions.hidden = true;
    root.hidden = false;
  }
  run(refresh);
`;

export function passkeyView({ lang, screen, nonce, endpoint = '/api/community/passkey/', hosted = false, challenge, flow }) {
  if (hosted && ![challenge, flow].every(value => typeof value === 'string' && /^[\w-]{43}$/.test(value))) return '';
  if (!nonce || !/^[A-Za-z0-9+/_=-]+$/.test(nonce) || !['login', 'profile', 'consent'].includes(screen)) return '';
  const t = Object.hasOwn(labels, lang) ? labels[lang] : labels.en;
  const profile = screen === 'profile';
  const config = JSON.stringify({ screen, t, hosted, endpoint, challenge, flow }).replaceAll('<', '\\u003c');
  const controls = screen === 'login'
    ? `<button type="button" class="dt-action" data-passkey="login">${t.login}</button>`
    : `<p>${t.hint}</p><button type="button" class="dt-action secondary" data-passkey="add">${t.add}</button>`;
  const editor = profile ? `<div data-list></div><template><div class="row">
    <label>${t.name}<input autocomplete="off" maxlength="48" required></label>
    <button type="button" class="plain" data-passkey="rename">${t.rename}</button>
    <button type="button" class="plain" data-passkey="delete">${t.remove}</button>
  </div></template>` : '';
  return `<section data-passkeys hidden>${profile ? '<h2>' + t.title + '</h2>' : ''}
    <div data-actions>${controls}${editor}</div><p role="status"></p></section>
    <script nonce="${nonce}">(({ screen, t, hosted, endpoint, challenge, flow }) => {
      ${common}${screen === 'login' ? login : manage}
    })(${config});</script>`;
}
