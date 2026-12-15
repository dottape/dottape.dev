// Both static apps serve this as a same-origin script. No inline CSP exceptions.
export const themeScript = `(() => {
  const select = document.querySelector('[data-dt-theme]');
  const key = 'dottape.theme';
  function apply(value) {
    if (value === 'dark' || value === 'light') document.documentElement.dataset.theme = value;
    else document.documentElement.removeAttribute('data-theme');
    select.value = document.documentElement.dataset.theme || 'auto';
  }
  function restore() {
    try { apply(localStorage.getItem(key)); } catch { apply('auto'); }
  }
  restore();
  select.closest('label').hidden = false;
  select.addEventListener('change', () => {
    apply(select.value);
    try {
      if (select.value === 'auto') localStorage.removeItem(key);
      else localStorage.setItem(key, select.value);
    } catch { /* The selected theme still works on this page. */ }
  });
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) restore();
  });
})();`;
