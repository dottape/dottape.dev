// The same localized, server-rendered page also works without scripting.
let pending = false;
let lastDetails = Date.now();
async function refresh(force = false) {
  if (pending || document.hidden) return;
  pending = true;
  const started = Date.now();
  try {
    const response = await fetch(location.href, {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
      redirect: 'error', signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return;
    const updated = new DOMParser().parseFromString(await response.text(), 'text/html');
    const status = document.querySelector('[data-node-status]');
    const nextStatus = updated.querySelector('[data-node-status]');
    if (status && nextStatus && !document.hidden && !status.contains(document.activeElement) &&
        !window.getSelection()?.toString()) status.replaceWith(nextStatus);
    if (document.hidden || !updated.querySelector('[data-live-totals]')) return;
    const dashboard = document.querySelector('[data-live-dashboard]');
    const totals = dashboard.querySelector('[data-live-totals]');
    if (!totals || force || started - lastDetails >= 59000) {
      // Preserve keyboard focus, expanded tables, and active text selections.
      if (window.getSelection()?.toString()) return;
      const next = updated.querySelector('[data-live-dashboard]');
      for (const detail of dashboard.querySelectorAll('details[open][id]')) {
        const updatedDetail = next.querySelector('#' + CSS.escape(detail.id));
        if (updatedDetail) updatedDetail.open = true;
      }
      const controls = 'a, summary';
      const active = document.activeElement;
      const focus = active?.matches('summary') && dashboard.contains(active)
        ? next.querySelector('#' + CSS.escape(active.parentElement.id) + ' > summary')
        : [...next.querySelectorAll(controls)].find(control => control.href && control.href === active?.href && dashboard.contains(active));
      dashboard.replaceWith(next);
      focus?.focus({ preventScroll: true });
      lastDetails = started;
    } else {
      totals.replaceWith(updated.querySelector('[data-live-totals]'));
      const sources = updated.querySelector('[data-live-sources]');
      if (sources) dashboard.querySelector('[data-live-sources]')?.replaceWith(sources);
    }
  } catch {
    // Keep the last successful snapshot and its visible timestamp during outages.
  } finally { pending = false; }
}
function expireChecks() {
  const strip = document.querySelector('[data-node-status]');
  if (!strip) return;
  for (const link of strip.querySelectorAll('[data-expires]')) {
    const led = link.querySelector('[data-state]');
    if (Number(link.dataset.expires) <= Date.now() && ['ready','degraded','unreachable'].includes(led?.dataset.state)) {
      led.dataset.state = 'stale';
      led.nextElementSibling.textContent = strip.dataset.stale;
    }
  }
}
if (document.querySelector('[data-node-status]')) {
  setInterval(expireChecks, 15000);
  document.addEventListener('visibilitychange', expireChecks);
}
if (document.querySelector('[data-live-dashboard]')) {
  setInterval(() => refresh(), 30000);
  document.addEventListener('visibilitychange', () => refresh(true));
}
