/* ============================================================
   AITUTOR — THEME (dark / light), persisted in localStorage
   ============================================================ */
(function () {
  const KEY = 'theme';
  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    qsa('.theme-toggle').forEach(btn => {
      btn.setAttribute('aria-pressed', theme === 'light');
      const icon = btn.querySelector('[data-icon]');
      if (icon) icon.textContent = theme === 'light' ? '🌙' : '☀️';
    });
  }

  const saved = Store.get(KEY, 'dark');
  apply(saved);

  document.addEventListener('DOMContentLoaded', () => {
    qsa('.theme-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        apply(current);
        Store.set(KEY, current);
      });
    });
  });
})();
