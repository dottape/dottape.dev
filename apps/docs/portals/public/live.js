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
    if (document.hidden || !updated.querySelector('[data-live-totals]')) return;
    const dashboard = document.querySelector('[data-live-dashboard]');
    const totals = dashboard.querySelector('[data-live-totals]');
    if (!totals || force || started - lastDetails >= 59000) {
      // Preserve keyboard focus, expanded tables, and active text selections.
      if (window.getSelection()?.toString()) return;
      const next = updated.querySelector('[data-live-dashboard]');
      if (dashboard.querySelector('details[open]')) next.querySelector('details')?.setAttribute('open', '');
      const controls = 'a, summary';
      const index = [...dashboard.querySelectorAll(controls)].indexOf(document.activeElement);
      dashboard.replaceWith(next);
      if (index >= 0) next.querySelectorAll(controls)[index]?.focus({ preventScroll: true });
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
if (document.querySelector('[data-live-dashboard]')) {
  setInterval(() => refresh(), 30000);
  document.addEventListener('visibilitychange', () => refresh(true));
}
