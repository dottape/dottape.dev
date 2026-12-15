export {};

const root = document.querySelector<HTMLElement>('#claim')!;
const fieldset = root.querySelector('fieldset')!;
const element = (id: string) => root.querySelector<HTMLElement>('#claim-' + id)!;
const username = element('username') as HTMLInputElement;
const email = element('email') as HTMLInputElement;
const code = element('code') as HTMLInputElement;
const status = element('status');
const error = element('error');
const handle = element('handle');
const messages: Record<string,string> = JSON.parse(root.dataset.messages!);
const details = element('details') as HTMLDetailsElement;
const roles = Array.from(details.querySelectorAll<HTMLInputElement>('input[name="roles"]'));
const contactEmail = element('contact-email') as HTMLInputElement;
const contactUrl = element('contact-url') as HTMLInputElement;
const lang = root.dataset.lang;
const valid = /^[a-z][a-z0-9_]{2,23}$/;
// The fragment is a suggestion only. Never submit it or share it with the API on arrival.
if (location.hash.startsWith('#claim?')) {
  const suggested = new URLSearchParams(location.hash.slice('#claim?'.length)).get('username');
  history.replaceState(history.state, '', '#claim');
  if (suggested && valid.test(suggested)) username.value = suggested;
  root.scrollIntoView();
}
let signedIn = false;
let chosen = '';
let nextFocus: HTMLElement | undefined;
function restoreFocus() { nextFocus?.focus(); }

type Profile = { roles: string[]; contactEmail: string; contactUrl: string };
function fillProfile(profile?: Profile) {
  for (const role of roles) role.checked = profile?.roles.includes(role.value) ?? false;
  contactEmail.value = profile?.contactEmail ?? '';
  contactUrl.value = profile?.contactUrl ?? '';
}

function readProfile(): Profile {
  const url = contactUrl.value.trim();
  if (url) {
    if (!/^https:\/\/[^/?#@]+(?:[/?#]|$)/i.test(url) || /[\s<>"\\]/.test(url) || !URL.canParse(url)) {
      throw new Error('invalid_profile');
    }
    const site = new URL(url);
    if (!site.hostname || site.username || site.password) throw new Error('invalid_profile');
  }
  return {
    roles: roles.filter(role => role.checked).map(role => role.value),
    contactEmail: contactEmail.value.trim(), contactUrl: url,
  };
}

type Step = 'choose' | 'email' | 'verify' | 'confirm' | 'claimed' | 'unavailable';
function show(step: Step) {
  root.dataset.step = step;
  element('choose').hidden = step !== 'choose';
  element('signin').hidden = step !== 'email';
  element('otp').hidden = step !== 'verify';
  element('profile').hidden = step !== 'confirm' && step !== 'claimed';
  element('save').hidden = step !== 'claimed';
  if (!signedIn || step === 'unavailable') {
    fillProfile();
    details.open = false;
  }
  element('confirm').hidden = step !== 'confirm';
  element('claimed').hidden = step !== 'claimed';
  element('edit').hidden = !['email','verify','confirm'].includes(step);
  element('logout').hidden = !signedIn;
  element('retry').hidden = step !== 'unavailable';
  element('limit').hidden = step !== 'choose' && step !== 'confirm';
  handle.hidden = step === 'choose' || step === 'unavailable';
  handle.textContent = handle.hidden ? '' : '@' + chosen;
  if (step !== 'verify') code.value = '';
  if (step !== 'email' && step !== 'verify') email.value = '';
  if (step === 'claimed') username.value = '';
  nextFocus = { choose:username, email, verify:code, confirm:handle, claimed:handle, unavailable:element('retry') }[step];
}

async function request(action: 'username' | 'username/profile' | 'code' | 'verify' | 'logout', body?: object) {
  const account = action === 'username' || action === 'username/profile';
  const response = await fetch('/api/community/' + action + (account ? '' : '?rfc=0006'), {
    method: body ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin', redirect: 'error',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(account ? body : { ...body, lang }) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function claimed(value: unknown, profile?: Profile) {
  if (typeof value !== 'string' || !valid.test(value)) throw new Error('unavailable');
  signedIn = true;
  chosen = value;
  fillProfile(profile);
  details.open = false;
  show('claimed');
}

async function load() {
  const state = await request('username');
  if (state.ready !== true || typeof state.signedIn !== 'boolean') throw new Error('unavailable');
  signedIn = state.signedIn;
  if (signedIn && state.username !== null) claimed(state.username,state.profile);
  else if (!chosen) show('choose');
  else show(signedIn ? 'confirm' : 'email');
}

async function run(action: () => void | Promise<void>, initial = false) {
  if (!initial && fieldset.disabled) return;
  nextFocus = undefined;
  fieldset.disabled = true;
  error.textContent = '';
  status.textContent = messages.busy;
  try {
    await action();
    status.textContent = action === saveProfile ? messages.saved : '';
  } catch (reason) {
    status.textContent = '';
    const key = reason instanceof Error && Object.hasOwn(messages,reason.message) ? reason.message : 'unavailable';
    if (key === 'unauthorized') {
      if (root.dataset.step === 'claimed') chosen = '';
      signedIn = false;
      show(chosen ? 'email' : 'choose');
    } else if (['username_taken','reserved_username','invalid_username'].includes(key)) {
      show('choose');
    } else if (key === 'invalid_profile') {
      details.open = true;
      nextFocus = contactUrl.value ? contactUrl : contactEmail;
    } else if (key === 'unavailable') {
      show('unavailable');
    } else if (root.dataset.step === 'verify') {
      code.value = '';
      nextFocus = code;
    } else nextFocus = email;
    error.textContent = messages[key];
  } finally {
    fieldset.disabled = false;
    if (!initial) restoreFocus();
  }
}

function submit(form: string, action: () => void | Promise<void>) {
  element(form).onsubmit = event => {
    event.preventDefault();
    void run(action);
  };
}
submit('choose', () => {
  const raw = username.value.trim().replace(/^@/,'');
  if (!/^[A-Za-z][A-Za-z0-9_]{2,23}$/.test(raw)) throw new Error('invalid_username');
  chosen = raw.toLowerCase();
  username.value = chosen;
  show(signedIn ? 'confirm' : 'email');
});
submit('signin', async () => {
  await request('code', { email:email.value.trim() });
  show('verify');
});
submit('otp', async () => {
  await request('verify', { email:email.value.trim(), code:code.value, alias:'DotTape listener' });
  code.value = email.value = '';
  await load();
  if (!signedIn) throw new Error('unavailable');
});
async function saveProfile() {
  const result = await request('username/profile', readProfile());
  fillProfile(result.profile);
  nextFocus = element('save');
}
async function confirmUsername() {
  const profile = readProfile();
  const hasDetails = profile.roles.length || profile.contactEmail || profile.contactUrl;
  try {
    const result = await request('username', { username:chosen, profile:hasDetails ? profile : undefined });
    claimed(result.username,result.profile);
  } catch (reason) {
    if (!(reason instanceof Error) || reason.message !== 'already_claimed') throw reason;
    await load();
  }
}
element('profile').onsubmit = event => {
  event.preventDefault();
  if (root.dataset.step === 'claimed') void run(saveProfile);
  else if (root.dataset.step === 'confirm' && event.submitter === element('confirm')) void run(confirmUsername);
};
element('clear').onclick = () => {
  fillProfile();
  status.textContent = error.textContent = '';
  roles[0].focus();
};
element('change-email').onclick = () => run(() => show('email'));
element('edit').onclick = () => run(() => {
  chosen = '';
  show('choose');
});
element('logout').onclick = () => run(async () => {
  await request('logout', {});
  signedIn = false;
  chosen = username.value = '';
  show('choose');
});
element('retry').onclick = () => run(load);
// A restored document can outlive a session that was signed out in another tab.
window.addEventListener('pageshow', event => {
  if (event.persisted) {
    signedIn = false;
    chosen = username.value = '';
    show('choose');
    void run(load,true);
  }
});
void run(load,true);
