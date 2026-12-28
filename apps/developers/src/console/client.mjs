import { validCallback, matchesReturn } from '../../callback.mjs';
import { labels } from './labels.mjs';
import { permissionChoices, validConsent } from './permissions.mjs';

const root = document.querySelector('[data-console]');
const t = labels(root.dataset.console);
const find = selector => root.querySelector(selector);
const area = find('.dc-workspace');
const account = find('.dc-account');
const login = find('.dc-login');
const status = find('.dc-status');
const error = find('.dc-error');
const dialog = find('dialog');
const secret = find('dialog code');
const params = new URLSearchParams(location.search);
const consentId = params.get('consent');
const badConsent = consentId !== null && (params.getAll('consent').length !== 1 || !/^[A-Za-z0-9_-]{1,128}$/.test(consentId));
const session = new URL('/manage/session', location.origin);
let busy = false;

if (consentId !== null) {
  find('h1').textContent = t.consent;
  find('.dc-intro p').hidden = find('.dc-intro a').hidden = true;
  find('.dc-login p').textContent = t.loginConsent;
  const link = find('.dc-login a');
  const target = new URL(link.href);
  target.searchParams.set('consent', consentId);
  link.href = target.href;
  session.searchParams.set('consent', consentId);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label, click, primary = false) {
  const node = element('button', label, primary ? 'dc-primary' : '');
  node.type = click ? 'button' : 'submit';
  if (click) node.addEventListener('click', click);
  return node;
}

function actions(...buttons) {
  const bar = element('div', undefined, 'dc-actions');
  bar.append(...buttons);
  return bar;
}

function details(rows) {
  const list = element('dl');
  for (const [label, value] of rows) {
    if (!value) continue;
    const field = element('dd', value);
    field.dir = 'ltr';
    list.append(element('dt', label), field);
  }
  return list;
}

function field(name, label, min, max) {
  const wrapper = element('label', label);
  const input = element(['purpose', 'sharing'].includes(name) ? 'textarea' : 'input');
  if (name === 'callback') {
    input.type = 'url';
    input.spellcheck = false;
    input.dir = 'ltr';
  }
  input.name = name;
  input.minLength = min;
  input.maxLength = max;
  input.required = true;
  input.autocomplete = 'off';
  input.addEventListener('input', () => input.setCustomValidity(''));
  wrapper.append(input);
  return wrapper;
}

function registration(app) {
  const form = element('form');
  form.method = 'post';
  let selection;
  if (app) form.append(element('p', t.requestHelp));
  else form.append(field('name', t.name, 2, 60));
  form.append(field('callback', t.callback, 1, 512));
  if (app) {
    const permissions = element('fieldset');
    permissions.append(element('legend', t.permissions), element('p', t.subject));
    selection = permissionChoices(permissions, t);
    permissions.append(element('small', t.readOnly));
    form.append(permissions, field('purpose', t.purpose, 10, 500), field('sharing', t.sharing, 5, 500));
  }
  form.append(element('small', t.mobile));
  if (!app) form.append(element('small', t.local));
  form.append(actions(button(app ? t.send : t.createButton, null, true)));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = app ? { id: app.id } : {};
    if (app) data.scopes = selection().scopes;
    for (const input of form.querySelectorAll('input:not([type=checkbox]), textarea')) {
      const value = input.value.trim();
      if (value.length < input.minLength) input.setCustomValidity(t.badLength);
      if (input.name === 'callback' && !validCallback(value, !app)) input.setCustomValidity(t.badUrl);
      if (!input.reportValidity()) return;
      data[input.name] = value;
    }
    submit(app ? 'request' : 'create', data, app ? t.submitted : '');
  });
  return form;
}

function clientPanel(app, stage) {
  const client = app[stage];
  const panel = element('section', undefined, 'dc-client');
  const heading = element('h4', t[stage]);
  heading.append(element('span', client.enabled ? t.enabled : t.disabled, 'dc-state'));
  panel.append(heading, details([[t.clientId, client.clientId], [t.callback, client.callback]]));
  if (client.enabled) {
    const body = { id: app.id, stage };
    const prefix = app.name + ' · ' + t[stage] + '\n\n';
    panel.append(actions(
      button(client.hasKey ? t.rotate : t.issue, () => {
        if (!client.hasKey || confirm(prefix + t.replaceWarning)) submit('rotate', body);
      }),
      button(t.disable, () => {
        if (confirm(prefix + t.disableWarning)) submit('disable', body, t.disabledNotice);
      }),
    ));
  }
  return panel;
}

function testers(app) {
  const box = element('section', undefined, 'dc-client');
  box.append(element('h4', t.testers), element('p', t.testersHelp));
  for (const username of app.testers) {
    const remove = button(t.remove, () => {
      if (confirm(t.remove + ' @' + username + '?')) submit('tester', { id:app.id, username, add:false }, t.removed);
    });
    remove.setAttribute('aria-label', t.remove + ' @' + username);
    box.append(actions(element('code', '@' + username), remove));
  }
  const form = element('form');
  form.method = 'post';
  form.append(field('username', t.handle, 3, 25), actions(button(t.add, null, true)));
  const input = form.elements.namedItem('username');
  input.autocapitalize = 'none';
  input.spellcheck = false;
  input.pattern = '@?[a-zA-Z][a-zA-Z0-9_]{2,23}';
  form.addEventListener('submit', event => {
    event.preventDefault();
    const username = input.value.toLowerCase().replace(/^@/, '');
    submit('tester', { id:app.id, username, add:true }, t.added);
  });
  box.append(form);
  return box;
}

function application(app) {
  const row = element('article');
  const heading = element('h3', app.name);
  heading.append(element('span', t[app.stage], 'dc-state'));
  row.append(heading, clientPanel(app, 'sandbox'));
  if (app.sandbox.enabled) row.append(testers(app));
  if (app.stage === 'production' && app.production) row.append(clientPanel(app, 'production'));
  if (app.stage === 'pending' || app.stage === 'rejected') {
    if (app.production) row.append(details([[t.callback, app.production.callback]]));
    if (app.stage === 'pending') row.append(element('small', t.pendingHint));
  }
  if (app.purpose) row.append(details(declaration(app)));
  if (app.sandbox.enabled && ['sandbox', 'rejected'].includes(app.stage)) {
    const request = element('details');
    request.append(element('summary', t.request), registration(app));
    row.append(request);
  }
  return row;
}

function permissions(scopes, stage) {
  const values = [t.subject];
  if (scopes.includes('alias')) values.push(stage === 'sandbox' ? t.simulatedAlias : t.accountAlias);
  if (scopes.includes('organizations:read')) {
    values.push(t.organizationNames);
    if (stage === 'sandbox') values.push(t.simulatedOrganizations);
  }
  if (scopes.includes('memberships:read')) values.push(t.organizationRole);
  if (scopes.includes('members:read')) values.push(t.organizationRoster);
  if (scopes.includes('organization-profiles:read')) values.push(t.publicIdentity);
  return values.join(' · ') + '. ' + t.readOnly;
}

function declaration(app) {
  return [[t.permissions, permissions(app.scopes, app.stage)], [t.use, app.purpose], [t.recipients, app.sharing]];
}

function connection(item) {
  const row = element('article');
  const heading = element('h3', item.name);
  heading.append(element('span', t[item.stage], 'dc-state'));
  row.append(heading, details([[t.permissions, permissions(item.scopes, item.stage)]]),
    actions(button(t.disconnect, () => {
      if (confirm(item.name + ' · ' + t[item.stage] + '\n' + t.disconnectWarning)) {
        submit('disconnect', { id: item.id }, t.disconnected);
      }
    })));
  return row;
}

function consent(request) {
  const panel = element('section', undefined, 'dc-consent');
  panel.append(element('span', t[request.stage], 'dc-state'), element('h2', request.name),
    details([...declaration(request), [t.returnTo, request.callback]]), element('p', t.privacy));
  const decide = (accept, selection) => submit('consent', { id: request.id, accept, ...selection }, '', request);
  const choices = [button(t.deny, () => decide(false))];
  if (request.scopes.includes('organizations:read')) {
    const options = element('fieldset');
    options.append(element('legend', t.optionalData));
    const selection = permissionChoices(options, t, request);
    panel.append(options);
    choices.push(button(t.allowSelection, () => decide(true, selection()), true));
  } else if (request.scopes.includes('alias')) {
    choices.push(button(t.allowId, () => decide(true, { scopes: ['profile'] })));
    choices.push(button(t.allowBoth, () => decide(true), true));
  } else {
    choices.push(button(t.allowId, () => decide(true), true));
  }
  panel.append(actions(...choices));
  return panel;
}

function signedOut() {
  area.replaceChildren();
  account.hidden = true;
  find('.dc-account strong').textContent = '';
  login.hidden = false;
}

function render(data) {
  if (!data.user) return signedOut();
  account.hidden = false;
  login.hidden = true;
  find('.dc-account strong').textContent = data.user.alias;
  if (consentId !== null) {
    const request = data.consent;
    const valid = consentId && request?.id === consentId && ['sandbox', 'production'].includes(request.stage)
      && validConsent(request);
    area.replaceChildren(valid ? consent(request) : element('p', t.expired));
    return;
  }
  const apps = element('section', undefined, 'dc-apps');
  apps.append(element('h2', t.list));
  if (data.apps.length) apps.append(...data.apps.map(application));
  else apps.append(element('p', t.empty));
  apps.append(element('h2', t.connections));
  if (data.connections?.length) apps.append(...data.connections.map(connection));
  else apps.append(element('p', t.noConnections));
  if (data.organizations?.length) {
    apps.append(element('h2', t.organizations));
    for (const app of data.organizations) {
      const row = element('section', undefined, 'dc-client');
      const mobile = ['unstream-ios', 'unstream-android'].includes(app.clientId);
      const label = app.name + (mobile ? ' · ' + t.tablets : '');
      row.append(element('h3', app.organization + ' / ' + label));
      if (app.clientId) {
        row.append(element('p', app.enabled ? t.enabled : t.disabled),
          details([[t.clientId, app.clientId], [t.callback, app.callback]]));
      } else {
        row.append(element('p', t.website), element('code', app.callback));
      }
      apps.append(row);
    }
  }
  const create = element('section', undefined, 'dc-create');
  create.append(element('h2', t.create), data.apps.length >= 20 ? element('p', t.maxApps) : registration());
  area.replaceChildren(apps, create);
}

function fail(text) {
  status.textContent = '';
  error.hidden = false;
  const message = find('.dc-error p');
  message.textContent = text;
  message.focus();
}

async function refresh(message = '') {
  if (badConsent) {
    login.hidden = true;
    area.replaceChildren(element('p', t.expired));
    return;
  }
  error.hidden = true;
  status.textContent = t.loading;
  try {
    const response = await fetch(session, { cache: 'no-store', redirect: 'error' });
    if (response.status === 401) signedOut();
    else {
      if (!response.ok) throw new Error();
      render(await response.json());
    }
    status.textContent = message;
    if (message) status.focus();
  } catch {
    fail(t.unavailable);
  }
}

async function submit(action, body, notice, request) {
  if (busy) return;
  busy = true;
  error.hidden = true;
  status.textContent = '';
  area.inert = account.inert = true;
  area.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch('/manage/' + action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), cache: 'no-store', redirect: 'error',
    });
    const data = await response.json();
    if (response.status === 401 || data.error === 'unauthorized') return signedOut();
    if (!response.ok || !data.ok) {
      const messages = { invalid: t.invalid, forbidden: t.forbidden, limit: t.limit,
        conflict: t.conflict, not_found: request ? t.expired : action === 'tester' ? t.noTester : t.conflict };
      return fail(Object.hasOwn(messages, data.error) ? messages[data.error] : t.failure);
    }
    if (request) {
      if (!matchesReturn(request.callback, data.redirect, request.stage === 'sandbox')) throw new Error();
      location.assign(data.redirect);
      return;
    }
    if (action === 'logout') return signedOut();
    if (data.key) {
      secret.textContent = data.key;
      dialog.showModal();
    }
    await refresh(notice);
  } catch {
    fail(t.failure);
  } finally {
    area.inert = account.inert = false;
    area.removeAttribute('aria-busy');
    busy = false;
  }
}

find('.dc-account button').addEventListener('click', () => submit('logout', {}));
find('.dc-error button').addEventListener('click', () => location.reload());
find('[data-copy]').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(secret.textContent);
    find('dialog [role=status]').textContent = t.copied;
  } catch {
    find('dialog [role=status]').textContent = t.manual;
  }
});
find('[data-saved]').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  secret.textContent = '';
  find('dialog [role=status]').textContent = '';
});
window.addEventListener('pagehide', () => {
  secret.textContent = '';
  dialog.close();
  signedOut();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refresh();
});
refresh();
