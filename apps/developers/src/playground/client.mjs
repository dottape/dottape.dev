import { readURL, sample } from './model.mjs';

function mount(root) {
  const toolbar = root.querySelector('.pg-search');
  const search = toolbar.querySelector('input');
  const filter = toolbar.querySelector('select');
  const list = root.querySelector('.pg-list');
  const links = [...list.querySelectorAll('a')];
  const panels = [...root.querySelectorAll('.pg-panel')];
  const live = root.querySelector('.pg-live');
  const status = live.querySelector('output');
  const body = live.querySelector('pre');
  const headers = live.querySelector('details');
  const notice = root.querySelector('.pg-announce');
  let active;
  let pending;

  function reset() {
    pending?.abort();
    pending = null;
    live.hidden = true;
    notice.textContent = '';
  }

  function show(link) {
    reset();
    active = panels[links.indexOf(link)];
    for (const panel of panels) panel.hidden = panel !== active;
    for (const anchor of links) {
      if (anchor === link) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    }
    for (const select of active.querySelectorAll('select[data-choices]')) {
      const template = document.getElementById(select.dataset.choices);
      select.append(template.content.cloneNode(true));
      delete select.dataset.choices;
    }
  }

  function narrow() {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    for (const link of links) {
      const haystack = (link.textContent + ' ' + link.dataset.keywords).toLowerCase();
      link.hidden = Boolean(filter.value && filter.value !== link.dataset.method) ||
        !terms.every(term => haystack.includes(term));
    }
    const matches = links.filter(link => !link.hidden);
    toolbar.querySelector('[role=status]').textContent = matches.length + ' / ' + links.length;
    list.querySelector('p').hidden = matches.length > 0;
    if (!matches.length) {
      reset();
      active.hidden = true;
    } else if (active.hidden || !matches.some(link => link.hash === '#' + active.id)) show(matches[0]);
  }

  function fromHash() {
    const match = links.find(link => link.hash === location.hash) ?? links[0];
    if (match.hidden) {
      search.value = filter.value = '';
      narrow();
    }
    show(match);
    list.scrollTop = match.offsetTop - list.clientHeight / 3;
  }

  function values(panel) {
    return [...panel.querySelectorAll('[name]')].map(field => [field.name, field.value]);
  }

  async function send(panel, button) {
    if (![...panel.querySelectorAll('[name]')].every(field => field.reportValidity())) return;
    const { method, path } = panel.dataset;
    const { proxy } = readURL(method, path, values(panel));
    reset();
    const controller = new AbortController();
    pending = controller;
    button.disabled = true;
    panel.querySelector('.pg-request').after(live);
    live.hidden = false;
    status.textContent = live.dataset.wait;
    body.textContent = '';
    headers.hidden = true;
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(proxy, {
        method, signal: controller.signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      });
      const text = await response.text();
      if (pending !== controller) return;
      const type = response.headers.get('content-type')?.split(';')[0];
      status.textContent = ['HTTP ' + response.status, type].filter(Boolean).join(' · ');
      body.textContent = text || live.dataset.empty;
      if (type === 'application/json' && text) {
        try { body.textContent = JSON.stringify(JSON.parse(text), null, 2); }
        catch { /* Show the original response when the server sends malformed JSON. */ }
      }
      headers.querySelector('pre').textContent = [...response.headers].map(([key, value]) => key + ': ' + value).join('\n');
      headers.hidden = false;
      headers.open = method === 'HEAD';
    } catch {
      if (pending === controller) status.textContent = live.dataset.error;
    } finally {
      clearTimeout(timer);
      if (pending === controller) pending = null;
      button.disabled = false;
    }
  }

  for (const panel of panels) {
    const request = panel.querySelector('.pg-request');
    if (!request) continue;
    const code = request.querySelector('code');
    const copy = request.querySelector('[data-copy]');
    const button = request.querySelector('[data-send]');
    request.querySelector('.pg-actions').hidden = copy.hidden = false;
    panel.addEventListener('input', () => {
      reset();
      code.textContent = sample(panel.dataset.method, panel.dataset.path, values(panel));
    });
    button.addEventListener('click', () => send(panel, button));
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent);
        notice.textContent = notice.dataset.copied;
      } catch {
        notice.textContent = notice.dataset.failed;
      }
      copy.after(notice);
    });
  }
  toolbar.hidden = false;
  toolbar.addEventListener('input', narrow);
  window.addEventListener('hashchange', fromHash);
  for (const link of links) link.addEventListener('click', event => {
    if (!(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)) show(link);
  });
  fromHash();
}

document.querySelectorAll('[data-playground]').forEach(mount);
